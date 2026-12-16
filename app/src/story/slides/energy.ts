import { ink } from "@/theme/ink";
import { defineSlide } from "../slide";

export const energy = defineSlide<null>({
	id: "energy",
	name: "Energy",
	ink: ink.rust,
	theme: "inverted",
	dur: 10,
	skip: () => "not ported yet",
	build: () => null,
	draw() {
		"worklet";
	},
});
