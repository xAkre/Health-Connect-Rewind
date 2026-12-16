import { seeded } from "../random";
import type { Year } from "../year";
import { label, sum } from "./shared";
import type { Case } from "./types";

const landmarks: [string, number][] = [
	["London to Oxford", 84],
	["London to Birmingham", 163],
	["London to Manchester", 262],
	["London to Paris", 344],
	["London to Edinburgh", 534],
	["London to Zurich", 777],
	["London to Berlin", 932],
	["London to Vienna", 1237],
	["London to Rome", 1434],
	["London to Lisbon", 1585],
	["London to Athens", 2390],
	["London to Moscow", 2500],
	["London to Cairo", 3510],
	["Lisbon to Moscow", 3910],
	["London to Dubai", 5470],
	["London to Delhi", 6710],
	["London to Beijing", 8140],
	["London to Tokyo", 9560],
];

const season = [
	0.8, 0.83, 1.0, 1.09, 1.14, 1.61, 1.28, 1.2, 1.02, 0.88, 0.74, 0.77,
];

function topPercent(avg: number) {
	const x = (avg * 3) / 4961;
	const p = 100 * Math.exp(-x) * (1 + x + (x * x) / 2);

	return p >= 1
		? Math.ceil(p - 1e-9)
		: Math.max(0.01, Math.ceil(p * 100 - 1e-9) / 100);
}

function landmark(km: number) {
	return landmarks.reduce((a, b) =>
		Math.abs(Math.log(b[1] / km)) < Math.abs(Math.log(a[1] / km)) ? b : a,
	)[0];
}

type Person = {
	avg: number;
	seed: number;
	spread?: number;
	strength?: number;
	stride?: number;
	first?: number;
	edits?: (
		daily: number[],
		at: (m: number, day: number) => number,
		rand: () => number,
	) => void;
};

function person(d: Year, p: Person) {
	const { avg, seed, spread = 0.5, strength = 1, stride = 0.75 } = p;
	const rand = seeded(seed);
	const at = (m: number, day: number) => d.monthStart[m] + day - 1;
	const daily: number[] = [];

	for (let m = 0; m < 12; m++) {
		const mean = avg * (1 + (season[m] - 1) * strength);

		for (let i = 0; i < d.daysInMonth[m]; i++) {
			daily.push(Math.round(mean * (1 - spread + 2 * spread * rand())));
		}
	}

	p.edits?.(daily, at, rand);

	if (p.first !== undefined) {
		daily[0] = p.first;
	}

	const s = d.steps;

	s.daily = daily;
	s.total = sum(daily);
	s.dailyAvg = Math.round(s.total / 365);
	s.topPercent = topPercent(s.dailyAvg);
	s.distanceKm = Math.round((s.total * stride) / 1000);
	s.distanceLike = landmark(s.distanceKm);
	s.first = { date: label(d, 0), value: daily[0] };

	const best = daily.indexOf(Math.max(...daily));

	s.best = { date: label(d, best), value: daily[best] };

	const exact = d.monthStart.map(
		(start, m) => sum(daily.slice(start, start + d.daysInMonth[m])) / 1000,
	);
	const monthly = exact.map(Math.round);

	monthly[11] += Math.round(s.total / 1000) - sum(monthly);
	s.monthly = monthly;
	s.monthlyAvg = Math.round(sum(monthly) / 12);

	const peak = monthly.indexOf(Math.max(...monthly));
	const quiet = monthly.indexOf(Math.min(...monthly));

	s.peak = {
		month: d.months[peak],
		index: peak,
		value: monthly[peak],
		vsAverage: Math.round((monthly[peak] / s.monthlyAvg - 1) * 100),
	};
	s.quietest = {
		month: d.months[quiet],
		index: quiet,
		value: monthly[quiet],
	};

	const goal = d.streak.goal;
	const runs: { from: number; to: number; days: number }[] = [];

	for (let i = 0; i < 365; i++) {
		if (daily[i] < goal) {
			continue;
		}

		let j = i;

		while (j + 1 < 365 && daily[j + 1] >= goal) {
			j++;
		}

		runs.push({ from: i, to: j, days: j - i + 1 });
		i = j;
	}

	runs.sort((a, b) => b.days - a.days || a.from - b.from);

	const none = { from: 0, to: 0, days: 0 };
	const [top = none, next = none] = runs;

	Object.assign(d.streak, {
		days: top.days,
		from: label(d, top.from),
		to: label(d, top.to),
		fromIndex: top.from,
		toIndex: top.to,
		nextBest: {
			days: next.days,
			from: label(d, next.from),
			to: label(d, next.to),
		},
		goalDays: daily.filter((v) => v >= goal).length,
	});
}

