/**
 * The onboarding's sky (E21, from the Design Lab's OnboardingConcept 1:1): one
 * sunrise across the whole flow, picking up from the launch's night.
 *
 * The sky is its OWN world in both themes (Tutorial.md, "Vzhled úvodu"): its
 * colours are fixed on purpose, white text was checked on every stage (at least
 * 5.2:1 on the brightest), and the sun can never sit behind text — by layout: every
 * page ends SUN_CLEAR (pageStop.ts) above it, it looks out only over the white button; quiet links
 * stand on the dark hill. At the ending a link stands under the button, so hill and sun
 * stand that much higher (`ending`); where the words need the room (a small phone, large
 * text), the sun stays down altogether. While somebody types it goes down as well: the
 * keyboard lets it shine through its keys.
 *
 * Motion runs on the native driver; reduce-motion puts the sun in place at once.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated as RNAnimated,
  Easing as RNEasing,
  Keyboard,
  Platform,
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
import { fonts, radius, space, withAlpha } from '@/src/design/tokens';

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
/** How far the sun's top is above the hill, per stage. */
const SUN_RISE = [-6, 20, 34, 48, 60];
/** Under this height the steps are set closer, so that a choice and its card stand on one page. */
export const COMPACT_DISPLAY = 820;
/** There the goal's card needs the room more than the sun does. */
const COMPACT_GOAL_RISE = 20;
/** One tap on a tile already moves it: the next step's light comes closer. */
const SUN_NUDGE = 8;
/**
 * While somebody types: so deep that not even its glow reaches the keys. The keyboard is made
 * of glass and most of its way is behind it in half its time: a slower sun shone through it.
 */
const SUN_SET = -60;
const SUN_SETS_MS = 120;
/** Where the ending gets the sun only with its second page: its glow does not flash up. */
const SUN_SHOWS_MS = 400;
/** Hill height above the safe area: tall enough for the links standing on it. */
const HILL_TOP = 58;
/** The hill is a piece of a circle this many screens wide: lower at both edges, never flat. */
const HILL_RADIUS = 3.4;
/** The ending's link under the button, with the gap between them. */
const LINK_ROOM = 44 + space.sm;
/** So the button's upper edge stands this much above the hill, there and on every step. */
const BUTTON_OVER_HILL = 10;
/** The main button's height (the footer's padding is measured from it). */
export const SKY_BUTTON_HEIGHT = 56;
/** Content column on tablets: tiles across a whole iPad look broken. */
export const ONB_MAX_CONTENT_WIDTH = 560;

function sunRise(stage: SkyStage, height: number): number {
  return stage === 2 && height < COMPACT_DISPLAY ? COMPACT_GOAL_RISE : SUN_RISE[stage]!;
}

/** On a step: how much of the sun looks out above the button once something is chosen. */
export function sunOver(stage: SkyStage, height: number): number {
  return sunRise(stage, height) + SUN_NUDGE - BUTTON_OVER_HILL;
}

/** With a real keyboard an iPad shows an empty one, at the very top: that is none (keyboardPlace.ts). */
const edgeOf = (keyboard?: { screenY: number; height: number }) =>
  keyboard && keyboard.height !== 0 ? keyboard.screenY : null;

/** The keyboard's upper edge in the window while it is up, null = it is away. */
export function useKeyboardTop(): number | null {
  const [top, setTop] = useState<number | null>(() => edgeOf(Keyboard.metrics()));
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const away = () => setTop(null);
    const heard = [
      Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', e =>
        setTop(edgeOf(e.endCoordinates))
      ),
      // It may already be leaving when a step begins: the first word is missed, not the last.
      Keyboard.addListener('keyboardDidHide', away),
      ...(ios ? [Keyboard.addListener('keyboardWillHide', away)] : []),
    ];
    return () => heard.forEach(one => one.remove());
  }, []);
  return top;
}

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

/** The colour of the sky at this part of its height (0 = the top): for a veil that melts into it. */
export function skyColourAt(stage: SkyStage, part: number): string {
  const [top, bottom] = SKY[stage]!;
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const at = Math.min(1, Math.max(0, part));
  const mixed = [0, 1, 2].map(i =>
    Math.round(channel(top, i) + (channel(bottom, i) - channel(top, i)) * at)
      .toString(16)
      .padStart(2, '0')
  );
  return `#${mixed.join('')}`;
}

/** How high the edge of the words melts. */
const MELT = 24;

/**
 * An edge words scroll under: they melt into the sky, in its own colour there, instead of
 * being cut in half. `at` = where the edge stands in the window, `shown` = 0–1: only over
 * words that really go on behind it.
 */
export function SkyEdge({
  stage,
  at,
  side,
  shown,
}: {
  stage: SkyStage;
  at: number;
  side: 'top' | 'bottom';
  shown: RNAnimated.AnimatedInterpolation<number>;
}) {
  const { height } = useWindowDimensions();
  const colour = skyColourAt(stage, at / height);
  const clear = withAlpha(colour, 0);
  return (
    <RNAnimated.View
      pointerEvents="none"
      style={[styles.melt, side === 'top' ? { top: 0 } : { bottom: 0 }, { opacity: shown }]}
    >
      <LinearGradient
        colors={side === 'top' ? [colour, clear] : [clear, colour]}
        style={{ flex: 1 }}
      />
    </RNAnimated.View>
  );
}

