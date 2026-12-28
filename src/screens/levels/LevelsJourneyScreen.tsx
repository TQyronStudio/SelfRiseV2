/**
 * Levels overview as a journey (migration E9 step 4; from the Design Lab's
 * LevelsOverviewConcept, kolo 35). Opened from the level panel's "All levels".
 * Replaces the table of 100 look-alike rows (LevelsOverviewScreen, goes in E26).
 *
 * - The hero (JourneyHero.tsx): the user's crystal, alive; the rank, "Level 16 of 100", XP
 *   to the next level; the six crystals of the road, a tap shows each and opens its chapter
 *   in the list; the next milestone.
 * - Six chapters (the tiers). The user's chapter is in focus on a path: the
 *   level behind, their own level with the badge's gold ring, the levels ahead
 *   with the XP they need. Finished chapters are one line, chapters ahead show
 *   their milestone. A tap opens any chapter fully. Rules: levelsJourney.ts (tested).
 * - The page opens on the crystal and stays there: the hero says where the user is, and
 *   finished chapters are one line each, so their own is never far.
 * - A milestone names only the trophy the app really unlocks at that level
 *   (catalog, never a secret one).
 * - Gold belongs to what is reached: a milestone ahead has a quiet outline.
 * - Rows are plain views in a FlatList; nothing animates per row. They leave under a strip
 *   in the colour of the page, so none ever stands behind the close button.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useHabitsData } from '@/src/hooks/useHabitsData';
import { useI18n } from '@/src/hooks/useI18n';
import { useToday } from '@/src/hooks/useToday';
import { fixed, fonts, radius, space, tier as tierTokens, TierId, withAlpha } from '@/src/design/tokens';
import { getXPProgress, getXPRequiredForLevel } from '@/src/services/levelCalculation';
import { CORE_ACHIEVEMENTS } from '@/src/constants/achievementCatalog';
import { contentColumn } from '@/src/utils/layout';
import { AppText, LevelCrystal, PageTopBar, PageTopSpace, PressableScale, typeStyle } from '@/src/components/ui';
import { TOP_ROW_HEIGHT, TOP_ROW_OFFSET } from '@/src/components/ui/TopRow';
import { useShownXp } from '@/src/components/xp/XpDisplay';
import { doneToday, splitHabits } from '@/src/screens/habits/habitListLogic';
import {
  buildJourney,
  JourneyItem,
  MAX_LEVEL,
  nextMilestone,
  tierOf,
  wholeXp,
} from '@/src/services/levels/levelsJourney';
import { rankTitle } from '@/src/services/levels/rankTitle';
import { JourneyHero } from './JourneyHero';

/** Name key of the trophy a level unlocks — never a secret one. */
function trophyKeyAt(level: number): string | null {
  const trophy = CORE_ACHIEVEMENTS.find(
    a => a.condition.type === 'level' && a.condition.target === level && !a.isSecret
  );
  return trophy?.nameKey ?? null;
}

type ChapterItem = Extract<JourneyItem, { kind: 'chapter' }>;
type LevelItem = Extract<JourneyItem, { kind: 'level' }>;

const NODE = 30;
const NODE_BIG = 38;
const RAIL_COLUMN = 48;

