import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { FontSlant, initSkia } from "./skia.mjs";

const usage = `usage: npm run render -- <slide> <seconds...> [--case <slide.key>] [--out <dir>] [--size <w>x<h>]

Draws a story slide headless, exactly as the app does, at each time given,
and writes <out>/<slide>[-<case>]-<seconds>.png. "end" means the slide's last frame.
The default size is the design page at 2x (780x1688), the same as the prototype's frames.`;

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		case: { type: "string" },
		out: { type: "string", default: "renders" },
		size: { type: "string", default: "780x1688" },
		help: { type: "boolean", short: "h" },
	},
});

if (values.help || positionals.length < 2) {
	console.log(usage);
	process.exit(values.help ? 0 : 1);
}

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

function loadFonts(Skia) {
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

const Skia = await initSkia();
const { applyCase } = await import("../../src/story/cases/index.ts");
const { buildStory, drawPage, fit, grainPaint } = await import(
	"../../src/story/frame.ts"
);
const { clamp } = await import("../../src/story/motion.ts");
const { durationOf } = await import("../../src/story/slide.ts");
const { slides } = await import("../../src/story/slides/index.ts");
const { sampleYear } = await import("../../src/story/sample.ts");

const [id, ...times] = positionals;
const [width, height] = values.size.split("x").map(Number);
const data = applyCase(sampleYear(), values.case);
const list = slides.filter((s) => !s.skip?.(data));
const index = list.findIndex((s) => s.id === id);

if (index < 0) {
	const slide = slides.find((s) => s.id === id);
	const reason = slide ? slide.skip?.(data) : "no such slide";

	console.error(`${id}: not shown (${reason})`);
	process.exit(2);
}

const frame = fit(width, height);
const density = frame.scale;
const fonts = loadFonts(Skia);
const built = buildStory(list, data, fonts, density);
const grainImage = Skia.Image.MakeImageFromEncoded(
	Skia.Data.fromBytes(
		new Uint8Array(readFileSync(join(root, "assets/grain.png"))),
	),
);
const grain = grainImage ? grainPaint(grainImage) : null;
const slide = list[index];
const dur = durationOf(slide, data);
const name = values.case ? `${id}-${values.case.split(".").pop()}` : id;

mkdirSync(values.out, { recursive: true });

for (const time of times) {
	const t = time === "end" ? dur : Number(time);
	const surface = Skia.Surface.Make(width, height);
	const canvas = surface.getCanvas();

	drawPage(
		canvas,
		built[index],
		slide.draw,
		t,
		frame,
		grain,
		list.length,
		index,
		clamp(t / dur),
	);
	surface.flush();

	const file = join(values.out, `${name}-${time}.png`);

	writeFileSync(file, surface.makeImageSnapshot().encodeToBytes());
	console.log(file);
}
