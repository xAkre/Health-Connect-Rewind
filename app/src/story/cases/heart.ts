import type { Year } from "../year";
import type { Case } from "./types";

type Peak = { value: number; date?: string; during?: string };

type Extra = { average: number; lowOn: string; days?: number };

function resting(
	d: Year,
	monthly: (number | null)[],
	lowest: number,
	peak: Peak,
	extra: Extra,
) {
	const known = monthly.filter((v): v is number => v != null);

	d.heart.restingMonthly = monthly;
	d.heart.restingStart = known[0];
	d.heart.restingEnd = known[known.length - 1];
	d.heart.lowest = { value: lowest, during: "sleep", date: extra.lowOn };
	d.heart.peak = { ...d.heart.peak, ...peak };
	d.heart.average = extra.average;
	d.heart.days = extra.days ?? 365;
}

function rateOnly(d: Year, heart: Partial<Year["heart"]>) {
	d.heart = {
		...d.heart,
		restingStart: 0,
		restingEnd: 0,
		restingMonthly: Array(12).fill(null),
		...heart,
	};
}

export const heartCases: Case[] = [
	{
		key: "rose",
		label: "rose",
		note: "Resting rate drifted up from 64 in January to 70 by December.",
		apply(d) {
			resting(
				d,
				[64, 64, 65, 65, 66, 66, 67, 68, 68, 69, 70, 70],
				52,
				{ value: 176 },
				{ average: 77, lowOn: "18 Jan" },
			);
		},
	},
	{
		key: "steady",
		label: "steady",
		note: "Resting rate sat between 59 and 61 all year, ending where it started at 60.",
		apply(d) {
			resting(
				d,
				[60, 61, 60, 59, 60, 60, 61, 60, 59, 60, 61, 60],
				47,
				{ value: 179 },
				{ average: 70, lowOn: "7 Mar" },
			);
		},
	},
	{
		key: "dip",
		label: "dip",
		note: "Trained hard through spring: resting rate fell from 63 to 57 by June, then drifted back to 63.",
		apply(d) {
			resting(
				d,
				[63, 62, 61, 59, 58, 57, 57, 58, 59, 61, 62, 63],
				46,
				{ value: 188 },
				{ average: 71, lowOn: "14 Jun" },
			);
		},
	},
	{
		key: "athlete",
		label: "athlete",
		note: "An endurance athlete: resting rate in the 40s all year, easing from 48 to 44.",
		apply(d) {
			resting(
				d,
				[48, 47, 47, 46, 46, 45, 45, 44, 44, 45, 44, 44],
				37,
				{ value: 192 },
				{ average: 57, lowOn: "26 Oct" },
			);
		},
	},
	{
		key: "high",
		label: "high",
		note: "Started the year at 89 at rest and eased down to 81, a big drop.",
		apply(d) {
			resting(
				d,
				[89, 88, 88, 87, 86, 85, 84, 83, 83, 82, 81, 81],
				68,
				{ value: 164 },
				{ average: 94, lowOn: "3 Dec" },
			);
		},
	},
	{
		key: "none",
		label: "none",
		note: "Never wore anything that measures heart rate: no readings at all, so the slide is skipped.",
		apply(d) {
			d.heart = {
				restingStart: 0,
				restingEnd: 0,
				restingMonthly: Array(12).fill(0),
				peak: { value: 0, date: "", during: "" },
				lowest: { value: 0, during: "" },
			};
		},
	},
	{
		key: "late",
		label: "late start",
		note: "Got a watch in May (the phone counted steps all year) and left it off for August.",
		apply(d) {
			resting(
				d,
				[null, null, null, null, 74, 73, 72, null, 71, 70, 70, 69],
				58,
				{ value: 171 },
				{ average: 81, lowOn: "19 Nov", days: 214 },
			);
		},
	},
	{
		key: "rateonly",
		label: "heart rate only",
		note: "A phone app that writes plain heart rate samples all year but never a resting heart rate.",
		apply(d) {
			rateOnly(d, {
				average: 76,
				days: 352,
				peak: { value: 171, date: "14 Jun", during: "a workout" },
				lowest: { value: 49, during: "sleep", date: "2 Feb" },
			});
		},
	},
	{
		key: "little",
		label: "two weeks",
		note: "Borrowed a watch for two weeks in March: plain heart rate only, no workouts or sleep logged.",
		apply(d) {
			rateOnly(d, {
				average: 74,
				days: 14,
				peak: { value: 151, date: "12 Mar", during: "" },
				lowest: { value: 55, during: "", date: "9 Mar" },
			});
		},
	},
	{
		key: "december",
		label: "one month",
		note: "A new watch from 2 December: a month of heart rate and resting readings.",
		apply(d) {
			resting(
				d,
				[
					null,
					null,
					null,
					null,
					null,
					null,
					null,
					null,
					null,
					null,
					null,
					63,
				],
				52,
				{ value: 158, date: "6 Dec", during: "a brisk walk" },
				{ average: 75, lowOn: "20 Dec", days: 30 },
			);
		},
	},
	{
		key: "extremes",
		label: "extremes",
		note: "A young runner: peaked at 214 in a race, and rests in the high 30s, down to 34 asleep.",
		apply(d) {
			resting(
				d,
				[42, 42, 41, 41, 40, 40, 39, 39, 39, 38, 38, 38],
				34,
				{ value: 214, date: "21 Sep", during: "a race" },
				{ average: 57, lowOn: "4 Feb" },
			);
		},
	},
];
