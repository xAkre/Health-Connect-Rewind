import {
	Canvas,
	ClipOp,
	createPicture,
	Picture,
	Skia,
	type SkSurface,
	useImage,
} from "@shopify/react-native-skia";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	PixelRatio,
	StyleSheet,
	useWindowDimensions,
	Vibration,
	View,
} from "react-native";
import {
	Easing,
	useDerivedValue,
	useFrameCallback,
	useSharedValue,
	withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { ShareButton } from "@/components/ShareButton";
import { ShareSheet } from "@/components/ShareSheet";
import { useScenes } from "@/hooks/useScenes";
import { cardsFor } from "@/story/cards";
import { useStoryFonts } from "@/story/fonts";
import { type Built, drawPage, fit, grainPaint } from "@/story/frame";
import { clamp } from "@/story/motion";
import { fill } from "@/story/paint";
import { durationOf, page, type Slide } from "@/story/slide";
import { slides } from "@/story/slides";
import { themeFor } from "@/story/theme";
import { WARM, warmAt, warmFrame, warmSurface } from "@/story/warm";
import type { Year } from "@/story/year";
import { paper } from "@/theme/ink";

const grainSource = require("../../assets/grain.png");

type Props = {
	data: Year;
	start?: string;
	at?: number;
	hold?: boolean;
};

function buzz(strong: boolean) {
	Vibration.vibrate(strong ? 26 : 12);
}

export function StoryPlayer({ data, start, at, hold = false }: Props) {
	const fonts = useStoryFonts();
	const grainImage = useImage(grainSource);
	const { width, height } = useWindowDimensions();
	const density =
		Math.min(width / page.w, height / page.h) * PixelRatio.get();
	const list = useMemo(() => slides.filter((s) => !s.skip?.(data)), [data]);
	const [index, setIndex] = useState(() =>
		Math.max(
			0,
			list.findIndex((s) => s.id === start),
		),
	);
	const current = useRef(index);
	const moving = useRef(false);
	const downAt = useRef(0);
	const frozen = at !== undefined;

	const time = useSharedValue(at ?? 0);
	const paused = useSharedValue(false);
	const advancing = useSharedValue(false);
	const duration = useSharedValue(durationOf(list[index], data));
	const cover = useSharedValue(0);
	const veil = useSharedValue(0);
	const target = useSharedValue(0);

	const { current: built, next: upcoming } = useScenes(
		list,
		data,
		fonts,
		density,
		index,
		Math.max(1, durationOf(list[index], data) - WARM.lead - 1.5),
	);
	const inks = useMemo(() => list.map((s) => fill(s.ink)), [list]);

	const grain = useMemo(
		() => (grainImage ? grainPaint(grainImage) : null),
		[grainImage],
	);

	const frame = useMemo(() => fit(width, height), [width, height]);

	const cut = useCallback((n: number) => {
		current.current = n;
		setIndex(n);
	}, []);

	const go = useCallback(
		(n: number) => {
			if (
				n < 0 ||
				n >= list.length ||
				n === current.current ||
				moving.current
			) {
				return;
			}

			if (n < current.current) {
				cut(n);

				return;
			}

			moving.current = true;
			target.value = n;
			cover.value = 0;
			veil.value = 1;
			cover.value = withTiming(
				1,
				{ duration: 500, easing: Easing.bezier(0.65, 0, 0.35, 1) },
				(done) => {
					if (done) {
						scheduleOnRN(cut, n);
					}
				},
			);
		},
		[list.length, cut, cover, veil, target],
	);

	useEffect(() => {
		time.value = at ?? 0;
		advancing.value = false;
		duration.value = durationOf(list[index], data);

		if (!moving.current) {
			return;
		}

		const frame = requestAnimationFrame(() => {
			moving.current = false;

			if (list[index]?.theme === "inverted") {
				veil.value = 0;
				cover.value = 0;

				return;
			}

			veil.value = withTiming(0, {
				duration: 350,
				easing: Easing.bezier(0.2, 0.8, 0.2, 1),
			});
		});

		return () => cancelAnimationFrame(frame);
	}, [index, list, data, at, time, advancing, duration, veil, cover]);

	const next = useCallback(() => go(current.current + 1), [go]);

	const slide = list[index];
	const draw = slide?.draw;
	const count = list.length;
	const [sharing, setSharing] = useState(false);
	const theme = useMemo(
		() => (slide ? themeFor(slide.ink, slide.theme) : null),
		[slide],
	);
	const pages = useMemo(() => {
		if (!slide) {
			return [];
		}

		const cards = cardsFor(slide, data);

		return index === list.length - 1
			? [...list, ...cards]
			: [slide, ...cards];
	}, [list, index, slide, data]);

	const openShare = useCallback(() => {
		paused.value = true;
		setSharing(true);
	}, [paused]);

	const closeShare = useCallback(() => {
		paused.value = false;
		setSharing(false);
	}, [paused]);
	const taps = useMemo(() => {
		if (!built || !slide?.taps) {
			return { at: [] as number[], strong: [] as boolean[] };
		}

		const list = slide.taps(built.scene, data);

		return {
			at: list.map((tap) => tap.at),
			strong: list.map((tap) => !!tap.strong),
		};
	}, [built, slide, data]);
	const following = list[index + 1];
	const followingDraw = following?.draw;
	const followingDur = following ? durationOf(following, data) : 0;
	const ratio = PixelRatio.get();
	const first = useRef(index).current;
	const warmed = useSharedValue(-1);
	const warmTarget = useSharedValue(-1);
	const warmStep = useSharedValue(0);
	const warmTo = useSharedValue<SkSurface | null>(null);

	useFrameCallback((info) => {
		"worklet";

		if (frozen || paused.value) {
			return;
		}

		const warm = (
			n: number,
			scene: Built,
			fn: Slide["draw"],
			dur: number,
		) => {
			if (warmed.value >= n) {
				return true;
			}

			if (warmTarget.value !== n) {
				warmTarget.value = n;
				warmStep.value = 0;
			}

			const t = warmAt(warmStep.value);

			if (t > dur) {
				warmed.value = n;
				warmTo.value = null;

				return true;
			}

			if (!warmTo.value) {
				warmTo.value = warmSurface(frame, ratio);
			}

			const surface = warmTo.value;

			if (surface) {
				const at = Math.min(t, dur);

				warmFrame(
					surface,
					ratio,
					scene,
					fn,
					at,
					frame,
					count,
					n,
					clamp(at / dur),
				);
			}

			warmStep.value += 1;

			return false;
		};

		if (!built || !draw) {
			return;
		}

		if (index === first && !warm(index, built, draw, duration.value)) {
			return;
		}

		const dt = Math.min(0.1, (info.timeSincePreviousFrame ?? 16) / 1000);
		const was = time.value;

		time.value += dt;

		for (let i = 0; i < taps.at.length; i++) {
			if (was < taps.at[i] && time.value >= taps.at[i]) {
				scheduleOnRN(buzz, taps.strong[i]);
			}
		}

		if (!hold && !advancing.value && time.value >= duration.value) {
			advancing.value = true;
			scheduleOnRN(next);
		}

		if (
			upcoming &&
			followingDraw &&
			time.value >= duration.value - WARM.lead
		) {
			warm(index + 1, upcoming, followingDraw, followingDur);
		}
	});

	const picture = useDerivedValue(() => {
		return createPicture((canvas) => {
			if (!built || !draw) {
				return;
			}

			const full = { x: 0, y: 0, width, height };

			drawPage(
				canvas,
				built,
				draw,
				time.value,
				frame,
				grain,
				count,
				index,
				clamp(time.value / duration.value),
			);

			if (veil.value <= 0) {
				return;
			}

			const p = cover.value;
			const rx = width * (0.9 + 0.7 * p);
			const ry = height * 1.4 * p;
			const dome = Skia.PathBuilder.Make()
				.addOval({
					x: width / 2 - rx,
					y: height - ry,
					width: 2 * rx,
					height: 2 * ry,
				})
				.detach();
			const layer = Skia.Paint();
			layer.setAlphaf(veil.value);
			canvas.saveLayer(layer);
			canvas.clipPath(dome, ClipOp.Intersect, true);
			canvas.drawRect(full, inks[target.value]);

			if (grain) {
				canvas.drawRect(full, grain);
			}

			canvas.restore();
		});
	});

	if (!built || !slide) {
		return <View style={[styles.fill, { backgroundColor: paper.base }]} />;
	}

	return (
		<View style={styles.fill}>
			<Canvas style={styles.fill}>
				<Picture picture={picture} />
			</Canvas>
			<View
				style={StyleSheet.absoluteFill}
				onStartShouldSetResponder={() => true}
				onResponderGrant={() => {
					downAt.current = Date.now();
					paused.value = true;
				}}
				onResponderRelease={(event) => {
					paused.value = false;

					if (Date.now() - downAt.current >= 250) {
						return;
					}

					const back = event.nativeEvent.locationX < width / 3;

					go(current.current + (back ? -1 : 1));
				}}
				onResponderTerminate={() => {
					paused.value = false;
				}}
			/>
			{theme && !frozen ? (
				<View
					pointerEvents="box-none"
					style={[
						styles.share,
						{ top: frame.y + SHARE_TOP * frame.scale },
					]}
				>
					<ShareButton
						theme={theme}
						scale={frame.scale}
						onPress={openShare}
					/>
				</View>
			) : null}
			{sharing && fonts ? (
				<ShareSheet
					pages={pages}
					start={pages.indexOf(slide)}
					data={data}
					fonts={fonts}
					grain={grain}
					onClose={closeShare}
				/>
			) : null}
		</View>
	);
}

const SHARE_TOP = page.h - 28 - 42;

const styles = StyleSheet.create({
	fill: {
		flex: 1,
	},
	share: {
		position: "absolute",
		left: 0,
		right: 0,
		alignItems: "center",
	},
});
