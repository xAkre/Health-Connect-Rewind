import {
	type AggregateResultRecordType,
	aggregateGroupByDuration,
	aggregateGroupByPeriod,
	aggregateRecord,
	type RecordType,
	readRecords,
	SleepStageType,
} from "react-native-health-connect";
import {
	type Hour,
	NEAR,
	type Sample,
	timeAverage,
	trusted,
} from "@/data/heart";
import {
	daysIn,
	type ExerciseRecord,
	emptyRaw,
	type Part,
	type Raw,
	type Report,
	type SleepRecord,
} from "@/data/raw";

const DAY = 86_400_000;
const PAGE = 5000;

const awakeStages = new Set<number>([
	SleepStageType.AWAKE,
	SleepStageType.OUT_OF_BED,
]);

type TimeRangeFilter = Parameters<typeof readRecords>[1]["timeRangeFilter"];

type Bucket = { startTime: string; result: Record<string, unknown> };

type Offset = { totalSeconds?: number } | null | undefined;

type Loose = {
	startTime: string;
	endTime: string;
	startZoneOffset?: Offset;
	endZoneOffset?: Offset;
	stages?: { startTime: string; endTime: string; stage: number }[];
	exerciseType?: number;
	samples?: { time: string; beatsPerMinute: number }[];
};

function between(start: number, end: number): TimeRangeFilter {
	return {
		operator: "between",
		startTime: new Date(start).toISOString(),
		endTime: new Date(end).toISOString(),
	};
}

function yearEnd(year: number) {
	return Math.min(Date.now(), new Date(year + 1, 0, 1).getTime());
}

function yearRange(year: number, lead = 0) {
	return between(new Date(year, 0, 1).getTime() - lead, yearEnd(year));
}

function num(value: unknown) {
	return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function unit(value: unknown, key: string) {
	return value && typeof value === "object"
		? num((value as Record<string, unknown>)[key])
		: 0;
}

function offsetOf(offset: Offset, at: number) {
	return offset?.totalSeconds !== undefined
		? offset.totalSeconds * 1000
		: -new Date(at).getTimezoneOffset() * 60_000;
}

function dayOf(year: number, local: string) {
	const [y, m, d] = local.slice(0, 10).split("-").map(Number);

	return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(year, 0, 1)) / DAY);
}

function localDay(year: number, at: number) {
	const date = new Date(at);

	return Math.round(
		(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
			Date.UTC(year, 0, 1)) /
			DAY,
	);
}

async function buckets(
	recordType: AggregateResultRecordType,
	timeRangeFilter: TimeRangeFilter,
	period: "DAYS" | "MONTHS",
) {
	try {
		const result = await aggregateGroupByPeriod({
			recordType,
			timeRangeFilter,
			timeRangeSlicer: { period, length: 1 },
		});

		return result as unknown as Bucket[];
	} catch {
		return [];
	}
}

async function perDay(
	year: number,
	recordType: AggregateResultRecordType,
	fill: (i: number, result: Record<string, unknown>) => void,
) {
	const days = daysIn(year);

	for (const bucket of await buckets(recordType, yearRange(year), "DAYS")) {
		const i = dayOf(year, bucket.startTime);

		if (i >= 0 && i < days) {
			fill(i, bucket.result);
		}
	}
}

async function perMonth(
	year: number,
	recordType: AggregateResultRecordType,
	fill: (m: number, result: Record<string, unknown>) => void,
) {
	for (const bucket of await buckets(recordType, yearRange(year), "MONTHS")) {
		const m = Number(bucket.startTime.slice(5, 7)) - 1;

		if (m >= 0 && m < 12) {
			fill(m, bucket.result);
		}
	}
}

async function eachPage(
	recordType: RecordType,
	timeRangeFilter: TimeRangeFilter,
	visit: (records: Loose[]) => void,
) {
	let pageToken: string | undefined;

	try {
		do {
			const page = await readRecords(recordType, {
				timeRangeFilter,
				pageSize: PAGE,
				pageToken,
			});

			visit(page.records as unknown as Loose[]);
			pageToken = page.pageToken || undefined;
		} while (pageToken);
	} catch {
		return;
	}
}

