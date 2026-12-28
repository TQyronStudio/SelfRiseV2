/**
 * Something that comes in: from below (a form's parts, a new entry), from a side (the next
 * month) or out of nothing (a small mark).
 *
 * Not Reanimated's `entering`: on Android its last frames can get lost while the phone is busy,
 * and it gives back only the opacity (LayoutAnimationsProxyCommon.cpp calls it "flaky"). The
 * whole goal form stayed 25 points too low, and the field being typed in went under the button
 * (2026-12-28). `entering` may fade, never move (arrive.test.tsx). An animated style is kept
 * and applied again with every commit.
 *
 * A thing that also leaves or changes its place needs its own view around this one
 * (`exiting`, `layout`).
 */
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { TOUCH_TRAVEL } from './touchTravel';

const TRAVEL = 25;

export function Arrive({
  from = 'below',
  delay = 0,
  duration = 260,
  springy = false,
  still = false,
  style,
  children,
}: {
  from?: 'below' | 'left' | 'right' | 'nothing';
  delay?: number;
  duration?: number;
  /** It overshoots a little, for a small mark. */
  springy?: boolean;
  /** It is there from the start. Only what it says as it appears counts. */
  still?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) return;
    p.value = withDelay(
      delay,
      springy
        ? withSpring(1, { damping: 14, stiffness: 200, mass: 1 })
        : withTiming(1, { duration })
    );
    // Once, as it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const arriving = useAnimatedStyle(() => {
    const left = (1 - p.value) * TRAVEL;
    if (from === 'nothing') {
      return { ...TOUCH_TRAVEL, transform: [{ scale: p.value }] };
    }
    return {
      ...TOUCH_TRAVEL,
      opacity: p.value,
      transform: [
        from === 'below'
          ? { translateY: left }
          : { translateX: from === 'right' ? left : -left },
      ],
    };
  });
  return <Animated.View style={[style, arriving]}>{children}</Animated.View>;
}
