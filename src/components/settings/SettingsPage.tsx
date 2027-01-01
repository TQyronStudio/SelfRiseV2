/**
 * Settings (migration E20b, from the Design Lab's SettingsConcept): everything
 * the old screen did, in fewer rows —
 *   - Reminders (NotificationSettings: the banner, a switch and a time per row);
 *   - Appearance: three small screens in each theme's real colours;
 *   - Language: one segmented row (switches the app at runtime);
 *   - Feedback: haptics, sounds (at the big moments only, L-6) and the opt-in
 *     check sound;
 *   - Tutorial: How SelfRise works, Restart tutorial (with a confirmation);
 *   - Privacy: the policy (in-app browser, the system browser as fallback) and
 *     the consent form — only where the law asks for it (isPrivacyOptionsRequired);
 *   - the version at the very bottom, for support;
 *   - developer tools below, never in a store build (DevSettings).
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated as RNAnimated,
  DeviceEventEmitter,
  Linking,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/contexts/ThemeContext';
import { useTutorial } from '@/src/contexts/TutorialContext';
import { useI18n } from '@/src/hooks/useI18n';
import {
  DesignMode,
  fonts,
  palettes,
  radius,
  space,
} from '@/src/design/tokens';
import { contentColumn } from '@/src/utils/layout';
import { changeLanguage, getCurrentLanguage } from '@/src/utils/i18n';
import {
  HAPTICS_CHANGED_EVENT,
  isHapticsEnabled,
  setHapticsEnabled,
} from '@/src/services/hapticsService';
import {
  feel,
  CHECK_SOUND_CHANGED_EVENT,
  isCheckSoundEnabled,
  isSoundsEnabled,
  setCheckSoundEnabled,
  setSoundsEnabled,
  SOUNDS_CHANGED_EVENT,
} from '@/src/services/feelService';
import { awaitConsentComplete } from '@/src/services/startup';
import {
  isPrivacyOptionsRequired,
  showPrivacyOptionsForm,
} from '@/src/services/adConsentService';
import { PRIVACY_POLICY_URL } from '@/src/constants/legal';
import {
  AppText,
  ConfirmSheet,
  IntroProvider,
  PageEdge,
  PressableScale,
  Rise,
  ScrollCard,
  ScrollFrameProvider,
  TopRow,
  useIntro,
  usePageScrollFrame,
  useScrollToTopOnReselect,
  useProblemNote,
} from '@/src/components/ui';
import { NotificationSettings } from './NotificationSettings';
import { DevSettings, hasDevSettings } from './DevSettings';
import {
  Group,
  Row,
  RowDivider,
  SectionTitle,
  SettingsSwitch,
  SheetHost,
} from './settingsParts';

type ThemePref = 'light' | 'dark' | 'system';
type Lang = 'en' | 'de' | 'es';

const SCREEN_PADDING = space.xl;

export function SettingsPage({ bottomInset }: { bottomInset: number }) {
  return (
    <IntroProvider kind="settle" playKey={0}>
      <SettingsContent bottomInset={bottomInset} />
    </IntroProvider>
  );
}

function SettingsContent({ bottomInset }: { bottomInset: number }) {
  const { t } = useI18n();
  const { design, themeMode, setThemeMode } = useTheme();
  const { c } = design;
  const { timeline } = useIntro();
  const { showProblem } = useProblemNote();
  const { frame, onScroll, onLayout } = usePageScrollFrame(bottomInset, true);
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTopOnReselect(scrollRef);
  const {
    actions: { restartTutorial, clearCrashData },
  } = useTutorial();

  const [language, setLanguage] = useState<string>(getCurrentLanguage());
  const [haptics, setHaptics] = useState(isHapticsEnabled());
  const [sounds, setSounds] = useState(isSoundsEnabled());
  const [checkSound, setCheckSound] = useState(isCheckSoundEnabled());
  const [privacyOptions, setPrivacyOptions] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Consent info is only fresh after the startup consent step, so ask once the
  // privacy windows are answered (on a first launch that is after the intro). Outside regions that require the entry point the form
  // would not open — the row stays hidden there.
  useEffect(() => {
    let cancelled = false;
    awaitConsentComplete()
      .then(isPrivacyOptionsRequired)
      .then(required => {
        if (!cancelled) setPrivacyOptions(required);
      })
      .catch(error =>
        console.warn('Failed to check privacy options requirement:', error)
      );
    return () => {
      cancelled = true;
    };
  }, []);

  // The switches follow changes made elsewhere (the onboarding, for example).
  useEffect(() => {
    const subs = [
      DeviceEventEmitter.addListener(HAPTICS_CHANGED_EVENT, (value: boolean) =>
        setHaptics(value)
      ),
      DeviceEventEmitter.addListener(SOUNDS_CHANGED_EVENT, (value: boolean) =>
        setSounds(value)
      ),
      DeviceEventEmitter.addListener(
        CHECK_SOUND_CHANGED_EVENT,
        (value: boolean) => setCheckSound(value)
      ),
    ];
    return () => subs.forEach(sub => sub.remove());
  }, []);

  const section = (i: number) =>
    timeline.sections[Math.min(i, timeline.sections.length - 1)] ??
    timeline.hero;

  const onHaptics = (next: boolean) => {
    setHaptics(next);
    void setHapticsEnabled(next).then(() => {
      if (next) feel('tap'); // the first tap you feel again
    });
  };

  const onSounds = (next: boolean) => {
    setSounds(next);
    void setSoundsEnabled(next);
    feel('tap');
  };

  const onCheckSound = (next: boolean) => {
    setCheckSound(next);
    void setCheckSoundEnabled(next);
    feel(next ? 'check' : 'tap'); // switched on: hear what a check will sound like
  };

  const onLanguage = async (next: Lang) => {
    if (next === language) return;
    try {
      await changeLanguage(next);
      setLanguage(next);
    } catch (error) {
      console.error('Failed to change language:', error);
    }
  };

  const restart = async () => {
    setResetting(true);
    try {
      // No success note on purpose: restartTutorial() goes to the tabs and opens
      // the onboarding — that IS the confirmation (technical-guides:Tutorial.md).
      await restartTutorial();
      await clearCrashData();
    } catch (error) {
      console.error('Failed to restart tutorial:', error);
      showProblem({
        message: t('settings.tutorialResetFailed'),
        retry: () => void restart(),
      });
    } finally {
      setResetting(false);
    }
  };

  // In-app browser sheet, so the user stays in SelfRise; the system browser is
  // only the fallback if the sheet cannot open.
  const openPrivacyPolicy = async () => {
    try {
      const WebBrowser =
        require('expo-web-browser') as typeof import('expo-web-browser');
      await WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL);
    } catch (error) {
      console.warn(
        'In-app browser unavailable, opening the system browser:',
        error
      );
      Linking.openURL(PRIVACY_POLICY_URL).catch(linkError =>
        console.error('Failed to open the privacy policy:', linkError)
      );
    }
  };

  const version = Constants.expoConfig?.version ?? '';

  return (
    <View style={[styles.flex, { backgroundColor: c.canvas }]}>
      {/* The rows' sheets open over the whole page (SheetHost). */}
      <SheetHost>
        <TopRow />
        <View style={styles.page}>
          <ScrollFrameProvider value={frame}>
            <RNAnimated.ScrollView
              ref={scrollRef}
              style={styles.flex}
              onLayout={onLayout}
              onScroll={onScroll}
              scrollEventThrottle={16}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                contentColumn,
                {
                  paddingHorizontal: SCREEN_PADDING,
                  paddingBottom: bottomInset + space.xxl,
                },
              ]}
            >
              <Rise window={timeline.header}>
                <AppText variant="display" style={styles.title}>
                  {t('settings.title')}
                </AppText>
                <AppText
                  variant="body"
                  tone="muted"
                  italic
                  style={styles.subline}
                >
                  {t('settings.subline')}
                </AppText>
              </Rise>

              {/* Reminders */}
              <ScrollCard>
                <Rise window={section(0)}>
                  <SectionTitle text={t('settings.notifications')} />
                  <NotificationSettings bottomInset={bottomInset} />
                </Rise>
              </ScrollCard>

              {/* Appearance */}
              <ScrollCard>
                <Rise window={section(1)}>
                  <SectionTitle text={t('settings.appearance')} />
                  <View style={styles.themes}>
                    {(
                      [
                        ['light', t('settings.lightMode')],
                        ['dark', t('settings.darkMode')],
                        ['system', t('settings.systemAuto')],
                      ] as const
                    ).map(([pref, label]) => (
                      <ThemeTile
                        key={pref}
                        pref={pref}
                        label={label}
                        selected={themeMode === pref}
                        onPress={() => void setThemeMode(pref)}
                      />
                    ))}
                  </View>
                </Rise>
              </ScrollCard>

              {/* Language */}
              <ScrollCard>
                <Rise window={section(2)}>
                  <SectionTitle text={t('settings.language')} />
                  <View style={[styles.segment, { backgroundColor: c.track }]}>
                    {(
                      [
                        ['en', t('settings.languageEnglish')],
                        ['de', t('settings.languageGerman')],
                        ['es', t('settings.languageSpanish')],
                      ] as const
                    ).map(([key, label]) => {
                      const on = key === language;
                      return (
                        <PressableScale
                          key={key}
                          pressScale={0.96}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: on }}
                          accessibilityLabel={label}
                          onPress={() => void onLanguage(key)}
                          style={[
                            styles.segmentItem,
                            on && { backgroundColor: c.surface },
                          ]}
                        >
                          <AppText
                            variant="label"
                            style={{
                              fontFamily: fonts.semibold,
                              color: on ? c.text : c.textMuted,
                            }}
                          >
                            {label}
                          </AppText>
                        </PressableScale>
                      );
                    })}
                  </View>
                </Rise>
              </ScrollCard>

              {/* Feedback + tutorial */}
              <ScrollCard>
                <Rise window={section(3)}>
                  <SectionTitle text={t('settings.feedback')} />
                  <Group>
                    <Row
                      icon="pulse-outline"
                      color={c.primary}
                      title={t('settings.hapticFeedback')}
                      description={t('settings.hapticFeedbackDescription')}
                      trailing={
                        <SettingsSwitch
                          value={haptics}
                          label={t('settings.hapticFeedback')}
                          onChange={onHaptics}
                        />
                      }
                    />
                    <RowDivider />
                    {/* Sounds at the big moments only (L-6). */}
                    <Row
                      icon="musical-notes-outline"
                      color={c.habit.purple}
                      title={t('settings.sounds')}
                      description={t('settings.soundsDescription')}
                      trailing={
                        <SettingsSwitch
                          value={sounds}
                          label={t('settings.sounds')}
                          onChange={onSounds}
                        />
                      }
                    />
                    <RowDivider />
                    {/* The approved exception to "daily actions are silent": opt-in. */}
                    <Row
                      icon="checkmark-circle-outline"
                      color={c.habit.green}
                      title={t('settings.checkSound')}
                      description={t('settings.checkSoundDescription')}
                      trailing={
                        <SettingsSwitch
                          value={sounds && checkSound}
                          disabled={!sounds}
                          label={t('settings.checkSound')}
                          onChange={onCheckSound}
                        />
                      }
                    />
                  </Group>

                  <SectionTitle text={t('settings.tutorial')} />
                  <Group>
                    {/* Optional depth: onboarding stays short; whoever wants the
                      whole picture reads it here. */}
                    <Row
                      icon="compass-outline"
                      color={c.habit.teal}
                      title={t('settings.howItWorks')}
                      description={t('settings.howItWorksDescription')}
                      onPress={() => router.push('/how-it-works' as any)}
                    />
                    <RowDivider />
                    <Row
                      icon="refresh-outline"
                      color={c.habit.green}
                      title={t('settings.tutorialReset')}
                      description={t('settings.tutorialResetDescription')}
                      busy={resetting}
                      onPress={() => setConfirmReset(true)}
                    />
                  </Group>
                </Rise>
              </ScrollCard>

              {/* Privacy */}
              <ScrollCard>
                <Rise window={section(4)}>
                  <SectionTitle text={t('settings.privacy')} />
                  <Group>
                    <Row
                      icon="shield-checkmark-outline"
                      color={c.habit.blue}
                      title={t('settings.privacyPolicy')}
                      description={t('settings.privacyPolicyDescription')}
                      external
                      onPress={() => void openPrivacyPolicy()}
                    />
                    {privacyOptions && (
                      <>
                        <RowDivider />
                        <Row
                          icon="options-outline"
                          color={c.textMuted}
                          title={t('settings.privacySettings')}
                          description={t('settings.privacySettingsDescription')}
                          onPress={() => void showPrivacyOptionsForm()}
                        />
                      </>
                    )}
                  </Group>
                  <AppText
                    variant="caption"
                    tone="faint"
                    style={styles.version}
                  >
                    {`SelfRise · ${t('settings.version')} ${version}`}
                  </AppText>
                </Rise>
              </ScrollCard>

              {hasDevSettings() && <DevSettings bottomInset={bottomInset} />}
            </RNAnimated.ScrollView>
            <PageEdge />
          </ScrollFrameProvider>
        </View>
      </SheetHost>

      {confirmReset && (
        <ConfirmSheet
          title={t('settings.tutorialResetConfirmTitle')}
          message={t('settings.tutorialResetConfirmMessage')}
          confirm={t('settings.reset')}
          cancel={t('common.cancel')}
          icon="refresh"
          tone="primary"
          bottomInset={bottomInset}
          onClosed={() => setConfirmReset(false)}
          onConfirm={() => void restart()}
        />
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Theme tiles — a tiny screen in each theme's real colours
// ---------------------------------------------------------------------------

function MiniScreen({ theme }: { theme: DesignMode }) {
  const p = palettes[theme];
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: p.canvas }]}>
      <View
        style={[
          styles.miniCard,
          { backgroundColor: p.surface, borderColor: p.border },
        ]}
      >
        <View style={[styles.miniLine, { backgroundColor: p.text }]} />
        <View
          style={[styles.miniBar, { backgroundColor: p.primaryGradient[0] }]}
        />
      </View>
      <View
        style={[
          styles.miniCard,
          { backgroundColor: p.surface, borderColor: p.border, marginTop: 4 },
        ]}
      >
        <View style={[styles.miniLine, { backgroundColor: p.textFaint }]} />
      </View>
    </View>
  );
}

