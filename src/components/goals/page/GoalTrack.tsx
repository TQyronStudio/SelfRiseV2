/**
 * The bar on a goal's card (migration E14, from the Design Lab): the fill, the 25 / 50 / 75 %
 * notches (lit once reached) and a tick where the plan line is today.
 *
 * A log that passes a notch sends a light along the bar: through everything done so far to the
 * notch, which stays dark until it comes and flares up then. A log that finishes the goal
 * sends it to the very end. Its way and time are in goalsPageLogic (lightTarget, LIGHT_MS);
 * the firm touch and the sentence under the row come with it (useGoalActions).
 *
 * React Native's own driver: a log also renders and sends its sparks, and on iOS a React
 * render landing inside a Reanimated animation shows an older frame. The light and all it
 * lights up hang on one clock (lightClock). The driver does not follow the system's "reduce
 * motion" by itself: without motion there is no light, nothing waits, and the bar stands
 * where it is in the very render that brings the log.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useDesign } from '@/src/contexts/ThemeContext';
import { Bloom } from '@/src/components/ui/Bloom';
import {
  along,
  runLightClock,
  SETTLED_MS,
  swell,
} from '@/src/components/ui/lightClock';
import { fixed, radius, withAlpha } from '@/src/design/tokens';
import {
  GOAL_MILESTONES,
  LIGHT_AFTER_MS,
  LIGHT_MS,
  lightEase,
  lightPassesAt,
  lightTarget,
} from '@/src/screens/goals/goalsPageLogic';

const TRACK_HEIGHT = 12;
const NOTCH = 14;
/** The light: a white spark as high as the bar, and its trail inside the bar. */
const SPARK = TRACK_HEIGHT;
const TRAIL = 110;
/** The trail goes out where the spark went in. */
const AFTERGLOW_MS = 260;
const SWELL = 1.9;
/** The light on its way, and all it has lit has settled. */
const SCENE_MS = LIGHT_MS + SETTLED_MS;

interface Light {
  key: number;
  /** The shares of the goal it runs between: what was done before the log, and where it stops. */
  from: number;
  to: number;
  clock: Animated.Value;
}

export function GoalTrack({
  fraction,
  expected,
  color,
}: {
  fraction: number;
  /** The plan line today (0..1), null = no tick. */
  expected: number | null;
  color: string;
}) {
  const { c } = useDesign();
  const filled = Math.min(1, fraction);
  const [trackWidth, setTrackWidth] = useState(0);
  const fill = useRef(new Animated.Value(filled)).current;
  const first = useRef(true);
  const reducedMotion = useReducedMotion();
  const [seen, setSeen] = useState(filled);
  const [light, setLight] = useState<Light | null>(null);
  if (seen !== filled) {
    // While rendering, not in an effect: a notch must not be lit before its light comes.
    setSeen(filled);
    const to = reducedMotion ? null : lightTarget(seen, filled);
    if (to !== null)
      setLight({
        key: (light?.key ?? 0) + 1,
        from: seen,
        to,
        clock: new Animated.Value(0),
      });
    // Taken back. (A further log that reaches nothing leaves a light on its way alone.)
    else if (filled < seen) setLight(null);
  }

  useEffect(() => {
    if (trackWidth === 0 || reducedMotion) return;
    if (first.current) {
      // Opening the page: the bar stands where it is (P44).
      first.current = false;
      fill.setValue(filled);
      return;
    }
    Animated.timing(fill, {
      toValue: filled,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [filled, fill, trackWidth, reducedMotion]);
  const fills = useMemo(
    () =>
      fill.interpolate({ inputRange: [0, 1], outputRange: [-trackWidth, 0] }),
    [fill, trackWidth]
  );
  const translateX = reducedMotion ? (filled - 1) * trackWidth : fills;

  useEffect(
    () => (light ? runLightClock(light.clock, SCENE_MS) : undefined),
    [light]
  );
  const spark = useMemo(() => {
    if (!light || trackWidth === 0) return null;
    const { clock, to } = light;
    const way = [LIGHT_AFTER_MS, LIGHT_MS] as const;
    const moves = (shift: number) => [
      {
        translateX: along(
          clock,
          way,
          [shift, to * trackWidth + shift],
          lightEase
        ),
      },
    ];
    const shines = (goneIn: number) =>
      clock.interpolate({
        inputRange: [
          LIGHT_AFTER_MS,
          LIGHT_AFTER_MS + 40,
          LIGHT_MS,
          LIGHT_MS + goneIn,
        ],
        outputRange: [0, 1, 1, 0],
        extrapolate: 'clamp',
      });
    return {
      head: { opacity: shines(120), transform: moves(0) },
      trail: { opacity: shines(AFTERGLOW_MS), transform: moves(-TRAIL) },
    };
  }, [light, trackWidth]);

  return (
    <View style={styles.box}>
      <View
        style={[styles.track, { backgroundColor: c.track }]}
        onLayout={e => setTrackWidth(e.nativeEvent.layout.width)}
      >
        {trackWidth > 0 && (
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              styles.fill,
              { backgroundColor: color, transform: [{ translateX }] },
            ]}
          />
        )}
        {spark && (
          <Animated.View style={[styles.trail, spark.trail]}>
            <LinearGradient
              colors={[withAlpha(fixed.white, 0), withAlpha(fixed.white, 0.85)]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        )}
      </View>
      {spark && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.spark,
            { boxShadow: `0px 0px 14px 5px ${withAlpha(color, 0.75)}` },
            spark.head,
          ]}
        />
      )}
      {light?.to === 1 && (
        <Bloom
          clock={light.clock}
          at={LIGHT_MS}
          color={color}
          style={styles.end}
        />
      )}
      {GOAL_MILESTONES.map(percent => {
        const at = percent / 100;
        const comes = light !== null && at > light.from && at <= light.to;
        return (
          <Notch
            key={percent}
            percent={percent}
            reached={filled >= at}
            light={
              comes
                ? { clock: light.clock, at: lightPassesAt(at, light.to) }
                : null
            }
            color={color}
          />
        );
      })}
      {expected !== null && (
        <View
          pointerEvents="none"
          style={[
            styles.planTick,
            { left: `${expected * 100}%`, backgroundColor: c.text },
          ]}
        />
      )}
    </View>
  );
}

