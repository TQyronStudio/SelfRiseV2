/**
 * The picture of the window "Goal reached": the goal's circle closes (technical-guides:Goals.md).
 *
 * A light runs once round it, past the notches of 25, 50 and 75 % — the way the bar on the
 * goal's card has gone in weeks. Where it comes back to its start, the notches are gone, the
 * goal's symbol fills with its colour, one wave goes out, and the window sounds. The times are
 * in goalRingLogic.
 *
 * 🚨 Plain views on one native clock (lightClock), no Skia: just then JavaScript is busy with
 * what the finished goal has brought, and Skia builds a shader for every new kind of drawing on
 * the main thread, the first time it is drawn — here that was in the middle of the scene, and
 * the whole window stood still (2026-12-29). With reduced motion the circle is whole at once.
 */
import React, { ReactNode, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import {
  fixed,
  onHabitColor,
  radius,
  space,
  withAlpha,
} from '@/src/design/tokens';
import type { IoniconName } from '@/src/constants/habitIcons';
import { GOAL_MILESTONES } from '@/src/screens/goals/goalsPageLogic';
import { along, runLightClock, swell } from '@/src/components/ui/lightClock';
import {
  RING_CLOSES_MS,
  RING_SCENE_MS,
  ringPassesAt,
  ringTurn,
} from './goalRingLogic';

const SIZE = 118;
const STROKE = 10;
const HALF = SIZE / 2;
/** From the middle to the middle of the line. */
const RADIUS = HALF - STROKE / 2;
const DISC = 74;
const ICON = 36;
const NOTCH = 14;
const LIGHT = 13;
/** The tail: a straight strip behind the light. So short, it does not leave the bent line. */
const TAIL_DEGREES = 34;
const TAIL_HEIGHT = 7;
/** On the dark card the closed ring blazes; on white a white flash only washes its colour out. */
const FLASH = { light: 0, dark: 0.85 } as const;

const out = Easing.out(Easing.cubic);

/** Where on the line the middle of something of this size lies, so many degrees from the top. */
const onLine = (
  degrees: number,
  width: number,
  height = width,
  radius = RADIUS
) => {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return {
    left: HALF + radius * Math.cos(angle) - width / 2,
    top: HALF + radius * Math.sin(angle) - height / 2,
    width,
    height,
  };
};
const tailBack = -TAIL_DEGREES / 2;
const tailHalf = (TAIL_DEGREES / 2) * (Math.PI / 180);
const tail = {
  ...onLine(
    tailBack,
    2 * RADIUS * Math.sin(tailHalf),
    TAIL_HEIGHT,
    // Half way between the bend and its chord.
    (RADIUS * (1 + Math.cos(tailHalf))) / 2
  ),
  transform: [{ rotate: `${tailBack}deg` }],
};

/** The clock of the whole scene, the reward under the circle included. */
export function useRingClock(): Animated.Value {
  const reducedMotion = useReducedMotion();
  const [clock] = useState(
    () => new Animated.Value(reducedMotion ? RING_SCENE_MS : 0)
  );
  useEffect(
    () => (reducedMotion ? undefined : runLightClock(clock, RING_SCENE_MS)),
    [clock, reducedMotion]
  );
  return clock;
}

export function GoalRing({
  icon,
  color,
  clock,
}: {
  icon: IoniconName;
  color: string;
  clock: Animated.Value;
}) {
  const { mode } = useDesign();
  const scene = useMemo(() => {
    const at = (from: number, to: number) =>
      [RING_CLOSES_MS + from, RING_CLOSES_MS + to] as const;
    const turned = (of: (degrees: number) => number) => ({
      transform: [
        {
          rotate: clock.interpolate({ ...ringTurn(of), extrapolate: 'clamp' }),
        },
      ],
    });
    const setsOff = along(clock, [ringPassesAt(0), ringPassesAt(0.02)], [0, 1]);
    const symbol = [{ scale: swell(clock, RING_CLOSES_MS + 40, 1.24) }];
    return {
      whole: { transform: [{ scale: swell(clock, RING_CLOSES_MS, 1.06) }] },
      light: turned(degrees => degrees),
      right: turned(degrees => Math.min(180, degrees)),
      left: turned(degrees => Math.max(0, degrees - 180)),
      head: {
        opacity: Animated.multiply(setsOff, along(clock, at(0, 160), [1, 0])),
      },
      // Not before the start: behind it nothing is drawn yet.
      tail: {
        opacity: Animated.multiply(
          along(clock, [ringPassesAt(0.03), ringPassesAt(0.14)], [0, 1]),
          along(clock, at(0, 240), [1, 0])
        ),
      },
      notches: { opacity: along(clock, at(0, 120), [1, 0]) },
      flash: {
        opacity: clock.interpolate({
          inputRange: [...at(0, 30), ...at(60, 420)],
          outputRange: [0, FLASH[mode], FLASH[mode], 0],
          extrapolate: 'clamp',
        }),
      },
      wave: {
        opacity: Animated.multiply(
          along(clock, at(0, 1), [0, 0.8]),
          along(clock, at(0, 760), [1, 0], out)
        ),
        transform: [{ scale: along(clock, at(0, 760), [1, 1.75], out) }],
      },
      glow: {
        opacity: clock.interpolate({
          inputRange: [...at(0, 90), RING_SCENE_MS],
          outputRange: [0, 1, 0.45],
          extrapolate: 'clamp',
        }),
      },
      filled: { transform: [{ scale: along(clock, at(0, 280), [0, 1], out) }] },
      plain: { opacity: along(clock, at(30, 110), [1, 0]), transform: symbol },
      bright: { opacity: along(clock, at(30, 110), [0, 1]), transform: symbol },
    };
  }, [clock, mode]);

  return (
    <View
      style={styles.box}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[styles.circle, scene.whole]}>
        <Animated.View
          style={[
            styles.line,
            { boxShadow: `0px 0px 36px 8px ${withAlpha(color, 0.5)}` },
            scene.glow,
          ]}
        />
        <Animated.View
          style={[styles.line, styles.wave, { borderColor: color }, scene.wave]}
        />

        {/* In the goal's own colour: the light goes along something, not over an empty place. */}
        <View
          style={[
            styles.line,
            styles.ring,
            { borderColor: withAlpha(color, 0.28) },
          ]}
        />
        <Half side="right" color={color} turn={scene.right} />
        <Half side="left" color={color} turn={scene.left} />
        <Animated.View
          style={[
            styles.line,
            styles.ring,
            { borderColor: fixed.white },
            scene.flash,
          ]}
        />

        <Animated.View style={[styles.line, scene.light]}>
          <Animated.View style={[styles.dot, tail, scene.tail]}>
            <LinearGradient
              colors={[withAlpha(fixed.white, 0), withAlpha(fixed.white, 0.85)]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[StyleSheet.absoluteFill, styles.pill]}
            />
          </Animated.View>
        </Animated.View>

        <Animated.View style={[styles.line, scene.notches]}>
          {GOAL_MILESTONES.map(percent => (
            <RingNotch
              key={percent}
              share={percent / 100}
              clock={clock}
              color={color}
            />
          ))}
        </Animated.View>

        <Animated.View style={[styles.line, scene.light]}>
          <Animated.View
            style={[
              styles.dot,
              onLine(0, LIGHT),
              {
                backgroundColor: fixed.white,
                boxShadow: `0px 0px 16px 5px ${withAlpha(color, 0.8)}`,
              },
              scene.head,
            ]}
          />
        </Animated.View>

        <View
          style={[styles.disc, { backgroundColor: withAlpha(color, 0.14) }]}
        />
        <Animated.View
          style={[styles.disc, { backgroundColor: color }, scene.filled]}
        >
          <LinearGradient
            colors={[withAlpha(fixed.white, 0.28), withAlpha(fixed.white, 0)]}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.7, y: 0.75 }}
            style={[StyleSheet.absoluteFill, styles.pill]}
          />
        </Animated.View>
        <Animated.View style={[styles.symbol, scene.plain]}>
          <Ionicons name={icon} size={ICON} color={color} />
        </Animated.View>
        <Animated.View style={[styles.symbol, scene.bright]}>
          <Ionicons name={icon} size={ICON} color={onHabitColor(color)} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/**
 * One half of the drawn line. The half that waits on the other side turns in behind the edge
 * and comes out as the light goes on: the right one up to the bottom, then the left one.
 */
