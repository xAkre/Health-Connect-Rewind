import { Skia, type SkSurface } from "@shopify/react-native-skia";
import { type Built, drawPage, type Fit } from "./frame";
import type { Slide } from "./slide";

export const WARM = { lead: 2.2, step: 0.35, early: 4, late: 0.8 };

export function warmAt(step: number) {
	"worklet";

	const dense = Math.ceil(WARM.early / WARM.step);

	if (step <= dense) {
		return step * WARM.step;
	}

	return dense * WARM.step + (step - dense) * WARM.late;
}

export function warmSurface(f: Fit, ratio: number) {
	"worklet";

	return Skia.Surface.MakeOffscreen(
		Math.ceil(f.width * ratio),
		Math.ceil(f.height * ratio),
	);
}

export function warmFrame(
	surface: SkSurface,
	ratio: number,
	built: Built,
	draw: Slide["draw"],
	t: number,
	f: Fit,
	count: number,
	index: number,
	progress: number,
) {
	"worklet";

	const canvas = surface.getCanvas();

	canvas.save();
	canvas.scale(ratio, ratio);
	drawPage(canvas, built, draw, t, f, null, count, index, progress);
	canvas.restore();
	surface.flush();
}
