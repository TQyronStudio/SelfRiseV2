/**
 * A trophy that can be held: it leans under the finger, its facets catch the light one after
 * another and a reflection crosses the glass over its emblem (plan 11.11, B4).
 *
 * Only movement and light are added (MedalLight): at rest the medal looks as it does on the wall.
 * It leans away where it is pressed, like a coin on a cushion, and springs back when let go.
 * Nobody knows that a picture can be held, so it shows it: in its sheet it sways once, in the
 * window of a new trophy it keeps swaying.
 *
 * Reduce motion: it neither sways nor leans, only the light answers the finger.
 */
import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  type AnimatedStyle,
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { useDesign } from '@/src/contexts/ThemeContext';
import {
  fixed,
  radius,
  type Rarity,
  rarity as rarityLook,
  withAlpha,
} from '@/src/design/tokens';
import { CrystalRing, hasCrystalRing } from '@/src/components/ui/Crystal';
import { MedalLight, type Tilt } from './MedalLight';
import { MOST_TILT } from './medalShine';

const PERSPECTIVE = 420;
/** Catches up with the finger almost at once, but never jumps to it. */
const FOLLOW = { mass: 1, stiffness: 320, damping: 30 };
/** Let go, it swings a little before it lies still. */
const SETTLE = { mass: 1, stiffness: 110, damping: 9 };
/** How far it sways by itself (radians), and how long one round takes. */
const SWAY = { once: 0.24, always: 0.17 } as const;
const ROUND_MS = 6400;
const INVITE_MS = 1900;
/** How high the emblem floats over the medal, of the medal's size. */
const LIFT = 0.13;
/** Its shadow falls the other way. */
const SHADOW = 0.2;
/** How thick it is, seen only from the side. */
const THICK = 0.055;

/** How far the medal leans when the finger is `at` points along its side. */
export function leanAt(at: number, size: number): number {
  'worklet';
  return MOST_TILT * Math.tanh(1.3 * ((2 * at) / size - 1));
}

