/**
 * Home in the new look — the page (migration E11b, from the Design Lab's
 * HomeConcept). Top to bottom:
 *   1. the top row (fixed, like every tab: level badge left, buttons right);
 *   2. the date, the greeting by time of day, a quiet line;
 *   3. THE HERO — today as the sun's path over the day: one marker per planned
 *      habit, the sun moves with every check. Inside the arc hovers the level
 *      crystal (HeroCrystal.tsx): its shape is the level, its light the day, gold
 *      the finished day. Under it the level line, the count with "+N XP" and one
 *      sentence;
 *   4. the user's sections in the user's order (HomeCustomization, R-4b); first by default
 *      the row of today's habits (HabitStrip.tsx), so the crystal that answers a check is
 *      on screen. A light flies from the tile to it (habitLights.ts) and only then it does.
 * Scrolling hands the greeting over to a compact bar (greeting, mini arc, x/y)
 * that slides out from under the top row — it slides, never fades (it holds a
 * Skia canvas, P1–P3).
 *
 * "Today" = the habits PLANNED today, the same list and the same "done" as the
 * Habits tab (splitHabits / doneToday). The count is said once — in the hero and
 * in the compact bar that replaces it (P60). The rules are pure and tested:
 * src/screens/home/homeHeroLogic.ts.
 *
 * Motion rules kept from the lab (technical-guides:Home.md):
 * - scroll-linked motion only through the native driver (usePageScrollFrame);
 * - the sun's ambient loops run only at rest, while the hero is on screen and
 *   while this tab is focused (tabs stay mounted, R-32);
 * - the encouragement keeps the room of the day's longest sentence (one line or
 *   two), so the hero never changes height when the sentence does (P79);
 * - the crystal rests with the page too, and already when it goes behind the top row:
 *   what it should show waits until it can be seen. It also waits while a window covers
 *   the page, and turns to gold only when the sunrise of the finished day has melted away;
 * - finishing the day plays the arc's flare and one success haptic — only on
 *   Home, never while another tab is in front.
 * - the first cold start of a day (E23): Home mounts under the launch curtain
 *   and runs on the curtain's own clock (`launch` timeline) — the day assembles
 *   as the night lifts, and the rising sun gives one soft tick for every habit
 *   already done. Any other entrance: the calm `settle` timeline (useHomeEntrance.ts).
 */
import React, {
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated as RNAnimated,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  LinearTransition,
  ReduceMotion,
  SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useHabitsData } from '@/src/hooks/useHabitsData';
import { useI18n } from '@/src/hooks/useI18n';
import {
  fonts,
  getDaypart,
  motion,
  radius,
  sky,
  skyGold,
  space,
  sun as sunColors,
  type,
} from '@/src/design/tokens';
import { feel } from '@/src/services/feelService';
import { parseDate } from '@/src/utils/date';
import { useToday } from '@/src/hooks/useToday';
import { contentColumn, getContentWidth } from '@/src/utils/layout';
import { doneToday, splitHabits } from '@/src/screens/habits/habitListLogic';
import {
  arcOrder,
  encouragementOf,
  greetingKey,
  planKnown,
  sentencesOf,
  type Encouragement as Sentence,
} from '@/src/screens/home/homeHeroLogic';
import {
  AppText,
  ConfirmSheet,
  DayArc,
  dayArcGeometry,
  Divider,
  IntroProvider,
  MiniArc,
  PageEdge,
  Rise,
  RollingNumber,
  ScrollCard,
  ScrollFrameProvider,
  Surface,
  TextProbe,
  TopRow,
  typeStyle,
  useIntro,
  useIntroWindow,
  usePageScrollFrame,
  useScrollToTopOnReselect,
  useScrollRest,
} from '@/src/components/ui';
import { handover as introHandover } from '@/src/components/crystal/crystalHandover';
import { crystalMiddle } from '@/src/components/crystal/crystalMotion';
import { XpTodayChip } from '@/src/components/xp/XpTodayChip';
import { useDayFinish } from './useDayFinish';
import { useHomeEntrance } from './useHomeEntrance';
import { TOP_ROW_HEIGHT, TOP_ROW_OFFSET } from '@/src/components/ui/TopRow';
import { GoalLogSheet } from '@/src/components/goals/page/GoalLogSheet';
import type { Goal } from '@/src/types/goal';
import { ForYouCard } from './ForYouCard';
import { GoalRow } from './GoalRow';
import { HabitLightLayer } from './HabitLightLayer';
import { createHabitLights, type Point } from './habitLights';
import { SKY_HEIGHT, skyAt, skyColours } from './homeSky';
import { HabitStatsCard } from './HabitStatsCard';
import { HabitStrip, PAGE_PADDING, type TodayHabit } from './HabitStrip';
import { HeroCrystal, LevelLine } from './HeroCrystal';
import { HomeCustomizeSheet } from './HomeCustomizeSheet';
import { InsightsCard } from './InsightsCard';
import { JournalStreakCard } from './JournalStreakCard';
import { QuickActions } from './QuickActions';

