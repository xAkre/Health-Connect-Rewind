import type { SkTypefaceFontProvider } from "@shopify/react-native-skia";
import { useEffect, useMemo, useRef, useState } from "react";
import { type Built, buildSlide } from "@/story/frame";
import type { Slide } from "@/story/slide";
import type { Year } from "@/story/year";

const RELEASE_DELAY = 2000;

type Timer = ReturnType<typeof setTimeout>;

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
			drop() {
				const all = [...scenes.values()];

				scenes.clear();

				return all;
			},
			keep(n: number) {
				const dropped: Built[] = [];

				for (const [k, built] of [...scenes.entries()]) {
					if (k < n - 1 || k > n + 1) {
						scenes.delete(k);
						dropped.push(built);
					}
				}

				return dropped;
			},
		};
	}, [list, data, fonts, density]);

	const pending = useRef<{ store: object; timer: Timer } | null>(null);

	useEffect(() => {
		if (pending.current?.store === store) {
			clearTimeout(pending.current.timer);
			pending.current = null;
		}

		return () => {
			pending.current = {
				store,
				timer: setTimeout(() => {
					for (const built of store.drop()) {
						release(built.scene);
					}
				}, RELEASE_DELAY),
			};
		};
	}, [store]);

	const current = store.get(index);
	const next = store.peek(index + 1);

	useEffect(() => {
		const dropped = store.keep(index);

		if (dropped.length) {
			setTimeout(() => {
				for (const built of dropped) {
					release(built.scene);
				}
			}, RELEASE_DELAY);
		}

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

const heavy = new Set(["Image", "Picture"]);

function release(scene: unknown) {
	const seen = new Set<object>();
	const stack: unknown[] = [scene];

	while (stack.length) {
		const value = stack.pop();

		if (!value || typeof value !== "object" || seen.has(value)) {
			continue;
		}

		seen.add(value);

		const type = (value as { __typename__?: string }).__typename__;

		if (type) {
			if (heavy.has(type)) {
				(value as { dispose: () => void }).dispose();
			}

			continue;
		}

		if (ArrayBuffer.isView(value)) {
			continue;
		}

		for (const item of Object.values(value)) {
			stack.push(item);
		}
	}
}
