import type { Best, DayWorkout, Records, Workout, Year } from "../year";
import { sum } from "./shared";
import type { Case } from "./types";

type Row = [string, number, string?];

const marks = (rows: Row[], kind?: string): Best[] =>
	rows.map(([date, value, k]) => ({
		date,
		value,
		...(k || kind ? { kind: k || kind } : {}),
	}));

function person(
	d: Year,
	{
		top,
		longest,
		records,
		best,
		during,
		traits,
	}: {
		top: Workout[];
		longest: Year["workouts"]["longest"];
		records: Records;
		best?: { date: string; kcal: number; workouts: DayWorkout[] };
		during?: string;
		traits?: string[];
	},
) {
	const w = d.workouts;

	w.top = [...top].sort((a, b) => b.minutes - a.minutes);
	w.sessions = sum(top.map((t) => t.sessions));
	w.minutes = sum(top.map((t) => t.minutes));
	w.avgMinutes = Math.round(w.minutes / w.sessions);
	w.longest = longest;
	d.records = records;

	if (best) {
		d.energy.best = best;
	}

	if (during) {
		d.heart.peak = { ...d.heart.peak, during };
	}

	if (traits) {
		d.verdict.traits = traits;
	}
}

export const recordsCases: Case[] = [
	{
		key: "cyclist",
		label: "cyclist",
		note: "Rides most. One 204 km September ride holds all three records: whole km in the hundreds, 8h 05m, 4,630 kcal.",
		apply(d) {
			person(d, {
				top: [
					{
						name: "Cycling",
						minutes: 14200,
						sessions: 168,
						km: 6120,
					},
					{ name: "Running", minutes: 1600, sessions: 40, km: 260 },
					{ name: "Strength training", minutes: 1050, sessions: 30 },
				],
				longest: { value: "8h 05m", date: "13 Sep", kind: "ride" },
				records: {
					distance: {
						type: "Cycling",
						marks: marks([
							["3 Jan", 28.4],
							["11 Jan", 41.0],
							["8 Feb", 56.2],
							["15 Mar", 74.5],
							["12 Apr", 96.0],
							["17 May", 118.3],
							["21 Jun", 142.6],
							["13 Sep", 204.1],
						]),
					},
					duration: {
						marks: marks(
							[
								["3 Jan", 65],
								["11 Jan", 95],
								["15 Mar", 180],
								["21 Jun", 330],
								["13 Sep", 485],
							],
							"ride",
						),
					},
					calories: {
						marks: marks(
							[
								["3 Jan", 620],
								["11 Jan", 910],
								["15 Mar", 1720],
								["21 Jun", 3150],
								["13 Sep", 4630],
							],
							"ride",
						),
					},
				},
				best: {
					date: "13 Sep",
					kcal: 4880,
					workouts: [{ kind: "ride", minutes: 485 }],
				},
				during: "a ride",
				traits: ["consistent", "cyclist", "night owl"],
			});
		},
	},
	{
		key: "many",
		label: "21 records",
		note: "Took up running in January: their longest run went up 14 times (2 km to 12.4 km), mostly in the first two months. No calorie readings, so two bests.",
		apply(d) {
			person(d, {
				top: [
					{ name: "Running", minutes: 5310, sessions: 158, km: 790 },
					{ name: "Walking", minutes: 2400, sessions: 60, km: 250 },
				],
				longest: { value: "1h 18m", date: "4 Oct", kind: "run" },
				records: {
					distance: {
						type: "Running",
						marks: marks([
							["5 Jan", 2.0],
							["8 Jan", 2.3],
							["12 Jan", 2.6],
							["15 Jan", 3.0],
							["19 Jan", 3.1],
							["26 Jan", 3.5],
							["2 Feb", 4.0],
							["9 Feb", 4.2],
							["23 Feb", 5.0],
							["15 Mar", 5.3],
							["5 Apr", 6.0],
							["3 May", 7.1],
							["14 Jun", 8.0],
							["30 Aug", 10.0],
							["4 Oct", 12.4],
						]),
					},
					duration: {
						marks: marks(
							[
								["5 Jan", 14],
								["12 Jan", 18],
								["2 Feb", 26],
								["23 Feb", 32],
								["5 Apr", 39],
								["14 Jun", 52],
								["30 Aug", 64],
								["4 Oct", 78],
							],
							"run",
						),
					},
				},
				best: {
					date: "4 Oct",
					kcal: 1120,
					workouts: [{ kind: "run", minutes: 78 }],
				},
			});
		},
	},
	{
		key: "early",
		label: "early records",
		note: "Ran 14.2 km on 21 February and never went further or longer again, though they kept running all year.",
		apply(d) {
			person(d, {
				top: [
					{ name: "Running", minutes: 2900, sessions: 80, km: 470 },
					{ name: "Yoga", minutes: 900, sessions: 30 },
				],
				longest: { value: "1h 24m", date: "21 Feb", kind: "run" },
				records: {
					distance: {
						type: "Running",
						marks: marks([
							["3 Jan", 6.0],
							["17 Jan", 8.5],
							["21 Feb", 14.2],
						]),
					},
					duration: {
						marks: marks([
							["3 Jan", 36, "run"],
							["21 Feb", 84, "run"],
						]),
					},
				},
				best: {
					date: "21 Feb",
					kcal: 1190,
					workouts: [{ kind: "run", minutes: 84 }],
				},
			});
		},
	},
	{
		key: "strength",
		label: "no distance",
		note: "Lifts weights, with yoga and Pilates, and nothing with a distance: their longest workout and biggest burn are told.",
		apply(d) {
			person(d, {
				top: [
					{ name: "Strength training", minutes: 8740, sessions: 168 },
					{ name: "Yoga", minutes: 1980, sessions: 44 },
					{ name: "Pilates", minutes: 1500, sessions: 30 },
				],
				longest: {
					value: "1h 42m",
					date: "14 Nov",
					kind: "strength session",
				},
				records: {
					duration: {
						marks: marks([
							["6 Jan", 38, "strength session"],
							["13 Jan", 52, "strength session"],
							["3 Mar", 65, "yoga session"],
							["9 May", 78, "strength session"],
							["14 Nov", 102, "strength session"],
						]),
					},
					calories: {
						marks: marks(
							[
								["6 Jan", 210],
								["13 Jan", 290],
								["9 May", 410],
								["2 Oct", 540],
							],
							"strength session",
						),
					},
				},
				best: {
					date: "2 Oct",
					kcal: 790,
					workouts: [{ kind: "strength session", minutes: 95 }],
				},
				during: "a workout",
				traits: ["consistent", "lifter", "night owl"],
			});
		},
	},
	{
		key: "burn",
		label: "calories",
		note: "Indoor classes, always 45 to 50 minutes, so the longest barely moved while the biggest burn went up six times. Nothing with a distance.",
		apply(d) {
			person(d, {
				top: [
					{
						name: "High-intensity interval training",
						minutes: 6300,
						sessions: 140,
					},
					{ name: "Stationary biking", minutes: 2700, sessions: 60 },
					{ name: "Yoga", minutes: 900, sessions: 20 },
				],
				longest: { value: "50m", date: "1 Jun", kind: "spin class" },
				records: {
					duration: {
						marks: marks([
							["3 Jan", 45, "HIIT session"],
							["1 Jun", 50, "spin class"],
						]),
					},
					calories: {
						marks: marks(
							[
								["3 Jan", 380],
								["24 Jan", 420],
								["2 Mar", 465],
								["13 Apr", 510, "spin class"],
								["6 Jul", 560],
								["21 Sep", 610],
								["9 Nov", 655],
							],
							"HIIT session",
						),
					},
				},
				best: {
					date: "9 Nov",
					kcal: 980,
					workouts: [{ kind: "HIIT session", minutes: 45 }],
				},
				during: "an interval session",
				traits: ["consistent", "gym-goer", "night owl"],
			});
		},
	},
	{
		key: "swimmer",
		label: "swimmer",
		note: "Swims most: their longest swim went from 750 m to 3,800 m, shown in metres.",
		apply(d) {
			person(d, {
				top: [
					{ name: "Swimming", minutes: 4300, sessions: 96, km: 212 },
					{ name: "Running", minutes: 900, sessions: 30, km: 150 },
				],
				longest: { value: "1h 22m", date: "2 Aug", kind: "swim" },
				records: {
					distance: {
						type: "Swimming",
						marks: marks([
							["4 Jan", 0.75],
							["18 Jan", 1.0],
							["15 Feb", 1.5],
							["29 Mar", 2.0],
							["10 May", 2.5],
							["2 Aug", 3.8],
						]),
					},
					duration: {
						marks: marks(
							[
								["4 Jan", 30],
								["18 Jan", 35],
								["29 Mar", 48],
								["2 Aug", 82],
							],
							"swim",
						),
					},
					calories: {
						marks: marks(
							[
								["4 Jan", 280],
								["18 Jan", 330],
								["29 Mar", 450],
								["2 Aug", 760],
							],
							"swim",
						),
					},
				},
				best: {
					date: "2 Aug",
					kcal: 1010,
					workouts: [{ kind: "swim", minutes: 82 }],
				},
				during: "a swim",
				traits: ["consistent", "swimmer", "night owl"],
			});
		},
	},
	{
		key: "hours",
		label: "hours",
		note: "Runs, rides and long hikes: the longest workout reached 6h 20m on a hike, the furthest run 10.4 km in June.",
		apply(d) {
			person(d, {
				top: [
					{ name: "Running", minutes: 1900, sessions: 60, km: 300 },
					{ name: "Hiking", minutes: 2800, sessions: 14, km: 196 },
					{ name: "Cycling", minutes: 1500, sessions: 20, km: 520 },
				],
				longest: { value: "6h 20m", date: "8 Aug", kind: "hike" },
				records: {
					distance: {
						type: "Running",
						marks: marks([
							["2 Jan", 5.0],
							["30 Jan", 8.1],
							["7 Jun", 10.4],
						]),
					},
					duration: {
						marks: marks([
							["2 Jan", 32, "run"],
							["30 Jan", 49, "run"],
							["21 Feb", 80, "hike"],
							["18 Apr", 165, "hike"],
							["17 May", 250, "hike"],
							["8 Aug", 380, "hike"],
						]),
					},
					calories: {
						marks: marks([
							["2 Jan", 330, "run"],
							["30 Jan", 510, "run"],
							["21 Feb", 560, "hike"],
							["18 Apr", 1050, "hike"],
							["17 May", 1620, "hike"],
							["8 Aug", 2380, "hike"],
						]),
					},
				},
				best: {
					date: "8 Aug",
					kcal: 2560,
					workouts: [{ kind: "hike", minutes: 380 }],
				},
				traits: ["consistent", "hiker", "night owl"],
			});
		},
	},
	{
		key: "once",
		label: "one best",
		note: "Only yoga, with no distance or calorie readings: one best, raised once (a 45-minute class in January, then an hour in February).",
		apply(d) {
			person(d, {
				top: [{ name: "Yoga", minutes: 1500, sessions: 30 }],
				longest: {
					value: "1h 00m",
					date: "3 Feb",
					kind: "yoga session",
				},
				records: {
					duration: {
						type: "Yoga",
						marks: marks([
							["8 Jan", 45],
							["3 Feb", 60],
						]),
					},
				},
				best: {
					date: d.energy.best.date,
					kcal: d.energy.best.kcal,
					workouts: [],
				},
				during: "a brisk walk",
				traits: ["consistent", "walker", "night owl"],
			});
		},
	},
	{
		key: "never",
		label: "never beaten",
		note: "A five-hour New Year's Day hike that nothing after it topped, and a first walk that stayed the furthest: bests, but the bar never went up.",
		apply(d) {
			person(d, {
				top: [
					{ name: "Walking", minutes: 1200, sessions: 40, km: 110 },
					{ name: "Hiking", minutes: 300, sessions: 1, km: 18 },
				],
				longest: { value: "5h 00m", date: "1 Jan", kind: "hike" },
				records: {
					distance: {
						type: "Walking",
						marks: marks([["2 Jan", 4.0]]),
					},
					duration: { marks: marks([["1 Jan", 300, "hike"]]) },
					calories: { marks: marks([["1 Jan", 1400, "hike"]]) },
				},
				best: {
					date: "1 Jan",
					kcal: 1650,
					workouts: [{ kind: "hike", minutes: 300 }],
				},
				traits: ["consistent", "walker", "night owl"],
			});
		},
	},
	{
		key: "one",
		label: "one workout",
		note: "A single 34-minute run all year: nothing to beat, so the slide is skipped.",
		apply(d) {
			person(d, {
				top: [{ name: "Running", minutes: 34, sessions: 1, km: 5 }],
				longest: { value: "34m", date: "4 Apr", kind: "run" },
				records: {
					distance: {
						type: "Running",
						marks: marks([["4 Apr", 5.0]]),
					},
					duration: {
						type: "Running",
						marks: marks([["4 Apr", 34]]),
					},
				},
				best: {
					date: "4 Apr",
					kcal: 690,
					workouts: [{ kind: "run", minutes: 34 }],
				},
				traits: ["consistent", "walker", "night owl"],
			});
		},
	},
	{
		key: "none",
		label: "none",
		note: "Never logged a workout: the slide is skipped.",
		apply(d) {
			d.workouts = {
				minutes: 0,
				sessions: 0,
				avgMinutes: 0,
				longest: { value: "", date: "", kind: "" },
				top: [],
			};
			d.records = {};
			d.energy.best = {
				date: d.energy.best.date,
				kcal: d.energy.best.kcal,
				workouts: [],
			};
			d.heart.peak = { ...d.heart.peak, during: "a brisk walk" };
			d.verdict.traits = ["consistent", "walker", "night owl"];
		},
	},
];