const SCREEN_PADDING = PAGE_PADDING;
/** The card of today's habits: a row that runs to the edges of the screen. */
const ROW = { variant: 'row', bleed: SCREEN_PADDING } as const;
/** Scroll distance over which the large greeting hands over to the compact bar. */
const COLLAPSE_START = 8;
const COLLAPSE_END = 56;
/** Past this offset the hero is behind the compact bar — its loops can rest. */
const HERO_VISIBLE_UNTIL = 460;
/** From the greeting to the hero's card. */
const HERO_GAP = space.xxl;
/** With its middle this close to the top row the crystal rests: a part of it is hidden already. */
const CRYSTAL_MARGIN = 24;
/** The arc grows with the screen up to here: the crystal inside needs the room (11.6). */
const ARC_MAX = 360;
/** Ids the page draws itself; every other section comes from `renderSection`. */
const OWN_SECTIONS = new Set([
  'quickActions',
  'todayHabits',
  'goal',
  'journalStreak',
  'habitStats',
  'insights',
  'recommendations',
]);

interface HomePageProps {
  /** The top row's buttons (right side; the level badge sits left). */
  actions: ReactNode;
  /** Visible section ids in the user's order. */
  sections: string[];
  /** Sections the Home tab draws itself (the monthly challenge, which owns its detail). */
  renderSection: (id: string) => ReactNode;
  /** Room kept at the bottom for the ad banner. */
  bottomInset: number;
  /** Stored check; a second tap on the same habit waits for it. */
  onToggleHabit: (habitId: string) => Promise<void>;
  /** Its last toggle is still being written; another one would be refused. */
  isHabitBusy: (habitId: string) => boolean;
  onOpenJournal: () => void;
  onWriteEntry: () => void;
  /** The customise sheet is open (the top row's button). */
  customizing: boolean;
  onCustomizeClosed: () => void;
}

export function HomePage(props: HomePageProps) {
  const { kind, clock } = useHomeEntrance();
  return (
    <IntroProvider kind={kind} playKey={0} clock={clock}>
      <HomeContent {...props} />
    </IntroProvider>
  );
}

