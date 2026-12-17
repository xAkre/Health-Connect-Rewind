import { seeded } from "../random";
import { verdictFor } from "../slides/verdict";
import type { Year } from "../year";
import { sum } from "./shared";
import { none, summaryCases } from "./summary";
import type { Case } from "./types";

function like(d: Year, key: string) {
	const found = summaryCases.find((c) => c.key === key);

	if (!found) {
		throw new Error(`summary case "${key}" is missing`);
	}

	found.apply(d);
}

function judge(d: Year) {
	const { type, traits, reason } = verdictFor(d);

	d.verdict = { type, traits, reason };
}

function short(d: Year) {
	const rand = seeded(915);
	const from = 350;
	const goal = 8000;
	const daily = Array.from({ length: 365 }, (_, i) =>
		i < from ? 0 : Math.round(5200 + rand() * 6800),
	);

	daily[from + 3] = 7400;
	daily[from + 9] = 4100;

	const total = sum(daily);
	const best = daily.indexOf(Math.max(...daily));
	const date = (i: number) => `${i - d.monthStart[11] + 1} Dec`;
	let run = { days: 0, fromIndex: 0, toIndex: 0 };
	let current = 0;

	daily.forEach((v, i) => {
		current = v >= goal ? current + 1 : 0;

		if (current > run.days) {
			run = { days: current, fromIndex: i - current + 1, toIndex: i };
		}
	});

	d.steps = {
		...d.steps,
		daily,
		total,
		dailyAvg: Math.round(total / 15),
		activeDays: daily.filter((v) => v >= 5000).length,
		distanceKm: Math.round(total * 0.00075),
		first: { date: date(from), value: daily[from] },
		best: { date: date(best), value: daily[best] },
		monthly: [...Array(11).fill(0), Math.round(total / 1000)],
		peak: {
			month: "December",
			index: 11,
			value: Math.round(total / 1000),
			vsAverage: 0,
		},
	};
	d.streak = {
		days: run.days,
		from: run.days ? date(run.fromIndex) : "",
		to: run.days ? date(run.toIndex) : "",
		fromIndex: run.fromIndex,
		toIndex: run.toIndex,
		goal,
		nextBest: { days: 0, from: "", to: "" },
		goalDays: daily.filter((v) => v >= goal).length,
	};

	const nightly = Array.from({ length: 365 }, (_, i) =>
		i < from + 2 ? 0 : Math.round((6.4 + rand() * 1.6) * 10) / 10,
	);
	const hours = sum(nightly);
	const avg = hours / nightly.filter((v) => v > 0).length;

	d.sleep = {
		...d.sleep,
		nightly,
		hours: Math.round(hours),
		fullDays: Math.floor(hours / 24),
		avgNight: `${Math.floor(avg)}h ${Math.round((avg % 1) * 60)}m`,
		avgNightHours: Math.round(avg * 10) / 10,
	};
	d.heart = {
		restingStart: 0,
		restingEnd: 0,
		restingMonthly: [...Array(11).fill(0), 64],
		peak: { value: 151, date: date(best), during: "a brisk walk" },
		lowest: { value: 52, during: "sleep" },
	};
	none.water(d);
	d.workouts = {
		minutes: 95,
		sessions: 3,
		avgMinutes: 32,
		longest: { value: "41m", date: date(best), kind: "walk" },
		top: [{ name: "Walking", minutes: 95, sessions: 3, km: 9 }],
	};
	d.energy = {
		...d.energy,
		totalKcal: 33640,
		activeKcal: 5120,
		activeDailyAvg: 341,
		activeMonthly: [...Array(11).fill(0), 5.1],
		best: { date: date(best), kcal: 610, workouts: [], why: "a long walk" },
	};
}

export const statsCases: Case[] = [
	{
		key: "sparse",
		label: "steps and sleep",
		note: "A phone in the pocket and a sleep app: about 3,000 steps a day and short nights, nothing else logged. No two goal days in a row, so the goal days are counted instead of a streak.",
		apply(d) {
			like(d, "low");
			none.heart(d);
			none.water(d);
			none.workouts(d);
			none.energy(d);
			judge(d);
		},
	},
	{
		key: "heavy",
		label: "heavy",
		note: "Every number at its widest: 28,000 steps a day, a thousand-plus workouts led by open water swimming, 1.2 million calories, a 247-day streak.",
		apply(d) {
			like(d, "high");
			d.workouts.top[0].name = "Open water swimming";
			judge(d);
		},
	},
	{
		key: "noworkouts",
		label: "no workouts",
		note: "The sample year without a single workout logged: the workouts chapter goes and the rest close up.",
		apply(d) {
			none.workouts(d);
			judge(d);
		},
	},
	{
		key: "rose",
		label: "heart rose",
		note: "A lifter whose resting heart rate rose (63 to 69), whose top activity has a long name, and who never logged water.",
		apply(d) {
			like(d, "strength");
			d.heart.restingStart = 63;
			d.heart.restingEnd = 69;
			d.heart.restingMonthly = Array.from({ length: 12 }, (_, m) =>
				Math.round(63 + (6 * m) / 11),
			);
			d.workouts.top[0].name = "High-intensity interval training";
			none.water(d);
			judge(d);
		},
	},
	{
		key: "stepsonly",
		label: "steps only",
		note: "A phone and no watch: only steps, so one chapter and its habits.",
		apply(d) {
			like(d, "steps");
			judge(d);
		},
	},
	{
		key: "short",
		label: "15 days",
		note: "A record that began on 17 December: too few months for a busiest month, one month of resting heart rate (one figure, no change), three workouts.",
		apply(d) {
			short(d);
			judge(d);
		},
	},
];
