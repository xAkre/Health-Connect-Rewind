import { useCallback, useEffect, useState } from "react";
import { loadYear } from "@/data/load";
import type { Year } from "@/story/year";

type State = { data: Year | null; error: string | null };

export function useYearData(year: number, enabled: boolean) {
	const [state, setState] = useState<State>({ data: null, error: null });
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		if (!enabled) {
			return;
		}

		let live = true;

		setState({ data: null, error: null });
		loadYear(year, attempt > 0).then(
			(data) => {
				if (live) {
					setState({ data, error: null });
				}
			},
			(error: unknown) => {
				if (live) {
					setState({
						data: null,
						error:
							error instanceof Error
								? error.message
								: String(error),
					});
				}
			},
		);

		return () => {
			live = false;
		};
	}, [year, enabled, attempt]);

	const retry = useCallback(() => setAttempt((n) => n + 1), []);

	return { ...state, retry };
}
