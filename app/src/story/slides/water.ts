import { ink } from "@/theme/ink";
import { defineSlide } from "../slide";

export const water = defineSlide<null>({
	id: "water",
	name: "Water",
	ink: ink.teal,
	theme: "paper",
	dur: 9,
	skip: () => "not ported yet",
	build: () => null,
	draw() {
		"worklet";
	},
});
