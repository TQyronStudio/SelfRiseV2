// Achievement Integration Layer
// Connects AchievementService with existing storage services for real data

import { goalSpan } from '../utils/goalCalculations';
import { DateString } from '../types/common';
import { XPSourceType } from '../types/gamification';
import { today, formatDateToString, subtractDays, getDateRange, daysBetween } from '../utils/date';
import { applySmartBonusConversion } from '../utils/smartBonusConversion';
import { dayStatuses, planStreaks } from '../screens/habits/habitListLogic';
import { getDatabase } from './database/init';

/** How long a shared habit-streak result may be reused (getMaxHabitStreak). */
const STREAK_MEMO_MS = 5000;

/** Changes whenever anything the habit streak reads changes (habits, checks, schedules, pauses). */
const HABIT_DATA_FINGERPRINT_SQL = `SELECT
  (SELECT COUNT(*) || ':' || IFNULL(MAX(updated_at), 0) FROM habits) || '|' ||
  (SELECT COUNT(*) || ':' || IFNULL(MAX(updated_at), 0) || ':' || IFNULL(SUM(completed), 0) FROM habit_completions) || '|' ||
  (SELECT COUNT(*) || ':' || IFNULL(MAX(created_at), 0) FROM habit_schedule_history) || '|' ||
  (SELECT COUNT(*) || ':' || IFNULL(GROUP_CONCAT(IFNULL(end_date, '-')), '') FROM habit_pause_periods) AS k`;

/** Persistence Pays: whole days without any activity that make a break. */
const COMEBACK_BREAK_DAYS = 3;

/** Persistence Pays: XP sources that are something the user did. */
const COMEBACK_ACTIVITY_SOURCES: ReadonlySet<string> = new Set([
  XPSourceType.HABIT_COMPLETION,
  XPSourceType.HABIT_BONUS,
  XPSourceType.JOURNAL_ENTRY,
  XPSourceType.JOURNAL_BONUS,
  XPSourceType.GOAL_PROGRESS,
  XPSourceType.GOAL_COMPLETION,
]);
import { LoyaltyService } from './loyaltyService';
import { isGoalOldEnoughForTrophies } from './achievements/goalAge';
import { getGratitudeStorageImpl, getHabitStorageImpl, getGoalStorageImpl } from '../config/featureFlags';

/**
 * Integration layer providing real data to AchievementService
 * This class bridges the gap between achievement conditions and actual app data
 */
export class AchievementIntegration {
  // Storage instances — ALL must go through the feature-flag helpers.
  // Goals are written to SQLite (USE_SQLITE_GOALS), so reading them through the
  // legacy AsyncStorage GoalStorage returned 0 goals and left every goal-based
  // achievement (incl. `first-goal`) permanently unlockable. Never `new GoalStorage()` here.
  private static habitStorage = getHabitStorageImpl();
  private static gratitudeStorage = getGratitudeStorageImpl();
  private static goalStorage = getGoalStorageImpl();

  // ========================================
  // SHARED READS OF ONE CHECK
  // ========================================

  /**
   * One trophy check evaluates dozens of conditions, and many read the same whole
   * table. While `withSharedReads` runs, each table is read once and shared
   * (E33b, 2026-12-24). Nothing is kept after the check: the next one reads afresh.
   * The shared arrays are never changed in place — copy before sorting.
   *
   * Checks take turns: one that joined a running check would judge a tick made
   * meanwhile by the older tables, and nothing would check it again (2026-12-25).
   * Never call it from inside a check: it would wait for itself.
   */
  private static reads: Map<string, Promise<unknown>> | null = null;
  private static lastCheck: Promise<unknown> = Promise.resolve();

  static withSharedReads<T>(check: () => Promise<T>): Promise<T> {
    const mine = this.lastCheck.then(async () => {
      this.reads = new Map();
      try {
        return await check();
      } finally {
        this.reads = null;
      }
    });
    this.lastCheck = mine.catch(() => undefined);
    return mine;
  }

  private static shared<T>(key: string, load: () => Promise<T>): Promise<T> {
    const reads = this.reads;
    if (!reads) return load();
    const known = reads.get(key) as Promise<T> | undefined;
    if (known) return known;
    const loading = load();
    reads.set(key, loading);
    loading.catch(() => reads.delete(key)); // a failed read is tried again
    return loading;
  }

  private static allHabits() {
    return this.shared('habits', () => this.habitStorage.getAll());
  }
  private static allCompletions() {
    return this.shared('completions', () => this.habitStorage.getAllCompletions());
  }
  private static allEntries() {
    return this.shared('entries', () => this.gratitudeStorage.getAll());
  }
  private static journalStreak() {
    return this.shared('journalStreak', () => this.gratitudeStorage.getStreak());
  }
  private static allGoals() {
    return this.shared('goals', () => this.goalStorage.getAll());
  }
  static allTransactions() {
    const { GamificationService } = require('./gamificationService') as typeof import('./gamificationService');
    return this.shared('transactions', () => GamificationService.getAllTransactions());
  }

  // ========================================
  // HABIT DATA INTEGRATION
  // ========================================



