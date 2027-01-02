/**
 * Home: one goal as one low row, right under today's habits (technical-guides:Home.md,
 * "Řádek cíle"). A goal made in the intro was nowhere on Home, and who does not see a goal
 * forgets it (2027-01-01). One row, not a card: Home must not grow.
 *
 * - Which goal: goalRowLogic. Nobody without an active goal sees the row.
 * - The log is the Goals tab's own (useGoalActions): its queue, its XP, its touches, the
 *   milestones, the window "Goal reached". The bar is GoalTrack, so the light to a notch runs
 *   here as well.
 * - Nothing on the page moves with a log. Undo stands for its five seconds over the goal's
 *   icon, and what the motion cannot say (a milestone, no XP left today) over its name.
 * - A reached goal stays with its full bar until its window is there (useFinishing).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { goalLook } from '@/src/constants/goalLook';
import { useDesign } from '@/src/contexts/ThemeContext';
import { radius, space, type, withAlpha } from '@/src/design/tokens';
import { GoalLogNote, useGoalActions } from '@/src/hooks/useGoalActions';
import { useGoalsData } from '@/src/hooks/useGoalsData';
import { useI18n } from '@/src/hooks/useI18n';
import { useToday } from '@/src/hooks/useToday';
import { formatGoalNumber } from '@/src/screens/goals/goalsPageLogic';
import type { LogMode } from '@/src/screens/goals/goalsPageLogic';
import { AddGoalProgressInput, Goal, GoalStatus } from '@/src/types/goal';
import {
  fractionOf,
  paceOf,
  percentOf,
  quickAmounts,
} from '@/src/utils/goalCalculations';
import { formatPercent } from '@/src/utils/percent';
import {
  AppText,
  Arrive,
  IconBadge,
  PressableScale,
  RollingNumber,
  Surface,
} from '@/src/components/ui';
import { QuickButton } from '@/src/components/goals/page/GoalCard';
import { UndoRing } from '@/src/components/goals/page/GoalLogNote';
import { GoalTrack } from '@/src/components/goals/page/GoalTrack';
import { useFinishing } from '@/src/components/goals/page/useFinishing';
import { choiceKey, goalForHome } from './goalRowLogic';

/** The goal's icon, and Undo in its place. */
const BADGE = 40;

interface GoalRowProps {
  /** A measure goal logs a reading: its sheet covers the whole page, so the page opens it. */
  onLogReading: (
    goal: Goal,
    save: (input: AddGoalProgressInput, mode: LogMode) => void
  ) => void;
}

