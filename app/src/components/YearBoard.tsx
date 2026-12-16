import { useEffect, useState } from "react";
import { type LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import Animated, {
	useAnimatedStyle,
	useSharedValue,
	withDelay,
	withTiming,
} from "react-native-reanimated";
import { chapters } from "@/health/chapters";
import { families } from "@/theme/fonts";
import { ink, tint } from "@/theme/ink";
import { easeOut } from "@/theme/motion";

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
const faint = tint(ink.black, 0.13);
const accents = chapters.map((chapter) => chapter.ink);

function daysIn(year: number, month: number) {
	return new Date(year, month + 1, 0).getDate();
}

function noise(seed: number) {
	const value = Math.sin(seed * 12.9898) * 43758.5453;

	return value - Math.floor(value);
}

function tickColor(seed: number, level: number, empty: boolean) {
	if (empty) {
		return faint;
	}

	if (level > 0.94) {
		return accents[Math.floor(noise(seed * 7) * accents.length)];
	}

	return soft;
}

type RowProps = {
	year: number;
	month: number;
	width: number;
	height: number;
	delay: number;
	empty: boolean;
};

function Row({ year, month, width, height, delay, empty }: RowProps) {
	const progress = useSharedValue(0);
	const pitch = width / 31;
	const span = daysIn(year, month) * pitch;
	const tick = Math.max(2, Math.min(3, pitch * 0.32));

	useEffect(() => {
		progress.value = withDelay(
			delay,
			withTiming(1, { duration: 800, easing: easeOut }),
		);
	}, [delay, progress]);

	const reveal = useAnimatedStyle(() => ({
		width: progress.value * span,
	}));

	return (
		<View style={[styles.row, { height }]}>
			<Text style={[styles.month, empty && styles.muted]}>
				{months[month]}
			</Text>
			<View style={[styles.track, { width: span, height }]}>
				<Animated.View style={[styles.clip, reveal]}>
					<View style={[styles.ticks, { width: span }]}>
						{Array.from(
							{ length: daysIn(year, month) },
							(_, day) => {
								const seed = month * 31 + day + 1;
								const level = noise(seed);

								return (
									<View
										key={seed}
										style={[styles.day, { width: pitch }]}
									>
										<View
											style={{
												width: tick,
												height: empty
													? tick
													: height *
														(0.28 + level * 0.5),
												borderRadius: tick / 2,
												backgroundColor: tickColor(
													seed,
													level,
													empty,
												),
											}}
										/>
									</View>
								);
							},
						)}
					</View>
				</Animated.View>
			</View>
		</View>
	);
}

type Props = {
	year: number;
	empty?: boolean;
};

export function YearBoard({ year, empty = false }: Props) {
	const [size, setSize] = useState({ width: 0, height: 0 });

	function measure(event: LayoutChangeEvent) {
		const { width, height } = event.nativeEvent.layout;

		setSize({ width, height });
	}

	const rowHeight = Math.max(12, Math.min(22, size.height / 12));

	return (
		<View style={styles.board} onLayout={measure}>
			{size.width > 0
				? months.map((name, month) => (
						<Row
							key={name}
							year={year}
							month={month}
							width={size.width - label}
							height={rowHeight}
							delay={150 + (11 - month) * 80}
							empty={empty}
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
	muted: {
		color: tint(ink.black, 0.3),
	},
	track: {
		flexDirection: "row",
		justifyContent: "flex-end",
	},
	clip: {
		overflow: "hidden",
	},
	ticks: {
		position: "absolute",
		top: 0,
		right: 0,
		bottom: 0,
		flexDirection: "row",
	},
	day: {
		alignItems: "center",
		justifyContent: "center",
	},
});