export function LevelsJourneyScreen() {
  const { c } = useDesign();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const locale = t('common.locale');
  const fmt = useCallback((n: number) => new Intl.NumberFormat(locale).format(n), [locale]);

  // The XP the badge shows (moves when a wave of sparks has landed).
  const shownXp = useShownXp();
  const now = getXPProgress(Math.max(0, shownXp));
  const current = Math.max(1, now.currentLevel);
  const here = tierOf(current);
  const next = nextMilestone(current);
  const milestone = useMemo(
    () =>
      next === null
        ? { line: t('gamification.levels.journey.top'), toGo: null }
        : {
            line: t('gamification.levels.journey.nextMilestone', { level: next }),
            toGo: t('gamification.levels.journey.toGo', { count: next - current }),
          },
    [next, current, t]
  );

  // The day, counted as on Home: it is the light in the user's own crystal.
  const { habits, completions } = useHabitsData();
  const today = useToday();
  const day = useMemo(() => {
    const planned = splitHabits(habits, today).planned;
    const done = planned.filter(habit => doneToday(habit.id, completions, today)).length;
    return { share: planned.length > 0 ? done / planned.length : 0, done: planned.length > 0 && done === planned.length };
  }, [habits, completions, today]);

  // Their chapter starts from the level just behind them. With nothing before that it is simply
  // open: its arrow has to say so, and a tap has to close it.
  const [startsOpen] = useState(current - 1 <= here.from);
  // `byGem` = the one the hero opened by showing it; it closes when another one is looked at.
  const [{ open }, setChapters] = useState<{ open: ReadonlySet<TierId>; byGem: TierId | null }>(() => ({
    open: new Set(startsOpen ? [here.id] : []),
    byGem: null,
  }));
  const [focus, setFocus] = useState<TierId | null>(startsOpen ? null : here.id);
  const toggle = useCallback(
    (id: TierId) => {
      const wasFocus = id === focus;
      if (wasFocus) setFocus(null);
      setChapters(prev => {
        const next = new Set(prev.open);
        if (next.has(id) && !wasFocus) next.delete(id);
        else next.add(id);
        // Opened or closed by hand: it is theirs from now on.
        return { open: next, byGem: prev.byGem === id ? null : prev.byGem };
      });
    },
    [focus]
  );
  /** The chapter looked at in the hero is open in the list as well, until another one is. */
  const showInList = useCallback((id: TierId | null) => {
    setChapters(prev => {
      const next = new Set(prev.open);
      if (prev.byGem) next.delete(prev.byGem);
      const opens = id !== null && !next.has(id);
      if (opens) next.add(id);
      return { open: next, byGem: opens ? id : null };
    });
  }, []);
  const items = useMemo(() => buildJourney(current, open, focus), [current, open, focus]);

  // The crystal is drawn only while the page stands still with it on the screen.
  const focused = useIsFocused();
  const crystalAwake = useSharedValue(1);
  const [crystalEnd, setCrystalEnd] = useState(Number.MAX_SAFE_INTEGER);
  const page = useRef({ y: 0, dragging: false, gliding: false });
  const settle = useCallback(
    (patch: Partial<{ y: number; dragging: boolean; gliding: boolean }>) => {
      Object.assign(page.current, patch);
      const { y, dragging, gliding } = page.current;
      const awake = focused && !dragging && !gliding && y < crystalEnd ? 1 : 0;
      if (crystalAwake.value !== awake) crystalAwake.value = awake;
    },
    [focused, crystalEnd, crystalAwake]
  );
  useEffect(() => settle({}), [settle]);
  const toNext = t('gamification.progress.xpToLevel', { xp: fmt(wholeXp(0, now.xpToNextLevel).missing), level: current + 1 });
  const tierName = useCallback((id: TierId) => t(`gamification.levels.overview.rarity.${id}`), [t]);

  const header = (
    <View
      style={{ paddingTop: insets.top }}
      // A third of the crystal still under the clock is enough to keep it awake.
      onLayout={e => setCrystalEnd(e.nativeEvent.layout.height * 0.36)}
    >
      <PageTopSpace />
      <AppText variant="display" style={styles.title}>
        {t('gamification.levels.journey.title')}
      </AppText>

      <JourneyHero
        level={current}
        day={day.share}
        dayDone={day.done}
        toNext={toNext}
        milestone={milestone}
        running={crystalAwake}
        onPeek={showInList}
      />
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: c.canvas }]}>
      <FlatList
        data={items}
        keyExtractor={item => item.key}
        onScroll={e => settle({ y: e.nativeEvent.contentOffset.y })}
        scrollEventThrottle={64}
        onScrollBeginDrag={() => settle({ dragging: true })}
        onScrollEndDrag={() => settle({ dragging: false })}
        onMomentumScrollBegin={() => settle({ gliding: true })}
        onMomentumScrollEnd={() => settle({ gliding: false })}
        // iOS reports the end of a tap on the clock only here.
        onScrollToTop={() => settle({ gliding: false, y: 0 })}
        ListHeaderComponent={header}
        renderItem={({ item }) =>
          item.kind === 'chapter' ? (
            <ChapterRow item={item} name={tierName(item.tier.id)} onToggle={toggle} />
          ) : (
            <LevelRow item={item} fmt={fmt} />
          )
        }
        initialNumToRender={18}
        maxToRenderPerBatch={16}
        windowSize={7}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[contentColumn, styles.list, { paddingBottom: insets.bottom + space.xxl }]}
      />
      {/* The rows leave before they reach the close button and the clock. */}
      <View pointerEvents="none" style={styles.statusStrip}>
        <View style={{ height: insets.top + TOP_ROW_OFFSET + TOP_ROW_HEIGHT, backgroundColor: c.canvas }} />
        <LinearGradient colors={[c.canvas, withAlpha(c.canvas, 0)]} style={styles.stripEdge} />
      </View>
      <PageTopBar onClose={() => router.back()} label={t('common.close')} topInset={insets.top} />
    </View>
  );
}

