import {
	Skia,
	type SkPaint,
	type SkPath,
	type SkPathBuilder,
} from "@shopify/react-native-skia";
import { hm, sum } from "@/data/figures";
import { ink, tint } from "@/theme/ink";
import type { Face } from "../fonts";
import { fmt } from "../motion";
import { fill } from "../paint";
import { type BuildContext, defineSlide, page } from "../slide";
import { month } from "../slides/month";
import { verdictFor } from "../slides/verdict";
import { makeFont, makeText, type Text, type TextStyle } from "../text";
import type { Theme } from "../theme";
import type { Year } from "../year";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const SCALE = { max: 1.3, step: 0.02, steps: 23, normal: 15 };
const GAP = 36;
const ROOMY = 56;
const AIR = 14;
const BOX = { x: 24, top: 54, h: page.h - 54 - 59, w: page.w - 48 };

type Bit = { text: string; kind: "fig" | "unit" | "time" | "to" };

type Bar = { h: number; on: boolean };

type Line = { label: string; date?: string; value: Bit[]; bars?: Bar[] };

type Chapter = { ink: string; lines: Line[] };

type Draft = {
	ink: string;
	lines: (Line | false | null | undefined)[];
} | null;

type Piece = { t: Text; w: number; above: number; below: number; pb: number };

type Placed = Piece & { x: number };

type Run = { parts: Placed[]; w: number; above: number; below: number };

type Spaced = { p: Piece; before?: number; after?: number };

type Row = {
	no: Piece | null;
	key: Run;
	value: Run;
	bars?: Bar[];
	ink: string;
	wrap: boolean;
	squeezed: boolean;
	above: number;
	below: number;
	h: number;
};

type End = { kick: Piece; verdict: Piece; h: number };

type Fit = {
	s: number;
	title: Run;
	table: Row[][];
	end: End | null;
	rest: number;
	parts: number;
	shares: number;
	squeezed: number[];
};

type Kit = {
	fonts: BuildContext["fonts"];
	theme: Theme;
	pieces: Map<string, Piece>;
	metrics: Map<Face, { a: number; d: number; gap: number }>;
};

type Scene = {
	texts: { t: Text; x: number; y: number }[];
	shapes: { path: SkPath; paint: SkPaint }[];
};

const pos = (v: number | null | undefined) => (v ?? 0) > 0;
const positive = (list: (number | null)[]) =>
	sum(list.map((v) => (v && v > 0 ? v : 0)));
const plural = (n: number, one: string, many: string) =>
	Math.round(n) === 1 ? one : many;
const fig = (text: string): Bit => ({ text, kind: "fig" });
const unit = (text: string): Bit => ({ text, kind: "unit" });

function duration(text: string) {
	const bits: Bit[] = [];
	let from = 0;

	for (const match of text.matchAll(/(\d)\s*([hm])\b/g)) {
		const at = match.index ?? 0;

		bits.push(fig(text.slice(from, at + 1)));
		bits.push({ text: match[2], kind: "time" });
		from = at + match[0].length;
	}

	if (from < text.length) {
		bits.push(fig(text.slice(from)));
	}

	return bits;
}

function span(from: string, to: string) {
	const a = (from ?? "").trim();
	const b = (to ?? "").trim();

	if (!a || !b) {
		return "";
	}

	const [da, ma] = a.split(/\s+/);
	const [db, mb] = b.split(/\s+/);

	return ma && ma === mb ? `${da}–${db} ${ma}` : `${a} – ${b}`;
}

function busiest(d: Year): Line | null {
	const s = d.steps;

	if (month.skip?.(d) || !s.peak?.month) {
		return null;
	}

	const monthly = (s.monthly ?? []).map((v) => (pos(v) ? v : 0));
	const max = Math.max(0, ...monthly);
	const at = Number.isInteger(s.peak.index)
		? s.peak.index
		: d.months.indexOf(s.peak.month);
	const bars =
		monthly.length === 12 && max > 0
			? monthly.map((v, m) => ({ h: v / max, on: m === at }))
			: undefined;

	return { label: "Busiest month", value: [fig(s.peak.month)], bars };
}

