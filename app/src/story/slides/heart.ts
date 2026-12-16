import { ink } from "@/theme/ink";
import { defineSlide } from "../slide";

export const heart = defineSlide<null>({
	id: "heart",
	name: "Heart",
	ink: ink.oxblood,
	theme: "inverted",
	dur: 10,
	skip: () => "not ported yet",
	build: () => null,
	draw() {
		"worklet";
	},
});
