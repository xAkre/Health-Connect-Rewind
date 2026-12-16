import { seeded } from "../random";
import type { Year } from "../year";
import { label, sum } from "./shared";
import type { Case } from "./types";

const GOAL = 8000;

const TOP = [
	[2000, 92],
	[3000, 80],
	[4000, 64],
	[5000, 47],
	[6000, 33],
	[7000, 22],
	[8000, 14],
	[9000, 9],
	[10000, 6],
	[11000, 4],
	[12000, 3],
	[14000, 1],
];

const TRIPS: [string, number][] = [
	["London to Paris", 344],
	["London to Edinburgh", 534],
	["London to Berlin", 932],
	["London to Rome", 1434],
	["London to Athens", 2391],
	["London to Moscow", 2500],
	["London to Cairo", 3509],
	["London to New York", 5570],
];

const at = (d: Year, m: number, day: number) => d.monthStart[m] + day - 1;

function yearOf(seed: number, mean: number, spread: number) {
	const rand = seeded(seed);

	return Array.from({ length: 365 }, (_, i) => {
		const season = 1 + 0.12 * Math.sin(((i - 80) / 365) * 2 * Math.PI);

		return Math.round(mean * season * (1 - spread + 2 * spread * rand()));
	});
}

function forceRun(
	daily: number[],
	from: number,
	to: number,
	cap: number,
	seed: number,
) {
	const rand = seeded(seed);
	const miss = () => GOAL - 900 - Math.round(rand() * 2600);

	for (let i = from; i <= to; i++) {
		daily[i] = Math.max(daily[i], GOAL + 150 + Math.round(rand() * 4500));
	}

	if (from > 0) {
		daily[from - 1] = Math.min(daily[from - 1], miss());
	}

	if (to < daily.length - 1) {
		daily[to + 1] = Math.min(daily[to + 1], miss());
	}

	for (let i = 0, run = 0; i < daily.length; i++) {
		if (i >= from - 1 && i <= to + 1) {
			run = 0;
			continue;
		}

		run = daily[i] >= GOAL ? run + 1 : 0;

		if (run > cap) {
			daily[i] = miss();
			run = 0;
		}
	}

	return daily;
}

function topPercent(avg: number) {
	if (avg <= TOP[0][0]) {
		return TOP[0][1];
	}

	for (let i = 1; i < TOP.length; i++) {
		const [x0, y0] = TOP[i - 1];
		const [x1, y1] = TOP[i];

		if (avg <= x1) {
			return Math.round(y0 + ((avg - x0) / (x1 - x0)) * (y1 - y0));
		}
	}

	return 1;
}

const like = (km: number) =>
	TRIPS.reduce((a, b) =>
		Math.abs(Math.log(b[1] / km)) < Math.abs(Math.log(a[1] / km)) ? b : a,
	)[0];

