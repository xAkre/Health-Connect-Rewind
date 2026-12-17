import type { Slide } from "../slide";
import { energy } from "./energy";
import { heart } from "./heart";
import { intro } from "./intro";
import { month } from "./month";
import { records } from "./records";
import { sleep } from "./sleep";
import { steps } from "./steps";
import { streak } from "./streak";
import { summary } from "./summary";
import { verdict } from "./verdict";
import { water } from "./water";
import { workouts } from "./workouts";

export const slides: Slide[] = [
	intro,
	steps,
	month,
	heart,
	sleep,
	water,
	streak,
	workouts,
	records,
	energy,
	verdict,
	summary,
];
