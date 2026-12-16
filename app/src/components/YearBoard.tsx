import { useEffect, useState } from "react";
import { type LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import Animated, {
	Easing,
	useAnimatedStyle,
	useSharedValue,
	withDelay,
	withTiming,
} from "react-native-reanimated";
import { families } from "@/theme/fonts";
import { ink, tint } from "@/theme/ink";

const months = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

const label = 34;
const soft = tint(ink.black, 0.2);
const strong = tint(ink.black, 0.42);

function daysIn(year: number, month: number) {
	return new Date(year, month + 1, 0).getDate();
}

function noise(seed: number) {
	const value = Math.sin(seed * 12.9898) * 43758.5453;

	return value - Math.floor(value);
}

type RowProps = {
	year: number;
	month: number;
	width: number;
	height: number;
	delay: number;
};

function Row({ year, month, width, height, delay }: RowProps) {
	const progress = useSharedValue(0);
	const pitch = width / 31;
	const days = daysIn(year, month);
	const tick = Math.max(2, Math.min(3, pitch * 0.32));

	useEffect(() => {
		progress.value = withDelay(
			delay,
			withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }),
		);
	}, [delay, progress]);

	const reveal = useAnimatedStyle(() => ({
		width: progress.value * width,
	}));

	return (
		<View style={[styles.row, { height }]}>
			<Text style={styles.month}>{months[month]}</Text>
			<Animated.View style={[styles.clip, reveal]}>
				<View style={[styles.ticks, { width }]}>
					{Array.from({ length: days }, (_, day) => {
						const seed = month * 31 + day + 1;
						const level = noise(seed);
						const big = level > 0.93;

						return (
							<View
								key={seed}
								style={[styles.day, { width: pitch, height }]}
							>
								<View
									style={{
										width: tick,
										height: height * (0.28 + level * 0.5),
										borderRadius: tick / 2,
										backgroundColor: big ? strong : soft,
									}}
								/>
							</View>
						);
					})}
				</View>
			</Animated.View>
		</View>
	);
}

export function YearBoard({ year }: { year: number }) {
	const [size, setSize] = useState({ width: 0, height: 0 });

	function measure(event: LayoutChangeEvent) {
		const { width, height } = event.nativeEvent.layout;

		setSize({ width, height });
	}

	const rowHeight = Math.max(12, Math.min(22, size.height / 12));
	const track = size.width - label;

	return (
		<View style={styles.board} onLayout={measure}>
			{size.width > 0
				? months.map((_, month) => (
						<Row
							key={months[month]}
							year={year}
							month={month}
							width={track}
							height={rowHeight}
							delay={150 + month * 70}
						/>
					))
				: null}
		</View>
	);
}

const styles = StyleSheet.create({
	board: {
		flex: 1,
		justifyContent: "center",
		overflow: "hidden",
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
	},
	month: {
		width: label,
		fontFamily: families.mono,
		fontSize: 10,
		letterSpacing: 1,
		textTransform: "uppercase",
		color: tint(ink.black, 0.45),
	},
	clip: {
		overflow: "hidden",
	},
	ticks: {
		flexDirection: "row",
	},
	day: {
		alignItems: "center",
		justifyContent: "center",
	},
});
