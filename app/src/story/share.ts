import {
	type SkImage,
	Skia,
	type SkPaint,
	type SkTypefaceFontProvider,
} from "@shopify/react-native-skia";
import { drawBrand } from "./chrome";
import { buildSlide } from "./frame";
import { durationOf, page, type Slide } from "./slide";
import { makeText } from "./text";
import { themeFor } from "./theme";
import type { Year } from "./year";

export const STORY = { width: 1080, height: 1920 };

const FOOT = 38;
const TRIM = 18;

export function shareImage(
	slide: Slide,
	data: Year,
	fonts: SkTypefaceFontProvider,
	grain: SkPaint | null,
	size = STORY,
): SkImage | null {
	const scale = Math.min(
		size.width / page.w,
		size.height / (page.h - 2 * TRIM),
	);
	const frame = {
		scale,
		x: (size.width - page.w * scale) / 2,
		y: (size.height - page.h * scale) / 2,
	};
	const surface = Skia.Surface.MakeOffscreen(size.width, size.height);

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

	return surface.makeImageSnapshot().makeNonTextureImage();
}