function HomeContent({
  actions,
  sections,
  renderSection,
  bottomInset,
  onToggleHabit,
  isHabitBusy,
  onOpenJournal,
  onWriteEntry,
  customizing,
  onCustomizeClosed,
}: HomePageProps) {
  const { c, mode } = useDesign();
  const { t } = useI18n();
  const { timeline, t: introT } = useIntro();
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { habits, completions, isLoading } = useHabitsData();
  const locale = t('common.locale');
  const today = useToday();

  // --- Today's plan (the Habits tab's own rules) --------------------------------
  const planned = useMemo(
    () => splitHabits(habits, today).planned,
    [habits, today]
  );
  const todayItems: TodayHabit[] = useMemo(
    () =>
      planned.map(habit => ({
        id: habit.id,
        name: habit.name,
        icon: habit.icon,
        color: habit.color,
        done: doneToday(habit.id, completions, today),
      })),
    [planned, completions, today]
  );
  const total = todayItems.length;
  const doneIds = useMemo(() => todayItems.filter(h => h.done).map(h => h.id), [todayItems]);
  const doneCount = doneIds.length;

  // --- Time of day -----------------------------------------------------------------
  // Re-read on focus: a tab left open overnight greets the new morning.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (focused) setNow(new Date());
  }, [focused]);
  const hour = now.getHours();
  const daypart = getDaypart(hour);
  const greeting = t(`home.greeting.${greetingKey(hour)}`);
  const greetingWords = greeting.split(' ');
  const dateLine = parseDate(today).toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  // --- The sun: intro windows × today's progress -----------------------------------
  const sunIntro = useIntroWindow(timeline.sun);
  const drawIntro = useIntroWindow(timeline.arc, 'inOut');
  const share = total > 0 ? doneCount / total : 0;
  const dayProgress = useSharedValue(share);
  useEffect(() => {
    dayProgress.value = withTiming(share, {
      duration: motion.fill + 300,
      easing: Easing.out(Easing.cubic),
    });
  }, [share, dayProgress]);
  const sunValue = useDerivedValue(() => sunIntro.value * dayProgress.value);
  const countSource = useDerivedValue(() => sunValue.value * total);
  // Launch only (E23, from the lab): one soft tick for every finished habit the
  // rising sun passes — while the clock runs, never on a later entrance.
  const isLaunch = timeline.curtain;
  const sunTick = useCallback(() => feel('tap'), []);
  useAnimatedReaction(
    () => Math.floor(sunValue.value * total + 0.0001),
    (current, previous) => {
      if (isLaunch && previous !== null && current > previous && introT.value < 1) {
        scheduleOnRN(sunTick);
      }
    }
  );
  const goldStyle = useAnimatedStyle(() => ({
    opacity: Math.pow(dayProgress.value, 1.6),
  }));
  // How to play with the arc: a finished day is quiet, so the last habit takes it away.
  const hintStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, total - dayProgress.value * total)),
  }));

  // The one real celebration: finishing the day, on this screen.
  const { gold, celebrateKey, acted } = useDayFinish(doneCount, total, focused);

  const markerLabels = useMemo(
    () =>
      arcOrder(todayItems, h => h.done).map(h => ({
        name: h.name,
        done: h.done,
        status: t(h.done ? 'home.hero.markerDone' : 'home.hero.markerOpen'),
      })),
    [todayItems, t]
  );
  const sentence = (e: Sentence) =>
    'count' in e ? t(e.key, { count: e.count }) : t(e.key);
  // Empty until the habits are read: the right sentence then lights up in its place.
  const encouragementText = planKnown(habits.length, isLoading)
    ? sentence(encouragementOf(total, doneCount))
    : '';
  const longestSentence = sentencesOf(total)
    .map(sentence)
    .reduce((a, b) => (b.length > a.length ? b : a));

  // --- Scroll (native-driven) and when the sun may breathe -------------------------
  const { frame, onScroll, onLayout } = usePageScrollFrame(bottomInset, true);
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTopOnReselect(scrollRef);
  const rest = useScrollRest();
  const ambient = useSharedValue(1);
  const crystalAwake = useSharedValue(1);
  const crystalUntil = useRef(HERO_VISIBLE_UNTIL);
  const moving = useRef({ dragging: false, gliding: false });
  const focusedRef = useRef(focused);
  const updateAmbient = useCallback(() => {
    const calm = focusedRef.current && !moving.current.dragging && !moving.current.gliding;
    const y = frame.getScrollY();
    const set = (loop: SharedValue<number>, on: boolean) => {
      const next = on ? 1 : 0;
      if (loop.value !== next) loop.value = next;
    };
    set(ambient, calm && y < HERO_VISIBLE_UNTIL);
    set(crystalAwake, calm && y < crystalUntil.current);
  }, [ambient, crystalAwake, frame]);
  useEffect(() => {
    focusedRef.current = focused;
    updateAmbient();
  }, [focused, updateAmbient]);
  // The intro ends by sending its crystal to this one: it has to be on the screen.
  useEffect(() => {
    introHandover.registerPage(() => {
      const stop = frame.subscribe(() => {
        stop();
        updateAmbient();
      });
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    });
    return () => introHandover.registerPage(null);
  }, [frame, updateAmbient]);
  const setMoving = (patch: Partial<{ dragging: boolean; gliding: boolean }>) => {
    Object.assign(moving.current, patch);
    updateAmbient();
    rest.update(patch);
  };

  const { scrollY } = frame;
  const bigHeaderStyle = useMemo(
    () => ({
      opacity: scrollY.interpolate({
        inputRange: [0, COLLAPSE_END - 20],
        outputRange: [1, 0],
        extrapolate: 'clamp',
      }),
      transform: [
        {
          // Drifts at 45 % of the scroll; clamped once it is invisible anyway.
          translateY: scrollY.interpolate({
            inputRange: [0, COLLAPSE_END],
            outputRange: [0, COLLAPSE_END * 0.45],
            extrapolate: 'clamp',
          }),
        },
      ],
    }),
    [scrollY]
  );
  // Where the hero's arc sits in the scroll content: the small arc in the top row
  // takes over exactly as the big one scrolls under it (E31e), so the day is never
  // on screen twice. Until both are measured: as the greeting leaves.
  const [heroTop, setHeroTop] = useState<number | null>(null);
  const [arcBox, setArcBox] = useState<{ y: number; h: number } | null>(null);
  const handover =
    heroTop !== null && arcBox !== null
      ? [heroTop + arcBox.y + arcBox.h * 0.35, heroTop + arcBox.y + arcBox.h * 0.75]
      : [COLLAPSE_START, COLLAPSE_END];
  const [handFrom, handTo] = handover as [number, number];
  const compactStyle = useMemo(
    () => ({
      transform: [
        {
          translateY: scrollY.interpolate({
            inputRange: [handFrom, handTo],
            // Waits below the top row's clipped middle, slides up into it (E31e).
            outputRange: [TOP_ROW_HEIGHT, 0],
            extrapolate: 'clamp',
          }),
        },
      ],
    }),
    [scrollY, handFrom, handTo]
  );

  const arcWidth = Math.min(
    getContentWidth(windowWidth) - SCREEN_PADDING * 2 - space.xl * 2,
    ARC_MAX
  );
  const arcPlace = dayArcGeometry(arcWidth);

  // --- A check on Home: the light for the crystal ----------------------------------------
  const pageRef = useRef<View>(null);
  const arcRef = useRef<View>(null);
  const still = useReducedMotion();
  const { x: crystalX, y: crystalY } = crystalMiddle(arcPlace);
  // Half behind the top row it rests (and gets no light): its answer waits for the way back.
  useEffect(() => {
    crystalUntil.current =
      heroTop !== null && arcBox !== null
        ? heroTop + HERO_GAP + arcBox.y + crystalY - CRYSTAL_MARGIN
        : HERO_VISIBLE_UNTIL;
    updateAmbient();
  }, [heroTop, arcBox, crystalY, updateAmbient]);

  const [lights] = useState(createHabitLights);
  useEffect(() => () => lights.clear(), [lights]);
  const sendLight = useCallback(
    (id: string, color: string, from: Point) => {
      if (still || frame.getScrollY() >= crystalUntil.current) return;
      pageRef.current?.measureInWindow((px, py) =>
        arcRef.current?.measureInWindow((ax, ay) =>
          lights.launch(id, {
            color,
            from: { x: from.x - px, y: from.y - py },
            to: { x: ax - px + crystalX, y: ay - py + crystalY },
          })
        )
      );
    },
    [still, frame, lights, crystalX, crystalY]
  );
  const toggleHere = useCallback(
    (habit: Pick<TodayHabit, 'id' | 'color'>, done: boolean, from: Point | null) => {
      acted();
      // First the light, then the check: the crystal must not hear of it before the light comes.
      if (done && from) sendLight(habit.id, c.habit[habit.color], from);
      void onToggleHabit(habit.id);
    },
    [acted, onToggleHabit, sendLight, c]
  );

  const header = timeline.header;
  const wordSpan = (header[1] - header[0]) * 0.5;
  const sectionWindow = (i: number) =>
    timeline.sections[Math.min(i, timeline.sections.length - 1)] ??
    timeline.hero;
  const glow = (
    <LinearGradient
      colors={skyColours(c)}
      style={styles.glow}
      pointerEvents="none"
    />
  );

  // "Start fresh" asks first; the sheet covers the page, so it lives here.
  const [freshConfirm, setFreshConfirm] = useState<(() => void) | null>(null);

  // So does the sheet of a measure goal's reading.
  const [reading, setReading] = useState<{
    goal: Goal;
    save: React.ComponentProps<typeof GoalLogSheet>['onSave'];
  } | null>(null);

  const renderOwn = (id: string) => {
    if (id === 'goal') return <GoalRow onLogReading={(goal, save) => setReading({ goal, save })} />;
    if (id === 'quickActions') return <QuickActions />;
    if (id === 'journalStreak')
      return (
        <JournalStreakCard
          rest={rest.signal}
          onOpen={onOpenJournal}
          onWrite={onWriteEntry}
          onAskStartFresh={confirm => setFreshConfirm(() => confirm)}
        />
      );
    if (id === 'habitStats') return <HabitStatsCard />;
    if (id === 'insights') return <InsightsCard />;
    if (id === 'recommendations') return <ForYouCard />;
    // A new day starts with a new row: at its beginning, nothing held in its place.
    if (id === 'todayHabits' && total > 0)
      return (
        <HabitStrip key={today} habits={todayItems} onToggle={toggleHere} isBusy={isHabitBusy} />
      );
    return null;
  };

  // The compact title: takes over from the greeting once it scrolls away — in the
  // middle of the top row (one row, E31e). The day in miniature: the small arc and
  // x/y, carrying on the hero's arc as it scrolls away. The greeting would not fit
  // beside them (it was just seen big); a day without a plan has no arc, so the
  // greeting stands there. Slides in, never fades: the arc is a canvas (rule 5).
  const compact = (
    <RNAnimated.View pointerEvents="none" style={[styles.compactInner, compactStyle]}>
      {total > 0 ? (
        <>
          <MiniArc sun={sunValue} sunColor={sunColors[mode][daypart]} />
          <View style={[styles.compactPill, { backgroundColor: c.primarySoft }]}>
            <RollingNumber
              text={`${doneCount}/${total}`}
              variant="caption"
              tone="primary"
              style={{ fontFamily: fonts.semibold }}
            />
          </View>
        </>
      ) : (
        <AppText variant="titleSm" numberOfLines={1} style={styles.compactTitle}>
          {greeting}
        </AppText>
      )}
    </RNAnimated.View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: c.canvas }]}>
      {glow}
      <TopRow center={compact}>{actions}</TopRow>

      <View ref={pageRef} collapsable={false} style={styles.page}>
        <ScrollFrameProvider value={frame}>
          <RNAnimated.ScrollView
            ref={scrollRef}
            style={styles.flex}
            onLayout={onLayout}
            onScroll={onScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            onScrollBeginDrag={() => setMoving({ dragging: true })}
            onScrollEndDrag={() => setMoving({ dragging: false })}
            onMomentumScrollBegin={() => setMoving({ gliding: true })}
            onMomentumScrollEnd={() => setMoving({ gliding: false })}
            // A tap on the status bar: iOS reports the end of that scroll only here.
            onScrollToTop={() => setMoving({ gliding: false })}
            contentContainerStyle={[
              contentColumn,
              {
                paddingHorizontal: SCREEN_PADDING,
                paddingTop: space.sm, // air under the level badge
                paddingBottom: bottomInset + space.xxl,
              },
            ]}
          >
            {/* The greeting replaces the old coloured header bar. */}
            <RNAnimated.View style={bigHeaderStyle}>
              <Rise window={header}>
                <AppText variant="overline" tone="muted">
                  {dateLine}
                </AppText>
              </Rise>
              <View style={styles.greetingRow}>
                {greetingWords.map((word, i) => (
                  <Rise
                    key={`${word}-${i}`}
                    window={[
                      header[0] + i * 90,
                      header[0] + i * 90 + wordSpan + 160,
                    ]}
                    distance={18}
                  >
                    <AppText variant="display">
                      {`${word}${i < greetingWords.length - 1 ? ' ' : ''}`}
                    </AppText>
                  </Rise>
                ))}
              </View>
              <Rise window={[header[0] + 180, header[1] + 120]}>
                <AppText
                  variant="body"
                  tone="muted"
                  italic
                  style={styles.subline}
                >
                  {t('home.subline')}
                </AppText>
              </Rise>
            </RNAnimated.View>

            {/* HERO — today. The one main movement here is the sun on its arc. */}
            <ScrollCard
              variant="hero"
              onPlaced={y => setHeroTop(prev => (prev === y ? prev : y))}
            >
              <Rise window={timeline.hero} scaleFrom={0.96} distance={16}>
                <Surface gradient={sky[mode][daypart]} style={styles.hero}>
                  {/* The sky warms as the day fills (opacity changes on a check only). */}
                  <Animated.View
                    pointerEvents="none"
                    style={[StyleSheet.absoluteFill, goldStyle]}
                  >
                    <LinearGradient
                      colors={skyGold[mode].colors}
                      locations={skyGold[mode].stops}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={[StyleSheet.absoluteFill, styles.heroGold]}
                    />
                  </Animated.View>
                  <AppText variant="overline" tone="primary">
                    {t('home.today')}
                  </AppText>
                  <View
                    ref={arcRef}
                    collapsable={false}
                    style={styles.arc}
                    onLayout={e => {
                      const { y, height } = e.nativeEvent.layout;
                      setArcBox(prev => (prev && prev.y === y && prev.h === height ? prev : { y, h: height }));
                    }}
                  >
                    <DayArc
                      sun={sunValue}
                      draw={drawIntro}
                      width={arcWidth}
                      sunColor={sunColors[mode][daypart]}
                      markers={total}
                      rays={daypart !== 'night'}
                      ambient={ambient}
                      celebrateKey={celebrateKey}
                      markerLabels={markerLabels}
                    >
                      {/* The level, hovering: it grows as the sun rises and lights up with the day. */}
                      <HeroCrystal
                        radius={arcPlace.radius}
                        cx={arcPlace.cx}
                        cy={arcPlace.cy}
                        doneIds={doneIds}
                        planned={total}
                        gold={gold}
                        lights={lights}
                        running={crystalAwake}
                        entrance={sunIntro}
                      />
                    </DayArc>
                  </View>
                  <LevelLine />
                  <View style={styles.countRow}>
                    {total > 0 && (
                      <Animated.View
                        // The day's first XP brings the chip: the count slides aside, no jump.
                        layout={LinearTransition.duration(260)}
                        style={styles.count}
                        accessible
                        accessibilityLabel={t('home.hero.habitsDone', {
                          count: total,
                          done: doneCount,
                        })}
                      >
                        {/* Rolls with the sun: digit and sun in one motion. */}
                        <RollingNumber
                          text={`${doneCount}`}
                          source={countSource}
                          variant="numberMd"
                        />
                        <AppText variant="titleSm" tone="faint" style={styles.countOf}>
                          /{total}
                        </AppText>
                        <AppText variant="label" tone="muted" style={styles.countLabel}>
                          {t('home.hero.doneLabel', { count: total })}
                        </AppText>
                      </Animated.View>
                    )}
                    <Rise window={timeline.chips} scaleFrom={0.9} distance={6}>
                      {/* Only today's XP: the journal streak has its own card (P60, D-3). */}
                      <XpTodayChip of="day" short={total > 0} delay={timeline.chips[0]} />
                    </Rise>
                  </View>
                  {total > 0 && (
                    <Animated.View style={hintStyle}>
                      <AppText variant="caption" tone="muted" style={styles.arcHint}>
                        {t('home.hero.arcHint')}
                      </AppText>
                    </Animated.View>
                  )}
                  <Divider style={styles.heroDivider} />
                  <Encouragement text={encouragementText} longest={longestSentence} />
                </Surface>
              </Rise>
            </ScrollCard>

            {/* Below the hero: the user's sections, in the user's order. */}
            {sections.map((id, i) => (
              <ScrollCard key={id} {...(id === 'todayHabits' ? ROW : null)}>
                <Rise window={sectionWindow(i)}>
                  {OWN_SECTIONS.has(id) ? (
                    renderOwn(id)
                  ) : (
                    <View style={styles.external}>{renderSection(id)}</View>
                  )}
                </Rise>
              </ScrollCard>
            ))}
          </RNAnimated.ScrollView>
          <PageEdge ground={skyAt(c, insets.top + TOP_ROW_OFFSET + TOP_ROW_HEIGHT)} />
        </ScrollFrameProvider>
        <HabitLightLayer lights={lights} />
      </View>

      {/* Over the whole page, so the dim covers the top row too. */}
      {customizing && (
        <HomeCustomizeSheet
          bottomInset={bottomInset}
          onClosed={onCustomizeClosed}
        />
      )}
      {reading && (
        <GoalLogSheet
          goal={reading.goal}
          bottomInset={bottomInset}
          onClosed={() => setReading(null)}
          onSave={reading.save}
        />
      )}
      {freshConfirm && (
        <ConfirmSheet
          title={t('journal.warmUp.startFresh.title')}
          message={t('journal.warmUp.startFresh.message')}
          confirm={t('common.startFresh')}
          cancel={t('common.cancel')}
          icon="refresh"
          bottomInset={bottomInset}
          onClosed={() => setFreshConfirm(null)}
          onConfirm={freshConfirm}
        />
      )}
    </View>
  );
}

