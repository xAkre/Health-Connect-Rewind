export const paper = {
	base: "#F2EEE4",
	deep: "#E9E3D6",
	card: "#FBF9F4",
};

export const ink = {
	black: "#1E1B18",
	sepia: "#6A4A2E",
	oxblood: "#6B1F24",
	indigo: "#283463",
	teal: "#1F4E4A",
	forest: "#2F4A2A",
	rust: "#9A4419",
	ochre: "#735410",
};

export type Ink = keyof typeof ink;

export function tint(color: string, alpha: number) {
	const hex = Math.round(alpha * 255)
		.toString(16)
		.padStart(2, "0");

	return `${color}${hex}`;
}

export const line = tint(ink.black, 0.18);
export const soft = tint(ink.black, 0.1);
export const muted = tint(ink.black, 0.64);
