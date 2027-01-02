import 'react-native-get-random-values';

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { LevelBadgeLayer, XpDisplayProvider } from '@/src/components/xp/XpDisplay';
import { DayDoneSunriseLayer } from '@/src/components/moments/DayDoneSunrise';
import { ModalQueueOutlet } from '@/src/contexts/ModalQueueContext';
import { ChallengeMomentsLayer } from '@/src/components/challenges/ChallengeMomentsLayer';
import { ProblemNoteLayer, ProblemNoteProvider } from '@/src/components/ui/ProblemNote';
import { LaunchCurtainLayer, LaunchProvider, useLaunch } from '@/src/components/ui/launchCurtain';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { LogBox } from 'react-native';
import { useCallback, useEffect, useState } from 'react';

// Import i18n configuration to initialize internationalization
import '../src/config/i18n';
import { RootProvider } from '../src/contexts';
import { useTheme } from '../src/contexts/ThemeContext';

// Initialize Monthly Progress Integration for challenge tracking
import '../src/services';

// Tutorial System
import { TutorialProvider } from '../src/components/tutorial';
import { OnboardingFlow } from '../src/components/onboarding';

// Notification Lifecycle
import { useNotificationLifecycle } from '../src/hooks/useNotificationLifecycle';
import { useDayReturnTracking } from '../src/hooks/useDayReturnTracking';
import { ConsentAfterIntro } from '../src/components/startup/ConsentAfterIntro';

// Startup Orchestrator — runs the first-launch native modals (ATT → UMP) strictly
// one-at-a-time so they never collide with each other or the onboarding/tutorial UI.
import { runStartupSequence } from '../src/services/startup';
// The launch curtain (E23): decided once per cold start; the sequence waits for it.
import { readLaunchDecision, settleLaunchCurtain } from '../src/services/startup/launchCurtain';
// Post-startup unconditional work (order satisfied once the sequence is done):
import {
  initAnalyticsAfterConsent,
  applyDevelopmentSessionPolicy,
} from '../src/hooks/useFirebaseAnalytics';
import { finalizeAdsAndDiagnostics } from '../src/services/adConsentService';
import { watchOfflineDays } from '../src/services/analytics/offlineDays';

// SQLite Database
import { initializeDatabase } from '../src/services/database/init'; // ENABLED: Development build ready
import { DatabaseErrorScreen } from '../src/screens/system/DatabaseErrorScreen';
import { initHaptics } from '../src/services/hapticsService';
import { initSounds, preloadSounds } from '../src/services/feelService';
import { awaitStartupComplete } from '../src/services/startup';
// Fonts of the new look (Fraunces, Figtree, the icon font) — design-migration-plan.md E1.
import { fontFiles } from '../src/design/fontFiles';

// Dev-only warning suppressions — keep this list SHORT and justified (audit N22).
// Removed SDK 53-era entries (ExpoLinearGradient view config, ViewPropTypes,
// componentWillReceiveProps, expo-router route/layout noise): the underlying
// warnings no longer exist on SDK 55 / RN 0.83 / React 19, and blanket
// suppressions can hide real errors.
LogBox.ignoreLogs([
  // Known-harmless RN core Animated noise (particle/celebration animations).
  'Sending `onAnimatedValueUpdate` with no listeners registered',
  // Notifications run a mock implementation until the native rebuild
  // (NOTIFICATION_REBUILD_GUIDE.md) — remove after the rebuild ships.
  'Cannot find native module \'ExpoPushTokenManager\'',
]);

// The native splash stays until WE hide it (E23): under the launch curtain's first
// frame (identical to it), or on the app's first frame when there is no curtain —
// never onto an empty screen while fonts and the database load. Module scope, so
// it runs before expo-router's own hide on navigation ready.
SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * For the pages where a crystal turns under the finger. iOS 26 takes a drag to the right
 * ANYWHERE on a page as "back": turning the crystal closed the page. There "back" starts within
 * this many points of the left edge (older iOS: the edge only, as always).
 */
