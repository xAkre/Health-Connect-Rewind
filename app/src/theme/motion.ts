import { Easing, FadeInDown } from "react-native-reanimated";

export const easeOut = Easing.bezier(0.33, 1, 0.68, 1);

export const rise = (delay = 0) =>
	FadeInDown.duration(700).delay(delay).easing(easeOut);
