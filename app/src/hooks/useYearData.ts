import { useCallback, useEffect, useState } from "react";
import { loadYear, type Parts } from "@/data/load";
import type { Year } from "@/story/year";

type State = {
	data: Year | null;
	parts: Parts;
	error: string | null;
};

const empty: State = { data: null, parts: {}, error: null };

function message(error: unknown) {
	return error instanceof Error ? error.message : String(error);
}

export function useYearData(year: number, enabled: boolean) {
	const [state, setState] = useState<State>(empty);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		if (!enabled) {
			return;
		}

		let live = true;
		const load = loadYear(year, attempt > 0);
		const stop = load.listen(() => {
			if (live) {
				setState((s) => ({ ...s, parts: load.parts() }));
			}
		});

		setState({ ...empty, parts: load.parts() });
		load.full.then(
			(data) => {
				if (live) {
					setState((s) => ({ ...s, data }));
				}
			},
			(error: unknown) => {
				if (live) {
					setState({ ...empty, error: message(error) });
				}
			},
		);

		return () => {
			live = false;
			stop();
		};
	}, [year, enabled, attempt]);

	const retry = useCallback(() => setAttempt((n) => n + 1), []);

	return { ...state, retry };
}
