import type { SkTypefaceFontProvider } from "@shopify/react-native-skia";
import { useEffect, useMemo } from "react";
import { type Built, buildSlide } from "@/story/frame";
import type { Slide } from "@/story/slide";
import type { Year } from "@/story/year";

const PREFETCH_DELAY = 900;

export function useScenes(
	list: Slide[],
	data: Year,
	fonts: SkTypefaceFontProvider | null,
	density: number,
	index: number,
) {
	const store = useMemo(() => {
		const scenes = new Map<number, Built>();

		return {
			get(n: number) {
				const slide = list[n];

				if (!fonts || !slide) {
					return null;
				}

				let built = scenes.get(n);

				if (!built) {
					built = buildSlide(slide, data, fonts, density);
					scenes.set(n, built);
				}

				return built;
			},
			keep(n: number) {
				for (const k of [...scenes.keys()]) {
					if (k < n - 1 || k > n + 1) {
						scenes.delete(k);
					}
				}
			},
		};
	}, [list, data, fonts, density]);

	const current = store.get(index);

	useEffect(() => {
		store.keep(index);

		const timer = setTimeout(() => store.get(index + 1), PREFETCH_DELAY);

		return () => clearTimeout(timer);
	}, [store, index]);

	return current;
}
