import type { ReactNode } from "react";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { paper } from "@/theme/ink";

const grain = require("../../assets/grain.png");

const tile = 256;

type Props = {
	children: ReactNode;
	color?: string;
};

function Grain() {
	const { width, height } = useWindowDimensions();
	const columns = Math.ceil(width / tile);
	const rows = Math.ceil(height / tile);

	return (
		<View
			pointerEvents="none"
			style={[styles.grain, { width: columns * tile }]}
		>
			{Array.from({ length: columns * rows }, (_, index) => (
				<Image key={index} source={grain} style={styles.tile} />
			))}
		</View>
	);
}

export function Paper({ children, color = paper.base }: Props) {
	const insets = useSafeAreaInsets();

	return (
		<View style={[styles.page, { backgroundColor: color }]}>
			<Grain />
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
		overflow: "hidden",
	},
	grain: {
		position: "absolute",
		top: 0,
		left: 0,
		flexDirection: "row",
		flexWrap: "wrap",
	},
	tile: {
		width: tile,
		height: tile,
	},
	content: {
		flex: 1,
		paddingHorizontal: 24,
	},
});