/** Scrolled by `y`, this much of the top edge shows; `air` = nothing is written so far down. */
export function topEdgeShown(y: RNAnimated.Value, air = 0) {
  return y.interpolate({
    inputRange: [air, air + MELT / 2],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
}

/** With `hidden` points below the bottom edge at rest, this much of that edge shows. */
export function bottomEdgeShown(y: RNAnimated.Value, hidden: number) {
  return y.interpolate({
    inputRange: [Math.max(0, hidden - MELT / 2), hidden],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
}

export function Sky({
  stage,
  nudged = false,
  ending,
}: {
  stage: SkyStage;
  nudged?: boolean;
  /** A link stands under the button. `sun` = how much of the sun looks out above the button; null = none. */
  ending?: { sun: number | null };
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const hillHeight = HILL_TOP + insets.bottom + (ending ? LINK_ROOM : 0);
  const hill = width * HILL_RADIUS;
  const typing = useKeyboardTop() !== null && !ending;
  const target = ending
    ? BUTTON_OVER_HILL + (ending.sun ?? 0)
    : typing
      ? SUN_SET
      : sunRise(stage, height) + (nudged ? SUN_NUDGE : 0);
  const sunless = ending?.sun === null;
  const rise = useRef(new RNAnimated.Value(target)).current;
  const stars = useRef(new RNAnimated.Value(stage === 0 ? 1 : 0)).current;
  const shine = useRef(new RNAnimated.Value(sunless ? 0 : 1)).current;
  const shone = useRef(!sunless);
  useEffect(() => {
    if (shone.current === !sunless) return;
    shone.current = !sunless;
    RNAnimated.timing(shine, {
      toValue: sunless ? 0 : 1,
      duration: reducedMotion ? 0 : SUN_SHOWS_MS,
      useNativeDriver: true,
    }).start();
  }, [sunless, shine, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      rise.setValue(target);
      return;
    }
    if (typing) {
      // With the keyboard, not after it.
      RNAnimated.timing(rise, {
        toValue: target,
        duration: SUN_SETS_MS,
        easing: RNEasing.out(RNEasing.quad),
        useNativeDriver: true,
      }).start();
      return;
    }
    RNAnimated.spring(rise, {
      toValue: target,
      damping: 20,
      stiffness: 60,
      useNativeDriver: true,
    }).start();
  }, [target, typing, rise, reducedMotion]);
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
            opacity: shine,
            transform: [{ translateY }],
          },
        ]}
      />
      {/* The hill: the sun comes up behind it, buttons always stand on the dark. */}
      <View
        style={[
          styles.hill,
          {
            width: hill * 2,
            height: hill * 2,
            borderRadius: hill,
            left: width / 2 - hill,
            bottom: hillHeight - hill * 2,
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
  quiet = false,
  words,
  icon,
  onPress,
}: {
  label: string;
  enabled?: boolean;
  /** Does not call yet: something else has the stage. Then it lights up. */
  quiet?: boolean;
  /** The opacity of what is written on it: one button can turn into another and stay lit. */
  words?: RNAnimated.Value;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
}) {
  // Only one that starts quiet has another colour under the white one.
  const [lightsUp] = useState(quiet);
  const off = !enabled && !quiet;
  const white = useRef(new RNAnimated.Value(quiet ? 0 : 1)).current;
  useEffect(() => {
    RNAnimated.timing(white, {
      toValue: quiet ? 0 : 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [quiet, white]);
  return (
    <PressableScale
      feel={enabled ? 'press' : null}
      accessibilityLabel={label}
      accessibilityState={{ selected: enabled }}
      onPress={() => {
        if (enabled) onPress();
      }}
      style={[styles.cta, lightsUp && styles.ctaQuiet, off && styles.ctaOff]}
    >
      {lightsUp && !off && (
        <RNAnimated.View style={[StyleSheet.absoluteFill, styles.ctaWhite, { opacity: white }]} />
      )}
      <RNAnimated.View style={[styles.ctaWords, words && { opacity: words }]}>
        {icon && (
          <Ionicons name={icon} size={18} color={NIGHT_INK} style={{ marginRight: space.sm }} />
        )}
        <Text
          maxFontSizeMultiplier={1.3}
          style={[typeStyle('bodyStrong', NIGHT_INK), { fontFamily: fonts.bold }]}
        >
          {label}
        </Text>
      </RNAnimated.View>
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

/**
 * Each step's content rises in (reduce-motion: Animated respects nothing, so it is short).
 * Its room is there from the start: with `delay` or before its time (`when`) it is only not
 * to be seen yet, so nothing moves when it comes.
 */
export function StepIn({
  delay = 0,
  when = true,
  children,
}: {
  delay?: number;
  when?: boolean;
  children: React.ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  const p = useRef(new RNAnimated.Value(reducedMotion && when ? 1 : 0)).current;
  useEffect(() => {
    if (!when) return undefined;
    if (reducedMotion) {
      p.setValue(1);
      return undefined;
    }
    const rise = RNAnimated.timing(p, {
      toValue: 1,
      duration: 380,
      delay,
      easing: RNEasing.out(RNEasing.cubic),
      useNativeDriver: true,
    });
    rise.start();
    return () => rise.stop();
  }, [p, reducedMotion, when, delay]);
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
  melt: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: MELT,
  },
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
  ctaQuiet: {
    // The sky's own rose, 6:1 with the ink.
    backgroundColor: '#A98F9B',
  },
  ctaWhite: {
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
  },
  ctaOff: {
    // White glass over the dawn, only solid: neither the sun behind it nor the words under
    // it (a small phone with the keyboard) may show through.
    backgroundColor: '#756587',
  },
  ctaWords: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quietLink: {
    minHeight: 44,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
});
