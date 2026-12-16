import { chapters, recordTypes } from "./chapters";
import type {
	Access,
	Availability,
	HealthClient,
	Presence,
	Scan,
} from "./types";

const mode = new URLSearchParams(globalThis.location?.search ?? "").get("hc");

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let access: Access = { granted: [], history: false };

const empty = new Set(["water"]);

function granted(): Access {
	if (mode === "denied") {
		return { granted: [], history: false };
	}

	if (mode === "partial") {
		return { granted: ["Steps", "SleepSession"], history: true };
	}

	return { granted: recordTypes, history: mode !== "nohistory" };
}

export const health: HealthClient = {
	async availability() {
		await wait(300);

		if (mode === "update" || mode === "unavailable") {
			return mode as Availability;
		}

		return "available";
	},

	async currentAccess() {
		return access;
	},

	async requestAccess() {
		await wait(900);
		access = granted();

		return access;
	},

	async scan() {
		const entries = chapters.map((chapter) => {
			const allowed = chapter.records.some((type) =>
				access.granted.includes(type),
			);
			const presence: Presence = !allowed
				? "blocked"
				: empty.has(chapter.id) || mode === "nothing"
					? "empty"
					: "found";

			return [chapter.id, presence];
		});

		await wait(1400);

		return Object.fromEntries(entries) as Scan;
	},

	openSettings() {},

	openUpdate() {},
};
