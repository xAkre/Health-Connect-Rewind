import { seeded } from "../random";
import { type VerdictYear, verdictFor } from "../slides/verdict";
import type { Year } from "../year";
import { label, sum } from "./shared";
import type { Case } from "./types";

const PLACES: [number, string][] = [
	[344, "London to Paris"],
	[535, "London to Edinburgh"],
	[930, "London to Berlin"],
	[1035, "London to Prague"],
	[1235, "London to Vienna"],
	[1435, "London to Rome"],
	[1585, "London to Lisbon"],
	[1890, "London to Reykjavik"],
	[2290, "London to Marrakesh"],
	[2500, "London to Moscow"],
	[3510, "London to Cairo"],
];

const like = (km: number) =>
	PLACES.reduce((a, b) =>
		Math.abs(b[0] - km) < Math.abs(a[0] - km) ? b : a,
	)[1];

const TOP = [
	[2000, 92],
	[3000, 80],
	[4000, 62],
	[5000, 45],
	[6000, 32],
	[7000, 22],
	[8000, 15],
	[9000, 10],
	[10000, 7],
	[12000, 3],
	[14000, 2],
	[20000, 1],
];

function topPercent(avg: number) {
	if (avg <= TOP[0][0]) {
		return TOP[0][1];
	}

	for (let i = 1; i < TOP.length; i++) {
		if (avg <= TOP[i][0]) {
			const [x0, y0] = TOP[i - 1];
			const [x1, y1] = TOP[i];

			return Math.round(y0 + ((y1 - y0) * (avg - x0)) / (x1 - x0));
		}
	}

	return 1;
}

type Shape = {
	perDay: number[];
	week?: number[];
	spread?: number;
	bigDays?: number;
	seed?: number;
};

function steps(d: Year, shape: Shape) {
	const {
		perDay,
		week = [1, 1, 1, 1, 1, 1, 1],
		spread = 0.8,
		bigDays = 0.03,
		seed = 7,
	} = shape;
	const rand = seeded(seed);
	const firstDow = (new Date(d.year, 0, 1).getDay() + 6) % 7;
	const daily: number[] = [];

	perDay.forEach((mean, m) => {
		const raw = Array.from({ length: d.daysInMonth[m] }, (_, k) => {
			let v =
				week[(firstDow + d.monthStart[m] + k) % 7] *
				(1 - spread / 2 + spread * rand());

			if (rand() < bigDays) {
				v *= 1.8 + rand() * 0.8;
			}

			return v;
		});
		const k = (mean * raw.length) / sum(raw);

		for (const v of raw) {
			daily.push(Math.min(30000, Math.round(v * k)));
		}
	});

	const s = d.steps;
	const year = daily.length;
	const monthSums = d.monthStart.map((st, m) =>
		sum(daily.slice(st, st + d.daysInMonth[m])),
	);

	s.daily = daily;
	s.total = sum(daily);
	s.dailyAvg = Math.round(s.total / year);
	s.monthly = monthSums.map((v) => Math.round(v / 1000));
	s.monthlyAvg = Math.round(sum(s.monthly) / 12);

	const pk = s.monthly.indexOf(Math.max(...s.monthly));
	const qt = s.monthly.indexOf(Math.min(...s.monthly));

	s.peak = {
		month: d.months[pk],
		index: pk,
		value: s.monthly[pk],
		vsAverage: Math.round((s.monthly[pk] / s.monthlyAvg - 1) * 100),
	};
	s.quietest = { month: d.months[qt], index: qt, value: s.monthly[qt] };
	s.first = { date: label(d, 0), value: daily[0] };

	const bi = daily.indexOf(Math.max(...daily));

	s.best = { date: label(d, bi), value: daily[bi] };
	s.distanceKm = Math.round(s.total * 0.00075);
	s.distanceLike = like(s.distanceKm);
	s.topPercent = topPercent(s.dailyAvg);

	const runs: { days: number; fromIndex: number; toIndex: number }[] = [];

	for (let i = 0, from = -1; i <= year; i++) {
		const hit = i < year && daily[i] >= d.streak.goal;

		if (hit && from < 0) {
			from = i;
		}

		if (!hit && from >= 0) {
			runs.push({ days: i - from, fromIndex: from, toIndex: i - 1 });
			from = -1;
		}
	}

	runs.sort((a, b) => b.days - a.days);

	const none = { days: 0, fromIndex: 0, toIndex: 0 };
	const best = runs[0] || none;
	const next = runs[1] || none;

	Object.assign(d.streak, {
		days: best.days,
		fromIndex: best.fromIndex,
		toIndex: best.toIndex,
		from: label(d, best.fromIndex),
		to: label(d, best.toIndex),
		nextBest: {
			days: next.days,
			from: label(d, next.fromIndex),
			to: label(d, next.toIndex),
		},
		goalDays: daily.filter((v) => v >= d.streak.goal).length,
	});
}

