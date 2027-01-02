/**
 * A goal card in the new look (migration E14, from the Design Lab's goalParts
 * GoalCard / PaceChip). Top to bottom:
 *   - the goal's icon and colour (its category, goalLook), name, "Health · by 31 Dec"
 *     and "⋯" (detail / edit / delete — the old card's four buttons, R-4c);
 *   - the value, "/ target unit", the percent (numbers roll only on a change, P44);
 *   - the track (GoalTrack): fill, the 25 / 50 / 75 % notches, today's place on the plan;
 *   - the pace in words (goalCalculations.paceOf — one rule, P37): on pace / N days
 *     ahead / N days behind (warm, never red) / deadline passed, and the days left;
 *   - one-tap amounts (quickAmounts from the target) and "Other" (the log sheet);
 *   - after a log, the confirmation IN the card (GoalLogNote): the tapped amount
 *     turns into a check, a round Undo with a draining ring waits at the row's
 *     end, and a milestone / "XP tomorrow" line appears under it when it applies.
 * Memoised: a log re-renders only its own card (P42); it reads no data context.
 */
import React, { memo, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { fonts, radius, space, withAlpha } from '@/src/design/tokens';
import { goalLook } from '@/src/constants/goalLook';
import { Goal } from '@/src/types/goal';
import { DateString } from '@/src/types/common';
import { fractionOf, goalDate, Pace, paceOf, percentOf, quickAmounts } from '@/src/utils/goalCalculations';
import { parseDate } from '@/src/utils/date';
import { registerXpOrigin } from '@/src/services/xpDisplay/xpOriginRegistry';
import { feel } from '@/src/services/feelService';
import {
  AppText,
  Chip,
  IconBadge,
  PressableScale,
  RollingNumber,
  Surface,
} from '@/src/components/ui';
import {
  formatGoalAmount,
  unitFor,
  formatGoalNumber,
  unitGoesFirst,
} from '@/src/screens/goals/goalsPageLogic';
import type { GoalLogNote } from '@/src/hooks/useGoalActions';
import { CARD_GLIDE_MS, GoalLogCaption, UndoRing } from './GoalLogNote';
import { GoalTrack } from './GoalTrack';
import { formatPercent } from '@/src/utils/percent';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

/** How long a tapped amount shows its check. */
const CHECK_MS = 650;
/**
 * A line comes under the buttons and goes again (GoalLogCaption): the card's frame opens and
 * closes with it, and the cards under it (GoalsPage) move with the frame — one transition.
 */
export const cardGlide = () => LinearTransition.duration(CARD_GLIDE_MS);

/** The card's actions — one stable object from the page (P42). */
export interface GoalCardActions {
  open: (goal: Goal) => void;
  more: (goal: Goal) => void;
  /** One-tap log of a usual amount. */
  quick: (goal: Goal, amount: number) => void;
  /** The log sheet (another amount, subtract, set, a note, an earlier date). */
  other: (goal: Goal) => void;
}

/** "by 31 Dec" / "No deadline". */
export function deadlineText(
  targetDate: string | undefined,
  t: ReturnType<typeof useI18n>['t']
): string {
  const date = goalDate(targetDate);
  if (!date) return t('goals.card.noDeadline');
  return t('goals.card.by', {
    date: parseDate(date).toLocaleDateString(t('common.locale'), {
      day: 'numeric',
      month: 'short',
    }),
  });
}

// ---------------------------------------------------------------------------
// Pace chip — kind words, a shape for each state
// ---------------------------------------------------------------------------

export function PaceChip({ pace, fit = false }: { pace: Pace; fit?: boolean }) {
  const { t } = useI18n();
  switch (pace.state) {
    case 'ahead':
      return (
        <Chip fit={fit} tone="success" icon="trending-up" label={t('goals.pace.ahead', { count: pace.days })} />
      );
    case 'behind':
      return (
        <Chip fit={fit} tone="flame" icon="time-outline" label={t('goals.pace.behind', { count: -pace.days })} />
      );
    case 'overdue':
      return <Chip fit={fit} tone="flame" icon="flag-outline" label={t('goals.pace.overdue')} />;
    case 'onPace':
      return <Chip fit={fit} tone="primary" icon="checkmark-circle" label={t('goals.pace.onPace')} />;
    case 'done':
      return <Chip fit={fit} tone="reward" icon="trophy" label={t('goals.completion.statusCompleted')} />;
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Goal card
// ---------------------------------------------------------------------------

interface GoalCardProps {
  goal: Goal;
  today: DateString;
  /** Just created or edited: glows twice in its colour as it arrives. */
  fresh: boolean;
  /**
   * Just reached: the goal as it was before (useFinishing). The bar fills up, the rows under it
   * stay as they were and log nothing more: "Completed" is the window's news.
   */
  finishing: Goal | null;
  actions: GoalCardActions;
  /** This goal's last log, while it can be taken back (null on every other card). */
  note: GoalLogNote | null;
}

function GoalCardView({ goal, today, fresh, finishing, actions, note }: GoalCardProps) {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const look = goalLook(goal.category);
  const color = c.habit[look.color];
  const now = paceOf(goal, today);
  const done = now.state === 'done';
  const pace = finishing ? paceOf(finishing, today) : now;
  const fraction = fractionOf(goal);
  const percent = percentOf(fraction);
  const unit = goal.unit.trim();
  const unitFirst = unitGoesFirst(unit, locale);
  // A measure goal logs a reading (E16): one wide button, no amounts.
  const measure = goal.kind === 'measure';
  const quick = measure ? [] : quickAmounts(goal.targetValue);

  const arrive = useSharedValue(0);
  useEffect(() => {
    if (!fresh) return;
    arrive.value = withDelay(
      380,
      withSequence(
        withTiming(1, { duration: 260 }),
        withTiming(0.2, { duration: 320 }),
        withTiming(1, { duration: 260 }),
        withTiming(0, { duration: 700 })
      )
    );
  }, [fresh, arrive]);
  const arriveStyle = useAnimatedStyle(() => ({ opacity: arrive.value }));

  const meta = `${t(`goals.category.${goal.category}`)} · ${deadlineText(goal.targetDate, t)}`;

  return (
    <PressableScale
      pressScale={0.985}
      feel={null}
      pressDelay={110}
      onPress={() => actions.open(goal)}
      accessibilityLabel={`${goal.title}, ${formatPercent(percent, locale)}`}
      // On iOS an accessible card hides its buttons: they are its actions.
      accessibilityActions={[
        ...(done
          ? []
          : [
              ...quick.map(amount => ({ name: `quick:${amount}`, label: `+${formatGoalNumber(amount, locale)}` })),
              { name: 'other', label: measure ? t('goals.log.logReading') : t('goals.card.other') },
            ]),
        ...(note ? [{ name: 'undo', label: t('goals.log.undo') }] : []),
        { name: 'more', label: t('habits.list.more') },
      ]}
      onAccessibilityAction={e => {
        const name = e.nativeEvent.actionName;
        if (name === 'undo') note?.undo();
        else if (name === 'more') actions.more(goal);
        else if (name === 'other') actions.other(goal);
        else if (name.startsWith('quick:')) actions.quick(goal, Number(name.slice(6)));
      }}
    >
      <Surface layout={cardGlide()} style={styles.card}>
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.cardGlow,
            { borderColor: color, backgroundColor: withAlpha(color, 0.12) },
            arriveStyle,
          ]}
        />
        <View style={styles.head}>
          <IconBadge icon={look.icon} color={color} size={42} />
          <View style={styles.headText}>
            <AppText variant="bodyStrong" numberOfLines={2}>
              {goal.title}
            </AppText>
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {meta}
            </AppText>
          </View>
          <PressableScale
            onPress={() => actions.more(goal)}
            feel={null}
            pressScale={0.85}
            accessibilityLabel={t('habits.list.more')}
            style={styles.more}
          >
            <Ionicons name="ellipsis-horizontal" size={18} color={c.textMuted} />
          </PressableScale>
        </View>

        <View style={styles.valueRow}>
          <RollingNumber
            text={
              unitFirst
                ? formatGoalAmount(goal.currentValue, unit, locale)
                : formatGoalNumber(goal.currentValue, locale)
            }
            variant="numberMd"
            rollIn={false}
          />
          <AppText variant="label" tone="muted" numberOfLines={1} style={styles.target}>
            {measure
              ? `${unit && !unitFirst ? `${unitFor(formatGoalNumber(goal.currentValue, locale), unit)} ` : ''}→ ${formatGoalAmount(goal.targetValue, unit, locale)}`
              : `/ ${formatGoalAmount(goal.targetValue, unit, locale)}`}
          </AppText>
          <View style={styles.flex} />
          <RollingNumber
            text={formatPercent(percent, locale)}
            variant="label"
            tone="muted"
            rollIn={false}
            align="right"
            style={styles.percent}
          />
        </View>

        <GoalTrack fraction={fraction} expected={pace.expected} color={color} />

        <View style={styles.paceRow}>
          <PaceChip pace={pace} />
          {pace.daysLeft !== null && (
            <AppText variant="caption" tone="muted" style={styles.daysLeft}>
              {t('goals.pace.daysLeft', { count: pace.daysLeft })}
            </AppText>
          )}
        </View>

        {(!done || finishing) && (
          <View style={styles.quickRow}>
            {quick.map(amount => (
              <QuickButton
                key={amount}
                label={`+${formatGoalNumber(amount, locale)}`}
                color={color}
                goalId={goal.id}
                checkKey={note?.mode === 'add' && note.value === amount ? note.key : null}
                disabled={finishing !== null}
                onPress={() => actions.quick(goal, amount)}
              />
            ))}
            {measure ? (
              <QuickButton
                label={t('goals.log.logReading')}
                icon="create-outline"
                color={color}
                wide
                goalId={goal.id}
                checkKey={note?.key ?? null}
                disabled={finishing !== null}
                onPress={() => actions.other(goal)}
              />
            ) : (
              <QuickButton
                label={t('goals.card.other')}
                icon="keypad-outline"
                color={c.textMuted}
                quiet
                disabled={finishing !== null}
                onPress={() => actions.other(goal)}
              />
            )}
            {note && (
              <UndoRing key="undo" note={note} color={color} />
            )}
          </View>
        )}
        {note && <GoalLogCaption note={note} />}
      </Surface>
    </PressableScale>
  );
}

export const GoalCard = memo(GoalCardView);

/** A one-tap amount — also on Home (GoalRow). */
export function QuickButton({
  label,
  icon,
  color,
  quiet = false,
  wide = false,
  goalId,
  checkKey = null,
  disabled = false,
  onPress,
}: {
  label: string;
  icon?: IoniconName;
  color: string;
  quiet?: boolean;
  /** Fills the row (a measure goal's one "Log a reading"). */
  wide?: boolean;
  /** Set on an amount button: its sparks start here (xpOriginRegistry). */
  goalId?: string;
  /** A log this button made (its note key): the label turns into a check for a moment. */
  checkKey?: number | null;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { c } = useDesign();
  const ref = useRef<View>(null);
  // The check: the label fades out, a check pops in its place (same width — the
  // row does not move), then the label returns.
  const check = useSharedValue(0);
  const pop = useSharedValue(1);
  useEffect(() => {
    if (checkKey === null) return;
    // A fade is not motion: the check shows with reduce motion too (the pop does not).
    const fade = { reduceMotion: ReduceMotion.Never };
    check.value = withSequence(
      ReduceMotion.Never,
      withTiming(1, { duration: 120, ...fade }),
      withDelay(CHECK_MS, withTiming(0, { duration: 220, ...fade }), ReduceMotion.Never)
    );
    pop.value = withSequence(withTiming(0.6, { duration: 0 }), withSpring(1, { damping: 9, stiffness: 320, mass: 1 }));
  }, [checkKey, check, pop]);
  const labelStyle = useAnimatedStyle(() => ({ opacity: 1 - check.value }));
  const checkStyle = useAnimatedStyle(() => ({
    opacity: check.value,
    transform: [{ scale: pop.value }],
  }));
  const press = () => {
    if (disabled) return;
    feel('tap');
    if (goalId && ref.current) {
      ref.current.measureInWindow((x, y, w, h) =>
        registerXpOrigin({ source: 'goal_progress', sourceId: goalId }, { x: x + w / 2, y: y + h / 2 })
      );
    }
    onPress();
  };
  return (
    <View ref={ref} collapsable={false} style={wide ? styles.wide : undefined}>
      <PressableScale
        feel={null}
        pressScale={0.92}
        accessibilityLabel={label}
        onPress={press}
        style={[
          styles.quick,
          {
            backgroundColor: quiet ? c.track : withAlpha(color, 0.12),
            borderColor: quiet ? c.track : withAlpha(color, 0.33),
          },
        ]}
      >
        <Animated.View style={[styles.quickInner, labelStyle]}>
          {icon && (
            <Ionicons name={icon} size={15} color={quiet ? c.textMuted : c.text} style={styles.quickIcon} />
          )}
          <AppText variant="label" numberOfLines={1} style={styles.quickLabel}>
            {label}
          </AppText>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.quickCheck, checkStyle]}>
          <Ionicons name="checkmark-circle" size={22} color={color} />
        </Animated.View>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    padding: space.lg,
    borderRadius: radius.lg,
  },
  cardGlow: {
    borderRadius: radius.lg,
    borderWidth: 2,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headText: {
    flex: 1,
    marginLeft: space.md,
  },
  more: {
    width: 36,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -space.sm,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: space.md,
  },
  target: {
    marginLeft: 6,
    marginBottom: 5,
    flexShrink: 1,
  },
  percent: {
    fontFamily: fonts.semibold,
  },
  paceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.sm,
  },
  daysLeft: {
    marginLeft: space.sm,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    marginTop: space.md,
  },
  quick: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  wide: { flex: 1 },
  quickInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quickCheck: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickIcon: {
    marginRight: 6,
  },
  quickLabel: {
    fontFamily: fonts.semibold,
  },
});
