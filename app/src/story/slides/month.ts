import {
	ClipOp,
	createPicture,
	FilterMode,
	MipmapMode,
	type SkCanvas,
	type SkFont,
	type SkImage,
	Skia,
	type SkPaint,
	type SkPath,
	type SkPathBuilder,
	type SkPicture,
	type SkTextBlob,
	type SkTypefaceFontProvider,
	TileMode,
} from "@shopify/react-native-skia";
import { ink } from "@/theme/ink";
import {
	camera as cameraEase,
	clamp,
	fmt,
	inOutCubic,
	lerp,
	outBack,
	outCubic,
	outQuart,
	settle,
} from "../motion";
import { eraser, faded, fill, stroke } from "../paint";
import { seeded } from "../random";
import { type BuildContext, defineSlide, page, safe } from "../slide";
import { makeFont, makeText, type Text, type TextStyle } from "../text";
import type { Year } from "../year";

const COLS = 3;
const CELL = 114;
const ROW = 109;
const ROW_MAX = 128;
const BRAND = 52;
const SHARE = 774;
const HEAD_H = 98;
const VS_H = 48;
const GRID_H = 398;
const MIN_GAP = 38;
const EDGE = 22;

const HUB = 12.5;
const MAX_LEN = 68.65;
const TIP = 2.7;
const STEM = 0.4;
const PEAK_TIP = 3.4;
const LIGHT = 0.34;

const T_SWEEP = 0.7;
const PER_DAY = 0.045;
const GROW = 0.55;
const T_BEST = 2.6;
const T_PULL = 4.3;
const PULL = 1.8;
const T_OTHERS = T_PULL + 0.6;
const T_HEAD = 5.85;
const T_VS = 6.45;
const T_LEDE = 0.35;
const T_OUT = T_PULL - 0.15;

const CLOSE_R = 190;
const ZOOM_MIN = 2.35;
const ZOOM_MAX = 3.6;
const DRIFT = 2.8 / 2.35;
const LEDE_INK = 172;
const LABEL_H = 62;
const TIP_GAP = 30;
const RAY_GAP = 14;
const DEG = Math.PI / 180;

const ENGRAVE = 0.9;
const STAGGER = 0.6;
const TAPE_AT = 0.25;
const TAPE = 0.4;
const PEN = 1.55;
const ART_X = 398;
const ART_Y = 852;
const BG_ALPHA = 0.09;
const KO_BLUR = 9;
const LEVELS = 24;

const LEDE = { top: safe.top + 30, line: 35.98, base: 27, lift: 36.96 };
const HEAD = { base: 41, line: 48.95, above: 47, below: 12 };
const VS = { base1: 34, base2: 8, up1: 23, down1: 6 };
const VS2 = { up: 15, down: 5 };
const BEST = { h: 60, date: 12, n: 54, side: 36 };

type Pt = [number, number];
type Ext = { u: number; d: number; l: number; r: number };
type Along = { x: number; y: number; a: number };

const angle = (i: number, n: number) => (i / n) * Math.PI * 2;
const f2 = (n: number) => Math.round(n * 100) / 100;

function reach(lens: number[], n: number, roll = 0): Ext {
	const e = { u: 7, d: 7, l: 12, r: 12 };

	lens.forEach((len, i) => {
		if (len < 0.05) {
			return;
		}

		const a = angle(i, n) + roll;
		const R = HUB + len;

		e.u = Math.max(e.u, R * Math.cos(a));
		e.d = Math.max(e.d, -R * Math.cos(a));
		e.r = Math.max(e.r, R * Math.sin(a));
		e.l = Math.max(e.l, -R * Math.sin(a));
	});

	return e;
}

function collides(
	list: number[],
	days: number[][],
	at: (m: number) => { x: number; y: number },
	k: number,
	S: number,
) {
	const GAP = 9;

	for (const a of list) {
		const ca = at(a);
		const na = days[a].length;

		for (let i = 0; i < na; i++) {
			if (!days[a][i]) {
				continue;
			}

			const ang = angle(i, na);
			const R = S * (HUB + days[a][i] * k);
			const tx = ca.x + Math.sin(ang) * R;
			const ty = ca.y - Math.cos(ang) * R;

			for (const b of list) {
				if (b === a) {
					continue;
				}

				const cb = at(b);
				const vx = tx - cb.x;
				const vy = ty - cb.y;
				const d = Math.hypot(vx, vy);

				if (d > S * (HUB + MAX_LEN) + GAP) {
					continue;
				}

				if (d < S * HUB + GAP) {
					return true;
				}

				const nb = days[b].length;
				const j = Math.round(
					((Math.atan2(vx, -vy) / (Math.PI * 2) + 1) % 1) * nb,
				);

				for (let jj = j - 2; jj <= j + 2; jj++) {
					const v = days[b][(jj + nb) % nb];

					if (!v) {
						continue;
					}

					const ux = Math.sin(angle(jj, nb));
					const uy = -Math.cos(angle(jj, nb));
					const along = Math.max(
						S * HUB,
						Math.min(S * (HUB + v * k), vx * ux + vy * uy),
					);

					if (Math.hypot(vx - ux * along, vy - uy * along) < GAP) {
						return true;
					}
				}
			}
		}
	}

	return false;
}

function compare(pct: number, tracked: number) {
	const steady = tracked >= 12 ? "A steady year:" : "A steady pace:";

	if (pct >= 95) {
		const times = Math.round((1 + pct / 100) * 10) / 10;
		const word = (
			{
				2: "Twice",
				3: "Three times",
				4: "Four times",
				5: "Five times",
			} as Record<number, string>
		)[times];

		return word
			? { line1: `${word} the steps`, line2: "of an average month." }
			: {
					line1: " times the steps",
					line2: "of an average month.",
					count: { line: 1, to: times, from: 1, fixed: true },
				};
	}

	if (pct >= 15) {
		return {
			line1: "% more steps",
			line2: "than an average month.",
			count: { line: 1, to: pct, from: 0, fixed: false },
		};
	}

	if (pct >= 1) {
		return {
			line1: steady,
			line2: "% more steps than an average month.",
			count: { line: 2, to: pct, from: 0, fixed: false },
			long: true,
		};
	}

	return {
		line1: steady,
		line2: "every month much like the others.",
		long: true,
	};
}