  /**
   * Get total number of habits created
   */
  static async getHabitCreationCount(timeframe?: string): Promise<number> {
    try {
      if (!timeframe || timeframe === 'all_time') {
        // Cumulative "ever created" (includes soft-deleted habits) — N-2.2
        // fix: habit-builder must count creations, not currently-existing
        // habits (that would duplicate seven-wonder's simultaneous count).
        return await this.habitStorage.countCreatedTotal();
      }

      const habits = await this.allHabits();
      
      // Filter by timeframe if specified - safe mapping
      const habitsWithSafeDates = habits.map((h: { id: string; createdAt?: Date | string | number }) => {
        if (!h.createdAt) {
          console.warn('Habit missing createdAt:', h.id);
          return null;
        }

        const createdAtDate = h.createdAt instanceof Date ? h.createdAt : new Date(h.createdAt);
        if (isNaN(createdAtDate.getTime())) {
          console.warn('Invalid createdAt date for habit:', h.id, h.createdAt);
          return null;
        }

        return { createdAt: createdAtDate, date: formatDateToString(createdAtDate) };
      }).filter((item: { createdAt: Date, date: string } | null): item is { createdAt: Date, date: string } => item !== null);
      
      const filteredHabits = this.filterByTimeframe(habitsWithSafeDates, timeframe);
      
      return filteredHabits.length;
    } catch (error) {
      console.error('AchievementIntegration.getHabitCreationCount error:', error);
      return 0;
    }
  }

  /**
   * Real habit completions count from storage (net — deleting/unchecking a
   * completion removes its row). N-2.1 fix: century-club / consistency-king
   * previously counted positive XP transactions, which reversals never
   * decrement. Includes bonus completions (guide: "complete N habit tasks").
   */
  static async getHabitCompletionsCount(timeframe?: string): Promise<number> {
    try {
      const completions = await this.allCompletions();
      if (!timeframe || timeframe === 'all_time') {
        return completions.length;
      }
      return completions.filter(c => this.isDateInTimeframe(c.date, timeframe)).length;
    } catch (error) {
      console.error('AchievementIntegration.getHabitCompletionsCount error:', error);
      return 0;
    }
  }

  /**
   * The best habit streak, in PLANNED days — the same number the habit detail
   * shows as its best streak (planStreaks over dayStatuses, with the app's
   * make-up pairing). A kept planned day adds one, a missed one ends the run,
   * days off the plan and paused days leave it as it is.
   *
   * Until 2026-12-13 this used a calendar-day count that compared the gap to
   * the growing streak while also moving the anchor, so it never got past 2:
   * Weekly Warrior, Streak Champion, Monthly Master, Hundred Days and the habit
   * part of Triple Crown could not unlock (found by the E29e simulation).
   */
  static async getMaxHabitStreak(): Promise<number> {
    // Inside a check it belongs to the check's own tables. Kept under the fingerprint of the
    // CURRENT data it outlived them: a tick made meanwhile got the older streak (2026-12-25).
    if (this.reads) return this.shared('maxHabitStreak', () => this.computeMaxHabitStreak());
    // Outside a check: the walk covers every habit's whole history and several callers
    // ask one after another. The result is shared while the habit data and the day are unchanged
    // (fingerprint of the 4 habit tables) — and for at most a few seconds.
    let key: string | null = null;
    try {
      const row = await getDatabase().getFirstAsync<{ k: string }>(HABIT_DATA_FINGERPRINT_SQL);
      key = `${today()}|${row?.k ?? ''}`;
    } catch {
      key = null; // no SQLite (legacy storage) → no sharing
    }
    const memo = this.streakMemo;
    if (key !== null && memo && memo.key === key && Date.now() - memo.at < STREAK_MEMO_MS) {
      return memo.value;
    }
    const value = this.computeMaxHabitStreak();
    if (key !== null) this.streakMemo = { key, at: Date.now(), value };
    return value;
  }

  /** Shared result of getMaxHabitStreak (see there). Tests may reset it. */
  static streakMemo: { key: string; at: number; value: Promise<number> } | null = null;

  private static async computeMaxHabitStreak(): Promise<number> {
    try {
      const habits = await this.allHabits();
      const todayDate = today();
      let maxStreak = 0;

      for (const habit of habits) {
        const created = formatDateToString(
          habit.createdAt instanceof Date ? habit.createdAt : new Date(habit.createdAt)
        );
        const completions = await this.getHabitCompletions(habit.id);
        // Kept days (done + rescued) can't outnumber the completions: each kept
        // day is a completion or is rescued by one. Such a habit can't beat the best.
        if (completions.length <= maxStreak) continue;
        const from = created > todayDate ? todayDate : created;
        const days = getDateRange(from, todayDate);
        const converted = applySmartBonusConversion(habit, completions);
        const { best } = planStreaks(days, dayStatuses(habit, converted, days, todayDate));
        if (best > maxStreak) maxStreak = best;
      }

      return maxStreak;
    } catch (error) {
      console.error('AchievementIntegration.getMaxHabitStreak error:', error);
      return 0;
    }
  }

  /**
   * Get maximum unique habits completed in a single day
   */
  static async getDailyHabitVariety(timeframe?: string): Promise<number> {
    try {
      const habits = await this.allHabits();
      const dailyVarietyCounts: Record<string, Set<string>> = {};
      
      // Analyze completions for each habit
      for (const habit of habits) {
        const completions = await this.getHabitCompletions(habit.id);
        
        for (const completion of completions) {
          const dateStr = completion.date;
          if (!dailyVarietyCounts[dateStr]) {
            dailyVarietyCounts[dateStr] = new Set();
          }
          dailyVarietyCounts[dateStr].add(habit.id);
        }
      }
      
      // Find maximum variety in a single day
      let maxVariety = 0;
      const dates = Object.keys(dailyVarietyCounts);
      
      for (const date of dates) {
        const varietyCount = dailyVarietyCounts[date]?.size || 0;
        if (varietyCount > maxVariety) {
          maxVariety = varietyCount;
        }
      }
      
      return maxVariety;
    } catch (error) {
      console.error('AchievementIntegration.getDailyHabitVariety error:', error);
      return 0;
    }
  }