async function readAll(
	recordType: RecordType,
	timeRangeFilter: TimeRangeFilter,
) {
	const records: Loose[] = [];

	await eachPage(recordType, timeRangeFilter, (page) => {
		records.push(...page);
	});

	return records;
}

async function sleepOf(year: number): Promise<SleepRecord[]> {
	const records = await readAll("SleepSession", yearRange(year, DAY));

	return records.map((record) => {
		const start = Date.parse(record.startTime);
		const end = Date.parse(record.endTime);
		const awake = (record.stages ?? [])
			.filter((stage) => awakeStages.has(stage.stage))
			.reduce(
				(sum, stage) =>
					sum +
					(Date.parse(stage.endTime) - Date.parse(stage.startTime)) /
						60_000,
				0,
			);

		return {
			start,
			end,
			offset: offsetOf(record.endZoneOffset, end),
			awake,
		};
	});
}

async function exerciseOf(year: number): Promise<ExerciseRecord[]> {
	const records = await readAll("ExerciseSession", yearRange(year));

	return records.map((record) => {
		const start = Date.parse(record.startTime);

		return {
			start,
			end: Date.parse(record.endTime),
			offset: offsetOf(record.startZoneOffset, start),
			type: record.exerciseType ?? 0,
			km: 0,
		};
	});
}

function dayStart(year: number, i: number) {
	return new Date(year, 0, 1 + i).getTime();
}

function daysSoFar(year: number) {
	return Math.min(daysIn(year), localDay(year, yearEnd(year) - 1) + 1);
}

type Note = (label: string) => void;

const months = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

function dayName(year: number, i: number) {
	const date = new Date(year, 0, 1 + i);

	return `${date.getDate()} ${months[date.getMonth()]}`;
}

const HOUR = 3_600_000;
const CHECKS = 8;

async function hourly(start: number, end: number) {
	try {
		const result = await aggregateGroupByDuration({
			recordType: "HeartRate",
			timeRangeFilter: between(start, end),
			timeRangeSlicer: { duration: "HOURS", length: 1 },
		});

		return result as unknown as Bucket[];
	} catch {
		return [];
	}
}

async function samplesNear(start: number): Promise<Sample[]> {
	const records = await readAll(
		"HeartRate",
		between(start - NEAR, start + HOUR + NEAR),
	);

	return records.flatMap((record) =>
		(record.samples ?? []).map((sample) => ({
			time: Date.parse(sample.time),
			bpm: sample.beatsPerMinute,
		})),
	);
}

async function bestOf(
	year: number,
	hours: Hour[],
	highest: boolean,
	note: Note,
) {
	const value = (hour: Hour) => (highest ? hour.max : hour.min);
	const beats = (a: number, b: number) => (highest ? a > b : a < b);
	const order = [...hours].sort((a, b) =>
		highest ? b.max - a.max : a.min - b.min,
	);
	let best: Sample | null = null;

	for (const hour of order.slice(0, CHECKS)) {
		if (best && !beats(value(hour), best.bpm)) {
			break;
		}

		note(dayName(year, localDay(year, hour.start)));
		const samples = await samplesNear(hour.start).catch(() => []);
		const found = trusted(samples, hour.start, hour.start + HOUR, highest);

		if (found && (!best || beats(found.bpm, best.bpm))) {
			best = found;
		}
	}

	if (best || !order.length) {
		return best;
	}

	return { time: order[0].start, bpm: value(order[0]) };
}

