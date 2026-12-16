import { seeded } from "../random";
import type { Year } from "../year";
import { hm, indexOf, label, sum } from "./shared";
import type { Case } from "./types";

type Person = {
	seed: number;
	perDay: number[];
	jitter?: number;
	from?: [number, number];
	days?: [number, number, number][];
	like: string;
};

function recordedFrom(d: Year, start: number) {
	const R = 365 - start;
	const part = R / 365;
	const rec = d.months.map((_, m) =>
		Math.max(
			0,
			Math.min(
				d.daysInMonth[m],
				d.monthStart[m] + d.daysInMonth[m] - start,
			),
		),
	);
	const inside = (date: string) =>
		indexOf(d, date) >= start
			? date
			: label(d, start + Math.round((364 - start) * 0.6));

	const sl = d.sleep;

	sl.nightly = sl.nightly.map((h, i) => (i < start ? 0 : h));

	const nights = sl.nightly.filter((h) => h > 0);

	sl.hours = Math.round(sum(nights));
	sl.fullDays = Math.floor(sl.hours / 24);
	sl.avgNightHours = Math.round((sum(nights) / nights.length) * 10) / 10;
	sl.avgNight = hm(sum(nights) / nights.length);

	const lg = sl.nightly.indexOf(Math.max(...nights));
	const sh = sl.nightly.indexOf(Math.min(...nights));

	sl.longest = { date: label(d, lg), value: hm(sl.nightly[lg]) };
	sl.shortest = {
		date: label(d, sh),
		value: hm(sl.nightly[sh]),
		hours: sl.nightly[sh],
	};

	const h = d.heart;

	h.restingMonthly = h.restingMonthly.map((v, m) => (rec[m] ? v : null));

	const known = h.restingMonthly.filter((v): v is number => v !== null);

	h.restingStart = known[0];
	h.restingEnd = known[known.length - 1];
	h.peak.date = inside(h.peak.date);

	const w = d.water;

	w.litres = Math.round(w.dailyAvg * R);
	w.glasses = w.litres * 4;
	w.bathtubs = Math.round((w.litres / 200) * 10) / 10;
	w.best.date = inside(w.best.date);

	const wk = d.workouts;

	wk.top = wk.top.map((t) => ({
		...t,
		minutes: Math.round(t.minutes * part),
		sessions: Math.max(1, Math.round(t.sessions * part)),
		...(t.km ? { km: Math.max(1, Math.round(t.km * part)) } : {}),
	}));
	wk.minutes = sum(wk.top.map((t) => t.minutes));
	wk.sessions = sum(wk.top.map((t) => t.sessions));
	wk.avgMinutes = Math.round(wk.minutes / wk.sessions);
	wk.longest.date = inside(wk.longest.date);

	const en = d.energy;

	en.totalKcal = Math.round(en.totalKcal * part);
	en.activeMonthly = en.activeMonthly.map(
		(k, m) => Math.round(((k * rec[m]) / d.daysInMonth[m]) * 10) / 10,
	);
	en.activeKcal = Math.round(sum(en.activeMonthly) * 1000);
	en.activeDailyAvg = Math.round(en.activeKcal / R);
	en.best.date = wk.longest.date;
	en.pizzas = Math.round(en.activeKcal / 2270);
	en.marathons = Math.round(en.activeKcal / 2600);
}

function person(d: Year, p: Person) {
	const { seed, perDay, jitter = 0.5, from = [0, 1], days = [], like } = p;
	const rand = seeded(seed);
	const at = (m: number, day: number) => d.monthStart[m] + day - 1;
	const start = at(from[0], from[1]);
	const daily: number[] = [];

	for (let m = 0; m < 12; m++) {
		for (let i = 0; i < d.daysInMonth[m]; i++) {
			daily.push(
				Math.round(perDay[m] * (1 - jitter + 2 * jitter * rand())),
			);
		}
	}

	for (let i = 0; i < start; i++) {
		daily[i] = 0;
	}

	for (const [m, day, v] of days) {
		daily[at(m, day)] = v;
	}

	const tracked = 365 - start;
	const total = sum(daily);
	const dailyAvg = Math.round(total / tracked);
	const monthTotal = d.months.map((_, m) =>
		sum(daily.slice(d.monthStart[m], d.monthStart[m] + d.daysInMonth[m])),
	);
	const monthly = monthTotal.map((v) => Math.round(v / 1000));
	const avgMonth = (dailyAvg * 365) / 12;
	const peakIndex = monthTotal.indexOf(Math.max(...monthTotal));
	const firstMonth = Math.floor(from[0]) + (from[1] > 1 ? 1 : 0);
	const quietIndex = monthTotal.reduce(
		(q, v, m) => (m >= firstMonth && v < monthTotal[q] ? m : q),
		firstMonth,
	);
	const bestIndex = daily.indexOf(Math.max(...daily));
	const z = Math.log(dailyAvg / 4500) / 0.55;
	const cdf = 1 / (1 + Math.exp(-1.702 * z));

	Object.assign(d.steps, {
		total,
		dailyAvg,
		topPercent: Math.max(1, Math.min(99, Math.round(100 * (1 - cdf)))),
		activeDays: daily.filter((v) => v >= 5000).length,
		distanceKm: Math.round((total * 0.75) / 1000),
		distanceLike: like,
		first: { date: label(d, start), value: daily[start] },
		best: { date: label(d, bestIndex), value: daily[bestIndex] },
		monthly,
		monthlyAvg: Math.round(avgMonth / 1000),
		peak: {
			month: d.months[peakIndex],
			index: peakIndex,
			value: monthly[peakIndex],
			vsAverage: Math.round((monthTotal[peakIndex] / avgMonth - 1) * 100),
		},
		quietest: {
			month: d.months[quietIndex],
			index: quietIndex,
			value: monthly[quietIndex],
		},
		daily,
	});

	const goal = d.streak.goal;
	const runs: { days: number; fromIndex: number; toIndex: number }[] = [];

	for (let i = 0, run = 0; i <= 365; i++) {
		if (i < 365 && daily[i] >= goal) {
			run++;
			continue;
		}

		if (run) {
			runs.push({ days: run, fromIndex: i - run, toIndex: i - 1 });
		}

		run = 0;
	}

	runs.sort((a, b) => b.days - a.days || a.fromIndex - b.fromIndex);

	const none = { days: 0, fromIndex: 0, toIndex: 0 };
	const [top = none, next = none] = runs;

	Object.assign(d.streak, {
		days: top.days,
		from: label(d, top.fromIndex),
		to: label(d, top.toIndex),
		fromIndex: top.fromIndex,
		toIndex: top.toIndex,
		nextBest: {
			days: next.days,
			from: label(d, next.fromIndex),
			to: label(d, next.toIndex),
		},
		goalDays: daily.filter((v) => v >= goal).length,
	});

	if (start > 0) {
		recordedFrom(d, start);
	}
}

