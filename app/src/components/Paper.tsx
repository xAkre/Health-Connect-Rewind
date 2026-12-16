import type { ReactNode } from "react";
import { ImageBackground, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { paper } from "@/theme/ink";

const grain = require("../../assets/grain.png");

type Props = {
	children: ReactNode;
	color?: string;
};

export function Paper({ children, color = paper.base }: Props) {
	const insets = useSafeAreaInsets();

	return (
		<View style={[styles.page, { backgroundColor: color }]}>
			<ImageBackground
				source={grain}
				resizeMode="repeat"
				style={StyleSheet.absoluteFill}
			/>
			<View
				style={[
					styles.content,
					{ paddingTop: insets.top, paddingBottom: insets.bottom },
				]}
			>
				{children}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	page: {
		flex: 1,
	},
	content: {
		flex: 1,
		paddingHorizontal: 24,
	},
});
