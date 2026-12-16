import { emptyRaw, type Raw } from "@/data/raw";

export async function readYear(year: number): Promise<Raw> {
	return emptyRaw(year);
}
