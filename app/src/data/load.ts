import { health } from "@/health/client";
import type { Year } from "@/story/year";
import { yearFrom } from "./derive";
import type { Part } from "./raw";

export type YearLoad = {
	full: Promise<Year>;
	done: () => Part[];
	listen: (fn: () => void) => () => void;
};

type Load = YearLoad & { settled: boolean };

const loads = new Map<number, Load>();

export function loadYear(year: number, fresh = false): YearLoad {
	const known = loads.get(year);

	if (known && (!fresh || !known.settled)) {
		return known;
	}

	const done: Part[] = [];
	const listeners = new Set<() => void>();
	const full = health
		.read(year, (part) => {
			done.push(part);

			for (const fn of listeners) {
				fn();
			}
		})
		.then(yearFrom);
	const load: Load = {
		full,
		done: () => [...done],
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
