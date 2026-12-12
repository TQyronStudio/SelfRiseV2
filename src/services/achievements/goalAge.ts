/**
 * Goal trophies count a goal only once it is a week old (E29, Petr 2026-10-31).
 *
 * Without it a goal with target 1 could be created and "completed" in seconds.
 * The age is measured TODAY, not at completion (Petr 2026-12-12): a goal finished
 * on day 2 counts on the day it turns 7 days old. XP is never affected.
 */
import { DateString } from '../../types/common';
import { formatDateToString, subtractDays } from '../../utils/date';

export const GOAL_TROPHY_MIN_AGE_DAYS = 7;

/**
 * True when the goal was created at least GOAL_TROPHY_MIN_AGE_DAYS calendar days
 * before `todayDate` (local dates). A goal without a readable creation date counts
 * — that can only be old data, and the rule is there to stop new shortcuts.
 */
export function isGoalOldEnoughForTrophies(
  createdAt: Date | string | undefined,
  todayDate: DateString
): boolean {
  if (!createdAt) return true;
  const created = createdAt instanceof Date ? createdAt : new Date(createdAt);
  if (isNaN(created.getTime())) return true;
  return formatDateToString(created) <= subtractDays(todayDate, GOAL_TROPHY_MIN_AGE_DAYS);
}
