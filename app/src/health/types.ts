import type { RecordType } from "react-native-health-connect";
import type { Raw, Report } from "@/data/raw";
import type { ChapterId } from "./chapters";

export type Availability = "available" | "update" | "unavailable";

export type Access = {
	granted: RecordType[];
	history: boolean;
};

export type Presence = "found" | "empty" | "blocked";

export type Scan = Record<ChapterId, Presence>;

export type HealthClient = {
	availability: () => Promise<Availability>;
	currentAccess: () => Promise<Access>;
	requestAccess: () => Promise<Access>;
	scan: (year: number) => Promise<Scan>;
	read: (year: number, report: Report) => Promise<Raw>;
	openSettings: () => void;
	openUpdate: () => void;
};
