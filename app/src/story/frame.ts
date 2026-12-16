import {
	FilterMode,
	MipmapMode,
	type SkCanvas,
	type SkImage,
	Skia,
	type SkPaint,
	type SkTypefaceFontProvider,
	TileMode,
} from "@shopify/react-native-skia";
import { buildChrome, type Chrome, drawChrome } from "./chrome";
import { fill } from "./paint";
import { page, type Slide } from "./slide";
import { themeFor } from "./theme";
import type { Year } from "./year";

export type Built = {
	scene: unknown;
	chrome: Chrome;
	bg: SkPaint;
	ink: SkPaint;
};

export type Fit = {
	width: number;
	height: number;
	scale: number;
	x: number;
	y: number;
};

export function fit(width: number, height: number): Fit {
	const scale = Math.min(width / page.w, height / page.h);

	return {
		width,
		height,
		scale,
		x: (width - page.w * scale) / 2,
		y: (height - page.h * scale) / 2,
	};
}

export function buildStory(
	list: Slide[],
	data: Year,
	fonts: SkTypefaceFontProvider,
	density: number,
): Built[] {
	return list.map((slide) => {
		const theme = themeFor(slide.ink, slide.theme);

		return {
			scene: slide.build({ data, fonts, theme, density }),
			chrome: buildChrome(fonts, theme, data.year),
			bg: fill(theme.bg),
			ink: fill(slide.ink),
		};
	});
}

export function grainPaint(image: SkImage) {
	const paint = Skia.Paint();

	paint.setShader(
		image.makeShaderOptions(
			TileMode.Repeat,
			TileMode.Repeat,
			FilterMode.Linear,
			MipmapMode.None,
			Skia.Matrix().scale(0.5, 0.5),
		),
	);

	return paint;
}

export function drawPage(
	canvas: SkCanvas,
	built: Built,
	draw: Slide["draw"],
	t: number,
	f: Fit,
	grain: SkPaint | null,
	count: number,
	index: number,
	progress: number,
) {
	"worklet";

	const full = { x: 0, y: 0, width: f.width, height: f.height };

	canvas.drawRect(full, built.bg);

	if (grain) {
		canvas.drawRect(full, grain);
	}

	canvas.save();
	canvas.translate(f.x, f.y);
	canvas.scale(f.scale, f.scale);
	draw(canvas, t, built.scene);
	drawChrome(canvas, built.chrome, count, index, progress);
	canvas.restore();
}
