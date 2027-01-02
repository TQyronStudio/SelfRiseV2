/**
 * One goal in detail (migration E15b, from the Design Lab's GoalDetailConcept) —
 * replaces the old three tabs (Overview, Trends, Predictions with five methods)
 * on the goal-stats route with one page that answers three questions:
 *   1. Where am I?        — the ring, the value, the pace in words (+ quiet "i").
 *   2. Will I make it?    — the pace facts, and "You vs. the plan": your line
 *                           against the straight line from start to deadline and
 *                           the dotted finish at your pace. Slide along it.
 *   3. What happened?     — the milestones with the day they were reached, and
 *                           every entry (its real XP; delete = the storage's
 *                           delete, exact XP back).
 * Logging and editing use the same sheets and the same rules as the Goals tab
 * (GoalLogSheet, GoalComposer, useGoalActions). The pace is paceOf (P37).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Canvas, Circle, DashPathEffect, Path, Skia } from '@shopify/react-native-skia';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { useGoalsData } from '@/src/hooks/useGoalsData';
import { useGoalActions } from '@/src/hooks/useGoalActions';
import { useToday } from '@/src/hooks/useToday';
import { fonts, onHabitColor, radius, space } from '@/src/design/tokens';
import { feel } from '@/src/services/feelService';
import { goalLook } from '@/src/constants/goalLook';
import { goalCompletionXP, goalCompletionXPByEffort, XP_REWARDS } from '@/src/constants/gamification';
import { Goal, GoalProgress, GoalStatus } from '@/src/types/goal';
import { DateString } from '@/src/types/common';
import { daysBetween, parseDate, today as todayString } from '@/src/utils/date';
import { fractionOf, goalDate, goalStartValue, paceOf, replayGoalValues } from '@/src/utils/goalCalculations';
import { contentColumn } from '@/src/utils/layout';
import {
  AppText,
  ConfirmSheet,
  HelpHost,
  HelpLink,
  PageTopBar,
  PageTopSpace,
  PressableScale,
  Ring,
  RollingNumber,
  Surface,
} from '@/src/components/ui';
import { comesWhole, formatGoalAmount, formatGoalNumber, unitFor, unitGoesFirst } from '@/src/screens/goals/goalsPageLogic';
import {
  axisLabels,
  chartDomain,
  entryAmount,
  projectionEnd,
  goalSeries,
  milestoneRows,
  SeriesPoint,
} from '@/src/screens/goals/goalDetailLogic';
import { PaceChip } from '../page/GoalCard';
import { useFinishing } from '../page/useFinishing';
import { GoalLogSheet } from '../page/GoalLogSheet';
import { GoalLogCaption, UndoRing } from '../page/GoalLogNote';
import { GoalComposer } from '../composer/GoalComposer';
import { goalCompletionPaysFrom } from '@/src/services/gamification/goalCompletionGuard';
import { formatPercent } from '@/src/utils/percent';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

/** "3 Mar", or "3 Mar 2027" when it is not this year's. */
function shortDate(date: DateString, today: DateString, locale: string): string {
  const d = parseDate(date);
  const sameYear = d.getFullYear() === parseDate(today).getFullYear();
  return d.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? null : { year: 'numeric' }),
  });
}

interface GoalDetailPageProps {
  goalId: string;
  topInset: number;
  bottomInset: number;
  onClose: () => void;
}

