/**
 * The launch curtain (R-9, migration E23; from the Design Lab's introTimeline.tsx,
 * `LaunchCurtain`, 1:1).
 *
 * The first cold start of a day: the native splash (the same night colour, the
 * same crystal S, the same size) becomes a curtain that lifts off the screen,
 * and the day assembles underneath on the same clock.
 *
 * How it is wired (app/_layout.tsx):
 * - `LaunchProvider` sits at the root, above everything, and owns THE clock of
 *   the launch. Home reads the same clock (`useLaunch().clock` → IntroProvider
 *   `clock`), so the night and the day never drift apart and one tap skips both.
 * - The curtain is drawn while fonts and the database still load (static, its
 *   first frame = the native splash), then the native splash hides under it —
 *   the hand-off is invisible. The clock starts only once the app is mounted
 *   underneath: the curtain never lifts onto a blank page, and it never makes
 *   the wait for data longer (it waits WITH the data, not after it).
 * - When the clock finishes (or a tap skips it), the startup gate opens
 *   (`settleLaunchCurtain`) — only then may ATT, the consent form or the
 *   onboarding appear (technical-guides:Startup-Orchestrator.md, "Výjimka: opona").
 * - Without a curtain (any other start) the native splash hides on the first
 *   frame of the app, and every page enters with its calm `settle` timeline.
 * - Reduce motion: `withTiming` follows the system setting, so the clock jumps
 *   to its end and the app is simply there.
 *
 * The only change against the lab (made in the lab too): the horizon line and its
 * glow come up with the bloom instead of being there from the first frame — its
 * 18-pt glow reached into the screen, and the first frame must be pixel-identical
 * to the native splash. Now the first light shows at the bottom while the S
 * blooms, and then the night lifts.
 */
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import { curtain as curtainColors, SPLASH_BACKGROUND, SPLASH_ICON_SIZE } from '@/src/design/tokens';
import { LAUNCH_CURTAIN_Z } from '@/src/contexts/windowLayer';
import { useI18n } from '@/src/hooks/useI18n';
import { settleLaunchCurtain } from '@/src/services/startup/launchCurtain';
import {
  INTRO_TIMELINES,
  IntroClock,
  IntroProvider,
  SKIP_DURATION,
  useIntro,
  useIntroWindow,
} from './introTimeline';

// ---------------------------------------------------------------------------
// The root clock
// ---------------------------------------------------------------------------

interface LaunchValue {
  /** This cold start opens with the curtain (decided before the app mounts). */
  curtain: boolean;
  /** The curtain is still on screen or still to play (its clock is not finished). */
  curtainUp: boolean;
  /** The launch clock — null when there is no curtain. */
  clock: IntroClock | null;
  /** The curtain's first frame is on screen: hand over from the native splash. */
  onCurtainShown: () => void;
}

const NO_CURTAIN: LaunchValue = {
  curtain: false,
  curtainUp: false,
  clock: null,
  onCurtainShown: () => {},
};

const LaunchContext = createContext<LaunchValue>(NO_CURTAIN);

/** The launch state. Outside the provider (tests, the lab): no curtain. */
export function useLaunch(): LaunchValue {
  return useContext(LaunchContext);
}

/** Hides the native splash once the frame now being drawn is on screen. */
function hideSplashAfterFrame(): void {
  requestAnimationFrame(() => {
    SplashScreen.hideAsync().catch(() => {});
  });
}

