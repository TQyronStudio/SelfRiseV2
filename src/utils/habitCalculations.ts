import { Habit } from '../types/habit';

/**
 * Simple Habit Completion Rate Calculation Utility
 *
 * This utility provides intuitive completion rate calculation across all components.
 *
 * Key Features:
 * - Simple formula: (scheduled + make-up + bonus) / total scheduled × 100
 * - Intuitive results (100% = perfect, over 100% = exceptional)
 * - Safe division handling (no zero division errors)
 * - Easy to understand for users
 */

export interface HabitCompletionData {
  scheduledDays: number;
  completedScheduled: number; // includes make-up completions
  bonusCompletions: number;
}

export interface HabitCompletionResult {
  scheduledRate: number;
  bonusRate: number;
  totalCompletionRate: number;
  isMaxedOut: boolean;
}

/**
 * Calculate habit completion rate — the unified formula from
 * technical-guides:Habits.md.
 *
 * IMMUTABILITY PRINCIPLE: the INPUT numbers (scheduledDays,
 * completedScheduled, bonusCompletions) must already be computed with
 * historical schedule awareness (wasScheduledOnDate + Smart Bonus
 * Conversion). This function only does the final math.
 *
 * @param habit - The habit object containing schedule information
 * @param completionData - Completion statistics for the specific time period
 * @returns Completion rate calculation results
 */
export function calculateHabitCompletionRate(
  habit: Habit,
  completionData: HabitCompletionData
): HabitCompletionResult {
  const { scheduledDays, completedScheduled, bonusCompletions } = completionData;

  // SIMPLE INTUITIVE SYSTEM: All completions / scheduled days
  // This includes: scheduled completions + make-up completions + bonus completions
  //
  // IMMUTABILITY PRINCIPLE "MINULOST SE NEMĚNÍ":
  // Input data (scheduledDays, completedScheduled, bonusCompletions) MUST be calculated
  // with historical timeline awareness using wasScheduledOnDate() and Smart Bonus Conversion.
  // This function only does the final math - historical accuracy is preserved in data layer.
  const totalCompletions = completedScheduled + bonusCompletions;
  const totalCompletionRate = scheduledDays > 0 ? (totalCompletions / scheduledDays) * 100 : 0;

  // Calculate individual components for display purposes
  const scheduledRate = scheduledDays > 0 ? (completedScheduled / scheduledDays) * 100 : 0;
  const bonusRate = scheduledDays > 0 ? (bonusCompletions / scheduledDays) * 100 : 0;

  // Check if performance is exceptional (over 120%)
  const isMaxedOut = totalCompletionRate > 120;

  return {
    scheduledRate: Math.round(scheduledRate * 10) / 10, // 1 decimal place
    bonusRate: Math.round(bonusRate * 10) / 10,
    totalCompletionRate: Math.round(totalCompletionRate * 10) / 10,
    isMaxedOut
  };
}


/**
 * Determine if a habit is old enough for trend analysis
 * 
 * @param habit - The habit object
 * @param currentDate - Current date for comparison (defaults to today)
 * @returns Object with age information and visibility rules
 */
export function getHabitAgeInfo(habit: Habit, currentDate?: Date) {
  const createdAt = habit.createdAt instanceof Date ? habit.createdAt : new Date(habit.createdAt);
  const compareDate = currentDate || new Date();
  
  const daysSinceCreation = Math.floor((compareDate.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
  
  return {
    daysSinceCreation,
    canShowTrends: daysSinceCreation >= 7,
    canShowPerformance: daysSinceCreation >= 1,
    isNewHabit: daysSinceCreation < 7,
    isEarlyHabit: daysSinceCreation >= 7 && daysSinceCreation < 14,
    isEstablishedHabit: daysSinceCreation >= 14
  };
}
