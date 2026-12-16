import {
	BlendMode,
	BlurStyle,
	PaintStyle,
	type SkCanvas,
	Skia,
	type SkPaint,
	type SkRect,
	StrokeCap,
	StrokeJoin,
} from "@shopify/react-native-skia";
import type { Text } from "./text";

export const glyphPath = () =>
	Skia.Path.MakeFromSVGString(
		"M50 30 L22 50 L50 70Z M78 30 L50 50 L78 70Z",
	) ?? Skia.Path.Make();

export function fill(color: string) {
	const p = Skia.Paint();

	p.setAntiAlias(true);
	p.setColor(Skia.Color(color));

	return p;
}

export function stroke(color: string, width: number) {
	const p = fill(color);

	p.setStyle(PaintStyle.Stroke);
	p.setStrokeWidth(width);
	p.setStrokeCap(StrokeCap.Round);
	p.setStrokeJoin(StrokeJoin.Round);

	return p;
}

export function eraser(blur: number) {
	const p = fill("#000000");

	p.setBlendMode(BlendMode.DstOut);
	p.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, blur, true));

	return p;
}

export function faded(
	canvas: SkCanvas,
	alpha: number,
	draw: () => void,
	bounds?: SkRect,
) {
	"worklet";

	if (alpha <= 0.001) {
		return;
	}

	if (alpha >= 0.999) {
		draw();

		return;
	}

	const p = Skia.Paint();

	p.setAlphaf(alpha);
	canvas.saveLayer(p, bounds ?? null);
	draw();
	canvas.restore();
}

export function text(
	canvas: SkCanvas,
	t: Text,
	x: number,
	y: number,
	alpha = 1,
) {
	"worklet";

	faded(canvas, alpha, () => {
		t.p.paint(canvas, x, y);
	});
}

export function withAlpha(paint: SkPaint, alpha: number) {
	"worklet";

	paint.setAlphaf(Math.max(0, Math.min(1, alpha)));

	return paint;
}
