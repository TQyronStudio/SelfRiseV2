/**
 * The Habits list in the new look (migration E5, pilot of the conversion; from
 * the Design Lab's HabitsConcept). Top to bottom:
 *   1. the date, the title and a quiet line;
 *   2. THE WEEK WITH TODAY OPEN IN IT — seven rings, how much of each day's plan was
 *      kept; today's is large, a piece per habit; under them what is left and "+N XP"
 *      from habits today;
 *   3. today's habits — cards with a mini week and the check (no heading: the card
 *      right above says "today");
 *   4. BONUS — habits not on today's plan (a check is bonus XP or a make-up);
 *   5. PAUSED — quiet, with Resume and "⋯".
 * The "⋯" sheet holds the old list's four row buttons (R-4c).
 *
 * Data and actions are the app's own (data map: design-migration-datamaps.md, E5):
 * statuses from getHabitCompletionsWithConversion() (Smart Bonus Conversion),
 * the plan from the schedule history, XP from GamificationService. Nothing here
 * decides a rule — habitListLogic.ts only reads them.
 *
 * Not on the card: the habit streak. The app counts it in calendar days, so a
 * Mon/Wed/Fri habit would never show more than 1 (and 0 every morning) — the old
 * list did not show it either.
 */
import React, {
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated as RNAnimated,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { ONBOARDING_CHECK_SCREEN, useTutorial } from '@/src/contexts/TutorialContext';
import { useAskReveal } from '@/src/components/onboarding/useAskReveal';
import { useHabitsData } from '@/src/hooks/useHabitsData';
import { useI18n } from '@/src/hooks/useI18n';
import { space } from '@/src/design/tokens';
import { feel } from '@/src/services/feelService';
import { Habit } from '@/src/types/habit';
import {
  parseDate,
} from '@/src/utils/date';
import { useToday } from '@/src/hooks/useToday';
import { contentColumn } from '@/src/utils/layout';
import {
  AppText,
  DetailRect,
  IntroProvider,
  PageEdge,
  Rise,
  ScrollCard,
  ScrollFrameProvider,
  Surface,
  useIntro,
  usePageScrollFrame,
  useScrollToTopOnReselect,
} from '@/src/components/ui';
import { XpTodayChip } from '@/src/components/xp/XpTodayChip';
import {
  dayStatuses,
  doneToday,
  pausedDays,
  ringOrder,
  scheduleLabel,
  splitHabits,
  weekDayWords,
  weekFractions,
  weekOf,
} from '@/src/screens/habits/habitListLogic';
import { HabitActionsSheet } from './HabitActionsSheet';
import { HabitCard } from './HabitCard';
import { PausedHabitCard } from './PausedHabitCard';
import { useDayClose } from './useDayClose';
import { WeekDay, WeekStrip } from './WeekStrip';
import type { DayPiece } from './weekStripLogic';

const SCREEN_PADDING = space.xl;

interface HabitsListViewProps {
  /** Room kept at the bottom for the ad banner. */
  bottomInset: number;
  /** A habit just created: its card glows as it arrives. */
  freshId: string | null;
  /** Resolves when the check is stored — a second tap waits for it. */
  onToggleCompletion: (
    habitId: string,
    date: string,
    isBonus: boolean
  ) => Promise<void>;
  /** Opens the habit's detail; `origin` = the card's rectangle in the window (null if unknown). */
  onOpenStats: (habitId: string, origin: DetailRect | null) => void;
  onEdit: (habit: Habit) => void;
  onToggleActive: (habitId: string, isActive: boolean) => void;
  onDelete: (habitId: string) => void;
}

export function HabitsListView(props: HabitsListViewProps) {
  // The entrance plays when the list mounts: on the tab's first visit (R-32: tabs
  // stay mounted) and again after reorder mode, which shows the old drag list.
  return (
    <IntroProvider kind="settle" playKey={0}>
      <HabitsListContent {...props} />
    </IntroProvider>
  );
}

function HabitsListContent({
  bottomInset,
  freshId,
  onToggleCompletion,
  onOpenStats,
  onEdit,
  onToggleActive,
  onDelete,
}: HabitsListViewProps) {
  const { c } = useDesign();
  const { t } = useI18n();
  const { timeline } = useIntro();
  const { habits, completions, isLoading, getHabitCompletionsWithConversion } =
    useHabitsData();
  const { state: tutorialState, onboardingHabitId } = useTutorial();
  const locale = t('common.locale');
  const today = useToday();
  const days = useMemo(() => weekOf(today), [today]);

  const letters = useMemo(
    () =>
      days.map(day =>
        parseDate(day).toLocaleDateString(locale, { weekday: 'narrow' })
      ),
    [days, locale]
  );
  const sections = useMemo(() => splitHabits(habits, today), [habits, today]);

  // Each habit's week. The pairing is week-local, so a habit's week only changes
  // when the habit itself or ITS checks in this week change: one check recomputes
  // one habit, not all of them (20+ habits on a slower Android). The cards also
  // compare their own week, so only the card that changed re-renders.
  const weekCache = useRef(
    new Map<
      string,
      { habit: Habit; sig: string; statuses: ReturnType<typeof dayStatuses> }
    >()
  );
  const weeks = useMemo(() => {
    const first = days[0] ?? today;
    const last = days[days.length - 1] ?? today;
    const inWeek = new Map<string, string[]>();
    for (const c of completions) {
      if (c.date < first || c.date > last) continue;
      const list = inWeek.get(c.habitId) ?? [];
      list.push(`${c.date}:${c.completed ? 1 : 0}${c.isBonus ? 'b' : ''}`);
      inWeek.set(c.habitId, list);
    }
    const out = new Map<string, ReturnType<typeof dayStatuses>>();
    const cache = weekCache.current;
    for (const habit of habits) {
      const sig = `${today}|${(inWeek.get(habit.id) ?? []).sort().join(',')}`;
      const hit = cache.get(habit.id);
      if (hit && hit.habit === habit && hit.sig === sig) {
        out.set(habit.id, hit.statuses);
        continue;
      }
      const statuses = dayStatuses(
        habit,
        getHabitCompletionsWithConversion(habit.id),
        days,
        today
      );
      cache.set(habit.id, { habit, sig, statuses });
      out.set(habit.id, statuses);
    }
    return out;
  }, [habits, completions, days, today, getHabitCompletionsWithConversion]);

  const pieces: DayPiece[] = useMemo(
    () =>
      ringOrder(sections.planned, completions, today).map(({ habit, done }) => ({
        color: c.habit[habit.color],
        done,
      })),
    [sections, completions, today, c]
  );
  const plannedDone = pieces.filter(piece => piece.done).length;
  const left = pieces.length - plannedDone;
  // The last one of several has a name: "Only Morning Walk left".
  const lastOne =
    left === 1 && plannedDone > 0
      ? sections.planned.find(habit => !doneToday(habit.id, completions, today))
      : undefined;

  const weekDays: WeekDay[] = useMemo(() => {
    const fractions = weekFractions([...weeks.values()], days);
    const now = { date: today, done: plannedDone, planned: pieces.length };
    return days.map((day, i) => {
      const fraction = fractions[i] ?? null;
      return {
        key: day,
        letter: letters[i] ?? '',
        date: parseDate(day).getDate(),
        fraction,
        isToday: day === today,
        future: day > today,
        label: weekDayWords({ date: day, fraction }, now, t),
      };
    });
  }, [weeks, days, letters, today, t, plannedDone, pieces.length]);

  // The day finished by a check made HERE: the ring closes, then the sun rises.
  const pageRef = useRef<View>(null);
  const weekRef = useRef<View>(null);
  const acted = useDayClose(plannedDone, pieces.length, weekRef, pageRef);

  // Onboarding: step 4 names one habit, and only its check pulses. When that
  // habit is unknown (no id, or deleted), every unticked check pulses — as before.
  const onboardingHabitExists =
    onboardingHabitId !== null && habits.some(h => h.id === onboardingHabitId);
  const asking = tutorialState.onboardingScreen === ONBOARDING_CHECK_SCREEN;

  // --- Actions (stable, so the memoized cards stay still) ---------------------------
  const latest = useRef({
    onToggleCompletion,
    onOpenStats,
    onToggleActive,
    today,
  });
  latest.current = { onToggleCompletion, onOpenStats, onToggleActive, today };
  // One check at a time per habit: a second tap while the first is being stored
  // is ignored (the storage toggle reads, then writes — two at once could store
  // twice or give the XP twice). The old list had the same guard.
  const inFlight = useRef(new Set<string>());
  const isBusy = useCallback((id: string) => inFlight.current.has(id), []);
  const toggle = useCallback((id: string, kind: 'planned' | 'bonus') => {
    if (inFlight.current.has(id)) return;
    inFlight.current.add(id);
    if (kind === 'planned') acted();
    latest.current
      .onToggleCompletion(id, latest.current.today, kind === 'bonus')
      .finally(() => inFlight.current.delete(id));
  }, [acted]);
  // Where each card is, so its detail grows out of it (DetailFrame).
  const cardRefs = useRef(new Map<string, View | null>());
  const openFromCard = useCallback((id: string) => {
    const card = cardRefs.current.get(id);
    if (!card) {
      latest.current.onOpenStats(id, null);
      return;
    }
    card.measureInWindow((x, y, width, height) =>
      latest.current.onOpenStats(
        id,
        width > 0 ? { x, y, width, height } : null
      )
    );
  }, []);
  const open = useCallback(
    (id: string) => {
      feel('tap');
      openFromCard(id);
    },
    [openFromCard]
  );
  const [sheetFor, setSheetFor] = useState<string | null>(null);
  const more = useCallback((id: string) => setSheetFor(id), []);
  const resume = useCallback(
    (id: string) => latest.current.onToggleActive(id, true),
    []
  );
  const sheetHabit = sheetFor ? habits.find(h => h.id === sheetFor) : undefined;

  // --- Scroll (native-driven, scrollChoreography) ------------------------------------
  const { frame, onScroll, onLayout } = usePageScrollFrame(bottomInset, true);

  const scrollRef = useRef<ScrollView>(null);
  useScrollToTopOnReselect(scrollRef);
  // Onboarding step 4: the ask card stands over this list, the habit to tick above it.
  const askRoom = useAskReveal({
    asking,
    habitId: onboardingHabitExists ? onboardingHabitId : null,
    cards: cardRefs,
    list: scrollRef,
    frame,
  });

  const dateLine = parseDate(today).toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const sectionWindow = (i: number) =>
    timeline.sections[Math.min(i, timeline.sections.length - 1)] ??
    timeline.hero;

  const scheduleText = (habit: Habit) =>
    scheduleLabel(habit, today, locale, t('habits.schedule.everyDay'));

  const renderCard = (habit: Habit, kind: 'planned' | 'bonus') => {
    const week = weeks.get(habit.id);
    const statuses = days.map(
      day => week?.get(day) ?? { kind: 'none' as const }
    );
    const todayStatus = week?.get(today);
    const makeupText =
      todayStatus?.kind === 'makeup' && todayStatus.pairKey
        ? t('habits.list.makeupCovers', {
            day: parseDate(todayStatus.pairKey).toLocaleDateString(locale, {
              weekday: 'short',
            }),
          })
        : null;
    const done = doneToday(habit.id, completions, today);
    return (
      <View
        key={habit.id}
        style={styles.cardGap}
        ref={view => {
          cardRefs.current.set(habit.id, view);
        }}
        collapsable={false}
      >
        <HabitCard
          id={habit.id}
          name={habit.name}
          icon={habit.icon}
          color={c.habit[habit.color]}
          schedule={scheduleText(habit)}
          kind={kind}
          done={done}
          days={days}
          week={statuses}
          today={today}
          letters={letters}
          makeupText={makeupText}
          moreLabel={t('habits.list.more')}
          checkLabel={habit.name}
          checkActionLabel={t(
            done
              ? 'habits.accessibility.markIncomplete'
              : 'habits.accessibility.markComplete'
          )}
          highlight={
            asking && (!onboardingHabitExists || onboardingHabitId === habit.id)
          }
          fresh={freshId === habit.id}
          onToggle={toggle}
          isBusy={isBusy}
          onOpen={open}
          onMore={more}
        />
      </View>
    );
  };

  if (!isLoading && habits.length === 0) {
    return (
      <View style={[styles.empty, { paddingBottom: bottomInset }]}>
        <Ionicons name="leaf-outline" size={40} color={c.textFaint} />
        <AppText variant="title" style={styles.emptyTitle}>
          {t('habits.emptyStateWithCompletion.title')}
        </AppText>
        <AppText variant="body" tone="muted" style={styles.center}>
          {t('habits.emptyStateWithCompletion.subtitle')}
        </AppText>
      </View>
    );
  }

  const { planned, bonus, paused } = sections;

  return (
    <ScrollFrameProvider value={frame}>
      <View ref={pageRef} collapsable={false} style={styles.flex}>
        <RNAnimated.ScrollView
          ref={scrollRef}
          style={styles.flex}
          onLayout={onLayout}
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            contentColumn,
            {
              paddingHorizontal: SCREEN_PADDING,
              paddingTop: space.sm, // air under the level badge
              paddingBottom: bottomInset + space.xxl + askRoom,
            },
          ]}
        >
          <Rise window={timeline.header}>
            <AppText variant="overline" tone="muted">
              {dateLine}
            </AppText>
            <AppText variant="display" style={styles.title}>
              {t('tabs.habits')}
            </AppText>
            <AppText variant="body" tone="muted" italic style={styles.subline}>
              {t('habits.list.subline')}
            </AppText>
          </Rise>

          {/* The week, with today open in it */}
          <ScrollCard variant="hero">
            <Rise window={timeline.hero} scaleFrom={0.97}>
              <Surface style={styles.dayCard}>
                <View ref={weekRef} collapsable={false}>
                  <WeekStrip
                    days={weekDays}
                    pieces={pieces}
                    of={t('habits.list.ofPlan', { total: pieces.length })}
                  />
                </View>
                <View style={styles.dayLine}>
                  <AppText
                    variant="label"
                    tone={planned.length > 0 && left === 0 ? 'success' : 'muted'}
                    {...(lastOne ? { numberOfLines: 1 } : null)}
                    style={styles.flex}
                  >
                    {planned.length === 0
                      ? t('habits.list.freeDay')
                      : left === 0
                        ? t('habits.list.allDone')
                        : lastOne
                          ? t('habits.list.onlyLeft', { habit: lastOne.name })
                          : t('habits.list.left', { count: left })}
                  </AppText>
                  <XpTodayChip of="habits" />
                </View>
              </Surface>
            </Rise>
          </ScrollCard>

          {/* Today's habits */}
          {planned.length > 0 && (
            <ScrollCard>
              <Rise window={sectionWindow(0)} style={styles.planned}>
                {planned.map(habit => renderCard(habit, 'planned'))}
              </Rise>
            </ScrollCard>
          )}

          {/* Bonus */}
          {bonus.length > 0 && (
            <ScrollCard>
              <Rise window={sectionWindow(1)}>
                <SectionTitle title={t('habits.list.bonusSection')} gold />
                <AppText variant="caption" tone="muted" style={styles.bonusHint}>
                  {t('habits.list.bonusHint')}
                </AppText>
                {bonus.map(habit => renderCard(habit, 'bonus'))}
              </Rise>
            </ScrollCard>
          )}

          {/* Paused */}
          {paused.length > 0 && (
            <ScrollCard>
              <Rise window={sectionWindow(2)}>
                <SectionTitle title={t('habits.calendar.legendPaused')} />
                {paused.map(habit => (
                  <PausedHabitCard
                    key={habit.id}
                    id={habit.id}
                    name={habit.name}
                    icon={habit.icon}
                    pausedText={t('habits.list.pausedFor', {
                      count: pausedDays(habit, today),
                    })}
                    resumeLabel={t('habits.list.resume')}
                    moreLabel={t('habits.list.more')}
                    onResume={resume}
                    onMore={more}
                  />
                ))}
              </Rise>
            </ScrollCard>
          )}
        </RNAnimated.ScrollView>
        <PageEdge />
      </View>

      {sheetHabit && (
        <HabitActionsSheet
          name={sheetHabit.name}
          paused={!sheetHabit.isActive}
          bottomInset={bottomInset}
          onClose={() => setSheetFor(null)}
          onCalendar={() => openFromCard(sheetHabit.id)}
          onEdit={() => onEdit(sheetHabit)}
          onTogglePause={() =>
            onToggleActive(sheetHabit.id, !sheetHabit.isActive)
          }
          onDelete={() => onDelete(sheetHabit.id)}
        />
      )}
    </ScrollFrameProvider>
  );
}