function restep(d: Year, daily: number[]) {
	const s = d.steps;
	const total = sum(daily);
	const exact = d.months.map(
		(_, m) =>
			sum(
				daily.slice(
					d.monthStart[m],
					d.monthStart[m] + d.daysInMonth[m],
				),
			) / 1000,
	);
	const monthly = exact.map(Math.floor);
	const left = Math.round(total / 1000) - sum(monthly);

	exact
		.map((v, m) => [v - Math.floor(v), m])
		.sort((a, b) => b[0] - a[0])
		.slice(0, left)
		.forEach(([, m]) => {
			monthly[m]++;
		});

	const avg = Math.round(sum(monthly) / 12);
	const peak = monthly.indexOf(Math.max(...monthly));
	const low = monthly.indexOf(Math.min(...monthly));
	const best = daily.indexOf(Math.max(...daily));
	const dailyAvg = Math.round(total / daily.length);
	const km = Math.round(total * 0.00075);

	Object.assign(s, {
		total,
		dailyAvg,
		topPercent: topPercent(dailyAvg),
		activeDays: daily.filter((v) => v >= 5000).length,
		distanceKm: km,
		distanceLike: like(km),
		first: { date: label(d, 0), value: daily[0] },
		best: { date: label(d, best), value: daily[best] },
		monthly,
		monthlyAvg: avg,
		peak: {
			month: d.months[peak],
			index: peak,
			value: monthly[peak],
			vsAverage: Math.round((monthly[peak] / avg - 1) * 100),
		},
		quietest: { month: d.months[low], index: low, value: monthly[low] },
		daily,
	});

	const runs: { from: number; to: number; days: number }[] = [];

	for (let i = 0, from = -1; i <= daily.length; i++) {
		const on = i < daily.length && daily[i] >= GOAL;

		if (on && from < 0) {
			from = i;
		}

		if (!on && from >= 0) {
			runs.push({ from, to: i - 1, days: i - from });
			from = -1;
		}
	}

	runs.sort((a, b) => b.days - a.days || a.from - b.from);

	const [top, next] = runs;

	d.streak = {
		days: top ? top.days : 0,
		from: top ? label(d, top.from) : "",
		to: top ? label(d, top.to) : "",
		fromIndex: top ? top.from : 0,
		toIndex: top ? top.to : 0,
		goal: GOAL,
		nextBest: next
			? {
					days: next.days,
					from: label(d, next.from),
					to: label(d, next.to),
				}
			: null,
		goalDays: daily.filter((v) => v >= GOAL).length,
	};
}

export const streakCases: Case[] = [
	{
		key: "one",
		label: "1 day",
		note: "Walks about 4,800 steps a day and reached 8,000 on 19 days, never two in a row.",
		apply(d) {
			const rand = seeded(17);
			const daily = yearOf(71, 4500, 0.35).map((v) =>
				Math.min(v, GOAL - 300 - Math.round(rand() * 1500)),
			);

			for (const i of [
				12, 33, 47, 70, 96, 118, 131, 150, 163, 171, 186, 199, 214, 230,
				245, 262, 288, 310, 341,
			]) {
				daily[i] = GOAL + 200 + Math.round(rand() * 3800);
			}

			restep(d, daily);
		},
	},
	{
		key: "short",
		label: "3 days",
		note: "About 6,000 steps a day; reached 8,000 now and then, at best three days running, 6 to 8 May.",
		apply(d) {
			restep(
				d,
				forceRun(yearOf(33, 6000, 0.4), at(d, 4, 6), at(d, 4, 8), 2, 5),
			);
		},
	},
	{
		key: "edge",
		label: "month edge",
		note: "A steady walker whose best run of 46 days started on 31 January and ran through February to 17 March.",
		apply(d) {
			restep(
				d,
				forceRun(
					yearOf(46, 9000, 0.45),
					at(d, 0, 31),
					at(d, 2, 17),
					21,
					9,
				),
			);
		},
	},
	{
		key: "long",
		label: "186 days",
		note: "Walks about 11,700 steps a day and kept the run going for six months, 2 April to 4 October.",
		apply(d) {
			restep(
				d,
				forceRun(
					yearOf(186, 11500, 0.35),
					at(d, 3, 2),
					at(d, 9, 4),
					40,
					13,
				),
			);
		},
	},
	{
		key: "going",
		label: "still going",
		note: "The sample walker, but their best run started on 15 November and is still going on the last day of data.",
		apply(d) {
			restep(
				d,
				forceRun(d.steps.daily.slice(), at(d, 10, 15), 364, 30, 21),
			);
		},
	},
	{
		key: "none",
		label: "none",
		note: "About 4,000 steps a day; the best day was 7,400 steps, so no day reached 8,000 and the slide is skipped.",
		apply(d) {
			const daily = yearOf(74, 4000, 0.4).map((v) => Math.min(v, 7200));

			daily[at(d, 5, 21)] = 7400;
			restep(d, daily);
		},
	},
	{
		key: "year",
		label: "all year",
		note: "About 12,000 steps a day and never once under 8,000: a run of all 365 days.",
		apply(d) {
			const rand = seeded(365);

			restep(
				d,
				yearOf(365, 12000, 0.3).map((v) =>
					Math.max(v, GOAL + Math.round(rand() * 1500)),
				),
			);
		},
	},
];