async function heartOf(year: number, heart: Raw["heart"], note: Note) {
	const end = yearEnd(year);
	const hours: Hour[] = [];

	for (let m = 0; m < 12; m++) {
		const start = new Date(year, m, 1).getTime();

		if (start >= end) {
			break;
		}

		note(months[m]);
		const stop = Math.min(end, new Date(year, m + 1, 1).getTime());

		for (const bucket of await hourly(start, stop)) {
			if (num(bucket.result.MEASUREMENTS_COUNT) > 0) {
				hours.push({
					start: Date.parse(bucket.startTime),
					average: num(bucket.result.BPM_AVG),
					max: num(bucket.result.BPM_MAX),
					min: num(bucket.result.BPM_MIN),
				});
			}
		}
	}

	if (!hours.length) {
		return;
	}

	heart.average = timeAverage(hours);
	const peak = await bestOf(year, hours, true, (label) =>
		note(`peak ${label}`),
	);
	const low = await bestOf(year, hours, false, (label) =>
		note(`low ${label}`),
	);

	if (peak) {
		heart.max = peak.bpm;
		heart.peakDay = localDay(year, peak.time);
		heart.peakAt = peak.time;
	}

	if (low) {
		heart.min = low.bpm;
		heart.lowDay = localDay(year, low.time);
		heart.lowAt = low.time;
	}
}

function topDays(values: number[], count: number, lowest = false) {
	return values
		.map((_, i) => i)
		.filter((i) => values[i] > 0)
		.sort((a, b) =>
			lowest ? values[a] - values[b] : values[b] - values[a],
		)
		.slice(0, count);
}

async function caloriesOf(year: number, raw: Raw, note: Note) {
	const logged = await readRecords("TotalCaloriesBurned", {
		timeRangeFilter: yearRange(year),
		pageSize: 1,
	}).then(
		(result) => result.records.length > 0,
		() => false,
	);

	if (!logged) {
		return;
	}

	note("by month");
	await perMonth(year, "TotalCaloriesBurned", (m, r) => {
		raw.kcalMonths[m] = unit(r.ENERGY_TOTAL, "inKilocalories");
	});

	if (!raw.kcalMonths.some((v) => v > 0)) {
		return;
	}

	const days = daysSoFar(year);
	const moving = Array<number>(days).fill(0);

	for (const session of raw.exercise) {
		const i = localDay(year, session.start);

		if (i >= 0 && i < days) {
			moving[i] += session.end - session.start;
		}
	}

	const whole = raw.steps.slice(0, days - 1);
	const picks = new Set([
		...topDays(raw.steps, 3),
		...topDays(moving, 3),
		...topDays(whole, 3, true),
	]);

	for (const i of [...picks].sort((a, b) => a - b)) {
		note(dayName(year, i));

		try {
			const result = await aggregateRecord({
				recordType: "TotalCaloriesBurned",
				timeRangeFilter: between(
					dayStart(year, i),
					dayStart(year, i + 1),
				),
			});

			raw.kcal[i] = unit(result.ENERGY_TOTAL, "inKilocalories");
		} catch {}
	}
}

export async function readYear(year: number, report: Report): Promise<Raw> {
	const raw = emptyRaw(year);
	const note = (part: Part) => (label: string) =>
		report.progress(part, label);
	report.progress("resting", "resting by month");
	report.progress("calories", "waiting");
	await Promise.all([
		sleepOf(year).then((sleep) => {
			raw.sleep = sleep;
			report.done("sleep");
		}),
		exerciseOf(year).then((exercise) => {
			raw.exercise = exercise;
			report.done("workouts");
		}),
		perDay(year, "Steps", (i, r) => {
			raw.steps[i] = num(r.COUNT_TOTAL);
		}).then(() => report.done("steps")),
		perDay(year, "Distance", (i, r) => {
			raw.metres[i] = unit(r.DISTANCE, "inMeters");
		}).then(() => report.done("distance")),
		perDay(year, "Hydration", (i, r) => {
			raw.litres[i] = unit(r.VOLUME_TOTAL, "inLiters");
		}).then(() => report.done("water")),
		perMonth(year, "RestingHeartRate", (m, r) => {
			raw.resting[m] = num(r.BPM_AVG);
		}).then(() => report.done("resting")),
	]);
	await Promise.all([
		heartOf(year, raw.heart, note("heart")).then(() =>
			report.done("heart"),
		),
		caloriesOf(year, raw, note("calories")).then(() =>
			report.done("calories"),
		),
	]);

	return raw;
}
