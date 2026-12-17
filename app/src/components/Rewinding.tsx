import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { type } from "@/theme/type";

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

const STEP = 70;

function dayLabel(year: number, day: number) {
	const date = new Date(year, 0, 1 + day);

	return `${String(date.getDate()).padStart(2, "0")} ${months[date.getMonth()]}`;
}

type Props = {
	year: number;
	running: boolean;
	done: string;
};

export function Rewinding({ year, running, done }: Props) {
	const start = new Date(year, 0, 1).getTime();
	const days = Math.round(
		(new Date(year + 1, 0, 1).getTime() - start) / 86_400_000,
	);
	const last = Math.max(
		0,
		Math.min(days - 1, Math.floor((Date.now() - start) / 86_400_000)),
	);
	const [day, setDay] = useState(last);

	useEffect(() => {
		if (!running) {
			return;
		}

		const timer = setInterval(
			() => setDay((d) => (d <= 0 ? last : d - 1)),
			STEP,
		);

		return () => clearInterval(timer);
	}, [running, last]);

	return (
		<View style={styles.row}>
			<Text style={type.label}>{running ? "Rewinding" : done}</Text>
			{running ? (
				<Text style={[type.label, styles.date]}>
					{dayLabel(year, day)}
				</Text>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	row: {
		flexDirection: "row",
		gap: 10,
		marginTop: 18,
	},
	date: {
		fontVariant: ["tabular-nums"],
	},
});
