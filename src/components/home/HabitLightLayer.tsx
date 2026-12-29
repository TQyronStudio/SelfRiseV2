/**
 * The lights flying from the habits' tiles to the crystal (technical-guides:Home.md, rule 8;
 * their way and the list of them: habitLights.ts). A white spark glowing in the habit's
 * colour, with a short tail.
 *
 * React Native's own driver: a flight starts together with a tick, and on iOS a React render
 * landing inside a Reanimated animation shows an older frame. And plain views, not Skia: a
 * canvas as large as the page for half a second would cost far more than five small dots.
 */
import React, { memo, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { Animated as RNAnimated, Easing, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fixed, radius, withAlpha } from '@/src/design/tokens';
import { FADE_MS, Flight, FLIGHT_MS, HabitLights, lightPath } from './habitLights';

const TOTAL_MS = FLIGHT_MS + FADE_MS;
/** The spark and its tail: every dot flies the same way, a little later than the one before. */
const DOTS = [
  { size: 12, alpha: 1, late: 0 },
  { size: 10, alpha: 0.6, late: 26 },
  { size: 8, alpha: 0.42, late: 52 },
  { size: 6, alpha: 0.28, late: 78 },
  { size: 4, alpha: 0.18, late: 104 },
] as const;
const STAR = 20;

export const HabitLightLayer = memo(function HabitLightLayer({
  lights,
  star = false,
}: {
  lights: HabitLights;
  /** The spark is a small star (the finished monthly challenge). */
  star?: boolean;
}) {
  const flights = useSyncExternalStore(lights.subscribe, lights.flights);
  if (flights.length === 0) return null;
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {flights.map(flight => (
        <Light key={flight.key} flight={flight} star={star} onDrawn={lights.drawn} />
      ))}
    </View>
  );
});

const Light = memo(function Light({
  flight,
  star,
  onDrawn,
}: {
  flight: Flight;
  star: boolean;
  onDrawn: (key: number) => void;
}) {
  const clock = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    onDrawn(flight.key);
    const run = RNAnimated.timing(clock, {
      toValue: 1,
      duration: TOTAL_MS,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    run.start();
    return () => run.stop();
  }, [clock, flight.key, onDrawn]);

  const dots = useMemo(() => {
    const way = lightPath(flight.from, flight.to, flight.key);
    return DOTS.map(({ size, alpha, late }) => {
      const at = (ms: number) => (late + ms) / TOTAL_MS;
      const along = (range: number[]) =>
        clock.interpolate({
          inputRange: way.at.map(t => at(t * FLIGHT_MS)),
          outputRange: range,
          extrapolate: 'clamp',
        });
      // Lights up as it leaves the tile, goes out as the crystal takes it in.
      const inOut = (low: number, high: number) =>
        clock.interpolate({
          inputRange: [at(0), at(50), at(FLIGHT_MS - 60), at(FLIGHT_MS)],
          outputRange: [low, high, high, low],
          extrapolate: 'clamp',
        });
      const head = late === 0;
      return {
        key: late,
        head,
        style: {
          left: -size / 2,
          top: -size / 2,
          width: size,
          height: size,
          // Under the star the head is as strong as its glow: empty, it was a white hole in it.
          backgroundColor: head ? (star ? withAlpha(flight.color, 0.75) : fixed.white) : flight.color,
          boxShadow: `0px 0px ${head ? 16 : 8}px ${head ? 5 : 2}px ${withAlpha(flight.color, head ? 0.75 : 0.5)}`,
          opacity: inOut(0, alpha),
          transform: [
            { translateX: along(way.x) },
            { translateY: along(way.y) },
            { scale: inOut(0.4, 1) },
          ],
        },
      };
    });
  }, [flight, star, clock]);

  return (
    <>
      {/* The tail first: the spark flies in front of it. */}
      {[...dots].reverse().map(dot => (
        <RNAnimated.View key={dot.key} style={[styles.dot, dot.style]}>
          {star && dot.head && <Ionicons name="star" size={STAR} color={flight.color} style={styles.star} />}
        </RNAnimated.View>
      ))}
    </>
  );
});

const styles = StyleSheet.create({
  // Larger than the head it stands on: without a size of its own it was cut off at the head's edge.
  star: {
    position: 'absolute',
    left: (DOTS[0].size - STAR) / 2,
    top: (DOTS[0].size - STAR) / 2,
    width: STAR,
    height: STAR,
    lineHeight: STAR,
  },
  dot: {
    position: 'absolute',
    borderRadius: radius.pill,
  },
});
