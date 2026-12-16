import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { rise } from "@/theme/motion";
import { type } from "@/theme/type";

type Props = {
	kicker: string;
	title: string;
	accent: string;
	body: string;
	children?: ReactNode;
};

export function Message({ kicker, title, accent, body, children }: Props) {
	return (
		<View style={styles.page}>
			<View style={styles.copy}>
				<Animated.Text entering={rise(100)} style={type.kicker}>
					{kicker}
				</Animated.Text>
				<Animated.Text
					entering={rise(220)}
					style={[type.headline, styles.headline]}
				>
					{title}
					{"\n"}
					<Text style={type.headlineItalic}>{accent}</Text>
				</Animated.Text>
				<Animated.Text
					entering={rise(380)}
					style={[type.body, styles.body]}
				>
					{body}
				</Animated.Text>
			</View>
			<Animated.View entering={rise(560)} style={styles.actions}>
				{children}
			</Animated.View>
		</View>
	);
}

const styles = StyleSheet.create({
	page: {
		flex: 1,
	},
	copy: {
		flex: 1,
		justifyContent: "flex-end",
		paddingBottom: 48,
	},
	headline: {
		marginTop: 14,
	},
	body: {
		marginTop: 18,
		maxWidth: 340,
	},
	actions: {
		gap: 12,
		paddingBottom: 28,
	},
});