function Half({
  side,
  color,
  turn,
}: {
  side: 'left' | 'right';
  color: string;
  turn: React.ComponentProps<typeof Animated.View>['style'];
}) {
  const window = side === 'right' ? styles.rightHalf : styles.leftHalf;
  const waiting = side === 'right' ? styles.leftHalf : styles.rightHalf;
  const ring = (inside: typeof window): ReactNode => (
    <View
      style={[
        styles.ring,
        styles.whole,
        { borderColor: color },
        inside === styles.rightHalf && styles.shifted,
      ]}
    />
  );
  return (
    <View style={window}>
      <Animated.View
        style={[styles.whole, side === 'right' && styles.shifted, turn]}
      >
        <View style={waiting}>{ring(waiting)}</View>
      </Animated.View>
    </View>
  );
}

/** A notch as on the goal's card: it lights up and swells as the light passes. */
function RingNotch({
  share,
  clock,
  color,
}: {
  share: number;
  clock: Animated.Value;
  color: string;
}) {
  const { c } = useDesign();
  const look = useMemo(() => {
    const passes = ringPassesAt(share);
    return {
      swells: { transform: [{ scale: swell(clock, passes, 1.6) }] },
      lit: { opacity: along(clock, [passes, passes + 50], [0, 1]) },
    };
  }, [clock, share]);
  return (
    <Animated.View
      style={[styles.dot, onLine(share * 360, NOTCH), look.swells]}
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
          { backgroundColor: c.surface, borderColor: c.surface },
          look.lit,
        ]}
      >
        <View style={[styles.notchDot, { backgroundColor: color }]} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    marginBottom: space.lg,
  },
  circle: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    borderRadius: radius.pill,
  },
  line: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.pill,
  },
  ring: {
    borderWidth: STROKE,
    borderRadius: radius.pill,
  },
  wave: {
    borderWidth: 3,
  },
  whole: {
    width: SIZE,
    height: SIZE,
  },
  rightHalf: {
    position: 'absolute',
    left: HALF,
    top: 0,
    width: HALF,
    height: SIZE,
    overflow: 'hidden',
  },
  leftHalf: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: HALF,
    height: SIZE,
    overflow: 'hidden',
  },
  // In a window that begins at the middle: the circle's own middle stays where it is.
  shifted: {
    marginLeft: -HALF,
  },
  dot: {
    position: 'absolute',
    borderRadius: radius.pill,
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
  disc: {
    position: 'absolute',
    width: DISC,
    height: DISC,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  symbol: {
    position: 'absolute',
  },
});