const BACK_FROM_EDGE = { gestureResponseDistance: { end: 44 } };

function LayoutContent() {
  // Initialize notification lifecycle management (unconditional hook)
  // Mock implementation active - requires native rebuild for full functionality
  useNotificationLifecycle();

  // First-day funnel: counts a return on each of days 1–7 after install.
  useDayReturnTracking();

  // Startup sequence: run the first-launch native modals (ATT → UMP consent) strictly
  // one at a time, THEN the unconditional post-startup work. Analytics is enabled only
  // after the sequence (i.e. after ATT); ads + Crashlytics only after the consent flow —
  // both orderings are satisfied because the sequence has finished here. On a first launch
  // the intro goes before the windows (consentTiming.ts), so this resolves after it. The
  // tutorial waits on the same flow (awaitStartupComplete), so no RN modal ever presents
  // while a native modal is still up.
  useEffect(() => {
    let cancelled = false;
    let stopOfflineDays: (() => void) | undefined;
    (async () => {
      // Development sessions: switch Analytics off right away, before the (possibly
      // long) first-launch windows — fire-and-forget, never delays the sequence.
      void applyDevelopmentSessionPolicy();
      await runStartupSequence();
      if (cancelled) return;
      // Unconditional — must run even when no consent form was shown (non-EEA users).
      await initAnalyticsAfterConsent();
      if (cancelled) return;
      // Days of use without a connection: counted on the phone, sent as one number once back
      // online. Before the ads: without a network their start may take half a minute.
      stopOfflineDays = watchOfflineDays();
      await finalizeAdsAndDiagnostics();
    })();
    return () => {
      cancelled = true;
      stopOfflineDays?.();
    };
  }, []);

  const { isDark } = useTheme();
  // Light icons while the dark curtain is up (it is drawn over this layout).
  const { curtainUp } = useLaunch();

  return (
    <TutorialProvider>
      {/* E7: the XP display — the badge layer above the navigator, the sparks on top of everything (plan 6.0). */}
      <XpDisplayProvider>
        {/* E11c: one host for "an action failed" notes (layer 2b). */}
        <ProblemNoteProvider>
            <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="achievements" options={{ headerShown: false, presentation: 'card', ...BACK_FROM_EDGE }} />
          <Stack.Screen name="months" options={{ headerShown: false, presentation: 'card', ...BACK_FROM_EDGE }} />
          <Stack.Screen name="journal-history" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="journal-stats" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="goal-stats" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="levels-overview" options={{ headerShown: false, presentation: 'card', ...BACK_FROM_EDGE }} />
          <Stack.Screen name="how-it-works" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="+not-found" />
        </Stack>
        {/* Follows the mode (E3): the tabs lost their blue header. Card screens
            that still have one set their own light status bar. */}
        <StatusBar style={curtainUp || isDark ? 'light' : 'dark'} translucent={true} />
        {/* Last sibling so it paints over the navigator; a full-screen view, not
            a <Modal>, so it can never collide with a native or RN modal. */}
        {/* The finished day's sunrise — over the screens, under the badge: the
            sparks of the last check land in it over the dawn. */}
        <DayDoneSunriseLayer />
        {/* Layer 2: the level badge (tabs only; hidden during onboarding). */}
        <LevelBadgeLayer />
        {/* E18: hears the challenge services — a milestone note, the "complete"
            and "your month" windows (draws nothing itself). */}
        <ChallengeMomentsLayer />
        {/* Layer 2b: a failed action's note — above the tab bar and the banner. */}
        <ProblemNoteLayer />
        <OnboardingFlow />
        {/* A first launch: the privacy windows once the intro is over and Home is calm. */}
        <ConsentAfterIntro />
        {/* Layer 4: the windows of the moment queue (one at a time) — above the
            onboarding (it waits for its trophy windows), under the sparks. */}
        <ModalQueueOutlet />
        </ProblemNoteProvider>
      </XpDisplayProvider>
    </TutorialProvider>
  );
}


