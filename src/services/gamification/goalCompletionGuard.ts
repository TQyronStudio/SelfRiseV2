/**
 * Two guards on the goal completion bonus (release audit 7.1.0, Petr 2026-12-18).
 *
 * GOAL_COMPLETION is exempt from every XP limit (a real goal takes weeks — capping
 * it would punish the one big moment). That left a farm: create a goal "1", finish
 * it with one tap (+250 XP), delete it, repeat. The bonus is paid only when
 *   1. the goal is at least a week old on the day it is completed — the same week
 *      as goal trophies (`isGoalOldEnoughForTrophies`, E29), and
 *   2. fewer than MAX_PAID_GOAL_COMPLETIONS_PER_DAY bonuses were paid today — so 50
 *      goals created at once cannot be "finished" together a week later.
 * A blocked completion still completes the goal; it pays 0 and stores 0, so undoing
 * it takes nothing back. Progress and milestone XP keep their own rules.
 */
import { DateString } from '../../types/common';
import { addWeeks, formatDateToString } from '../../utils/date';
import { GOAL_TROPHY_MIN_AGE_DAYS, isGoalOldEnoughForTrophies } from '../achievements/goalAge';

export const GOAL_COMPLETION_MIN_AGE_DAYS = GOAL_TROPHY_MIN_AGE_DAYS;
export const MAX_PAID_GOAL_COMPLETIONS_PER_DAY = 3;

export type GoalCompletionBlock = 'too_young' | 'daily_limit' | null;

/** Why this completion pays no bonus, or null when it pays. */
export function goalCompletionBlock(
  createdAt: Date | string | undefined,
  completedOn: DateString,
  paidToday: number
): GoalCompletionBlock {
  if (!isGoalOldEnoughForTrophies(createdAt, completedOn)) return 'too_young';
  if (paidToday >= MAX_PAID_GOAL_COMPLETIONS_PER_DAY) return 'daily_limit';
  return null;
}

/** The first day a completion of this goal pays its bonus (null = already does). */
export function goalCompletionPaysFrom(createdAt: Date | string | undefined): DateString | null {
  if (!createdAt) return null;
  const created = createdAt instanceof Date ? createdAt : new Date(createdAt);
  if (isNaN(created.getTime())) return null;
  // 7 days = one week (GOAL_COMPLETION_MIN_AGE_DAYS); addWeeks keeps the string type.
  return addWeeks(formatDateToString(created), GOAL_COMPLETION_MIN_AGE_DAYS / 7);
}
