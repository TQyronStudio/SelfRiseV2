/**
 * A page that does not exist (migration E22c; from the Design Lab's
 * systemScreens.tsx, kolo 49).
 *
 * Before: "Oops! This screen does not exist." with a link styled as a link.
 * Now a calm page with the one way back that makes sense — today. It replaces
 * the route instead of pushing: there is nothing behind a missing page, so the
 * system back must not lead to it again.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { space } from '@/src/design/tokens';
import { AppText, IconBadge } from '@/src/components/ui/primitives';
import { PrimaryButton } from '@/src/components/ui/windowFrame';

export function NotFoundScreen() {
  const { c } = useDesign();
  const { t } = useI18n();
  return (
    <View style={[styles.page, { backgroundColor: c.canvas }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.column}>
        <IconBadge icon="compass-outline" color={c.primary} size={64} />
        <View accessibilityRole="header">
          <AppText variant="display" style={[styles.centered, styles.title]}>
            {t('errors.notFound.title')}
          </AppText>
        </View>
        <AppText variant="body" tone="muted" style={[styles.centered, styles.text]}>
          {t('errors.notFound.text')}
        </AppText>
        <View style={styles.button}>
          <PrimaryButton
            label={t('errors.notFound.button')}
            onPress={() => router.replace('/(tabs)' as never)}
          />
        </View>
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
  text: { marginTop: space.sm },
  button: { alignSelf: 'stretch', marginTop: space.xl },
});