export function TiltMedal({
  rarity,
  size,
  ring = size,
  rim = 3.5,
  sway,
  swayAfter = 0,
  inSheet = false,
  onTouch,
  children,
}: {
  rarity: Rarity;
  size: number;
  /** The size of the cut ring, where it is larger than the medal. */
  ring?: number;
  /** The width of a smooth ring. */
  rim?: number;
  /** By itself: once, to show that it can be held, or all the time. */
  sway: 'once' | 'always';
  /** ms after it appeared: once it has landed. */
  swayAfter?: number;
  /** In a sheet: pulled down it closes the sheet, and the medal has no shadow of its own yet. */
  inSheet?: boolean;
  onTouch?: () => void;
  /** The medal; `lift` belongs to its emblem. */
  children: (lift: AnimatedStyle<ViewStyle>) => React.ReactNode;
}) {
  const still = useReducedMotion();
  const { mode } = useDesign();
  const fingerX = useSharedValue(0);
  const fingerY = useSharedValue(0);
  /** Its own movement: how much of it there is, and where on its round it stands. */
  const swaying = useSharedValue(0);
  const round = useSharedValue(0);

  useEffect(() => {
    if (still) return;
    if (sway === 'always') {
      // Not before its time: the light would be drawn anew in every frame of the entrance.
      round.value = withDelay(
        swayAfter,
        withRepeat(
          withTiming(1, { duration: ROUND_MS, easing: Easing.linear }),
          -1
        )
      );
      swaying.value = withDelay(swayAfter, withTiming(1, { duration: 900 }));
      return;
    }
    round.value = withDelay(
      swayAfter,
      withTiming(1, { duration: INVITE_MS, easing: Easing.inOut(Easing.quad) })
    );
    swaying.value = withDelay(
      swayAfter,
      withSequence(
        withTiming(1, {
          duration: INVITE_MS * 0.3,
          easing: Easing.out(Easing.quad),
        }),
        withTiming(1, { duration: INVITE_MS * 0.3 }),
        withTiming(0, {
          duration: INVITE_MS * 0.4,
          easing: Easing.inOut(Easing.quad),
        })
      )
    );
  }, [still, sway, swayAfter, round, swaying]);

  const far = SWAY[sway];
  const tilt = useDerivedValue<Tilt>(() => {
    const at = round.value * Math.PI * 2;
    return {
      x: fingerX.value + far * swaying.value * Math.cos(at),
      y: fingerY.value + far * 0.7 * swaying.value * Math.sin(at),
    };
  });

  const gesture = useMemo(() => {
    const lean = (x: number, y: number) => {
      'worklet';
      fingerX.value = withSpring(leanAt(x, size), FOLLOW);
      fingerY.value = withSpring(-leanAt(y, size), FOLLOW);
    };
    const pan = Gesture.Pan()
      // From the first touch, not only once the finger moves.
      .onBegin(e => {
        'worklet';
        swaying.value = withTiming(0, { duration: 200 });
        lean(e.x, e.y);
        if (onTouch) scheduleOnRN(onTouch);
      })
      .onUpdate(e => {
        'worklet';
        lean(e.x, e.y);
      })
      .onFinalize(() => {
        'worklet';
        fingerX.value = withSpring(0, SETTLE);
        fingerY.value = withSpring(0, SETTLE);
        if (sway === 'always' && !still) {
          swaying.value = withDelay(1100, withTiming(1, { duration: 1200 }));
        }
      });
    return inSheet
      ? pan.activeOffsetX([-6, 6]).activeOffsetY(-4).failOffsetY(10)
      : pan.minDistance(0);
  }, [size, sway, still, inSheet, onTouch, fingerX, fingerY, swaying]);

  const leanStyle = useAnimatedStyle(() => ({
    transform: still
      ? []
      : [
          { perspective: PERSPECTIVE },
          { rotateX: `${tilt.value.y}rad` },
          { rotateY: `${tilt.value.x}rad` },
        ],
  }));
  const lift = useAnimatedStyle(() => ({
    transform: still
      ? []
      : [
          { translateX: size * LIFT * Math.sin(tilt.value.x) },
          { translateY: -size * LIFT * Math.sin(tilt.value.y) },
        ],
  }));

  // The back of the medal: hidden behind it, until it leans and shows its edge.
  const edgeStyle = useAnimatedStyle(() => ({
    opacity: still
      ? 0
      : Math.min(1, 12 * Math.hypot(tilt.value.x, tilt.value.y)),
    transform: still
      ? []
      : [
          { translateX: -size * THICK * Math.sin(tilt.value.x) },
          { translateY: size * THICK * Math.sin(tilt.value.y) },
        ],
  }));
  const edge = rarityLook[rarity].cut.edge;
  const inset = { left: (size - ring) / 2, top: (size - ring) / 2 };
  const shadowStyle = useAnimatedStyle(() => ({
    transform: still
      ? []
      : [
          { translateX: -size * SHADOW * Math.sin(tilt.value.x) },
          { translateY: size * SHADOW * Math.sin(tilt.value.y) },
        ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View collapsable={false} style={{ width: size, height: size }}>
        {inSheet && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.shadow,
              {
                boxShadow: `0px ${size * 0.08}px ${size * 0.2}px ${mode === 'dark' ? withAlpha(fixed.black, 0.5) : withAlpha(rarityLook[rarity].cut.deep, 0.34)}`,
              },
              shadowStyle,
            ]}
          />
        )}
        {/* A box of its own: iOS lets the half that leans away sink behind its neighbours. */}
        <View collapsable={false} style={StyleSheet.absoluteFill}>
          <Animated.View style={[StyleSheet.absoluteFill, leanStyle]}>
            <Animated.View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, edgeStyle]}
            >
              {hasCrystalRing(rarity) ? (
                <View
                  style={[styles.light, inset, { width: ring, height: ring }]}
                >
                  <CrystalRing rarity={rarity} size={ring} tint={edge} />
                </View>
              ) : (
                <View
                  style={[
                    StyleSheet.absoluteFill,
                    styles.disc,
                    { backgroundColor: edge },
                  ]}
                />
              )}
            </Animated.View>
            {children(lift)}
            <View pointerEvents="none" style={[styles.light, inset]}>
              <MedalLight tilt={tilt} rarity={rarity} size={ring} rim={rim} />
            </View>
          </Animated.View>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  shadow: {
    position: 'absolute',
    left: '8%',
    right: '8%',
    top: '8%',
    bottom: '8%',
    borderRadius: radius.pill,
  },
  light: { position: 'absolute' },
  disc: { borderRadius: radius.pill },
});
