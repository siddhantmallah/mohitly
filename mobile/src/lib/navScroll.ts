import { Easing, makeMutable, useAnimatedScrollHandler, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useStore } from './store';

/** 0 = tab bar open, 1 = tucked into the small pill. Shared by every tab screen and the bar. */
export const navCollapse = makeMutable(0);
const target = makeMutable(0);

const ease = { duration: 280, easing: Easing.out(Easing.cubic) };

export function setNavOpen(open: boolean) {
  'worklet';
  const t = open ? 0 : 1;
  if (target.get() !== t) {
    target.set(t);
    navCollapse.set(withTiming(t, ease));
  }
}

/** Scroll handler for a tab screen: tucks the bar away while scrolling down, brings it back on the
 *  way up or near the top. Also mirrors the offset into `y` when a screen needs it for its own effects. */
export function useNavScroll(y?: SharedValue<number>) {
  const pinned = useStore().state.navPinned;
  const last = useSharedValue(0);
  return useAnimatedScrollHandler((e) => {
    const cur = e.contentOffset.y;
    if (y) y.set(cur);
    const d = cur - last.get();
    last.set(cur);
    if (pinned || cur < 60) setNavOpen(true);
    else if (d > 6) setNavOpen(false);
    else if (d < -10) setNavOpen(true);
  });
}
