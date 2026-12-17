import CanvasKitInit from "canvaskit-wasm/bin/full/canvaskit.js";
import { JsiSkCanvas } from "../../node_modules/@shopify/react-native-skia/lib/module/skia/web/JsiSkCanvas.js";
import { JsiSkApi } from "../../node_modules/@shopify/react-native-skia/lib/module/skia/web/JsiSkia.js";
import { JsiSkParagraphBuilder } from "../../node_modules/@shopify/react-native-skia/lib/module/skia/web/JsiSkParagraphBuilder.js";

export * from "../../node_modules/@shopify/react-native-skia/lib/module/skia/types/index.js";

export let Skia;

const paints = {
	drawImage: { at: 3, nullable: false },
	drawImageRect: { at: 3, nullable: false, required: true },
	drawImageCubic: { at: 5, nullable: true },
	drawImageOptions: { at: 5, nullable: true },
	drawImageNine: { at: 4, nullable: true },
	drawImageRectCubic: { at: 5, nullable: true },
	drawImageRectOptions: { at: 5, nullable: true },
	drawAtlas: { at: 3, nullable: false, required: true },
	saveLayer: { at: 0, nullable: false, undefinable: true },
};

for (const [name, rule] of Object.entries(paints)) {
	const original = JsiSkCanvas.prototype[name];

	JsiSkCanvas.prototype[name] = function (...args) {
		const given = args.length > rule.at;
		const paint = args[rule.at];
		const allowed =
			(!given && !rule.required) ||
			(paint === undefined && rule.undefinable) ||
			(paint === null && rule.nullable) ||
			(paint !== null && typeof paint === "object");

		if (!allowed) {
			throw new Error(
				`${name}: Expected Paint but got non-object (the phone's Skia rejects ${paint === null ? "null" : typeof paint} here)`,
			);
		}

		return original.apply(this, args);
	};
}

const build = JsiSkParagraphBuilder.prototype.build;

JsiSkParagraphBuilder.prototype.build = function () {
	const paragraph = build.call(this);

	this.dispose();

	return paragraph;
};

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
