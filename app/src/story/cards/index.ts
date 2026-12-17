import type { Slide } from "../slide";
import type { Year } from "../year";
import { stats } from "./stats";

const offered: Record<string, { name: string; cards: Slide[] }> = {
	summary: { name: "The plate", cards: [stats] },
};

export const cards = Object.values(offered).flatMap((o) => o.cards);

export function cardsFor(slide: Slide, data: Year) {
	return (offered[slide.id]?.cards ?? []).filter(
		(card) => !card.skip?.(data),
	);
}

export function pageName(slide: Slide) {
	return offered[slide.id]?.name ?? slide.name;
}