function steps(d: Year): Draft {
	const s = d.steps;
	const total = pos(s.total) ? s.total : positive(s.daily ?? []);

	if (!total) {
		return null;
	}

	return {
		ink: ink.sepia,
		lines: [
			{ label: "Steps", value: [fig(fmt(total))] },
			pos(s.dailyAvg) && {
				label: "Daily average",
				value: [fig(fmt(s.dailyAvg))],
			},
			s.distanceKm >= 1 && {
				label: "Distance on foot",
				value: [fig(fmt(s.distanceKm)), unit("km")],
			},
			pos(s.best?.value) && {
				label: "Best day",
				date: s.best.date,
				value: [fig(fmt(s.best.value))],
			},
			busiest(d),
		],
	};
}

function heart(d: Year): Draft {
	const h = d.heart;
	const months = (h.restingMonthly ?? [])
		.filter((v): v is number => pos(v))
		.map((v) => Math.round(v));
	const start = pos(h.restingStart) ? Math.round(h.restingStart) : months[0];
	const end = pos(h.restingEnd)
		? Math.round(h.restingEnd)
		: months[months.length - 1];
	const rest: Bit[] | null =
		start && end && start !== end
			? [fig(String(start)), { text: "to", kind: "to" }, fig(String(end))]
			: end || start
				? [fig(String(end || start))]
				: null;

	return {
		ink: ink.oxblood,
		lines: [
			rest && {
				label: "Resting heart rate",
				value: [...rest, unit("bpm")],
			},
			pos(h.peak?.value) && {
				label: "Peak heart rate",
				date: h.peak.date,
				value: [fig(fmt(h.peak.value)), unit("bpm")],
			},
		],
	};
}

function sleep(d: Year): Draft {
	const s = d.sleep;
	const hours = Math.round(
		pos(s.hours) ? s.hours : positive(s.nightly ?? []),
	);

	if (!hours) {
		return null;
	}

	const night =
		s.avgNight || (pos(s.avgNightHours) ? hm(s.avgNightHours) : "");

	return {
		ink: ink.indigo,
		lines: [
			{
				label: "Sleep",
				value: [fig(fmt(hours)), unit(plural(hours, "hour", "hours"))],
			},
			night ? { label: "Average night", value: duration(night) } : null,
		],
	};
}

function water(d: Year): Draft {
	const w = d.water;

	if (!pos(w.litres)) {
		return null;
	}

	return {
		ink: ink.teal,
		lines: [
			{
				label: "Water",
				value: [
					fig(fmt(w.litres)),
					unit(plural(w.litres, "litre", "litres")),
				],
			},
		],
	};
}

function habit(d: Year): Draft {
	const s = d.steps;
	const st = d.streak;
	const walked = pos(s.total) || (s.daily ?? []).some((v) => v > 0);
	const streak = walked && st.days >= 2 && st.goalDays !== 0;

	return {
		ink: ink.black,
		lines: [
			pos(s.activeDays) && {
				label: "Active days",
				value: [fig(fmt(s.activeDays))],
			},
			streak
				? {
						label: "Longest streak",
						date: span(st.from, st.to),
						value: [fig(fmt(st.days)), unit("days")],
					}
				: walked &&
					pos(st.goalDays) && {
						label: `Days of ${fmt(st.goal || 8000)}+ steps`,
						value: [fig(fmt(st.goalDays))],
					},
		],
	};
}

function workouts(d: Year): Draft {
	const w = d.workouts;

	if (!pos(w.sessions)) {
		return null;
	}

	const top = (w.top?.[0]?.name ?? "").trim();

	return {
		ink: ink.forest,
		lines: [
			{ label: "Workouts", value: [fig(fmt(w.sessions))] },
			pos(w.minutes) && {
				label: "Minutes",
				value: [fig(fmt(w.minutes))],
			},
			top ? { label: "Top activity", value: [fig(top)] } : null,
		],
	};
}

