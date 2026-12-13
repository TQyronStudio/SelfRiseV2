/**
 * Home: the four quick actions (migration E11b, from the Design Lab's
 * HomeConcept). Each one opens the right sheet in its tab through the same
 * `?quickAction=…` links as before — the target tabs listen for them
 * (habits, journal ×2, goals). The old card's habit toggles moved into
 * Today's habits (TodayHabits.tsx).
 *
 * Four in a row while every label's widest word fits a tile; otherwise two by
 * two (the largest system text on a small phone, E27) — hidden probes measure
 * the words, `quickTileColumns` decides. A word is never broken between letters.
 */
import React, { useState } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { radius, space, type, withAlpha } from '@/src/design/tokens';
import { AppText, PressableScale, TextProbe, typeStyle } from '@/src/components/ui';
import { longestSegment, quickTileColumns } from '@/src/components/ui/wordFitLogic';

const TILE_PADDING = space.xs;
const TILE_BORDER = 1;

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function QuickActions() {
  const { c } = useDesign();
  const { t } = useI18n();
  const router = useRouter();
  const tiles: { icon: IconName; label: string; tint: string; background: string; href: string }[] = [
    {
      icon: 'add',
      label: t('home.quickActions.addHabit'),
      tint: c.primary,
      background: c.primarySoft,
      href: '/(tabs)/habits?quickAction=addHabit',
    },
    {
      icon: 'heart',
      label: t('home.quickActions.gratitude'),
      tint: c.habit.pink,
      background: withAlpha(c.habit.pink, 0.13),
      href: '/(tabs)/journal?quickAction=addGratitude',
    },
    {
      icon: 'sparkles',
      label: t('home.quickActions.selfPraise'),
      tint: c.successText,
      background: c.successSoft,
      href: '/(tabs)/journal?quickAction=addSelfPraise',
    },
    {
      icon: 'flag',
      label: t('home.quickActions.addGoal'),
      tint: c.flame,
      background: c.flameSoft,
      href: '/(tabs)/goals?quickAction=addGoal',
    },
  ];

  const [rowWidth, setRowWidth] = useState(0);
  // The widest word of each label at the current text size, kept per tile: a new
  // language or text size replaces a width only once it is measured, so the
  // layout never falls back to four in a row in between (E27 review).
  const [wordWidths, setWordWidths] = useState<(number | undefined)[]>([]);
  const words = tiles.map(tile => longestSegment(tile.label));
  const measured = tiles.every((_, i) => wordWidths[i] !== undefined);
  const columns = quickTileColumns({
    rowWidth,
    gap: space.md,
    // Padding and the 1 pt border on both sides.
    tilePadding: 2 * (TILE_PADDING + TILE_BORDER),
    maxWordWidth: measured ? Math.max(...wordWidths.map(w => w ?? 0)) : 0,
  });
  // Four share the row; two by two get an exact half (not flex + flexBasis —
  // Fabric left such tiles at zero width, E27).
  const tileSize: ViewStyle =
    columns === 2 ? { width: (rowWidth - space.md) / 2 } : styles.quarter;

  return (
    <View
      style={[styles.row, columns === 2 && styles.grid]}
      onLayout={e => setRowWidth(e.nativeEvent.layout.width)}
    >
      {tiles.map(tile => (
        <QuickTile
          key={tile.href}
          icon={tile.icon}
          label={tile.label}
          tint={tile.tint}
          background={tile.background}
          style={tileSize}
          onPress={() => router.push(tile.href as never)}
        />
      ))}
      {words.map((word, i) => (
        <TextProbe
          key={`probe-${tiles[i]?.href ?? i}`}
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

function QuickTile({
  icon,
  label,
  tint,
  background,
  style,
  onPress,
}: {
  icon: IconName;
  label: string;
  tint: string;
  background: string;
  /** The tile's share of the row (a quarter, or half in two by two). */
  style: ViewStyle;
  onPress: () => void;
}) {
  const { c } = useDesign();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityRole="button"
      pressScale={0.95}
      style={[
        styles.tile,
        style,
        { backgroundColor: c.surface, borderColor: c.border, boxShadow: c.shadow },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: background }]}>
        <Ionicons name={icon} size={20} color={tint} />
      </View>
      <AppText variant="caption" numberOfLines={2} wordFit style={styles.label}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: space.md,
    marginTop: space.lg,
  },
  tile: {
    alignItems: 'center',
    paddingVertical: space.lg,
    paddingHorizontal: TILE_PADDING,
    borderRadius: radius.md + 4,
    borderWidth: TILE_BORDER,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    marginTop: space.sm,
    textAlign: 'center',
  },
  quarter: {
    flex: 1,
  },
  grid: {
    flexWrap: 'wrap',
  },
});
