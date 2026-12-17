import { useEffect, useState } from "react";
import { type LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import Animated, {
	cancelAnimation,
	Easing,
	FadeIn,
	useAnimatedStyle,
	useSharedValue,
	withRepeat,
	withSequence,
	withSpring,
	withTiming,
} from "react-native-reanimated";
import { useRewindDate } from "@/hooks/useRewindDate";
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
	reading?: boolean;
	ready?: boolean;
	year?: number;
};

const SWEEP = 0.3;

export function ChapterRow({
	name,
	color,
	detail,
	detailColor,
	delay = 0,
	dim = false,
	reading = false,
	ready = false,
	year = 0,
}: Props) {
	const [width, setWidth] = useState(0);
	const rewound = useRewindDate(year, reading && year > 0);
	const dot = useSharedValue(1);
	const sweep = useSharedValue(0);
	const fill = useSharedValue(0);

	useEffect(() => {
		if (!reading) {
			return;
		}

		dot.value = withRepeat(
			withSequence(
				withTiming(1.5, { duration: 520 }),
				withTiming(1, { duration: 520 }),
			),
			-1,
		);
		sweep.value = 0;
		sweep.value = withRepeat(
			withTiming(1, {
				duration: 1300,
				easing: Easing.inOut(Easing.quad),
			}),
			-1,
		);

		return () => {
			cancelAnimation(dot);
			cancelAnimation(sweep);
		};
	}, [reading, dot, sweep]);

	useEffect(() => {
		if (!ready) {
			return;
		}

		dot.value = withSequence(
			withTiming(1.8, { duration: 160 }),
			withSpring(1, { damping: 9 }),
		);
		fill.value = 0;
		fill.value = withSequence(
			withTiming(1, { duration: 450, easing: Easing.out(Easing.cubic) }),
			withTiming(0, { duration: 700 }),
		);
	}, [ready, dot, fill]);

	const dotStyle = useAnimatedStyle(() => ({
		transform: [{ scale: dot.value }],
	}));

	const sweepStyle = useAnimatedStyle(() => ({
		opacity: reading ? 1 : 0,
		transform: [
			{
				translateX: -width * SWEEP + sweep.value * width * (1 + SWEEP),
			},
		],
	}));

	const fillStyle = useAnimatedStyle(() => ({
		opacity: fill.value > 0 ? 1 : 0,
		transform: [{ scaleX: fill.value }],
	}));

	return (
		<Animated.View entering={rise(delay)}>
			<View
				style={[styles.row, dim && styles.dim]}
				onLayout={(event: LayoutChangeEvent) =>
					setWidth(event.nativeEvent.layout.width)
				}
			>
				<View style={styles.slot}>
					<Animated.View
						style={[
							styles.dot,
							{ backgroundColor: color },
							dotStyle,
						]}
					/>
				</View>
				<Text style={styles.name}>{name}</Text>
				<Animated.Text
					key={rewound ? "rewinding" : detail}
					entering={FadeIn.duration(300)}
					style={[
						type.label,
						styles.detail,
						detailColor && { color: detailColor },
					]}
				>
					{rewound || detail}
				</Animated.Text>
				<View style={styles.track} pointerEvents="none">
					<Animated.View
						style={[
							styles.sweep,
							{ width: width * SWEEP, backgroundColor: color },
							sweepStyle,
						]}
					/>
					<Animated.View
						style={[
							styles.fill,
							{ backgroundColor: color },
							fillStyle,
						]}
					/>
				</View>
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
	slot: {
		width: 18,
		marginRight: 6,
		alignItems: "center",
	},
	dot: {
		width: 10,
		height: 10,
		borderRadius: 5,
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
	track: {
		position: "absolute",
		left: 0,
		right: 0,
		bottom: -1,
		height: 2,
		overflow: "hidden",
	},
	sweep: {
		position: "absolute",
		top: 0,
		bottom: 0,
		left: 0,
	},
	fill: {
		position: "absolute",
		top: 0,
		bottom: 0,
		left: 0,
		right: 0,
		transformOrigin: "left",
	},
});
