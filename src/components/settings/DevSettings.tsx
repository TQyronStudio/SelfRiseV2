/**
 * Developer tools at the bottom of Settings (migration E20b) — never in a store
 * build, English on purpose:
 *   - Design Lab (isDesignLabEnabled);
 *   - Challenge moments (__DEV__, plan D-6): plays the E18 moments, no data change;
 *   - Crash test (EXPO_PUBLIC_ENABLE_CRASH_TEST, technical-guides:Crashlytics.md);
 *   - Marketing demo (EXPO_PUBLIC_ENABLE_MARKETING_DEMO): loading WIPES every real
 *     table first (no backup) — always behind the destructive confirmation (N-9.2).
 * Confirmations are ConfirmSheets, results a small sheet — no system alerts.
 */
import React, { useEffect, useState } from 'react';
import { DeviceEventEmitter, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useHabits } from '@/src/contexts/HabitsContext';
import { useGoals } from '@/src/contexts/GoalsContext';
import { useGratitude } from '@/src/contexts/GratitudeContext';
import { useAchievements } from '@/src/contexts/AchievementContext';
import { useI18n } from '@/src/hooks/useI18n';
import { radius, space } from '@/src/design/tokens';
import {
  AppText,
  BottomSheet,
  ConfirmSheet,
  PressableScale,
} from '@/src/components/ui';
import { getCurrentLanguage } from '@/src/utils/i18n';
import { isDevelopmentSession } from '@/src/config/diagnosticsMode';
import { isDesignLabEnabled } from '@/src/config/designLab';
import { describeCrashStatus } from '@/src/services/crashStatusText';
import {
  isMarketingDemoModeEnabled,
  MARKETING_DEMO_MODE_CHANGED_EVENT,
  setMarketingDemoModeEnabled,
} from '@/src/services/marketingDemoModeService';
import {
  DEV_CHALLENGE_MOMENTS,
  playDevChallengeMoment,
} from '@/src/utils/devChallengeMoments';
import {
  Group,
  Row,
  RowDivider,
  SectionTitle,
  useSheet,
} from './settingsParts';

const MARKETING_DEMO = process.env.EXPO_PUBLIC_ENABLE_MARKETING_DEMO === 'true';
const CRASH_TEST = process.env.EXPO_PUBLIC_ENABLE_CRASH_TEST === 'true';
const DESIGN_LAB = isDesignLabEnabled();

export function hasDevSettings(): boolean {
  return __DEV__ || MARKETING_DEMO || CRASH_TEST || DESIGN_LAB;
}

type DemoLocale = 'en' | 'de' | 'es';

