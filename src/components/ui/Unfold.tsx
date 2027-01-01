/**
 * Something that comes into the middle of a page: it opens to its height and what is under it
 * gives way evenly. Put in as it is, it pushes the page down in one frame.
 *
 * With reduced motion it is there at once (Reanimated's default).
 *
 * 🚨 The content lies outside of the flow of its box (`inside`). In the flow of a box that is
 * still closed, Yoga measures it as nothing: it stayed closed, and the content was drawn over
 * what is under it (2026-12-29, seen only on a simulator).
 */
import React, { ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const OPENS_MS = 320;

export function Unfold({
  still = false,
  children,
}: {
  /** It is there from the start: nothing opens. Read once, as it comes. */
  still?: boolean;
  children: ReactNode;
}) {
  const [opens] = useState(!still);
  const height = useSharedValue(0);
  const open = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    height: height.value * open.value,
    // Open, it cuts nothing off: a light that lands in it glows over its edge.
    overflow: open.value < 1 ? 'hidden' : 'visible',
  }));
  if (!opens) return <>{children}</>;
  return (
    <Animated.View style={[styles.closed, style]}>
      <View
        style={styles.inside}
        onLayout={e => {
          height.value = e.nativeEvent.layout.height;
          open.value = withTiming(1, {
            duration: OPENS_MS,
            easing: Easing.inOut(Easing.cubic),
          });
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  closed: {
    height: 0,
    overflow: 'hidden',
  },
  inside: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
