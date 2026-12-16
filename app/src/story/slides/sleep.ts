import { ink } from "@/theme/ink";
import { defineSlide } from "../slide";

export const sleep = defineSlide<null>({
	id: "sleep",
	name: "Sleep",
	ink: ink.indigo,
	theme: "inverted",
	dur: 13,
	skip: () => "not ported yet",
	build: () => null,
	draw() {
		"worklet";
	},
});
