import 'react-native-get-random-values';

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { LevelBadgeLayer, XpDisplayProvider } from '@/src/components/xp/XpDisplay';
import { ModalQueueOutlet } from '@/src/contexts/ModalQueueContext';
import { ChallengeMomentsLayer } from '@/src/components/challenges/ChallengeMomentsLayer';
import { ProblemNoteLayer, ProblemNoteProvider } from '@/src/components/ui/ProblemNote';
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

// Startup Orchestrator — runs the first-launch native modals (ATT → UMP) strictly
// one-at-a-time so they never collide with each other or the onboarding/tutorial UI.
import { runStartupSequence } from '../src/services/startup';
// Post-startup unconditional work (order satisfied once the sequence is done):
import {
  initAnalyticsAfterConsent,
  applyDevelopmentSessionPolicy,
} from '../src/hooks/useFirebaseAnalytics';
import { finalizeAdsAndDiagnostics } from '../src/services/adConsentService';

// SQLite Database
import { initializeDatabase } from '../src/services/database/init'; // ENABLED: Development build ready
import { DatabaseErrorScreen } from '../src/screens/system/DatabaseErrorScreen';
import { initHaptics } from '../src/services/hapticsService';
import { initSounds } from '../src/services/feelService';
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

function LayoutContent() {
  // Initialize notification lifecycle management (unconditional hook)
  // Mock implementation active - requires native rebuild for full functionality
  useNotificationLifecycle();

  // First-day funnel: counts a return on each of days 1–7 after install.
  useDayReturnTracking();

  // Startup sequence: run the first-launch native modals (ATT → UMP consent) strictly
  // one at a time, THEN the unconditional post-startup work. Analytics is enabled only
  // after the sequence (i.e. after ATT); ads + Crashlytics only after the consent flow —
  // both orderings are satisfied because the sequence has finished here. The onboarding
  // gate / tutorial wait on the same orchestrator (awaitStartupComplete), so no RN modal
  // ever presents while a native modal is still up.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Development sessions: switch Analytics off right away, before the (possibly
      // long) first-launch windows — fire-and-forget, never delays the sequence.
      void applyDevelopmentSessionPolicy();
      await runStartupSequence();
      if (cancelled) return;
      // Unconditional — must run even when no consent form was shown (non-EEA users).
      await initAnalyticsAfterConsent();
      await finalizeAdsAndDiagnostics();
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const { isDark } = useTheme();

  return (
    <TutorialProvider>
      {/* E7: the XP display — the badge layer above the navigator, the sparks on top of everything (plan 6.0). */}
      <XpDisplayProvider>
        {/* E11c: one host for "an action failed" notes (layer 2b). */}
        <ProblemNoteProvider>
            <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="achievements" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="journal-history" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="journal-stats" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="habit-stats" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="goal-stats" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="levels-overview" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="how-it-works" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="design-lab" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="+not-found" />
        </Stack>
        {/* Follows the mode (E3): the tabs lost their blue header. Card screens
            that still have one set their own light status bar. */}
        <StatusBar style={isDark ? 'light' : 'dark'} translucent={true} />
        {/* Last sibling so it paints over the navigator; a full-screen view, not
            a <Modal>, so it can never collide with a native or RN modal. */}
        {/* Layer 2: the level badge (tabs only; hidden during onboarding). */}
        <LevelBadgeLayer />
        {/* E18: hears the challenge services — a milestone note, the "complete"
            and "your month" windows (draws nothing itself). */}
        <ChallengeMomentsLayer />
        {/* Layer 2b: a failed action's note — above the tab bar and the banner. */}
        <ProblemNoteLayer />
        <OnboardingFlow />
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
    initDatabase();
    // Haptics are non-critical — never block startup or trigger the error UI.
    initHaptics().catch(error => {
      console.warn('Haptics initialization failed (non-critical):', error);
    });
    // The sounds switch of the feel vocabulary — non-critical like haptics.
    initSounds().catch(error => {
      console.warn('Sounds preference failed to load (non-critical):', error);
    });
  }, [initDatabase]);

  if (dbInitFailed && !dbInitialized) {
    return <DatabaseErrorScreen onRetry={initDatabase} fontsReady={fontsLoaded} />;
  }

  if (!fontsReady || !dbInitialized) {
    // Wait for fonts AND database before showing app
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <RootProvider>
        <LayoutContent />
      </RootProvider>
    </GestureHandlerRootView>
  );
}
