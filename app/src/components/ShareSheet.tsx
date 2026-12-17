import {
	Canvas,
	Image,
	type SkImage,
	type SkPaint,
	type SkTypefaceFontProvider,
} from "@shopify/react-native-skia";
import { requireOptionalNativeModule } from "expo";
import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import {
	Modal,
	type NativeScrollEvent,
	type NativeSyntheticEvent,
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import Animated, { FadeIn, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InkButton } from "@/components/InkButton";
import { pageName } from "@/story/cards";
import { STORY, shareImage } from "@/story/share";
import type { Slide } from "@/story/slide";
import type { Year } from "@/story/year";
import { families } from "@/theme/fonts";
import { ink, line, muted, paper } from "@/theme/ink";

type Props = {
	pages: Slide[];
	start: number;
	data: Year;
	fonts: SkTypefaceFontProvider;
	grain: SkPaint | null;
	onClose: () => void;
};

const PREVIEW = { width: 195, height: 422 };

const canSave = requireOptionalNativeModule("ExpoMediaLibraryNext") !== null;

export function ShareSheet({
	pages,
	start,
	data,
	fonts,
	grain,
	onClose,
}: Props) {
	const { width } = useWindowDimensions();
	const insets = useSafeAreaInsets();
	const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
	const [at, setAt] = useState(start);
	const [images, setImages] = useState<(SkImage | null | undefined)[]>(() =>
		pages.map(() => undefined),
	);
	const [busy, setBusy] = useState<"share" | "save" | null>(null);
	const [saved, setSaved] = useState<Record<string, "saved" | "failed">>({});

	useEffect(() => {
		const wanted = [at, at + 1, at - 1].find(
			(i) => i >= 0 && i < pages.length && images[i] === undefined,
		);

		if (wanted === undefined) {
			return;
		}

		const timer = setTimeout(() => {
			const image = shareImage(pages[wanted], data, fonts, grain, {
				width: PREVIEW.width * 2,
				height: PREVIEW.height * 2,
			});

			setImages((known) =>
				known.map((old, i) => (i === wanted ? image : old)),
			);
		}, 30);

		return () => clearTimeout(timer);
	}, [at, images, pages, data, fonts, grain]);

	function settle(event: NativeSyntheticEvent<NativeScrollEvent>) {
		setAt(Math.round(event.nativeEvent.contentOffset.x / width));
	}

	async function written(slide: Slide) {
		const bytes = shareImage(
			slide,
			data,
			fonts,
			grain,
			STORY,
		)?.encodeToBytes();

		if (!bytes) {
			return null;
		}

		const file = new File(
			Paths.cache,
			`rewind-${data.year}-${slide.id}.png`,
		);

		if (file.exists) {
			file.delete();
		}

		await file.write(bytes);

		return file;
	}

	async function share() {
		setBusy("share");

		try {
			const file = await written(pages[at]);

			if (!file) {
				return;
			}

			await shareAsync(file.uri, {
				mimeType: "image/png",
				dialogTitle: "Share your Rewind",
			});
		} finally {
			setBusy(null);
		}
	}

	async function save() {
		const slide = pages[at];

		setBusy("save");

		try {
			const { Asset, requestPermissionsAsync } = await import(
				"expo-media-library"
			);

			if (Platform.OS === "android" && Number(Platform.Version) < 30) {
				const { granted } = await requestPermissionsAsync(true, []);

				if (!granted) {
					throw new Error("no access");
				}
			}

			const file = await written(slide);

			if (!file) {
				throw new Error("no image");
			}

			await Asset.create(file.uri);
			setSaved((known) => ({ ...known, [slide.id]: "saved" }));
		} catch {
			setSaved((known) => ({ ...known, [slide.id]: "failed" }));
		} finally {
			setBusy(null);
		}
	}

	const state = saved[pages[at].id];

	return (
		<Modal transparent statusBarTranslucent onRequestClose={onClose}>
			<Animated.View
				entering={FadeIn.duration(300)}
				style={styles.backdrop}
			>
				<Pressable style={styles.fill} onPress={onClose} />
			</Animated.View>
			<Animated.View
				entering={SlideInDown.duration(450)}
				style={[styles.panel, { paddingBottom: 26 + insets.bottom }]}
			>
				<View style={styles.grab} />
				<Text style={styles.title}>
					{pages.length > 1 ? "share a page" : "share this page"}
				</Text>
				<ScrollView
					ref={scroll}
					horizontal
					pagingEnabled
					showsHorizontalScrollIndicator={false}
					onLayout={() =>
						scroll.current?.scrollTo({
							x: start * width,
							animated: false,
						})
					}
					onMomentumScrollEnd={settle}
				>
					{pages.map((slide, i) => {
						const image = images[i];

						return (
							<View
								key={slide.id}
								style={[styles.page, { width }]}
							>
								<View style={styles.preview}>
									{image ? (
										<Canvas style={styles.fill}>
											<Image
												image={image}
												x={0}
												y={0}
												width={PREVIEW.width}
												height={PREVIEW.height}
												fit="cover"
											/>
										</Canvas>
									) : null}
								</View>
							</View>
						);
					})}
				</ScrollView>
				{pages.length > 1 ? (
					<>
						<Text style={styles.name}>{pageName(pages[at])}</Text>
						<View style={styles.dots}>
							{pages.map((slide, i) => (
								<View
									key={slide.id}
									style={[styles.dot, i === at && styles.on]}
								/>
							))}
						</View>
					</>
				) : null}
				<View style={styles.actions}>
					<View style={styles.pair}>
						{canSave ? (
							<View style={styles.half}>
								<InkButton
									label={
										state === "saved"
											? "saved"
											: state === "failed"
												? "try again"
												: "save"
									}
									variant="line"
									busy={busy === "save"}
									disabled={
										busy === "share" || state === "saved"
									}
									onPress={save}
								/>
							</View>
						) : null}
						<View style={styles.half}>
							<InkButton
								label="share"
								busy={busy === "share"}
								disabled={busy === "save"}
								onPress={share}
							/>
						</View>
					</View>
					<InkButton
						label="cancel"
						variant="line"
						onPress={onClose}
					/>
				</View>
			</Animated.View>
		</Modal>
	);
}

const styles = StyleSheet.create({
	fill: {
		flex: 1,
	},
	backdrop: {
		...StyleSheet.absoluteFill,
		backgroundColor: "rgba(30, 27, 24, 0.35)",
	},
	panel: {
		position: "absolute",
		left: 0,
		right: 0,
		bottom: 0,
		paddingTop: 10,
		borderTopLeftRadius: 28,
		borderTopRightRadius: 28,
		backgroundColor: paper.base,
	},
	grab: {
		alignSelf: "center",
		width: 40,
		height: 4,
		borderRadius: 2,
		marginBottom: 12,
		backgroundColor: line,
	},
	title: {
		marginBottom: 14,
		textAlign: "center",
		fontFamily: families.display,
		fontStyle: "italic",
		fontWeight: "600",
		fontSize: 20,
		color: ink.black,
	},
	page: {
		alignItems: "center",
	},
	preview: {
		width: PREVIEW.width,
		height: PREVIEW.height,
		borderRadius: 22,
		borderWidth: 1,
		borderColor: line,
		overflow: "hidden",
		backgroundColor: paper.base,
	},
	name: {
		marginTop: 14,
		textAlign: "center",
		fontFamily: families.mono,
		fontSize: 11,
		letterSpacing: 1.54,
		textTransform: "uppercase",
		color: muted,
	},
	dots: {
		flexDirection: "row",
		justifyContent: "center",
		gap: 6,
		marginTop: 10,
	},
	dot: {
		width: 6,
		height: 6,
		borderRadius: 3,
		backgroundColor: line,
	},
	on: {
		backgroundColor: ink.black,
	},
	actions: {
		gap: 10,
		marginTop: 18,
		paddingHorizontal: 20,
	},
	pair: {
		flexDirection: "row",
		gap: 10,
	},
	half: {
		flex: 1,
	},
});
