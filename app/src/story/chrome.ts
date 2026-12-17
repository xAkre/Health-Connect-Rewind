import type {
	SkCanvas,
	SkPaint,
	SkPath,
	SkTypefaceFontProvider,
} from "@shopify/react-native-skia";
import { fill, glyphPath, stroke } from "./paint";
import { makeFont, makeText, type Text } from "./text";
import type { Theme } from "./theme";

const brand = { x: 22, top: 34, row: 20, glyph: 20, gap: 6, right: 368 };
const bars = { x: 20, y: 18, w: 350, gap: 5, h: 2 };

export type Chrome = {
	track: SkPaint;
	bar: SkPaint;
	glyphFill: SkPaint;
	glyphEdge: SkPaint;
	glyph: SkPath;
	glyphY: number;
	word: Text;
	wordY: number;
	year: Text;
	yearY: number;
};

export function buildChrome(
	fonts: SkTypefaceFontProvider,
	theme: Theme,
	year: number,
): Chrome {
	const word = makeText(fonts, "rewind", {
		face: "display",
		size: 18,
		weight: 700,
		italic: true,
		spacing: -0.02,
		height: 1,
		color: theme.fg,
	});
	const label = makeText(fonts, String(year), {
		face: "mono",
		size: 12,
		spacing: 0.1,
		height: 1,
		color: theme.muted,
	});
	const wordY = brand.top + (brand.row - word.h) / 2;
	const baseline = wordY + (word.p.getLineMetrics()[0]?.baseline ?? word.h);
	const xHeight = -makeFont(fonts, "display", 18, 700, true).measureText("x")
		.y;

	return {
		track: fill(theme.line),
		bar: fill(theme.fg),
		glyphFill: fill(theme.fg),
		glyphEdge: stroke(theme.fg, 8),
		glyph: glyphPath(),
		glyphY: baseline - xHeight / 2 - brand.glyph / 2,
		word,
		wordY,
		year: label,
		yearY: brand.top + (brand.row - label.h) / 2,
	};
}

export function drawBrand(canvas: SkCanvas, c: Chrome) {
	"worklet";

	canvas.save();
	canvas.translate(brand.x, c.glyphY);
	canvas.scale(brand.glyph / 100, brand.glyph / 100);
	canvas.drawPath(c.glyph, c.glyphFill);
	canvas.drawPath(c.glyph, c.glyphEdge);
	canvas.restore();
	c.word.p.paint(canvas, brand.x + brand.glyph + brand.gap, c.wordY);
	c.year.p.paint(canvas, brand.right - c.year.w, c.yearY);
}

export function drawChrome(
	canvas: SkCanvas,
	c: Chrome,
	count: number,
	current: number,
	progress: number,
) {
	"worklet";

	const w = (bars.w - bars.gap * (count - 1)) / count;

	for (let i = 0; i < count; i++) {
		const x = bars.x + i * (w + bars.gap);
		const done = i < current ? w : i === current ? w * progress : 0;

		canvas.drawRRect(
			{ rect: { x, y: bars.y, width: w, height: bars.h }, rx: 1, ry: 1 },
			c.track,
		);

		if (done > 0) {
			canvas.drawRRect(
				{
					rect: { x, y: bars.y, width: done, height: bars.h },
					rx: 1,
					ry: 1,
				},
				c.bar,
			);
		}
	}

	drawBrand(canvas, c);
}