  /**
   * Get total habit completions count
   */
  static async getTotalHabitCompletions(timeframe?: string): Promise<number> {
    try {
      const habits = await this.allHabits();
      let totalCompletions = 0;
      
      for (const habit of habits) {
        const completions = await this.getHabitCompletions(habit.id);
        
        if (!timeframe || timeframe === 'all_time') {
          totalCompletions += completions.length;
        } else {
          const filteredCompletions = this.filterByTimeframe(completions, timeframe);
          totalCompletions += filteredCompletions.length;
        }
      }
      
      return totalCompletions;
    } catch (error) {
      console.error('AchievementIntegration.getTotalHabitCompletions error:', error);
      return 0;
    }
  }

  // ========================================
  // JOURNAL DATA INTEGRATION
  // ========================================

  /**
   * Get current journal streak
   */
  static async getJournalStreak(): Promise<number> {
    try {
      const streak = await this.getGratitudeCurrentStreak();
      return streak;
    } catch (error) {
      console.error('AchievementIntegration.getJournalStreak error:', error);
      return 0;
    }
  }

  /**
   * Get total journal entries count
   */
  static async getTotalJournalEntries(timeframe?: string): Promise<number> {
    try {
      if (!timeframe || timeframe === 'all_time') {
        const totalCount = await this.getTotalEntryCount();
        return totalCount;
      }
      
      // For specific timeframes, we need to get entries and filter
      const allEntries = await this.allEntries();
      const filteredEntries = this.filterByTimeframe(allEntries, timeframe);
      
      return filteredEntries.length;
    } catch (error) {
      console.error('AchievementIntegration.getTotalJournalEntries error:', error);
      return 0;
    }
  }

  /**
   * Get maximum journal entry length (character count)
   */
  static async getMaxJournalEntryLength(timeframe?: string): Promise<number> {
    try {
      const allEntries = await this.allEntries();
      let maxLength = 0;
      
      // Filter by timeframe if specified
      const entriesToCheck = timeframe && timeframe !== 'all_time' 
        ? this.filterByTimeframe(allEntries, timeframe)
        : allEntries;
      
      for (const entry of entriesToCheck) {
        const entryLength = entry.content.length;
        if (entryLength > maxLength) {
          maxLength = entryLength;
        }
      }
      
      return maxLength;
    } catch (error) {
      console.error('AchievementIntegration.getMaxJournalEntryLength error:', error);
      return 0;
    }
  }

  /**
   * Get total bonus journal entries count
   */
  static async getBonusJournalEntriesCount(timeframe?: string): Promise<number> {
    try {
      // This would need to integrate with GratitudeStorage to count bonus entries
      // For now, estimate based on total entries (entries beyond 3 per day are bonus)
      const allEntries = await this.allEntries();
      
      // Group entries by date
      const entriesByDate: Record<string, number> = {};
      const entriesToCheck = timeframe && timeframe !== 'all_time' 
        ? this.filterByTimeframe(allEntries, timeframe)
        : allEntries;
      
      for (const entry of entriesToCheck) {
        const dateStr = entry.date;
        entriesByDate[dateStr] = (entriesByDate[dateStr] || 0) + 1;
      }
      
      // Count bonus entries (entries beyond 3 per day)
      let bonusCount = 0;
      for (const date in entriesByDate) {
        const dailyCount = entriesByDate[date];
        if (dailyCount && dailyCount > 3) {
          bonusCount += (dailyCount - 3);
        }
      }
      
      return bonusCount;
    } catch (error) {
      console.error('AchievementIntegration.getBonusJournalEntriesCount error:', error);
      return 0;
    }
  }

  // ========================================
  // GOAL DATA INTEGRATION  
  // ========================================

  /**
   * Get total number of goals created
   */
  static async getGoalCreationCount(timeframe?: string): Promise<number> {
    try {
      const goals = await this.allGoals();
      
      if (!timeframe || timeframe === 'all_time') {
        return goals.length;
      }
      
      // Filter by timeframe if specified - safe mapping
      const goalsWithSafeDates = goals.map(g => {
        if (!g.createdAt) {
          console.warn('Goal missing createdAt:', g.id);
          return null;
        }
        
        const createdAtDate = g.createdAt instanceof Date ? g.createdAt : new Date(g.createdAt);
        if (isNaN(createdAtDate.getTime())) {
          console.warn('Invalid createdAt date for goal:', g.id, g.createdAt);
          return null;
        }
        
        return { createdAt: createdAtDate, date: formatDateToString(createdAtDate) };
      }).filter((item): item is { createdAt: Date, date: string } => item !== null);
      
      const filteredGoals = this.filterByTimeframe(goalsWithSafeDates, timeframe);
      
      return filteredGoals.length;
    } catch (error) {
      console.error('AchievementIntegration.getGoalCreationCount error:', error);
      return 0;
    }
  }

