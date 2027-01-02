/**
 * The stone that arrives (MonthsPage.tsx): it lights up in its place and its colour runs as a
 * ring over the year's card; every stone it passes answers with a short gleam. All of it reads
 * one clock in milliseconds, so the ring and the answers cannot drift apart.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { fixed, radius, withAlpha } from '@/src/design/tokens';
import { MonthStill } from '@/src/components/ui/Crystal';

/** The whole arrival. */
export const ARRIVAL_MS = 1300;
/** The ring runs this far in this time, at one speed. */
const RING_REACH = 300;
const RING_MS = 950;
const RING_FROM = 0.05;
/** How long a stone answers, before and after the ring is over it. */
const GLEAM_UP = 170;
const GLEAM_DOWN = 420;
/** Farther ones are not reached before the ring is gone. */
const FARTHEST = 320;

/** When the ring passes a stone `distance` points away; null = it does not get there. */
export function ringPasses(distance: number): number | null {
  if (distance <= 0 || distance > FARTHEST) return null;
  return Math.max(
    0,
    ((distance / RING_REACH - RING_FROM) / (1 - RING_FROM)) * RING_MS
  );
}

/** Behind the stones and their names: it lights them, it does not cover them. */
export function ArrivalRing({
  clock,
  x,
  y,
  color,
}: {
  clock: SharedValue<number>;
  x: number;
  y: number;
  color: string;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(
      clock.value,
      [0, 1, RING_MS * 0.6, RING_MS],
      [0, 0.85, 0.5, 0],
      'clamp'
    ),
    transform: [
      {
        scale: interpolate(clock.value, [0, RING_MS], [RING_FROM, 1], 'clamp'),
      },
    ],
  }));
  return (
    <View style={styles.card} pointerEvents="none">
      <Animated.View
        style={[
          styles.ring,
          {
            left: x - RING_REACH,
            top: y - RING_REACH,
            boxShadow: `0px 0px 46px 14px ${color}, inset 0px 0px 70px 14px ${color}`,
          },
          style,
        ]}
      />
    </View>
  );
}

/** A stone with the gleam it answers with; `at` = when the ring is over it, null = not known yet, or never. */
export function GleamingStone({
  clock,
  at,
  month,
  stars,
  size,
}: {
  clock: SharedValue<number>;
  at: number | null;
  month: string;
  stars: number;
  size: number;
}) {
  const style = useAnimatedStyle(
    () => ({
      opacity:
        at === null
          ? 0
          : interpolate(
              clock.value,
              [at - GLEAM_UP, at, at + GLEAM_DOWN],
              [0, 0.3, 0],
              'clamp'
            ),
    }),
    [at]
  );
  return (
    <View>
      <MonthStill month={month} stars={stars} size={size} />
      <Animated.View style={[StyleSheet.absoluteFill, style]}>
        <MonthStill
          month={month}
          stars={stars}
          size={size}
          flash={fixed.white}
        />
      </Animated.View>
    </View>
  );
}

/** Dark until the clock starts, then it lights up. */
export function ArrivingStone({
  clock,
  month,
  stars,
  size,
  glow,
}: {
  clock: SharedValue<number>;
  month: string;
  stars: number;
  size: number;
  glow: string;
}) {
  const dark = useAnimatedStyle(() => ({
    opacity: interpolate(clock.value, [0, 260], [1, 0], 'clamp'),
  }));
  const lit = useAnimatedStyle(() => ({
    opacity: interpolate(clock.value, [0, 200], [0, 1], 'clamp'),
  }));
  const flash = useAnimatedStyle(() => ({
    opacity: interpolate(clock.value, [0, 130, 900], [0, 0.72, 0], 'clamp'),
  }));
  const halo = useAnimatedStyle(() => ({
    opacity: interpolate(clock.value, [0, 220, 1200], [0, 1, 0], 'clamp'),
  }));
  const grow = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(
          clock.value,
          [0, 200, 520, 900],
          [1, 1.16, 1.03, 1],
          'clamp'
        ),
      },
    ],
  }));
  const at = { month, stars, size };
  return (
    <Animated.View style={[{ width: size, height: size }, grow]}>
      <Animated.View
        style={[
          styles.halo,
          {
            left: size / 2 - 1,
            top: size / 2 - 1,
            boxShadow: `0px 0px ${size * 0.6}px ${size * 0.3}px ${withAlpha(glow, 0.7)}`,
          },
          halo,
        ]}
      />
      <Animated.View style={[StyleSheet.absoluteFill, dark]}>
        <MonthStill {...at} unlit />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, lit]}>
        <MonthStill {...at} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, flash]}>
        <MonthStill {...at} flash={fixed.white} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    borderRadius: radius.lg - 1,
  },
  ring: {
    position: 'absolute',
    width: RING_REACH * 2,
    height: RING_REACH * 2,
    borderRadius: RING_REACH,
  },
  halo: {
    position: 'absolute',
    width: 2,
    height: 2,
    borderRadius: radius.pill,
  },
});
