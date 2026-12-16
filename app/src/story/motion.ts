export function clamp(v: number) {
	"worklet";

	return Math.max(0, Math.min(1, v));
}

export function lerp(a: number, b: number, p: number) {
	"worklet";

	return a + (b - a) * p;
}

export function phase(t: number, start: number, dur: number) {
	"worklet";

	return clamp((t - start) / dur);
}

export function outCubic(p: number) {
	"worklet";

	return 1 - (1 - p) ** 3;
}

export function outQuart(p: number) {
	"worklet";

	return 1 - (1 - p) ** 4;
}

export function outExpo(p: number) {
	"worklet";

	return p === 1 ? 1 : 1 - 2 ** (-10 * p);
}

export function inOutCubic(p: number) {
	"worklet";

	return p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
}

export function outBack(p: number) {
	"worklet";

	const c = 1.70158;

	return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2;
}

export function smooth(p: number) {
	"worklet";

	return p * p * (3 - 2 * p);
}

export function bezier(
	x1: number,
	y1: number,
	x2: number,
	y2: number,
	p: number,
) {
	"worklet";

	if (p <= 0) {
		return 0;
	}

	if (p >= 1) {
		return 1;
	}

	const cx = 3 * x1;
	const bx = 3 * (x2 - x1) - cx;
	const ax = 1 - cx - bx;
	const cy = 3 * y1;
	const by = 3 * (y2 - y1) - cy;
	const ay = 1 - cy - by;
	let s = p;

	for (let i = 0; i < 8; i++) {
		const x = ((ax * s + bx) * s + cx) * s - p;
		const dx = (3 * ax * s + 2 * bx) * s + cx;

		if (Math.abs(x) < 1e-5) {
			break;
		}

		if (Math.abs(dx) < 1e-6) {
			break;
		}

		s -= x / dx;
	}

	return ((ay * s + by) * s + cy) * s;
}

export function settle(p: number) {
	"worklet";

	return bezier(0.2, 0.8, 0.2, 1, p);
}

export function camera(p: number) {
	"worklet";

	return bezier(0.65, 0, 0.35, 1, p);
}

export function spring(p: number) {
	"worklet";

	return bezier(0.34, 1.4, 0.64, 1, p);
}

export function cssEase(p: number) {
	"worklet";

	return bezier(0.25, 0.1, 0.25, 1, p);
}

export function cssEaseInOut(p: number) {
	"worklet";

	return bezier(0.42, 0, 0.58, 1, p);
}

export function fmt(n: number) {
	"worklet";

	const digits = String(Math.round(Math.abs(n)));
	let out = "";

	for (let i = 0; i < digits.length; i++) {
		if (i > 0 && (digits.length - i) % 3 === 0) {
			out += ",";
		}

		out += digits[i];
	}

	return n <= -0.5 ? `-${out}` : out;
}