export const monthCases: Case[] = [
	{
		key: "steady",
		label: "steady",
		note: "Walks about 9,500 steps every day of the year; January edges it by 8%, and the best day is a long walk on 1 January.",
		apply(d) {
			person(d, {
				seed: 11,
				jitter: 0.25,
				like: "London to Rome and halfway back",
				perDay: [
					10200, 9300, 9500, 9400, 9500, 9600, 9500, 9400, 9500, 9500,
					9300, 9400,
				],
				days: [[0, 1, 21400]],
			});
		},
	},
	{
		key: "spike",
		label: "spike",
		note: "About 4,500 steps a day, then a two-week walking holiday in May that makes it 2.6 times an average month.",
		apply(d) {
			const holiday: [number, number, number][] = [];
			const rand = seeded(7);

			for (let day = 15; day <= 28; day++) {
				holiday.push([4, day, Math.round(19500 + rand() * 8000)]);
			}

			holiday.push([4, 26, 31800]);
			person(d, {
				seed: 5,
				like: "London to Berlin",
				perDay: [
					4300, 4200, 4500, 4600, 4600, 4800, 4900, 4700, 4500, 4400,
					4200, 4300,
				],
				days: holiday,
			});
		},
	},
	{
		key: "september",
		label: "best day elsewhere",
		note: "A runner on about 11,000 steps a day: September peaks at +31%, but the biggest day of the year was a marathon in April (54,200 steps).",
		apply(d) {
			person(d, {
				seed: 3,
				like: "London to Istanbul",
				perDay: [
					9500, 9500, 10500, 11000, 11500, 12000, 12000, 11500, 15500,
					11000, 9500, 9000,
				],
				days: [
					[3, 26, 54200],
					[8, 12, 26300],
				],
			});
		},
	},
	{
		key: "low",
		label: "low",
		note: "Mostly at home, about 3,000 steps a day; July is the busiest month and its best day is 9,400 steps.",
		apply(d) {
			person(d, {
				seed: 21,
				like: "London to Edinburgh and back",
				perDay: [
					2600, 2500, 2800, 3000, 3200, 3300, 3900, 3400, 3100, 2900,
					2600, 2700,
				],
				days: [[6, 17, 9400]],
			});
		},
	},
	{
		key: "late",
		label: "part year",
		note: "Got a watch on 14 April and walked more each month; December peaks at 15,000 steps a day, with 38,600 on 27 December.",
		apply(d) {
			person(d, {
				seed: 9,
				from: [3, 14],
				like: "London to Madrid",
				perDay: [
					0, 0, 0, 8000, 8500, 9000, 9500, 10000, 10500, 11500, 12500,
					15000,
				],
				days: [[11, 27, 38600]],
			});
		},
	},
	{
		key: "short",
		label: "since july",
		note: "Started counting steps on 24 July, so the year is six months long; August, with a walking week, is the busiest.",
		apply(d) {
			person(d, {
				seed: 17,
				from: [6, 24],
				like: "London to Paris and back",
				perDay: [0, 0, 0, 0, 0, 0, 7000, 9600, 7600, 7200, 6600, 6800],
				days: [
					[7, 11, 16800],
					[7, 12, 19800],
					[7, 13, 17400],
				],
			});
		},
	},
	{
		key: "none",
		label: "none",
		note: "Never counts steps (no phone or watch step data at all), so this slide is skipped.",
		apply(d) {
			person(d, { seed: 1, like: "", perDay: new Array(12).fill(0) });
			Object.assign(d.steps.peak, { vsAverage: 0 });
		},
	},
];
