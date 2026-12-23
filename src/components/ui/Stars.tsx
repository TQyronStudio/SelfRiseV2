/**
 * Stars — five stars, `count` of them filled (the monthly challenge's star level
 * per category). Moved from the Design Lab's ChallengeDetailConcept in migration
 * E2. Read as one element: "3 of 5 stars".
 */
import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';

export function Stars({ count, size = 14 }: { count: number; size?: number }) {
  const { c } = useDesign();
  const { t } = useI18n();
  return (
    <View
      style={{ flexDirection: 'row' }}
      accessible
      // "3 of 5 stars" — "3 / 5" was read as "3 slash 5" (E32 audit)
      accessibilityLabel={t('monthlyChallenge.starsLabel', { count })}
    >
      {[1, 2, 3, 4, 5].map(i => (
        <Ionicons
          key={i}
          name={i <= count ? 'star' : 'star-outline'}
          size={size}
          color={i <= count ? c.reward : c.textFaint}
          style={{ marginLeft: i === 1 ? 0 : 2 }}
        />
      ))}
    </View>
  );
}