function energy(d: Year): Draft {
	if (!pos(d.energy.totalKcal)) {
		return null;
	}

	return {
		ink: ink.rust,
		lines: [
			{
				label: "Calories burned",
				value: [fig(fmt(d.energy.totalKcal))],
			},
		],
	};
}

export function chapters(d: Year): Chapter[] {
	return [steps, heart, sleep, water, habit, workouts, energy]
		.map((chapter) => chapter(d))
		.filter((c) => c !== null)
		.map((c) => ({
			ink: c.ink,
			lines: c.lines.filter((l): l is Line => !!l),
		}))
		.filter((c) => c.lines.length > 0);
}

function metricsOf(kit: Kit, face: Face) {
	const known = kit.metrics.get(face);

	if (known) {
		return known;
	}

	const m = makeFont(kit.fonts, face, 100).getMetrics();
	const found = {
		a: -m.ascent / 100,
		d: m.descent / 100,
		gap: (m.leading ?? 0) / 100,
	};

	kit.metrics.set(face, found);

	return found;
}

function normal(kit: Kit, face: Face) {
	const m = metricsOf(kit, face);

	return m.a + m.d + m.gap;
}

function measure(kit: Kit, text: string, style: TextStyle): Piece {
	const key = `${text}\n${JSON.stringify(style)}`;
	const known = kit.pieces.get(key);

	if (known) {
		return known;
	}

	const t = makeText(kit.fonts, text, style);
	const m = metricsOf(kit, style.face);
	const line = (style.height ?? 1.2) * style.size;
	const above = (line - (m.a + m.d) * style.size) / 2 + m.a * style.size;
	const piece = {
		t,
		w: t.w,
		above,
		below: line - above,
		pb: t.p.getLineMetrics()[0]?.baseline ?? above,
	};

	kit.pieces.set(key, piece);

	return piece;
}

function spaceOf(kit: Kit, style: TextStyle) {
	return measure(kit, "x x", style).w - 2 * measure(kit, "x", style).w;
}

function runOf(list: Spaced[]): Run {
	const parts: Placed[] = [];
	let x = 0;
	let above = 0;
	let below = 0;

	for (const { p, before = 0, after = 0 } of list) {
		x += before;
		parts.push({ ...p, x });
		x += p.w + after;
		above = Math.max(above, p.above);
		below = Math.max(below, p.below);
	}

	return { parts, w: x, above, below };
}

function figure(size: number, lead: boolean, color: string): TextStyle {
	return {
		face: "display",
		size,
		weight: 500,
		tabular: true,
		spacing: -0.005,
		height: lead ? 1.18 : 1.1,
		color,
	};
}

function figuresOf(
	kit: Kit,
	bits: Bit[],
	size: number,
	lead: boolean,
	color: string,
	s: number,
) {
	const u = Math.max(10, 10.5 * Math.min(s, 1.05));
	const mono = normal(kit, "mono");
	const faint = tint(color, 0.78);

	return runOf(
		bits.map((bit, i) => {
			if (bit.kind === "unit") {
				return {
					p: measure(kit, bit.text, {
						face: "mono",
						size: u,
						spacing: 0.1,
						upper: true,
						height: mono,
						color: faint,
					}),
					before: 0.4 * u,
				};
			}

			if (bit.kind === "time") {
				return {
					p: measure(kit, bit.text, {
						face: "mono",
						size: u,
						height: mono,
						color: faint,
					}),
					before: 0.06 * u,
					after: i === bits.length - 1 ? 0 : 0.25 * u,
				};
			}

			if (bit.kind === "to") {
				const z = 0.72 * size;

				return {
					p: measure(kit, bit.text, {
						face: "text",
						size: z,
						italic: true,
						height: normal(kit, "text"),
						color: tint(color, 0.75),
					}),
					before: 0.28 * z,
					after: 0.28 * z,
				};
			}

			return { p: measure(kit, bit.text, figure(size, lead, color)) };
		}),
	);
}

function wrapped(kit: Kit, text: string, style: TextStyle, width: number) {
	const p = measure(kit, text, { ...style, width, align: "right" });
	const lines = p.t.p.getLineMetrics().length;

	return runOf([
		{
			p: {
				...p,
				w: width,
				below:
					p.below + (lines - 1) * (style.height ?? 1.2) * style.size,
			},
		},
	]);
}

