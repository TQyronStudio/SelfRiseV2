/**
 * Which goal stands on Home (technical-guides:Home.md, "Řádek cíle"): ONE, so the page does
 * not grow with every goal. The nearest deadline still ahead; without one the goal nobody has
 * touched for the longest time: that is the one a person forgets.
 */
import type { DateString } from '@/src/types/common';
import type { Goal, GoalProgress } from '@/src/types/goal';
import { goalDate } from '@/src/utils/goalCalculations';

const time = (at: Date | string | number) => new Date(at).getTime() || 0;

/** `goals`: the active ones, in the user's order (it decides between equals). */
export function goalForHome(
  goals: readonly Goal[],
  progress: readonly GoalProgress[],
  today: DateString
): Goal | null {
  const ahead = goals
    .map(goal => ({ goal, date: goalDate(goal.targetDate) }))
    .filter(({ date }) => date !== null && date >= today)
    .sort((a, b) => (a.date! < b.date! ? -1 : a.date! > b.date! ? 1 : 0));
  if (ahead[0]) return ahead[0].goal;

  // A passed deadline is no nearer than none: it would hold the place for ever.
  const touched = new Map(goals.map(goal => [goal.id, time(goal.createdAt)]));
  for (const entry of progress) {
    const last = touched.get(entry.goalId);
    if (last !== undefined)
      touched.set(entry.goalId, Math.max(last, time(entry.createdAt)));
  }
  return (
    [...goals].sort((a, b) => touched.get(a.id)! - touched.get(b.id)!)[0] ??
    null
  );
}

/**
 * The goal is chosen for the day, and again when the goals or their deadlines change. Not
 * after a log: the goal just touched would leave from under the finger, with its Undo.
 */
export function choiceKey(goals: readonly Goal[], today: DateString): string {
  return [
    today,
    ...goals.map(goal => `${goal.id}@${goal.targetDate ?? ''}`),
  ].join('|');
}
