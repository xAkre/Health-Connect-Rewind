import { ink } from "@/theme/ink";
import { defineSlide } from "../slide";

export const workouts = defineSlide<null>({
	id: "workouts",
	name: "Workouts",
	ink: ink.forest,
	theme: "paper",
	dur: 13,
	skip: () => "not ported yet",
	build: () => null,
	draw() {
		"worklet";
	},
});