  /**
   * Completed goals that count toward goal trophies — only goals at least
   * 7 days old (isGoalOldEnoughForTrophies, E29). Used only by trophies.
   */
  static async getCompletedGoalsCount(timeframe?: string): Promise<number> {
    try {
      const goals = await this.allGoals();
      const todayDate = today();
      let completedCount = 0;
      
      for (const goal of goals) {
        if (goal.status === 'completed' && isGoalOldEnoughForTrophies(goal.createdAt, todayDate)) {
          // Check if completion falls within timeframe
          if (!timeframe || timeframe === 'all_time') {
            completedCount++;
          } else if (goal.completedDate) {
            if (this.isDateInTimeframe(goal.completedDate, timeframe)) {
              completedCount++;
            }
          }
        }
      }
      
      return completedCount;
    } catch (error) {
      console.error('AchievementIntegration.getCompletedGoalsCount error:', error);
      return 0;
    }
  }

  /**
   * Get count of completed goals with target value 1,000,000 or more
   */
  static async getGoalCompletionMillionPlus(timeframe?: string): Promise<number> {
    try {
      const goals = await this.allGoals();
      let millionPlusCompletedCount = 0;
      
      for (const goal of goals) {
        // The goal's size either way, |target − start| (E16): a debt 1 000 000 → 0 counts.
        if (goal.status === 'completed' && goalSpan(goal) >= 1000000) {
          // Check if completion falls within timeframe
          if (!timeframe || timeframe === 'all_time') {
            millionPlusCompletedCount++;
          } else if (goal.completedDate) {
            if (this.isDateInTimeframe(goal.completedDate, timeframe)) {
              millionPlusCompletedCount++;
            }
          }
        }
      }
      
      return millionPlusCompletedCount;
    } catch (error) {
      console.error('AchievementIntegration.getGoalCompletionMillionPlus error:', error);
      return 0;
    }
  }

  /**
   * Get maximum goal target value
   */
  static async getMaxGoalTargetValue(timeframe?: string): Promise<number> {
    try {
      const goals = await this.allGoals();
      let maxTargetValue = 0;
      
      // Filter by timeframe if specified
      const goalsToCheck = timeframe && timeframe !== 'all_time'
        ? goals.filter(g => {
            if (!g.createdAt) {
              console.warn('Goal missing createdAt:', g.id);
              return false;
            }
            
            // Ensure createdAt is a Date object
            const createdAtDate = g.createdAt instanceof Date 
              ? g.createdAt 
              : new Date(g.createdAt);
            
            if (isNaN(createdAtDate.getTime())) {
              console.warn('Invalid createdAt date for goal:', g.id, g.createdAt);
              return false;
            }
            
            return this.isDateInTimeframe(formatDateToString(createdAtDate), timeframe);
          })
        : goals;
      
      for (const goal of goalsToCheck) {
        // The goal's size either way, |target − start| (E16).
        const size = goalSpan(goal);
        if (size > maxTargetValue) {
          maxTargetValue = size;
        }
      }
      
      return maxTargetValue;
    } catch (error) {
      console.error('AchievementIntegration.getMaxGoalTargetValue error:', error);
      return 0;
    }
  }

  /**
   * Get total goal progress entries count
   */
  static async getTotalGoalProgressEntries(timeframe?: string): Promise<number> {
    try {
      const goals = await this.allGoals();
      let totalProgressEntries = 0;
      
      for (const goal of goals) {
        const progress = await this.getGoalProgress(goal.id);
        
        if (!timeframe || timeframe === 'all_time') {
          totalProgressEntries += progress.length;
        } else {
          const filteredProgress = this.filterByTimeframe(progress, timeframe);
          totalProgressEntries += filteredProgress.length;
        }
      }
      
      return totalProgressEntries;
    } catch (error) {
      console.error('AchievementIntegration.getTotalGoalProgressEntries error:', error);
      return 0;
    }
  }

  // ========================================
  // CROSS-FEATURE ANALYSIS
  // ========================================

  /**
   * Days in a row with goal progress (Progress Tracker, Triple Crown).
   *
   * A day counts when its goal-progress XP adds up to more than zero: a log
   * or a closer reading counts, a log taken back with Undo (+35 −35) or a
   * subtraction does not. The run is the most recent one — the checks run
   * after every XP gain, so a run reaching the target unlocks while it lasts.
   *
   * Audit 2026-12-13: the step back was `Date.parse(day) − 24 h` read in
   * LOCAL time — west of UTC that landed two days back, so the streak never
   * passed 1 in the Americas. Dates are compared as strings now.
   */
  static async getGoalProgressConsecutiveDays(timeframe?: string): Promise<number> {
    try {
      const transactions = await this.allTransactions();

      const netByDay = new Map<string, number>();
      for (const t of transactions) {
        if (t.source !== XPSourceType.GOAL_PROGRESS) continue;
        netByDay.set(t.date, (netByDay.get(t.date) ?? 0) + t.amount);
      }
      const progressDays = [...netByDay].filter(([, net]) => net > 0).map(([day]) => day).sort();

      const last = progressDays[progressDays.length - 1];
      if (!last) return 0;

      let streak = 1;
      for (let i = progressDays.length - 2; i >= 0; i--) {
        if (progressDays[i] !== subtractDays(progressDays[i + 1] as DateString, 1)) break;
        streak++;
      }
      return streak;
    } catch (error) {
      console.error('AchievementIntegration.getGoalProgressConsecutiveDays error:', error);
      return 0;
    }
  }

