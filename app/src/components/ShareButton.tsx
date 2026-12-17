import { Pressable, StyleSheet, Text } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { Theme } from "@/story/theme";
import { families } from "@/theme/fonts";

type Props = {
	theme: Theme;
	scale: number;
	onPress: () => void;
};

export function ShareButton({ theme, scale, onPress }: Props) {
	const icon = 16 * scale;

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel="Share this page"
			onPress={onPress}
			hitSlop={8}
			style={({ pressed }) => [
				styles.pill,
				{
					height: 42 * scale,
					paddingHorizontal: 20 * scale,
					gap: 8 * scale,
					borderColor: theme.line,
					backgroundColor: `${theme.bg}CC`,
				},
				pressed && styles.pressed,
			]}
		>
			<Svg width={icon} height={icon} viewBox="0 0 24 24">
				<Path
					d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"
					fill="none"
					stroke={theme.fg}
					strokeWidth={2}
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			</Svg>
			<Text
				style={[
					styles.label,
					{ color: theme.fg, fontSize: 16 * scale },
				]}
			>
				share
			</Text>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	pill: {
		flexDirection: "row",
		alignItems: "center",
		borderWidth: 1,
		borderRadius: 999,
	},
	pressed: {
		transform: [{ scale: 1.04 }],
	},
	label: {
		fontFamily: families.display,
		fontStyle: "italic",
		fontWeight: "500",
	},
});