export function GoalDetailPage({ goalId, topInset, bottomInset, onClose }: GoalDetailPageProps) {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const today = useToday();
  const { goals, progress } = useGoalsData();
  const goalActions = useGoalActions();
  const goal = goals.find(g => g.id === goalId);
  const pace = goal ? paceOf(goal, today) : null;
  // Just reached: only its ring and numbers move until the window stands over the page. The
  // facts of the running goal and the button stay so long; without them the page jumped twice.
  const running = useFinishing(goals).get(goalId);
  const finishing = running !== undefined;
  // One array per change of the context's progress (not per render): the chart's
  // series and paths stay memoised while a finger slides along it.
  const entries = useMemo(() => progress.filter(p => p.goalId === goalId), [progress, goalId]);

  const [logging, setLogging] = useState(false);
  const note = goalActions.note?.goalId === goalId ? goalActions.note : null;
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState<GoalProgress | null>(null);

  if (!goal || !pace) {
    // Deleted, or not loaded yet: only the way back.
    return (
      <View style={styles.flex}>
        <PageTopBar onClose={onClose} label={t('common.close')} topInset={topInset} />
      </View>
    );
  }

  const look = goalLook(goal.category);
  const color = c.habit[look.color];
  const fraction = fractionOf(goal);
  const done = pace.state === 'done';
  const unit = goal.unit.trim();
  const withUnit = (n: number) => formatGoalAmount(n, unit, locale);
  const unitFirst = unitGoesFirst(unit, locale);
  /** "−0.6 kg" / "+0.4 kg" — a reading's change from the one before (none when equal). */
  const changeText = (delta: number) =>
    Math.abs(delta) < 1e-9 ? null : `${delta < 0 ? '−' : '+'}${withUnit(Math.abs(delta))}`;
  const short = (date: DateString) => shortDate(date, today, locale);

  // "Completed" is the window's news.
  const told = running ? paceOf(running, today) : pace;
  const facts: { icon: IoniconName; text: string }[] = [];
  if (told.daysLeft !== null) facts.push({ icon: 'calendar-outline', text: t('goals.pace.daysLeft', { count: told.daysLeft }) });
  if (told.neededPerWeek !== null)
    facts.push({ icon: 'flag-outline', text: t('goals.detail.neededPerWeek', { amount: withUnit(told.neededPerWeek) }) });
  if (told.state !== 'done' && told.yourPerWeek !== null)
    facts.push({ icon: 'speedometer-outline', text: t('goals.detail.yourPerWeek', { amount: withUnit(told.yourPerWeek) }) });
  if (told.projected) facts.push({ icon: 'flag', text: t('goals.detail.finish', { date: short(told.projected) }) });

  // A measure goal (E16): its readings, each with the change from the one before.
  const measure = goal.kind === 'measure';
  const before = new Map<string, number>();
  if (measure) {
    let previous = goalStartValue(goal);
    for (const { entry, value } of replayGoalValues(goal, entries)) {
      before.set((entry as GoalProgress).id, previous);
      previous = value;
    }
  }
  const logLabel = measure ? t('goals.log.logReading') : t('goals.progress.addProgress');
  const history = [...entries].sort((a, b) =>
    a.date === b.date
      ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      : a.date < b.date
        ? 1
        : -1
  );

  return (
    <View style={styles.flex}>
      {/* Help sheets open at the page's level, not inside their card. */}
      <HelpHost bottomInset={bottomInset}>
        <ScrollView
          style={styles.flex}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            contentColumn,
            styles.side,
            { paddingTop: topInset, paddingBottom: bottomInset + space.xxl },
          ]}
        >
          <PageTopSpace />
          <View style={styles.overlineRow}>
            <Ionicons name={look.icon} size={14} color={color} />
            <AppText variant="overline" tone="muted" style={styles.overline}>
              {t(`goals.category.${goal.category}`)}
            </AppText>
          </View>
          <AppText variant="display" style={styles.title}>
            {goal.title}
          </AppText>

          {/* Where am I */}
          <Surface style={styles.hero}>
            <Ring fraction={fraction} color={color} />
            <View style={styles.heroText}>
              <View style={styles.valueRow}>
                <RollingNumber
                  text={unitFirst ? withUnit(goal.currentValue) : formatGoalNumber(goal.currentValue, locale)}
                  variant="numberMd"
                  rollIn={false}
                />
                {unit && !unitFirst ? (
                  <AppText variant="label" tone="muted" style={styles.valueUnit}>
                    {unitFor(formatGoalNumber(goal.currentValue, locale), unit)}
                  </AppText>
                ) : null}
              </View>
              <AppText variant="caption" tone="muted">
                {measure
                  ? `${formatGoalNumber(goal.startValue, locale)} → ${withUnit(goal.targetValue)}`
                  : `${t('goals.detailsCard.target')}: ${withUnit(goal.targetValue)}`}
              </AppText>
              <View style={styles.paceRow}>
                <PaceChip pace={told} fit />
                {told.state !== 'none' && (
                  <View style={styles.paceHelp}>
                    <HelpLink topic="pace" bottomInset={bottomInset} />
                  </View>
                )}
              </View>
            </View>
          </Surface>
          {facts.length > 0 && (
            <View style={styles.facts}>
              {facts.map(f => (
                <View key={f.text} style={styles.fact}>
                  <Ionicons name={f.icon} size={15} color={c.textMuted} />
                  <AppText variant="label" style={styles.factText}>
                    {f.text}
                  </AppText>
                </View>
              ))}
            </View>
          )}

          {(!done || finishing) && (
            <PressableScale
              onPress={() => !finishing && setLogging(true)}
              feel="tap"
              accessibilityLabel={logLabel}
              style={styles.logButton}
            >
              <LinearGradient
                colors={c.primaryGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[StyleSheet.absoluteFill, styles.pill]}
              />
              <Ionicons name="add" size={18} color={c.onPrimary} style={styles.buttonIcon} />
              <AppText variant="bodyStrong" tone="onPrimary">
                {logLabel}
              </AppText>
            </PressableScale>
          )}

          {/* The log just made, IN the page (GoalLogNote): what it was, Undo, a milestone. */}
          {note && (
            <Animated.View
              key="note"
              entering={FadeIn.duration(220)}
              exiting={FadeOut.duration(160)}
              style={styles.note}
            >
              <View style={styles.noteRow}>
                <Ionicons name="checkmark-circle" size={20} color={color} />
                <AppText variant="label" numberOfLines={1} style={styles.noteText}>
                  {t('goals.log.logged', { amount: note.amount })}
                </AppText>
                <UndoRing note={note} color={color} />
              </View>
              <GoalLogCaption note={note} />
            </Animated.View>
          )}

          {/* Everything below glides when the note comes and goes. */}
          <Animated.View layout={LinearTransition.duration(220)}>
            {/* Will I make it */}
            <PlanChart goal={goal} entries={entries} today={today} color={color} />

            {/* Milestones */}
            <Surface style={styles.block}>
              <AppText variant="titleSm">{t('goals.detail.milestones')}</AppText>
              <Milestones goal={goal} entries={entries} color={color} />
            </Surface>

            {/* History */}
            <Surface style={styles.block}>
              <AppText variant="titleSm">{t('goals.progress.progressHistory')}</AppText>
              {history.length === 0 ? (
                <AppText variant="body" tone="muted" italic style={styles.empty}>
                  {t('goals.progress.noProgress')}
                </AppText>
              ) : (
                history.map(entry => {
                  const { sign, value } = entryAmount(entry);
                  const when = parseDate(entry.date).toLocaleDateString(locale, {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  });
                  return (
                    <Animated.View
                      key={entry.id}
                      entering={FadeIn.duration(200)}
                      exiting={FadeOut.duration(160)}
                      layout={LinearTransition.duration(220)}
                      style={[styles.historyRow, { borderColor: c.border }]}
                    >
                      <View style={[styles.historyDot, { backgroundColor: color }]} />
                      <View style={styles.historyText}>
                        <AppText variant="bodyStrong">
                          {measure
                            ? withUnit(value)
                            : sign === '='
                              ? t('goals.progress.setTo', { value: withUnit(value) })
                              : `${sign}${withUnit(value)}`}
                        </AppText>
                        <AppText variant="caption" tone="muted" numberOfLines={2}>
                          {[when, measure ? changeText(value - (before.get(entry.id) ?? value)) : null, entry.note?.trim()]
                            .filter(Boolean)
                            .join(' · ')}
                        </AppText>
                      </View>
                      {/* The entry's real XP (stored since 2026-11-25); older entries show none — never a guess. */}
                      {typeof entry.xpAwarded === 'number' && entry.xpAwarded > 0 && (
                        <AppText variant="caption" tone="reward" style={styles.semibold}>
                          {t('achievements.card.xpReward', { xp: entry.xpAwarded })}
                        </AppText>
                      )}
                      <PressableScale
                        hitSlop={4}
                        onPress={() => {
                          feel('tap');
                          setDeleting(entry);
                        }}
                        feel={null}
                        pressScale={0.85}
                        accessibilityLabel={t('common.delete')}
                        style={styles.historyDelete}
                      >
                        <Ionicons name="trash-outline" size={16} color={c.textFaint} />
                      </PressableScale>
                    </Animated.View>
                  );
                })
              )}
            </Surface>

            <PressableScale
              onPress={() => setEditing(true)}
              feel="tap"
              accessibilityLabel={t('goals.editGoal')}
              style={[styles.editButton, { backgroundColor: c.track }]}
            >
              <Ionicons name="create-outline" size={16} color={c.text} style={styles.buttonIcon} />
              <AppText variant="bodyStrong">{t('goals.editGoal')}</AppText>
            </PressableScale>
          </Animated.View>
        </ScrollView>
        <PageTopBar onClose={onClose} label={t('common.close')} topInset={topInset} />
      </HelpHost>

      {logging && (
        <GoalLogSheet
          goal={goal}
          bottomInset={bottomInset}
          onClosed={() => setLogging(false)}
          onSave={(input, mode) => goalActions.log(goal, input, mode)}
        />
      )}

      {deleting && (
        <ConfirmSheet
          title={t('goals.progress.confirmDelete')}
          message={t('goals.progress.deleteMessage')}
          confirm={t('common.delete')}
          cancel={t('common.cancel')}
          icon="trash-outline"
          bottomInset={bottomInset}
          onClosed={() => setDeleting(null)}
          // The storage's delete: exact XP back, the value recalculated; a
          // completion it made is undone, milestones stay paid.
          onConfirm={() => goalActions.deleteEntry(deleting.id)}
        />
      )}

      {editing && (
        <GoalComposer
          goal={goal}
          today={today}
          bottomInset={bottomInset}
          onSubmit={async data => {
            await goalActions.saveGoal(goal, data);
          }}
          onClosed={() => setEditing(false)}
        />
      )}

    </View>
  );
}