const DB_INIT_MAX_ATTEMPTS = 3;

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...fontFiles,
  });
  // A font that fails to load must never keep the app on a blank screen: text
  // then falls back to the system font, which is still a working app.
  const fontsReady = fontsLoaded || fontError != null;
  const [dbInitialized, setDbInitialized] = useState(false);
  const [dbInitFailed, setDbInitFailed] = useState(false);
  // The launch curtain: null while the one storage read decides (in parallel with
  // fonts and the database — it never adds to the wait).
  const [curtain, setCurtain] = useState<boolean | null>(null);

  // CRITICAL: Database must initialize BEFORE RootProvider (which contains
  // GratitudeProvider and other storage consumers). Retries with backoff;
  // on persistent failure shows an explicit error screen instead of letting
  // the app run with a dead data layer ("continue anyway" caused every
  // subsequent storage call to throw).
  // A retry from DatabaseErrorScreen keeps that screen up ("Trying again…")
  // until this resolves: success shows the app, failure leaves the screen.
  const initDatabase = useCallback(async () => {
    for (let attempt = 1; attempt <= DB_INIT_MAX_ATTEMPTS; attempt++) {
      try {
        await initializeDatabase();
        console.log('✅ SQLite database ready');
        setDbInitialized(true);
        return;
      } catch (error) {
        console.error(
          `❌ SQLite initialization failed (attempt ${attempt}/${DB_INIT_MAX_ATTEMPTS}):`,
          error
        );
        if (attempt < DB_INIT_MAX_ATTEMPTS) {
          await new Promise(resolve => setTimeout(resolve, 300 * attempt));
        } else {
          // Final failure — the single most critical error in the app
          // (user is blocked on DatabaseErrorScreen). Non-fatal report.
          const { CrashReportingService } = require('../src/services/crashReportingService') as typeof import('../src/services/crashReportingService');
          CrashReportingService.recordError(error, 'db_init_failed_after_retries');
        }
      }
    }
    setDbInitFailed(true);
  }, []);

  useEffect(() => {
    if (fontError) console.warn('Font loading failed (falling back to system font):', fontError);
  }, [fontError]);

  useEffect(() => {
    let alive = true;
    readLaunchDecision().then(decision => {
      if (alive) setCurtain(prev => prev ?? decision);
    });
    return () => {
      alive = false;
    };
  }, []);

  const dbErrorShown = dbInitFailed && !dbInitialized;
  // The database error screen replaces everything: no curtain over it, no curtain
  // after a successful retry either; the splash goes, the start may go on.
  useEffect(() => {
    if (!dbErrorShown) return;
    setCurtain(false);
    settleLaunchCurtain();
    SplashScreen.hideAsync().catch(() => {});
  }, [dbErrorShown]);

  useEffect(() => {
    initDatabase();
    // Haptics are non-critical — never block startup or trigger the error UI.
    initHaptics().catch(error => {
      console.warn('Haptics initialization failed (non-critical):', error);
    });
    // The sounds switch of the feel vocabulary — non-critical like haptics.
    initSounds().catch(error => {
      console.warn('Sounds preference failed to load (non-critical):', error);
    });
    // The players are made once the start is over and its last animations are done.
    awaitStartupComplete()
      .then(() => setTimeout(preloadSounds, 1500))
      .catch(() => undefined);
  }, [initDatabase]);

  if (dbErrorShown) {
    return <DatabaseErrorScreen onRetry={initDatabase} fontsReady={fontsLoaded} />;
  }

  const appReady = fontsReady && dbInitialized;
  // Until the decision and (without a curtain) fonts AND database are ready, the
  // native splash stays up — nothing is drawn.
  if (curtain === null || (!curtain && !appReady)) return null;

  return (
    <LaunchProvider curtain={curtain} appReady={appReady}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        {appReady && (
          <RootProvider>
            <LayoutContent />
          </RootProvider>
        )}
        {/* E23: the night lifting off the splash — last, above every layer. */}
        <LaunchCurtainLayer />
      </GestureHandlerRootView>
    </LaunchProvider>
  );
}
