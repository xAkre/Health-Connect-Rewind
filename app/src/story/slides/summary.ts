import { ink } from "@/theme/ink";
import { defineSlide } from "../slide";

export const summary = defineSlide<null>({
	id: "summary",
	name: "Summary",
	ink: ink.black,
	theme: "paper",
	dur: 12,
	skip: () => "not ported yet",
	build: () => null,
	draw() {
		"worklet";
	},
});
