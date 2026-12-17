import { Linking } from "react-native";
import {
	FeatureStatus,
	getFeatureStatus,
	getGrantedPermissions,
	getSdkStatus,
	HealthConnectFeature,
	initialize,
	openHealthConnectSettings,
	readRecords,
	requestPermission,
	SdkAvailabilityStatus,
} from "react-native-health-connect";
import { chapters, recordTypes } from "./chapters";
import { readYear } from "./read";
import type { Access, HealthClient, Presence, Scan } from "./types";

const playStore =
	"market://details?id=com.google.android.apps.healthdata&url=healthconnect%3A%2F%2Fonboarding";

let ready: Promise<boolean> | null = null;

function connect() {
	ready ??= initialize();

	return ready;
}

function toAccess(
	permissions: { accessType: string; recordType: string }[],
): Access {
	const read = permissions
		.filter((permission) => permission.accessType === "read")
		.map((permission) => permission.recordType);

	return {
		granted: recordTypes.filter((type) => read.includes(type)),
		history: read.includes("ReadHealthDataHistory"),
	};
}

async function historySupported() {
	const status = await getFeatureStatus(
		HealthConnectFeature.READ_HEALTH_DATA_HISTORY,
	);

	return status === FeatureStatus.AVAILABLE;
}

const DAY = 86_400_000;

async function anyRecords(
	records: Access["granted"],
	start: number,
	end: number,
) {
	const timeRangeFilter = {
		operator: "between" as const,
		startTime: new Date(start).toISOString(),
		endTime: new Date(end).toISOString(),
	};

	for (const recordType of records) {
		const result = await readRecords(recordType, {
			timeRangeFilter,
			pageSize: 1,
		});

		if (result.records.length > 0) {
			return true;
		}
	}

	return false;
}

function hasRecords(year: number, records: Access["granted"]) {
	return anyRecords(
		records,
		new Date(year, 0, 1).getTime(),
		new Date(year + 1, 0, 1).getTime(),
	);
}

async function withPast(access: Access): Promise<Access> {
	if (access.history || !access.granted.length) {
		return access;
	}

	const end = Date.now() - 31 * DAY;
	const past = await anyRecords(access.granted, end - 365 * DAY, end).catch(
		() => false,
	);

	return { ...access, history: past };
}

export const health: HealthClient = {
	async availability() {
		const status = await getSdkStatus();

		if (status === SdkAvailabilityStatus.SDK_AVAILABLE) {
			return "available";
		}

		if (
			status ===
			SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED
		) {
			return "update";
		}

		return "unavailable";
	},

	async currentAccess() {
		await connect();

		return withPast(toAccess(await getGrantedPermissions()));
	},

	async requestAccess() {
		await connect();
		const history = await historySupported();
		const permissions = recordTypes.map((recordType) => ({
			accessType: "read" as const,
			recordType,
		}));

		const result = await requestPermission(
			history
				? [
						...permissions,
						{
							accessType: "read" as const,
							recordType: "ReadHealthDataHistory" as const,
						},
					]
				: permissions,
		);

		return withPast(toAccess(result));
	},

	async scan(year) {
		await connect();
		const access = toAccess(await getGrantedPermissions());
		const entries = await Promise.all(
			chapters.map(async (chapter) => {
				const granted = chapter.records.filter((type) =>
					access.granted.includes(type),
				);

				if (granted.length === 0) {
					return [chapter.id, "blocked"] as const;
				}

				const found = await hasRecords(year, granted).catch(
					() => false,
				);
				const presence: Presence = found ? "found" : "empty";

				return [chapter.id, presence] as const;
			}),
		);

		return Object.fromEntries(entries) as Scan;
	},

	read(year, report) {
		return connect().then(() => readYear(year, report));
	},

	openSettings() {
		openHealthConnectSettings();
	},

	openUpdate() {
		Linking.openURL(playStore);
	},
};
