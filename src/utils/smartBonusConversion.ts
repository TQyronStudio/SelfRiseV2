/**
 * Smart Bonus Conversion — the app's make-up pairing (moved here unchanged from
 * useHabitsData, 2026-12-13, so the trophy check can use the same rule the
 * screens show).
 *
 * Within each Monday–Sunday week, a missed PAST planned day is paired 1:1,
 * oldest first, with a completion on an unplanned day of that week: the bonus
 * becomes a make-up (`isConverted`, `convertedFromDate`), the missed day is
 * marked `isCovered`. Unpaired missed days come back as `completed: false`.
 */
import { DateString } from '../types/common';
import { Habit, HabitCompletion } from '../types/habit';
import { formatDateToString, getDayOfWeekFromDateString, getWeekDates } from './date';
import { wasScheduledOnDate } from './habitImmutability';

export function applySmartBonusConversion(habit: Habit, completions: HabitCompletion[]): HabitCompletion[] {
  // Group completions by week
  const weeklyCompletions = new Map<string, HabitCompletion[]>();
  
  completions.forEach(completion => {
    const weekDates = getWeekDates(completion.date);
    const weekKey = weekDates[0]; // Use Monday as week key
    
    if (weekKey && !weeklyCompletions.has(weekKey)) {
      weeklyCompletions.set(weekKey, []);
    }
    if (weekKey) {
      weeklyCompletions.get(weekKey)!.push(completion);
    }
  });

  // Apply conversion logic for each week
  const convertedCompletions: HabitCompletion[] = [];
  
  weeklyCompletions.forEach((weekCompletions, weekKey) => {
    const weekDates = getWeekDates(weekKey);
    
    // Find missed scheduled days (days that were scheduled but not completed)
    const missedScheduledDays: DateString[] = [];
    const bonusCompletions: HabitCompletion[] = [];
    const scheduledCompletions: HabitCompletion[] = [];
    
    weekDates.forEach(date => {
      const dayOfWeek = getDayOfWeekFromDateString(date);
      // IMMUTABILITY PRINCIPLE: Use historical scheduled days for each date
      const isScheduled = wasScheduledOnDate(habit, date, dayOfWeek);
      const completion = weekCompletions.find(c => c.date === date);
      
      if (isScheduled) {
        if (completion?.completed) {
          scheduledCompletions.push(completion);
        } else {
          // Only PAST days count as missed for make-up pairing — today is
          // still in progress, so a bonus must not be consumed to "cover"
          // a day the user can still complete (N-4.2). Days before habit
          // creation never count.
          const todayStr = formatDateToString(new Date());
          const habitCreationDate = habit.createdAt instanceof Date ? habit.createdAt : new Date(habit.createdAt);
          const creationDateString = formatDateToString(habitCreationDate);

          if (date < todayStr && date >= creationDateString) {
            missedScheduledDays.push(date);
          }
        }
      } else if (completion?.completed) {
        bonusCompletions.push(completion);
      }
    });

    // Pair missed scheduled days with bonus completions chronologically
    const sortedMissed = [...missedScheduledDays].sort();
    const sortedBonuses = [...bonusCompletions].sort((a, b) => a.date.localeCompare(b.date));
    
    const conversions: Array<{ missedDate: DateString; bonusCompletion: HabitCompletion }> = [];
    
    // Create pairings (1:1)
    const pairCount = Math.min(sortedMissed.length, sortedBonuses.length);
    for (let i = 0; i < pairCount; i++) {
      const missedDate = sortedMissed[i];
      const bonusCompletion = sortedBonuses[i];
      
      if (missedDate && bonusCompletion) {
        conversions.push({
          missedDate,
          bonusCompletion
        });
      }
    }

    // Apply conversions
    weekCompletions.forEach(completion => {
      const conversion = conversions.find(c => c.bonusCompletion.id === completion.id);
      
      if (conversion) {
        // Convert bonus to makeup completion (bonus day becomes makeup)
        convertedCompletions.push({
          ...completion,
          isBonus: false, // No longer a bonus
          isConverted: true,
          convertedFromDate: conversion.missedDate // Reference to the missed day this covers
        });
        
        // NOTE: Missed scheduled day is intentionally NOT added to convertedCompletions
        // This effectively "hides" the missed day - it won't show as red anymore
      } else {
        // Keep original completion unchanged
        convertedCompletions.push(completion);
      }
    });
    
    // Add covered missed days as "covered" entries (for UI to show blue dot only)
    const convertedMissed = sortedMissed.slice(0, pairCount);
    convertedMissed.forEach(missedDate => {
      const existingCompletion = weekCompletions.find(c => c.date === missedDate);
      if (!existingCompletion) {
        convertedCompletions.push({
          id: `covered-${missedDate}-${habit.id}`,
          habitId: habit.id,
          date: missedDate,
          completed: false, // Not actually completed, but covered
          isBonus: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          isCovered: true // New flag to indicate this missed day is covered by makeup
        });
      }
    });

    // Add any remaining missed days as failed completions (for display purposes)
    const unconvertedMissed = sortedMissed.slice(pairCount);
    unconvertedMissed.forEach(missedDate => {
      // Only add if not already present
      const existingCompletion = weekCompletions.find(c => c.date === missedDate);
      if (!existingCompletion) {
        convertedCompletions.push({
          id: `missed-${missedDate}-${habit.id}`,
          habitId: habit.id,
          date: missedDate,
          completed: false,
          isBonus: false,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    });
  });

  return convertedCompletions;
}
