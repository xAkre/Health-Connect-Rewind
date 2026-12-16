import { router } from "expo-router";
import { Brand } from "@/components/Brand";
import { InkButton } from "@/components/InkButton";
import { Message } from "@/components/Message";
import { Paper } from "@/components/Paper";
import { YearBoard } from "@/components/YearBoard";
import { rewindYear } from "@/data/year";

export default function Story() {
	const year = rewindYear();

	return (
		<Paper>
			<Brand year={year} />
			<Message
				kicker="Coming next"
				title="The story"
				accent="starts here."
				body="The slides come next. This page stands in for them so the setup can be tested from start to finish."
				art={<YearBoard year={year} />}
			>
				<InkButton
					label="Back"
					variant="line"
					onPress={() => router.back()}
				/>
			</Message>
		</Paper>
	);
}
