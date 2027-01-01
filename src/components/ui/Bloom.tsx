/**
 * One wave from a small point where a light has come in: a goal's notch (GoalTrack), a point of
 * the Journal's bonus road (TodayCard). It lies in the middle of its parent, or where `style`
 * puts it, and never takes a touch. It hangs on the light's own clock (lightClock).
 */
import React from 'react';
import { Animated, Easing, StyleSheet, ViewStyle } from 'react-native';
import { radius, withAlpha } from '@/src/design/tokens';
import { along } from './lightClock';

const SIZE = 14;
export const BLOOM_MS = 620;

export function Bloom({
  clock,
  at,
  color,
  style,
}: {
  clock: Animated.Value;
  /** When the light comes in (ms of the clock). */
  at: number;
  color: string;
  style?: ViewStyle;
}) {
  const out = Easing.out(Easing.cubic);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wave,
        style,
        {
          borderColor: color,
          backgroundColor: withAlpha(color, 0.22),
          opacity: along(clock, [at, at + BLOOM_MS], [1, 0], out),
          // Out of nothing: until the light comes there is nothing to see.
          transform: [
            { scale: along(clock, [at, at + BLOOM_MS], [0, 3], out) },
          ],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  wave: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
});
