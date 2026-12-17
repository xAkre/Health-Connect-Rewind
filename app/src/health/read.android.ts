import {
	type AggregateResultRecordType,
	aggregateGroupByPeriod,
	aggregateRecord,
	type RecordType,
	readRecords,
	SleepStageType,
} from "react-native-health-connect";
import { sum } from "@/data/figures";
import {
	daysIn,
	type ExerciseRecord,
	emptyRaw,
	type Raw,
	type Report,
	type SleepRecord,
} from "@/data/raw";
import { fmt } from "@/story/motion";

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

async function heartBetween(start: number, end: number) {
	try {
		const result = await aggregateRecord({
			recordType: "HeartRate",
			timeRangeFilter: between(start, end),
		});

		return {
			average: num(result.BPM_AVG),
			min: num(result.BPM_MIN),
			max: num(result.BPM_MAX),
			count: num(result.MEASUREMENTS_COUNT),
		};
	} catch {
		return null;
	}
}

type HeartSpan = NonNullable<Awaited<ReturnType<typeof heartBetween>>>;

type Spans = (start: number, end: number) => Promise<HeartSpan | null>;

function sharedSpans(): Spans {
	const known = new Map<string, Promise<HeartSpan | null>>();

	return (start, end) => {
		const key = `${start}:${end}`;
		let span = known.get(key);

		if (!span) {
			span = heartBetween(start, end);
			known.set(key, span);
		}

		return span;
	};
}

async function findDay(
	year: number,
	days: number,
	spans: Spans,
	holds: (span: HeartSpan) => boolean,
) {
	let lo = 0;
	let hi = days;

	while (hi - lo > 1) {
		const mid = Math.floor((lo + hi) / 2);
		const left = await spans(dayStart(year, lo), dayStart(year, mid));

		if (left && left.count > 0 && holds(left)) {
			hi = mid;
		} else {
			lo = mid;
		}
	}

	return lo;
}

async function sampleTime(year: number, day: number, bpm: number) {
	const records = await readAll(
		"HeartRate",
		between(dayStart(year, day), dayStart(year, day + 1)),
	);

	for (const record of records) {
		for (const sample of record.samples ?? []) {
			if (sample.beatsPerMinute === bpm) {
				return Date.parse(sample.time);
			}
		}
	}

	return null;
}

async function heartOf(year: number, heart: Raw["heart"]) {
	const days = daysSoFar(year);
	const total = await heartBetween(dayStart(year, 0), yearEnd(year));

	if (!total?.count) {
		return;
	}

	heart.average = total.average;
	heart.max = total.max;
	heart.min = total.min;

	const spans = sharedSpans();
	const [peakDay, lowDay] = await Promise.all([
		findDay(year, days, spans, (span) => span.max >= total.max),
		findDay(year, days, spans, (span) => span.min <= total.min),
	]);

	heart.peakDay = peakDay;
	heart.lowDay = lowDay;

	const [peakAt, lowAt] = await Promise.all([
		sampleTime(year, peakDay, total.max),
		sampleTime(year, lowDay, total.min),
	]);

	heart.peakAt = peakAt;
	heart.lowAt = lowAt;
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

async function caloriesOf(year: number, raw: Raw) {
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

	await Promise.all(
		[...picks].map(async (i) => {
			try {
				const result = await aggregateRecord({
					recordType: "TotalCaloriesBurned",
					timeRangeFilter: between(
						dayStart(year, i),
						dayStart(year, i + 1),
					),
				});

				raw.kcal[i] = unit(result.ENERGY_TOTAL, "inKilocalories");
			} catch {
				return;
			}
		}),
	);
}

function count(n: number, one: string) {
	return n ? `${fmt(n)} ${n === 1 ? one : `${one}s`}` : "none";
}

function filled(values: number[]) {
	return values.filter((v) => v > 0).length;
}

export async function readYear(year: number, report: Report): Promise<Raw> {
	const raw = emptyRaw(year);
	await Promise.all([
		sleepOf(year).then((sleep) => {
			raw.sleep = sleep;
			report("sleep", count(sleep.length, "night"));
		}),
		exerciseOf(year).then((exercise) => {
			raw.exercise = exercise;
			report("workouts", count(exercise.length, "session"));
		}),
		perDay(year, "Steps", (i, r) => {
			raw.steps[i] = num(r.COUNT_TOTAL);
		}).then(() => report("steps", count(filled(raw.steps), "day"))),
		perDay(year, "Distance", (i, r) => {
			raw.metres[i] = unit(r.DISTANCE, "inMeters");
		}).then(() => {
			const km = Math.round(sum(raw.metres) / 1000);

			report("distance", km ? `${fmt(km)} km` : "none");
		}),
		perDay(year, "Hydration", (i, r) => {
			raw.litres[i] = unit(r.VOLUME_TOTAL, "inLiters");
		}).then(() => report("water", count(filled(raw.litres), "day"))),
		perMonth(year, "RestingHeartRate", (m, r) => {
			raw.resting[m] = num(r.BPM_AVG);
		}).then(() => report("resting", count(filled(raw.resting), "month"))),
	]);
	await Promise.all([
		heartOf(year, raw.heart).then(() => {
			report(
				"heart",
				raw.heart.max > 0
					? `${Math.round(raw.heart.min)} to ${Math.round(raw.heart.max)} bpm`
					: "none",
			);
		}),
		caloriesOf(year, raw).then(() => {
			const total = sum(raw.kcalMonths);

			report("calories", total ? `${fmt(total)} kcal` : "none");
		}),
	]);

	return raw;
}
