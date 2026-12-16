import {
	Canvas,
	ClipOp,
	createPicture,
	FilterMode,
	MipmapMode,
	Picture,
	Skia,
	TileMode,
	useImage,
} from "@shopify/react-native-skia";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import {
	Easing,
	useDerivedValue,
	useFrameCallback,
	useSharedValue,
	withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { buildChrome, drawChrome } from "@/story/chrome";
import { useStoryFonts } from "@/story/fonts";
import { clamp } from "@/story/motion";
import { fill } from "@/story/paint";
import { durationOf, page } from "@/story/slide";
import { slides } from "@/story/slides";
import { themeFor } from "@/story/theme";
import type { Year } from "@/story/year";
import { paper } from "@/theme/ink";

const grainSource = require("../../assets/grain.png");

type Props = {
	data: Year;
	start?: string;
	at?: number;
	hold?: boolean;
};

export function StoryPlayer({ data, start, at, hold = false }: Props) {
	const fonts = useStoryFonts();
	const grainImage = useImage(grainSource);
	const { width, height } = useWindowDimensions();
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

	const built = useMemo(() => {
		if (!fonts) {
			return null;
		}

		return list.map((slide) => {
			const theme = themeFor(slide.ink, slide.theme);

			return {
				scene: slide.build({ data, fonts, theme }),
				chrome: buildChrome(fonts, theme, data.year),
				bg: fill(theme.bg),
				ink: fill(slide.ink),
			};
		});
	}, [fonts, list, data]);

	const grain = useMemo(() => {
		if (!grainImage) {
			return null;
		}

		const paint = Skia.Paint();

		paint.setShader(
			grainImage.makeShaderOptions(
				TileMode.Repeat,
				TileMode.Repeat,
				FilterMode.Linear,
				MipmapMode.None,
				Skia.Matrix().scale(0.5, 0.5),
			),
		);

		return paint;
	}, [grainImage]);

	const scale = Math.min(width / page.w, height / page.h);
	const ox = (width - page.w * scale) / 2;
	const oy = (height - page.h * scale) / 2;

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

	useFrameCallback((info) => {
		"worklet";

		if (frozen || paused.value) {
			return;
		}

		const dt = Math.min(0.1, (info.timeSincePreviousFrame ?? 16) / 1000);

		time.value += dt;

		if (!hold && !advancing.value && time.value >= duration.value) {
			advancing.value = true;
			scheduleOnRN(next);
		}
	});

	const slide = list[index];
	const draw = slide?.draw;
	const count = list.length;

	const picture = useDerivedValue(() => {
		return createPicture((canvas) => {
			if (!built || !draw) {
				return;
			}

			const now = built[index];
			const full = { x: 0, y: 0, width, height };

			canvas.drawRect(full, now.bg);

			if (grain) {
				canvas.drawRect(full, grain);
			}

			canvas.save();
			canvas.translate(ox, oy);
			canvas.scale(scale, scale);
			draw(canvas, time.value, now.scene);
			drawChrome(
				canvas,
				now.chrome,
				count,
				index,
				clamp(time.value / duration.value),
			);
			canvas.restore();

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
			canvas.drawRect(full, built[target.value].ink);

			if (grain) {
				canvas.drawRect(full, grain);
			}

			canvas.restore();
		});
	}, [built, draw, index, width, height, ox, oy, scale, grain, count]);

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
		</View>
	);
}

const styles = StyleSheet.create({
	fill: {
		flex: 1,
	},
});