export function LaunchProvider({
  curtain,
  appReady,
  children,
}: {
  /** Decided once per cold start (readLaunchDecision). */
  curtain: boolean;
  /** Fonts and the database are ready, the app is mounted underneath. */
  appReady: boolean;
  children: ReactNode;
}) {
  const t = useSharedValue(0);
  const [done, setDone] = useState(!curtain);
  const [shown, setShown] = useState(false);
  const started = useRef(false);
  const skipAsked = useRef(false);

  const finish = useCallback(() => {
    setDone(true);
    settleLaunchCurtain();
  }, []);

  // No curtain: the gate opens at once, the splash hides on the app's first frame.
  useEffect(() => {
    if (curtain) return;
    settleLaunchCurtain();
    if (appReady) hideSplashAfterFrame();
  }, [curtain, appReady]);

  const onCurtainShown = useCallback(() => {
    if (shown) return;
    hideSplashAfterFrame();
    setShown(true);
  }, [shown]);

  const run = useCallback(
    (duration: number, easing: typeof Easing.linear) => {
      t.value = withTiming(1, { duration, easing }, finished => {
        if (finished) scheduleOnRN(finish);
      });
    },
    [t, finish]
  );

  // The clock starts once the curtain is on screen AND the app is mounted under
  // it — one frame later, so the day's first frame is already drawn.
  // `started` is set inside the frame: if the effect runs again before it (Fast
  // Refresh), the cancelled frame is simply scheduled anew, and a tap before the
  // frame is still taken as a skip.
  useEffect(() => {
    if (!curtain || !shown || !appReady || started.current) return;
    const frame = requestAnimationFrame(() => {
      started.current = true;
      if (skipAsked.current) run(SKIP_DURATION, Easing.out(Easing.quad));
      else run(INTRO_TIMELINES.launch.total, Easing.linear);
    });
    return () => cancelAnimationFrame(frame);
  }, [curtain, shown, appReady, run]);

  const skip = useCallback(() => {
    // Before the clock runs (the app still loads), the tap is remembered.
    if (!started.current) {
      skipAsked.current = true;
      return;
    }
    run(SKIP_DURATION, Easing.out(Easing.quad));
  }, [run]);

  const clock = useMemo<IntroClock | null>(
    () => (curtain ? { t, done, skip } : null),
    [curtain, t, done, skip]
  );
  const value = useMemo<LaunchValue>(
    () => ({ curtain, curtainUp: curtain && !done, clock, onCurtainShown }),
    [curtain, done, clock, onCurtainShown]
  );
  return (
    <LaunchContext.Provider value={value}>{children}</LaunchContext.Provider>
  );
}

/** The curtain itself — the root layout's last child, above every layer. */
export function LaunchCurtainLayer() {
  const { curtainUp, clock, onCurtainShown } = useLaunch();
  if (!curtainUp || !clock) return null;
  return (
    <IntroProvider kind="launch" playKey={0} clock={clock}>
      <LaunchCurtain onShown={onCurtainShown} />
    </IntroProvider>
  );
}

// ---------------------------------------------------------------------------
// The night lifts: the splash becomes a curtain that rises off the screen
// ---------------------------------------------------------------------------

const splashIcon = require('../../../assets/images/splash-icon.png');
const NIGHT_TAIL = 220;

function LaunchCurtain({ onShown }: { onShown: () => void }) {
  const { t: tr } = useI18n();
  const { skip } = useIntro();
  const { height } = useWindowDimensions();
  const bloom = useIntroWindow([0, 560]);
  const lift = useIntroWindow([460, 1200], 'inOut');
  const iconOut = useIntroWindow([460, 980]);

  const curtainStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -lift.value * (height + NIGHT_TAIL + 40) }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: bloom.value * (1 - iconOut.value),
    transform: [{ scale: 0.7 + 0.45 * bloom.value }],
  }));
  const horizonStyle = useAnimatedStyle(() => ({ opacity: bloom.value }));
  const iconStyle = useAnimatedStyle(() => ({
    opacity: 1 - iconOut.value,
    transform: [
      { translateY: -90 * iconOut.value },
      { scale: 1 + 0.05 * bloom.value - 0.45 * iconOut.value },
    ],
  }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.curtain, curtainStyle]}
      onLayout={onShown}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={skip}
        accessibilityLabel={tr('ui.skipIntro')}
        accessibilityRole="button"
      >
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: SPLASH_BACKGROUND },
          ]}
        />
        {/* The night's soft edge: the day is uncovered gradually, like at dawn. */}
        <LinearGradient
          colors={curtainColors.tail}
          style={styles.nightTail}
          pointerEvents="none"
        />
        {/* First light on the horizon — gold into our blue. Not in the first frame. */}
        <Animated.View
          style={[styles.horizon, horizonStyle]}
          pointerEvents="none"
        >
          <LinearGradient
            colors={curtainColors.horizon}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[StyleSheet.absoluteFill, styles.horizonGlow]}
          />
        </Animated.View>
        <View style={styles.center} pointerEvents="none">
          <Animated.View style={[styles.glow, glowStyle]} />
          <Animated.View style={iconStyle}>
            <Image
              source={splashIcon}
              style={styles.icon}
              resizeMode="contain"
            />
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  curtain: {
    zIndex: LAUNCH_CURTAIN_Z,
    elevation: LAUNCH_CURTAIN_Z,
  },
  nightTail: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -NIGHT_TAIL,
    height: NIGHT_TAIL,
  },
  horizon: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -1,
    height: 2,
  },
  horizonGlow: {
    boxShadow: curtainColors.horizonShadow,
  },
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: SPLASH_ICON_SIZE * 1.2,
    height: SPLASH_ICON_SIZE * 1.2,
    borderRadius: SPLASH_ICON_SIZE * 0.6,
    backgroundColor: curtainColors.glow,
    boxShadow: curtainColors.glowShadow,
  },
  icon: {
    width: SPLASH_ICON_SIZE,
    height: SPLASH_ICON_SIZE,
  },
});
