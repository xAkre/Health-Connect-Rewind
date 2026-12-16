import { chapters } from "./chapters";
import { readYear } from "./read";
import type { HealthClient, Scan } from "./types";

export const health: HealthClient = {
	async availability() {
		return "unavailable";
	},

	async currentAccess() {
		return { granted: [], history: false };
	},

	async requestAccess() {
		return { granted: [], history: false };
	},

	async scan() {
		return Object.fromEntries(
			chapters.map((chapter) => [chapter.id, "blocked"]),
		) as Scan;
	},

	read: readYear,

	openSettings() {},

	openUpdate() {},
};
