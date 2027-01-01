/**
 * The lights flying from the habits' tiles to the crystal (technical-guides:Home.md, rule 8;
 * their way and the list of them: habitLights.ts). A white spark glowing in the habit's
 * colour, with a short tail. The Journal sends its entries the same way (useEntryLight).
 *
 * React Native's own driver: a flight starts together with a tick, and on iOS a React render
 * landing inside a Reanimated animation shows an older frame. And plain views, not Skia: a
 * canvas as large as the page for half a second would cost far more than five small dots.
 */
import React, { memo, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { Animated as RNAnimated, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { runLightClock } from '@/src/components/ui/lightClock';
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
/**
 * It takes on the colour of what it lights before the end of its way, the spark and every dot of
 * its tail at the same place: its own colour goes out, for a moment there is only the white spark,
 * and the other one comes. One over the other they are grey (blue and gold), and a blue tail
 * arriving on the golden star was a stain in it.
 */
const OWN_GOES = [-150, -60] as const;
const OTHER_COMES_MS = 90;
/** Going out: into the crystal while still flying, on a thin bar only once it is there. */
const SINKS = [FLIGHT_MS - 60, FLIGHT_MS] as const;
const STAYS = [FLIGHT_MS, FLIGHT_MS + 56] as const;

export const HabitLightLayer = memo(function HabitLightLayer({
  lights,
  star = false,
  toTheEnd = false,
}: {
  lights: HabitLights;
  /** The spark is a small star (the finished monthly challenge). */
  star?: boolean;
  /** Bright to the very end of its way: a small target that does not swallow it. */
  toTheEnd?: boolean;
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
        <Light key={flight.key} flight={flight} star={star} toTheEnd={toTheEnd} onDrawn={lights.drawn} />
      ))}
    </View>
  );
});

const Light = memo(function Light({
  flight,
  star,
  toTheEnd,
  onDrawn,
}: {
  flight: Flight;
  star: boolean;
  toTheEnd: boolean;
  onDrawn: (key: number) => void;
}) {
  const own = useRef(new RNAnimated.Value(0)).current;
  const clock = flight.clock ?? own;
  useEffect(() => {
    onDrawn(flight.key);
    // One it was given is run by what it lights.
    return flight.clock ? undefined : runLightClock(own, TOTAL_MS);
  }, [own, flight, onDrawn]);

  const dots = useMemo(() => {
    const way = lightPath(flight.from, flight.to, flight.key, flight.into);
    // Lights up as it leaves the tile, goes out as the crystal takes it in.
    const [fades, gone] = toTheEnd ? STAYS : SINKS;
    const dot = (
      { size, alpha, late }: (typeof DOTS)[number],
      /** Null = the bare spark, without a glow. */
      color: string | null,
      comes = [0, 50],
      goes = [fades, gone]
    ) => {
      const at = (ms: number) => late + ms;
      const along = (range: number[]) =>
        clock.interpolate({
          inputRange: way.at.map(t => at(t * FLIGHT_MS)),
          outputRange: range,
          extrapolate: 'clamp',
        });
      const inOut = (low: number, high: number, times: number[]) =>
        clock.interpolate({
          inputRange: times.map(at),
          outputRange: [low, high, high, low],
          extrapolate: 'clamp',
        });
      const head = late === 0;
      return {
        key: `${late}:${color}`,
        head,
        style: {
          left: -size / 2,
          top: -size / 2,
          width: size,
          height: size,
          // Under the star the head is as strong as its glow: empty, it was a white hole in it.
          backgroundColor: !color || (head && !star) ? fixed.white : head ? withAlpha(color, 0.75) : color,
          boxShadow: color
            ? `0px 0px ${head ? 16 : 8}px ${head ? 5 : 2}px ${withAlpha(color, head ? 0.75 : 0.5)}`
            : undefined,
          opacity: inOut(0, alpha, [...comes, ...goes]),
          transform: [
            { translateX: along(way.x) },
            { translateY: along(way.y) },
            { scale: inOut(0.4, 1, [0, 50, fades, gone]) },
          ],
        },
      };
    };
    const comet = (color: string, comes?: number[], goes?: number[]) =>
      DOTS.map(it => dot(it, color, comes, goes));
    if (!flight.turns) return comet(flight.color);
    return [
      ...comet(flight.turns, [fades - OTHER_COMES_MS, fades]),
      dot(DOTS[0], null),
      ...comet(flight.color, [0, 50], OWN_GOES.map(ms => fades + ms)),
    ].sort((a, b) => Number(b.head) - Number(a.head));
  }, [flight, star, toTheEnd, clock]);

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
