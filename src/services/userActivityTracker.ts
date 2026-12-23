// User Activity Tracker Service - Monthly baseline analysis for personalized challenges
import { goalSpan } from '../utils/goalCalculations';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DateString } from '../types/common';
import { AchievementCategory, XPSourceType } from '../types/gamification';
import { formatDateToString, today, addDays, subtractDays, parseDate } from '../utils/date';
import { GamificationService } from './gamificationService';
import { getGoalStorageImpl } from '../config/featureFlags';
import { WARM_UP_ACTIVE_DAYS } from '../constants/gamification';
import { balanceScore, earnedXP, xpByArea } from './challengeMetrics';
import { isGoalOldEnoughForTrophies } from './achievements/goalAge';

// ========================================
// TYPE DEFINITIONS
// ========================================

/**
 * User's monthly activity baseline for challenge personalization
 */
export interface UserActivityBaseline {
  month: string; // "YYYY-MM" format
  userId: string;
  
  // Habit metrics (30-day analysis)
  avgDailyHabitCompletions: number;
  avgDailyBonusHabits: number;
  avgHabitVariety: number; // Different habits per day
  longestHabitStreak: number;
  totalHabitCompletions: number;
  habitConsistencyDays: number; // Days with 1+ habit completions
  
  // Journal metrics (30-day analysis)
  avgDailyJournalEntries: number;
  avgDailyBonusEntries: number;
  avgEntryLength: number;
  journalConsistencyDays: number; // Days with 3+ entries
  totalJournalEntries: number;
  qualityJournalEntries: number; // non-bonus entries (#1-3 of day) with 33+ chars (N-3.2)
  regularJournalEntries?: number; // entries #1-3 of each day, any length — Depth Explorer's count (E32)
  longestJournalStreak: number;
  
  // Goal metrics (30-day analysis)
  avgDailyGoalProgress: number;
  totalGoalProgressDays: number;
  goalsCompleted: number;
  avgGoalTargetValue: number;
  goalConsistencyDays: number; // Days with goal progress
  longestGoalStreak: number;
  
  // Consistency metrics
  appUsageDays: number; // Days with XP earned
  tripleFeatureDays: number; // All 3 features used
  perfectDays: number; // All minimums met
  longestEngagementStreak: number;
  balanceScore: number; // 0-1, how balanced feature usage is
  
  // XP metrics (for monthly total XP challenges)
  avgDailyXP: number; // Average XP earned per day over analysis period
  totalMonthlyXP: number; // Total XP earned during baseline month
  maxObservedDailyXP: number; // Highest single day XP during analysis period
  
  // Generation context
  generatedAt: Date;
  dataQuality: 'minimal' | 'partial' | 'complete'; // Based on data availability
  isFirstMonth: boolean;
  totalActiveDays: number;
  analysisStartDate: DateString;
  analysisEndDate: DateString;
}

/**
 * Daily activity summary for baseline analysis
 */
interface DailyActivitySummary {
  date: DateString;
  
  // Habit activity
  habitCompletions: number;
  bonusHabits: number;
  uniqueHabits: number;
  hasMinimumHabits: boolean; // 1+ completions
  hasAnyHabit?: boolean; // 1+ completion, scheduled OR bonus (Streak Builder counts both)
  
  // Journal activity
  journalEntries: number;
  bonusEntries: number;
  qualityJournalEntries: number; // non-bonus entries (#1-3) with 33+ chars — Reflection Expert baseline (N-3.2)
  regularJournalEntries: number; // entries #1-3, any length — Depth Explorer's count (E32)
  avgEntryLength: number;
  hasMinimumJournal: boolean; // 3+ entries
  
  // Goal activity  
  goalProgressCount: number;
  goalCompletions: number;
  hasGoalActivity: boolean;
  
  // Consistency
  earnedXP: number;
  hasTripleFeature: boolean;
  hasPerfectDay: boolean;
  hasAppUsage: boolean;
}

/**
 * Baseline calculation options
 */
