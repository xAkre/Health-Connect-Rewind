import { parseArgs } from "node:util";
import { loadFonts } from "./fonts.mjs";
import { initSkia } from "./skia.mjs";

const usage = `usage: npm run sweep -- [<slide>...] [--step <seconds>] [--raw]

Builds every slide for the sample year and every input case, then draws it
every <step> seconds (default 0.25) from start to end, as the phone would.
Builds and draws every share card as its share image for the sample year and
every input case of every slide and card.
Reports anything that throws, including paints the phone's Skia rejects.

With --raw, the years come instead from synthetic Health Connect readings
(scripts/render/raw.mjs) passed through the app's own derivation, and the
slides each one shows or skips are listed.`;

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		step: { type: "string", default: "0.25" },
		raw: { type: "boolean" },
		help: { type: "boolean", short: "h" },
	},
});

if (values.help) {
	console.log(usage);
	process.exit(0);
}

const Skia = await initSkia();
const { applyCase, casesFor } = await import("../../src/story/cases/index.ts");
const { buildSlide, drawPage, fit } = await import("../../src/story/frame.ts");
const { clamp } = await import("../../src/story/motion.ts");
const { durationOf } = await import("../../src/story/slide.ts");
const { slides } = await import("../../src/story/slides/index.ts");
const { cards } = await import("../../src/story/cards/index.ts");
const { shareImage } = await import("../../src/story/share.ts");
const { sampleYear } = await import("../../src/story/sample.ts");
const { yearFrom } = await import("../../src/data/derive.ts");
const { rawFixtures } = await import("./raw.mjs");

const step = Number(values.step);
const frame = fit(195, 422);
const fonts = loadFonts(Skia);
const surface = Skia.Surface.Make(frame.width, frame.height);
const canvas = surface.getCanvas();
const chosen = positionals.length
	? slides.filter((s) => positionals.includes(s.id))
	: slides;
const chosenCards = positionals.length
	? cards.filter((c) => positionals.includes(c.id))
	: cards;
const failures = [];
let frames = 0;

const years = values.raw
	? rawFixtures().map(([name, raw]) => {
			try {
				return [name, yearFrom(raw)];
			} catch (error) {
				failures.push(`${name} derive: ${error.message}`);

				return [name, null];
			}
		})
	: null;

if (years) {
	for (const [name, data] of years) {
		if (data) {
			const shown = [...slides, ...cards]
				.filter((s) => !s.skip?.(data))
				.map((s) => s.id);

			console.log(`${name}: ${shown.join(" ")}`);
		}
	}
}

for (const slide of chosen) {
	const inputs = years
		? years.filter(([, data]) => data).map(([name, data]) => [name, data])
		: [
				undefined,
				...casesFor(slide.id),
				...(slide.id === "intro" ? [] : casesFor("intro")),
			].map((key) => [key ?? "sample", applyCase(sampleYear(), key)]);

	for (const [name, data] of inputs) {
		const label = `${slide.id} ${name}`;

		if (slide.skip?.(data)) {
			continue;
		}

		let built;

		try {
			built = buildSlide(slide, data, fonts, frame.scale);
		} catch (error) {
			failures.push(`${label} build: ${error.message}`);
			continue;
		}

		const dur = durationOf(slide, data);
		const seen = new Set();

		try {
			for (const tap of slide.taps?.(built.scene, data) ?? []) {
				if (!(tap.at >= 0 && tap.at <= dur)) {
					failures.push(`${label} tap at ${tap.at} outside 0–${dur}`);
				}
			}
		} catch (error) {
			failures.push(`${label} taps: ${error.message}`);
		}

		for (let t = 0; t < dur + step; t += step) {
			const at = Math.min(t, dur);

			try {
				drawPage(
					canvas,
					built,
					slide.draw,
					at,
					frame,
					null,
					11,
					1,
					clamp(at / dur),
				);
				frames++;
			} catch (error) {
				if (!seen.has(error.message)) {
					seen.add(error.message);
					failures.push(
						`${label} at ${at.toFixed(2)}s: ${error.message}`,
					);
				}
			}
		}
	}
}

const everyCase = [
	undefined,
	...[...slides, ...cards].flatMap((s) => casesFor(s.id)),
];
let images = 0;

for (const card of chosenCards) {
	const inputs = years
		? years.filter(([, data]) => data)
		: everyCase.map((key) => [
				key ?? "sample",
				applyCase(sampleYear(), key),
			]);

	for (const [name, data] of inputs) {
		const label = `${card.id} ${name}`;

		try {
			if (card.skip?.(data)) {
				continue;
			}

			const image = shareImage(card, data, fonts, null, frame);

			if (!image) {
				failures.push(`${label}: no image`);
				continue;
			}

			image.dispose();
			images++;
		} catch (error) {
			failures.push(`${label}: ${error.message}`);
		}
	}
}

console.log(
	`Drew ${frames} frames of ${chosen.length} slides and ${images} images of ${chosenCards.length} cards.`,
);

if (failures.length) {
	console.log(failures.join("\n"));
	process.exit(1);
}
