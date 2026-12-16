import { ink } from "@/theme/ink";
import { defineSlide } from "../slide";

export const streak = defineSlide<null>({
	id: "streak",
	name: "Streak",
	ink: ink.black,
	theme: "inverted",
	dur: 10,
	skip: () => "not ported yet",
	build: () => null,
	draw() {
		"worklet";
	},
});