function rowOf(kit: Kit, line: Line, n: number, color: string, s: number) {
	const lead = n >= 0;
	const gut = 28 * s;
	const gap = 7 * s;
	const ms = Math.min(s, 1.05);
	const style: TextStyle = lead
		? {
				face: "mono",
				size: 12 * ms,
				weight: 500,
				spacing: 0.14,
				upper: true,
				height: 1,
				color,
			}
		: {
				face: "text",
				size: 15.5 * s,
				height: 1.4,
				color: tint(ink.black, 0.88),
			};
	const label = { p: measure(kit, line.label, style) };
	const dateSize = Math.max(10, 10.5 * ms);
	const key = runOf(
		line.date
			? [
					label,
					{
						p: measure(kit, line.date, {
							face: "mono",
							size: dateSize,
							spacing: 0.08,
							upper: true,
							height: normal(kit, "mono"),
							color: kit.theme.muted,
						}),
						before: spaceOf(kit, style) + 0.2 * dateSize,
					},
				]
			: [label],
	);
	const no = lead
		? measure(kit, ROMAN[n] ?? String(n + 1), {
				face: "display",
				size: 13 * s,
				italic: true,
				height: 1,
				color: kit.theme.muted,
			})
		: null;
	const fixed =
		gut + key.w + 2 * gap + 22 * s + (line.bars ? 60 * s + gap : 0);
	const fits = (r: Run) => fixed + r.w <= BOX.w + 0.5;
	const size = (lead ? 25 : 17) * s;
	let value = figuresOf(kit, line.value, size, lead, color, s);
	let fv = 1;

	for (let k = 1; k <= 5 && !fits(value); k++) {
		fv = 1 - 0.04 * k;
		value = figuresOf(kit, line.value, size * fv, lead, color, s);
	}

	const wrap = !fits(value);

	if (wrap && line.value.length === 1) {
		value = wrapped(
			kit,
			line.value[0].text,
			figure(size * fv, lead, color),
			BOX.w - gut,
		);
	}

	const above = Math.max(
		key.above,
		no?.above ?? 0,
		2,
		line.bars ? 13 * s : 0,
		wrap ? 0 : value.above,
	);
	const below = Math.max(key.below, no?.below ?? 0, wrap ? 0 : value.below);

	return {
		no,
		key,
		value,
		bars: line.bars,
		ink: color,
		wrap,
		squeezed: fv < 1,
		above,
		below,
		h: above + below + (wrap ? gap + value.above + value.below : 0),
	};
}

function titleOf(kit: Kit, year: number, s: number) {
	const size = Math.min(s, 1.1) * 29;
	const plain: TextStyle = {
		face: "display",
		size,
		spacing: -0.01,
		height: 1.1,
		color: kit.theme.fg,
	};
	const soft: TextStyle = {
		...plain,
		weight: 300,
		italic: true,
		color: kit.theme.muted,
	};
	const space = spaceOf(kit, plain);

	return runOf([
		{ p: measure(kit, "Your", soft) },
		{
			p: measure(kit, String(year), { ...plain, weight: 600 }),
			before: space,
		},
		{ p: measure(kit, "in numbers", soft), before: space },
	]);
}

function balanced(kit: Kit, type: string, style: TextStyle) {
	if (measure(kit, type, style).w <= BOX.w) {
		return type;
	}

	const words = type.split(" ");
	let cut = 1;
	let best = Number.POSITIVE_INFINITY;

	for (let k = 1; k < words.length; k++) {
		const w = Math.max(
			measure(kit, words.slice(0, k).join(" "), style).w,
			measure(kit, words.slice(k).join(" "), style).w,
		);

		if (w < best) {
			best = w;
			cut = k;
		}
	}

	return `${words.slice(0, cut).join(" ")}\n${words.slice(cut).join(" ")}`;
}

