import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo } from "react";
import { InkButton } from "@/components/InkButton";
import { Message } from "@/components/Message";
import { Paper } from "@/components/Paper";
import { ReadingList } from "@/components/ReadingList";
import { StoryPlayer } from "@/components/StoryPlayer";
import { rewindYear } from "@/data/year";
import { useYearData } from "@/hooks/useYearData";
import { applyCase } from "@/story/cases";
import { sampleYear } from "@/story/sample";

type Params = {
	slide?: string;
	case?: string;
	sample?: string;
	at?: string;
	hold?: string;
};

export default function Story() {
	const params = useLocalSearchParams<Params>();
	const sample = params.case !== undefined || params.sample !== undefined;
	const year = rewindYear();
	const real = useYearData(year, !sample);
	const data = useMemo(
		() => (sample ? applyCase(sampleYear(), params.case) : real.data),
		[sample, params.case, real.data],
	);
	const at = params.at === undefined ? undefined : Number(params.at);

	if (real.error && !sample) {
		return (
			<Paper>
				<Message
					kicker="Health Connect"
					title="Couldn’t read"
					accent="your year."
					body={real.error}
				>
					<InkButton label="Try again" onPress={real.retry} />
					<InkButton
						label="Back"
						variant="line"
						onPress={() => router.back()}
					/>
				</Message>
			</Paper>
		);
	}

	if (!data) {
		return (
			<Paper>
				<Message
					kicker={`Your ${year}`}
					title="Reading"
					accent="your year."
					body={
						Object.keys(real.parts).length >= 6
							? "Heart rate and calories take Health Connect the longest, up to a minute."
							: "Gathering a year of readings from Health Connect."
					}
				>
					<ReadingList parts={real.parts} />
				</Message>
			</Paper>
		);
	}

	return (
		<>
			<StatusBar hidden />
			<StoryPlayer
				key={`${params.slide}-${params.case}-${params.at}`}
				data={data}
				start={params.slide}
				at={at}
				hold={params.hold !== undefined}
			/>
		</>
	);
}