export function GoalRow({ onLogReading }: GoalRowProps) {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const router = useRouter();
  const today = useToday();
  const { goals, progress } = useGoalsData();
  const { log, note: lastNote } = useGoalActions();
  const finishing = useFinishing(goals);
  const active = useMemo(
    () =>
      goals.filter(g => g.status === GoalStatus.ACTIVE || finishing.has(g.id)),
    [goals, finishing]
  );

  const key = choiceKey(active, today);
  const [chosen, setChosen] = useState<{ key: string; id: string | null }>({
    key: '',
    id: null,
  });
  let id = chosen.id;
  if (chosen.key !== key) {
    // While rendering: a frame with the goal that is gone would be a jump.
    id = goalForHome(active, progress, today)?.id ?? null;
    setChosen({ key, id });
  }
  const goal = active.find(g => g.id === id);
  const note = goal && lastNote?.goalId === goal.id ? lastNote : null;
  const news = useNews(note);
  if (!goal) return null;

  const look = goalLook(goal.category);
  const color = c.habit[look.color];
  const measure = goal.kind === 'measure';
  const before = finishing.get(goal.id) ?? null;
  const amount = quickAmounts(goal.targetValue)[0]!;
  const now = formatGoalNumber(goal.currentValue, locale);
  const target = formatGoalNumber(goal.targetValue, locale);
  const add = () =>
    log(
      goal,
      {
        goalId: goal.id,
        value: amount,
        note: '',
        date: today,
        progressType: 'add',
      },
      'add'
    );
  const read = () =>
    onLogReading(goal, (input, mode) => log(goal, input, mode));
  const addLabel = measure
    ? t('goals.log.logReading')
    : `+${formatGoalNumber(amount, locale)}`;

  return (
    <PressableScale
      pressScale={0.985}
      pressDelay={60}
      onPress={() => router.push(`/goal-stats?goalId=${goal.id}` as never)}
      accessibilityLabel={`${t('home.goalRow')}: ${goal.title}, ${now} / ${target} ${goal.unit.trim()}, ${formatPercent(percentOf(fractionOf(goal)), locale)}`}
      // On iOS an accessible row hides its buttons: they are its actions.
      accessibilityActions={[
        ...(before ? [] : [{ name: 'add', label: addLabel }]),
        ...(note ? [{ name: 'undo', label: t('goals.log.undo') }] : []),
      ]}
      onAccessibilityAction={e => {
        if (e.nativeEvent.actionName === 'undo') note?.undo();
        else if (e.nativeEvent.actionName === 'add') (measure ? read : add)();
      }}
      style={styles.gap}
    >
      <Surface style={styles.row}>
        <View style={styles.badge}>
          <View style={{ opacity: note ? 0 : 1 }}>
            <IconBadge icon={look.icon} color={color} size={BADGE} />
          </View>
          {/* The layer stays: gone with the ring, it would take the ring's own leaving with it. */}
          <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            {note && <UndoRing key={note.key} note={note} color={color} />}
          </View>
        </View>
        {/* Another goal is another bar: it must not run from the one before. */}
        <View key={goal.id} style={styles.middle}>
          <View style={styles.words}>
            {news ? (
              <Arrive key={news} style={styles.flex} duration={220}>
                <AppText variant="label" numberOfLines={1} fit>
                  {news}
                </AppText>
              </Arrive>
            ) : (
              <AppText
                variant="bodyStrong"
                numberOfLines={1}
                style={styles.flex}
              >
                {goal.title}
              </AppText>
            )}
            <RollingNumber
              text={now}
              variant="label"
              rollIn={false}
              align="right"
              style={styles.value}
            />
            <AppText variant="label" tone="muted">
              {measure ? ` → ${target}` : `/${target}`}
            </AppText>
          </View>
          <GoalTrack
            fraction={fractionOf(goal)}
            expected={paceOf(before ?? goal, today).expected}
            color={color}
          />
        </View>
        {measure ? (
          <PressableScale
            onPress={() => !before && read()}
            pressScale={0.92}
            accessibilityLabel={addLabel}
            style={[
              styles.read,
              {
                backgroundColor: withAlpha(color, 0.12),
                borderColor: withAlpha(color, 0.33),
              },
            ]}
          >
            <Ionicons name="create-outline" size={18} color={c.text} />
          </PressableScale>
        ) : (
          <QuickButton
            label={addLabel}
            color={color}
            goalId={goal.id}
            checkKey={note?.key ?? null}
            disabled={before !== null}
            onPress={add}
          />
        )}
      </Surface>
    </PressableScale>
  );
}

/** What the log did that no motion says; a milestone once its light is in the notch. */
function useNews(note: GoalLogNote | null): string | null {
  const { t } = useI18n();
  const [told, setTold] = useState<number | null>(null);
  const key = note?.key ?? null;
  const wait = note && note.milestone !== null ? note.lightMs : 0;
  useEffect(() => {
    if (key === null) return undefined;
    const timer = setTimeout(() => setTold(key), wait);
    return () => clearTimeout(timer);
  }, [key, wait]);
  if (!note || told !== note.key) return null;
  if (note.milestone !== null) return t(`goals.log.milestone${note.milestone}`);
  return note.noXp ? t('home.goalRowNoXp') : null;
}

const styles = StyleSheet.create({
  gap: { marginTop: space.lg },
  flex: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    borderRadius: radius.md + 4,
  },
  badge: { width: BADGE, height: BADGE },
  middle: { flex: 1, marginHorizontal: space.md },
  words: {
    flexDirection: 'row',
    alignItems: 'center',
    // The news over the name is smaller: the row, and the page under it, must not move.
    minHeight: type.bodyStrong.lineHeight,
  },
  value: { marginLeft: space.sm },
  read: {
    width: 44,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