interface BaselineCalculationOptions {
  userId?: string;
  analysisStartDate?: DateString;
  analysisEndDate?: DateString;
  minDaysForQuality?: number; // Minimum days of data for 'complete' quality
  cacheResults?: boolean;
  ignoreCachedData?: boolean;
}

// ========================================
// STORAGE CONSTANTS
// ========================================

const STORAGE_KEYS = {
  MONTHLY_BASELINES: 'monthly_baselines',
  BASELINE_CACHE: 'baseline_cache',
  USER_ACTIVITY_SUMMARY: 'user_activity_summary'
} as const;

// ========================================
// USER ACTIVITY TRACKER SERVICE
// ========================================

export class UserActivityTracker {

  // Data quality thresholds
  private static readonly QUALITY_THRESHOLDS = {
    MINIMAL: 5,   // < 5 days of data
    PARTIAL: 15,  // 5-15 days of data
    COMPLETE: 20  // 20+ days of data
  };

  // Warm-up threshold: Users with < 20 days get easier "warm-up" challenges
  // Full challenges (10x XP, star progression) require 20+ active days
  private static readonly WARM_UP_THRESHOLD = WARM_UP_ACTIVE_DAYS;

  // ========================================
  // PUBLIC API METHODS
  // ========================================

  /**
   * Calculate user's activity baseline for challenge generation
   */
  static async calculateMonthlyBaseline(
    options: BaselineCalculationOptions = {}
  ): Promise<UserActivityBaseline> {
    try {
      console.log('🔄 Starting monthly baseline calculation...');
      
      // Set default analysis period (last 30 days)
      // NOTE: subtractDays parses the date string at LOCAL midnight. The
      // previous `new Date(endDate)` parsed at UTC midnight, shifting the
      // analysis window by one day for users west of UTC.
      const endDate = options.analysisEndDate || today();
      const startDate = options.analysisStartDate || subtractDays(endDate, 30);
      
      const userId = options.userId || 'local_user';
      const currentMonth = endDate.substring(0, 7); // "YYYY-MM"
      
      console.log(`📊 Analyzing activity from ${startDate} to ${endDate}`);
      
      // Check for cached baseline if not ignoring cache
      if (!options.ignoreCachedData) {
        const cached = await this.getCachedBaseline(currentMonth, userId);
        if (cached && options.cacheResults !== false) {
          console.log('📦 Using cached baseline data');
          return cached;
        }
      }
      
      // Gather daily activity summaries
      const dailySummaries = await this.gatherDailyActivitySummaries(startDate, endDate);
      const activeDays = dailySummaries.filter(day => day.hasAppUsage);
      
      console.log(`📈 Analyzed ${dailySummaries.length} days (${activeDays.length} active days)`);
      
      // Calculate metrics from daily summaries
      const baseline = await this.calculateBaselineFromSummaries(
        dailySummaries,
        {
          month: currentMonth,
          userId,
          analysisStartDate: startDate,
          analysisEndDate: endDate,
          totalActiveDays: activeDays.length
        }
      );
      
      // Cache results if requested
      if (options.cacheResults !== false) {
        await this.cacheBaseline(baseline);
      }
      
      console.log(`✅ Baseline calculation complete: ${baseline.dataQuality} quality, ${baseline.totalActiveDays} active days`);
      return baseline;
      
    } catch (error) {
      console.error('UserActivityTracker.calculateMonthlyBaseline error:', error);
      // Return minimal baseline as fallback
      return this.createMinimalBaseline(options.userId || 'local_user');
    }
  }

  /**
   * Get historical baseline for a specific month
   */
  static async getHistoricalBaseline(
    month: string, // "YYYY-MM"
    userId: string = 'local_user'
  ): Promise<UserActivityBaseline | null> {
    try {
      const allBaselines = await this.getAllBaselines();
      return allBaselines.find(b => b.month === month && b.userId === userId) || null;
    } catch (error) {
      console.error('UserActivityTracker.getHistoricalBaseline error:', error);
      return null;
    }
  }