function endOf(kit: Kit, type: string, s: number): End | null {
	if (!type) {
		return null;
	}

	const mono = normal(kit, "mono");
	const kick = measure(kit, "All told, you were", {
		face: "mono",
		size: Math.min(s, 1.15) * 10,
		spacing: 0.2,
		upper: true,
		height: mono,
		color: kit.theme.muted,
		align: "center",
		width: BOX.w,
	});
	const size = Math.min(s, 1.1) * 30;
	const style: TextStyle = {
		face: "display",
		size,
		weight: 500,
		italic: true,
		spacing: -0.015,
		height: 1.05,
		color: ink.oxblood,
	};
	const text = balanced(kit, type, style);
	const verdict = measure(kit, text, {
		...style,
		align: "center",
		width: BOX.w,
	});
	const lines = text.split("\n").length;

	return {
		kick,
		verdict,
		h: kick.above + kick.below + 5 * s + lines * 1.05 * size + 0.08 * size,
	};
}

function fitAt(
	kit: Kit,
	list: Chapter[],
	type: string,
	year: number,
	s: number,
): Fit {
	const title = titleOf(kit, year, s);
	const end = endOf(kit, type, s);
	const table = list.map((c, n) =>
		c.lines.map((line, j) => rowOf(kit, line, j === 0 ? n : -1, c.ink, s)),
	);
	const rows = table.flat();
	const tableH =
		26 * s + sum(rows.map((r) => r.h)) + (table.length - 1) * 16 * s;

	return {
		s,
		title,
		table,
		end,
		rest: title.above + title.below + tableH + (end?.h ?? 0),
		parts: end ? 3 : 2,
		shares: rows.length + 2 * (table.length - 1) + 2,
		squeezed: rows.flatMap((r, i) => (r.squeezed ? [i] : [])),
	};
}

function gapOf(f: Fit, air: number) {
	return (BOX.h - f.rest - air * f.shares) / (f.parts + 1);
}

function fitted(kit: Kit, list: Chapter[], type: string, year: number) {
	const tried = new Map<number, Fit>();
	const at = (k: number) => {
		const known = tried.get(k);

		if (known) {
			return known;
		}

		const f = fitAt(
			kit,
			list,
			type,
			year,
			Math.round((SCALE.max - SCALE.step * k) * 100) / 100,
		);

		tried.set(k, f);

		return f;
	};
	const anyway = new Set(at(SCALE.normal).squeezed);
	const ok = (f: Fit) =>
		gapOf(f, 0) >= GAP && f.squeezed.every((i) => anyway.has(i));
	let lo = 0;
	let hi = SCALE.steps;

	while (lo < hi) {
		const mid = Math.floor((lo + hi) / 2);

		if (ok(at(mid))) {
			hi = mid;
		} else {
			lo = mid + 1;
		}
	}

	return at(lo);
}

function dotsAt(b: SkPathBuilder, x: number, w: number, y: number) {
	const n = Math.floor(w / 5);

	if (n < 1) {
		return;
	}

	const step = n > 1 ? (w - 5) / (n - 1) : 0;

	for (let i = 0; i < n; i++) {
		b.addCircle(x + 2.5 + i * step, y, 1);
	}
}

