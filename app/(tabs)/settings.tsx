import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AdBanner } from '@/src/components/ads/AdBanner';
import { SettingsPage } from '@/src/components/settings/SettingsPage';
import { useDesign } from '@/src/contexts/ThemeContext';

/** Room kept at the bottom for the ad banner (as on the other tabs). */
const BANNER_ROOM = 60;

/** Settings (migration E20: the page is SettingsPage). */
export default function SettingsScreen() {
  const { c } = useDesign();
  return (
    <View style={[styles.container, { backgroundColor: c.canvas }]}>
      <SettingsPage bottomInset={BANNER_ROOM} />
      <View style={[styles.banner, { backgroundColor: c.canvas }]}>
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
    bottom: 0,
    left: 0,
    right: 0,
  },
});
