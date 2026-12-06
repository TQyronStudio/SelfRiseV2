import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AdBanner } from '@/src/components/ads/AdBanner';
import { TrophyRoomPage } from '@/src/components/achievements/TrophyRoomPage';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useOverlayCovered } from '@/src/components/ui';

/** Room kept at the bottom for the ad banner. */
const BANNER_ROOM = 60;

/**
 * The Trophy Room (migration E19: one room — TrophyRoomPage). Opened from Home
 * and from a trophy's quiet note; the ad banner keeps its place above the home
 * indicator.
 */
export default function AchievementsScreen() {
  const { c } = useDesign();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // A sheet's scrim covers the whole page: the strip must not stay light above it.
  const covered = useOverlayCovered();
  return (
    <View style={[styles.container, { backgroundColor: c.canvas }]}>
      <TrophyRoomPage
        topInset={insets.top}
        bottomInset={BANNER_ROOM + insets.bottom}
        onClose={() => router.back()}
      />
      {/* The room scrolls under the status bar: a strip keeps the clock readable. */}
      {!covered && (
        <View
          pointerEvents="none"
          style={[
            styles.statusStrip,
            { height: insets.top, backgroundColor: c.canvas },
          ]}
        />
      )}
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
  statusStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
