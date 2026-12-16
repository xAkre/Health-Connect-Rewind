import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { ink } from "@/theme/ink";
import { type } from "@/theme/type";

type Props = {
	year?: number;
	color?: string;
};

export function Glyph({ size = 20, color = ink.black }) {
	return (
		<Svg width={size} height={size} viewBox="0 0 100 100">
			<Path
				d="M50 30 L22 50 L50 70Z M78 30 L50 50 L78 70Z"
				fill={color}
				stroke={color}
				strokeWidth={8}
				strokeLinejoin="round"
			/>
		</Svg>
	);
}

export function Brand({ year, color = ink.black }: Props) {
	return (
		<View style={styles.row}>
			<View style={styles.mark}>
				<Glyph color={color} />
			</View>
			<Text style={[type.brand, { color }]}>rewind</Text>
			{year ? (
				<Text style={[type.kicker, styles.year]}>{year}</Text>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	row: {
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		height: 44,
	},
	mark: {
		transform: [{ translateY: 3 }],
	},
	year: {
		marginLeft: "auto",
	},
});
