/**
 * The upper edge of a tab's page, right under the top row: what scrolls away melts into the
 * page's ground there, instead of being cut through the middle of its letters. It stands over
 * the end of the page's own scroll view (a sibling after it, inside the ScrollFrameProvider)
 * and is there only while something really goes on above.
 *
 * Home has its sky behind the top row, not the plain ground: it says which colour the sky has
 * there (`ground`, home/homeSky.ts).
 *
 * `EdgeMelt` is the melting alone, for an edge whose page begins with that much air: there it
 * can stand all the time (under the clock of a card screen, under the title of the composers).
 * `up` turns it over, for a bar at the bottom: it stands on the bar and the page melts into it.
 */
import React, { useMemo } from 'react';
import {
  Animated as RNAnimated,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useDesign } from '@/src/contexts/ThemeContext';
import { space, withAlpha } from '@/src/design/tokens';
import { useScrollFrame } from './scrollChoreography';

/** Scrolled this far, it is there in full: so far down every page begins with air. */
const THERE = space.md;

export function EdgeMelt({
  ground,
  up = false,
  style,
}: {
  /** The colour it stands on. */
  ground: string;
  /** Over the bar at the bottom whose first child it is. */
  up?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const clear = withAlpha(ground, 0);
  return (
    <LinearGradient
      pointerEvents="none"
      colors={up ? [clear, ground] : [ground, clear]}
      style={[styles.melt, up && styles.onBar, style]}
    />
  );
}

export function PageEdge({ ground }: { ground?: string }) {
  const { scrollY } = useScrollFrame();
  const { c } = useDesign();
  const opacity = useMemo(
    () =>
      scrollY.interpolate({
        inputRange: [0, THERE],
        outputRange: [0, 1],
        extrapolate: 'clamp',
      }),
    [scrollY]
  );
  return (
    <RNAnimated.View pointerEvents="none" style={[styles.edge, { opacity }]}>
      <EdgeMelt ground={ground ?? c.canvas} />
    </RNAnimated.View>
  );
}

const styles = StyleSheet.create({
  edge: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  melt: { height: space.lg },
  onBar: { position: 'absolute', left: 0, right: 0, top: -space.lg },
});
