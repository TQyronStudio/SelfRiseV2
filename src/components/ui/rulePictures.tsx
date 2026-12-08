/**
 * The four still pictures of the rules (E22; from the Design Lab's
 * HowItWorksConcept / labHelp, kolo 47–48): the make-up week, the journal's
 * bonus road, the harmony days and the six chapters. Shared by the "How SelfRise
 * works" page and the help sheet, so a rule looks the same in both places.
 *
 * Decoration for a screen reader — the sentence carries the meaning; the caller
 * wraps the picture in a hidden view. Imports the ui parts by file (not the ui
 * index): help.tsx imports this file, and the index re-exports help.tsx.
 */
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Canvas, Circle, DashPathEffect, Path, Skia } from '@shopify/react-native-skia';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { fixed, radius, space, tier as tierTokens } from '@/src/design/tokens';
import { XP_MULTIPLIERS } from '@/src/constants/gamification';
import type { RuleId } from '@/src/constants/helpTopics';
import { LEVEL_TIERS } from '@/src/services/levels/levelsJourney';
import { cellLook } from '@/src/components/habits/detail/dayLook';
import type { DayKind } from '@/src/screens/habits/habitListLogic';
import { AppText, typeStyle } from './primitives';
import { SignatureIcon, SignatureName } from './SignatureIcon';

const PICTURES: Partial<Record<RuleId, () => React.ReactElement>> = {
  makeUp: () => <MakeUpWeek />,
  bonus: () => <BonusRoad />,
  harmony: () => <HarmonyDays />,
  chapters: () => <Chapters />,
};

/** The rule's picture, hidden from the screen reader — or nothing if it has none. */
export function RulePicture({ id, style }: { id: RuleId; style?: object }) {
  const picture = PICTURES[id];
  if (!picture) return null;
  return (
    <View
      style={style}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {picture()}
    </View>
  );
}

const WEEK_CELL = 28;
const WEEK_COLUMN = 32;
/** Room above the week for the arch. */
const ARCH_ROOM = 12;

/**
 * A Monday–Sunday week as the habit calendar draws it: Tuesday was an extra day,
 * so it made up for the missed Monday — a ↺ day joined by a dashed arch to the
 * ring of the day it saved.
 */
function MakeUpWeek() {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const color = c.habit.green;
  // A Monday (2026-11-16) and the six days after it.
  const days = Array.from({ length: 7 }, (_, i) =>
    new Date(2026, 10, 16 + i).toLocaleDateString(locale, { weekday: 'narrow' })
  );
  const kinds: DayKind[] = ['covered', 'makeup', 'done', 'none', 'done', 'none', 'none'];
  const [width, setWidth] = React.useState(0);
  const gap = width > 0 ? (width - 7 * WEEK_COLUMN) / 6 : 0;
  const centerX = (i: number) => i * (WEEK_COLUMN + gap) + WEEK_COLUMN / 2;
  const arch = useMemo(() => {
    if (width === 0) return null;
    const top = ARCH_ROOM;
    const path = Skia.Path.Make();
    path.moveTo(centerX(1), top);
    path.quadTo((centerX(0) + centerX(1)) / 2, top - 10, centerX(0), top);
    return path;
    // centerX depends on width only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <View style={[styles.week, { marginTop: ARCH_ROOM }]}>
        {days.map((day, i) => {
          const cell = cellLook(kinds[i]!, c, color);
          return (
            <View key={i} style={styles.weekDay}>
              <View
                style={[
                  styles.weekDot,
                  {
                    backgroundColor: kinds[i] === 'none' ? c.track : cell.bg,
                    borderColor: cell.border,
                    borderWidth: cell.border !== 'transparent' ? 2.5 : 0,
                  },
                ]}
              >
                {cell.icon && <Ionicons name={cell.icon} size={WEEK_CELL * 0.42} color={cell.fg} />}
              </View>
              <AppText variant="caption" tone="faint" style={styles.weekLabel}>
                {day}
              </AppText>
            </View>
          );
        })}
      </View>
      {arch && (
        <Canvas style={[StyleSheet.absoluteFill, styles.archCanvas]} pointerEvents="none">
          <Path path={arch} style="stroke" strokeWidth={2} strokeCap="round" color={color}>
            <DashPathEffect intervals={[4, 4]} />
          </Path>
          <Circle cx={centerX(0)} cy={ARCH_ROOM} r={2.5} color={color} />
        </Canvas>
      )}
    </View>
  );
}
/** Thirteen entries of a day: three keep the streak, 4 / 8 / 13 add the bonus. */
function BonusRoad() {
  const { c } = useDesign();
  const marks: Record<number, SignatureName> = { 4: 'star', 8: 'flame', 13: 'crown' };
  return (
    <View style={styles.road}>
      {Array.from({ length: 13 }, (_, i) => {
        const position = i + 1;
        const mark = marks[position];
        return (
          <View key={position} style={styles.roadStop}>
            {mark ? (
              <SignatureIcon name={mark} size={18} />
            ) : (
              <View
                style={[styles.roadDot, { backgroundColor: position <= 3 ? c.primary : c.track }]}
              />
            )}
          </View>
        );
      })}
    </View>
  );
}

/** The harmony days in a row — the same gold segments as the level panel. */
function HarmonyDays() {
  return (
    <View style={styles.segments}>
      {Array.from({ length: XP_MULTIPLIERS.HARMONY_STREAK_DAYS_REQUIRED }, (_, i) => (
        <LinearGradient
          key={i}
          colors={fixed.gold}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.segment}
        />
      ))}
    </View>
  );
}

/** The six chapters as the levels journey draws them, each as long as its levels. */
function Chapters() {
  const { mode } = useDesign();
  const { t } = useI18n();
  const ends = [LEVEL_TIERS[0]!, LEVEL_TIERS[LEVEL_TIERS.length - 1]!];
  return (
    <View>
      <View style={styles.strip}>
        {LEVEL_TIERS.map(part => (
          <LinearGradient
            key={part.id}
            colors={tierTokens[part.id].fill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.stripPart, { flex: part.to - part.from + 1 }]}
          />
        ))}
      </View>
      <View style={styles.stripLabels}>
        {ends.map(part => (
          <Text
            key={part.id}
            maxFontSizeMultiplier={1.3}
            style={typeStyle('caption', tierTokens[part.id].text[mode])}
          >
            {t(`gamification.levels.overview.rarity.${part.id}`)}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  weekDay: { alignItems: 'center', width: WEEK_COLUMN },
  weekDot: {
    width: WEEK_CELL,
    height: WEEK_CELL,
    borderRadius: WEEK_CELL / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekLabel: { marginTop: 2 },
  archCanvas: { overflow: 'visible' },
  road: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  roadStop: { width: 18, height: 22, alignItems: 'center', justifyContent: 'center' },
  roadDot: { width: 8, height: 8, borderRadius: radius.pill },
  segments: { flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 6, borderRadius: radius.pill },
  strip: { flexDirection: 'row', gap: 3 },
  stripPart: { height: 8, borderRadius: radius.pill },
  stripLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xs },
});
