import { seeded } from "../random";
import { recordedOnly, stepsFigures, sum } from "./shared";
import type { Case } from "./types";

export const introCases: Case[] = [
	{
		key: "late",
		label: "late start",
		note: "Installed on 14 September, so the year is recorded from there to 31 December.",
		apply(d) {
			recordedOnly(d, d.monthStart[8] + 13, d.monthStart[11] + 30);
		},
	},
	{
		key: "short",
		label: "2 weeks",
		note: "Installed on 1 December and opened Rewind on the 16th: fifteen days of data.",
		apply(d) {
			recordedOnly(d, d.monthStart[11], d.monthStart[11] + 14);
		},
	},
	{
		key: "low",
		label: "low",
		note: "A gentle year: just under 2,000 steps a day, yoga and swimming, and a week of long walks in August.",
		apply(d) {
			const rand = seeded(301);
			const mean = [
				1.7, 1.6, 1.9, 2.0, 2.2, 2.3, 2.4, 2.4, 2.1, 1.9, 1.7, 1.8,
			];
			const daily: number[] = [];

			d.months.forEach((_, m) => {
				for (let i = 0; i < d.daysInMonth[m]; i++) {
					daily.push(
						Math.max(
							120,
							Math.round(
								mean[m] * 1000 * (0.25 + 1.5 * rand() ** 1.3),
							),
						),
					);
				}
			});

			for (let i = 0; i < 6; i++) {
				daily[d.monthStart[7] + 2 + i] =
					8200 + Math.round(rand() * 3600);
			}

			daily[d.monthStart[3] + 17] = 9140;
			d.steps.daily = daily;
			stepsFigures(d);

			const best = d.steps.best.date;

			d.heart.peak = { value: 138, date: best, during: "a long walk" };
			d.workouts = {
				minutes: 2560,
				sessions: 78,
				avgMinutes: 33,
				longest: { value: "1h 10m", date: "14 Jun", kind: "swim" },
				top: [
					{ name: "Yoga", minutes: 1480, sessions: 42 },
					{ name: "Swimming", minutes: 720, sessions: 24, km: 29 },
					{ name: "Strength", minutes: 360, sessions: 12 },
				],
			};

			const activeMonthly = [
				3.9, 3.6, 4.3, 4.5, 4.9, 5.1, 5.0, 6.8, 4.6, 4.2, 3.8, 4.0,
			];
			const activeKcal = Math.round(sum(activeMonthly) * 1000);

			d.energy = {
				...d.energy,
				totalKcal: 748200,
				activeKcal,
				activeMonthly,
				activeDailyAvg: Math.round(activeKcal / 365),
				best: { date: best, kcal: 640 },
				pizzas: Math.round(activeKcal / 2270),
				marathons: Math.round(activeKcal / 2600),
			};
			d.verdict = {
				type: "The Gentle Mover",
				traits: ["steady", "swimmer", "night owl"],
				reason: "Yoga most weeks, and a week of long walks in August",
			};
		},
	},
];
