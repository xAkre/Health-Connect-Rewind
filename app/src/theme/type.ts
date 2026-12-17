import { StyleSheet } from "react-native";
import { families } from "./fonts";
import { ink, muted } from "./ink";

export const type = StyleSheet.create({
	brand: {
		fontFamily: families.display,
		fontWeight: "700",
		fontStyle: "italic",
		fontSize: 18,
		letterSpacing: -0.36,
		color: ink.black,
	},
	kicker: {
		fontFamily: families.mono,
		fontSize: 12,
		letterSpacing: 1.7,
		textTransform: "uppercase",
		color: muted,
	},
	headline: {
		fontFamily: families.display,
		fontWeight: "600",
		fontSize: 44,
		lineHeight: 48,
		letterSpacing: -0.9,
		paddingBottom: 12,
		marginBottom: -12,
		color: ink.black,
	},
	headlineItalic: {
		fontWeight: "500",
		fontStyle: "italic",
	},
	body: {
		fontFamily: families.text,
		fontSize: 19,
		lineHeight: 27,
		color: ink.black,
	},
	note: {
		fontFamily: families.text,
		fontStyle: "italic",
		fontSize: 15,
		lineHeight: 21,
		color: muted,
	},
	button: {
		fontFamily: families.display,
		fontWeight: "500",
		fontStyle: "italic",
		fontSize: 17,
	},
	label: {
		fontFamily: families.mono,
		fontSize: 11,
		letterSpacing: 1.3,
		textTransform: "uppercase",
		color: muted,
	},
});