export function DevSettings({ bottomInset }: { bottomInset: number }) {
  const { t } = useI18n();
  const { c } = useDesign();
  const { actions: habitActions } = useHabits();
  const { actions: goalActions } = useGoals();
  const { actions: gratitudeActions } = useGratitude();
  const { refreshAchievements } = useAchievements();
  const sheet = useSheet();
  const [demoMode, setDemoMode] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [clearingDemo, setClearingDemo] = useState(false);

  useEffect(() => {
    if (!MARKETING_DEMO) return;
    isMarketingDemoModeEnabled()
      .then(setDemoMode)
      .catch(error =>
        console.error('Failed to load marketing demo mode:', error)
      );
    const sub = DeviceEventEmitter.addListener(
      MARKETING_DEMO_MODE_CHANGED_EVENT,
      (value: boolean) => setDemoMode(value)
    );
    return () => sub.remove();
  }, []);

  const showResult = (title: string, message: string) =>
    sheet.open(
      <BottomSheet
        bottomInset={bottomInset}
        label={t('common.close')}
        onClosed={sheet.close}
      >
        {dismiss => (
          <>
            <AppText variant="title">{title}</AppText>
            <AppText variant="body" tone="muted" style={styles.resultText}>
              {message}
            </AppText>
            <PressableScale
              onPress={() => dismiss()}
              accessibilityLabel={t('common.ok')}
              style={[styles.ok, { backgroundColor: c.track }]}
            >
              <AppText variant="bodyStrong">{t('common.ok')}</AppText>
            </PressableScale>
          </>
        )}
      </BottomSheet>
    );
  const done = (message: string) => showResult('Done', message);
  const failed = (message: string) => showResult('Did not work', message);

  const confirmDanger = (props: {
    icon: React.ComponentProps<typeof ConfirmSheet>['icon'];
    title: string;
    message: string;
    confirm: string;
    onConfirm: () => void;
  }) =>
    sheet.open(
      <ConfirmSheet
        {...props}
        cancel={t('common.cancel')}
        bottomInset={bottomInset}
        onClosed={sheet.close}
      />
    );

  const askCrash = () =>
    confirmDanger({
      icon: 'skull-outline',
      title: 'Force a crash?',
      message:
        'The app will close immediately. Open it again and check Firebase → Crashlytics in a few minutes.',
      confirm: 'Crash the app',
      onConfirm: () => void forceCrash(),
    });

  const askClearDemo = () =>
    confirmDanger({
      icon: 'trash-outline',
      title: 'Clear ALL data?',
      message:
        'This WIPES EVERY table — demo data AND anything real that is still there: ' +
        'habits, completions, goals, progress, journal entries, streak, XP, achievements ' +
        'and challenges.\n\nThere is NO backup and NO undo — the app will be left empty. ' +
        'It also turns AdMob banners back on.',
      confirm: 'Wipe everything',
      onConfirm: () => void clearDemo(),
    });

  // N-9.2: loading demo data deletes every real row first, no backup.
  const askLoadDemo = (locale: DemoLocale | null) =>
    confirmDanger({
      icon: 'warning-outline',
      title: 'Delete ALL your data and load demo?',
      message:
        'Loading the marketing demo FIRST DELETES everything currently in the app: ' +
        'habits, completions, goals, progress, journal entries, streak, XP, achievements ' +
        'and challenges.\n\nThere is NO backup and NO undo. Turning demo mode off later ' +
        'does NOT bring your data back — it only empties the app again.\n\n' +
        'Only continue on a device with no real data you care about.',
      confirm: 'Delete my data & load demo',
      onConfirm: () => void loadDemo(locale),
    });

  const reloadData = () =>
    Promise.all([
      habitActions.loadHabits(),
      goalActions.loadGoals(),
      gratitudeActions.forceRefresh(),
      refreshAchievements(),
    ]);

  const loadDemo = async (seedLocale: DemoLocale | null) => {
    setLoadingDemo(true);
    try {
      const { loadMarketingDemoData } =
        await import('@/src/services/marketingDemoDataService');
      const appLanguage = getCurrentLanguage();
      const locale =
        seedLocale ??
        (appLanguage === 'de' || appLanguage === 'es' ? appLanguage : 'en');
      const loaded = await loadMarketingDemoData(locale);
      await reloadData();
      setDemoMode(true);
      done(
        `${loaded.locale.toUpperCase()} marketing demo loaded: ${loaded.habits} habits, ${loaded.goals} goals, ${loaded.journalEntries} journal entries, and ${loaded.achievements} achievements.`
      );
    } catch (error) {
      console.error('Failed to load marketing demo data:', error);
      failed('Failed to load marketing demo data. Please try again.');
    } finally {
      setLoadingDemo(false);
    }
  };

  const clearDemo = async () => {
    setClearingDemo(true);
    try {
      const { clearMarketingDemoData } =
        await import('@/src/services/marketingDemoDataService');
      await clearMarketingDemoData();
      await reloadData();
      setDemoMode(false);
      done(
        'Marketing demo data cleared. The app is back to an empty clean state.'
      );
    } catch (error) {
      console.error('Failed to clear marketing demo data:', error);
      failed('Failed to clear marketing demo data. Please try again.');
    } finally {
      setClearingDemo(false);
    }
  };

  const disableDemoMode = async () => {
    try {
      await setMarketingDemoModeEnabled(false);
      setDemoMode(false);
      done('Marketing demo mode disabled. AdMob banners will show again.');
    } catch (error) {
      console.error('Failed to disable marketing demo mode:', error);
      failed('Failed to disable marketing demo mode. Please try again.');
    }
  };

  const showCrashStatus = async () => {
    try {
      const { CrashReportingService } =
        await import('@/src/services/crashReportingService');
      const status = await CrashReportingService.getStatus();
      done(describeCrashStatus(status, isDevelopmentSession()));
    } catch (error) {
      console.error('Failed to read the Crashlytics status:', error);
      failed('Failed to read the Crashlytics status.');
    }
  };

  const recordHandledError = async () => {
    try {
      const { CrashReportingService } =
        await import('@/src/services/crashReportingService');
      CrashReportingService.recordError(
        new Error('Crash test: handled error'),
        'crash_test_handled'
      );
      done(
        'Handled error recorded. It shows up in Crashlytics as a non-fatal after the next launch.'
      );
    } catch (error) {
      console.error('Failed to record the handled test error:', error);
      failed('Failed to record the handled test error.');
    }
  };

  const forceCrash = async () => {
    try {
      const { CrashReportingService } =
        await import('@/src/services/crashReportingService');
      // Let the sheet close first, so the app dies from a clean screen.
      setTimeout(() => CrashReportingService.testCrash(), 400);
    } catch (error) {
      console.error('Failed to force the test crash:', error);
    }
  };

  return (
    <>
      {DESIGN_LAB && (
        <>
          <SectionTitle text="Design Lab" />
          <Group>
            <Row
              icon="color-palette-outline"
              color={c.primary}
              title="Test design"
              description="Playground for the new look. Mock data only — nothing here touches your habits, XP or settings."
              onPress={() => router.push('/design-lab' as any)}
            />
          </Group>
        </>
      )}

      {__DEV__ && (
        <>
          <SectionTitle text="Challenge moments (developer)" />
          <Group>
            {DEV_CHALLENGE_MOMENTS.map((item, i) => (
              <React.Fragment key={item.id}>
                {i > 0 && <RowDivider />}
                <Row
                  icon="flag-outline"
                  color={c.primary}
                  title={item.label}
                  onPress={() => {
                    void playDevChallengeMoment(item.id).then(played => {
                      if (!played)
                        showResult(
                          'No challenge this month',
                          'The moments are built from the current challenge.'
                        );
                    });
                  }}
                />
              </React.Fragment>
            ))}
          </Group>
        </>
      )}

      {CRASH_TEST && (
        <>
          <SectionTitle text="Crash test (developer)" />
          <Group>
            <Row
              icon="pulse-outline"
              color={c.primary}
              title="Show Crashlytics status"
              description="Whether collection was ON when the app launched, and whether a forced crash can be expected to arrive. Do this first."
              onPress={() => void showCrashStatus()}
            />
            <RowDivider />
            <Row
              icon="warning-outline"
              color={c.flame}
              title="Record a handled error"
              description="Sends a harmless non-fatal test error. The app keeps running."
              onPress={() => void recordHandledError()}
            />
            <RowDivider />
            <Row
              icon="skull-outline"
              color={c.danger}
              title="Force a crash"
              description="Kills the app on purpose. Open it again afterwards; the report reaches Firebase within a few minutes. Launch from the home screen, not from Xcode."
              onPress={askCrash}
            />
          </Group>
        </>
      )}

      {MARKETING_DEMO && (
        <>
          <SectionTitle text="Marketing Demo" />
          <Group>
            <Row
              icon="sparkles-outline"
              color={c.primary}
              title={
                demoMode
                  ? 'Reload Marketing Demo Data'
                  : 'Load Marketing Demo Data'
              }
              description="Uses the current app language for screenshot-ready habits, goals, journal entries, XP, achievements, and Smart Make-up history."
              busy={loadingDemo}
              onPress={() => askLoadDemo(null)}
            />
            <RowDivider />
            <Row
              icon="language-outline"
              color={c.primary}
              title="Load German Demo Data"
              description="Force-replaces habits, goals, journal entries, and challenge text with German screenshot data."
              busy={loadingDemo}
              onPress={() => askLoadDemo('de')}
            />
            <RowDivider />
            <Row
              icon="language-outline"
              color={c.primary}
              title="Load Spanish Demo Data"
              description="Force-replaces habits, goals, journal entries, and challenge text with Spanish screenshot data."
              busy={loadingDemo}
              onPress={() => askLoadDemo('es')}
            />
            <RowDivider />
            <Row
              icon="trash-outline"
              color={c.danger}
              title="Clear Marketing Demo Data"
              description="Removes the seeded demo habits, goals, journal entries, XP, achievements, and challenge data."
              busy={clearingDemo}
              onPress={askClearDemo}
            />
            {demoMode && (
              <>
                <RowDivider />
                <Row
                  icon="eye-outline"
                  color={c.flame}
                  title="Disable Marketing Demo Mode"
                  description="Keeps the demo data, but turns AdMob banners back on."
                  onPress={() => void disableDemoMode()}
                />
              </>
            )}
          </Group>
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  resultText: {
    marginTop: space.sm,
  },
  ok: {
    marginTop: space.lg,
    height: 50,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