  /**
   * Get habit XP ratio as percentage (habit XP / total XP * 100)
   * Used for Habit Legend achievement to ensure user earned primarily from habits
   */
  static async getHabitXPRatio(timeframe?: string): Promise<number> {
    try {
      const transactions = await this.allTransactions();
      
      if (transactions.length === 0) {
        return 0;
      }
      
      // Filter by timeframe if specified
      const filteredTransactions = this.filterByTimeframe(
        transactions.map(t => ({ ...t, date: t.date })),
        timeframe || 'all_time'
      );
      
      // Calculate total XP and habit XP
      let totalXP = 0;
      let habitXP = 0;
      
      for (const transaction of filteredTransactions) {
        if (transaction.amount > 0) { // Only count positive XP gains
          totalXP += transaction.amount;
          
          // Count habit-related XP sources
          if (transaction.source === 'habit_completion' || 
              transaction.source === 'habit_bonus' || 
              transaction.source === 'habit_streak_milestone') {
            habitXP += transaction.amount;
          }
        }
      }
      
      // Return percentage (0-100)
      return totalXP > 0 ? Math.round((habitXP / totalXP) * 100) : 0;
    } catch (error) {
      console.error('AchievementIntegration.getHabitXPRatio error:', error);
      return 0;
    }
  }

  /**
   * Check if all 3 features (habits, journal, goals) were used on the same day
   */
  static async getDailyFeatureCombo(timeframe?: string): Promise<number> {
    try {
      // Get data from all features
      const habits = await this.allHabits();
      const journalEntries = await this.allEntries();
      const goals = await this.allGoals();
      
      // Track dates when each feature was used
      const habitDates = new Set<string>();
      const journalDates = new Set<string>();
      const goalDates = new Set<string>();
      
      // Collect habit completion dates
      for (const habit of habits) {
        const completions = await this.getHabitCompletions(habit.id);
        for (const completion of completions) {
          habitDates.add(completion.date);
        }
      }
      
      // Collect journal entry dates
      for (const entry of journalEntries) {
        journalDates.add(entry.date);
      }
      
      // Collect goal progress dates
      for (const goal of goals) {
        const progress = await this.getGoalProgress(goal.id);
        for (const progressEntry of progress) {
          goalDates.add(progressEntry.date);
        }
      }
      
      // Find dates where all 3 features were used
      let comboDays = 0;
      const allDates = new Set([...habitDates, ...journalDates, ...goalDates]);
      
      for (const date of allDates) {
        if (habitDates.has(date) && journalDates.has(date) && goalDates.has(date)) {
          // Check if date is within timeframe
          if (!timeframe || timeframe === 'all_time' || this.isDateInTimeframe(date, timeframe)) {
            comboDays++;
          }
        }
      }
      
      // For 'daily' timeframe, return 1 if today has all features, 0 otherwise
      if (timeframe === 'daily') {
        const todayStr = today();
        return (habitDates.has(todayStr) && journalDates.has(todayStr) && goalDates.has(todayStr)) ? 1 : 0;
      }
      
      return comboDays;
    } catch (error) {
      console.error('AchievementIntegration.getDailyFeatureCombo error:', error);
      return 0;
    }
  }

  /**
   * Get consecutive days of app usage (days with any XP activity)
   */
  static async getConsecutiveAppUsageDays(): Promise<number> {
    try {
      const transactions = await this.allTransactions();
      
      if (transactions.length === 0) {
        return 0;
      }
      
      // Get unique dates with any XP activity, sorted chronologically
      const activityDates = [...new Set(transactions.map(t => t.date))]
        .sort((a, b) => a.localeCompare(b));
      
      if (activityDates.length === 0) {
        return 0;
      }
      
      // Find longest consecutive streak ending with today or in the past
      let maxConsecutive = 0;
      let currentConsecutive = 0;
      const todayStr = today();
      
      // Check consecutive days from the end (most recent)
      for (let i = activityDates.length - 1; i >= 0; i--) {
        const currentDate = activityDates[i];
        
        if (i === activityDates.length - 1) {
          // First iteration (most recent date)
          currentConsecutive = 1;
          maxConsecutive = 1;
        } else {
          // Check if current date is exactly one day before the previous date
          const nextDate = activityDates[i + 1];
          if (!nextDate) break; // Safety check
          
          const expectedDate = formatDateToString(new Date(Date.parse(nextDate) - 24 * 60 * 60 * 1000));
          
          if (currentDate === expectedDate) {
            currentConsecutive++;
            maxConsecutive = Math.max(maxConsecutive, currentConsecutive);
          } else {
            // Gap found, streak broken
            break;
          }
        }
      }
      
      return maxConsecutive;
    } catch (error) {
      console.error('AchievementIntegration.getConsecutiveAppUsageDays error:', error);
      return 0;
    }
  }

  /**
   * Get total achievements unlocked count
   */
  static async getAchievementsUnlockedCount(timeframe?: string): Promise<number> {
    try {
      const { AchievementStorage } = require('./achievementStorage') as typeof import('./achievementStorage');
      const userAchievements = await AchievementStorage.getUserAchievements();
      
      if (!timeframe || timeframe === 'all_time') {
        return userAchievements.unlockedAchievements.length;
      }
      
      // For timeframe filtering, we need unlock events
      const unlockEvents = await AchievementStorage.getUnlockEvents();
      
      const filteredEvents = this.filterByTimeframe(
        unlockEvents.map(e => ({ 
          date: formatDateToString(e.unlockedAt),
          unlockedAt: e.unlockedAt
        })),
        timeframe
      );
      
      return filteredEvents.length;
    } catch (error) {
      console.error('AchievementIntegration.getAchievementsUnlockedCount error:', error);
      return 0;
    }
  }

