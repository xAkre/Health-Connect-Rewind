import { ink } from "@/theme/ink";
import { defineSlide } from "../slide";

export const month = defineSlide<null>({
	id: "month",
	name: "Peak month",
	ink: ink.sepia,
	theme: "paper",
	dur: 10,
	skip: () => "not ported yet",
	build: () => null,
	draw() {
		"worklet";
	},
});
