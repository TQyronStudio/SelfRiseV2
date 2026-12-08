/**
 * The database would not open (migration E22c; from the Design Lab's
 * systemScreens.tsx, kolo 49, lab debt L-4).
 *
 * Shown when SQLite cannot be initialised even after retries. The whole data
 * layer depends on it — continuing would cascade errors through every storage
 * call and risk silent data loss — so the app stops here and lets the user retry.
 *
 * - The first thing to know: nothing is lost (a green shield, the words of
 *   `errors.database.*`, which were already right and stay).
 * - "Try again" turns into "Trying again…" and the screen STAYS while it tries:
 *   on success the app appears, on failure the button is back. (Before, the
 *   screen vanished into a blank page during the retry.)
 * - Errors do not apologise and are never red alarms (P74).
 *
 * DRAWN BEFORE THE PROVIDERS: there is no ThemeContext yet, so nothing here may
 * call useDesign() (AppText, Divider…). Colours come from the system mode and the
 * tokens directly; the fonts only once they are loaded. i18n works: the
 * `src/config/i18n` import in app/_layout.tsx initialises it at import time.
 */
import React, { useCallback } from 'react';
import { AccessibilityInfo, StyleSheet, Text, TextStyle, useColorScheme, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useI18n } from '@/src/hooks/useI18n';
import { palettes, radius, space, type, TypeVariant } from '@/src/design/tokens';
import { IconBadge, PressableScale, typeStyle } from '@/src/components/ui/primitives';
import { useSingleTry } from './useSingleTry';

export function DatabaseErrorScreen({
  onRetry,
  fontsReady,
}: {
  /** Tries to open the database again; resolves when the try is over. */
  onRetry: () => Promise<void>;
  /** Before the fonts load, the system font (an unloaded family is an error on iOS). */
  fontsReady: boolean;
}) {
  const { t } = useI18n();
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const c = palettes[mode];

  const text = (variant: TypeVariant, color: string): TextStyle =>
    fontsReady
      ? typeStyle(variant, color)
      : { fontSize: type[variant].fontSize, lineHeight: type[variant].lineHeight, color };

  const announce = useCallback(
    () => AccessibilityInfo.announceForAccessibility(t('ui.retrying')),
    [t]
  );
  // Still here after the try = it failed: the button is back.
  const { trying, run: retry } = useSingleTry(onRetry, announce);

  const label = trying ? t('ui.retrying') : t('errors.database.retry');

  return (
    <View style={[styles.page, { backgroundColor: c.canvas }]}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <View style={styles.column}>
        <IconBadge icon="shield-checkmark-outline" color={c.successText} size={64} />
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={type.title.maxScale}
          style={[text('title', c.text), styles.centered, styles.title]}
        >
          {t('errors.database.title')}
        </Text>
        <Text
          maxFontSizeMultiplier={type.body.maxScale}
          style={[text('body', c.textMuted), styles.centered, styles.message]}
        >
          {t('errors.database.message')}
        </Text>
        <PressableScale
          onPress={retry}
          feel={null}
          accessibilityLabel={label}
          style={styles.button}
        >
          <LinearGradient
            colors={c.primaryGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[StyleSheet.absoluteFill, styles.buttonFill]}
          />
          <Text maxFontSizeMultiplier={type.bodyStrong.maxScale} style={text('bodyStrong', c.onPrimary)}>
            {label}
          </Text>
        </PressableScale>
        <Text
          maxFontSizeMultiplier={type.caption.maxScale}
          style={[text('caption', c.textFaint), styles.centered, styles.hint]}
        >
          {t('errors.database.hint')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  column: { width: '100%', maxWidth: 420, alignItems: 'center' },
  centered: { textAlign: 'center' },
  title: { marginTop: space.xl },
  message: { marginTop: space.sm },
  button: {
    alignSelf: 'stretch',
    minHeight: 52,
    marginTop: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  buttonFill: { borderRadius: radius.pill },
  hint: { marginTop: space.lg },
});
