import {
	type SkCanvas,
	Skia,
	type SkTypefaceFontProvider,
	TileMode,
} from "@shopify/react-native-skia";
import { clamp, settle } from "./motion";
import { makeText, type Text, type TextStyle } from "./text";

export type Segment = { text: string; style: TextStyle; whole?: boolean };

export type Word = {
	t: Text;
	x: number;
	i: number;
	size: number;
	base: number;
};

export type Line = { words: Word[]; w: number; h: number; base: number };

export type Land = { dur: number; stagger: number; rise: number; blur: number };

export const land: Land = { dur: 0.8, stagger: 0.11, rise: 0.42, blur: 5 };

function baseline(t: Text) {
	return t.p.getLineMetrics()[0]?.baseline ?? t.h;
}

function layout(
	fonts: SkTypefaceFontProvider,
	segments: Segment[],
	scale: number,
	first: number,
): Line {
	const words: Word[] = [];
	let x = 0;
	let i = first;
	let h = 0;
	let base = 0;

	for (const segment of segments) {
		const style = { ...segment.style, size: segment.style.size * scale };
		const space =
			makeText(fonts, "x x", style).w - 2 * makeText(fonts, "x", style).w;
		const parts = segment.whole ? [segment.text] : segment.text.split(" ");

		for (const part of parts) {
			if (words.length) {
				x += space;
			}

			const t = makeText(fonts, part, style);
			const b = baseline(t);

			words.push({ t, x, i: i++, size: style.size, base: b });
			x += t.w;
			h = Math.max(h, t.h);
			base = Math.max(base, b);
		}
	}

	return { words, w: x, h, base };
}

export function makeLine(
	fonts: SkTypefaceFontProvider,
	segments: Segment[],
	max = Number.POSITIVE_INFINITY,
	first = 0,
): Line {
	const line = layout(fonts, segments, 1, first);

	if (line.w <= max) {
		return line;
	}

	return layout(fonts, segments, max / line.w, first);
}

export function drawLine(
	canvas: SkCanvas,
	line: Line,
	x: number,
	y: number,
	t: number,
	start: number,
	alpha = 1,
	how?: Land,
) {
	"worklet";

	if (alpha <= 0.001) {
		return;
	}

	const h = how ?? { dur: 0.8, stagger: 0.11, rise: 0.42, blur: 5 };

	for (let k = 0; k < line.words.length; k++) {
		const w = line.words[k];
		const p = settle(clamp((t - start - w.i * h.stagger) / h.dur));

		if (p <= 0) {
			continue;
		}

		const wx = x + w.x;
		const wy = y + line.base - w.base + h.rise * w.size * (1 - p);

		if (p >= 0.999 && alpha >= 0.999) {
			w.t.p.paint(canvas, wx, wy);
			continue;
		}

		const paint = Skia.Paint();
		const blur = h.blur * (1 - p);
		const m = 3 * blur + 0.3 * w.size;

		paint.setAlphaf(p * alpha);

		if (blur > 0.05) {
			paint.setImageFilter(
				Skia.ImageFilter.MakeBlur(blur, blur, TileMode.Decal, null),
			);
		}

		canvas.saveLayer(paint, {
			x: wx - m,
			y: wy - m,
			width: w.t.w + 2 * m,
			height: w.t.h + 2 * m,
		});
		w.t.p.paint(canvas, wx, wy);
		canvas.restore();
	}
}

export type Digits = { glyphs: Text[]; comma: Text; base: number; h: number };

export function makeDigits(
	fonts: SkTypefaceFontProvider,
	style: TextStyle,
): Digits {
	const glyphs = Array.from({ length: 10 }, (_, d) =>
		makeText(fonts, String(d), style),
	);

	return {
		glyphs,
		comma: makeText(fonts, ",", style),
		base: baseline(glyphs[0]),
		h: glyphs[0].h,
	};
}

export function numberWidth(d: Digits, s: string) {
	"worklet";

	let w = 0;

	for (let i = 0; i < s.length; i++) {
		w += s[i] === "," ? d.comma.w : d.glyphs[s.charCodeAt(i) - 48].w;
	}

	return w;
}

export function drawNumber(
	canvas: SkCanvas,
	d: Digits,
	s: string,
	x: number,
	y: number,
) {
	"worklet";

	let at = x;

	for (let i = 0; i < s.length; i++) {
		const g = s[i] === "," ? d.comma : d.glyphs[s.charCodeAt(i) - 48];

		g.p.paint(canvas, at, y);
		at += g.w;
	}
}
