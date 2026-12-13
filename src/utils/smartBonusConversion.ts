/**
 * Smart Bonus Conversion — the app's make-up pairing (moved here unchanged from
 * useHabitsData, 2026-12-13, so the trophy check can use the same rule the
 * screens show).
 *
 * Within each Monday–Sunday week, a missed PAST planned day is paired 1:1,
 * oldest first, with a completion on an unplanned day of that week: the bonus
 * becomes a make-up (`isConverted`, `convertedFromDate`), the missed day is
 * marked `isCovered`. Unpaired missed days come back as `completed: false`.
 *
 * Speed (2026-12-13): the trophy check runs this over a habit's whole history,
 * so lookups go through Maps and the week is found from its Monday instead of
 * building all 7 dates per completion. The result is identical to the original
 * (guarded by smartBonusConversion.test.ts against a verbatim copy of it).
 */
import { DateString } from '../types/common';
import { Habit, HabitCompletion } from '../types/habit';
import { formatDateToString, getDayOfWeekFromDateString, getWeekDates, getWeekStart } from './date';
import { wasScheduledOnDate } from './habitImmutability';

export function applySmartBonusConversion(habit: Habit, completions: HabitCompletion[]): HabitCompletion[] {
  // Group completions by week (Monday = key)
  const weeklyCompletions = new Map<string, HabitCompletion[]>();
  for (const completion of completions) {
    const weekKey = getWeekStart(completion.date);
    const week = weeklyCompletions.get(weekKey);
    if (week) week.push(completion);
    else weeklyCompletions.set(weekKey, [completion]);
  }

  // Only PAST days count as missed for make-up pairing — today is still in
  // progress, so a bonus must not be consumed to "cover" a day the user can
  // still complete (N-4.2). Days before habit creation never count.
  const todayStr = formatDateToString(new Date());
  const habitCreationDate = habit.createdAt instanceof Date ? habit.createdAt : new Date(habit.createdAt);
  const creationDateString = formatDateToString(habitCreationDate);

  const convertedCompletions: HabitCompletion[] = [];

  weeklyCompletions.forEach((weekCompletions, weekKey) => {
    // The first completion of each date, as the original `find` returned it.
    const byDate = new Map<DateString, HabitCompletion>();
    for (const c of weekCompletions) if (!byDate.has(c.date)) byDate.set(c.date, c);

    const missedScheduledDays: DateString[] = [];
    const bonusCompletions: HabitCompletion[] = [];

    for (const date of getWeekDates(weekKey)) {
      // IMMUTABILITY PRINCIPLE: Use historical scheduled days for each date
      const isScheduled = wasScheduledOnDate(habit, date, getDayOfWeekFromDateString(date));
      const completion = byDate.get(date);
      if (isScheduled) {
        if (!completion?.completed && date < todayStr && date >= creationDateString) {
          missedScheduledDays.push(date);
        }
      } else if (completion?.completed) {
        bonusCompletions.push(completion);
      }
    }

    // Pair missed scheduled days with bonus completions chronologically (1:1)
    const sortedMissed = [...missedScheduledDays].sort();
    const sortedBonuses = [...bonusCompletions].sort((a, b) => a.date.localeCompare(b.date));
    const pairCount = Math.min(sortedMissed.length, sortedBonuses.length);
    const missedByBonusId = new Map<string, DateString>();
    for (let i = 0; i < pairCount; i++) {
      const id = sortedBonuses[i]!.id;
      if (!missedByBonusId.has(id)) missedByBonusId.set(id, sortedMissed[i]!);
    }

    // Apply conversions: the bonus day becomes a make-up; the missed day it
    // covers is NOT added as missed (it won't show as red anymore).
    for (const completion of weekCompletions) {
      const missedDate = missedByBonusId.get(completion.id);
      convertedCompletions.push(
        missedDate !== undefined
          ? { ...completion, isBonus: false, isConverted: true, convertedFromDate: missedDate }
          : completion
      );
    }

    // Covered missed days (UI shows a blue dot only)
    for (const missedDate of sortedMissed.slice(0, pairCount)) {
      if (!byDate.has(missedDate)) {
        convertedCompletions.push({
          id: `covered-${missedDate}-${habit.id}`,
          habitId: habit.id,
          date: missedDate,
          completed: false, // Not actually completed, but covered
          isBonus: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          isCovered: true,
        });
      }
    }

    // Remaining missed days as failed completions (for display purposes)
    for (const missedDate of sortedMissed.slice(pairCount)) {
      if (!byDate.has(missedDate)) {
        convertedCompletions.push({
          id: `missed-${missedDate}-${habit.id}`,
          habitId: habit.id,
          date: missedDate,
          completed: false,
          isBonus: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    }
  });

  return convertedCompletions;
}
