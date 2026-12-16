import { Caveat_500Medium, Caveat_700Bold } from "@expo-google-fonts/caveat";
import {
	DMMono_400Regular,
	DMMono_500Medium,
} from "@expo-google-fonts/dm-mono";
import {
	Fraunces_300Light,
	Fraunces_400Regular,
	Fraunces_400Regular_Italic,
	Fraunces_500Medium,
	Fraunces_500Medium_Italic,
	Fraunces_600SemiBold,
	Fraunces_600SemiBold_Italic,
	Fraunces_700Bold,
	Fraunces_700Bold_Italic,
} from "@expo-google-fonts/fraunces";
import {
	Newsreader_400Regular,
	Newsreader_400Regular_Italic,
	Newsreader_500Medium,
	Newsreader_500Medium_Italic,
} from "@expo-google-fonts/newsreader";
import type { FontFamilyDefinition } from "expo-font";

export const families = {
	display: "Fraunces",
	text: "Newsreader",
	mono: "DM Mono",
	hand: "Caveat",
};

export const fontFamilies: FontFamilyDefinition[] = [
	{
		fontFamily: families.display,
		fontDefinitions: [
			{ path: Fraunces_300Light, weight: 300, style: "normal" },
			{ path: Fraunces_400Regular, weight: 400, style: "normal" },
			{ path: Fraunces_400Regular_Italic, weight: 400, style: "italic" },
			{ path: Fraunces_500Medium, weight: 500, style: "normal" },
			{ path: Fraunces_500Medium_Italic, weight: 500, style: "italic" },
			{ path: Fraunces_600SemiBold, weight: 600, style: "normal" },
			{ path: Fraunces_600SemiBold_Italic, weight: 600, style: "italic" },
			{ path: Fraunces_700Bold, weight: 700, style: "normal" },
			{ path: Fraunces_700Bold_Italic, weight: 700, style: "italic" },
		],
	},
	{
		fontFamily: families.text,
		fontDefinitions: [
			{ path: Newsreader_400Regular, weight: 400, style: "normal" },
			{
				path: Newsreader_400Regular_Italic,
				weight: 400,
				style: "italic",
			},
			{ path: Newsreader_500Medium, weight: 500, style: "normal" },
			{ path: Newsreader_500Medium_Italic, weight: 500, style: "italic" },
		],
	},
	{
		fontFamily: families.mono,
		fontDefinitions: [
			{ path: DMMono_400Regular, weight: 400, style: "normal" },
			{ path: DMMono_500Medium, weight: 500, style: "normal" },
		],
	},
	{
		fontFamily: families.hand,
		fontDefinitions: [
			{ path: Caveat_500Medium, weight: 500, style: "normal" },
			{ path: Caveat_700Bold, weight: 700, style: "normal" },
		],
	},
];
