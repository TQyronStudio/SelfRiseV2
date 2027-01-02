import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AdBanner } from '@/src/components/ads/AdBanner';
import { MonthsPage } from '@/src/components/achievements/MonthsPage';
import { useDesign } from '@/src/contexts/ThemeContext';

/** Room kept at the bottom for the ad banner. */
const BANNER_ROOM = 60;

/**
 * "Your months" (MonthsPage): every stone of the monthly challenges, year by year. Opened from
 * the shelf in the Trophy Room; the ad banner keeps its place as on the other pages.
 */
export default function MonthsScreen() {
  const { c } = useDesign();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.container, { backgroundColor: c.canvas }]}>
      <MonthsPage
        topInset={insets.top}
        bottomInset={BANNER_ROOM + insets.bottom}
        onBack={() => router.back()}
      />
      <View
        style={[
          styles.banner,
          { bottom: insets.bottom, backgroundColor: c.canvas },
        ]}
      >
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
