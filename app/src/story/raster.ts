import {
	FilterMode,
	MipmapMode,
	type SkCanvas,
	type SkImage,
	Skia,
	type SkPaint,
} from "@shopify/react-native-skia";

export type Area = { x: number; y: number; w: number; h: number };

type Rect = { x: number; y: number; width: number; height: number };

export type Raster = { image: SkImage; src: Rect; dst: Rect };

export function raster(
	area: Area,
	density: number,
	draw: (canvas: SkCanvas) => void,
): Raster | null {
	const k = Math.min(3, Math.max(1, density));
	const surface = Skia.Surface.Make(
		Math.ceil(area.w * k),
		Math.ceil(area.h * k),
	);

	if (!surface) {
		return null;
	}

	const canvas = surface.getCanvas();

	canvas.scale(k, k);
	canvas.translate(-area.x, -area.y);
	draw(canvas);
	surface.flush();

	const image = surface.makeImageSnapshot();

	return {
		image,
		src: { x: 0, y: 0, width: image.width(), height: image.height() },
		dst: {
			x: area.x,
			y: area.y,
			width: image.width() / k,
			height: image.height() / k,
		},
	};
}

export function drawRaster(canvas: SkCanvas, r: Raster, paint: SkPaint | null) {
	"worklet";

	canvas.drawImageRectOptions(
		r.image,
		r.src,
		r.dst,
		FilterMode.Linear,
		MipmapMode.None,
		paint,
	);
}
