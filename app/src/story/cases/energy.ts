import type { Year } from "../year";
import type { Case } from "./types";

type Workout = { kind: string; minutes: number };

type Best = Year["energy"]["best"] & { workouts?: Workout[] };

function energy(
	d: Year,
	{
		totalKcal,
		activeMonthly,
		best,
	}: { totalKcal: number; activeMonthly: number[]; best: Best },
) {
	const activeKcal = Math.round(
		activeMonthly.reduce((a, b) => a + b, 0) * 1000,
	);

	d.energy = {
		totalKcal,
		activeKcal,
		activeDailyAvg: Math.round(activeKcal / 365),
		activeMonthly,
		best,
		pizzas: Math.round(activeKcal / 2270),
		marathons: Math.round(activeKcal / 2600),
	};
}

function setBest(d: Year, best: Best) {
	d.energy.best = best;
}

function empty(d: Year, totalKcal: number) {
	d.energy = {
		totalKcal,
		activeKcal: 0,
		activeDailyAvg: 0,
		activeMonthly: Array(12).fill(0),
		best: { date: "", kcal: 0 },
		pizzas: 0,
		marathons: 0,
	};
}

export const energyCases: Case[] = [
	{
		key: "low",
		label: "low",
		note: "Small and mostly sedentary: about 1,590 kcal a day in all, 89 of them active; their biggest day was a long day on foot with no workout logged.",
		apply(d) {
			energy(d, {
				totalKcal: 581240,
				activeMonthly: [
					2.3, 2.2, 2.6, 2.8, 3.0, 3.4, 3.1, 3.0, 2.7, 2.6, 2.4, 2.5,
				],
				best: { date: "14 Jun", kcal: 690 },
			});
		},
	},
	{
		key: "high",
		label: "high",
		note: "Large and very active: about 3,800 kcal a day in all (a seven-figure year), 1,210 of them active; their biggest day was a long spring ride.",
		apply(d) {
			energy(d, {
				totalKcal: 1386920,
				activeMonthly: [
					30.2, 31.0, 36.4, 39.8, 41.2, 42.6, 44.0, 43.1, 38.5, 34.0,
					29.6, 31.4,
				],
				best: {
					date: "19 Apr",
					kcal: 4860,
					workouts: [{ kind: "ride", minutes: 365 }],
				},
			});
			d.workouts.longest = {
				value: "6h 05m",
				date: "19 Apr",
				kind: "ride",
			};
		},
	},
	{
		key: "ultra",
		label: "5-digit day",
		note: "An ultrarunner whose biggest day was a 100-mile race in late June: 10,640 kcal in one day, eleven times their usual 980.",
		apply(d) {
			energy(d, {
				totalKcal: 986410,
				activeMonthly: [
					26.8, 25.1, 29.4, 30.2, 32.6, 39.0, 30.1, 31.5, 29.8, 29.0,
					26.4, 27.8,
				],
				best: {
					date: "27 Jun",
					kcal: 10640,
					workouts: [{ kind: "run", minutes: 1308 }],
				},
			});
			d.workouts.longest = {
				value: "21h 48m",
				date: "27 Jun",
				kind: "run",
			};
		},
	},
	{
		key: "unlogged",
		label: "no workout",
		note: "Like the sample, but their biggest day was in early January with no workout logged and an ordinary step count (a day on the slopes, say).",
		apply(d) {
			setBest(d, { date: "3 Jan", kcal: 1060, workouts: [] });
		},
	},
	{
		key: "two",
		label: "2 workouts",
		note: "Like the sample, but their biggest day was an October double: a 52-minute run in the morning and a 45-minute strength session after work.",
		apply(d) {
			setBest(d, {
				date: "11 Oct",
				kcal: 1520,
				workouts: [
					{ kind: "run", minutes: 52 },
					{ kind: "strength", minutes: 45 },
				],
			});
		},
	},
	{
		key: "three",
		label: "3 workouts",
		note: "Like the sample, but their biggest day was a June triathlon practice: a swim, a ride and a run, 2h 40m in all.",
		apply(d) {
			setBest(d, {
				date: "6 Jun",
				kcal: 2140,
				workouts: [
					{ kind: "swim", minutes: 40 },
					{ kind: "ride", minutes: 90 },
					{ kind: "run", minutes: 30 },
				],
			});
		},
	},
	{
		key: "moving",
		label: "active only",
		note: "Like the sample, but only active calories were recorded (no total burn, so no resting burn either).",
		apply(d) {
			d.energy.totalKcal = 0;
		},
	},
	{
		key: "totalonly",
		label: "total only",
		note: "Only a yearly total burn, with no active calories or day-by-day data: the slide is skipped.",
		apply(d) {
			empty(d, 912640);
		},
	},
	{
		key: "none",
		label: "none",
		note: "No calories recorded at all: the slide is skipped.",
		apply(d) {
			empty(d, 0);
		},
	},
	{
		key: "steady",
		label: "steady",
		note: "Every day much alike: about 620 active kcal a day, all year; their biggest day, a December hike, was only half as much again.",
		apply(d) {
			energy(d, {
				totalKcal: 858120,
				activeMonthly: [
					18.6, 17.0, 19.1, 18.8, 19.3, 18.7, 19.4, 19.2, 18.5, 19.0,
					18.4, 19.3,
				],
				best: {
					date: "29 Dec",
					kcal: 940,
					workouts: [{ kind: "hike", minutes: 110 }],
				},
			});
			d.workouts.longest = {
				value: "1h 50m",
				date: "29 Dec",
				kind: "hike",
			};
		},
	},
];