  // Note: applyStarScaling / getStarScaling removed (N-3.9, 2026-07-18) —
  // never called by production code; targets come from
  // MonthlyChallengeService.calculateTargetFromBaseline.

  /**
   * Get all stored baselines
   */
  static async getAllBaselines(): Promise<UserActivityBaseline[]> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.MONTHLY_BASELINES);
      if (!stored) return [];
      
      const baselines = JSON.parse(stored);
      return baselines.map((b: any) => ({
        ...b,
        generatedAt: new Date(b.generatedAt)
      }));
    } catch (error) {
      console.error('UserActivityTracker.getAllBaselines error:', error);
      return [];
    }
  }

  /**
   * Clear all baseline data (for testing/development)
   */
  static async clearAllBaselineData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.MONTHLY_BASELINES,
        STORAGE_KEYS.BASELINE_CACHE,
        STORAGE_KEYS.USER_ACTIVITY_SUMMARY
      ]);
      console.log('🧹 All baseline data cleared');
    } catch (error) {
      console.error('UserActivityTracker.clearAllBaselineData error:', error);
    }
  }

  // ========================================
  // PRIVATE IMPLEMENTATION METHODS
  // ========================================

  /**
   * Gather daily activity summaries for the analysis period
   */
  private static async gatherDailyActivitySummaries(
    startDate: DateString,
    endDate: DateString
  ): Promise<DailyActivitySummary[]> {
    try {
      const summaries: DailyActivitySummary[] = [];
      
      // Use static imports for storage services
      const { getHabitStorageImpl, getGratitudeStorageImpl, getGoalStorageImpl } = require('../config/featureFlags');
      const habitStorage = getHabitStorageImpl();
      const gratitudeStorage = getGratitudeStorageImpl();
      const goalStorage = getGoalStorageImpl();

      // Days with a goal step forward — the challenge's own definition
      // (a logged amount or a reading; a subtraction is no progress, an undo
      // removes the log). XP grants differ: an undone log or a subtraction
      // still left one (E32 audit). null → the old XP-based reading.
      let goalStepDays: Set<string> | null = null;
      try {
        const logs: Array<{ date: string; value: number; progressType?: string }> =
          await goalStorage.getAllProgress();
        goalStepDays = new Set(
          logs
            .filter(l => l.date >= startDate && l.date <= endDate)
            .filter(l => l.progressType === 'set' || ((l.progressType ?? 'add') === 'add' && l.value > 0))
            .map(l => l.date)
        );
      } catch (error) {
        console.warn('Goal logs unavailable for the baseline, using XP grants:', error);
      }

      // Iterate through each day in the analysis period
      let currentDate = startDate;
      while (currentDate <= endDate) {
        console.log(`🔍 Analyzing day: ${currentDate}`);
        
        // Gather habit data for this day
        const habitCompletions = await habitStorage.getCompletionsByDate(currentDate);
        const scheduledHabits = habitCompletions.filter((c: any) => !c.isBonus);
        const bonusHabits = habitCompletions.filter((c: any) => c.isBonus);
        const uniqueHabits = await habitStorage.getUniqueHabitsCompletedOnDate(currentDate);

        // Gather journal data for this day
        const journalEntries = await gratitudeStorage.getEntriesForDate(currentDate);
        const regularEntries = journalEntries.slice(0, 3); // First 3 are regular
        const bonusEntries = journalEntries.slice(3); // Rest are bonus
        const avgLength = journalEntries.length > 0 ?
          journalEntries.reduce((sum: any, e: any) => sum + e.content.length, 0) / journalEntries.length : 0;
        
        // Gather goal data for this day
        const xpTransactions = await GamificationService.getTransactionsByDateRange(currentDate, currentDate);
        const goalProgressTxs = xpTransactions.filter(tx => tx.source === XPSourceType.GOAL_PROGRESS);
        const goalCompletionTxs = xpTransactions.filter(tx => tx.source === XPSourceType.GOAL_COMPLETION);
        
        // Calculate daily totals.
        // hasHabits counts bonus completions too (N-3.15b) — keeps the
        // baseline's perfectDays/tripleFeatureDays consistent with the
        // tracker's day analysis (which always counted bonus for triple).
        const totalXP = xpTransactions.reduce((sum, tx) => sum + tx.amount, 0);
        // What XP Champion counts (E32): net, without rewards for having earned —
        // the last challenge's 12 000 XP lifted the next target out of reach
        const challengeXP = earnedXP(xpTransactions);
        const hasHabits = habitCompletions.length > 0;
        const hasJournal = journalEntries.length >= 3;
        const hasGoals = goalStepDays
          ? goalStepDays.has(currentDate)
          : goalProgressTxs.length > 0 || goalCompletionTxs.length > 0;
        
        const summary: DailyActivitySummary = {
          date: currentDate,
          
          // Habit metrics
          habitCompletions: scheduledHabits.length,
          bonusHabits: bonusHabits.length,
          uniqueHabits: uniqueHabits.length,
          hasMinimumHabits: scheduledHabits.length >= 1,
          hasAnyHabit: hasHabits,
          
          // Journal metrics
          journalEntries: journalEntries.length,
          bonusEntries: bonusEntries.length,
          // Only entries #1-3 of a day can count as "quality" for the
          // Reflection Expert challenge (quality_journal_entries tracking)
          qualityJournalEntries: regularEntries.filter((e: any) => (e.content?.length || 0) >= 33).length,
          regularJournalEntries: regularEntries.length,
          avgEntryLength: avgLength,
          hasMinimumJournal: journalEntries.length >= 3,
          
          // Goal metrics. Completions NET (a reversal takes its grant back);
          // goalsCompleted itself is counted from the stored goals below.
          goalProgressCount: goalProgressTxs.length,
          goalCompletions: Math.max(0, goalCompletionTxs.reduce(
            (n, tx) => n + (tx.amount > 0 ? 1 : tx.amount < 0 ? -1 : 0), 0)),
          // Progress Champion's day: a goal step, as the challenge counts it
          hasGoalActivity: hasGoals,
          
          // Consistency metrics
          earnedXP: challengeXP,
          // Triple = any habit + any entry + a goal step — what Triple Master
          // counts (it asked 3+ entries here, so 1–2 entries a day read 0)
          hasTripleFeature: hasHabits && journalEntries.length >= 1 && hasGoals,
          hasPerfectDay: hasHabits && hasJournal, // Goals optional for perfect day
          hasAppUsage: totalXP > 0
        };
        
        summaries.push(summary);
        
        // Move to next day.
        // CRITICAL: must use the DateString branch of addDays (LOCAL parsing).
        // The previous `new Date(currentDate)` parsed at UTC midnight; west of
        // UTC the +1 day then formatted back to the SAME date string, so this
        // loop never advanced → infinite loop / app freeze during baseline
        // calculation for users in negative UTC offsets.
        currentDate = addDays(currentDate, 1) as DateString;
      }
      
      console.log(`📊 Gathered ${summaries.length} daily summaries`);
      return summaries;
      
    } catch (error) {
      console.error('UserActivityTracker.gatherDailyActivitySummaries error:', error);
      return [];
    }
  }

  /**
   * Calculate baseline metrics from daily summaries
   */
  private static async calculateBaselineFromSummaries(
    summaries: DailyActivitySummary[],
    context: {
      month: string;
      userId: string;
      analysisStartDate: DateString;
      analysisEndDate: DateString;
      totalActiveDays: number;
    }
  ): Promise<UserActivityBaseline> {
    try {
      const activeSummaries = summaries.filter(s => s.hasAppUsage);
      const totalDays = summaries.length;
      
      // Calculate habit metrics
      const totalHabitCompletions = summaries.reduce((sum, s) => sum + s.habitCompletions, 0);
      const totalBonusHabits = summaries.reduce((sum, s) => sum + s.bonusHabits, 0);
      const totalUniqueHabits = summaries.reduce((sum, s) => sum + s.uniqueHabits, 0);
      const habitConsistencyDays = summaries.filter(s => s.hasMinimumHabits).length;
      // Streak Builder's run counts a bonus completion too (E32 audit)
      const longestHabitStreak = this.calculateLongestStreak(summaries, 'hasAnyHabit');
      
      // Calculate journal metrics
      const totalJournalEntries = summaries.reduce((sum, s) => sum + s.journalEntries, 0);
      const totalBonusEntries = summaries.reduce((sum, s) => sum + s.bonusEntries, 0);
      const totalQualityEntries = summaries.reduce((sum, s) => sum + (s.qualityJournalEntries || 0), 0);
      const totalRegularEntries = summaries.reduce((sum, s) => sum + (s.regularJournalEntries || 0), 0);
      const totalEntryLength = summaries.reduce((sum, s) => sum + (s.avgEntryLength * s.journalEntries), 0);
      const journalConsistencyDays = summaries.filter(s => s.hasMinimumJournal).length;
      const longestJournalStreak = this.calculateLongestStreak(summaries, 'hasMinimumJournal');
      
      // Calculate goal metrics
      const totalGoalProgress = summaries.reduce((sum, s) => sum + s.goalProgressCount, 0);
      // Completed goals as the challenge counts them (E32): finished in the
      // window and a week old on that day — not every GOAL_COMPLETION grant
      // (a reversal used to count, a completion without bonus did not).
      const storedCompletions = await this.countCompletedGoals(context.analysisStartDate, context.analysisEndDate);
      const totalGoalCompletions = storedCompletions ?? summaries.reduce((sum, s) => sum + s.goalCompletions, 0);
      const goalProgressDays = summaries.filter(s => s.hasGoalActivity).length;
      const goalConsistencyDays = goalProgressDays;
      const longestGoalStreak = this.calculateLongestStreak(summaries, 'hasGoalActivity');
      
      // Calculate consistency metrics
      const tripleFeatureDays = summaries.filter(s => s.hasTripleFeature).length;
      const perfectDays = summaries.filter(s => s.hasPerfectDay).length;
      const appUsageDays = activeSummaries.length;
      const longestEngagementStreak = this.calculateLongestStreak(summaries, 'hasAppUsage');
      
      // Calculate XP metrics
      const totalXP = summaries.reduce((sum, s) => sum + s.earnedXP, 0);
      const avgDailyXP = totalDays > 0 ? totalXP / totalDays : 0;
      const maxObservedDailyXP = Math.max(...summaries.map(s => s.earnedXP), 0);
      const totalMonthlyXP = totalXP;
      
      // Calculate balance score (how evenly distributed XP sources are)
      const balanceScore = await this.calculateBalanceScore(context.analysisStartDate, context.analysisEndDate);
      
      // Get average goal target value from existing goals
      const avgGoalTargetValue = await this.calculateAverageGoalTargetValue();
      
      // Determine data quality
      const dataQuality = this.determineDataQuality(context.totalActiveDays, totalDays);
      
      const baseline: UserActivityBaseline = {
        month: context.month,
        userId: context.userId,
        
        // Habit metrics (normalized to daily averages)
        avgDailyHabitCompletions: totalDays > 0 ? totalHabitCompletions / totalDays : 0,
        avgDailyBonusHabits: totalDays > 0 ? totalBonusHabits / totalDays : 0,
        avgHabitVariety: totalDays > 0 ? totalUniqueHabits / totalDays : 0,
        longestHabitStreak,
        totalHabitCompletions,
        habitConsistencyDays,
        
        // Journal metrics (normalized to daily averages)
        avgDailyJournalEntries: totalDays > 0 ? totalJournalEntries / totalDays : 0,
        avgDailyBonusEntries: totalDays > 0 ? totalBonusEntries / totalDays : 0,
        avgEntryLength: totalJournalEntries > 0 ? totalEntryLength / totalJournalEntries : 0,
        journalConsistencyDays,
        totalJournalEntries,
        qualityJournalEntries: totalQualityEntries,
        regularJournalEntries: totalRegularEntries,
        longestJournalStreak,

        // Goal metrics (normalized to daily averages)
        avgDailyGoalProgress: totalDays > 0 ? totalGoalProgress / totalDays : 0,
        totalGoalProgressDays: goalProgressDays,
        goalsCompleted: totalGoalCompletions,
        avgGoalTargetValue,
        goalConsistencyDays,
        longestGoalStreak,
        
        // Consistency metrics
        appUsageDays,
        tripleFeatureDays,
        perfectDays,
        longestEngagementStreak,
        balanceScore,
        
        // XP metrics (for monthly total XP challenges)
        avgDailyXP,
        totalMonthlyXP,
        maxObservedDailyXP,
        
        // Generation context
        generatedAt: new Date(),
        dataQuality,
        isFirstMonth: context.totalActiveDays < this.WARM_UP_THRESHOLD, // < WARM_UP_THRESHOLD (20) days = warm-up challenge
        totalActiveDays: context.totalActiveDays,
        analysisStartDate: context.analysisStartDate,
        analysisEndDate: context.analysisEndDate
      };
      
      console.log(`✅ Baseline calculated: ${baseline.dataQuality} quality, ${Math.round(baseline.avgDailyHabitCompletions * 10) / 10} avg habits/day`);
      return baseline;
      
    } catch (error) {
      console.error('UserActivityTracker.calculateBaselineFromSummaries error:', error);
      throw error;
    }
  }

  // To be continued in next part...
  
  /**
   * Calculate longest consecutive streak for a given condition
   */
  private static calculateLongestStreak(
    summaries: DailyActivitySummary[],
    condition: keyof DailyActivitySummary
  ): number {
    let longestStreak = 0;
    let currentStreak = 0;
    
    for (const summary of summaries) {
      if (summary[condition] as boolean) {
        currentStreak++;
        longestStreak = Math.max(longestStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
    }
    
    return longestStreak;
  }
  
  /**
   * Feature usage balance score (0-1) — the SAME scale the challenge measures
   * (challengeMetrics.balanceScore, E32; the baseline used its own deviation
   * formula, so targets and progress spoke different numbers).
   */
  private static async calculateBalanceScore(
    startDate: DateString,
    endDate: DateString
  ): Promise<number> {
    try {
      const transactions = await GamificationService.getTransactionsByDateRange(startDate, endDate);
      return balanceScore(xpByArea(transactions));
    } catch (error) {
      console.error('UserActivityTracker.calculateBalanceScore error:', error);
      return 0.5; // Default to medium balance
    }
  }

  /**
   * Goals completed in the window that were a week old that day (the rule
   * the challenge and the completion bonus use). null when goals can't be read.
   */
  private static async countCompletedGoals(startDate: DateString, endDate: DateString): Promise<number | null> {
    try {
      const goals = await getGoalStorageImpl().getAll();
      return goals.filter((g: any) => {
        if (g.status !== 'completed' || !g.completedDate) return false;
        const done = String(g.completedDate).substring(0, 10);
        return done >= startDate && done <= endDate && isGoalOldEnoughForTrophies(g.createdAt, done as DateString);
      }).length;
    } catch (error) {
      console.error('UserActivityTracker.countCompletedGoals error:', error);
      return null;
    }
  }

  /**
   * Calculate average goal target value from existing goals
   */
  private static async calculateAverageGoalTargetValue(): Promise<number> {
    try {
      const goalStorage = getGoalStorageImpl();
      const goals = await goalStorage.getAll();
      
      const activeGoals = goals.filter(g => g.status === 'active');
      if (activeGoals.length === 0) return 100; // Default target value
      
      // The goal's size either way, |target − start| (E16).
      const totalValue = activeGoals.reduce((sum, goal) => sum + goalSpan(goal), 0);
      return Math.round(totalValue / activeGoals.length);
      
    } catch (error) {
      console.error('UserActivityTracker.calculateAverageGoalTargetValue error:', error);
      return 100; // Default target value
    }
  }
  
  /**
   * Determine data quality based on available data
   */
  private static determineDataQuality(activeDays: number, totalDays: number): 'minimal' | 'partial' | 'complete' {
    if (activeDays < this.QUALITY_THRESHOLDS.MINIMAL) return 'minimal';
    if (activeDays < this.QUALITY_THRESHOLDS.COMPLETE) return 'partial';
    return 'complete';
  }
  
  /**
   * Create minimal baseline for new users
   */
  private static createMinimalBaseline(userId: string): UserActivityBaseline {
    const currentMonth = today().substring(0, 7);
    const todayDate = today();
    const thirtyDaysAgo = formatDateToString(addDays(new Date(todayDate), -30) as Date);
    
    return {
      month: currentMonth,
      userId,
      
      // Conservative defaults for new users
      avgDailyHabitCompletions: 1.0,
      avgDailyBonusHabits: 0.2,
      avgHabitVariety: 1.0,
      longestHabitStreak: 0,
      totalHabitCompletions: 0,
      habitConsistencyDays: 0,
      
      avgDailyJournalEntries: 3.5,
      avgDailyBonusEntries: 0.5,
      avgEntryLength: 50,
      journalConsistencyDays: 0,
      totalJournalEntries: 0,
      qualityJournalEntries: 0,
      longestJournalStreak: 0,
      
      avgDailyGoalProgress: 0.5,
      totalGoalProgressDays: 0,
      goalsCompleted: 0,
      avgGoalTargetValue: 100,
      goalConsistencyDays: 0,
      longestGoalStreak: 0,
      
      appUsageDays: 0,
      tripleFeatureDays: 0,
      perfectDays: 0,
      longestEngagementStreak: 0,
      balanceScore: 0.5,
      
      // Conservative XP defaults for new users
      avgDailyXP: 50, // Conservative daily XP estimate
      totalMonthlyXP: 0, // No historical data
      maxObservedDailyXP: 0, // No historical data
      
      generatedAt: new Date(),
      dataQuality: 'minimal',
      isFirstMonth: true,
      totalActiveDays: 0,
      analysisStartDate: thirtyDaysAgo,
      analysisEndDate: todayDate
    };
  }
  
  /**
   * Get cached baseline if available
   */
  private static async getCachedBaseline(
    month: string,
    userId: string
  ): Promise<UserActivityBaseline | null> {
    try {
      const allBaselines = await this.getAllBaselines();
      const cached = allBaselines.find(b => b.month === month && b.userId === userId);
      
      if (cached) {
        // Check if cache is still valid (less than 1 day old)
        const cacheAge = Date.now() - cached.generatedAt.getTime();
        const oneDayMs = 24 * 60 * 60 * 1000;
        
        if (cacheAge < oneDayMs) {
          return cached;
        }
      }
      
      return null;
    } catch (error) {
      console.error('UserActivityTracker.getCachedBaseline error:', error);
      return null;
    }
  }
  
  /**
   * Cache baseline data
   */
  private static async cacheBaseline(baseline: UserActivityBaseline): Promise<void> {
    try {
      const allBaselines = await this.getAllBaselines();
      
      // Remove any existing baseline for same month/user
      const filtered = allBaselines.filter(b => 
        !(b.month === baseline.month && b.userId === baseline.userId)
      );
      
      // Add new baseline
      filtered.push(baseline);
      
      // Keep only last 12 months of baselines
      const sorted = filtered
        .sort((a, b) => b.month.localeCompare(a.month))
        .slice(0, 12);
      
      await AsyncStorage.setItem(STORAGE_KEYS.MONTHLY_BASELINES, JSON.stringify(sorted));
      console.log(`💾 Cached baseline for ${baseline.month}`);
      
    } catch (error) {
      console.error('UserActivityTracker.cacheBaseline error:', error);
    }
  }
}

// Export service instance
export default UserActivityTracker;