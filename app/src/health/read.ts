import { emptyRaw, type Raw, type Report } from "@/data/raw";

export async function readYear(year: number, _report: Report): Promise<Raw> {
	return emptyRaw(year);
}
