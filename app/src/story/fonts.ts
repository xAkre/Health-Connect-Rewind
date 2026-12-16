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
import { useFonts } from "@shopify/react-native-skia";

export const family = {
	display: "Fraunces",
	text: "Newsreader",
	mono: "DM Mono",
	hand: "Caveat",
};

export const fixed = {
	display: "Fraunces Static",
	text: "Newsreader Static",
};

export const axes = {
	display: { min: 9, max: 144 },
	text: { min: 6, max: 72 },
};

export type Face = keyof typeof family;

export function useStoryFonts() {
	return useFonts({
		[family.display]: [
			require("../../assets/fonts/Fraunces.ttf"),
			require("../../assets/fonts/Fraunces-Italic.ttf"),
		],
		[family.text]: [
			require("../../assets/fonts/Newsreader.ttf"),
			require("../../assets/fonts/Newsreader-Italic.ttf"),
		],
		[fixed.display]: [
			Fraunces_300Light,
			Fraunces_400Regular,
			Fraunces_400Regular_Italic,
			Fraunces_500Medium,
			Fraunces_500Medium_Italic,
			Fraunces_600SemiBold,
			Fraunces_600SemiBold_Italic,
			Fraunces_700Bold,
			Fraunces_700Bold_Italic,
		],
		[fixed.text]: [
			Newsreader_400Regular,
			Newsreader_400Regular_Italic,
			Newsreader_500Medium,
			Newsreader_500Medium_Italic,
		],
		[family.mono]: [DMMono_400Regular, DMMono_500Medium],
		[family.hand]: [Caveat_500Medium, Caveat_700Bold],
	});
}