  /**
   * Get count of same-day habit creation and completion (Lightning Start)
   */
  static async getSameDayHabitCreationCompletionCount(timeframe?: string): Promise<number> {
    try {
      const habits = await this.allHabits();
      let sameDayCount = 0;
      
      for (const habit of habits) {
        // Add safe date handling
        if (!habit.createdAt) {
          console.warn('Habit missing createdAt:', habit.id);
          continue;
        }
        
        // Ensure createdAt is a Date object
        const createdAtDate = habit.createdAt instanceof Date 
          ? habit.createdAt 
          : new Date(habit.createdAt);
        
        if (isNaN(createdAtDate.getTime())) {
          console.warn('Invalid createdAt date for habit:', habit.id, habit.createdAt);
          continue;
        }
        
        const creationDate = formatDateToString(createdAtDate);
        const completions = await this.getHabitCompletions(habit.id);
        
        // Check if any completion happened on the same day as creation
        const sameDayCompletion = completions.find(completion => 
          completion.date === creationDate
        );
        
        if (sameDayCompletion) {
          // Check if this falls within timeframe
          if (!timeframe || timeframe === 'all_time' || 
              this.isDateInTimeframe(creationDate, timeframe)) {
            sameDayCount++;
          }
        }
      }
      
      return sameDayCount;
    } catch (error) {
      console.error('AchievementIntegration.getSameDayHabitCreationCompletionCount error:', error);
      return 0;
    }
  }

  /**
   * Get maximum number of active habits at the same time (Seven Wonder)
   */
  static async getActiveHabitsSimultaneousCount(timeframe?: string): Promise<number> {
    try {
      const habits = await this.allHabits();

      // N-2.12 fix (audit F2g, decision 2026-07-18): "7 ACTIVE habits
      // simultaneously" — paused habits (isActive === false) do not count.
      const activeHabits = habits.filter((habit: { id: string; isActive?: boolean; createdAt?: Date | string | number }) => {
        if (habit.isActive === false) {
          return false;
        }

        if (!habit.createdAt) {
          console.warn('Habit missing createdAt:', habit.id);
          return false;
        }
        
        // Ensure createdAt is a Date object
        const createdAtDate = habit.createdAt instanceof Date 
          ? habit.createdAt 
          : new Date(habit.createdAt);
        
        if (isNaN(createdAtDate.getTime())) {
          console.warn('Invalid createdAt date for habit:', habit.id, habit.createdAt);
          return false;
        }
        
        return (!timeframe || timeframe === 'all_time' || 
                this.isDateInTimeframe(formatDateToString(createdAtDate), timeframe));
      });
      
      return activeHabits.length;
    } catch (error) {
      console.error('AchievementIntegration.getActiveHabitsSimultaneousCount error:', error);
      return 0;
    }
  }

  /**
   * Get count of comeback activities (Persistence Pays)
   *
   * N-2.11 fix (audit F2g, decision 2026-07-18): the trophy rewards ONE
   * comeback — returning after a 3+ day pause — followed by activity:
   * counts positive-XP activities SINCE the most recent 3+ day gap between
   * activity days. No 3+ day pause ever → 0 (no comeback to reward).
   * The previous implementation counted the NUMBER of 3+ day gaps, i.e.
   * rewarded users for repeatedly LEAVING the app.
   * Timeframe is ignored on purpose — the "current comeback era" is the
   * window itself (same approach as loyalty cumulative metrics).
   */
  static async getComebackActivitiesCount(timeframe?: string): Promise<number> {
    try {
      const transactions = await this.allTransactions();

      // Only what the user DID counts (audit 2026-12-13): trophy XP, the
      // monthly challenge or the welcome-back bonus are not activities, and
      // they must not hide a break either.
      const positive = transactions
        .filter(t => t.amount > 0 && COMEBACK_ACTIVITY_SOURCES.has(t.source))
        .sort((a, b) => a.date.localeCompare(b.date));

      if (positive.length === 0) {
        return 0;
      }

      // Unique activity days, ascending; find the start of the current
      // activity era = first day after the most recent break of 3+ whole
      // days ("Mon … Fri" = Tue, Wed, Thu missed = a 3-day break).
      const days = [...new Set(positive.map(t => t.date))].sort();
      let comebackStartDate: string | null = null;

      for (let i = days.length - 1; i > 0; i--) {
        const current = days[i];
        const previous = days[i - 1];
        if (!current || !previous) break;

        if (daysBetween(previous as DateString, current as DateString) - 1 >= COMEBACK_BREAK_DAYS) {
          comebackStartDate = current;
          break;
        }
      }

      if (!comebackStartDate) {
        return 0;
      }

      return positive.filter(t => t.date >= comebackStartDate!).length;
    } catch (error) {
      console.error('AchievementIntegration.getComebackActivitiesCount error:', error);
      return 0;
    }
  }

  // ========================================
  // LOYALTY SYSTEM INTEGRATION - Sub-checkpoint 4.5.10.C
  // ========================================

  /**
   * Get total active days from loyalty system
   * Used for loyalty achievements tracking cumulative engagement
   */
  static async getLoyaltyTotalActiveDays(timeframe?: string): Promise<number> {
    try {
      const loyaltyData = await LoyaltyService.getLoyaltyData();
      
      // Loyalty achievements always track total active days regardless of timeframe
      // as they measure cumulative long-term engagement
      return loyaltyData.totalActiveDays;
    } catch (error) {
      console.error('AchievementIntegration.getLoyaltyTotalActiveDays error:', error);
      return 0;
    }
  }

