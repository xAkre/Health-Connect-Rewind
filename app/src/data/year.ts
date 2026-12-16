export function rewindYear(now = new Date()) {
	const year = now.getFullYear();

	return now.getMonth() === 11 ? year : year - 1;
}