function Notch({
  percent,
  reached,
  light,
  color,
}: {
  percent: number;
  reached: boolean;
  /** The light on its way here and when it comes. Null = the notch stands as it is. */
  light: { clock: Animated.Value; at: number } | null;
  color: string;
}) {
  const { c } = useDesign();
  // Dark until the light is there, though the goal is that far already.
  const lit = light
    ? along(light.clock, [light.at, light.at + 50], [0, 1])
    : reached
      ? 1
      : 0;
  const scale = light ? swell(light.clock, light.at, SWELL) : 1;
  return (
    <View pointerEvents="none" style={[styles.notch, { left: `${percent}%` }]}>
      {light && <Bloom clock={light.clock} at={light.at} color={color} />}
      {/* A new view when its light is gone: the native driver would leave the old one lit
          on iOS after a log is taken back (2027-01-01). */}
      <Animated.View
        key={light ? 'light' : 'still'}
        style={[StyleSheet.absoluteFill, { transform: [{ scale }] }]}
      >
        <View
          style={[
            styles.notchFace,
            { backgroundColor: c.track, borderColor: c.surface },
          ]}
        >
          <View style={[styles.notchDot, { backgroundColor: c.textFaint }]} />
        </View>
        <Animated.View
          style={[
            styles.notchFace,
            {
              backgroundColor: c.surface,
              borderColor: c.surface,
              opacity: lit,
            },
          ]}
        >
          <View style={[styles.notchDot, { backgroundColor: color }]} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: TRACK_HEIGHT + 14,
    justifyContent: 'center',
  },
  track: {
    height: TRACK_HEIGHT,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: radius.pill,
  },
  trail: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: TRAIL,
  },
  spark: {
    position: 'absolute',
    left: -SPARK / 2,
    width: SPARK,
    height: SPARK,
    borderRadius: radius.pill,
    backgroundColor: fixed.white,
  },
  end: {
    right: -NOTCH / 2,
  },
  notch: {
    position: 'absolute',
    width: NOTCH,
    height: NOTCH,
    marginLeft: -NOTCH / 2,
  },
  notchFace: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notchDot: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
  },
  planTick: {
    position: 'absolute',
    width: 2,
    height: TRACK_HEIGHT + 12,
    marginLeft: -1,
    borderRadius: radius.xs,
  },
});
