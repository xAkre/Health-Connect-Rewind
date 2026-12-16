import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { families } from "@/theme/fonts";
import { ink, line } from "@/theme/ink";
import { rise } from "@/theme/motion";
import { type } from "@/theme/type";

type Props = {
	name: string;
	color: string;
	detail: string;
	detailColor?: string;
	delay?: number;
	dim?: boolean;
};

export function ChapterRow({
	name,
	color,
	detail,
	detailColor,
	delay = 0,
	dim = false,
}: Props) {
	return (
		<Animated.View entering={rise(delay)}>
			<View style={[styles.row, dim && styles.dim]}>
				<View style={[styles.dot, { backgroundColor: color }]} />
				<Text style={styles.name}>{name}</Text>
				<Text
					style={[
						type.label,
						styles.detail,
						detailColor && { color: detailColor },
					]}
				>
					{detail}
				</Text>
			</View>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	row: {
		flexDirection: "row",
		alignItems: "center",
		height: 52,
		borderBottomWidth: StyleSheet.hairlineWidth,
		borderBottomColor: line,
	},
	dim: {
		opacity: 0.55,
	},
	dot: {
		width: 10,
		height: 10,
		borderRadius: 5,
		marginRight: 14,
	},
	name: {
		fontFamily: families.display,
		fontWeight: "500",
		fontSize: 21,
		letterSpacing: -0.3,
		color: ink.black,
	},
	detail: {
		marginLeft: "auto",
	},
});
