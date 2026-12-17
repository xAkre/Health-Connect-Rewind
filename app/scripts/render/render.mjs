import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadFonts } from "./fonts.mjs";
import { initSkia } from "./skia.mjs";

const usage = `usage: npm run render -- <slide> <seconds...> [--case <slide.key> | --raw <fixture>] [--out <dir>] [--size <w>x<h>]

Draws a story slide headless, exactly as the app does, at each time given,
and writes <out>/<slide>[-<case>]-<seconds>.png. "end" means the slide's last frame.
The default size is the design page at 2x (780x1688), the same as the prototype's frames.
--raw draws the year derived from one of the synthetic readings in raw.mjs.
A share card (such as stats) is drawn as the image the share sheet makes.`;

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		case: { type: "string" },
		raw: { type: "string" },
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
const Skia = await initSkia();
const { applyCase } = await import("../../src/story/cases/index.ts");
const { buildSlide, drawPage, fit, grainPaint } = await import(
	"../../src/story/frame.ts"
);
const { clamp } = await import("../../src/story/motion.ts");
const { durationOf } = await import("../../src/story/slide.ts");
const { slides } = await import("../../src/story/slides/index.ts");
const { cards } = await import("../../src/story/cards/index.ts");
const { shareImage } = await import("../../src/story/share.ts");
const { sampleYear } = await import("../../src/story/sample.ts");
const { yearFrom } = await import("../../src/data/derive.ts");

const [id, ...times] = positionals;
const [width, height] = values.size.split("x").map(Number);
const data = values.raw
	? yearFrom(
			(await import("./raw.mjs"))
				.rawFixtures()
				.find(([name]) => name === values.raw)[1],
		)
	: applyCase(sampleYear(), values.case);
const list = slides.filter((s) => !s.skip?.(data));
const index = list.findIndex((s) => s.id === id);
const card = cards.find((c) => c.id === id);

if (index < 0 && !card) {
	const slide = slides.find((s) => s.id === id);
	const reason = slide ? slide.skip?.(data) : "no such slide";

	console.error(`${id}: not shown (${reason})`);
	process.exit(2);
}

const fonts = loadFonts(Skia);
const grainImage = Skia.Image.MakeImageFromEncoded(
	Skia.Data.fromBytes(
		new Uint8Array(readFileSync(join(root, "assets/grain.png"))),
	),
);
const grain = grainImage ? grainPaint(grainImage) : null;
const name = values.raw
	? `${id}-${values.raw}`
	: values.case
		? `${id}-${values.case.split(".").pop()}`
		: id;

mkdirSync(values.out, { recursive: true });

if (card) {
	const reason = card.skip?.(data);

	if (reason) {
		console.error(`${id}: not offered (${reason})`);
		process.exit(2);
	}

	for (const time of times) {
		const image = shareImage(card, data, fonts, grain, { width, height });
		const file = join(values.out, `${name}-${time}.png`);

		writeFileSync(file, image.encodeToBytes());
		console.log(file);
	}

	process.exit(0);
}

const frame = fit(width, height);
const built = buildSlide(list[index], data, fonts, frame.scale);
const slide = list[index];
const dur = durationOf(slide, data);

for (const time of times) {
	const t = time === "end" ? dur : Number(time);
	const surface = Skia.Surface.Make(width, height);
	const canvas = surface.getCanvas();

	drawPage(
		canvas,
		built,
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
