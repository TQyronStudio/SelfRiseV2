import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AdBanner } from '@/src/components/ads/AdBanner';
import { SettingsPage } from '@/src/components/settings/SettingsPage';
import { useTabPageInsets } from '@/src/components/ui';
import { useDesign } from '@/src/contexts/ThemeContext';

/** Settings (migration E20: the page is SettingsPage). */
export default function SettingsScreen() {
  const { c } = useDesign();
  const { bar, bottomInset } = useTabPageInsets();
  return (
    <View style={[styles.container, { backgroundColor: c.canvas }]}>
      <SettingsPage bottomInset={bottomInset} />
      <View style={[styles.banner, { bottom: bar, backgroundColor: c.canvas }]}>
        <AdBanner />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  banner: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
});
