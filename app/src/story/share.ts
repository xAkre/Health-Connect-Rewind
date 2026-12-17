import {
	type SkImage,
	Skia,
	type SkPaint,
	type SkTypefaceFontProvider,
} from "@shopify/react-native-skia";
import { drawBrand } from "./chrome";
import { buildSlide, fit } from "./frame";
import { durationOf, page, type Slide } from "./slide";
import { makeText } from "./text";
import { themeFor } from "./theme";
import type { Year } from "./year";

export const STORY = {
	width: 1080,
	height: Math.round((1080 * page.h) / page.w),
};

const FOOT = 38;

export function shareImage(
	slide: Slide,
	data: Year,
	fonts: SkTypefaceFontProvider,
	grain: SkPaint | null,
	size = STORY,
): SkImage | null {
	const frame = fit(size.width, size.height);
	const surface = Skia.Surface.Make(size.width, size.height);

	if (!surface) {
		return null;
	}

	const theme = themeFor(slide.ink, slide.theme);
	const built = buildSlide(slide, data, fonts, frame.scale);
	const foot = makeText(fonts, `my ${data.year}, played back`, {
		face: "display",
		size: 17,
		weight: 500,
		italic: true,
		color: theme.muted,
	});
	const canvas = surface.getCanvas();
	const full = { x: 0, y: 0, width: size.width, height: size.height };

	canvas.drawRect(full, built.bg);

	if (grain) {
		canvas.drawRect(full, grain);
	}

	canvas.save();
	canvas.translate(frame.x, frame.y);
	canvas.scale(frame.scale, frame.scale);
	slide.draw(canvas, durationOf(slide, data), built.scene);
	drawBrand(canvas, built.chrome);
	foot.p.paint(canvas, (page.w - foot.w) / 2, page.h - FOOT - foot.h);
	canvas.restore();
	surface.flush();
	foot.p.dispose();

	const image = surface.makeImageSnapshot();

	surface.dispose();

	return image;
}
