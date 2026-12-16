import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { FontSlant } from "./skia.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const google = join(root, "node_modules/@expo-google-fonts");

const families = {
	Fraunces: [
		["assets/fonts/Fraunces.ttf", 400, false],
		["assets/fonts/Fraunces-Italic.ttf", 400, true],
	],
	Newsreader: [
		["assets/fonts/Newsreader.ttf", 400, false],
		["assets/fonts/Newsreader-Italic.ttf", 400, true],
	],
	"Fraunces Static": [
		"Fraunces_300Light",
		"Fraunces_400Regular",
		"Fraunces_400Regular_Italic",
		"Fraunces_500Medium",
		"Fraunces_500Medium_Italic",
		"Fraunces_600SemiBold",
		"Fraunces_600SemiBold_Italic",
		"Fraunces_700Bold",
		"Fraunces_700Bold_Italic",
	],
	"Newsreader Static": [
		"Newsreader_400Regular",
		"Newsreader_400Regular_Italic",
		"Newsreader_500Medium",
		"Newsreader_500Medium_Italic",
	],
	"DM Mono": ["DMMono_400Regular", "DMMono_500Medium"],
	Caveat: ["Caveat_500Medium", "Caveat_700Bold"],
};

function googleFont(name) {
	const [, face, weight, rest] = name.match(/^(\w+?)_(\d{3})(\w*)$/);
	const pkg = face
		.replace(/([a-z])([A-Z])/g, "$1-$2")
		.replace(/^DMMono$/, "dm-mono")
		.toLowerCase();
	const dir = `${weight}${rest}`;

	return [
		join(google, pkg, dir, `${name}.ttf`),
		Number(weight),
		rest.endsWith("_Italic"),
	];
}

export function loadFonts(Skia) {
	const provider = Skia.TypefaceFontProvider.Make();
	const registry = new Map();

	for (const [family, list] of Object.entries(families)) {
		const faces = list.map((entry) =>
			typeof entry === "string"
				? googleFont(entry)
				: [join(root, entry[0]), entry[1], entry[2]],
		);

		for (const [path, weight, italic] of faces) {
			const data = Skia.Data.fromBytes(
				new Uint8Array(readFileSync(path)),
			);
			const typeface = Skia.Typeface.MakeFreeTypeFaceFromData(data);

			provider.registerFont(typeface, family);
			registry.set(family, [
				...(registry.get(family) ?? []),
				{ typeface, weight, italic },
			]);
		}
	}

	provider.matchFamilyStyle = (name, style) => {
		const italic = style.slant === FontSlant.Italic;
		const weight = style.weight ?? 400;
		const list = registry.get(name) ?? [];
		const score = (f) =>
			(f.italic === italic ? 0 : 10000) + Math.abs(f.weight - weight);

		return [...list].sort((a, b) => score(a) - score(b))[0]?.typeface;
	};

	return provider;
}
