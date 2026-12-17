import { health } from "@/health/client";
import type { Year } from "@/story/year";
import { yearFrom } from "./derive";
import type { Part } from "./raw";

export type Parts = Partial<Record<Part, string>>;

export type YearLoad = {
	full: Promise<Year>;
	parts: () => Parts;
	listen: (fn: () => void) => () => void;
};

type Load = YearLoad & { settled: boolean };

const loads = new Map<number, Load>();

export function loadYear(year: number, fresh = false): YearLoad {
	const known = loads.get(year);

	if (known && (!fresh || !known.settled)) {
		return known;
	}

	const parts: Parts = {};
	const listeners = new Set<() => void>();
	const full = health
		.read(year, (part, detail) => {
			parts[part] = detail;

			for (const fn of listeners) {
				fn();
			}
		})
		.then(yearFrom);
	const load: Load = {
		full,
		parts: () => ({ ...parts }),
		listen(fn) {
			listeners.add(fn);

			return () => listeners.delete(fn);
		},
		settled: false,
	};

	loads.set(year, load);
	full.then(
		() => {
			load.settled = true;
		},
		() => {
			load.settled = true;

			if (loads.get(year) === load) {
				loads.delete(year);
			}
		},
	);

	return load;
}