function run(
	daily: number[],
	from: number,
	n: number,
	lo: number,
	hi: number,
	rand: () => number,
) {
	for (let i = 0; i < n; i++) {
		daily[from + i] = Math.round(lo + (hi - lo) * rand());
	}
}

export const stepsCases: Case[] = [
	{
		key: "low",
		label: "low",
		note: "About 2,000 steps a day, mostly at a desk; the biggest day was a day out in August, and no day reached 8,000.",
		apply(d) {
			person(d, {
				avg: 2000,
				seed: 11,
				spread: 0.45,
				strength: 0.5,
				stride: 0.72,
				first: 1206,
				edits(daily, at, rand) {
					run(daily, at(4, 23), 2, 4800, 5600, rand);
					daily[at(7, 16)] = 6840;
				},
			});
		},
	},
	{
		key: "middle",
		label: "middle",
		note: "About 5,900 steps a day, a little above the study's mean, after a very quiet New Year's Day.",
		apply(d) {
			person(d, {
				avg: 5900,
				seed: 23,
				spread: 0.5,
				strength: 0.7,
				first: 860,
				edits(daily, at, rand) {
					run(daily, at(6, 20), 9, 8200, 12500, rand);
				},
			});
		},
	},
	{
		key: "top1",
		label: "top 1%",
		note: "About 15,000 steps a day all year round: a nurse on long ward shifts.",
		apply(d) {
			person(d, {
				avg: 15000,
				seed: 37,
				spread: 0.42,
				strength: 0.25,
				stride: 0.74,
				first: 9050,
				edits(daily, at, rand) {
					run(daily, at(1, 9), 6, 1800, 4200, rand);
					run(daily, at(9, 18), 3, 3100, 6500, rand);
				},
			});
		},
	},
	{
		key: "point1",
		label: "top 0.1%",
		note: "About 19,000 steps a day, a hill guide, whose New Year's Day ridge walk of 38,150 steps stayed the biggest day of the year.",
		apply(d) {
			person(d, {
				avg: 18900,
				seed: 53,
				spread: 0.3,
				strength: 0.3,
				stride: 0.76,
				first: 38150,
				edits(daily, at, rand) {
					run(daily, at(1, 3), 4, 3000, 6000, rand);
				},
			});
		},
	},
	{
		key: "point05",
		label: "top 0.05%",
		note: "About 21,000 steps a day, a warehouse picker on long shifts.",
		apply(d) {
			person(d, {
				avg: 21000,
				seed: 67,
				spread: 0.32,
				strength: 0.15,
				stride: 0.74,
				first: 17420,
				edits(daily, at, rand) {
					run(daily, at(7, 1), 7, 3500, 7200, rand);
				},
			});
		},
	},
	{
		key: "huge",
		label: "top 0.01%",
		note: "About 28,000 steps a day, a postie on a walking round, with a 21,380-step New Year's Day and a 52,640-step charity walk in September.",
		apply(d) {
			person(d, {
				avg: 28000,
				seed: 41,
				spread: 0.3,
				strength: 0.2,
				stride: 0.78,
				first: 21380,
				edits(daily, at, rand) {
					run(daily, at(3, 2), 5, 2400, 5200, rand);
					run(daily, at(10, 14), 2, 4100, 6800, rand);
					daily[at(8, 20)] = 52640;
				},
			});
		},
	},
	{
		key: "none",
		label: "none",
		note: "No step data at all this year (nothing synced to Health Connect), so the steps slide is skipped.",
		apply(d) {
			Object.assign(d.steps, {
				total: 0,
				dailyAvg: 0,
				topPercent: 0,
				activeDays: 0,
				distanceKm: 0,
				distanceLike: "",
				first: { date: "", value: 0 },
				best: { date: "", value: 0 },
				monthly: Array(12).fill(0),
				monthlyAvg: 0,
				daily: Array(365).fill(0),
			});
			Object.assign(d.streak, {
				days: 0,
				from: "",
				to: "",
				fromIndex: 0,
				toIndex: 0,
				nextBest: null,
				goalDays: 0,
			});
		},
	},
];
