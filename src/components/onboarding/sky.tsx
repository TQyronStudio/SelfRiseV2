/**
 * The onboarding's sky (E21, from the Design Lab's OnboardingConcept 1:1): one
 * sunrise across the whole flow, picking up from the launch's night.
 *
 * The sky is its OWN world in both themes (Tutorial.md, "Vzhled úvodu"): its
 * colours are fixed on purpose, white text was checked on every stage (at least
 * 5.2:1 on the brightest), and the sun can never sit behind text — by layout: the
 * body ends above the footer, the sun only rises inside the footer's band, behind
 * the white button; quiet links stand on the dark hill.
 *
 * Motion runs on the native driver; reduce-motion puts the sun in place at once.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated as RNAnimated,
  Easing as RNEasing,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useReducedMotion } from 'react-native-reanimated';
import { PressableScale, typeStyle } from '@/src/components/ui';
import { fonts, radius, space } from '@/src/design/tokens';

export const NIGHT_INK = '#12123A';
export const HILL = '#080618';
// 0.72 until E1 (2026-11-23): 4.32:1 on the day sky's lightest stop, AA needs 4.5.
export const WHITE_MUTED = 'rgba(255, 255, 255, 0.76)';
export const GLASS = 'rgba(255, 255, 255, 0.09)';
export const GLASS_LINE = 'rgba(255, 255, 255, 0.16)';
export const SUN_GOLD = '#F6C350';

/** Top → bottom of the sky per stage. White text checked on each (kolo 30). */
const SKY: readonly (readonly [string, string])[] = [
  ['#07051A', '#0F0B2E'], // night — the splash colour
  ['#0B0A2A', '#2A1B52'], // first light
  ['#12123A', '#4A2560'], // dawn
  ['#171845', '#6E3560'], // sunrise
  ['#1E2A5C', '#8A4A4A'], // day
];
/** The sky's stages: welcome, habit, goal, gratitude / "later" ending, the sun is up. */
export type SkyStage = 0 | 1 | 2 | 3 | 4;
/**
 * How far the sun's top is above the hill, per stage. Capped at FOOTER_BAND: above
 * that line text may be, and white on the sun is only 1.7:1.
 */
const SUN_RISE = [-6, 20, 34, 48, 60];
/** One tap on a tile already moves it: the next step's light comes closer. */
const SUN_NUDGE = 8;
/** Hill height above the safe area: tall enough for the links standing on it. */
export const HILL_TOP = 58;
/** Space kept above the hill inside every footer — where the sun comes up. */
export const FOOTER_BAND = 60;
/** The main button's height (the footer's padding is measured from it). */
export const SKY_BUTTON_HEIGHT = 56;
/** Content column on tablets: tiles across a whole iPad look broken. */
export const ONB_MAX_CONTENT_WIDTH = 560;

function SkyLayer({ stage, index }: { stage: number; index: number }) {
  const opacity = useRef(new RNAnimated.Value(stage >= index ? 1 : 0)).current;
  useEffect(() => {
    RNAnimated.timing(opacity, {
      toValue: stage >= index ? 1 : 0,
      duration: 900,
      easing: RNEasing.inOut(RNEasing.quad),
      useNativeDriver: true,
    }).start();
  }, [stage, index, opacity]);
  return (
    <RNAnimated.View style={[StyleSheet.absoluteFill, { opacity }]}>
      <LinearGradient colors={SKY[index]!} style={StyleSheet.absoluteFill} />
    </RNAnimated.View>
  );
}

/** Deterministic, so the stars do not jump when the screen re-renders. */
const STARS = Array.from({ length: 26 }, (_, i) => ({
  x: ((i * 37 + 11) % 97) / 100,
  // Above and below the welcome text, never through it: a star at a letter read as a dot.
  y: i % 3 === 2 ? 0.64 + ((i * 7) % 13) / 100 : ((i * 61 + 7) % 27) / 100,
  size: 1.5 + (i % 3) * 0.7,
}));

