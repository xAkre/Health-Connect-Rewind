import {
	FontSlant,
	type FontWeight,
	type SkFont,
	Skia,
	type SkParagraph,
	type SkTypefaceFontProvider,
	TextAlign,
} from "@shopify/react-native-skia";
import { type Face, family } from "./fonts";

export type TextStyle = {
	face: Face;
	size: number;
	color: string;
	weight?: number;
	italic?: boolean;
	spacing?: number;
	height?: number;
	tabular?: boolean;
	upper?: boolean;
	align?: "left" | "center" | "right";
	width?: number;
};

export type Text = {
	p: SkParagraph;
	w: number;
	h: number;
};

const aligns = {
	left: TextAlign.Left,
	center: TextAlign.Center,
	right: TextAlign.Right,
};

export function makeText(
	fonts: SkTypefaceFontProvider,
	text: string,
	style: TextStyle,
): Text {
	const builder = Skia.ParagraphBuilder.Make(
		{ textAlign: aligns[style.align ?? "left"] },
		fonts,
	);

	builder.pushStyle({
		color: Skia.Color(style.color),
		fontFamilies: [family[style.face]],
		fontSize: style.size,
		fontStyle: {
			weight: (style.weight ?? 400) as FontWeight,
			slant: style.italic ? FontSlant.Italic : FontSlant.Upright,
		},
		letterSpacing: (style.spacing ?? 0) * style.size,
		heightMultiplier: style.height ?? 1.2,
		halfLeading: true,
		fontFeatures: style.tabular
			? [
					{ name: "tnum", value: 1 },
					{ name: "lnum", value: 1 },
				]
			: undefined,
	});
	builder.addText(style.upper ? text.toUpperCase() : text);

	const p = builder.build();

	p.layout(style.width ?? 100000);

	return { p, w: p.getLongestLine(), h: p.getHeight() };
}

export function makeFont(
	fonts: SkTypefaceFontProvider,
	face: Face,
	size: number,
	weight = 400,
	italic = false,
): SkFont {
	const typeface = fonts.matchFamilyStyle(family[face], {
		weight: weight as FontWeight,
		slant: italic ? FontSlant.Italic : FontSlant.Upright,
	});

	return Skia.Font(typeface, size);
}
