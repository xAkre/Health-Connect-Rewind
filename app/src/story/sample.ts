import { seeded } from "./random";
import type { Year } from "./year";

const months = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const monthStart = daysInMonth.map((_, m) =>
	daysInMonth.slice(0, m).reduce((a, b) => a + b, 0),
);

const stepsMonthly = [
	210, 198, 265, 280, 301, 412, 340, 320, 262, 232, 190, 205,
];

const goal = 8000;

export function sampleYear(): Year {
	const rand = seeded(2026);
	const day = (m: number, d: number) => monthStart[m] + d - 1;
	const daily: number[] = [];

	for (let m = 0; m < 12; m++) {
		const mean = (stepsMonthly[m] * 1000) / daysInMonth[m];

		for (let d = 0; d < daysInMonth[m]; d++) {
			daily.push(Math.round(mean * (0.5 + rand())));
		}
	}

	const forceRun = (from: number, to: number) => {
		for (let i = from; i <= to; i++) {
			daily[i] = Math.max(daily[i], goal + Math.round(rand() * 5000));
		}

		if (from > 0) {
			daily[from - 1] = Math.min(
				daily[from - 1],
				goal - 1500 - Math.round(rand() * 2000),
			);
		}

		if (to < 364) {
			daily[to + 1] = Math.min(
				daily[to + 1],
				goal - 1500 - Math.round(rand() * 2000),
			);
		}
	};

	forceRun(day(2, 3), day(3, 12));
	forceRun(day(8, 5), day(8, 27));

	const protectedDay = (i: number) =>
		(i >= day(2, 2) && i <= day(3, 13)) ||
		(i >= day(8, 4) && i <= day(8, 28));

	for (let i = 0, run = 0; i < 365; i++) {
		run = daily[i] >= goal ? run + 1 : 0;

		if (run > 20 && !protectedDay(i)) {
			daily[i] = goal - 2000;
			run = 0;
		}
	}

	daily[day(0, 1)] = 4212;

	for (let i = 0; i < 365; i++) {
		daily[i] = Math.min(daily[i], 24000);
	}

	daily[day(5, 14)] = 31204;

	const goalDays = daily.filter((v) => v >= goal).length;
	const activeDays = daily.filter((v) => v >= 5000).length;

	const nightly = Array.from(
		{ length: 365 },
		(_, i) =>
			Math.round(
				Math.max(
					5.2,
					Math.min(
						9.3,
						7.4 + 0.45 * Math.sin(i / 58) + (rand() - 0.5) * 1.8,
					),
				) * 10,
			) / 10,
	);

	nightly[0] = 9.7;
	nightly[day(5, 14)] = 3.8;

	return {
		year: 2026,
		months: [...months],
		daysInMonth: [...daysInMonth],
		monthStart: [...monthStart],
		steps: {
			total: 3214567,
			dailyAvg: 8807,
			topPercent: 10,
			activeDays,
			distanceKm: 2410,
			distanceLike: "London to Moscow",
			first: { date: "1 Jan", value: 4212 },
			best: { date: "14 Jun", value: 31204 },
			monthly: [...stepsMonthly],
			monthlyAvg: 268,
			peak: { month: "June", index: 5, value: 412, vsAverage: 54 },
			quietest: { month: "November", index: 10, value: 190 },
			daily,
		},
		heart: {
			restingStart: 62,
			restingEnd: 58,
			restingMonthly: [62, 62, 61, 61, 60, 60, 59, 59, 59, 58, 58, 58],
			peak: { value: 182, date: "9 Jul", during: "a run" },
			lowest: { value: 44, during: "sleep", date: "12 Nov" },
			average: 71,
			days: 365,
		},
		sleep: {
			hours: 2701,
			fullDays: 112,
			avgNight: "7h 24m",
			avgNightHours: 7.4,
			longest: { date: "1 Jan", value: "9h 42m" },
			shortest: { date: "14 Jun", value: "3h 48m", hours: 3.8 },
			bedtime: "00:40",
			wake: "08:04",
			type: "Night Owl",
			nightly,
		},
		water: {
			litres: 1240,
			dailyAvg: 3.4,
			best: { date: "2 Aug", value: 5.1 },
			glasses: 4960,
			glassesPerDay: 14,
			bathtubs: 6.2,
		},
		streak: {
			days: 41,
			from: "3 Mar",
			to: "12 Apr",
			fromIndex: day(2, 3),
			toIndex: day(3, 12),
			goal,
			nextBest: { days: 23, from: "5 Sep", to: "27 Sep" },
			goalDays,
		},
		workouts: {
			minutes: 10590,
			sessions: 312,
			avgMinutes: 34,
			longest: { value: "2h 14m", date: "22 Aug", kind: "ride" },
			top: [
				{ name: "Running", minutes: 4210, sessions: 132, km: 722 },
				{ name: "Cycling", minutes: 2980, sessions: 74, km: 1192 },
				{ name: "Strength", minutes: 1640, sessions: 51 },
				{ name: "Yoga", minutes: 1120, sessions: 38 },
				{ name: "Swimming", minutes: 640, sessions: 17, km: 30 },
			],
		},
		energy: {
			totalKcal: 912640,
			activeKcal: 168420,
			activeDailyAvg: 461,
			activeMonthly: [
				12.1, 11.4, 14.2, 15.0, 15.8, 18.6, 16.9, 16.2, 13.9, 12.8,
				10.4, 11.1,
			],
			best: { date: "22 Aug", kcal: 1480, why: "a 2h 14m ride" },
			pizzas: 74,
			marathons: 65,
		},
		verdict: {
			type: "The Steady Striver",
			traits: ["consistent", "runner", "night owl"],
			reason: `${activeDays} active days out of 365, and not one month under twenty`,
		},
	};
}
