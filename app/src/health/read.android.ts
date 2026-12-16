import {
	type AggregateResultRecordType,
	aggregateGroupByPeriod,
	aggregateRecord,
	type RecordType,
	readRecords,
	SleepStageType,
} from "react-native-health-connect";
import { exerciseOf } from "@/data/exercise";
import {
	daysIn,
	type ExerciseRecord,
	emptyRaw,
	type Raw,
	type SleepRecord,
} from "@/data/raw";

const DAY = 86_400_000;
const PAGE = 1000;
const PARALLEL = 6;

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

function yearRange(year: number, lead = 0) {
	const end = Math.min(Date.now(), new Date(year + 1, 0, 1).getTime());

	return between(new Date(year, 0, 1).getTime() - lead, end);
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

async function buckets(
	year: number,
	recordType: AggregateResultRecordType,
	period: "DAYS" | "MONTHS",
) {
	try {
		const result = await aggregateGroupByPeriod({
			recordType,
			timeRangeFilter: yearRange(year),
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

	for (const bucket of await buckets(year, recordType, "DAYS")) {
		const i = dayOf(year, bucket.startTime);

		if (i >= 0 && i < days) {
			fill(i, bucket.result);
		}
	}
}

async function readAll(
	recordType: RecordType,
	timeRangeFilter: TimeRangeFilter,
) {
	const records: Loose[] = [];
	let pageToken: string | undefined;

	try {
		do {
			const page = await readRecords(recordType, {
				timeRangeFilter,
				pageSize: PAGE,
				pageToken,
			});

			records.push(...(page.records as unknown as Loose[]));
			pageToken = page.pageToken || undefined;
		} while (pageToken);
	} catch {
		return records;
	}

	return records;
}

async function inBatches<T, R>(items: T[], run: (item: T) => Promise<R>) {
	const out: R[] = [];

	for (let i = 0; i < items.length; i += PARALLEL) {
		out.push(...(await Promise.all(items.slice(i, i + PARALLEL).map(run))));
	}

	return out;
}

async function distanceKm(start: number, end: number) {
	try {
		const result = await aggregateRecord({
			recordType: "Distance",
			timeRangeFilter: between(start, end),
		});

		return unit(result.DISTANCE, "inMeters") / 1000;
	} catch {
		return 0;
	}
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

async function exerciseOfYear(year: number): Promise<ExerciseRecord[]> {
	const records = await readAll("ExerciseSession", yearRange(year));

	return inBatches(records, async (record) => {
		const start = Date.parse(record.startTime);
		const end = Date.parse(record.endTime);
		const type = record.exerciseType ?? 0;

		return {
			start,
			end,
			offset: offsetOf(record.startZoneOffset, start),
			type,
			km: exerciseOf(type).distance ? await distanceKm(start, end) : 0,
		};
	});
}

async function sampleTime(
	year: number,
	day: number,
	better: (a: number, b: number) => boolean,
) {
	if (day < 0) {
		return null;
	}

	const start = new Date(year, 0, 1 + day).getTime();
	const records = await readAll(
		"HeartRate",
		between(start, new Date(year, 0, 2 + day).getTime()),
	);
	let found: { bpm: number; at: number } | null = null;

	for (const record of records) {
		for (const sample of record.samples ?? []) {
			if (!found || better(sample.beatsPerMinute, found.bpm)) {
				found = {
					bpm: sample.beatsPerMinute,
					at: Date.parse(sample.time),
				};
			}
		}
	}

	return found?.at ?? null;
}

function extreme(
	values: number[],
	seen: number[],
	better: (a: number, b: number) => boolean,
) {
	let found = -1;

	for (let i = 0; i < values.length; i++) {
		if (
			seen[i] > 0 &&
			values[i] > 0 &&
			(found < 0 || better(values[i], values[found]))
		) {
			found = i;
		}
	}

	return found;
}

export async function readYear(year: number): Promise<Raw> {
	const raw = emptyRaw(year);
	const heart = raw.heart;
	const above = (a: number, b: number) => a > b;
	const below = (a: number, b: number) => a < b;

	const [sleep, exercise] = await Promise.all([
		sleepOf(year),
		exerciseOfYear(year),
		perDay(year, "Steps", (i, r) => {
			raw.steps[i] = num(r.COUNT_TOTAL);
		}),
		perDay(year, "Distance", (i, r) => {
			raw.metres[i] = unit(r.DISTANCE, "inMeters");
		}),
		perDay(year, "TotalCaloriesBurned", (i, r) => {
			raw.kcal[i] = unit(r.ENERGY_TOTAL, "inKilocalories");
		}),
		perDay(year, "Hydration", (i, r) => {
			raw.litres[i] = unit(r.VOLUME_TOTAL, "inLiters");
		}),
		perDay(year, "HeartRate", (i, r) => {
			heart.avg[i] = num(r.BPM_AVG);
			heart.min[i] = num(r.BPM_MIN);
			heart.max[i] = num(r.BPM_MAX);
			heart.count[i] = num(r.MEASUREMENTS_COUNT);
		}),
		buckets(year, "RestingHeartRate", "MONTHS").then((months) => {
			for (const month of months) {
				const m = Number(month.startTime.slice(5, 7)) - 1;

				if (m >= 0 && m < 12) {
					raw.resting[m] = num(month.result.BPM_AVG);
				}
			}
		}),
	]);

	raw.sleep = sleep;
	raw.exercise = exercise;

	const [peakAt, lowAt] = await Promise.all([
		sampleTime(year, extreme(heart.max, heart.count, above), above),
		sampleTime(year, extreme(heart.min, heart.count, below), below),
	]);

	heart.peakAt = peakAt;
	heart.lowAt = lowAt;

	return raw;
}