const ChapterRow = React.memo(function ChapterRow({
  item,
  name,
  onToggle,
}: {
  item: ChapterItem;
  name: string;
  onToggle: (id: TierId) => void;
}) {
  const { c, mode } = useDesign();
  const { t } = useI18n();
  const look = tierTokens[item.tier.id];
  const status =
    item.state === 'done'
      ? t('gamification.levels.journey.allReached')
      : item.state === 'current'
        ? t('gamification.levels.journey.reached', { count: item.reached, size: item.size })
        : t('gamification.levels.journey.ahead');
  const range = t('gamification.levels.journey.range', { from: item.tier.from, to: item.tier.to });
  return (
    <PressableScale
      onPress={() => onToggle(item.tier.id)}
      pressScale={0.985}
      accessibilityLabel={`${name}. ${range}. ${status}`}
      accessibilityState={{ selected: item.open }}
      style={styles.chapter}
    >
      <View style={styles.chapterMark}>
        <LevelCrystal level={item.tier.to} size={40} unlit={item.state === 'ahead'} />
      </View>
      <View style={styles.flex}>
        <Text
          maxFontSizeMultiplier={1.4}
          numberOfLines={1}
          // Its colour is lit with its crystal: what is ahead is still quiet.
          style={typeStyle('titleSm', item.state === 'ahead' ? c.textMuted : look.text[mode])}
        >
          {name}
        </Text>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {`${range} · ${status}`}
        </AppText>
      </View>
      {item.state === 'done' && (
        <Ionicons name="checkmark-circle" size={20} color={look.text[mode]} style={styles.doneIcon} />
      )}
      <Ionicons name={item.open ? 'chevron-up' : 'chevron-down'} size={18} color={c.textFaint} />
    </PressableScale>
  );
});

const LevelRow = React.memo(function LevelRow({
  item,
  fmt,
}: {
  item: LevelItem;
  fmt: (n: number) => string;
}) {
  const { c, mode } = useDesign();
  const { t } = useI18n();
  const look = tierTokens[item.tier.id];
  const trophyKey = item.milestone ? trophyKeyAt(item.level) : null;
  const isCurrent = item.state === 'current';
  const reached = item.state !== 'ahead';
  const big = isCurrent || item.milestone;
  const size = big ? NODE_BIG : NODE;
  const railAbove = reached ? look.fill[1] : c.track;
  const railBelow = item.state === 'done' ? look.fill[1] : c.track;
  const title = rankTitle(item.level, t);
  const sub = isCurrent
    ? t('gamification.levels.journey.here')
    : item.milestone
      ? trophyKey
        ? t('gamification.levels.journey.milestoneTrophy', { name: t(trophyKey) })
        : t('gamification.levels.journey.milestone', { level: item.level })
      : null;
  const xp = t('gamification.xp.amount', { xp: fmt(getXPRequiredForLevel(item.level)) });

  return (
    <View
      accessible
      accessibilityLabel={[t('onboarding.done.statLevel', { level: item.level }), title, sub ?? xp].join('. ')}
      style={[
        styles.level,
        big && styles.levelBig,
        isCurrent && { backgroundColor: c.surface, borderColor: c.border, boxShadow: c.shadow },
      ]}
    >
      <View style={styles.railColumn}>
        {item.joinedAbove && <View style={[styles.rail, styles.railAbove, { backgroundColor: railAbove }]} />}
        {item.joinedBelow && <View style={[styles.rail, styles.railBelow, { backgroundColor: railBelow }]} />}
        <Node item={item} size={size} />
      </View>
      <View style={styles.levelText}>
        <AppText variant={isCurrent ? 'bodyStrong' : 'body'} tone={reached ? 'text' : 'muted'} numberOfLines={1}>
          {title}
        </AppText>
        {sub && (
          <Text
            maxFontSizeMultiplier={1.5}
            numberOfLines={2}
            style={typeStyle('caption', item.state !== 'done' ? c.textMuted : mode === 'light' ? c.rewardText : c.reward)}
          >
            {sub}
          </Text>
        )}
      </View>
      {item.state === 'ahead' && (
        <AppText variant="caption" tone="muted" style={styles.levelXp}>
          {xp}
        </AppText>
      )}
      {item.state === 'done' && <Ionicons name="checkmark" size={18} color={look.text[mode]} />}
    </View>
  );
});

