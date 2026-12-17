import { useEffect, useState } from "react";

const DAY = 86_400_000;
const STEP = 80;
const SETTLE = 7000;

const months = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

function label(year: number, day: number) {
	const date = new Date(year, 0, 1 + day);

	return `${String(date.getDate()).padStart(2, "0")} ${months[date.getMonth()]}`;
}

export function useRewindDate(year: number, running: boolean) {
	const [day, setDay] = useState<number | null>(null);

	useEffect(() => {
		if (!running) {
			return;
		}

		const start = new Date(year, 0, 1).getTime();
		const days = Math.round(
			(new Date(year + 1, 0, 1).getTime() - start) / DAY,
		);
		const last = Math.max(
			0,
			Math.min(days - 1, Math.floor((Date.now() - start) / DAY)),
		);
		const began = Date.now();
		const timer = setInterval(() => {
			setDay(Math.round(last * Math.exp(-(Date.now() - began) / SETTLE)));
		}, STEP);

		setDay(last);

		return () => clearInterval(timer);
	}, [year, running]);

	return running && day !== null ? label(year, day) : "";
}