export function Sky({ stage, nudged = false }: { stage: SkyStage; nudged?: boolean }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const hillHeight = HILL_TOP + insets.bottom;
  const target = SUN_RISE[stage]! + (nudged ? SUN_NUDGE : 0);
  const rise = useRef(new RNAnimated.Value(target)).current;
  const stars = useRef(new RNAnimated.Value(stage === 0 ? 1 : 0)).current;

  useEffect(() => {
    if (reducedMotion) {
      rise.setValue(target);
      return;
    }
    RNAnimated.spring(rise, {
      toValue: target,
      damping: 20,
      stiffness: 60,
      useNativeDriver: true,
    }).start();
  }, [target, rise, reducedMotion]);
  useEffect(() => {
    RNAnimated.timing(stars, {
      // The steps after the welcome have tiles all over the sky.
      toValue: stage === 0 ? 1 : 0,
      duration: 900,
      useNativeDriver: true,
    }).start();
  }, [stage, stars]);

  const translateY = useMemo(() => RNAnimated.multiply(rise, -1), [rise]);
  const sun = 190;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={SKY[0]!} style={StyleSheet.absoluteFill} />
      {SKY.map((_, i) => (i === 0 ? null : <SkyLayer key={i} stage={stage} index={i} />))}
      <RNAnimated.View style={[StyleSheet.absoluteFill, { opacity: stars }]}>
        {STARS.map((star, i) => (
          <View
            key={i}
            style={[
              styles.star,
              {
                left: star.x * width,
                top: star.y * height,
                width: star.size,
                height: star.size,
                borderRadius: star.size,
              },
            ]}
          />
        ))}
      </RNAnimated.View>
      <RNAnimated.View
        style={[
          styles.sun,
          {
            width: sun,
            height: sun,
            borderRadius: sun / 2,
            bottom: hillHeight - sun,
            left: (width - sun) / 2,
            transform: [{ translateY }],
          },
        ]}
      />
      {/* The hill: the sun comes up behind it, buttons always stand on the dark. */}
      <View
        style={[
          styles.hill,
          {
            height: hillHeight,
            width: width * 1.5,
            left: -width * 0.25,
            borderTopLeftRadius: width * 0.75,
            borderTopRightRadius: width * 0.75,
          },
        ]}
      />
    </View>
  );
}

/** The white button on the hill — the one main action of every step. */
export function SkyButton({
  label,
  enabled = true,
  icon,
  onPress,
}: {
  label: string;
  enabled?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
}) {
  return (
    <PressableScale
      feel={enabled ? 'press' : null}
      accessibilityLabel={label}
      accessibilityState={{ selected: enabled }}
      onPress={() => {
        if (enabled) onPress();
      }}
      style={[styles.cta, !enabled && styles.ctaOff]}
    >
      {icon && (
        <Ionicons name={icon} size={18} color={NIGHT_INK} style={{ marginRight: space.sm }} />
      )}
      <Text
        maxFontSizeMultiplier={1.3}
        style={[typeStyle('bodyStrong', NIGHT_INK), { fontFamily: fonts.bold }]}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

/** A quiet text link standing on the dark hill. */
export function QuietLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} accessibilityLabel={label} style={styles.quietLink}>
      <Text maxFontSizeMultiplier={1.3} style={typeStyle('label', WHITE_MUTED)}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** Each step's content rises in (reduce-motion: Animated respects nothing, so it is short). */
export function StepIn({ children }: { children: React.ReactNode }) {
  const reducedMotion = useReducedMotion();
  const p = useRef(new RNAnimated.Value(reducedMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reducedMotion) return;
    RNAnimated.timing(p, {
      toValue: 1,
      duration: 380,
      easing: RNEasing.out(RNEasing.cubic),
      useNativeDriver: true,
    }).start();
  }, [p, reducedMotion]);
  const translateY = useMemo(
    () => p.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }),
    [p]
  );
  return (
    <RNAnimated.View style={{ opacity: p, transform: [{ translateY }] }}>
      {children}
    </RNAnimated.View>
  );
}

/** Shared layout of the onboarding layers. */
export const skyStyles = StyleSheet.create({
  /**
   * Covers the app. `elevation` with `zIndex`: on Android elevation wins sibling
   * draw order (without it the tab bar draws through). Windows (layer 4) stay above.
   */
  takeover: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
    backgroundColor: SKY[0]![0],
  },
  center: {
    textAlign: 'center',
  },
  column: {
    width: '100%',
    maxWidth: ONB_MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
  },
  frameTop: {
    width: '100%',
    maxWidth: ONB_MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: space.xl,
  },
  body: {
    flex: 1,
    width: '100%',
    maxWidth: ONB_MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xxl,
  },
  foot: {
    width: '100%',
    maxWidth: ONB_MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    gap: space.sm,
  },
  /** Big headings on the sky: the display face, a little smaller than a page title. */
  heading: {
    fontSize: 30,
    lineHeight: 36,
  },
});

const styles = StyleSheet.create({
  star: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },
  sun: {
    position: 'absolute',
    backgroundColor: SUN_GOLD,
    boxShadow: '0px 0px 90px 34px rgba(246, 195, 80, 0.5)',
  },
  hill: {
    position: 'absolute',
    bottom: 0,
    backgroundColor: HILL,
  },
  cta: {
    height: SKY_BUTTON_HEIGHT,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaOff: {
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  quietLink: {
    minHeight: 44,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
});
