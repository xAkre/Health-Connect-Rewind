import { useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo } from "react";
import { StoryPlayer } from "@/components/StoryPlayer";
import { applyCase } from "@/story/cases";
import { sampleYear } from "@/story/sample";

type Params = {
	slide?: string;
	case?: string;
	at?: string;
	hold?: string;
};

export default function Story() {
	const params = useLocalSearchParams<Params>();
	const data = useMemo(
		() => applyCase(sampleYear(), params.case),
		[params.case],
	);
	const at = params.at === undefined ? undefined : Number(params.at);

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
