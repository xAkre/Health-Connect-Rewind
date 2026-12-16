import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { ink, line, paper } from "@/theme/ink";
import { type } from "@/theme/type";

type Props = {
	label: string;
	onPress: () => void;
	variant?: "solid" | "line";
	busy?: boolean;
	disabled?: boolean;
};

export function InkButton({
	label,
	onPress,
	variant = "solid",
	busy = false,
	disabled = false,
}: Props) {
	const solid = variant === "solid";
	const color = solid ? paper.base : ink.black;

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityState={{ busy, disabled }}
			disabled={disabled || busy}
			onPress={onPress}
			style={({ pressed }) => [
				styles.button,
				solid ? styles.solid : styles.line,
				pressed && styles.pressed,
				disabled && styles.disabled,
			]}
		>
			{busy ? (
				<ActivityIndicator color={color} />
			) : (
				<Text style={[type.button, { color }]}>{label}</Text>
			)}
		</Pressable>
	);
}

const styles = StyleSheet.create({
	button: {
		height: 52,
		borderRadius: 999,
		alignItems: "center",
		justifyContent: "center",
		paddingHorizontal: 28,
	},
	solid: {
		backgroundColor: ink.black,
	},
	line: {
		borderWidth: 1,
		borderColor: line,
	},
	pressed: {
		transform: [{ scale: 0.97 }],
		opacity: 0.9,
	},
	disabled: {
		opacity: 0.4,
	},
});
