import { Easing, FadeInDown } from "react-native-reanimated";

export const rise = (delay = 0) =>
	FadeInDown.duration(700).delay(delay).easing(Easing.out(Easing.cubic));
