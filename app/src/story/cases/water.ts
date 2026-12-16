import type { DayValue, Year } from "../year";
import type { Case } from "./types";

function water(d: Year, litres: number, best: DayValue) {
	const avg = litres / 365;

	Object.assign(d.water, {
		litres,
		dailyAvg: Math.round(avg * 10) / 10,
		best,
		glasses: litres * 4,
		glassesPerDay: Math.round(avg * 4),
		bathtubs: Math.round(litres / 20) / 10,
	});
}

export const waterCases: Case[] = [
	{
		key: "sparse",
		label: "sparse",
		note: "Logs water now and then: about 60 days of the year, 80 litres in all (0.4 of a bathtub).",
		apply(d) {
			water(d, 80, { date: "11 May", value: 2.4 });
		},
	},
	{
		key: "one",
		label: "1 bathtub",
		note: "Logs a few glasses most days, about 0.7 litres a day: 255 litres (1.3 bathtubs).",
		apply(d) {
			water(d, 255, { date: "19 Jul", value: 1.9 });
		},
	},
	{
		key: "low",
		label: "low",
		note: "About a litre a day, every day: 365 litres (1.8 bathtubs, so it rounds up to two).",
		apply(d) {
			water(d, 365, { date: "3 Jun", value: 2.6 });
		},
	},
	{
		key: "mid",
		label: "mid",
		note: "About 1.8 litres a day: 660 litres (3.3 bathtubs, the part-filled one ends a row).",
		apply(d) {
			water(d, 660, { date: "27 Aug", value: 3.4 });
		},
	},
	{
		key: "round",
		label: "round",
		note: "About 3.3 litres a day: 1,200 litres, a whole six bathtubs with nothing left over.",
		apply(d) {
			water(d, 1200, { date: "14 Jul", value: 5.0 });
		},
	},
	{
		key: "high",
		label: "high",
		note: "Over 5 litres a day, every day: 1,880 litres (9.4 bathtubs).",
		apply(d) {
			water(d, 1880, { date: "9 Jul", value: 7.2 });
		},
	},
];
