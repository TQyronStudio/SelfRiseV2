/**
 * The welcome — the first thing a new user sees (E21, Design Lab 1:1).
 *
 * Language and look are PRESELECTED (language from the phone: resolveDeviceLanguage;
 * look: "System" on a first launch with no stored choice) and shown as two quiet
 * chips under the button. Nobody has to answer a question to start; whoever wants
 * another language or look taps a chip and the change applies at once.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PressableScale, typeStyle } from '@/src/components/ui';
import { fonts, radius, space, SPLASH_ICON_SIZE } from '@/src/design/tokens';
import { useI18n } from '@/src/hooks/useI18n';
import { THEME_STORAGE_KEY, ThemeMode, useTheme } from '@/src/contexts/ThemeContext';
import type { WelcomeChoice } from '@/src/contexts/TutorialContext';
import {
  GLASS,
  GLASS_LINE,
  NIGHT_INK,
  SkyButton,
  StepIn,
  WHITE_MUTED,
  skyStyles,
} from './sky';

const splashIcon = require('../../../assets/images/splash-icon.png');

type Lang = WelcomeChoice['language'];
const LANGS: Lang[] = ['en', 'de', 'es'];
const LANGUAGE_KEY: Record<Lang, string> = {
  en: 'settings.languageEnglish',
  de: 'settings.languageGerman',
  es: 'settings.languageSpanish',
};
const THEMES: ThemeMode[] = ['light', 'dark', 'system'];
const THEME_KEY: Record<ThemeMode, string> = {
  light: 'settings.lightMode',
  dark: 'settings.darkMode',
  system: 'settings.systemAuto',
};

const asLang = (value: string): Lang => (LANGS.includes(value as Lang) ? (value as Lang) : 'en');

export function WelcomeStep({
  isFirstLaunch,
  onContinue,
}: {
  isFirstLaunch: boolean;
  onContinue: (choice: WelcomeChoice) => void;
}) {
  const { t, currentLanguage, changeLanguage } = useI18n();
  const { themeMode, setThemeMode } = useTheme();
  const insets = useSafeAreaInsets();
  const [panel, setPanel] = useState<'language' | 'look' | null>(null);
  const language = asLang(currentLanguage);

  // What the welcome opened with — the funnel learns whether the user changed it.
  const initial = useRef<{ language: Lang; theme: ThemeMode }>({ language, theme: themeMode });

  // A first launch with no look ever chosen follows the phone. Never overrides a
  // stored choice (a kill on the welcome after picking "Dark" keeps "Dark").
  useEffect(() => {
    if (!isFirstLaunch) return;
    let cancelled = false;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then(stored => {
        if (cancelled || stored !== null) return;
        initial.current = { ...initial.current, theme: 'system' };
        void setThemeMode('system');
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // Once, on the first launch's welcome.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFirstLaunch]);

  const languageLabel = t(LANGUAGE_KEY[language]);
  const lookLabel = t(THEME_KEY[themeMode]);

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <View style={skyStyles.body}>
        <StepIn>
          <View style={{ alignItems: 'center' }}>
            <View style={styles.crystalGlow} />
            <Image
              source={splashIcon}
              style={styles.crystal}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={1.3}
              style={[typeStyle('display', '#FFFFFF'), skyStyles.center]}
            >
              {t('onboarding.welcome.title')}
            </Text>
            <Text
              maxFontSizeMultiplier={1.3}
              style={[typeStyle('title', '#FFFFFF', true), skyStyles.center, { marginTop: space.sm }]}
            >
              {t('onboarding.welcome.tagline')}
            </Text>
            <Text
              maxFontSizeMultiplier={1.3}
              style={[typeStyle('body', WHITE_MUTED), skyStyles.center, { marginTop: space.md }]}
            >
              {t('onboarding.welcome.promise')}
            </Text>
          </View>
        </StepIn>
      </View>

      <View style={[skyStyles.foot, { paddingBottom: insets.bottom + space.md }]}>
        {panel === 'language' && (
          <View style={styles.options}>
            {LANGS.map(key => (
              <OptionPill
                key={key}
                label={t(LANGUAGE_KEY[key])}
                on={key === language}
                onPress={() => {
                  setPanel(null);
                  if (key !== language) void changeLanguage(key);
                }}
              />
            ))}
          </View>
        )}
        {panel === 'look' && (
          <View style={styles.options}>
            {THEMES.map(key => (
              <OptionPill
                key={key}
                label={t(THEME_KEY[key])}
                on={key === themeMode}
                onPress={() => {
                  setPanel(null);
                  if (key !== themeMode) void setThemeMode(key);
                }}
              />
            ))}
          </View>
        )}
        <SkyButton
          label={t('onboarding.welcome.cta')}
          onPress={() =>
            onContinue({
              language,
              theme: themeMode,
              languageChanged: language !== initial.current.language,
              themeChanged: themeMode !== initial.current.theme,
            })
          }
        />
        <View style={styles.quietRow}>
          <QuietChip
            icon="globe-outline"
            label={languageLabel}
            a11y={t('onboarding.languageA11y', { value: languageLabel })}
            onPress={() => setPanel(p => (p === 'language' ? null : 'language'))}
          />
          <QuietChip
            icon="contrast-outline"
            label={lookLabel}
            a11y={t('onboarding.themeA11y', { value: lookLabel })}
            onPress={() => setPanel(p => (p === 'look' ? null : 'look'))}
          />
        </View>
      </View>
    </View>
  );
}

function QuietChip({
  icon,
  label,
  a11y,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  a11y: string;
  onPress: () => void;
}) {
  return (
    <PressableScale onPress={onPress} pressScale={0.95} accessibilityLabel={a11y} style={styles.quietChip}>
      <Ionicons name={icon} size={14} color={WHITE_MUTED} />
      <Text
        maxFontSizeMultiplier={1.3}
        numberOfLines={1}
        style={[typeStyle('caption', WHITE_MUTED), { marginLeft: 6 }]}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

function OptionPill({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      pressScale={0.95}
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      style={[styles.option, on && styles.optionOn]}
    >
      <Text
        maxFontSizeMultiplier={1.3}
        style={[typeStyle('label', on ? NIGHT_INK : '#FFFFFF'), { fontFamily: fonts.semibold }]}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  crystal: {
    width: SPLASH_ICON_SIZE * 0.62,
    height: SPLASH_ICON_SIZE * 0.62,
    marginBottom: space.md,
  },
  crystalGlow: {
    position: 'absolute',
    top: 10,
    width: 96,
    height: 96,
    borderRadius: 48,
    // Filled as strongly as the shadow is at the rim: alone it leaves a dark hole behind the
    // emblem, and any stronger the disc shows.
    backgroundColor: 'rgba(125, 227, 244, 0.22)',
    boxShadow: '0px 0px 70px 18px rgba(125, 227, 244, 0.4)',
  },
  quietRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: space.sm,
  },
  quietChip: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 36,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: GLASS,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space.sm,
  },
  option: {
    minHeight: 40,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    justifyContent: 'center',
    backgroundColor: GLASS,
    borderWidth: 1,
    borderColor: GLASS_LINE,
  },
  optionOn: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
});
