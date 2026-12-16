import type { SkTypefaceFontProvider } from "@shopify/react-native-skia";
import { useEffect, useMemo, useState } from "react";
import { type Built, buildSlide } from "@/story/frame";
import type { Slide } from "@/story/slide";
import type { Year } from "@/story/year";

export function useScenes(
	list: Slide[],
	data: Year,
	fonts: SkTypefaceFontProvider | null,
	density: number,
	index: number,
	prefetchAfter: number,
) {
	const [, setReady] = useState(0);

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
			peek(n: number) {
				return scenes.get(n) ?? null;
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
	const next = store.peek(index + 1);

	useEffect(() => {
		store.keep(index);

		const timer = setTimeout(() => {
			if (store.peek(index + 1) || !store.get(index + 1)) {
				return;
			}

			setReady((n) => n + 1);
		}, prefetchAfter * 1000);

		return () => clearTimeout(timer);
	}, [store, index, prefetchAfter]);

	return { current, next };
}

