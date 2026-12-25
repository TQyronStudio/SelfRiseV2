/**
 * Home: the four quick actions as one low bar (migration E11b; a bar since 11.6b). Right
 * above it stands the row of today's habits: tiles with circles to check off. So the
 * actions are neither tiles nor circles — the two rows must not be mistaken for each other.
 * Each one opens the right sheet in its tab through the same `?quickAction=…` links as
 * before — the target tabs listen for them (habits, journal ×2, goals).
 *
 * Four in a row while every label's widest word fits its quarter; otherwise two by two
 * (the largest system text on a small phone, E27) — hidden probes measure the words,
 * `quickTileColumns` decides. A word is never broken between letters.
 */
import React, { useState } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { radius, space, type } from '@/src/design/tokens';
import { AppText, PressableScale, TextProbe, typeStyle } from '@/src/components/ui';
import { longestSegment, quickTileColumns } from '@/src/components/ui/wordFitLogic';

/** Two points more and "Neue Routine" no longer fits on one line of the smallest iPhone. */
const ACTION_PADDING = 2;
const BORDER = 1;

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function QuickActions() {
  const { c } = useDesign();
  const { t } = useI18n();
  const router = useRouter();
  const actions: { icon: IconName; label: string; tint: string; href: string }[] = [
    {
      icon: 'add-circle',
      label: t('home.quickActions.addHabit'),
      tint: c.primary,
      href: '/(tabs)/habits?quickAction=addHabit',
    },
    {
      icon: 'heart',
      label: t('home.quickActions.gratitude'),
      tint: c.habit.pink,
      href: '/(tabs)/journal?quickAction=addGratitude',
    },
    {
      icon: 'sparkles',
      label: t('home.quickActions.selfPraise'),
      tint: c.successText,
      href: '/(tabs)/journal?quickAction=addSelfPraise',
    },
    {
      icon: 'flag',
      label: t('home.quickActions.addGoal'),
      tint: c.flame,
      href: '/(tabs)/goals?quickAction=addGoal',
    },
  ];

  const [barWidth, setBarWidth] = useState(0);
  const rowWidth = Math.max(0, barWidth - 2 * BORDER);
  // The widest word of each label at the current text size, kept per action: a new
  // language or text size replaces a width only once it is measured, so the
  // layout never falls back to four in a row in between (E27 review).
  const [wordWidths, setWordWidths] = useState<(number | undefined)[]>([]);
  const words = actions.map(action => longestSegment(action.label));
  const measured = actions.every((_, i) => wordWidths[i] !== undefined);
  const columns = quickTileColumns({
    rowWidth,
    gap: 0,
    tilePadding: 2 * ACTION_PADDING,
    maxWordWidth: measured ? Math.max(...wordWidths.map(w => w ?? 0)) : 0,
  });
  // Four share the row; two by two get an exact half (not flex + flexBasis —
  // Fabric left such tiles at zero width, E27).
  const size: ViewStyle = columns === 2 ? { width: rowWidth / 2 } : styles.quarter;

  return (
    <View
      style={[
        styles.bar,
        columns === 2 && styles.grid,
        { backgroundColor: c.surface, borderColor: c.border, boxShadow: c.shadow },
      ]}
      onLayout={e => setBarWidth(e.nativeEvent.layout.width)}
    >
      {actions.map(action => (
        <PressableScale
          key={action.href}
          onPress={() => router.push(action.href as never)}
          accessibilityLabel={action.label}
          accessibilityRole="button"
          pressScale={0.94}
          style={[styles.action, size]}
        >
          <Ionicons name={action.icon} size={22} color={action.tint} />
          <AppText variant="caption" numberOfLines={2} wordFit style={styles.label}>
            {action.label}
          </AppText>
        </PressableScale>
      ))}
      {words.map((word, i) => (
        <TextProbe
          key={`probe-${actions[i]?.href ?? i}`}
          text={word}
          style={typeStyle('caption', c.text)}
          maxScale={type.caption.maxScale}
          onWidth={width =>
            setWordWidths(prev => {
              if (prev[i] === width) return prev;
              const next = [...prev];
              next[i] = width;
              return next;
            })
          }
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    marginTop: space.lg,
    borderRadius: radius.md + 4,
    borderWidth: BORDER,
  },
  action: {
    alignItems: 'center',
    paddingVertical: space.md,
    paddingHorizontal: ACTION_PADDING,
  },
  label: {
    marginTop: 6,
    textAlign: 'center',
  },
  quarter: {
    flex: 1,
  },
  grid: {
    flexWrap: 'wrap',
  },
});
