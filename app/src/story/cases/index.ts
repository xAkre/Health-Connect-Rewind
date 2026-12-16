import type { Year } from "../year";
import { introCases } from "./intro";
import type { Case } from "./types";

const cases: Record<string, Case[]> = {
	intro: introCases,
};

export function applyCase(data: Year, param?: string) {
	if (!param) {
		return data;
	}

	const [id, key] = param.split(".");
	const found = cases[id]?.find((c) => c.key === key);

	if (!found) {
		console.warn(`unknown case ${param}`);

		return data;
	}

	found.apply(data);

	return data;
}
