import type { Year } from "../year";
import { energyCases } from "./energy";
import { heartCases } from "./heart";
import { introCases } from "./intro";
import { monthCases } from "./month";
import { recordsCases } from "./records";
import { sleepCases } from "./sleep";
import { statsCases } from "./stats";
import { stepsCases } from "./steps";
import { streakCases } from "./streak";
import { summaryCases } from "./summary";
import type { Case } from "./types";
import { verdictCases } from "./verdict";
import { waterCases } from "./water";
import { workoutsCases } from "./workouts";

const cases: Record<string, Case[]> = {
	intro: introCases,
	steps: stepsCases,
	month: monthCases,
	heart: heartCases,
	sleep: sleepCases,
	water: waterCases,
	streak: streakCases,
	workouts: workoutsCases,
	records: recordsCases,
	energy: energyCases,
	verdict: verdictCases,
	summary: summaryCases,
	stats: statsCases,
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

export function casesFor(id: string) {
	return (cases[id] ?? []).map((c) => `${id}.${c.key}`);
}
