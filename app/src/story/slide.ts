import type {
	SkCanvas,
	SkTypefaceFontProvider,
} from "@shopify/react-native-skia";
import type { Theme, ThemeKind } from "./theme";
import type { Year } from "./year";

export const page = { w: 390, h: 844 };

export const safe = { x: 24, top: 72, bottom: 96, w: 342 };

export type BuildContext = {
	data: Year;
	fonts: SkTypefaceFontProvider;
	theme: Theme;
	density: number;
};

export type Tap = { at: number; strong?: boolean };

export type Slide<S = unknown> = {
	id: string;
	name: string;
	ink: string;
	theme: ThemeKind;
	dur: number | ((data: Year) => number);
	noshare?: boolean;
	skip?: (data: Year) => boolean | string;
	build: (ctx: BuildContext) => S;
	taps?: (scene: S, data: Year) => Tap[];
	draw: (canvas: SkCanvas, t: number, scene: S) => void;
};

export function defineSlide<S>(slide: Slide<S>) {
	return slide as Slide<unknown>;
}

export function durationOf(slide: Slide | undefined, data: Year) {
	if (!slide) {
		return 10;
	}

	return typeof slide.dur === "function" ? slide.dur(data) : slide.dur;
}
