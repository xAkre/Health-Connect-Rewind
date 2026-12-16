import { seeded } from "../random";
import type { Year } from "../year";
import { hm, label, sum } from "./shared";
import type { Case } from "./types";

const TYPES = ["night owl", "early bird", "happy medium"];

type Moment = [number, number, number];

type Sleeper = {
	seed: number;
	avg: number;
	spread: number;
	lo: number;
	hi: number;
	bed: string;
	from?: number;
	miss?: number;
	longest: Moment;
	shortest: Moment;
};

const toHours = (s: string) => {
	const [h, m] = s.split(":").map(Number);

	return h + m / 60;
};

function clock(h: number) {
	const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440;

	return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

function typeOf(bed: number, wake: number) {
	let w = wake;

	while (w <= bed) {
		w += 24;
	}

	const mid = ((bed + w) / 2) % 24;

	return mid < 2.5 ? "Early Bird" : mid < 4 ? "Happy Medium" : "Night Owl";
}

const isType = (trait: string) =>
	TYPES.some((k) => trait.toLowerCase().includes(k));

const dayOf = (d: Year, month: number, day: number) =>
	d.monthStart[month] + day - 1;

function sleeper(d: Year, p: Sleeper) {
	const { seed, avg, spread, lo, hi, bed, from = 0, miss = 0 } = p;
	const rand = seeded(seed);
	const days = sum(d.daysInMonth);
	const nightly = Array.from({ length: days }, (_, i) => {
		const v = avg + 0.35 * Math.sin(i / 58) + (rand() - 0.5) * spread;
		const r = rand();
		const skip = i < from || (i > from && r < miss);

		return skip ? 0 : Math.round(Math.max(lo, Math.min(hi, v)) * 10) / 10;
	});

	for (const [m, day, h] of [p.longest, p.shortest]) {
		nightly[dayOf(d, m, day)] = h;
	}

	const vals = nightly.filter((v) => v > 0);
	const total = sum(vals);
	const mean = total / vals.length;
	const iL = nightly.indexOf(Math.max(...vals));
	const iS = nightly.indexOf(Math.min(...vals));
	const hours = Math.round(total);
	const wake = clock(toHours(bed) + Math.round(mean * 60) / 60);
	const type = typeOf(toHours(bed), toHours(wake));

	d.sleep = {
		hours,
		fullDays: Math.floor(hours / 24),
		avgNight: hm(mean),
		avgNightHours: Math.round(mean * 10) / 10,
		longest: { date: label(d, iL), value: hm(nightly[iL]) },
		shortest: {
			date: label(d, iS),
			value: hm(nightly[iS]),
			hours: nightly[iS],
		},
		bedtime: bed,
		wake,
		type,
		nightly,
	};
	d.verdict.traits = d.verdict.traits.map((t) =>
		isType(t) ? type.toLowerCase() : t,
	);
}

export const sleepCases: Case[] = [
	{
		key: "short",
		label: "short",
		note: "Sleeps about 5h 30m a night, in bed around 01:25 and up just before seven; one night under three hours.",
		apply(d) {
			sleeper(d, {
				seed: 31,
				avg: 5.5,
				spread: 1.8,
				lo: 3.9,
				hi: 7.6,
				bed: "01:25",
				longest: [11, 27, 8 + 5 / 60],
				shortest: [2, 9, 2 + 50 / 60],
			});
		},
	},
	{
		key: "long",
		label: "long",
		note: "Sleeps about 9 hours a night, 22:50 to almost eight; even the shortest night was 6h 40m.",
		apply(d) {
			sleeper(d, {
				seed: 47,
				avg: 9.1,
				spread: 1.8,
				lo: 6.9,
				hi: 11.2,
				bed: "22:50",
				longest: [1, 18, 12 + 50 / 60],
				shortest: [8, 12, 6 + 40 / 60],
			});
		},
	},
	{
		key: "early",
		label: "early bird",
		note: "In bed by quarter to ten and up at quarter past five; the shortest night was just over five hours.",
		apply(d) {
			sleeper(d, {
				seed: 59,
				avg: 7.5,
				spread: 1.6,
				lo: 5.4,
				hi: 9.4,
				bed: "21:45",
				longest: [11, 26, 9 + 50 / 60],
				shortest: [4, 16, 5 + 5 / 60],
			});
		},
	},
	{
		key: "owl",
		label: "night owl",
		note: "Lights out around half one, up around half nine, eight hours a night; one night of 3h 35m.",
		apply(d) {
			sleeper(d, {
				seed: 71,
				avg: 8.0,
				spread: 1.8,
				lo: 5.6,
				hi: 10.4,
				bed: "01:30",
				longest: [0, 1, 11 + 10 / 60],
				shortest: [5, 21, 3 + 35 / 60],
			});
		},
	},
	{
		key: "none",
		label: "none",
		note: "Never wore anything to bed: no sleep sessions at all, so the slide is skipped.",
		apply(d) {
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
				nightly: Array(365).fill(0),
			};
			d.verdict.traits = d.verdict.traits.filter((t) => !isType(t));
		},
	},
	{
		key: "part",
		label: "part year",
		note: "Started wearing a sleep tracker on 28 September and missed the odd night: under 100 nights logged.",
		apply(d) {
			sleeper(d, {
				seed: 83,
				avg: 7.25,
				spread: 1.6,
				lo: 5.2,
				hi: 9.0,
				bed: "23:30",
				from: dayOf(d, 8, 28),
				miss: 0.06,
				longest: [11, 25, 9 + 20 / 60],
				shortest: [10, 2, 4 + 30 / 60],
			});
		},
	},
];
