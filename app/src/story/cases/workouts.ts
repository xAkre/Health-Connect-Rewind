import type { Lane } from "../slides/workouts";
import type { Year } from "../year";
import { sum } from "./shared";
import type { Case } from "./types";

type Longest = Year["workouts"]["longest"];

function workouts(
	d: Year,
	top: Lane[],
	others: { sessions: number; minutes: number },
	longest: Longest,
) {
	const w = d.workouts;

	w.top = top;
	w.sessions = sum(top.map((t) => t.sessions)) + others.sessions;
	w.minutes = sum(top.map((t) => t.minutes)) + others.minutes;
	w.avgMinutes = Math.round(w.minutes / w.sessions);
	w.longest = longest;

	const span = /^\d+m$/.test(longest.value)
		? `${Number.parseInt(longest.value, 10)}-minute`
		: longest.value;

	d.energy.best = {
		...d.energy.best,
		date: longest.date,
		why: `a ${span} ${longest.kind}`,
	};
}

const none = { sessions: 0, minutes: 0 };

export const workoutsCases: Case[] = [
	{
		key: "few",
		label: "few",
		note: "Six workouts all year: three short runs, two yoga classes and one long hike in May.",
		apply(d) {
			workouts(
				d,
				[
					{
						name: "Hiking",
						minutes: 185,
						sessions: 1,
						km: 12,
						monthly: [0, 0, 0, 0, 185, 0, 0, 0, 0, 0, 0, 0],
					},
					{
						name: "Running",
						minutes: 96,
						sessions: 3,
						km: 14,
						monthly: [30, 34, 0, 0, 0, 0, 0, 0, 32, 0, 0, 0],
					},
					{
						name: "Yoga",
						minutes: 90,
						sessions: 2,
						monthly: [0, 0, 45, 0, 0, 0, 0, 0, 0, 45, 0, 0],
					},
				],
				none,
				{ value: "3h 5m", date: "17 May", kind: "hike" },
			);
			d.heart.peak = { ...d.heart.peak, date: "13 Sep", during: "a run" };
			d.verdict.traits = ["consistent", "walker", "night owl"];
		},
	},
	{
		key: "lots",
		label: "lots",
		note: "Over a thousand sessions: a watch that logs every brisk walk, plus the gym, runs and summer rides.",
		apply(d) {
			workouts(
				d,
				[
					{
						name: "Walking",
						minutes: 14080,
						sessions: 640,
						km: 1216,
						monthly: [
							1000, 950, 1100, 1150, 1250, 1300, 1350, 1300, 1200,
							1150, 1150, 1180,
						],
					},
					{
						name: "Strength training",
						minutes: 7500,
						sessions: 150,
						monthly: [
							700, 650, 650, 600, 600, 550, 550, 550, 600, 650,
							700, 700,
						],
					},
					{
						name: "Running",
						minutes: 4320,
						sessions: 120,
						km: 720,
						monthly: [
							300, 300, 350, 380, 400, 380, 360, 360, 380, 380,
							360, 370,
						],
					},
					{
						name: "Cycling",
						minutes: 3120,
						sessions: 48,
						km: 1248,
						monthly: [
							60, 80, 200, 300, 400, 480, 520, 480, 300, 180, 60,
							60,
						],
					},
					{
						name: "Swimming",
						minutes: 910,
						sessions: 24,
						km: 36,
						monthly: [
							0, 0, 40, 60, 100, 160, 200, 180, 110, 40, 20, 0,
						],
					},
				],
				{ sessions: 22, minutes: 880 },
				{ value: "2h 31m", date: "6 Jul", kind: "ride" },
			);
		},
	},
	{
		key: "only",
		label: "one type",
		note: "Only ever runs: 94 of them, building towards a half marathon in October.",
		apply(d) {
			workouts(
				d,
				[
					{
						name: "Running",
						minutes: 3010,
						sessions: 94,
						km: 512,
						monthly: [
							180, 170, 220, 250, 260, 240, 230, 250, 300, 340,
							300, 270,
						],
					},
				],
				none,
				{ value: "1h 58m", date: "11 Oct", kind: "run" },
			);
		},
	},
	{
		key: "strength",
		label: "strength",
		note: "Mostly lifts weights, after a yoga-heavy January; nothing on top has a distance.",
		apply(d) {
			workouts(
				d,
				[
					{
						name: "Strength training",
						minutes: 8740,
						sessions: 168,
						monthly: [
							300, 400, 800, 820, 800, 780, 760, 760, 800, 820,
							840, 860,
						],
					},
					{
						name: "Yoga",
						minutes: 1980,
						sessions: 44,
						monthly: [
							600, 500, 100, 90, 80, 80, 80, 90, 90, 90, 90, 90,
						],
					},
					{
						name: "Pilates",
						minutes: 1500,
						sessions: 30,
						monthly: [
							100, 100, 150, 150, 150, 100, 100, 100, 150, 150,
							150, 100,
						],
					},
					{
						name: "Walking",
						minutes: 900,
						sessions: 22,
						km: 70,
						monthly: [
							40, 40, 60, 80, 100, 120, 120, 100, 80, 60, 50, 50,
						],
					},
				],
				none,
				{ value: "1h 42m", date: "14 Nov", kind: "strength session" },
			);
			d.heart.peak = { ...d.heart.peak, during: "a workout" };
			d.verdict.traits = ["consistent", "lifter", "night owl"];
		},
	},
	{
		key: "long",
		label: "long names",
		note: "Gym cardio under long Health Connect names; the top two finish 50 minutes apart.",
		apply(d) {
			workouts(
				d,
				[
					{
						name: "High-intensity interval training",
						minutes: 2550,
						sessions: 98,
						monthly: [
							150, 160, 180, 200, 230, 240, 250, 240, 230, 220,
							220, 230,
						],
					},
					{
						name: "Stair climbing machine",
						minutes: 2500,
						sessions: 104,
						monthly: [
							300, 280, 260, 240, 200, 160, 140, 150, 180, 200,
							190, 200,
						],
					},
					{
						name: "Rowing machine",
						minutes: 1380,
						sessions: 46,
						km: 270,
						monthly: [
							120, 120, 120, 110, 110, 110, 110, 110, 110, 120,
							120, 120,
						],
					},
					{
						name: "Elliptical",
						minutes: 1280,
						sessions: 40,
						monthly: [
							110, 110, 100, 100, 100, 110, 110, 110, 100, 110,
							110, 110,
						],
					},
					{
						name: "Open water swimming",
						minutes: 420,
						sessions: 12,
						km: 16,
						monthly: [0, 0, 0, 0, 60, 100, 120, 100, 40, 0, 0, 0],
					},
				],
				{ sessions: 8, minutes: 260 },
				{ value: "1h 10m", date: "8 Mar", kind: "row" },
			);
			d.heart.peak = { ...d.heart.peak, during: "an interval session" };
			d.verdict.traits = ["consistent", "gym-goer", "night owl"];
		},
	},
	{
		key: "none",
		label: "none",
		note: "Never logged a workout, though they walk plenty: the slide is skipped.",
		apply(d) {
			d.workouts = {
				minutes: 0,
				sessions: 0,
				avgMinutes: 0,
				longest: null as unknown as Longest,
				top: [],
			};
			d.energy.best = {
				date: d.energy.best.date,
				kcal: d.energy.best.kcal,
				workouts: [],
			} as Year["energy"]["best"];
			d.heart.peak = { ...d.heart.peak, during: "a brisk walk" };
			d.verdict.traits = ["consistent", "walker", "night owl"];
		},
	},
	{
		key: "one",
		label: "one",
		note: "Logged a single workout all year: one 34-minute, 5 km run in April.",
		apply(d) {
			workouts(
				d,
				[
					{
						name: "Running",
						minutes: 34,
						sessions: 1,
						km: 5,
						monthly: [0, 0, 0, 34, 0, 0, 0, 0, 0, 0, 0, 0],
					},
				],
				none,
				{ value: "34m", date: "4 Apr", kind: "run" },
			);
			d.heart.peak = { ...d.heart.peak, date: "4 Apr", during: "a run" };
			d.verdict.traits = ["consistent", "walker", "night owl"];
		},
	},
];
