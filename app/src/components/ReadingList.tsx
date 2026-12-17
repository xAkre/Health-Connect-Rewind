import { StyleSheet, Text, View } from "react-native";
import type { Parts } from "@/data/load";
import type { Part } from "@/data/raw";
import { families } from "@/theme/fonts";
import { ink, line, muted } from "@/theme/ink";

const ROWS: [Part, string][] = [
	["steps", "Steps"],
	["distance", "Distance"],
	["sleep", "Sleep"],
	["workouts", "Workouts"],
	["water", "Water"],
	["resting", "Resting heart rate"],
	["heart", "Heart rate highs and lows"],
	["calories", "Calories"],
];

export function ReadingList({ parts }: { parts: Parts }) {
	return (
		<View style={styles.list}>
			{ROWS.map(([part, label]) => {
				const detail = parts[part];
				const done = detail !== undefined;

				return (
					<View key={part} style={styles.row}>
						<View style={[styles.mark, done && styles.marked]} />
						<Text style={[styles.label, !done && styles.waiting]}>
							{label}
						</Text>
						<Text style={[styles.detail, !done && styles.waiting]}>
							{done ? detail : "reading…"}
						</Text>
					</View>
				);
			})}
		</View>
	);
}

const styles = StyleSheet.create({
	list: {
		borderTopWidth: StyleSheet.hairlineWidth,
		borderColor: line,
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		height: 38,
		borderBottomWidth: StyleSheet.hairlineWidth,
		borderColor: line,
	},
	mark: {
		width: 8,
		height: 8,
		borderRadius: 4,
		borderWidth: 1,
		borderColor: muted,
	},
	marked: {
		borderColor: ink.black,
		backgroundColor: ink.black,
	},
	label: {
		flex: 1,
		fontFamily: families.text,
		fontSize: 17,
		color: ink.black,
	},
	detail: {
		fontFamily: families.mono,
		fontSize: 11,
		letterSpacing: 1.4,
		textTransform: "uppercase",
		color: ink.black,
	},
	waiting: {
		color: muted,
	},
});
