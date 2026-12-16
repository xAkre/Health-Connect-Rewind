import { ink } from "@/theme/ink";
import { defineSlide } from "../slide";

export const verdict = defineSlide<null>({
	id: "verdict",
	name: "The verdict",
	ink: ink.oxblood,
	theme: "paper",
	dur: 10,
	skip: () => "not ported yet",
	build: () => null,
	draw() {
		"worklet";
	},
});