// ---------------------------------------------------------------------------
// You vs. the plan
// ---------------------------------------------------------------------------

const CHART_H = 160;
/** Room for one date label under the chart. */
const AXIS_LABEL_W = 56;
const PAD_X = 6;
const PAD_Y = 14;

function PlanChart({
  goal,
  entries,
  today,
  color,
}: {
  goal: Goal;
  entries: GoalProgress[];
  today: DateString;
  color: string;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const pace = paceOf(goal, today);
  const deadline = goalDate(goal.targetDate);
  const unit = goal.unit.trim();
  const [width, setWidth] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const last = useRef<number | null>(null);

  const series = useMemo(() => goalSeries(goal, entries), [goal, entries]);
  const domain = chartDomain(goal, series, pace, today);
  const span = Math.max(1, daysBetween(domain.start, domain.end));
  const plotW = Math.max(1, width - PAD_X * 2);
  const x = (d: DateString) => PAD_X + (Math.max(0, daysBetween(domain.start, d)) / span) * plotW;
  const y = (v: number) =>
    PAD_Y + (1 - (v - domain.bottom) / Math.max(1e-9, domain.top - domain.bottom)) * (CHART_H - PAD_Y * 2);
  const current = series[series.length - 1]!;

  const draw = useSharedValue(0);
  useEffect(() => {
    draw.value = 0;
    draw.value = withDelay(250, withTiming(1, { duration: 1000, easing: Easing.out(Easing.cubic) }));
  }, [draw, width]);

  const paths = useMemo(() => {
    const you = Skia.Path.Make();
    series.forEach((p, i) => {
      if (i === 0) you.moveTo(x(p.date), y(p.value));
      else {
        // Steps: a count only changes when something is logged.
        you.lineTo(x(p.date), y(series[i - 1]!.value));
        you.lineTo(x(p.date), y(p.value));
      }
    });
    you.lineTo(x(today), y(current.value));
    const plan = Skia.Path.Make();
    if (deadline) {
      // From the goal's start value (0, or a measure goal's first reading).
      plan.moveTo(x(domain.start), y(goalStartValue(goal)));
      plan.lineTo(x(deadline), y(goal.targetValue));
    }
    const projection = Skia.Path.Make();
    if (pace.projected) {
      // Cut at the chart's edge when the finish lies beyond it.
      const tip = projectionEnd(current.value, goal.targetValue, today, pace.projected, domain.end);
      projection.moveTo(x(today), y(current.value));
      projection.lineTo(x(tip.date), y(tip.value));
    }
    const target = Skia.Path.Make();
    target.moveTo(PAD_X, y(goal.targetValue));
    target.lineTo(PAD_X + plotW, y(goal.targetValue));
    return { you, plan, projection, target };
    // x / y follow the width, the domain and the series.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, width, goal, pace.projected, today, deadline, domain.start, domain.end, domain.top, domain.bottom]);

  const indexAt = (px: number) => {
    let best = 0;
    let bestD = Infinity;
    series.forEach((p, i) => {
      const d = Math.abs(x(p.date) - px);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  };
  const choose = (i: number) => {
    if (last.current !== i) feel('tap');
    last.current = i;
    setPick(i);
  };
  const picked: SeriesPoint | null = pick === null ? null : (series[pick] ?? null);
  const short = (date: DateString) => shortDate(date, today, locale);
  // One label per date, at its own place, never on top of another (today wins).
  const ticks = width > 0
    ? axisLabels(
        [domain.start, today, ...(deadline ? [deadline] : [])].map(d => ({ date: d, x: x(d) })),
        today,
        width,
        AXIS_LABEL_W
      )
    : [];

  return (
    <Surface style={styles.block}>
      <AppText variant="titleSm">{t('goals.detail.paceTitle')}</AppText>
      <View style={styles.readout}>
        {picked ? (
          <AppText variant="label" numberOfLines={1}>
            {`${short(picked.date)} · ${formatGoalAmount(picked.value, unit, locale)}`}
          </AppText>
        ) : (
          <AppText variant="caption" tone="faint">
            {t('goals.detail.chartHint')}
          </AppText>
        )}
      </View>
      <View
        style={styles.chart}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => true}
        onResponderGrant={e => choose(indexAt(e.nativeEvent.locationX))}
        onResponderMove={e => choose(indexAt(e.nativeEvent.locationX))}
        accessible
        accessibilityLabel={`${t('goals.detail.paceTitle')}: ${formatGoalAmount(current.value, unit, locale)} / ${formatGoalAmount(goal.targetValue, unit, locale)}`}
      >
        {width > 0 && (
          <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
            <Path path={paths.target} style="stroke" strokeWidth={1} color={c.border} />
            {deadline && (
              <Path path={paths.plan} style="stroke" strokeWidth={1.5} color={c.textMuted}>
                <DashPathEffect intervals={[5, 5]} />
              </Path>
            )}
            {pace.projected && (
              <Path path={paths.projection} style="stroke" strokeWidth={2} color={color} opacity={0.6}>
                <DashPathEffect intervals={[1, 5]} />
              </Path>
            )}
            <Path
              path={paths.you}
              style="stroke"
              strokeWidth={2.5}
              strokeJoin="round"
              strokeCap="round"
              color={color}
              start={0}
              end={draw}
            />
            <Circle cx={x(today)} cy={y(current.value)} r={5} color={color} />
            <Circle cx={x(today)} cy={y(current.value)} r={8} color={color} opacity={0.25} />
            {picked && (
              <>
                <Path
                  path={(() => {
                    const p = Skia.Path.Make();
                    p.moveTo(x(picked.date), PAD_Y / 2);
                    p.lineTo(x(picked.date), CHART_H - 2);
                    return p;
                  })()}
                  style="stroke"
                  strokeWidth={1}
                  color={c.textFaint}
                />
                <Circle cx={x(picked.date)} cy={y(picked.value)} r={6} color={c.surface} />
                <Circle cx={x(picked.date)} cy={y(picked.value)} r={4} color={color} />
              </>
            )}
          </Canvas>
        )}
        {width > 0 && (
          <AppText variant="micro" tone="muted" style={[styles.targetLabel, { top: y(goal.targetValue) - 16 }]}>
            {formatGoalAmount(goal.targetValue, unit, locale)}
          </AppText>
        )}
      </View>
      <View style={[styles.axis, { borderColor: c.border }]}>
        {ticks.map(tick => (
          <AppText
            key={tick.date}
            variant="micro"
            tone={tick.date === today ? 'primary' : 'faint'}
            numberOfLines={1}
            style={[styles.axisLabel, { left: tick.left, width: AXIS_LABEL_W }]}
          >
            {tick.date === today ? t('common.dates.today') : short(tick.date)}
          </AppText>
        ))}
      </View>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendLine, { backgroundColor: color }]} />
          <AppText variant="caption" tone="muted" style={styles.legendText}>
            {t('goals.detail.you')}
          </AppText>
        </View>
        {deadline && (
          <View style={styles.legendItem}>
            <LegendMark kind="dash" color={c.textMuted} />
            <AppText variant="caption" tone="muted" style={styles.legendText}>
              {t('goals.detail.plan')}
            </AppText>
          </View>
        )}
        {pace.projected && (
          <View style={styles.legendItem}>
            <LegendMark kind="dots" color={color} />
            <AppText variant="caption" tone="muted" style={styles.legendText}>
              {t('goals.detail.finish', { date: short(pace.projected) })}
            </AppText>
          </View>
        )}
      </View>
    </Surface>
  );
}

/**
 * A dashed or dotted legend mark from small pieces — iOS does not draw a dashed
 * border on one side only (the marks came out invisible or solid).
 */
function LegendMark({ kind, color }: { kind: 'dash' | 'dots'; color: string }) {
  const pieces = kind === 'dash' ? 3 : 4;
  return (
    <View style={styles.legendMark}>
      {Array.from({ length: pieces }, (_, i) => (
        <View
          key={i}
          style={[kind === 'dash' ? styles.legendDashPiece : styles.legendDotPiece, { backgroundColor: color }]}
        />
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Milestones
// ---------------------------------------------------------------------------

function Milestones({ goal, entries, color }: { goal: Goal; entries: GoalProgress[]; color: string }) {
  const { t } = useI18n();
  const { c } = useDesign();
  const locale = t('common.locale');
  const unit = goal.unit.trim();
  const rows = useMemo(() => milestoneRows(goal, goalSeries(goal, entries)), [goal, entries]);
  // 100 %: what was really paid; not done yet — what finishing with the next
  // entry today would pay (by effort, O-8). Before E16 the target decided.
  const finishXp =
    goal.status === GoalStatus.COMPLETED
      ? (goal.completionXp ?? goalCompletionXP(goal.targetValue))
      : goalCompletionXPByEffort(
          Math.max(0, daysBetween(goalDate(goal.startDate) ?? todayString(), todayString())),
          entries.length + 1
        );
  // A goal younger than a week pays no completion bonus (goalCompletionGuard): the
  // 100 % row says from when it will; a completion that paid none shows no XP.
  const bonusFrom = goal.status === GoalStatus.COMPLETED ? null : goalCompletionPaysFrom(goal.createdAt);
  const finishLabel =
    goal.status === GoalStatus.COMPLETED
      ? finishXp > 0
        ? t('achievements.card.xpReward', { xp: finishXp })
        : ''
      : bonusFrom && bonusFrom > todayString()
        ? t('goals.detail.bonusFrom', {
            date: parseDate(bonusFrom).toLocaleDateString(locale, { day: 'numeric', month: 'short' }),
          })
        : t('achievements.card.xpReward', { xp: finishXp });
  const xpOf = (percent: number) =>
    percent === 100
      ? finishXp
      : percent === 25
        ? XP_REWARDS.GOALS.MILESTONE_25_PERCENT
        : percent === 50
          ? XP_REWARDS.GOALS.MILESTONE_50_PERCENT
          : XP_REWARDS.GOALS.MILESTONE_75_PERCENT;
  return (
    <View style={styles.milestones}>
      {rows.map(row => {
        const reached = row.reachedOn !== null;
        return (
          <View key={row.percent} style={styles.milestoneRow}>
            <View
              style={[
                styles.milestoneMark,
                reached ? { backgroundColor: color } : { borderWidth: 1.5, borderColor: c.textFaint },
              ]}
            >
              {reached && (
                <Ionicons name={row.percent === 100 ? 'trophy' : 'checkmark'} size={12} color={onHabitColor(color)} />
              )}
            </View>
            <AppText variant="bodyStrong" style={styles.milestonePercent}>
              {formatPercent(row.percent, locale)}
            </AppText>
            <AppText variant="caption" tone={reached ? 'muted' : 'faint'} style={styles.flex}>
              {reached
                ? t('goals.detail.reached', {
                    date: parseDate(row.reachedOn!).toLocaleDateString(locale, { day: 'numeric', month: 'short' }),
                  })
                : formatGoalAmount(comesWhole(unit) ? Math.ceil(row.at) : row.at, unit, locale)}
            </AppText>
            <AppText variant="caption" tone={reached ? 'reward' : 'faint'} style={styles.semibold}>
              {row.percent === 100 ? finishLabel : t('achievements.card.xpReward', { xp: xpOf(row.percent) })}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  side: { paddingHorizontal: space.xl },
  semibold: { fontFamily: fonts.semibold },
  pill: { borderRadius: radius.pill },
  overlineRow: { flexDirection: 'row', alignItems: 'center', marginTop: space.sm },
  overline: { marginLeft: 6 },
  title: { marginTop: space.sm },
  hero: { flexDirection: 'row', alignItems: 'center', marginTop: space.xl },
  heroText: { flex: 1, marginLeft: space.lg },
  valueRow: { flexDirection: 'row', alignItems: 'flex-end' },
  valueUnit: { marginLeft: 6, marginBottom: 6 },
  paceRow: { flexDirection: 'row', alignItems: 'center', marginTop: space.sm },
  // Its touch area reaches 13 points past the mark on both sides: on a small phone, beside the longer
  // Spanish words, the mark stood outside the card.
  paceHelp: { marginLeft: -space.xs, marginRight: -13 },
  facts: { marginTop: space.md, gap: space.sm, paddingHorizontal: space.xs },
  fact: { flexDirection: 'row', alignItems: 'center' },
  factText: { marginLeft: space.sm, flex: 1 },
  logButton: {
    flexDirection: 'row',
    height: 50,
    marginTop: space.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  buttonIcon: { marginRight: 6 },
  block: { marginTop: space.lg },
  note: { marginTop: space.md, paddingHorizontal: space.xs },
  noteRow: { flexDirection: 'row', alignItems: 'center' },
  noteText: { marginLeft: space.sm, flexShrink: 1, fontFamily: fonts.semibold },
  empty: { marginTop: space.md },
  readout: { height: 22, justifyContent: 'center', marginTop: 2, marginBottom: space.sm },
  chart: { height: CHART_H },
  targetLabel: { position: 'absolute', right: 0 },
  axis: { height: 22, borderTopWidth: StyleSheet.hairlineWidth },
  axisLabel: { position: 'absolute', top: 4, textAlign: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  legendText: { marginLeft: 6 },
  legendLine: { width: 16, height: 2.5, borderRadius: radius.xs },
  legendMark: { width: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  legendDashPiece: { width: 4, height: 1.5, borderRadius: radius.xs },
  legendDotPiece: { width: 2, height: 2, borderRadius: radius.pill },
  milestones: { marginTop: space.md },
  milestoneRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.sm },
  milestoneMark: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestonePercent: { width: 56, marginLeft: space.md },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: space.xs,
  },
  historyDot: { width: 8, height: 8, borderRadius: radius.pill },
  historyText: { flex: 1, marginLeft: space.md },
  historyDelete: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -space.sm,
    marginLeft: space.xs,
  },
  editButton: {
    flexDirection: 'row',
    height: 48,
    marginTop: space.xl,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
