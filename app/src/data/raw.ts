export type Span = {
	start: number;
	end: number;
	offset: number;
};

export type SleepRecord = Span & {
	awake: number;
};

export type ExerciseRecord = Span & {
	type: number;
	km: number;
};

export type Raw = {
	year: number;
	steps: number[];
	metres: number[];
	kcal: number[];
	litres: number[];
	heart: {
		avg: number[];
		min: number[];
		max: number[];
		count: number[];
		peakAt: number | null;
		lowAt: number | null;
	};
	resting: number[];
	sleep: SleepRecord[];
	exercise: ExerciseRecord[];
};

export function daysIn(year: number) {
	return (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000;
}

export function emptyRaw(year: number): Raw {
	const days = daysIn(year);
	const zeros = () => Array<number>(days).fill(0);

	return {
		year,
		steps: zeros(),
		metres: zeros(),
		kcal: zeros(),
		litres: zeros(),
		heart: {
			avg: zeros(),
			min: zeros(),
			max: zeros(),
			count: zeros(),
			peakAt: null,
			lowAt: null,
		},
		resting: Array<number>(12).fill(0),
		sleep: [],
		exercise: [],
	};
}