type Row = [string, number, number, number?];

function workouts(d: Year, rows: Row[], longest?: Year["workouts"]["longest"]) {
	const top = rows
		.map(([name, sessions, minutes, km]) => ({
			name,
			minutes,
			sessions,
			...(km ? { km } : {}),
		}))
		.sort((a, b) => b.minutes - a.minutes);
	const w = d.workouts;

	w.top = top;
	w.sessions = sum(top.map((t) => t.sessions));
	w.minutes = sum(top.map((t) => t.minutes));
	w.avgMinutes = Math.round(w.minutes / w.sessions);

	if (longest) {
		w.longest = longest;
	}
}

function energy(d: Year, best?: Year["energy"]["best"]) {
	const e = d.energy;
	const BASAL = 744220;
	const wMonth = (d.workouts.minutes * 5.3) / 12;
	const monthly = d.steps.monthly.map(
		(k) => (k * 1000 * 0.035 + wMonth) / 1000,
	);

	e.activeMonthly = monthly.map((v) => Math.round(v * 10) / 10);
	e.activeKcal = Math.round(sum(monthly) * 1000);
	e.activeDailyAvg = Math.round(e.activeKcal / d.steps.daily.length);
	e.totalKcal = BASAL + e.activeKcal;
	e.pizzas = Math.round(e.activeKcal / 2270);
	e.marathons = Math.round(e.activeKcal / 2600);

	if (best) {
		e.best = best;
	}
}

function none(
	d: Year,
	...metrics: ("sleep" | "heart" | "water" | "workouts")[]
) {
	const year = d.steps.daily.length;

	for (const m of metrics) {
		if (m === "sleep") {
			d.sleep = {
				hours: 0,
				fullDays: 0,
				avgNight: "",
				avgNightHours: 0,
				longest: { date: "", value: "" },
				shortest: { date: "", value: "", hours: 0 },
				bedtime: "",
				wake: "",
				type: "",
				nightly: Array(year).fill(0),
			};
		} else if (m === "heart") {
			d.heart = {
				restingStart: 0,
				restingEnd: 0,
				restingMonthly: Array(12).fill(0),
				peak: { value: 0, date: "", during: "" },
				lowest: { value: 0, during: "" },
			};
		} else if (m === "water") {
			d.water = {
				litres: 0,
				dailyAvg: 0,
				best: { date: "", value: 0 },
				glasses: 0,
				glassesPerDay: 0,
				bathtubs: 0,
			};
		} else {
			d.workouts = {
				minutes: 0,
				sessions: 0,
				avgMinutes: 0,
				longest: { value: "", date: "", kind: "" },
				top: [],
			};
		}
	}
}

function placeSessions(d: VerdictYear, seed: number) {
	const daily = d.steps.daily;
	const n = d.workouts.sessions || 0;
	const rand = seeded(seed);
	const out: number[] = Array(daily.length).fill(0);
	const weight = daily.map((v) => v * v);
	const total = sum(weight);

	for (
		let placed = 0, guard = 0;
		placed < n && total > 0 && guard < n * 50;
		guard++
	) {
		let r = rand() * total;
		let i = 0;

		while (r > weight[i] && i < daily.length - 1) {
			r -= weight[i++];
		}

		if (out[i] < 2) {
			out[i]++;
			placed++;
		}
	}

	d.workouts.daily = out;
}

function verdict(d: Year, seed = 5) {
	const v = d as VerdictYear;

	placeSessions(v, seed);

	const wd = v.workouts.daily ?? [];

	d.steps.activeDays = d.steps.daily.filter(
		(s, i) => s >= 5000 || wd[i] > 0,
	).length;

	const { type, traits, reason } = verdictFor(d);

	d.verdict = { type, traits, reason };
}