function SectionTitle({
  title,
  gold,
}: {
  title: string;
  gold?: boolean;
}) {
  const { c } = useDesign();
  return (
    <View style={styles.sectionTitle}>
      {gold && (
        <Ionicons
          name="star"
          size={14}
          color={c.reward}
          style={styles.goldStar}
        />
      )}
      <AppText variant="title" style={styles.flex} numberOfLines={2}>
        {title}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  title: {
    marginTop: space.sm,
  },
  subline: {
    marginTop: 2,
  },
  dayCard: {
    marginTop: space.xxl,
    paddingTop: space.lg,
    paddingBottom: space.lg,
    paddingHorizontal: space.md,
  },
  // Under the rings; as high as the XP chip, which comes with the first tick.
  dayLine: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 28,
    marginTop: space.md,
    paddingHorizontal: space.sm,
  },
  planned: {
    marginTop: space.xs,
  },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.xxl,
    marginBottom: space.md,
  },
  goldStar: {
    marginRight: 6,
  },
  bonusHint: {
    marginTop: -space.sm,
  },
  cardGap: {
    marginTop: space.md,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xxxl,
  },
  emptyTitle: {
    marginTop: space.lg,
    marginBottom: space.sm,
    textAlign: 'center',
  },
  center: {
    textAlign: 'center',
  },
});