function model(data: Year) {
	const s = data.steps;
	const peak = s.peak.index;
	const days = data.months.map((_, m) =>
		s.daily.slice(
			data.monthStart[m],
			data.monthStart[m] + data.daysInMonth[m],
		),
	);
	const pd = days[peak];
	const [bd, bm] = String(s.best.date).split(" ");
	let best = pd.indexOf(Math.max(...pd));

	if (
		bm === data.months[peak].slice(0, 3) &&
		pd[Number(bd) - 1] !== undefined
	) {
		best = Number(bd) - 1;
		pd[best] = s.best.value;
	}

	const bestValue = pd[best];
	const empty = days.map((d) => d.every((v) => !v));
	const has = days.map((_, m) => m).filter((m) => !empty[m]);
	const first = Math.min(peak, has.length ? has[0] : 0);
	const last = Math.max(peak, has.length ? has[has.length - 1] : 11);
	const list: number[] = [];
	let cols = COLS;
	let S = 1;

	if (last - first + 1 >= 7) {
		for (
			let m = Math.floor(first / COLS) * COLS;
			m < (Math.floor(last / COLS) + 1) * COLS;
			m++
		) {
			list.push(m);
		}
	} else {
		for (let m = first; m <= last; m++) {
			list.push(m);
		}

		cols = list.length === 1 ? 1 : 2;
		S = list.length === 1 ? 2 : list.length <= 4 ? 1.5 : 1.3;
	}

	const rows = Math.ceil(list.length / cols);
	const slot = new Map(
		list.map((m, i) => {
			const row = Math.floor(i / cols);
			const count = Math.min(cols, list.length - row * cols);

			return [
				m,
				{ row, x: 195 + ((i % cols) - (count - 1) / 2) * CELL * S },
			];
		}),
	);
	const slotOf = (m: number) => slot.get(m) as { row: number; x: number };

	const maxDay = Math.max(1, ...s.daily, bestValue);
	let k = MAX_LEN / maxDay;
	let row = ROW * S;
	let inkTop = 0;
	let inkBot = 0;

	for (let i = 0; i < 60; i++, k *= 0.97) {
		const kk = k;
		const ext = new Map(
			list.map((m) => {
				const e = reach(
					days[m].map((v) => v * kk),
					days[m].length,
				);

				return [m, { u: e.u * S, d: e.d * S, l: e.l * S, r: e.r * S }];
			}),
		);
		const extOf = (m: number) => ext.get(m) as Ext;
		const up = Math.max(
			...list.filter((m) => slotOf(m).row === 0).map((m) => extOf(m).u),
		);
		const down = Math.max(
			...list
				.filter((m) => slotOf(m).row === rows - 1)
				.map((m) => extOf(m).d),
		);

		row =
			rows > 1
				? Math.max(
						ROW * S,
						Math.min(
							ROW_MAX * S,
							(GRID_H - up - down) / (rows - 1),
						),
					)
				: ROW * S;

		const rr = row;

		inkTop = Math.min(...list.map((m) => rr * slotOf(m).row - extOf(m).u));
		inkBot = Math.max(...list.map((m) => rr * slotOf(m).row + extOf(m).d));

		const sides = list.every(
			(m) =>
				slotOf(m).x - extOf(m).l >= EDGE &&
				slotOf(m).x + extOf(m).r <= 390 - EDGE,
		);
		const clear = !collides(
			list,
			days,
			(m) => ({ x: slotOf(m).x, y: rr * slotOf(m).row }),
			kk,
			S,
		);

		if (
			sides &&
			clear &&
			(SHARE - BRAND - HEAD_H - VS_H - (inkBot - inkTop)) / 4 >= MIN_GAP
		) {
			break;
		}
	}

	const gap = (SHARE - BRAND - HEAD_H - VS_H - (inkBot - inkTop)) / 4;
	const headTop = BRAND + gap;
	const gridTop = headTop + HEAD_H + gap;
	const vsTop = gridTop + (inkBot - inkTop) + gap;

	const screenOf = (m: number) =>
		slot.has(m)
			? { x: slotOf(m).x, y: gridTop - inkTop + row * slotOf(m).row }
			: { x: -500, y: -500 };
	const pcs = screenOf(peak);
	const pc = { x: pcs.x / S, y: pcs.y / S };
	const months = days.map((d, m) => {
		const sc = screenOf(m);

		return {
			m,
			name: data.months[m],
			n: d.length,
			lens: d.map((v) => v * k),
			c: { x: sc.x / S, y: sc.y / S },
			dist: Math.hypot((sc.x - pcs.x) / (CELL * S), (sc.y - pcs.y) / row),
			empty: empty[m],
			hidden: !slot.has(m),
		};
	});

	const pm = months[peak];
	const th = (angle(best, pm.n) / DEG + 360) % 360;
	let roll = 0;

	if (th > 30 && th < 90) {
		roll = 30 - th;
	} else if (th >= 90 && th < 150) {
		roll = 150 - th;
	} else if (th > 210 && th <= 270) {
		roll = 210 - th;
	} else if (th > 270 && th < 330) {
		roll = 330 - th;
	}

	const phi = (th + roll) * DEG;
	const up = Math.cos(phi) > 0;
	const R = HUB + pm.lens[best];
	const zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, CLOSE_R / R));
	const e = reach(pm.lens, pm.n, roll * DEG);
	const Rs = zoom * R;
	const tipDy = -Rs * Math.cos(phi);
	const top = up
		? Math.min(tipDy - TIP_GAP, -zoom * e.u - RAY_GAP) - LABEL_H
		: -zoom * e.u;
	const bottom = up
		? zoom * e.d
		: Math.max(tipDy + TIP_GAP, zoom * e.d + RAY_GAP) + LABEL_H;
	const close = {
		zoom,
		roll,
		up,
		left: Math.sin(phi) < 0,
		eu: e.u,
		ed: e.d,
		x: 195 - 0.3 * Rs * Math.sin(phi),
		y: (LEDE_INK + SHARE) / 2 - (top + bottom) / 2,
	};

	const shown = months
		.filter((mo) => !mo.hidden)
		.map((mo) => ({ c: mo.c, e: reach(mo.lens, mo.n) }));
	const pad = 8 / S;
	const gridBox = {
		l: Math.min(...shown.map((q) => q.c.x - q.e.l)) - pad,
		r: Math.max(...shown.map((q) => q.c.x + q.e.r)) + pad,
		t: Math.min(...shown.map((q) => q.c.y - q.e.u)) - pad,
		b: Math.max(...shown.map((q) => q.c.y + q.e.d)) + pad,
	};

	return {
		months,
		peak,
		best,
		bestValue,
		pc,
		pcs,
		scale: S,
		tracked: has.length,
		close,
		frame: {
			headTop,
			gridTop,
			gridBot: gridTop + inkBot - inkTop,
			vsTop,
		},
		gridBox,
	};
}

type Stroke = { d: string; w: number; dl: number; cls: string };

type Engraver = {
	strokes: Stroke[];
	pts: Pt[];
	tapes: Along[];
	line: (d: string, w: number, dl?: number, cls?: string) => void;
	mark: (ps: Pt[]) => void;
};

function engraver(): Engraver {
	const strokes: Stroke[] = [];
	const pts: Pt[] = [];
	const tapes: Along[] = [];

	return {
		strokes,
		pts,
		tapes,
		line(d, w, dl = 0, cls = "") {
			strokes.push({ d, w, dl, cls });
		},
		mark(ps) {
			pts.push(...ps);
		},
	};
}

const g1 = (n: number) => Math.round(n * 10) / 10;
const pt = (x: number, y: number) => `${g1(x)} ${g1(y)}`;