function ThemeTile({
  pref,
  label,
  selected,
  onPress,
}: {
  pref: ThemePref;
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { design } = useTheme();
  const { c } = design;
  return (
    <PressableScale
      onPress={onPress}
      pressScale={0.96}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={styles.themeTile}
    >
      <View
        style={[
          styles.themePreview,
          {
            borderColor: selected ? c.primary : c.border,
            borderWidth: selected ? 2 : 1,
          },
        ]}
      >
        {pref === 'system' ? (
          <>
            <MiniScreen theme="light" />
            <View style={styles.systemHalf}>
              <View style={styles.systemHalfInner}>
                <MiniScreen theme="dark" />
              </View>
            </View>
          </>
        ) : (
          <MiniScreen theme={pref} />
        )}
        {selected && (
          <View style={[styles.themeCheck, { backgroundColor: c.primary }]}>
            <Ionicons name="checkmark" size={12} color={c.onPrimary} />
          </View>
        )}
      </View>
      <AppText
        variant="caption"
        fit
        tone={selected ? 'text' : 'muted'}
        style={[
          styles.themeLabel,
          { fontFamily: selected ? fonts.semibold : fonts.medium },
        ]}
      >
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  page: {
    flex: 1,
    overflow: 'hidden',
  },
  title: {
    marginTop: space.sm,
  },
  subline: {
    marginTop: 2,
  },
  themes: {
    flexDirection: 'row',
    gap: space.md,
  },
  themeTile: {
    flex: 1,
  },
  themePreview: {
    height: 88,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  themeLabel: {
    marginTop: space.sm,
    textAlign: 'center',
  },
  miniCard: {
    marginHorizontal: 8,
    marginTop: 8,
    padding: 6,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  miniLine: {
    width: '60%',
    height: 3,
    borderRadius: 1.5,
  },
  miniBar: {
    width: '85%',
    height: 4,
    borderRadius: 2,
    marginTop: 4,
  },
  systemHalf: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: '50%',
    overflow: 'hidden',
  },
  // Twice as wide and pinned right: the dark screen lines up with the light one.
  systemHalfInner: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: '200%',
  },
  themeCheck: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segment: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    padding: 3,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: radius.pill,
  },
  version: {
    textAlign: 'center',
    marginTop: space.xl,
  },
});
