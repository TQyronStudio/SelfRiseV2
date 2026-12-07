/**
 * "How SelfRise works" (migration E22a; from the Design Lab's HowItWorksConcept,
 * kolo 47, lab debt L-3) — the one page that explains what happens out of sight.
 *
 * - Only the hidden mechanics; what a screen shows is not repeated. Seven
 *   sections in the order a user meets them (RULE_SECTIONS in helpTopics.ts).
 * - Each rule is a short title and one or two plain sentences: the SAME
 *   `help.rules.*` texts a quiet "i" opens where the rule acts — one text, two
 *   places. Every number is the app's own constant passed in (ruleParams), so the
 *   page cannot drift from what the app pays.
 * - Four small, still pictures where a picture explains faster than a sentence
 *   (the make-up week, the bonus road, the harmony days, the six chapters). They
 *   are decoration for a screen reader — the sentence carries the meaning. The
 *   make-up week is drawn with the habit calendar's own day look (cellLook), so
 *   it shows exactly what the user will see.
 * - `?section=<id>` opens the page at that section (D-10: "All the rules" from a
 *   help sheet). It scrolls once the page has slid in; reduce motion: at once.
 * - No entrance per section: the page slides in, that is the motion.
 *
 * Opened from Settings, the end of onboarding and a help sheet's "All the rules".
 */
import React, { useMemo, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Canvas, Circle, DashPathEffect, Path, Skia } from '@shopify/react-native-skia';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { fixed, radius, space, tier as tierTokens } from '@/src/design/tokens';
import { XP_MULTIPLIERS } from '@/src/constants/gamification';
import { parseRuleSection, RULE_SECTIONS, RuleId, RuleSectionId } from '@/src/constants/helpTopics';
import { LEVEL_TIERS } from '@/src/services/levels/levelsJourney';
import { contentColumn } from '@/src/utils/layout';
import {
  AppText,
  Divider,
  IconBadge,
  PageTopBar,
  ruleParams,
  SignatureIcon,
  SignatureName,
  Surface,
  typeStyle,
} from '@/src/components/ui';
import { cellLook } from '@/src/components/habits/detail/HabitDetail';
import type { DayKind } from '@/src/screens/habits/habitListLogic';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

/** The page slides in this long before it scrolls to a linked section. */
const FOCUS_AFTER_MS = 320;

/** Pictures that explain a rule faster than its sentence. */
const PICTURES: Partial<Record<RuleId, () => React.ReactElement>> = {
  makeUp: () => <MakeUpWeek />,
  bonus: () => <BonusRoad />,
  harmony: () => <HarmonyDays />,
  chapters: () => <Chapters />,
};

export function HowItWorksScreen() {
  const { c } = useDesign();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const params = useLocalSearchParams<{ section?: string }>();
  const focus = parseRuleSection(params.section);
  const and = t('help.page.and');

  const look = useMemo<Record<RuleSectionId, { icon: IoniconName; color: string }>>(
    () => ({
      habits: { icon: 'checkmark-done', color: c.habit.green },
      journal: { icon: 'create-outline', color: c.habit.pink },
      goals: { icon: 'flag-outline', color: c.habit.orange },
      levels: { icon: 'ribbon-outline', color: c.rewardText },
      multiplier: { icon: 'flash', color: c.rewardText },
      challenge: { icon: 'calendar-outline', color: c.primary },
      trophies: { icon: 'trophy-outline', color: c.rewardText },
    }),
    [c]
  );

  const scrollRef = useRef<ScrollView>(null);
  const scrolled = useRef(false);
  const scrollTo = (y: number) => {
    if (scrolled.current) return;
    scrolled.current = true;
    // After the page has slid in: a scroll during the slide reads as a jump.
    setTimeout(
      () => scrollRef.current?.scrollTo({ y: Math.max(0, y - space.lg), animated: !reducedMotion }),
      reducedMotion ? 0 : FOCUS_AFTER_MS
    );
  };

  return (
    <View style={[styles.flex, { backgroundColor: c.canvas }]}>
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          contentColumn,
          styles.column,
          { paddingTop: insets.top, paddingBottom: insets.bottom + space.xxl },
        ]}
      >
        <PageTopBar onClose={() => router.back()} label={t('common.close')} />
        <View accessibilityRole="header">
          <AppText variant="display" style={styles.title}>
            {t('help.page.title')}
          </AppText>
        </View>
        <AppText variant="body" tone="muted" style={styles.intro}>
          {t('help.page.intro')}
        </AppText>

        {RULE_SECTIONS.map(section => (
          <View
            key={section.id}
            onLayout={e => {
              if (section.id === focus) scrollTo(e.nativeEvent.layout.y);
            }}
          >
            <Surface style={styles.section}>
              <View style={styles.sectionHead} accessibilityRole="header">
                <IconBadge icon={look[section.id].icon} color={look[section.id].color} size={36} />
                <AppText variant="titleSm" style={styles.sectionTitle}>
                  {t(`help.page.sections.${section.id}`)}
                </AppText>
              </View>
              {section.rules.map((id, i) => {
                const values = ruleParams(id, and);
                const picture = PICTURES[id];
                return (
                  <View key={id}>
                    {i > 0 && <Divider style={styles.divider} />}
                    <View style={i === 0 ? styles.firstRule : null}>
                      <AppText variant="bodyStrong">{t(`help.rules.${id}.title`, values)}</AppText>
                      <AppText variant="label" tone="muted" style={styles.ruleText}>
                        {t(`help.rules.${id}.text`, values)}
                      </AppText>
                      {picture && (
                        <View
                          style={styles.picture}
                          accessibilityElementsHidden
                          importantForAccessibility="no-hide-descendants"
                        >
                          {picture()}
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}
            </Surface>
          </View>
        ))}

        <AppText variant="caption" tone="faint" style={styles.footer}>
          {t('help.page.footer')}
        </AppText>
      </ScrollView>
      {/* Content scrolls under the status bar on the canvas, never behind the clock. */}
      <View
        pointerEvents="none"
        style={[styles.statusStrip, { height: insets.top, backgroundColor: c.canvas }]}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// The four pictures — still, small, in the app's own shapes
// ---------------------------------------------------------------------------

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
  flex: { flex: 1 },
  column: { paddingHorizontal: space.xl },
  title: { marginTop: space.sm },
  intro: { marginTop: space.sm, marginBottom: space.sm },
  section: { marginTop: space.lg },
  sectionHead: { flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { flex: 1, marginLeft: space.md },
  divider: { marginVertical: space.md },
  firstRule: { marginTop: space.md },
  ruleText: { marginTop: space.xs },
  picture: { marginTop: space.md },
  footer: { textAlign: 'center', marginTop: space.xl },
  statusStrip: { position: 'absolute', top: 0, left: 0, right: 0 },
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
  roadDot: { width: 8, height: 8, borderRadius: 4 },
  segments: { flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 6, borderRadius: 3 },
  strip: { flexDirection: 'row', gap: 3 },
  stripPart: { height: 8, borderRadius: radius.pill },
  stripLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xs },
});
