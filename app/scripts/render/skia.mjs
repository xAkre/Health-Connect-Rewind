import CanvasKitInit from "canvaskit-wasm/bin/full/canvaskit.js";
import { JsiSkApi } from "../../node_modules/@shopify/react-native-skia/lib/module/skia/web/JsiSkia.js";

export * from "../../node_modules/@shopify/react-native-skia/lib/module/skia/types/index.js";

export let Skia;

export async function initSkia() {
	const kit = await CanvasKitInit();

	globalThis.CanvasKit = kit;
	Skia = JsiSkApi(kit);

	return Skia;
}

export function createPicture(draw, rect) {
	const recorder = Skia.PictureRecorder();
	const canvas = recorder.beginRecording(rect);

	draw(canvas);

	return recorder.finishRecordingAsPicture();
}

export function useFonts() {
	throw new Error("useFonts is not available when rendering headless");
}