function place(kit: Kit, f: Fit, air: number): Scene {
	const { s } = f;
	const texts: Scene["texts"] = [];
	const shapes: Scene["shapes"] = [];
	const put = (r: Run, x: number, base: number) => {
		for (const part of r.parts) {
			texts.push({ t: part.t, x: x + part.x, y: base - part.pb });
		}
	};
	const gut = 28 * s;
	const gap = 7 * s;
	const titleH = f.title.above + f.title.below;
	const tableH = f.rest - titleH - (f.end?.h ?? 0) + air * f.shares;
	const even = gapOf(f, air);
	const space = Math.max(0, even);
	let y = BOX.top + (even < 0 ? (even * (f.parts + 1)) / 2 : space);

	put(f.title, BOX.x + (BOX.w - f.title.w) / 2, y + f.title.above);
	y += titleH + space;

	const rules = Skia.PathBuilder.Make();
	const hairs = Skia.PathBuilder.Make();
	const bottom = y + tableH;

	rules.addRect({ x: BOX.x, y, width: BOX.w, height: 2 });
	rules.addRect({ x: BOX.x, y: y + 5, width: BOX.w, height: 1 });
	rules.addRect({ x: BOX.x, y: bottom - 6, width: BOX.w, height: 1 });
	rules.addRect({ x: BOX.x, y: bottom - 2, width: BOX.w, height: 2 });

	let at = y + 13 * s + air;

	f.table.forEach((rows, c) => {
		if (c > 0) {
			at += 8 * s + air;
			hairs.addRect({ x: BOX.x, y: at, width: BOX.w, height: 1 });
			at += 8 * s + air;
		}

		const dots = Skia.PathBuilder.Make();
		const faint = Skia.PathBuilder.Make();
		const on = Skia.PathBuilder.Make();
		const color = rows[0]?.ink ?? ink.black;

		for (const row of rows) {
			const base = at + air / 2 + row.above;
			const right = row.wrap ? BOX.w : BOX.w - row.value.w - gap;
			const from = gut + row.key.w + gap;

			if (row.no) {
				texts.push({ t: row.no.t, x: BOX.x, y: base - row.no.pb });
			}

			put(row.key, BOX.x + gut, base);
			put(
				row.value,
				BOX.x + BOX.w - row.value.w,
				row.wrap ? base + row.below + gap + row.value.above : base,
			);

			if (row.bars) {
				const room = right - from - gap;
				const lead = Math.max(22 * s, room - 92 * s);
				const width = room - lead;
				const bar = (width - 11 * 2 * s) / 12;

				dotsAt(dots, BOX.x + from, lead, base - 1);
				row.bars.forEach((b, m) => {
					const h = Math.max(0.08, b.h) * 13 * s;

					(b.on ? on : faint).addRect({
						x: BOX.x + from + lead + gap + m * (bar + 2 * s),
						y: base - h,
						width: bar,
						height: h,
					});
				});
			} else {
				dotsAt(dots, BOX.x + from, right - from, base - 1);
			}

			at += row.h + air;
		}

		shapes.push({ path: dots.detach(), paint: fill(tint(color, 0.55)) });
		shapes.push({ path: faint.detach(), paint: fill(tint(color, 0.2)) });
		shapes.push({ path: on.detach(), paint: fill(color) });
	});

	shapes.push({ path: hairs.detach(), paint: fill(kit.theme.line) });
	shapes.push({ path: rules.detach(), paint: fill(kit.theme.fg) });

	if (f.end) {
		const top = bottom + space;
		const { kick, verdict } = f.end;
		const kickH = kick.above + kick.below;

		texts.push({ t: kick.t, x: BOX.x, y: top + kick.above - kick.pb });
		texts.push({
			t: verdict.t,
			x: BOX.x,
			y: top + kickH + 5 * s + verdict.above - verdict.pb,
		});
	}

	return { texts, shapes };
}

function build({ data, fonts, theme }: BuildContext): Scene {
	const kit: Kit = { fonts, theme, pieces: new Map(), metrics: new Map() };
	const list = chapters(data);
	const f = fitted(kit, list, verdictFor(data).type, data.year);
	const spare = gapOf(f, 0) - ROOMY;
	const air =
		spare > 0 ? Math.min(AIR, (spare * (f.parts + 1)) / f.shares) : 0;
	const scene = place(kit, f, air);
	const kept = new Set(scene.texts.map((text) => text.t.p));

	for (const piece of kit.pieces.values()) {
		if (!kept.has(piece.t.p)) {
			piece.t.p.dispose();
		}
	}

	return scene;
}

export const stats = defineSlide<Scene>({
	id: "stats",
	name: "In numbers",
	ink: ink.black,
	theme: "paper",
	dur: 1,
	skip(data) {
		return chapters(data).length ? false : "No figures recorded this year.";
	},
	build,
	draw(canvas, _t, s) {
		"worklet";

		for (const shape of s.shapes) {
			canvas.drawPath(shape.path, shape.paint);
		}

		for (const text of s.texts) {
			text.t.p.paint(canvas, text.x, text.y);
		}
	},
});