  // ========================================
  // UTILITY METHODS
  // ========================================

  /**
   * Filter array of items by timeframe based on date property
   */
  private static filterByTimeframe<T extends { date: string } | { createdAt: Date }>(
    items: T[],
    timeframe: string
  ): T[] {
    if (!timeframe || timeframe === 'all_time') {
      return items;
    }
    
    const now = new Date();
    const todayStr = today();
    
    return items.filter(item => {
      let itemDateStr: string;
      
      if ('date' in item) {
        itemDateStr = item.date;
      } else if ('createdAt' in item) {
        // Add safe date handling for createdAt
        if (!item.createdAt) {
          console.warn('Item missing createdAt:', item);
          return false;
        }
        
        // Ensure createdAt is a Date object
        const createdAtDate = item.createdAt instanceof Date 
          ? item.createdAt 
          : new Date(item.createdAt);
        
        if (isNaN(createdAtDate.getTime())) {
          console.warn('Invalid createdAt date for item:', item);
          return false;
        }
        
        itemDateStr = formatDateToString(createdAtDate);
      } else {
        return false;
      }
      
      return this.isDateInTimeframe(itemDateStr, timeframe);
    });
  }

  /**
   * Check if a date string falls within specified timeframe
   */
  private static isDateInTimeframe(dateStr: string, timeframe: string): boolean {
    const now = new Date();
    const todayStr = today();
    
    switch (timeframe) {
      case 'daily':
        return dateStr === todayStr;
        
      case 'weekly':
        const weekAgo = subtractDays(todayStr, 7);
        return dateStr >= weekAgo && dateStr <= todayStr;
        
      case 'monthly':
        const monthAgo = subtractDays(todayStr, 30);
        return dateStr >= monthAgo && dateStr <= todayStr;
        
      default:
        return true;
    }
  }


  // ========================================
  // PUBLIC API FOR ACHIEVEMENT SERVICE
  // ========================================

  /**
   * Get count value for achievement conditions (used by AchievementService)
   */
  static async getCountValueForAchievement(
    source: string,
    timeframe?: string
  ): Promise<number> {
    try {
      switch (source) {
        case 'habit_creation':
          return await this.getHabitCreationCount(timeframe);
          
        case 'goal_creation':
          return await this.getGoalCreationCount(timeframe);
          
        case 'journal_entry_length':
          return await this.getMaxJournalEntryLength(timeframe);
          
        case 'journal_bonus_entries':
          return await this.getBonusJournalEntriesCount(timeframe);
          
        case 'goal_target_value':
          return await this.getMaxGoalTargetValue(timeframe);
          
        case 'goal_completion_million_plus':
          return await this.getGoalCompletionMillionPlus(timeframe);
          
        case 'goal_progress_consecutive_days':
          return await this.getGoalProgressConsecutiveDays(timeframe);
          
        case 'daily_habit_variety':
          return await this.getDailyHabitVariety(timeframe);
          
        case 'daily_feature_combo':
          return await this.getDailyFeatureCombo(timeframe);
          
        case 'habit_xp_ratio':
          return await this.getHabitXPRatio(timeframe);
          
        case 'app_usage_days':
          return await this.getConsecutiveAppUsageDays();
          
        case 'achievements_unlocked':
          return await this.getAchievementsUnlockedCount(timeframe);
          
        case 'same_day_habit_creation_completion':
          return await this.getSameDayHabitCreationCompletionCount(timeframe);
          
        case 'active_habits_simultaneous':
          return await this.getActiveHabitsSimultaneousCount(timeframe);
          
        case 'comeback_activities':
          return await this.getComebackActivitiesCount(timeframe);
          
        case 'loyalty_total_active_days':
          return await this.getLoyaltyTotalActiveDays(timeframe);

        // ⭐🔥👑 Journal bonus milestone counters (audit fix, July 2026).
        // These 21 achievement conditions previously fell into the default
        // branch and always evaluated to 0 — First Star, Flame Collector,
        // Crown Royalty etc. could NEVER unlock. The counters live in the
        // journal streak state and are maintained by the journal storage.
        case 'journal_star_count':
          return (await this.journalStreak()).starCount || 0;

        case 'journal_flame_count':
          return (await this.journalStreak()).flameCount || 0;

        case 'journal_crown_count':
          return (await this.journalStreak()).crownCount || 0;

        case 'user_level':
          // This is handled directly in AchievementService via GamificationStats
          return 0;

        default:
          // For XP sources, return 0 - these are handled by transaction analysis
          return 0;
      }
    } catch (error) {
      console.error('AchievementIntegration.getCountValueForAchievement error:', error);
      return 0;
    }
  }