/** The dot on the path: the level's number, or a star for a milestone. */
function Node({ item, size }: { item: LevelItem; size: number }) {
  const { c } = useDesign();
  const look = tierTokens[item.tier.id];
  const round = { width: size, height: size, borderRadius: size / 2 };
  const number = (color: string) => (
    <Text maxFontSizeMultiplier={1.2} style={[typeStyle('caption', color), styles.nodeNumber]}>
      {item.level}
    </Text>
  );
  if (item.state === 'current') {
    // The same gold ring as the level badge — "this is you".
    return (
      <LinearGradient colors={fixed.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.node, round]}>
        <View style={[styles.node, { width: size - 8, height: size - 8, borderRadius: (size - 8) / 2, backgroundColor: c.surface }]}>
          {number(c.text)}
        </View>
      </LinearGradient>
    );
  }
  if (item.milestone) {
    return item.state === 'done' ? (
      <LinearGradient colors={fixed.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.node, round]}>
        <Ionicons name="star" size={18} color={fixed.goldInk} />
      </LinearGradient>
    ) : (
      <View style={[styles.node, round, styles.milestoneAhead, { backgroundColor: c.surface, borderColor: c.textFaint }]}>
        <Ionicons name="star-outline" size={18} color={c.textMuted} />
      </View>
    );
  }
  if (item.state === 'done') {
    return <View style={[styles.node, round, { backgroundColor: look.fill[1] }]}>{number(look.on)}</View>;
  }
  return (
    <View style={[styles.node, round, styles.nodeAhead, { backgroundColor: c.surface, borderColor: c.track }]}>
      {number(c.textMuted)}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  statusStrip: { position: 'absolute', top: 0, left: 0, right: 0 },
  stripEdge: { height: space.lg },
  list: { paddingHorizontal: space.xl },
  title: { marginTop: space.sm },
  chapter: { flexDirection: 'row', alignItems: 'center', minHeight: 56, marginTop: space.xl, marginBottom: space.xs },
  // Over the path and in line with it: the level rows have a border of one point.
  chapterMark: { width: RAIL_COLUMN, alignItems: 'center', marginLeft: 1, marginRight: space.sm },
  doneIcon: { marginRight: space.sm },
  level: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingRight: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  levelBig: { minHeight: 60 },
  railColumn: { width: RAIL_COLUMN, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  rail: { position: 'absolute', width: 2, left: RAIL_COLUMN / 2 - 1 },
  railAbove: { top: -1, bottom: '50%' },
  railBelow: { top: '50%', bottom: -1 },
  node: { alignItems: 'center', justifyContent: 'center' },
  nodeNumber: { fontFamily: fonts.bold, fontVariant: ['tabular-nums'] },
  nodeAhead: { borderWidth: 1.5 },
  milestoneAhead: { borderWidth: 1.5 },
  levelText: { flex: 1, marginLeft: space.sm },
  levelXp: { marginLeft: space.md, fontVariant: ['tabular-nums'] },
});
