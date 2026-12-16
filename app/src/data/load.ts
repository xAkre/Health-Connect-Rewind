import { health } from "@/health/client";
import type { Year } from "@/story/year";
import { yearFrom } from "./derive";

const loads = new Map<number, Promise<Year>>();

export function loadYear(year: number, fresh = false) {
	const known = loads.get(year);

	if (known && !fresh) {
		return known;
	}

	const load = health.read(year).then(yearFrom);

	loads.set(year, load);
	load.catch(() => {
		if (loads.get(year) === load) {
			loads.delete(year);
		}
	});

	return load;
}
