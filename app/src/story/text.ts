import {
	FontSlant,
	type FontWeight,
	type SkFont,
	Skia,
	type SkParagraph,
	type SkTypefaceFontProvider,
	TextAlign,
} from "@shopify/react-native-skia";
import { axes, type Face, family, fixed } from "./fonts";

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
	opsz?: number;
	soft?: number;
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

const probed = new WeakMap<SkTypefaceFontProvider, boolean>();

function variable(fonts: SkTypefaceFontProvider) {
	const known = probed.get(fonts);

	if (known !== undefined) {
		return known;
	}

	const width = (weight: number) => {
		const builder = Skia.ParagraphBuilder.Make({}, fonts);

		builder.pushStyle({
			fontFamilies: [family.display],
			fontSize: 40,
			fontVariations: [{ axis: "wght", value: weight }],
		});
		builder.addText("Wwwww");

		const p = builder.build();

		p.layout(10000);

		return p.getLongestLine();
	};
	const works = Math.abs(width(800) - width(300)) > 1;

	probed.set(fonts, works);

	return works;
}

function familyFor(fonts: SkTypefaceFontProvider, face: Face) {
	if (face === "display" || face === "text") {
		return variable(fonts) ? family[face] : fixed[face];
	}

	return family[face];
}

function variationsFor(fonts: SkTypefaceFontProvider, style: TextStyle) {
	if (style.face !== "display" && style.face !== "text") {
		return undefined;
	}

	if (!variable(fonts)) {
		return undefined;
	}

	const range = axes[style.face];
	const opsz =
		style.opsz ?? Math.max(range.min, Math.min(range.max, style.size));
	const list = [
		{ axis: "opsz", value: opsz },
		{ axis: "wght", value: style.weight ?? 400 },
	];

	if (style.soft !== undefined) {
		list.push({ axis: "SOFT", value: style.soft });
	}

	return list;
}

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
		fontFamilies: [familyFor(fonts, style.face)],
		fontSize: style.size,
		fontVariations: variationsFor(fonts, style),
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
	const name =
		face === "display" || face === "text" ? fixed[face] : family[face];
	const typeface = fonts.matchFamilyStyle(name, {
		weight: weight as FontWeight,
		slant: italic ? FontSlant.Italic : FontSlant.Upright,
	});

	return Skia.Font(typeface, size);
}