function spline(ps: Pt[], m = 4) {
	const out: Pt[] = [ps[0]];

	for (let i = 0; i < ps.length - 1; i++) {
		const p0 = ps[Math.max(0, i - 1)];
		const p1 = ps[i];
		const p2 = ps[i + 1];
		const p3 = ps[Math.min(ps.length - 1, i + 2)];

		for (let j = 1; j <= m; j++) {
			const t = j / m;
			const t2 = t * t;
			const t3 = t2 * t;
			const at = (k: number) =>
				0.5 *
				(2 * p1[k] +
					(p2[k] - p0[k]) * t +
					(2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
					(3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);

			out.push([at(0), at(1)]);
		}
	}

	return out;
}

const poly = (ps: Pt[], closed = false) =>
	`M${ps.map((q) => pt(q[0], q[1])).join("L")}${closed ? "Z" : ""}`;
const curve = (ps: Pt[], m: number, closed = false) =>
	poly(spline(ps, m), closed);

function stem(
	x0: number,
	y0: number,
	a: number,
	len: number,
	bend: number,
	n = 16,
) {
	let x = x0;
	let y = y0;
	const ps: Pt[] = [[x, y]];

	for (let i = 1; i <= n; i++) {
		const ai = a + bend * (i / n) ** 1.6;

		x += (Math.sin(ai) * len) / n;
		y -= (Math.cos(ai) * len) / n;
		ps.push([x, y]);
	}

	return ps;
}

function along(ps: Pt[], t: number): Along {
	const k = Math.min(0.9999, Math.max(0, t)) * (ps.length - 1);
	const i = Math.floor(k);
	const u = k - i;
	const [x1, y1] = ps[i];
	const [x2, y2] = ps[i + 1];

	return {
		x: x1 + (x2 - x1) * u,
		y: y1 + (y2 - y1) * u,
		a: Math.atan2(x2 - x1, y1 - y2),
	};
}

function twig(
	e: Engraver,
	ps: Pt[],
	w0: number,
	w1: number,
	w: number,
	dl: number,
) {
	const l: Pt[] = [];
	const r: Pt[] = [];

	ps.forEach((q, i) => {
		const t = i / (ps.length - 1);
		const h = along(ps, t);
		const hw = (w0 + (w1 - w0) * t) / 2;

		l.push([q[0] - Math.cos(h.a) * hw, q[1] - Math.sin(h.a) * hw]);
		r.push([q[0] + Math.cos(h.a) * hw, q[1] + Math.sin(h.a) * hw]);
	});

	e.line(curve([...l, ...r.reverse()], 2, true), w, dl);
	e.mark(l);
}

type LeafOptions = {
	at?: number;
	curl?: number;
	teeth?: number;
	lobes?: number;
	veins?: number;
	w?: number;
	dl?: number;
	n?: number;
	m?: number;
};

function leaf(
	e: Engraver,
	x: number,
	y: number,
	a: number,
	L: number,
	W: number,
	o: LeafOptions = {},
) {
	const {
		at = 0.4,
		curl = 0,
		teeth = 0,
		lobes = 0,
		veins = 0,
		w = 0.8,
		dl = 0,
		n = 14,
		m = 3,
	} = o;
	const ux = Math.sin(a);
	const uy = -Math.cos(a);
	const nx = -uy;
	const ny = ux;
	const k = Math.log(0.5) / Math.log(at);
	const half = (t: number) =>
		W * Math.sin(Math.PI * Math.min(1, Math.max(0, t)) ** k);
	const P = (t: number, s: number): Pt => {
		const c = curl * L * t * t + s * half(t);

		return [x + ux * L * t + nx * c, y + uy * L * t + ny * c];
	};
	const N = teeth ? Math.max(n, Math.round(L / 2.4)) : lobes ? lobes * 4 : n;
	const side = (s: number) =>
		Array.from({ length: N + 1 }, (_, i) => {
			const t = i / N;
			const f = teeth
				? i % 2
					? 1 - teeth
					: 1
				: lobes
					? 0.62 + 0.38 * Math.abs(Math.sin(Math.PI * t * lobes))
					: 1;

			return P(t, s * f);
		});
	const outline = [...side(-1), ...side(1).reverse().slice(1)];

	e.line(teeth ? poly(outline, true) : curve(outline, m, true), w, dl);
	e.mark(outline);
	e.line(
		curve(
			Array.from({ length: 7 }, (_, i) => P((i / 6) * 0.9, 0)),
			2,
		),
		w * 0.7,
		dl + 0.1,
	);

	for (let j = 1; j <= veins; j++) {
		const t0 = 0.08 + (0.8 * j) / (veins + 1);

		for (const s of [-1, 1]) {
			e.line(
				curve(
					[P(t0, 0), P(t0 + 0.06, s * 0.45), P(t0 + 0.14, s * 0.88)],
					3,
				),
				w * 0.55,
				dl + 0.2 + j * 0.03,
			);
		}
	}
}

function blossom(
	e: Engraver,
	x: number,
	y: number,
	r: number,
	rot: number,
	w: number,
	dl: number,
) {
	const P = (a: number, rr: number): Pt => [
		x + Math.sin(a) * rr,
		y - Math.cos(a) * rr,
	];

	for (let i = 0; i < 5; i++) {
		const a = rot + (i * 2 * Math.PI) / 5;

		e.line(
			curve(
				[
					P(a - 0.36, r * 0.2),
					P(a - 0.52, r * 0.68),
					P(a - 0.3, r),
					P(a, r * 0.9),
					P(a + 0.3, r),
					P(a + 0.52, r * 0.68),
					P(a + 0.36, r * 0.2),
				],
				3,
			),
			w,
			dl,
		);
	}

	for (let i = 0; i < 9; i++) {
		const a = rot + i * 0.7;

		e.line(poly([P(a, r * 0.16), P(a + 0.1, r * 0.42)]), w * 0.6, dl + 0.2);
	}

	e.mark([P(0, r), P(Math.PI / 2, r), P(Math.PI, r), P(-Math.PI / 2, r)]);
}

function tape(
	e: Engraver,
	x: number,
	y: number,
	a: number,
	len: number,
	wid: number,
	rand: () => number,
	dl: number,
) {
	const ux = Math.cos(a);
	const uy = Math.sin(a);
	const vx = -uy;
	const vy = ux;
	const P = (s: number, t: number): Pt => [
		x + (ux * s * len) / 2 + (vx * t * wid) / 2,
		y + (uy * s * len) / 2 + (vy * t * wid) / 2,
	];
	const end = (s: number) =>
		[-1, -0.5, 0, 0.5, 1].map((t) => P(s + (rand() - 0.5) * 0.08, t));
	const left = end(-1);
	const right = end(1).reverse();

	e.line(poly([...left, ...right], true), 0.7, dl, "tape");

	for (const t of [-0.45, 0, 0.45]) {
		e.line(poly([P(-0.9, t), P(0.9, t)]), 0.35, dl, "tape-weave");
	}
}

function grasses(e: Engraver, rand: () => number) {
	for (const [a, L, curl] of [
		[-0.1, 150, 0.2],
		[-0.72, 104, -0.28],
		[-0.4, 128, 0.12],
		[0.1, 88, -0.22],
	]) {
		leaf(e, -6 + rand() * 8, 0, a, L, 3.2, { at: 0.16, curl, w: 0.7 });
	}

	[
		[-0.34, 245, -0.2],
		[-0.12, 212, -0.34],
		[-0.56, 176, 0.08],
	].forEach(([a, len, bend], j) => {
		const ps = stem(rand() * 6 - 3, 0, a, len, bend);
		const dl = 0.1 + j * 0.1;

		twig(e, ps, 2.2, 0.9, 0.7, dl);

		if (j === 0) {
			e.tapes.push(along(ps, 0.34));
		}

		for (const t of [0.28, 0.5]) {
			const q = along(ps, t);

			e.line(
				poly([
					[q.x - Math.cos(q.a) * 2.4, q.y - Math.sin(q.a) * 2.4],
					[q.x + Math.cos(q.a) * 2.4, q.y + Math.sin(q.a) * 2.4],
				]),
				0.6,
				dl,
			);
		}

		for (let i = 0; i < 10; i++) {
			const q = along(ps, 0.6 + i * 0.04);
			const s = i % 2 ? 1 : -1;

			if (j !== 1) {
				const ba = q.a + s * (0.72 - i * 0.04);
				const bl = 18 - i * 1.2;
				const tip: Pt = [
					q.x + Math.sin(ba) * bl,
					q.y - Math.cos(ba) * bl,
				];

				e.line(
					curve(
						[
							[q.x, q.y],
							[
								q.x + Math.sin(ba - s * 0.15) * bl * 0.55,
								q.y - Math.cos(ba - s * 0.15) * bl * 0.55,
							],
							tip,
						],
						3,
					),
					0.5,
					dl + 0.3,
				);
				leaf(e, tip[0], tip[1], ba - s * 0.12, 9, 2, {
					at: 0.42,
					w: 0.55,
					dl: dl + 0.4,
					n: 6,
				});
			} else {
				leaf(e, q.x, q.y, q.a + s * 0.3, 13 - i * 0.4, 2.6, {
					at: 0.42,
					w: 0.55,
					dl: dl + 0.4,
					n: 6,
				});
			}
		}

		const q = along(ps, 1);

		leaf(e, q.x, q.y, q.a, 10, 2, {
			at: 0.42,
			w: 0.55,
			dl: dl + 0.5,
			n: 6,
		});
	});
}

function blossoms(e: Engraver, rand: () => number) {
	const main = stem(0, 0, -0.42, 220, -0.22);

	twig(e, main, 4.6, 1.4, 0.75, 0);
	e.tapes.push(along(main, 0.3));

	const tips = [along(main, 1)];

	for (const [t, da, len, bend] of [
		[0.36, -1.0, 76, -0.15],
		[0.58, 0.4, 58, -0.3],
		[0.8, -0.75, 42, 0.12],
	]) {
		const q = along(main, t);
		const ps = stem(q.x, q.y, q.a + da, len, bend);

		twig(e, ps, 2.6, 1, 0.65, 0.2);
		tips.push(along(ps, 1), along(ps, 0.55));
	}

	[0.18, 0.46, 0.68, 0.9].forEach((t, i) => {
		const q = along(main, t);
		const s = i % 2 ? 1 : -1;

		leaf(e, q.x, q.y, q.a + s * 0.95, 30, 11, {
			at: 0.36,
			teeth: 0.12,
			veins: 4,
			curl: s * 0.06,
			w: 0.65,
			dl: 0.35 + i * 0.05,
		});
	});

	tips.forEach((q, i) => {
		for (let j = 0; j < (i % 2 ? 2 : 3); j++) {
			const a = q.a + (j - 1) * 0.8 + (rand() - 0.5) * 0.3;
			const pl = 9 + rand() * 6;
			const c: Pt = [q.x + Math.sin(a) * pl, q.y - Math.cos(a) * pl];

			e.line(poly([[q.x, q.y], c]), 0.5, 0.45);

			if (j === 2) {
				leaf(e, c[0], c[1], a, 7, 2.8, {
					at: 0.5,
					w: 0.55,
					dl: 0.5,
					n: 6,
				});
			} else {
				const r = 9.5 + rand() * 1.5;

				blossom(e, c[0], c[1], r, rand() * 2, 0.6, 0.5 + j * 0.08);
			}
		}
	});
}

function beech(e: Engraver, rand: () => number) {
	const main = stem(0, 0, -0.46, 218, -0.18);

	twig(e, main, 3.6, 1.2, 0.7, 0);
	e.tapes.push(along(main, 0.3));

	for (let i = 0; i < 7; i++) {
		const q = along(main, 0.2 + i * 0.115);
		const s = i % 2 ? 1 : -1;
		const L = 42 - Math.abs(i - 3) * 2.6;
		const bx = q.x + Math.sin(q.a + s * 0.9) * 4;
		const by = q.y - Math.cos(q.a + s * 0.9) * 4;

		e.line(
			poly([
				[q.x, q.y],
				[bx, by],
			]),
			0.6,
			0.2,
		);
		leaf(e, bx, by, q.a + s * (0.9 + rand() * 0.15), L, L * 0.36, {
			at: 0.45,
			teeth: 0.04,
			veins: 7,
			curl: s * 0.05,
			w: 0.7,
			dl: 0.2 + i * 0.06,
		});
	}
}

function fern(e: Engraver) {
	const ps = stem(0, 0, -0.3, 242, -0.58);

	twig(e, ps, 2.6, 0.8, 0.75, 0);
	e.tapes.push(along(ps, 0.28));

	for (let i = 0, t = 0.17; t < 0.97; i++, t = 0.17 + i * 0.032) {
		const q = along(ps, t);
		const s = i % 2 ? 1 : -1;
		const L =
			5 +
			42 *
				(1 - (t - 0.17) / 0.83) ** 0.8 *
				Math.min(1, 0.55 + (t - 0.17) * 3);

		leaf(e, q.x, q.y, q.a + s * (1.25 - 0.45 * t), L, L * 0.19, {
			at: 0.3,
			lobes: Math.max(2, Math.round(L / 5)),
			w: 0.6,
			dl: 0.1 + t * 0.6,
			m: 2,
		});
	}
}

function herbarium(peak: number, top: number) {
	const e = engraver();
	const rand = seeded(37);
	const season = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0][peak];

	if (season === 0) {
		fern(e);
	} else if (season === 1) {
		blossoms(e, rand);
	} else if (season === 2) {
		grasses(e, rand);
	} else {
		beech(e, rand);
	}

	const left = 262;
	const fits = (s: number) =>
		e.pts.every(([x, y]) => {
			const X = ART_X + x * s;
			const Y = ART_Y + y * s;

			return X >= left && Y >= top && (Y < SHARE - 45 || X >= 294);
		});
	let k = 1.05;

	while (k > 0.3 && !fits(k)) {
		k *= 0.97;
	}

	for (const q of e.tapes) {
		tape(e, q.x, q.y, q.a + (rand() - 0.5) * 0.3, 26, 8, rand, 0.9);
	}

	return {
		k: f2(k),
		strokes: e.strokes.map((st) => ({
			...st,
			w: f2((st.w * PEN) / k),
			dl: f2(st.dl),
		})),
	};
}

type Group = {
	start: number;
	paint: SkPaint;
	levels: SkPath[];
};

type Tape = { path: SkPath; start: number; weave: boolean; line: SkPaint };

type Box = { x: number; y: number; w: number; h: number };

function artImage(draw: (canvas: SkCanvas) => void, box: Box, density: number) {
	const k = Math.min(3, Math.max(1, density));
	const surface = Skia.Surface.Make(
		Math.max(1, Math.ceil(box.w * k)),
		Math.max(1, Math.ceil(box.h * k)),
	);

	if (!surface) {
		return null;
	}

	const canvas = surface.getCanvas();

	canvas.scale(k, k);
	canvas.translate(-box.x, -box.y);
	draw(canvas);
	surface.flush();

	return surface.makeImageSnapshot();
}

function glyphSet(fonts: SkTypefaceFontProvider, style: TextStyle) {
	const digits = Array.from({ length: 10 }, (_, d) =>
		makeText(fonts, String(d), style),
	);

	return {
		digits,
		comma: makeText(fonts, ",", style),
		dot: makeText(fonts, ".", style),
		base: digits[0].p.getLineMetrics()[0]?.baseline ?? digits[0].h,
	};
}

type Glyphs = ReturnType<typeof glyphSet>;

function glyphOf(g: Glyphs, c: string) {
	"worklet";

	if (c === ",") {
		return g.comma;
	}

	if (c === ".") {
		return g.dot;
	}

	return g.digits[c.charCodeAt(0) - 48];
}

function widthOf(g: Glyphs, str: string) {
	"worklet";

	let w = 0;

	for (let i = 0; i < str.length; i++) {
		w += glyphOf(g, str[i]).w;
	}

	return w;
}

function drawDigits(
	canvas: SkCanvas,
	g: Glyphs,
	str: string,
	x: number,
	baseline: number,
) {
	"worklet";

	let at = x;

	for (let i = 0; i < str.length; i++) {
		const glyph = glyphOf(g, str[i]);

		glyph.p.paint(canvas, at, baseline - g.base);
		at += glyph.w;
	}
}

const baseOf = (t: Text) => t.p.getLineMetrics()[0]?.baseline ?? t.h;
const nudge = (st: TextStyle) => -((st.spacing ?? 0) * st.size) / 2;

function labelBlob(font: SkFont, text: string) {
	const ids = font.getGlyphIDs(text);
	const widths = font.getGlyphWidths(ids);
	const ls = 0.06 * 10;
	const total = widths.reduce((a, w) => a + w + ls, 0);
	const m = font.getMetrics();
	const shift = (-m.ascent - m.descent) / 2;
	let x = -total / 2;
	const xforms = widths.map((w) => {
		const r = Skia.RSXform(1, 0, x, shift);

		x += w + ls;

		return r;
	});

	return Skia.TextBlob.MakeFromRSXform(text, xforms, font);
}

const WEEKDAYS = [
	"Sunday",
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
];

type MonthDraw = {
	peak: boolean;
	cx: number;
	cy: number;
	n: number;
	lens: number[];
	sin: number[];
	cos: number[];
	start: number[];
	first: number;
	done: number;
	hub: number;
	maxLen: number;
	full: SkPath;
	tip: number;
	alpha: number;
	label: SkTextBlob;
	labelPaint: SkPaint;
	labelAlpha: number;
	pad: number;
};

function addRay(
	b: SkPathBuilder,
	cx: number,
	cy: number,
	ux: number,
	uy: number,
	len: number,
	tip: number,
) {
	"worklet";

	if (len < 0.05) {
		return;
	}

	const nx = -uy;
	const ny = ux;
	const w = Math.min(tip, len * 0.9) / 2;
	const s = STEM / 2;
	const r1 = HUB + len - w;
	const x0 = cx + ux * HUB;
	const y0 = cy + uy * HUB;
	const x1 = cx + ux * r1;
	const y1 = cy + uy * r1;

	b.moveTo(x0 + nx * s, y0 + ny * s)
		.lineTo(x1 + nx * w, y1 + ny * w)
		.arcToRotated(w, w, 0, true, true, x1 - nx * w, y1 - ny * w)
		.lineTo(x0 - nx * s, y0 - ny * s)
		.close();
}

function raysPath(mo: MonthDraw, skip: number) {
	const b = Skia.PathBuilder.Make();

	for (let i = 0; i < mo.n; i++) {
		if (i !== skip) {
			addRay(b, mo.cx, mo.cy, mo.sin[i], -mo.cos[i], mo.lens[i], mo.tip);
		}
	}

	return b.detach();
}

type Cam = { z: number; x: number; y: number; rot: number };

type Scene = ReturnType<typeof build>;

function build({ data, fonts, theme, density }: BuildContext) {
	const md = model(data);
	const s = data.steps;
	const S = md.scale;
	const name = data.months[s.peak.index];
	const cmp = compare(s.peak.vsAverage, md.tracked);

	const fg = fill(theme.fg);
	const mutedA = Skia.Color(theme.muted)[3];
	const muted = fill(theme.muted);
	const labelFont = makeFont(fonts, "mono", 10, 500);
	const boldFont = makeFont(fonts, "mono", 10, 500);

	boldFont.setEmbolden(true);

	const shown = md.months.filter((mo) => !mo.hidden);
	const months: MonthDraw[] = shown.map((mo) => {
		const peak = mo.m === md.peak;
		const start = mo.lens.map((_, i) =>
			peak
				? T_SWEEP + i * PER_DAY
				: T_OTHERS + mo.dist * 0.16 + (i / mo.n) * 0.3,
		);
		const sin = mo.lens.map((_, i) => Math.sin(angle(i, mo.n)));
		const cos = mo.lens.map((_, i) => Math.cos(angle(i, mo.n)));
		const draw: MonthDraw = {
			peak,
			cx: mo.c.x,
			cy: mo.c.y,
			n: mo.n,
			lens: mo.lens,
			sin,
			cos,
			start,
			first: start[0],
			done: start[start.length - 1] + GROW,
			hub: peak ? T_SWEEP - 0.35 : T_OTHERS + mo.dist * 0.16 - 0.1,
			maxLen: Math.max(...mo.lens),
			full: Skia.Path.Make(),
			tip: peak ? PEAK_TIP : TIP,
			alpha: peak ? 1 : LIGHT,
			label: labelBlob(
				peak ? boldFont : labelFont,
				mo.name.slice(0, 3).toUpperCase(),
			),
			labelPaint: peak ? fg : muted,
			labelAlpha: peak ? 1 : mutedA * (mo.empty ? 0.5 : 1),
			pad: 6 / S + (peak ? 8 : 2),
		};

		draw.full = raysPath(draw, peak ? md.best : -1);

		return draw;
	});
	const peakAt = shown.findIndex((mo) => mo.m === md.peak);
	const pm = months[peakAt];
	const bestA = angle(md.best, pm.n);
	const bestLen = pm.lens[md.best];
	const bestFull = (() => {
		const b = Skia.PathBuilder.Make();

		addRay(
			b,
			pm.cx,
			pm.cy,
			Math.sin(bestA),
			-Math.cos(bestA),
			bestLen,
			PEAK_TIP,
		);

		return b.detach();
	})();
	const tip = {
		x: pm.cx + Math.sin(bestA) * (HUB + bestLen),
		y: pm.cy - Math.cos(bestA) * (HUB + bestLen),
	};

	const display = (
		size: number,
		weight: number,
		italic: boolean,
		spacing: number,
		height: number,
		color = theme.fg,
	): TextStyle => ({
		face: "display",
		size,
		weight,
		italic,
		spacing,
		height,
		color,
	});

	const ledeUp = display(30, 400, false, -0.015, 1.12);
	const ledeEm = display(30, 400, true, -0.015, 1.12);
	const strong = md.bestValue >= 18000;
	const ledeSpace =
		makeText(fonts, "x x", ledeUp).w - 2 * makeText(fonts, "x", ledeUp).w;
	const lede = [
		[makeText(fonts, "Some days,", ledeUp)],
		[
			makeText(fonts, strong ? "you barely" : "you just", ledeUp),
			makeText(fonts, strong ? "sat down." : "kept moving.", ledeEm),
		],
	];
	const ledeParts = lede.map((parts) => {
		let x = safe.x;

		return parts.map((t) => {
			const at = { t, x, px: x + nudge(ledeUp), base: baseOf(t) };

			x += t.w + ledeSpace;

			return at;
		});
	});
	const ledeR = Math.max(
		...ledeParts.map((parts) => {
			const last = parts[parts.length - 1];

			return last.x + last.t.w;
		}),
	);

	const headUp = display(48, 600, false, -0.025, 1.02);
	const headEm = display(48, 500, true, -0.025, 1.02);
	const headSpace =
		makeText(fonts, "x x", headUp).w - 2 * makeText(fonts, "x", headUp).w;
	const headTop = md.frame.headTop - 4;
	const headWords = [
		{ t: makeText(fonts, name, headEm), line: 0, delay: 0 },
		{ t: makeText(fonts, "was", headUp), line: 0, delay: 0.14 },
		{ t: makeText(fonts, "your", headUp), line: 1, delay: 0.28 },
		{ t: makeText(fonts, "month.", headUp), line: 1, delay: 0.42 },
	];
	const xs = [safe.x, safe.x];
	const head = headWords.map((w) => {
		const x = xs[w.line];

		xs[w.line] += w.t.w + headSpace;

		return {
			t: w.t,
			x,
			px: x + nudge(headUp),
			top: headTop + w.line * HEAD.line,
			y: headTop + HEAD.base + w.line * HEAD.line - baseOf(w.t),
			delay: w.delay,
		};
	});
	const headR = Math.max(...head.map((w) => w.x + w.t.w));

	const vsEm = display(24, 600, true, -0.01, 1.3);
	const vsText: TextStyle = {
		face: "text",
		size: 20,
		weight: 400,
		height: 1.3,
		color: theme.muted,
	};
	const vsBottom = md.frame.vsTop + VS_H + 5;
	const count = cmp.count;
	const vsLines = [
		{ t: makeText(fonts, cmp.line1, vsEm), y: vsBottom - VS.base1 },
		{ t: makeText(fonts, cmp.line2, vsText), y: vsBottom - VS.base2 },
	].map((l, i) => ({
		...l,
		dx: i ? 0 : nudge(vsEm),
		base: baseOf(l.t),
		glyphs:
			count && count.line === i + 1
				? glyphSet(fonts, { ...(i ? vsText : vsEm), tabular: true })
				: null,
	}));
	const countText = (v: number) =>
		count ? (count.fixed ? v.toFixed(1) : fmt(v)) : "";
	const vsW = vsLines.map(
		(l) =>
			l.t.w +
			(l.glyphs && count ? widthOf(l.glyphs, countText(count.to)) : 0),
	);

	const day = md.best + 1;
	const weekday = WEEKDAYS[new Date(data.year, s.peak.index, day).getDay()];
	const dateStyle: TextStyle = {
		face: "mono",
		size: 12,
		weight: 500,
		spacing: 0.14,
		upper: true,
		color: theme.muted,
	};
	const date = makeText(fonts, `${weekday} ${day} ${name}`, dateStyle);
	const bestStyle = { ...display(40, 600, true, -0.02, 1), tabular: true };
	const bestDigits = glyphSet(fonts, bestStyle);
	const steps = makeText(fonts, " steps", {
		face: "text",
		size: 19,
		weight: 400,
		italic: true,
		color: theme.fg,
	});
	const labelW = Math.max(
		date.w,
		widthOf(bestDigits, fmt(md.bestValue)) + steps.w,
	);

	const art = herbarium(
		md.peak,
		cmp.long ? md.frame.vsTop + VS_H + 16 : md.frame.gridBot + 30,
	);
	const groups = new Map<
		string,
		{ start: number; w: number; paths: SkPath[] }
	>();
	const tapes: Tape[] = [];
	let minX = Number.POSITIVE_INFINITY;
	let minY = Number.POSITIVE_INFINITY;
	let maxX = Number.NEGATIVE_INFINITY;
	let maxY = Number.NEGATIVE_INFINITY;
	let engraved = 0;

	for (const st of art.strokes) {
		const path = Skia.Path.MakeFromSVGString(st.d);

		if (!path) {
			continue;
		}

		const r = path.computeTightBounds();
		const pad = st.w / 2 + 1;

		minX = Math.min(minX, r.x - pad);
		minY = Math.min(minY, r.y - pad);
		maxX = Math.max(maxX, r.x + r.width + pad);
		maxY = Math.max(maxY, r.y + r.height + pad);

		if (st.cls) {
			const start = st.dl * STAGGER + TAPE_AT;

			tapes.push({
				path,
				start,
				weave: st.cls === "tape-weave",
				line: stroke(theme.fg, st.w),
			});
			engraved = Math.max(engraved, start + TAPE);
			continue;
		}

		const key = `${st.dl}|${st.w}`;
		const group = groups.get(key) ?? {
			start: st.dl * STAGGER,
			w: st.w,
			paths: [],
		};

		group.paths.push(path);
		groups.set(key, group);
		engraved = Math.max(engraved, st.dl * STAGGER + ENGRAVE);
	}

	const strokesOf: Group[] = [...groups.values()].map((g) => {
		const contours = g.paths.map((p) => {
			const c = Skia.ContourMeasureIter(p, false, 1).next();

			return { c, len: c ? c.length() : 0, path: p };
		});
		const levels = Array.from({ length: LEVELS + 1 }, (_, j) => {
			const b = Skia.PathBuilder.Make();

			if (j === 0) {
				return b.detach();
			}

			for (const c of contours) {
				if (j === LEVELS || !c.c) {
					b.addPath(c.path);
				} else {
					b.addPath(c.c.getSegment(0, (c.len * j) / LEVELS, true));
				}
			}

			return b.detach();
		});

		return { start: g.start, paint: stroke(theme.fg, g.w), levels };
	});

	const k = art.k;
	const artBox = (() => {
		const x0 = Math.max(0, ART_X + minX * k);
		const y0 = Math.max(0, ART_Y + minY * k);
		const x1 = Math.min(page.w, ART_X + maxX * k);
		const y1 = Math.min(page.h, ART_Y + maxY * k);

		return {
			x: Math.floor(x0),
			y: Math.floor(y0),
			w: Math.max(1, Math.ceil(x1) - Math.floor(x0)),
			h: Math.max(1, Math.ceil(y1) - Math.floor(y0)),
		};
	})();
	const tapeFill = fill(theme.bg);
	const drawArt = (canvas: SkCanvas) => {
		canvas.save();
		canvas.translate(ART_X, ART_Y);
		canvas.scale(k, k);

		for (const g of strokesOf) {
			canvas.drawPath(g.levels[LEVELS], g.paint);
		}

		for (const tp of tapes) {
			if (!tp.weave) {
				canvas.drawPath(tp.path, tapeFill);
			}

			canvas.drawPath(tp.path, tp.line);
		}

		canvas.restore();
	};

	const worldStill = Math.max(
		...months.map((mo) => Math.max(mo.done, mo.hub + 0.45)),
		T_PULL + PULL,
		T_BEST + 0.1 + 0.28 + 1.3,
	);
	const bgStill = Math.max(worldStill, engraved, T_VS);
	const fade = Skia.Paint();

	fade.setAlphaf(BG_ALPHA);

	const scene = {
		dur: 10,
		S,
		pc: md.pc,
		pcs: md.pcs,
		close: md.close,
		months,
		peakAt,
		bestFull,
		bestUx: Math.sin(bestA),
		bestUy: -Math.cos(bestA),
		bestLen,
		bestStart: pm.start[md.best],
		best: md.best,
		tip,
		gridBox: md.gridBox,
		worldStill,
		bgStill,
		engraved,
		paint: {
			fg,
			rays: fill(theme.fg),
			ring: stroke(theme.fg, 0.4),
			erase: eraser(KO_BLUR),
			fade,
			tapeFill,
		},
		ledeParts,
		ledeR,
		head,
		headTop,
		headR,
		vsLines,
		vsW,
		count: count ?? null,
		date,
		dateBase: baseOf(date),
		dateDx: nudge(dateStyle),
		digitDx: nudge(bestStyle),
		bestDigits,
		bestValue: md.bestValue,
		steps,
		stepsBase: baseOf(steps),
		labelW,
		art: {
			k,
			groups: strokesOf,
			tapes,
			box: artBox,
			image: artImage(drawArt, artBox, density),
			still: null as SkImage | null,
		},
		world: null as SkPicture | null,
	};

	scene.world = createPicture((canvas) => {
		drawWorld(
			canvas,
			100,
			scene,
			{ z: 1, x: md.pc.x, y: md.pc.y, rot: 0 },
			null,
		);
	});
	scene.art.still = artImage(
		(canvas) => {
			drawArt(canvas);
			knockouts(
				canvas,
				100,
				scene,
				{ z: S, x: md.pcs.x, y: md.pcs.y, rot: 0 },
				0,
				0,
				months.map((mo) => mo.maxLen),
			);
		},
		artBox,
		density,
	);

	return scene;
}

function cameraAt(t: number, s: Scene): Cam {
	"worklet";

	const c = s.close;

	if (t < T_PULL) {
		return {
			z: lerp(c.zoom * DRIFT, c.zoom, outCubic(clamp(t / T_PULL))),
			x: c.x,
			y: c.y,
			rot: c.roll,
		};
	}

	const p = inOutCubic(clamp((t - T_PULL) / PULL));

	return {
		z: Math.exp(lerp(Math.log(c.zoom), Math.log(s.S), p)),
		x: lerp(c.x, s.pcs.x, p),
		y: lerp(c.y, s.pcs.y, p),
		rot: lerp(c.roll, 0, p),
	};
}

function monthNow(mo: MonthDraw, t: number, skip: number) {
	"worklet";

	if (t < mo.first) {
		return { path: null, reach: 0 };
	}

	if (t >= mo.done) {
		return { path: mo.full, reach: mo.maxLen };
	}

	const b = Skia.PathBuilder.Make();
	let r = 0;

	for (let i = 0; i < mo.n; i++) {
		const g =
			t <= mo.start[i] ? 0 : outBack(clamp((t - mo.start[i]) / GROW));
		const len = mo.lens[i] * g;

		r = Math.max(r, len);

		if (i !== skip && len >= 0.05) {
			addRay(b, mo.cx, mo.cy, mo.sin[i], -mo.cos[i], len, mo.tip);
		}
	}

	return { path: b.detach(), reach: r };
}

function drawWorld(
	canvas: SkCanvas,
	t: number,
	s: Scene,
	cam: Cam,
	paths: ({ path: SkPath | null; reach: number } | null)[] | null,
) {
	"worklet";

	const rays = s.paint.rays;
	const dimIn = clamp((t - T_BEST) / 0.5);
	const dimOut = clamp((t - T_PULL + 0.2) / 0.6);
	const dim = 1 - 0.62 * outCubic(dimIn) * (1 - outCubic(dimOut));

	canvas.save();
	canvas.translate(cam.x, cam.y);
	canvas.scale(cam.z, cam.z);
	canvas.rotate(cam.rot, 0, 0);
	canvas.translate(-s.pc.x, -s.pc.y);

	for (let i = 0; i < s.months.length; i++) {
		const mo = s.months[i];
		const now = paths ? paths[i] : { path: mo.full, reach: mo.maxLen };

		if (now?.path) {
			rays.setAlphaf(mo.peak ? dim : mo.alpha);
			canvas.drawPath(now.path, rays);
		}

		if (mo.peak) {
			const g =
				t <= s.bestStart ? 0 : outBack(clamp((t - s.bestStart) / GROW));

			if (g >= 1 && t >= s.bestStart + GROW) {
				rays.setAlphaf(1);
				canvas.drawPath(s.bestFull, rays);
			} else if (g > 0) {
				const b = Skia.PathBuilder.Make();

				addRay(
					b,
					mo.cx,
					mo.cy,
					s.bestUx,
					s.bestUy,
					s.bestLen * g,
					PEAK_TIP,
				);
				rays.setAlphaf(1);
				canvas.drawPath(b.detach(), rays);
			}
		}

		const k = outBack(clamp((t - mo.hub) / 0.45));

		if (k > 0.001) {
			const paint = mo.labelPaint;

			paint.setAlphaf(mo.labelAlpha * clamp(k));
			canvas.save();
			canvas.translate(mo.cx, mo.cy);
			canvas.rotate(-cam.rot, 0, 0);
			canvas.scale(k, k);
			canvas.drawTextBlob(mo.label, 0, 0, paint);
			canvas.restore();
		}
	}

	const ring = s.paint.ring;

	for (let k = 0; k < 2; k++) {
		const q = clamp((t - T_BEST - 0.1 - k * 0.28) / 1.3);

		if (q > 0 && q < 1) {
			ring.setAlphaf(0.75 * (1 - q));
			canvas.drawCircle(
				s.tip.x,
				s.tip.y,
				TIP / 2 + 6.5 * outCubic(q),
				ring,
			);
		}
	}

	rays.setAlphaf(1);
	canvas.restore();
}

function anchorAt(s: Scene, cam: Cam) {
	"worklet";

	const c = s.close;
	const ro = cam.rot * DEG;
	const dx = s.tip.x - s.pc.x;
	const dy = s.tip.y - s.pc.y;
	const sx = cam.x + cam.z * (dx * Math.cos(ro) - dy * Math.sin(ro));
	const sy = cam.y + cam.z * (dx * Math.sin(ro) + dy * Math.cos(ro));

	return {
		x: c.left ? sx - BEST.side : sx + BEST.side,
		y: c.up
			? Math.min(sy - TIP_GAP, cam.y - cam.z * c.eu - RAY_GAP)
			: Math.max(sy + TIP_GAP, cam.y + cam.z * c.ed + RAY_GAP),
	};
}

function knockouts(
	canvas: SkCanvas,
	t: number,
	s: Scene,
	cam: Cam,
	ax: number,
	ay: number,
	reach: number[],
) {
	"worklet";

	const e = s.paint.erase;
	const box = (
		l: number,
		top: number,
		r: number,
		b: number,
		a: number,
		pad: number,
	) => {
		if (a <= 0.001) {
			return;
		}

		e.setAlphaf(Math.min(1, a));
		canvas.drawRRect(
			{
				rect: {
					x: l - pad,
					y: top - pad,
					width: r - l + 2 * pad,
					height: b - top + 2 * pad,
				},
				rx: 8,
				ry: 8,
			},
			e,
		);
	};
	const z = cam.z;
	const g = s.gridBox;
	const ga = clamp((t - T_OTHERS) / 0.8);

	canvas.save();
	canvas.translate(cam.x, cam.y);
	canvas.rotate(cam.rot, 0, 0);

	if (ga > 0.001) {
		e.setAlphaf(ga);
		canvas.drawRRect(
			{
				rect: {
					x: (g.l - s.pc.x) * z,
					y: (g.t - s.pc.y) * z,
					width: (g.r - g.l) * z,
					height: (g.b - g.t) * z,
				},
				rx: 14 * z,
				ry: 14 * z,
			},
			e,
		);
	}

	e.setAlphaf(1);

	for (let i = 0; i < s.months.length; i++) {
		const mo = s.months[i];
		const k = clamp((t - mo.hub + 0.25) / 0.25);

		if (k <= 0) {
			continue;
		}

		const r = HUB * 1.15 * k + reach[i] + mo.pad * k;

		canvas.drawCircle((mo.cx - s.pc.x) * z, (mo.cy - s.pc.y) * z, r * z, e);
	}

	canvas.restore();

	box(322, 30, 370, 60, 1, 0);
	box(140, SHARE, 250, SHARE + 42, 1, 12);

	const out = clamp((t - T_PULL + 0.15) / 0.5);

	box(safe.x, LEDE.top, s.ledeR, LEDE.top + 2 * LEDE.line, 1 - out, 6);

	const lw = Math.round(s.labelW);
	const lh = Math.round(BEST.h);
	const lx = s.close.left ? ax : ax - lw;
	const ly = s.close.up ? ay - lh : ay;

	box(
		lx,
		ly,
		lx + lw,
		ly + lh,
		clamp((t - T_BEST + 0.3) / 0.3) * (1 - out),
		6,
	);

	const h = s.head;

	box(
		safe.x,
		h[0].top + HEAD.base - HEAD.above,
		s.headR,
		h[2].top + HEAD.base + HEAD.below,
		clamp((t - T_HEAD + 0.35) / 0.3),
		6,
	);

	const va = clamp((t - T_VS + 0.3) / 0.3);
	const v1 = s.vsLines[0].y;
	const v2 = s.vsLines[1].y;

	box(safe.x, v1 - VS.up1, safe.x + s.vsW[0], v1 + VS.down1, va, 6);
	box(safe.x, v2 - VS2.up, safe.x + s.vsW[1], v2 + VS2.down, va, 6);
}

function drawBackground(
	canvas: SkCanvas,
	t: number,
	s: Scene,
	cam: Cam,
	ax: number,
	ay: number,
	reach: number[],
) {
	"worklet";

	const a = s.art;
	const bx = a.box;

	if (t >= s.bgStill && a.still) {
		canvas.drawImageRectOptions(
			a.still,
			{ x: 0, y: 0, width: a.still.width(), height: a.still.height() },
			{ x: bx.x, y: bx.y, width: bx.w, height: bx.h },
			FilterMode.Linear,
			MipmapMode.None,
			s.paint.fade,
		);

		return;
	}

	const sc = Math.max(1, cam.z / s.S) ** 0.075;
	const x0 = Math.max(0, cam.x + (bx.x - cam.x) * sc);
	const y0 = Math.max(0, cam.y + (bx.y - cam.y) * sc);
	const x1 = Math.min(page.w, cam.x + (bx.x + bx.w - cam.x) * sc);
	const y1 = Math.min(page.h, cam.y + (bx.y + bx.h - cam.y) * sc);

	if (x1 <= x0 || y1 <= y0) {
		return;
	}

	canvas.saveLayer(s.paint.fade, {
		x: x0,
		y: y0,
		width: x1 - x0,
		height: y1 - y0,
	});
	canvas.save();
	canvas.translate(cam.x, cam.y);
	canvas.scale(sc, sc);
	canvas.translate(-cam.x, -cam.y);

	if (t >= s.engraved && a.image) {
		canvas.drawImageRectOptions(
			a.image,
			{ x: 0, y: 0, width: a.image.width(), height: a.image.height() },
			{ x: bx.x, y: bx.y, width: bx.w, height: bx.h },
			FilterMode.Linear,
			MipmapMode.None,
			null,
		);
	} else {
		canvas.translate(ART_X, ART_Y);
		canvas.scale(a.k, a.k);

		for (let i = 0; i < a.groups.length; i++) {
			const g = a.groups[i];
			const q = outCubic(clamp((t - g.start) / ENGRAVE));
			const j = Math.round(q * LEVELS);

			if (j > 0) {
				canvas.drawPath(g.levels[j], g.paint);
			}
		}

		for (let i = 0; i < a.tapes.length; i++) {
			const tp = a.tapes[i];
			const q = outCubic(clamp((t - tp.start) / TAPE));

			if (q <= 0.001) {
				continue;
			}

			const line = tp.line;

			if (!tp.weave) {
				s.paint.tapeFill.setAlphaf(q);
				canvas.drawPath(tp.path, s.paint.tapeFill);
			}

			line.setAlphaf(q);
			canvas.drawPath(tp.path, line);
			line.setAlphaf(1);
		}

		s.paint.tapeFill.setAlphaf(1);
	}

	canvas.restore();
	knockouts(canvas, t, s, cam, ax, ay, reach);
	canvas.restore();
}

function drawBest(
	canvas: SkCanvas,
	t: number,
	s: Scene,
	ax: number,
	ay: number,
) {
	"worklet";

	const rise = settle(clamp((t - T_BEST - 0.1) / 0.8));
	const out = cameraEase(clamp((t - T_OUT) / 0.35));
	const a = rise * (1 - out);

	if (a <= 0.001) {
		return;
	}

	const c = s.close;
	const dy = 18 * (1 - rise) - 14 * out;
	const v = fmt(s.bestValue * outQuart(clamp((t - T_BEST - 0.15) / 1.3)));
	const nw = widthOf(s.bestDigits, v);
	const lineW = nw + s.steps.w;
	const top = (c.up ? ay - BEST.h : ay) + dy;
	const dateX = c.left ? ax : ax - s.date.w;
	const nX = c.left ? ax : ax - lineW;
	const w = Math.max(s.date.w, lineW);

	faded(
		canvas,
		a,
		() => {
			s.date.p.paint(
				canvas,
				dateX + s.dateDx,
				top + BEST.date - s.dateBase,
			);
			drawDigits(canvas, s.bestDigits, v, nX + s.digitDx, top + BEST.n);
			s.steps.p.paint(canvas, nX + nw, top + BEST.n - s.stepsBase);
		},
		{
			x: (c.left ? ax : ax - w) - 20,
			y: top - 20,
			width: w + 40,
			height: BEST.h + 40,
		},
	);
}

function drawLede(canvas: SkCanvas, t: number, s: Scene) {
	"worklet";

	const out = cameraEase(clamp((t - T_OUT) / 0.5));

	if (out >= 0.999 || t < T_LEDE) {
		return;
	}

	const dy = -14 * out;

	faded(
		canvas,
		1 - out,
		() => {
			for (let i = 0; i < s.ledeParts.length; i++) {
				const p = settle(clamp((t - T_LEDE - i * 0.12) / 1));

				if (p <= 0) {
					continue;
				}

				const top = LEDE.top + i * LEDE.line + dy;
				const parts = s.ledeParts[i];

				canvas.save();
				canvas.clipRect(
					{ x: safe.x, y: top, width: safe.w, height: LEDE.line },
					ClipOp.Intersect,
					true,
				);

				for (let j = 0; j < parts.length; j++) {
					const part = parts[j];

					part.t.p.paint(
						canvas,
						part.px,
						top + LEDE.base + LEDE.lift * (1 - p) - part.base,
					);
				}

				canvas.restore();
			}
		},
		{
			x: safe.x - 4,
			y: LEDE.top - 20,
			width: safe.w + 8,
			height: 2 * LEDE.line + 40,
		},
	);
}

function drawHead(canvas: SkCanvas, t: number, s: Scene) {
	"worklet";

	for (let i = 0; i < s.head.length; i++) {
		const w = s.head[i];
		const u = clamp((t - T_HEAD - w.delay) / 0.75);

		if (u <= 0) {
			continue;
		}

		const first = settle(clamp(u / 0.55));
		const second = settle(clamp((u - 0.55) / 0.45));
		const scale = u < 0.55 ? lerp(1.4, 0.97, first) : lerp(0.97, 1, second);
		const op = u < 0.55 ? first : 1;
		const blur = u < 0.55 ? 6 * (1 - first) : 0;
		const ox = w.x + w.t.w / 2;
		const oy = w.top + 0.7 * HEAD.line;

		canvas.save();
		canvas.translate(ox, oy);
		canvas.scale(scale, scale);
		canvas.translate(-ox, -oy);

		if (op >= 0.999 && blur < 0.05) {
			w.t.p.paint(canvas, w.px, w.y);
		} else {
			const paint = Skia.Paint();
			const m = 3 * blur + 12;

			paint.setAlphaf(op);

			if (blur >= 0.05) {
				paint.setImageFilter(
					Skia.ImageFilter.MakeBlur(blur, blur, TileMode.Decal, null),
				);
			}

			canvas.saveLayer(paint, {
				x: w.x - m,
				y: w.y - m,
				width: w.t.w + 2 * m,
				height: w.t.h + 2 * m,
			});
			w.t.p.paint(canvas, w.px, w.y);
			canvas.restore();
		}

		canvas.restore();
	}
}

function drawVs(canvas: SkCanvas, t: number, s: Scene) {
	"worklet";

	const rise = settle(clamp((t - T_VS) / 0.9));

	if (rise <= 0.001) {
		return;
	}

	const dy = 18 * (1 - rise);
	const c = s.count;
	let str = "";

	if (c) {
		const v =
			c.from + (c.to - c.from) * outQuart(clamp((t - T_VS - 0.1) / 0.9));

		str = c.fixed ? v.toFixed(1) : fmt(v);
	}

	faded(
		canvas,
		rise,
		() => {
			for (let i = 0; i < s.vsLines.length; i++) {
				const l = s.vsLines[i];
				const y = l.y + dy;
				let x = safe.x + l.dx;

				if (l.glyphs) {
					drawDigits(canvas, l.glyphs, str, x, y);
					x += widthOf(l.glyphs, str);
				}

				l.t.p.paint(canvas, x, y - l.base);
			}
		},
		{
			x: safe.x - 4,
			y: s.vsLines[0].y - 40 + dy,
			width: safe.w + 8,
			height: s.vsLines[1].y - s.vsLines[0].y + 60,
		},
	);
}

export const month = defineSlide<Scene>({
	id: "month",
	name: "Peak month",
	ink: ink.sepia,
	theme: "paper",
	dur: 10,
	skip(data) {
		const daily = data.steps?.daily;

		if (!daily?.some((v) => v > 0)) {
			return "No steps recorded this year.";
		}

		const months = data.months.filter(
			(_, m) =>
				daily
					.slice(
						data.monthStart[m],
						data.monthStart[m] + data.daysInMonth[m],
					)
					.filter((v) => v > 0).length >= 7,
		).length;

		return months < 3
			? "Fewer than three months of steps, so no month can stand out yet."
			: false;
	},
	build,
	taps: () => [{ at: T_BEST + 1.3, strong: true }, { at: T_VS }],
	draw(canvas, t, s) {
		"worklet";

		const cam = cameraAt(t, s);
		const at = anchorAt(s, cam);
		const still = t >= s.worldStill && s.world;
		const paths: ({ path: SkPath | null; reach: number } | null)[] = [];
		const reach: number[] = [];

		if (!still || t < s.bgStill) {
			for (let i = 0; i < s.months.length; i++) {
				const now = monthNow(
					s.months[i],
					t,
					s.months[i].peak ? s.best : -1,
				);

				paths.push(now);
				reach.push(now.reach);
			}
		}

		drawBackground(canvas, t, s, cam, at.x, at.y, reach);

		if (still && s.world) {
			canvas.save();
			canvas.scale(s.S, s.S);
			canvas.drawPicture(s.world);
			canvas.restore();
		} else {
			drawWorld(canvas, t, s, cam, paths);
		}

		drawBest(canvas, t, s, at.x, at.y);
		drawLede(canvas, t, s);
		drawHead(canvas, t, s);
		drawVs(canvas, t, s);
	},
});
