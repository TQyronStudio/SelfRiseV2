/**
 * The sentence under a finished goal (GoalDoneWindow, technical-guides:Goals.md): what it took.
 * "14 steps, the first on October 24." — a fact about this one goal is worth more than a praise
 * that would fit all of them. With nothing to tell (one log, or all on the day it was finished)
 * it is one of two that are true of every goal, always the same one for the same goal.
 * Pure; tested in __tests__/goalMessage.test.ts.
 */
import type { TFunction } from 'i18next';
import type { Goal, GoalProgress } from '@/src/types/goal';
import { parseDate } from '@/src/utils/date';

export const GOAL_MESSAGES = 2;

/** Spread over goals by the whole id: they are UUIDs, all 36 long. */
export function goalMessageNumber(goalId: string): number {
  let sum = 0;
  for (let i = 0; i < goalId.length; i++) {
    sum = (sum * 31 + goalId.charCodeAt(i)) % 1_000_003;
  }
  return 1 + (sum % GOAL_MESSAGES);
}

export function goalMessage(
  goal: Pick<Goal, 'id' | 'unit'>,
  /** The day it was finished. */
  done: string,
  entries: readonly Pick<GoalProgress, 'goalId' | 'date' | 'progressType'>[],
  t: TFunction
): string {
  const days = entries
    .filter(e => e.goalId === goal.id && e.progressType !== 'subtract')
    .map(e => e.date)
    .sort();
  const first = days[0];
  if (days.length > 1 && first! < done) {
    const sentence = t('goals.completion.steps', {
      count: days.length,
      date: parseDate(first!).toLocaleDateString(t('common.locale'), {
        day: 'numeric',
        month: 'long',
        ...(first!.slice(0, 4) !== done.slice(0, 4) ? { year: 'numeric' } : {}),
      }),
    });
    // A goal of 10,000 steps does not get "14 steps" under it.
    const unit = goal.unit.trim().toLowerCase();
    const words = sentence.toLowerCase().split(/[\s,.]+/);
    if (!unit || !words.includes(unit)) return sentence;
  }
  return t(`goals.completion.message${goalMessageNumber(goal.id)}`);
}
