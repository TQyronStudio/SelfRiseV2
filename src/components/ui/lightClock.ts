/**
 * The clock of a light that lands on something small: a goal's notch (GoalTrack), a place of
 * the Journal's day (TodayCard). Its value is the time in ms since the light set off; the way
 * of the light and everything that answers it are written down on this ONE clock, which the
 * native driver runs from the first moment.
 *
 * 🚨 Never a `delay`, never two animations in a row: in React Native's Animated both go through
 * JavaScript, and that is busy just then (the log or the entry is being stored). The answer
 * used to come 150 ms after the light had landed (2026-12-29).
 */
import { Animated, Easing } from 'react-native';

/** Runs the clock for so many ms; returns what stops it (for an effect). */
export function runLightClock(
  clock: Animated.Value,
  ms: number,
  /** It has run to its end. */
  over?: () => void
): () => void {
  const run = Animated.timing(clock, {
    toValue: ms,
    duration: ms,
    easing: Easing.linear,
    useNativeDriver: true,
  });
  run.start(({ finished }) => {
    if (finished) over?.();
  });
  return () => run.stop();
}

const STEPS = 16;
const linear = (t: number) => t;

/** From one value to another between two moments of the clock; before and after them it stays. */
export function along(
  clock: Animated.Value,
  [from, to]: readonly [number, number],
  [a, b]: readonly [number, number],
  ease: (t: number) => number = linear
) {
  const steps = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);
  return clock.interpolate({
    inputRange: steps.map(t => from + t * (to - from)),
    outputRange: steps.map(t => a + ease(t) * (b - a)),
    extrapolate: 'clamp',
  });
}

const SWELL_MS = 100;
/** A swell is over so long after its moment. */
export const SETTLED_MS = 640;
const SWELL_STEP = 30;

/** A scale: at a moment up to `peak`, then back to 1 as on a spring. */
export function swell(clock: Animated.Value, at: number, peak: number) {
  const times = [0, SWELL_MS / 2];
  const heights = [0, 0.75];
  for (let ms = SWELL_MS; ms < SETTLED_MS; ms += SWELL_STEP) {
    const s = (ms - SWELL_MS) / 1000;
    times.push(ms);
    // Stiffness 260, damping 11, mass 1.
    heights.push(Math.exp(-5.5 * s) * Math.cos(15.2 * s));
  }
  times.push(SETTLED_MS);
  heights.push(0);
  return clock.interpolate({
    inputRange: times.map(ms => at + ms),
    outputRange: heights.map(h => 1 + h * (peak - 1)),
    extrapolate: 'clamp',
  });
}
