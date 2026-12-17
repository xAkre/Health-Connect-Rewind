import { useCallback, useEffect, useState } from "react";
import { loadYear, type Notes } from "@/data/load";
import type { Part } from "@/data/raw";
import type { Year } from "@/story/year";

type State = {
	data: Year | null;
	done: Part[];
	notes: Notes;
	error: string | null;
};

const empty: State = { data: null, done: [], notes: {}, error: null };

function message(error: unknown) {
	return error instanceof Error ? error.message : String(error);
}

export function useYearData(year: number, enabled: boolean, fresh = false) {
	const [state, setState] = useState<State>(empty);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		if (!enabled) {
			return;
		}

		let live = true;
		const load = loadYear(year, fresh || attempt > 0);
		const stop = load.listen(() => {
			if (live) {
				setState((s) => ({
					...s,
					done: load.done(),
					notes: load.notes(),
				}));
			}
		});

		setState({ ...empty, done: load.done(), notes: load.notes() });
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
	}, [year, enabled, fresh, attempt]);

	const retry = useCallback(() => setAttempt((n) => n + 1), []);

	return { ...state, retry };
}
