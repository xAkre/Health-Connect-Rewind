import { paper, tint } from "@/theme/ink";

export type ThemeKind = "paper" | "inverted";

export type Theme = {
	kind: ThemeKind;
	ink: string;
	fg: string;
	bg: string;
	line: string;
	soft: string;
	muted: string;
};

export function themeFor(ink: string, kind: ThemeKind): Theme {
	if (kind === "inverted") {
		return {
			kind,
			ink,
			fg: paper.base,
			bg: ink,
			line: tint(paper.base, 0.22),
			soft: tint(paper.base, 0.12),
			muted: tint(paper.base, 0.68),
		};
	}

	return {
		kind,
		ink,
		fg: ink,
		bg: paper.base,
		line: tint(ink, 0.18),
		soft: tint(ink, 0.1),
		muted: tint(ink, 0.64),
	};
}