  /**
   * Get streak value for achievement conditions (used by AchievementService)
   *
   * NOTE (audit fix, July 2026): the catalog's streak conditions use the
   * ACTIVITY source names ('habit_completion', 'journal_entry', …), but this
   * switch previously only matched 'habit_streak'/'journal_streak' — names the
   * catalog never uses. 12 streak achievements (Streak Champion, Century
   * Streak, Grateful Heart, Eternal Gratitude, Progress Tracker, Bonus Week…)
   * therefore always evaluated to 0 and could never unlock. The activity
   * source names are now mapped to the corresponding streak calculators;
   * the legacy names are kept as aliases.
   */
  static async getStreakValueForAchievement(
    source: string,
    timeframe?: string
  ): Promise<number> {
    try {
      switch (source) {
        case 'habit_streak':
        case 'habit_completion':
          return await this.getMaxHabitStreak();

        case 'journal_streak':
        case 'journal_entry':
          return await this.getJournalStreak();

        case 'app_usage_days':
          return await this.getConsecutiveAppUsageDays();

        case 'goal_progress_consecutive_days':
          return await this.getGoalProgressConsecutiveDays(timeframe);

        case 'journal_bonus_streak':
          // Bonus Week: 1+ bonus entry every day (consecutive days)
          return await this.getBonusJournalDayStreak(1);

        case 'journal_golden_bonus_streak':
          // Golden Bonus Streak: 3+ bonus entries every day (consecutive days)
          return await this.getBonusJournalDayStreak(3);

        default:
          return 0;
      }
    } catch (error) {
      console.error('AchievementIntegration.getStreakValueForAchievement error:', error);
      return 0;
    }
  }

  /**
   * Current consecutive-day streak of journal BONUS entries (entries with
   * order > 3), requiring at least `minBonusPerDay` bonus entries each day.
   * The run may end today (if today already qualifies) or yesterday (today
   * still in progress). Used by Bonus Week (min 1/day) and Golden Bonus
   * Streak (min 3/day). (Audit fix, July 2026 — no calculator existed.)
   */
  static async getBonusJournalDayStreak(minBonusPerDay: number): Promise<number> {
    try {
      const entries = await this.allEntries();

      // Count bonus entries per date
      const bonusPerDay = new Map<string, number>();
      for (const entry of entries) {
        if (entry.isBonus) {
          bonusPerDay.set(entry.date, (bonusPerDay.get(entry.date) || 0) + 1);
        }
      }

      const qualifies = (date: string) => (bonusPerDay.get(date) || 0) >= minBonusPerDay;

      const currentDate = today();
      // Anchor the run at today if it already qualifies, otherwise at
      // yesterday (today may simply not be finished yet).
      let checkDate = qualifies(currentDate) ? currentDate : subtractDays(currentDate, 1);

      let streak = 0;
      while (qualifies(checkDate)) {
        streak++;
        checkDate = subtractDays(checkDate, 1);
      }

      return streak;
    } catch (error) {
      console.error('AchievementIntegration.getBonusJournalDayStreak error:', error);
      return 0;
    }
  }

  /**
   * Get comprehensive statistics for achievement evaluation
   */
  static async getAchievementDataSnapshot(): Promise<Record<string, number>> {
    try {
      return {
        // Habits
        totalHabits: await this.getHabitCreationCount(),
        totalHabitCompletions: await this.getTotalHabitCompletions(),
        maxHabitStreak: await this.getMaxHabitStreak(),
        maxDailyHabitVariety: await this.getDailyHabitVariety(),
        
        // Journal
        totalJournalEntries: await this.getTotalJournalEntries(),
        currentJournalStreak: await this.getJournalStreak(),
        maxJournalEntryLength: await this.getMaxJournalEntryLength(),
        bonusJournalEntries: await this.getBonusJournalEntriesCount(),
        
        // Goals
        totalGoals: await this.getGoalCreationCount(),
        completedGoals: await this.getCompletedGoalsCount(),
        maxGoalTargetValue: await this.getMaxGoalTargetValue(),
        totalGoalProgressEntries: await this.getTotalGoalProgressEntries(),
        
        // Cross-feature
        maxDailyFeatureCombo: await this.getDailyFeatureCombo(),
        consecutiveAppUsageDays: await this.getConsecutiveAppUsageDays(),

        // Loyalty system
        loyaltyTotalActiveDays: await this.getLoyaltyTotalActiveDays(),
        
        // Timestamp for cache invalidation
        snapshotTimestamp: Date.now()
      };
    } catch (error) {
      console.error('AchievementIntegration.getAchievementDataSnapshot error:', error);
      return { snapshotTimestamp: Date.now() };
    }
  }

  // ========================================
  // HELPER METHODS FOR MISSING STORAGE FUNCTIONS
  // ========================================

  /**
   * Get habit completions - real implementation  
   */
  private static async getHabitCompletions(habitId: string): Promise<any[]> {
    try {
      return await this.shared(`completions:${habitId}`, () => this.habitStorage.getCompletionsByHabitId(habitId));
    } catch (error) {
      console.error('AchievementIntegration.getHabitCompletions error:', error);
      return [];
    }
  }

  /**
   * Get gratitude current streak - real implementation
   */
  private static async getGratitudeCurrentStreak(): Promise<number> {
    try {
      const streak = await this.journalStreak();
      return streak.currentStreak;
    } catch (error) {
      console.error('AchievementIntegration.getGratitudeCurrentStreak error:', error);
      return 0;
    }
  }

  /**
   * Get total entry count - simple fallback implementation
   */
  private static async getTotalEntryCount(): Promise<number> {
    const entries = await this.allEntries();
    return entries.length;
  }

  /**
   * Get goal progress - real implementation
   */
  private static async getGoalProgress(goalId: string): Promise<any[]> {
    try {
      return await this.shared(`progress:${goalId}`, () => this.goalStorage.getProgressByGoalId(goalId));
    } catch (error) {
      console.error('AchievementIntegration.getGoalProgress error:', error);
      return [];
    }
  }
}