/** The longest sentence was picked by its letters, not by its width: some room for the difference. */
const SENTENCE_SLACK = 1.06;

/** The guide's voice. Cross-fades when the sentence changes instead of jumping. */
function Encouragement({ text, longest }: { text: string; longest: string }) {
  const { c } = useDesign();
  const [shown, setShown] = useState(text);
  // The room for the longest sentence of the day is always kept (P79): the last habit
  // changes the sentence, and a hero that grows by a line moves every card below it.
  // Two lines, unless the longest one is measured to fit on one.
  const { fontScale } = useWindowDimensions();
  const [room, setRoom] = useState(0);
  const [widest, setWidest] = useState(0);
  const lines = room > 0 && widest > 0 && widest * SENTENCE_SLACK <= room ? 1 : 2;
  const kept =
    lines * type.titleSm.lineHeight * Math.min(fontScale, type.titleSm.maxScale);
  const opacity = useSharedValue(1);
  const still = useReducedMotion();

  // ReduceMotion.Never: a dissolve moves nothing, and a change in a single step can get lost
  // under React's write of the same moment (technical-guides:Design-System.md, rule 2).
  useEffect(() => {
    if (text === shown) {
      // The new sentence is in place (or the change was taken back): only now it lights
      // up. On a fixed delay a busy phone showed the old one once more.
      opacity.value = withDelay(
        30,
        withTiming(1, { duration: motion.base, reduceMotion: ReduceMotion.Never }),
        ReduceMotion.Never
      );
      return undefined;
    }
    opacity.value = withTiming(0, { duration: motion.fast, reduceMotion: ReduceMotion.Never });
    const id = setTimeout(() => setShown(text), motion.fast);
    return () => clearTimeout(id);
  }, [text, shown, opacity]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: still ? 0 : (1 - opacity.value) * 4 }],
  }));

  return (
    <Animated.View
      onLayout={e => setRoom(e.nativeEvent.layout.width)}
      style={[styles.encouragement, { minHeight: kept }, style]}
    >
      <AppText
        variant="titleSm"
        italic
        numberOfLines={2}
        style={styles.center}
      >
        {shown}
      </AppText>
      <TextProbe
        text={longest}
        style={typeStyle('titleSm', c.text, true)}
        maxScale={type.titleSm.maxScale}
        onWidth={setWidest}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  page: {
    flex: 1,
    overflow: 'hidden',
  },
  glow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: SKY_HEIGHT,
  },
  greetingRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: space.sm,
  },
  subline: {
    marginTop: 2,
  },
  hero: {
    alignItems: 'center',
    marginTop: HERO_GAP,
  },
  heroGold: {
    borderRadius: radius.lg - 1,
  },
  arc: {
    marginTop: space.xs,
  },
  countRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: space.md,
    rowGap: space.sm,
    marginTop: space.md,
  },
  count: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  countOf: {
    // The same figures as the number it belongs to (Fraunces has old-style ones).
    fontFamily: fonts.semibold,
    marginLeft: 1,
    marginBottom: 3,
  },
  countLabel: {
    marginLeft: space.sm,
    marginBottom: 6,
  },
  center: {
    textAlign: 'center',
  },
  arcHint: {
    textAlign: 'center',
    marginTop: 2,
  },
  heroDivider: {
    marginTop: space.lg,
  },
  encouragement: {
    marginTop: space.lg,
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
  external: {
    // Sections drawn by the Home tab (the monthly challenge card, E17) — in the
    // new look already, on the page's own padding like every other card.
    marginTop: space.lg,
  },
  compactInner: {
    height: TOP_ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactTitle: {
    flexShrink: 1,
  },
  compactPill: {
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginLeft: space.md,
  },
});
