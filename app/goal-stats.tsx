import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AdBanner } from '@/src/components/ads/AdBanner';
import { GoalDetailPage } from '@/src/components/goals/detail/GoalDetailPage';
import { useDesign } from '@/src/contexts/ThemeContext';

/** Room kept at the bottom for the ad banner. */
const BANNER_ROOM = 60;

/**
 * One goal in detail (migration E15b: the page is GoalDetailPage — the ring,
 * the pace, "You vs. the plan", milestones, history). The route and its
 * `?goalId=` parameter stay.
 */
export default function GoalStatsScreen() {
  const { c } = useDesign();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  return (
    <View style={[styles.container, { backgroundColor: c.canvas }]}>
      <GoalDetailPage
        goalId={goalId ?? ''}
        topInset={insets.top}
        bottomInset={BANNER_ROOM + insets.bottom}
        onClose={() => router.back()}
      />
      {/* The page scrolls under the status bar: a strip keeps the clock readable. */}
      <View
        pointerEvents="none"
        style={[styles.statusStrip, { height: insets.top, backgroundColor: c.canvas }]}
      />
      <View style={[styles.banner, { bottom: insets.bottom, backgroundColor: c.canvas }]}>
        <AdBanner />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  banner: { position: 'absolute', left: 0, right: 0 },
  statusStrip: { position: 'absolute', top: 0, left: 0, right: 0 },
});