export const verdictCases: Case[] = [
	{
		key: "everyday",
		label: "every day",
		note: "About 13,000 steps a day and active on all 365 days: a Steady Striver who never missed one.",
		apply(d) {
			steps(d, {
				perDay: [
					12400, 12000, 12800, 13100, 13600, 14200, 14000, 13500,
					13200, 12900, 12300, 12600,
				],
				spread: 0.5,
				seed: 11,
			});
			energy(d);
			verdict(d);
		},
	},
	{
		key: "weekend",
		label: "weekend",
		note: "Desk-bound in the week, out on the bike and the hills at weekends; an early bird.",
		apply(d) {
			steps(d, {
				perDay: [
					6300, 6100, 6700, 7000, 7400, 7600, 7800, 7900, 7300, 6900,
					6400, 6500,
				],
				week: [0.62, 0.66, 0.62, 0.66, 0.72, 1.85, 1.6],
				spread: 0.5,
				seed: 23,
			});
			workouts(
				d,
				[
					["Cycling", 52, 3900, 1560],
					["Hiking", 22, 3080, 230],
					["Running", 26, 780, 130],
				],
				{ value: "6h 05m", date: "16 Aug", kind: "hike" },
			);
			energy(d, { date: "16 Aug", kcal: 2150, why: "a 6h 05m hike" });
			Object.assign(d.sleep, {
				type: "Early Bird",
				bedtime: "22:20",
				wake: "05:55",
			});
			verdict(d);
		},
	},
	{
		key: "peak",
		label: "peak",
		note: "An ordinary year of about 7,000 steps a day, then a walking holiday that made September enormous.",
		apply(d) {
			steps(d, {
				perDay: [
					7000, 6800, 7200, 7400, 7300, 7600, 7900, 7500, 17600, 7000,
					6600, 6400,
				],
				seed: 31,
			});
			energy(d);
			verdict(d);
		},
	},
	{
		key: "finisher",
		label: "comeback",
		note: "An injury kept January to April quiet; by autumn they were walking twice as much.",
		apply(d) {
			steps(d, {
				perDay: [
					3600, 3900, 4400, 5000, 5900, 6700, 7400, 8100, 8900, 9400,
					9600, 9900,
				],
				seed: 47,
			});
			workouts(
				d,
				[
					["Walking", 96, 4320],
					["Strength", 38, 1330],
					["Cycling", 21, 1050, 420],
				],
				{ value: "1h 48m", date: "11 Oct", kind: "walk" },
			);
			energy(d, { date: "11 Oct", kcal: 820, why: "a 1h 48m walk" });
			verdict(d);
		},
	},
	{
		key: "allround",
		label: "all-rounder",
		note: "Five kinds of workout, each most weeks, and none of them the clear favourite.",
		apply(d) {
			steps(d, {
				perDay: [
					8100, 7900, 8300, 8500, 8800, 8900, 8700, 8600, 8400, 8300,
					8000, 8200,
				],
				seed: 59,
			});
			workouts(d, [
				["Strength", 64, 2880],
				["Running", 58, 1990, 330],
				["Cycling", 52, 2340, 940],
				["Yoga", 47, 1410],
				["Swimming", 41, 1230, 62],
			]);
			energy(d);
			verdict(d);
		},
	},
	{
		key: "gentle",
		label: "gentle",
		note: "A lighter year: under 4,000 steps a day, 84 active days, a few walks and some yoga.",
		apply(d) {
			steps(d, {
				perDay: [
					3400, 3200, 3700, 4000, 4300, 4600, 4800, 4500, 4100, 3800,
					3300, 3500,
				],
				seed: 71,
			});
			workouts(
				d,
				[
					["Walking", 30, 1140],
					["Yoga", 16, 480],
				],
				{ value: "1h 32m", date: "6 Jun", kind: "walk" },
			);
			energy(d, { date: "6 Jun", kcal: 640, why: "a 1h 32m walk" });
			verdict(d);
		},
	},
	{
		key: "phone",
		label: "phone only",
		note: "A phone in the pocket and no watch: steps only, about 6,700 a day; no sleep, heart rate, water or workouts.",
		apply(d) {
			steps(d, {
				perDay: [
					6100, 5900, 6400, 6700, 7100, 7400, 7600, 7300, 6900, 6500,
					6000, 6200,
				],
				seed: 97,
			});
			none(d, "sleep", "heart", "water", "workouts");
			energy(d, {
				date: d.steps.best.date,
				kcal: Math.round(d.steps.best.value * 0.045),
				why: "a long walk",
			});
			verdict(d);
		},
	},
	{
		key: "free",
		label: "irregular",
		note: "Busy months and quiet months in no fixed pattern: 4 active days in August, 29 in June.",
		apply(d) {
			steps(d, {
				perDay: [
					8200, 3600, 9400, 8800, 3800, 9800, 9000, 3400, 9200, 4200,
					9600, 3900,
				],
				spread: 1.2,
				bigDays: 0.06,
				seed: 83,
			});
			workouts(
				d,
				[
					["Running", 28, 840, 196],
					["Hiking", 12, 1680, 140],
					["Swimming", 9, 360, 14],
				],
				{ value: "4h 10m", date: "21 Jun", kind: "hike" },
			);
			energy(d, { date: "21 Jun", kcal: 1480, why: "a 4h 10m hike" });
			verdict(d);
		},
	},
];
