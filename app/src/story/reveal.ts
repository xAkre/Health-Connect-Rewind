import {
	FilterMode,
	MipmapMode,
	PaintStyle,
	type SkCanvas,
	type SkImage,
	Skia,
	type SkPaint,
	type SkPath,
	type SkShader,
	StrokeCap,
	TileMode,
} from "@shopify/react-native-skia";
import type { Area } from "./raster";

const SOURCE = `
uniform shader art;
uniform shader map;
uniform float now;
uniform float span;
uniform float fade;

half4 main(float2 p) {
	half4 m = map.eval(p);

	if (m.a < 0.5) {
		return half4(0);
	}

	float at = (m.r + m.g / 255.0) * span;
	float k = clamp((now - at) / fade, 0.0, 1.0);

	return art.eval(p) * half(k);
}
`;

const effect = Skia.RuntimeEffect.Make(SOURCE);

type Rect = { x: number; y: number; width: number; height: number };

export type Reveal = {
	image: SkImage;
	art: SkShader;
	map: SkShader;
	span: number;
	src: Rect;
	dst: Rect;
};

export type RevealMap = {
	mark: (path: SkPath, at: number, width: number) => void;
	pen: (
		path: SkPath,
		start: number,
		dur: number,
		width: number,
		step?: number,
	) => void;
};

function timeColor(v: number) {
	const x = Math.min(0.99999, Math.max(0, v)) * 255;
	const r = Math.floor(x);
	const g = Math.min(255, Math.round((x - r) * 255));

	return Skia.Color(`rgba(${r}, ${g}, 0, 1)`);
}

function mapPainter(canvas: SkCanvas, span: number): RevealMap {
	const paint = Skia.Paint();

	paint.setAntiAlias(false);
	paint.setStyle(PaintStyle.Stroke);
	paint.setStrokeCap(StrokeCap.Round);

	return {
		mark(path, at, width) {
			paint.setStrokeWidth(width + 2);
			paint.setColor(timeColor(at / span));
			canvas.drawPath(path, paint);
		},
		pen(path, start, dur, width, step = 2) {
			const iter = Skia.ContourMeasureIter(path, false, 1);
			const contours = [];
			let total = 0;

			for (let c = iter.next(); c; c = iter.next()) {
				contours.push(c);
				total += c.length();
			}

			paint.setStrokeWidth(width + 2);

			let done = 0;

			for (const c of contours) {
				const len = c.length();

				for (let d = 0; d < len; d += step) {
					const at = start + (dur * (done + d)) / Math.max(1, total);

					paint.setColor(timeColor(at / span));
					canvas.drawPath(
						c.getSegment(d, Math.min(len, d + step + 0.5), true),
						paint,
					);
				}

				done += len;
			}
		},
	};
}

export function makeReveal(
	area: Area,
	density: number,
	span: number,
	paint: (art: SkCanvas, map: RevealMap) => void,
): Reveal | null {
	const k = Math.min(3, Math.max(1, density));
	const w = Math.ceil(area.w * k);
	const h = Math.ceil(area.h * k);
	const artSurface = Skia.Surface.Make(w, h);
	const mapSurface = Skia.Surface.Make(w, h);

	if (!artSurface || !mapSurface || !effect) {
		return null;
	}

	const art = artSurface.getCanvas();
	const map = mapSurface.getCanvas();

	for (const c of [art, map]) {
		c.scale(k, k);
		c.translate(-area.x, -area.y);
	}

	paint(art, mapPainter(map, span));
	artSurface.flush();
	mapSurface.flush();

	const image = artSurface.makeImageSnapshot();
	const mapImage = mapSurface.makeImageSnapshot();
	const local = Skia.Matrix()
		.translate(area.x, area.y)
		.scale(1 / k, 1 / k);

	return {
		image,
		art: image.makeShaderOptions(
			TileMode.Decal,
			TileMode.Decal,
			FilterMode.Linear,
			MipmapMode.None,
			local,
		),
		map: mapImage.makeShaderOptions(
			TileMode.Decal,
			TileMode.Decal,
			FilterMode.Nearest,
			MipmapMode.None,
			local,
		),
		span,
		src: { x: 0, y: 0, width: w, height: h },
		dst: { x: area.x, y: area.y, width: w / k, height: h / k },
	};
}

export function drawReveal(
	canvas: SkCanvas,
	reveal: Reveal,
	now: number,
	fade: number,
	paint: SkPaint,
) {
	"worklet";

	if (now >= reveal.span + fade) {
		paint.setShader(null);
		canvas.drawImageRectOptions(
			reveal.image,
			reveal.src,
			reveal.dst,
			FilterMode.Linear,
			MipmapMode.None,
			paint,
		);

		return;
	}

	if (!effect) {
		return;
	}

	paint.setShader(
		effect.makeShaderWithChildren(
			[now, reveal.span, Math.max(0.001, fade)],
			[reveal.art, reveal.map],
		),
	);
	canvas.drawRect(reveal.dst, paint);
	paint.setShader(null);
}
