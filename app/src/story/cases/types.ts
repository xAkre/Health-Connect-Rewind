import type { Year } from "../year";

export type Case = {
	key: string;
	label: string;
	note: string;
	apply: (data: Year) => void;
};
