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

export type Face = keyof typeof family;

export function useStoryFonts() {
	return useFonts({
		[family.display]: [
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
		[family.text]: [
			Newsreader_400Regular,
			Newsreader_400Regular_Italic,
			Newsreader_500Medium,
			Newsreader_500Medium_Italic,
		],
		[family.mono]: [DMMono_400Regular, DMMono_500Medium],
		[family.hand]: [Caveat_500Medium, Caveat_700Bold],
	});
}
