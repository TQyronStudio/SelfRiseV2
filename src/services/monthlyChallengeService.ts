// Monthly Challenge Generation Engine
// Transforms weekly challenges into sophisticated monthly challenges with personalized difficulty scaling

import AsyncStorage from '@react-native-async-storage/async-storage';
import { TFunction } from 'i18next';
import i18next from 'i18next';
import { UserActivityTracker, UserActivityBaseline } from './userActivityTracker';
import { StarRatingService, ChallengeCompletionData } from './starRatingService';
import { formatDateToString, today, addDays, subtractDays, parseDate } from '../utils/date';
import {
  MonthlyChallenge,
  MonthlyChallengeTemplate,
  MonthlyChallengeRequirement,
  MonthlyChallengeGenerationContext,
  MonthlyChallengeGenerationResult,
  CategorySelectionWeights,
  UserChallengeRatings,
  StarRatingHistoryEntry,
  MonthlyChallengeProgress,
  AchievementCategory
} from '../types/gamification';
import { generateUUID } from '../utils/uuid';
import { FEATURE_FLAGS } from '../config/featureFlags';
import { completedMonthsInRowBefore } from './monthlyStreak';
import type { StoredMonth } from './monthShelf';
import { DEEP_ENTRIES_PER_DAY, DEEP_ENTRY_LENGTH, WARM_UP_BASE_XP } from '../constants/gamification';
import { daysBetweenInclusive, deepEntryMinLength } from './challengeMetrics';
import { fairCeiling, requirementKind } from './monthlyChallengeRules';
import { DateString } from '../types/common';
import { sqliteChallengeStorage } from './storage/SQLiteChallengeStorage';

export class MonthlyChallengeService {
  private static readonly STORAGE_KEY = 'monthly_challenges';
  private static readonly RATINGS_STORAGE_KEY = 'user_challenge_ratings';
  private static readonly PROGRESS_STORAGE_KEY = 'monthly_challenge_progress';

  // Storage adapter - uses SQLite when enabled, AsyncStorage otherwise
  private static get storage() {
    return FEATURE_FLAGS.USE_SQLITE_CHALLENGES ? sqliteChallengeStorage : null;
  }

  // Star-based XP reward structure for FULL challenges (10x multiplier for engagement)
  private static readonly MONTHLY_XP_REWARDS = {
    1: 5000,   // 1★ Easy
    2: 7500,   // 2★ Medium
    3: 12000,  // 3★ Hard
    4: 17500,  // 4★ Expert
    5: 25000   // 5★ Master
  } as const;

  // Original XP values for WARM-UP challenges (new users < 20 days)
  private static readonly WARM_UP_XP_REWARDS = {
    1: 500,   // 1★ Easy
    2: 750,   // 2★ Medium
    3: 1125,  // 3★ Hard
    4: 1688,  // 4★ Expert
    5: 2532   // 5★ Master
  } as const;

  // ===============================================
  // MONTHLY CHALLENGE TEMPLATES BY CATEGORY
  // ===============================================

  /**
   * Generate challenge templates with translations
   */
  private static getChallengeTemplates(t: TFunction): {
    HABITS: MonthlyChallengeTemplate[];
    JOURNAL: MonthlyChallengeTemplate[];
    GOALS: MonthlyChallengeTemplate[];
    CONSISTENCY: MonthlyChallengeTemplate[];
  } {
    return {
      HABITS: [
        {
          id: 'habits_consistency_master',
          category: AchievementCategory.HABITS,
          title: t('help.challenges.templates.habits_consistency_master.title'),
          description: t('help.challenges.templates.habits_consistency_master.description'),
          baselineMetricKey: 'totalHabitCompletions',
          baselineMultiplierRange: [1.05, 1.25],
          requirementTemplates: [
            {
              type: 'habits',
              description: t('help.challenges.templates.habits_consistency_master.requirement'),
              trackingKey: 'scheduled_habit_completions',
              progressMilestones: [0.25, 0.50, 0.75]
            }
          ],
          starLevelRequirements: {
            minLevel: 1,
            preferredDataQuality: ['partial', 'complete']
          },
          baseXPReward: 500,
          tags: ['consistency', 'routine', 'discipline'],
          priority: 100,
          cooldownMonths: 2,
          seasonality: ['01', '02', '09', '10'] // New year and back-to-school
        },
        {
          id: 'habits_variety_champion',
          category: AchievementCategory.HABITS,
          title: t('help.challenges.templates.habits_variety_champion.title'),
          description: t('help.challenges.templates.habits_variety_champion.description'),
          // Monthly scale (avgHabitVariety × 4 weeks) — the raw daily average
          // (1-5) could never beat the minimum floor, killing personalization (N-3.2)
          baselineMetricKey: 'monthlyHabitVariety',
          baselineMultiplierRange: [1.10, 1.30],
          requirementTemplates: [
            {
              type: 'habits',
              description: t('help.challenges.templates.habits_variety_champion.requirement'),
              trackingKey: 'unique_weekly_habits',
              progressMilestones: [0.25, 0.50, 0.75],
              weeklyTarget: 5
            }
          ],
          starLevelRequirements: {
            minLevel: 2,
            preferredDataQuality: ['complete']
          },
          baseXPReward: 550,
          tags: ['variety', 'exploration', 'growth'],
          priority: 85,
          cooldownMonths: 3
        },
        {
          id: 'habits_streak_builder',
          category: AchievementCategory.HABITS,
          title: t('help.challenges.templates.habits_streak_builder.title'),
          description: t('help.challenges.templates.habits_streak_builder.description'),
          baselineMetricKey: 'longestHabitStreak',
          baselineMultiplierRange: [1.15, 1.35],
          requirementTemplates: [
            {
              type: 'habits',
              description: t('help.challenges.templates.habits_streak_builder.requirement'),
              trackingKey: 'habit_streak_days',
              progressMilestones: [0.25, 0.50, 0.75],
              dailyTarget: 1
            }
          ],
          starLevelRequirements: {
            minLevel: 3,
            preferredDataQuality: ['complete']
          },
          baseXPReward: 600,
          tags: ['streaks', 'momentum', 'persistence'],
          priority: 90,
          cooldownMonths: 2
        },
        {
          id: 'habits_bonus_hunter',
          category: AchievementCategory.HABITS,
          title: t('help.challenges.templates.habits_bonus_hunter.title'),
          description: t('help.challenges.templates.habits_bonus_hunter.description'),
          // Monthly scale (avgDailyBonusHabits × 30) — target is a monthly count (N-3.2)
          baselineMetricKey: 'monthlyBonusHabits',
          baselineMultiplierRange: [1.20, 1.40],
          requirementTemplates: [
            {
              type: 'habits',
              description: t('help.challenges.templates.habits_bonus_hunter.requirement'),
              trackingKey: 'bonus_habit_completions',
              progressMilestones: [0.25, 0.50, 0.75]
            }
          ],
          starLevelRequirements: {
            minLevel: 2,
            preferredDataQuality: ['partial', 'complete']
          },
          baseXPReward: 525,
          tags: ['bonus', 'exceeding', 'ambitious'],
          priority: 75,
          cooldownMonths: 3
        }
      ],
      JOURNAL: [
        {
          id: 'journal_reflection_expert',
          category: AchievementCategory.JOURNAL,
          title: t('help.challenges.templates.journal_reflection_expert.title'),
          description: t('help.challenges.templates.journal_reflection_expert.description'),
          // Only entries #1-3 of a day with 33+ chars can count — totalJournalEntries
          // (incl. bonuses) produced unreachable targets for bonus-heavy users (N-3.2f)
          baselineMetricKey: 'qualityJournalEntries',
          baselineMultiplierRange: [1.05, 1.25],
          requirementTemplates: [
            {
              type: 'journal',
              description: t('help.challenges.templates.journal_reflection_expert.requirement'),
              trackingKey: 'quality_journal_entries',
              progressMilestones: [0.25, 0.50, 0.75],
              dailyTarget: 3
            }
          ],
          starLevelRequirements: {
            minLevel: 1,
            preferredDataQuality: ['partial', 'complete']
          },
          baseXPReward: 500,
          tags: ['reflection', 'quality', 'mindfulness'],
          priority: 95,
          cooldownMonths: 2
        },
        {
          id: 'journal_gratitude_guru',
          category: AchievementCategory.JOURNAL,
          title: t('help.challenges.templates.journal_gratitude_guru.title'),
          description: t('help.challenges.templates.journal_gratitude_guru.description'),
          // Target counts ALL monthly entries — the old daily bonus average
          // (~0-2) could never beat the minimum floor (N-3.2d)
          baselineMetricKey: 'totalJournalEntries',
          baselineMultiplierRange: [1.10, 1.30],
          requirementTemplates: [
            {
              type: 'journal',
              description: t('help.challenges.templates.journal_gratitude_guru.requirement'),
              trackingKey: 'total_journal_entries_with_bonus',
              progressMilestones: [0.25, 0.50, 0.75],
              dailyTarget: 4
            }
          ],
          starLevelRequirements: {
            minLevel: 2,
            preferredDataQuality: ['complete']
          },
          baseXPReward: 550,
          tags: ['gratitude', 'bonus', 'abundance'],
          priority: 85,
          cooldownMonths: 3
        },
        {
          id: 'journal_consistency_writer',
          category: AchievementCategory.JOURNAL,
          title: t('help.challenges.templates.journal_consistency_writer.title'),
          description: t('help.challenges.templates.journal_consistency_writer.description'),
          // The longest run of days with 3+ entries — the target is a run too.
          // The count of such days (scattered) asked 21–25 days in a row of
          // someone whose best run was 9 (E32 audit)
          baselineMetricKey: 'longestJournalStreak',
          baselineMultiplierRange: [1.15, 1.35],
          requirementTemplates: [
            {
              type: 'journal',
              description: t('help.challenges.templates.journal_consistency_writer.requirement'),
              trackingKey: 'daily_journal_streak',
              progressMilestones: [0.25, 0.50, 0.75],
              dailyTarget: 1
            }
          ],
          starLevelRequirements: {
            minLevel: 3,
            preferredDataQuality: ['complete']
          },
          baseXPReward: 600,
          tags: ['daily', 'consistency', 'streak'],
          priority: 90,
          cooldownMonths: 2
        },
        {
          id: 'journal_depth_explorer',
          category: AchievementCategory.JOURNAL,
          title: t('help.challenges.templates.journal_depth_explorer.title'),
          description: t('help.challenges.templates.journal_depth_explorer.description'),
          // E32 (Petr 2026-12-20): the user's USUAL number of entries (#1–3 of a
          // day), each longer than their own average × the star step (the range
          // below sets the length, not the count). The old average was done by
          // one long entry on day 1. Running avg_entry_length challenges keep
          // their old rule until their month ends.
          baselineMetricKey: 'regularJournalEntries',
          baselineMultiplierRange: [1.20, 1.40],
          requirementTemplates: [
            {
              type: 'journal',
              description: t('help.challenges.templates.journal_depth_explorer.requirement'),
              trackingKey: 'deep_journal_entries',
              progressMilestones: [0.25, 0.50, 0.75]
            }
          ],
          starLevelRequirements: {
            minLevel: 2,
            preferredDataQuality: ['partial', 'complete']
          },
          baseXPReward: 575,
          tags: ['depth', 'detail', 'insight'],
          priority: 75,
          cooldownMonths: 3
        }
      ],
      GOALS: [
        {
          id: 'goals_progress_champion',
          category: AchievementCategory.GOALS,
          title: t('help.challenges.templates.goals_progress_champion.title'),
          description: t('help.challenges.templates.goals_progress_champion.description'),
          baselineMetricKey: 'totalGoalProgressDays',
          baselineMultiplierRange: [1.05, 1.25],
          requirementTemplates: [
            {
              type: 'goals',
              description: t('help.challenges.templates.goals_progress_champion.requirement'),
              trackingKey: 'daily_goal_progress',
              progressMilestones: [0.25, 0.50, 0.75],
              dailyTarget: 1
            }
          ],
          starLevelRequirements: {
            minLevel: 1,
            preferredDataQuality: ['partial', 'complete']
          },
          baseXPReward: 525,
          tags: ['progress', 'consistency', 'achievement'],
          priority: 95,
          cooldownMonths: 2
        },
        {
          id: 'goals_completion_master',
          category: AchievementCategory.GOALS,
          title: t('help.challenges.templates.goals_completion_master.title'),
          description: t('help.challenges.templates.goals_completion_master.description'),
          baselineMetricKey: 'goalsCompleted',
          baselineMultiplierRange: [1.15, 1.35],
          requirementTemplates: [
            {
              type: 'goals',
              description: t('help.challenges.templates.goals_completion_master.requirement'),
              trackingKey: 'goal_completions',
              progressMilestones: [0.25, 0.50, 0.75]
            }
          ],
          starLevelRequirements: {
            minLevel: 2,
            preferredDataQuality: ['complete']
          },
          baseXPReward: 625,
          tags: ['completion', 'achievement', 'success'],
          priority: 85,
          cooldownMonths: 3
        }
      ],
      CONSISTENCY: [
        {
          id: 'consistency_triple_master',
          category: AchievementCategory.CONSISTENCY,
          title: t('help.challenges.templates.consistency_triple_master.title'),
          description: t('help.challenges.templates.consistency_triple_master.description'),
          baselineMetricKey: 'tripleFeatureDays',
          baselineMultiplierRange: [1.05, 1.25],
          requirementTemplates: [
            {
              type: 'consistency',
              description: t('help.challenges.templates.consistency_triple_master.requirement'),
              trackingKey: 'triple_feature_days',
              progressMilestones: [0.25, 0.50, 0.75],
              dailyTarget: 1
            }
          ],
          starLevelRequirements: {
            minLevel: 2,
            preferredDataQuality: ['complete']
          },
          baseXPReward: 600,
          tags: ['triple', 'balance', 'comprehensive'],
          priority: 100,
          cooldownMonths: 2
        },
        {
          id: 'consistency_perfect_month',
          category: AchievementCategory.CONSISTENCY,
          title: t('help.challenges.templates.consistency_perfect_month.title'),
          description: t('help.challenges.templates.consistency_perfect_month.description'),
          baselineMetricKey: 'perfectDays',
          baselineMultiplierRange: [1.15, 1.35],
          requirementTemplates: [
            {
              type: 'consistency',
              description: t('help.challenges.templates.consistency_perfect_month.requirement'),
              trackingKey: 'perfect_days',
              progressMilestones: [0.25, 0.50, 0.75],
              dailyTarget: 1
            }
          ],
          starLevelRequirements: {
            minLevel: 3,
            preferredDataQuality: ['complete']
          },
          baseXPReward: 675,
          tags: ['perfect', 'minimums', 'excellence'],
          priority: 90,
          cooldownMonths: 2
        },
        {
          id: 'consistency_xp_champion',
          category: AchievementCategory.CONSISTENCY,
          title: t('help.challenges.templates.consistency_xp_champion.title'),
          description: t('help.challenges.templates.consistency_xp_champion.description'),
          // Monthly XP total — the old avgDailyXP (daily average ~50) produced
          // a ~58 XP monthly target = instant auto-win (N-3.12b)
          baselineMetricKey: 'totalMonthlyXP',
          baselineMultiplierRange: [1.15, 1.35],
          requirementTemplates: [
            {
              type: 'consistency',
              description: t('help.challenges.templates.consistency_xp_champion.requirement'),
              trackingKey: 'monthly_xp_total',
              progressMilestones: [0.25, 0.50, 0.75],
              dailyTarget: undefined // No daily target for monthly accumulation
            }
          ],
          starLevelRequirements: {
            minLevel: 1,
            preferredDataQuality: ['partial', 'complete']
          },
          baseXPReward: 675,
          tags: ['engagement', 'daily', 'active'],
          priority: 85,
          cooldownMonths: 3
        },
        {
          id: 'consistency_balance_expert',
          category: AchievementCategory.CONSISTENCY,
          title: t('help.challenges.templates.consistency_balance_expert.title'),
          description: t('help.challenges.templates.consistency_balance_expert.description'),
          baselineMetricKey: 'balanceScore',
          baselineMultiplierRange: [1.20, 1.40],
          requirementTemplates: [
            {
              type: 'consistency',
              description: t('help.challenges.templates.consistency_balance_expert.requirement'),
              trackingKey: 'balance_score',
              progressMilestones: [0.25, 0.50, 0.75]
            }
          ],
          starLevelRequirements: {
            minLevel: 4,
            preferredDataQuality: ['complete']
          },
          baseXPReward: 700,
          tags: ['balance', 'variety', 'harmony'],
          priority: 65,
          cooldownMonths: 4
        }
      ]
    };
  }

  // ===============================================
  // TEMPLATE ACCESS AND MANAGEMENT
  // ===============================================

  /**
   * Get all available challenge templates organized by category
   */
  static getAllTemplates(t: TFunction): Record<AchievementCategory, MonthlyChallengeTemplate[]> {
    const templates = this.getChallengeTemplates(t);
    return {
      [AchievementCategory.HABITS]: [...templates.HABITS],
      [AchievementCategory.JOURNAL]: [...templates.JOURNAL],
      [AchievementCategory.GOALS]: [...templates.GOALS],
      [AchievementCategory.CONSISTENCY]: [...templates.CONSISTENCY],
      [AchievementCategory.MASTERY]: [], // No mastery challenge templates yet
      [AchievementCategory.SPECIAL]: [], // No special challenge templates yet
    };
  }

  /**
   * Get templates for a specific category
   */
  static getTemplatesForCategory(category: AchievementCategory, t: TFunction): MonthlyChallengeTemplate[] {
    const allTemplates = this.getAllTemplates(t);
    return allTemplates[category] || [];
  }

  /**
   * Get a specific template by ID
   */
  static getTemplateById(templateId: string, t: TFunction): MonthlyChallengeTemplate | null {
    const allTemplates = Object.values(this.getAllTemplates(t)).flat();
    return allTemplates.find(template => template.id === templateId) || null;
  }

  /**
   * Get star-based XP reward for FULL challenges (10x values)
   */
  static getXPRewardForStarLevel(starLevel: 1 | 2 | 3 | 4 | 5): number {
    return this.MONTHLY_XP_REWARDS[starLevel];
  }

  /**
   * Get XP reward for WARM-UP challenges (original values, for new users < 20 days)
   */
  static getWarmUpXPReward(starLevel: 1 | 2 | 3 | 4 | 5): number {
    return this.WARM_UP_XP_REWARDS[starLevel];
  }

  // ===============================================
  // STAR-BASED DIFFICULTY SCALING SYSTEM
  // ===============================================

  // Note: STAR_SCALING / getStarScaling / applyStarScaling removed (N-3.9,
  // 2026-07-18) — production targets come from calculateTargetFromBaseline
  // (linear star mapping inside each template's baselineMultiplierRange);
  // these parallel calculators were only ever called by tests.

  // Note: getDefaultStarRatings method removed - StarRatingService handles default values internally

  /**
   * Get current user star ratings using StarRatingService
   */
  static async getUserStarRatings(): Promise<UserChallengeRatings> {
    return await StarRatingService.getCurrentStarRatings();
  }

  // Note: saveUserStarRatings method removed - StarRatingService handles storage internally

  /**
   * Update star rating for a category based on challenge completion using StarRatingService
   */
  static async updateStarRatings(
    category: AchievementCategory,
    completionPercentage: number,
    month: string = formatDateToString(new Date()).substring(0, 7),
    isWarmUp: boolean = false
  ): Promise<StarRatingHistoryEntry> {
    // Create challenge completion data for StarRatingService
    const completionData: ChallengeCompletionData = {
      challengeId: `monthly_${month}_${category}`,
      category,
      completionPercentage,
      month,
      wasCompleted: completionPercentage >= 70,
      targetValue: 100, // Placeholder, will be filled by actual challenge data
      actualValue: completionPercentage,
      isWarmUp
    };

    return await StarRatingService.updateStarRatingForCompletion(completionData);
  }

  // Note: countRecentFailures method removed - StarRatingService handles failure tracking internally

  // Note: getStarLevelForCategory method removed - use StarRatingService.getCurrentStarRatings() directly

  /**
   * Reset star ratings for a category using StarRatingService
   */
  static async resetStarRating(category: AchievementCategory, newRating: 1 | 2 | 3 | 4 | 5): Promise<void> {
    await StarRatingService.resetCategoryStarRating(category, newRating);
  }

  /**
   * Get star rating statistics and progression analytics using StarRatingService
   */
  static async getStarRatingStats(): Promise<{
    currentRatings: UserChallengeRatings;
    averageStarLevel: number;
    totalProgressions: number;
    totalRegressions: number;
    monthlyTrend: 'improving' | 'stable' | 'declining';
  }> {
    // Get data from both services to maintain compatibility
    const ratings = await this.getUserStarRatings();
    const analysis = await StarRatingService.generateStarRatingAnalysis();

    return {
      currentRatings: ratings,
      averageStarLevel: analysis.overallRating,
      totalProgressions: analysis.totalCompletions,
      totalRegressions: analysis.totalFailures,
      monthlyTrend: analysis.recentTrend
    };
  }

  // ===============================================
  // BASELINE-DRIVEN CHALLENGE PARAMETER CALCULATION
  // ===============================================

  /**
   * Calculate target value for a challenge requirement based on user baseline and star level
   */
  static calculateTargetFromBaseline(
    template: MonthlyChallengeTemplate,
    userBaseline: UserActivityBaseline,
    starLevel: 1 | 2 | 3 | 4 | 5,
    fallbackValue: number = 10,
    targetMonth?: string
  ): {
    target: number;
    baselineValue: number;
    scalingMultiplier: number;
    calculationMethod: 'baseline' | 'fallback' | 'minimum';
    warnings: string[];
    /** Depth Explorer only: the length an entry needs (E32). */
    minEntryLength?: number;
  } {
    const warnings: string[] = [];
    let baselineValue = 0;
    let calculationMethod: 'baseline' | 'fallback' | 'minimum' = 'baseline';

    // Extract baseline value from the specified metric key
    try {
      baselineValue = this.extractBaselineMetric(template.baselineMetricKey, userBaseline);
      
      if (baselineValue <= 0) {
        // Nothing measured yet → the template's own minimum for the star level
        // (E32 audit). The generic per-type fallback (habits 25, journal 45,
        // goals 15, consistency 20) × the star step asked a user with no
        // completed goal for 18–21 goals, with no bonus habit for 30+ bonuses,
        // with no streak for a 29-day run.
        warnings.push(`Baseline value for ${template.baselineMetricKey} is ${baselineValue}, using the template minimum`);
        baselineValue = 0;
        calculationMethod = 'minimum';
      }
    } catch (error) {
      warnings.push(`Failed to extract baseline metric ${template.baselineMetricKey}: ${error}`);
      baselineValue = 0;
      calculationMethod = 'minimum';
    }
    void fallbackValue; // kept in the signature for callers; the minimum table decides now

    // Star multiplier: map the star level LINEARLY inside the template's
    // multiplier range (1⭐ = min … 5⭐ = max). The previous clamp of a global
    // 1.05-1.25 scale into the range made stars 1-4 identical for templates
    // with a high range minimum (N-3.3, approved 2026-07-18).
    const [minMultiplier, maxMultiplier] = template.baselineMultiplierRange;
    // Round to 4 decimals — raw float noise (1.1000000000000001) would leak
    // into user-facing targets via Math.ceil (110 → 111)
    const constrainedMultiplier = Math.round(
      (minMultiplier + ((starLevel - 1) / 4) * (maxMultiplier - minMultiplier)) * 10000
    ) / 10000;

    // Calculate target with scaling
    // Kill float epsilon in the product before ceil (100 × 1.1 =
    // 110.00000000000001 would otherwise become target 111)
    let target = Math.ceil(Math.round(baselineValue * constrainedMultiplier * 1e6) / 1e6);

    // Depth Explorer (E32): the star step lifts the LENGTH (own average ×
    // multiplier), the count stays the user's usual number of entries.
    const isDeepEntriesKey = template.requirementTemplates[0]?.trackingKey === 'deep_journal_entries';
    let minEntryLength: number | undefined;
    if (isDeepEntriesKey) {
      target = Math.round(baselineValue);
      minEntryLength = deepEntryMinLength(userBaseline.avgEntryLength || 0, constrainedMultiplier);
    }

    // Balance Expert (N-3.12c): balanceScore is a 0-1 FRACTION — integer ceil
    // is meaningless (always 1) and the old category minimum (25) then made
    // the challenge mathematically impossible. Fractional target instead.
    const isBalanceScoreKey = template.requirementTemplates[0]?.trackingKey === 'balance_score';
    if (isBalanceScoreKey) {
      // Generic numeric fallbacks (e.g. 20) are nonsense on a 0-1 scale
      const safeBaseline = baselineValue > 1 ? 0.5 : baselineValue;
      target = Math.round(safeBaseline * constrainedMultiplier * 100) / 100;
    }

    // Apply minimum target rules
    const minimumTarget = this.getMinimumTargetForTemplate(template, starLevel);
    if (target < minimumTarget) {
      warnings.push(`Calculated target ${target} below minimum ${minimumTarget}, using minimum`);
      target = minimumTarget;
      calculationMethod = 'minimum';
    }

    // Balance score ceiling: perfect 1.0 balance must never be required
    if (isBalanceScoreKey && target > 0.95) {
      warnings.push(`Balance score target ${target} capped at 0.95 (perfection is not a fair requirement)`);
      target = 0.95;
    }

    // Apply monthly limit for daily streak challenges (fairCeiling: every day of the month only at 5★)
    if (this.isDailyStreakTrackingKey(template.requirementTemplates[0]?.trackingKey)) {
      let daysInMonth: number;
      
      if (targetMonth) {
        // Parse target month (format: "YYYY-MM") and calculate days in that specific month
        const [year, month] = targetMonth.split('-').map(Number);
        if (year && month) {
          daysInMonth = new Date(year, month, 0).getDate(); // Last day of the month
        } else {
          // Invalid format, fallback to current month
          const currentDate = new Date();
          daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
        }
      } else {
        // Fallback to current month if targetMonth not provided
        const currentDate = new Date();
        daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
      }
      
      const maxDays = fairCeiling(daysInMonth, starLevel);
      if (target > maxDays) {
        const monthName = targetMonth ? `${targetMonth}` : 'current month';
        warnings.push(`Daily streak target ${target} exceeds the fair limit for ${monthName} (${daysInMonth} days), capping at ${maxDays}`);
        target = maxDays;
      }
    }

    // Structural cap for quality / deep entries (N-3.2f, E32): at most 3 a day
    // count, so more than 3 × days is unreachable by definition – and all of
    // them is a fair requirement only at 5★ (fairCeiling)
    if (template.requirementTemplates[0]?.trackingKey === 'quality_journal_entries' || isDeepEntriesKey) {
      const maxQuality = fairCeiling(DEEP_ENTRIES_PER_DAY * this.getDaysInMonth(targetMonth), starLevel);
      if (target > maxQuality) {
        warnings.push(`Quality entries target ${target} exceeds the fair limit ${maxQuality} (3/day), capping`);
        target = maxQuality;
      }
    }

    // Apply XP limit validation for XP Champion challenges (monthly XP total must be achievable)
    if (this.isXPTotalTrackingKey(template.requirementTemplates[0]?.trackingKey)) {
      let daysInMonth: number;

      if (targetMonth) {
        // Parse target month (format: "YYYY-MM") and calculate days in that specific month
        const [year, month] = targetMonth.split('-').map(Number);
        if (year && month) {
          daysInMonth = new Date(year, month, 0).getDate(); // Last day of the month
        } else {
          // Invalid format, fallback to current month
          const currentDate = new Date();
          daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
        }
      } else {
        // Fallback to current month if targetMonth not provided
        const currentDate = new Date();
        daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
      }

      // Calculate maximum achievable monthly XP based on daily XP limits
      const TOTAL_DAILY_MAX = 1500; // From DAILY_XP_LIMITS.TOTAL_DAILY_MAX
      const maxAchievableMonthlyXP = fairCeiling(TOTAL_DAILY_MAX * daysInMonth, starLevel);

      if (target > maxAchievableMonthlyXP) {
        const monthName = targetMonth ? `${targetMonth}` : 'current month';
        warnings.push(`XP target ${target} exceeds achievable limit for ${monthName} (${maxAchievableMonthlyXP} XP in ${daysInMonth} days), capping at ${maxAchievableMonthlyXP}`);
        target = maxAchievableMonthlyXP;
      }

      // Additional validation: Check if daily average is reasonable (warn if > 80% of daily limit)
      const dailyAverageRequired = target / daysInMonth;
      if (dailyAverageRequired > TOTAL_DAILY_MAX * 0.8) { // 80% of daily max is quite challenging
        warnings.push(`XP target requires high daily average (${Math.round(dailyAverageRequired)} XP/day, ${Math.round((dailyAverageRequired/TOTAL_DAILY_MAX)*100)}% of daily limit)`);
      }
    }

    return {
      target,
      baselineValue,
      scalingMultiplier: constrainedMultiplier,
      calculationMethod,
      warnings,
      ...(minEntryLength !== undefined ? { minEntryLength } : {})
    };
  }

  /**
   * Extract a specific baseline metric value from UserActivityBaseline
   */
  private static extractBaselineMetric(metricKey: string, baseline: UserActivityBaseline): number {
    // Derived metrics (N-3.2): templates whose target is a MONTHLY count but
    // whose natural baseline field is a daily average — convert the scale here
    if (metricKey === 'monthlyBonusHabits') {
      return Math.round((baseline.avgDailyBonusHabits || 0) * 30);
    }
    if (metricKey === 'monthlyHabitVariety') {
      // Weekly uniques ≈ daily variety (conservative lower bound) × 4 weeks
      return Math.round((baseline.avgHabitVariety || 0) * 4);
    }

    const metricMap: Record<string, keyof UserActivityBaseline> = {
      // Habits metrics
      'totalHabitCompletions': 'totalHabitCompletions',
      'avgDailyHabitCompletions': 'avgDailyHabitCompletions',
      'avgDailyBonusHabits': 'avgDailyBonusHabits',
      'avgHabitVariety': 'avgHabitVariety',
      'longestHabitStreak': 'longestHabitStreak',
      'habitConsistencyDays': 'habitConsistencyDays',

      // Journal metrics
      'totalJournalEntries': 'totalJournalEntries',
      'avgDailyJournalEntries': 'avgDailyJournalEntries',
      'avgDailyBonusEntries': 'avgDailyBonusEntries',
      'avgEntryLength': 'avgEntryLength',
      'journalConsistencyDays': 'journalConsistencyDays',
      'qualityJournalEntries': 'qualityJournalEntries',
      'regularJournalEntries': 'regularJournalEntries',
      'longestJournalStreak': 'longestJournalStreak',

      // Goal metrics
      'totalGoalProgressDays': 'totalGoalProgressDays',
      'avgDailyGoalProgress': 'avgDailyGoalProgress',
      'goalsCompleted': 'goalsCompleted',
      'avgGoalTargetValue': 'avgGoalTargetValue',
      'goalConsistencyDays': 'goalConsistencyDays',
      'longestGoalStreak': 'longestGoalStreak',

      // Consistency metrics
      'appUsageDays': 'totalActiveDays', // Note: renamed in baseline
      'tripleFeatureDays': 'tripleFeatureDays',
      'perfectDays': 'perfectDays',
      'longestEngagementStreak': 'longestEngagementStreak',
      'balanceScore': 'balanceScore',
      
      // XP metrics (for monthly total XP challenges)
      'avgDailyXP': 'avgDailyXP',
      'totalMonthlyXP': 'totalMonthlyXP',
      'maxObservedDailyXP': 'maxObservedDailyXP'
    };

    const mappedKey = metricMap[metricKey];
    if (!mappedKey) {
      throw new Error(`Unknown baseline metric key: ${metricKey}`);
    }

    const value = baseline[mappedKey];
    if (typeof value !== 'number') {
      throw new Error(`Baseline metric ${metricKey} is not a number: ${value}`);
    }

    return value;
  }

  /**
   * Get minimum target value for a template based on star level and category
   */
  private static getMinimumTargetForTemplate(
    template: MonthlyChallengeTemplate,
    starLevel: 1 | 2 | 3 | 4 | 5
  ): number {
    // Tracking-key-specific minimums (N-3.2, approved 2026-07-18): the value's
    // UNIT differs per key (completions vs. streak days vs. unique habits vs.
    // characters) — a per-category count minimum forced e.g. a 30-40 day
    // "streak" or 25 unique weekly habits regardless of the user's baseline.
    const trackingKeyMinimums: Record<string, number[]> = {
      'habit_streak_days':                [5, 7, 10, 14, 18],  // consecutive days
      'daily_journal_streak':             [5, 7, 10, 14, 18],  // consecutive days
      'unique_weekly_habits':             [8, 10, 12, 16, 20], // unique habits summed over weeks
      'bonus_habit_completions':          [5, 8, 12, 16, 20],  // bonus completions/month
      'quality_journal_entries':          [20, 30, 40, 50, 60], // 33+ char entries/month
      'avg_entry_length':                 [25, 30, 35, 40, 45], // characters (average) — legacy
      'deep_journal_entries':             [10, 12, 15, 18, 20], // long entries/month (E32)
      // Session #8 additions (N-3.12, same approved N-3.2 class):
      'goal_completions':                 [2, 2, 3, 3, 4],     // completed goals/month (category minima were DAYS)
      'monthly_xp_total':                 [500, 750, 1000, 1250, 1500], // XP/month
      'balance_score':                    [0.40, 0.45, 0.50, 0.60, 0.70], // 0-1 score (fractional!)
      // N-3.15a (2026-07-19): softened from category [15,18,22,25,28] so the
      // baseline personalization gets a say for lower-activity users too
      'triple_feature_days':              [8, 10, 12, 15, 18], // days with all 3 features
      'perfect_days':                     [8, 10, 12, 15, 18], // days meeting daily minimums
    };

    const trackingKey = template.requirementTemplates[0]?.trackingKey || '';
    const keyMinimums = trackingKeyMinimums[trackingKey];
    if (keyMinimums) {
      return keyMinimums[starLevel - 1] || starLevel * 5;
    }

    // Category-specific minimum targets (keys without a specific row above —
    // Goals/Consistency keys get theirs after audit sessions #8/#9)
    const categoryMinimums: Record<AchievementCategory, number[]> = {
      [AchievementCategory.HABITS]: [20, 25, 30, 35, 40], // 20-40 habits/month
      [AchievementCategory.JOURNAL]: [30, 40, 50, 60, 70], // 30-70 entries/month
      [AchievementCategory.GOALS]: [10, 12, 15, 18, 20], // 10-20 goal progress days/month
      [AchievementCategory.CONSISTENCY]: [15, 18, 22, 25, 28], // 15-28 consistency days/month
      [AchievementCategory.MASTERY]: [5, 8, 12, 15, 18], // Advanced users only
      [AchievementCategory.SPECIAL]: [1, 2, 3, 4, 5], // Event-based
    };

    const minimums = categoryMinimums[template.category] || [5, 8, 12, 15, 18];
    return minimums[starLevel - 1] || starLevel * 5; // Fallback to star * 5
  }

  /**
   * Check if tracking key represents daily streak counting (limited by days in month)
   */
  private static isDailyStreakTrackingKey(trackingKey?: string): boolean {
    const dailyStreakKeys = [
      'daily_journal_streak',
      'habit_streak_days',
      'daily_goal_progress',
      'daily_engagement_streak',
      'triple_feature_days',
      'perfect_days'
    ];

    return trackingKey ? dailyStreakKeys.includes(trackingKey) : false;
  }

  /**
   * Check if tracking key represents XP total tracking (limited by daily XP caps)
   */
  private static isXPTotalTrackingKey(trackingKey?: string): boolean {
    const xpTotalKeys = [
      'monthly_xp_total'
    ];

    return trackingKey ? xpTotalKeys.includes(trackingKey) : false;
  }

  /**
   * Create personalized challenge requirements from template and baseline data
   */
  static createPersonalizedRequirements(
    template: MonthlyChallengeTemplate,
    userBaseline: UserActivityBaseline,
    starLevel: 1 | 2 | 3 | 4 | 5,
    targetMonth?: string
  ): {
    requirements: MonthlyChallengeRequirement[];
    metadata: {
      totalWarnings: string[];
      fallbacksUsed: number;
      averageScaling: number;
    };
  } {
    const requirements: MonthlyChallengeRequirement[] = [];
    const allWarnings: string[] = [];
    let fallbacksUsed = 0;
    let totalScaling = 0;

    for (const reqTemplate of template.requirementTemplates) {
      // Calculate target value for this requirement
      const calculation = this.calculateTargetFromBaseline(
        template,
        userBaseline,
        starLevel,
        this.getDefaultFallbackForRequirement(reqTemplate.type),
        targetMonth
      );

      if (calculation.calculationMethod === 'fallback') {
        fallbacksUsed++;
      }

      totalScaling += calculation.scalingMultiplier;
      allWarnings.push(...calculation.warnings);

      // Create personalized requirement
      const personalizedRequirement: MonthlyChallengeRequirement = {
        ...reqTemplate,
        target: calculation.target,
        baselineValue: calculation.baselineValue,
        scalingMultiplier: calculation.scalingMultiplier,
        dailyTarget: reqTemplate.dailyTarget ? Math.ceil(calculation.target / this.getDaysInMonth(targetMonth)) : undefined,
        weeklyTarget: reqTemplate.weeklyTarget ? Math.ceil(calculation.target / 4) : undefined,
        ...(calculation.minEntryLength !== undefined ? { minEntryLength: calculation.minEntryLength } : {})
      };

      requirements.push(personalizedRequirement);
    }

    return {
      requirements,
      metadata: {
        totalWarnings: allWarnings,
        fallbacksUsed,
        averageScaling: totalScaling / template.requirementTemplates.length
      }
    };
  }

  /**
   * Get default fallback value for a requirement type when baseline data is insufficient
   */
  /**
   * Get number of days in the target month (or current month as fallback)
   */
  private static getDaysInMonth(targetMonth?: string): number {
    if (targetMonth) {
      const parts = targetMonth.split('-').map(Number);
      const year = parts[0];
      const month = parts[1];
      if (year && month) {
        return new Date(year, month, 0).getDate();
      }
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  }

  private static getDefaultFallbackForRequirement(requirementType: string): number {
    const fallbacks: Record<string, number> = {
      'habits': 25,        // 25 habit completions/month
      'journal': 45,       // 45 journal entries/month
      'goals': 15,         // 15 goal progress days/month
      'consistency': 20    // 20 consistency days/month
    };

    return fallbacks[requirementType] || 15;
  }

  /**
   * Validate if user baseline data is sufficient for reliable challenge generation
   */
  static validateBaselineForChallengeGeneration(baseline: UserActivityBaseline): {
    isValid: boolean;
    dataQuality: 'minimal' | 'partial' | 'complete';
    missingMetrics: string[];
    recommendations: string[];
  } {
    const missingMetrics: string[] = [];
    const recommendations: string[] = [];

    // Check essential metrics
    const essentialMetrics = [
      { key: 'totalActiveDays', min: 7, name: 'Active Days' },
      { key: 'totalHabitCompletions', min: 5, name: 'Habit Completions' },
      { key: 'totalJournalEntries', min: 10, name: 'Journal Entries' },
      { key: 'totalGoalProgressDays', min: 3, name: 'Goal Progress Days' }
    ];

    for (const metric of essentialMetrics) {
      const value = baseline[metric.key as keyof UserActivityBaseline] as number;
      if (value < metric.min) {
        missingMetrics.push(metric.name);
      }
    }

    // Determine data quality
    let dataQuality: 'minimal' | 'partial' | 'complete';
    if (baseline.totalActiveDays < 10) {
      dataQuality = 'minimal';
      recommendations.push('Use the app more consistently to improve challenge personalization');
      recommendations.push('Complete at least 10 active days for better baseline calculation');
    } else if (baseline.totalActiveDays < 20 || missingMetrics.length > 1) {
      dataQuality = 'partial';
      recommendations.push('Continue building consistent habits for more accurate challenges');
    } else {
      dataQuality = 'complete';
    }

    // Specific recommendations based on missing metrics
    if (missingMetrics.includes('Habit Completions')) {
      recommendations.push('Complete more habits to unlock better habit-based challenges');
    }
    if (missingMetrics.includes('Journal Entries')) {
      recommendations.push('Write more journal entries to improve journaling challenges');
    }
    if (missingMetrics.includes('Goal Progress Days')) {
      recommendations.push('Make progress on goals more frequently for better goal challenges');
    }

    return {
      isValid: dataQuality !== 'minimal' || baseline.totalActiveDays >= 5,
      dataQuality,
      missingMetrics,
      recommendations
    };
  }

  /**
   * Generate challenge parameters with intelligent fallbacks for new/low-data users
   */
  static generateChallengeParameters(
    template: MonthlyChallengeTemplate,
    userBaseline: UserActivityBaseline | null,
    starLevel: 1 | 2 | 3 | 4 | 5,
    isFirstMonth: boolean = false,
    targetMonth?: string
  ): {
    requirements: MonthlyChallengeRequirement[];
    xpReward: number;
    generationWarnings: string[];
    dataQualityUsed: 'complete' | 'partial' | 'minimal' | 'fallback';
    recommendedDifficulty?: 'easier' | 'harder' | undefined;
  } {
    const warnings: string[] = [];
    let dataQualityUsed: 'complete' | 'partial' | 'minimal' | 'fallback';
    let recommendedDifficulty: 'easier' | 'harder' | undefined;

    // Handle case where no baseline is available (new users)
    if (!userBaseline || isFirstMonth) {
      warnings.push('Using first-month fallback parameters for new user');
      dataQualityUsed = 'fallback';
      
      return {
        requirements: this.createWarmUpRequirements(template, starLevel),
        xpReward: this.getWarmUpXPReward(Math.max(1, starLevel - 1) as 1 | 2 | 3 | 4 | 5), // Warm-up uses original XP values
        generationWarnings: warnings,
        dataQualityUsed,
        recommendedDifficulty: starLevel > 2 ? 'easier' : undefined
      };
    }

    // Validate baseline data quality
    const validation = this.validateBaselineForChallengeGeneration(userBaseline);
    dataQualityUsed = validation.dataQuality;
    warnings.push(...validation.recommendations);

    if (!validation.isValid) {
      warnings.push('Baseline data insufficient, using conservative fallback parameters');
      dataQualityUsed = 'fallback';
      return {
        requirements: this.createWarmUpRequirements(template, Math.max(1, starLevel - 1) as 1 | 2 | 3 | 4 | 5),
        xpReward: this.getWarmUpXPReward(Math.max(1, starLevel - 1) as 1 | 2 | 3 | 4 | 5), // Fallback uses original XP values
        generationWarnings: warnings,
        dataQualityUsed
      };
    }

    // Create personalized requirements from baseline
    const personalizedReqs = this.createPersonalizedRequirements(template, userBaseline, starLevel, targetMonth);
    warnings.push(...personalizedReqs.metadata.totalWarnings);

    // Adjust difficulty recommendation based on data quality
    if (dataQualityUsed === 'minimal' && starLevel > 2) {
      recommendedDifficulty = 'easier';
      warnings.push('Consider reducing star level due to limited data quality');
    } else if (dataQualityUsed === 'complete' && starLevel < 3 && userBaseline.totalActiveDays > 25) {
      recommendedDifficulty = 'harder';
      warnings.push('Consider increasing star level based on consistent activity');
    }

    return {
      requirements: personalizedReqs.requirements,
      xpReward: this.getXPRewardForStarLevel(starLevel),
      generationWarnings: warnings,
      dataQualityUsed,
      recommendedDifficulty
    };
  }

  // ===============================================
  // FIRST-MONTH SPECIAL HANDLING FOR NEW USERS
  // ===============================================

  /**
   * Generate a complete first-month challenge experience for new users
   */
  static generateWarmUpChallenge(
    preferredCategory?: AchievementCategory,
    userId: string = 'local_user',
    t?: TFunction
  ): {
    challenge: MonthlyChallenge;
    welcomeMessage: string;
    onboardingTips: string[];
    progressGuidance: string[];
    expectations: {
      difficulty: string;
      timeCommitment: string;
      successRate: string;
    };
  } {
    // Select beginner-friendly category
    const selectedCategory = preferredCategory || this.selectBeginnerFriendlyCategory();
    
    // Get beginner template for the category
    const template = this.selectBeginnerTemplate(selectedCategory, t);
    
    // Create first-month requirements (extra conservative)
    const requirements = this.createWarmUpRequirements(template, 1); // Force level 1
    
    // Generate challenge with special first-month adjustments
    const challenge = this.createWarmUpChallengeObject(
      template,
      requirements,
      selectedCategory,
      userId
    );

    return {
      challenge,
      welcomeMessage: this.generateWarmUpWelcomeMessage(selectedCategory, template.title),
      onboardingTips: this.generateOnboardingTips(selectedCategory),
      progressGuidance: this.generateProgressGuidance(requirements),
      expectations: this.getWarmUpExpectations(selectedCategory)
    };
  }

  /**
   * Select a beginner-friendly category with random variety
   * Only picks from HABITS and JOURNAL: every newcomer can move them every day. Not GOALS:
   * its warm-up asks for days with progress, and a goal such as "12 books a year", which the
   * intro itself offers, moves once a month (2027-01-01). Goals come after the warm-ups.
   * Excludes advanced categories: MASTERY, CONSISTENCY, SPECIAL
   */
  private static selectBeginnerFriendlyCategory(): AchievementCategory {
    // Beginner-friendly categories only (easy to understand for new users)
    const beginnerCategories: AchievementCategory[] = [
      AchievementCategory.HABITS,   // Most fundamental
      AchievementCategory.JOURNAL   // Simple self-reflection
    ];

    // Random selection for variety
    const randomIndex = Math.floor(Math.random() * beginnerCategories.length);
    const selected = beginnerCategories[randomIndex] ?? AchievementCategory.HABITS;

    console.log(`🎲 [Warm-Up] Random category selected: ${selected}`);
    return selected;
  }

  /**
   * Select a beginner-friendly template with random variety
   * Picks randomly from templates with minLevel = 1 (easiest)
   */
  private static selectBeginnerTemplate(category: AchievementCategory, t?: TFunction): MonthlyChallengeTemplate {
    // Create a dummy t function if not provided (for backward compatibility)
    const tFunc = t || ((key: string) => key) as TFunction;
    const categoryTemplates = this.getTemplatesForCategory(category, tFunc);

    // Filter to only beginner-level templates (minLevel = 1)
    const beginnerTemplates = categoryTemplates.filter(
      template => template.starLevelRequirements.minLevel === 1
    );

    // If no level-1 templates, fall back to lowest available
    if (beginnerTemplates.length === 0) {
      const fallback = categoryTemplates.reduce((easiest, current) =>
        current.starLevelRequirements.minLevel < easiest.starLevelRequirements.minLevel
          ? current : easiest
      );
      console.log(`🎲 [Warm-Up] No level-1 templates, using fallback: ${fallback.id}`);
      return fallback;
    }

    // Random selection from beginner templates for variety
    const randomIndex = Math.floor(Math.random() * beginnerTemplates.length);
    const selected = beginnerTemplates[randomIndex]!; // Safe: array is guaranteed non-empty

    console.log(`🎲 [Warm-Up] Random template selected: ${selected.id} (from ${beginnerTemplates.length} options)`);
    return selected;
  }

  /**
   * Create the actual first-month challenge object
   */
  private static createWarmUpChallengeObject(
    template: MonthlyChallengeTemplate,
    requirements: MonthlyChallengeRequirement[],
    category: AchievementCategory,
    userId: string
  ): MonthlyChallenge {
    // CRITICAL: Use month utility functions to avoid timezone issues
    // Challenge should always be for CURRENT CALENDAR MONTH (1st to last day)
    const todayDate = today();
    const currentMonth = todayDate.substring(0, 7); // YYYY-MM

    // Start date = 1st day of current month
    const startDateStr = currentMonth + '-01';

    // End date = last day of current month
    // Calculate by going to 1st of NEXT month, then back 1 day
    // Local calendar arithmetic (E32 audit): UTC setters on a LOCAL midnight
    // gave '2027-01-01' as January's end east of UTC
    const endDateStr = `${startDateStr.substring(0, 7)}-${String(
      this.getDaysInMonth(startDateStr.substring(0, 7))
    ).padStart(2, '0')}`;

    return {
      id: generateUUID(),
      title: template.title, // Will be prefixed with "First Month" in components based on generationReason
      description: template.description, // First month description will be appended in components
      startDate: startDateStr,
      endDate: endDateStr,
      baseXPReward: WARM_UP_BASE_XP, // Fixed first-month XP
      starLevel: 1,
      category,
      requirements,
      userBaselineSnapshot: {
        month: startDateStr.substring(0, 7),
        analysisStartDate: startDateStr,
        analysisEndDate: endDateStr,
        dataQuality: 'minimal',
        totalActiveDays: 0
      },
      scalingFormula: 'warm_up_conservative * 0.7', // matches createWarmUpRequirements (N-3.8)
      isActive: true,
      generationReason: 'warm_up',
      categoryRotation: [],
      templateId: template.id, // anti-repeat history (N-3.4)
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  /**
   * Generate personalized welcome message for first-month users
   */
  private static generateWarmUpWelcomeMessage(
    category: AchievementCategory, 
    templateTitle: string
  ): string {
    const categoryMessages: Record<AchievementCategory, string> = {
      [AchievementCategory.HABITS]:
        `Welcome to your first monthly challenge! 🎉\n\nWe're starting you with "${templateTitle}" because building consistent habits is the foundation of personal growth. This challenge is designed to be achievable while helping you develop a sustainable routine.`,

      [AchievementCategory.JOURNAL]:
        `Welcome to monthly challenges! ✍️\n\nYour first challenge "${templateTitle}" focuses on journaling - a powerful tool for self-reflection and personal growth. We've made the targets gentle to help you build this valuable habit.`,

      [AchievementCategory.GOALS]:
        `Welcome to your goal-focused challenge! 🎯\n\n"${templateTitle}" will help you develop consistency in working toward your objectives. We've set achievable targets so you can experience success while building momentum.`,

      [AchievementCategory.CONSISTENCY]:
        `Welcome to your comprehensive challenge! 🌟\n\n"${templateTitle}" introduces you to using multiple features of the app consistently. We've made it extra achievable so you can explore and find what works for you.`,

      [AchievementCategory.MASTERY]:
        `Welcome to your mastery journey! 👑\n\nYou're starting with "${templateTitle}" to develop well-rounded habits. This first month focuses on exploration and discovery.`,

      [AchievementCategory.SPECIAL]:
        `Welcome to a special challenge! ✨\n\n"${templateTitle}" is designed specifically for newcomers to provide a unique introduction experience.`
    };

    return categoryMessages[category] || `Welcome to your first monthly challenge: "${templateTitle}"! We're excited to have you on this journey of growth and achievement.`;
  }

  /**
   * Generate category-specific onboarding tips
   */
  private static generateOnboardingTips(category: AchievementCategory): string[] {
    const categoryTips: Record<AchievementCategory, string[]> = {
      [AchievementCategory.HABITS]: [
        '📱 Open the app daily to check your progress',
        '⏰ Set a consistent time each day for habit completion',
        '🎯 Start small - consistency beats intensity',
        '🔄 Use the habit tracking feature to mark completions',
        '🏆 Celebrate small wins along the way'
      ],
      
      [AchievementCategory.JOURNAL]: [
        '📓 Write authentically - there\'s no wrong way to journal',
        '🌅 Try journaling at the same time each day',
        '💭 Focus on your thoughts, feelings, and experiences',
        '📈 Aim for 3+ entries daily for consistency',
        '🎨 Express yourself freely - length doesn\'t matter initially'
      ],
      
      [AchievementCategory.GOALS]: [
        '🎯 Set specific, measurable goals',
        '📊 Track progress daily, even if small',
        '🔍 Break large goals into smaller tasks',
        '✅ Use the goal progress feature regularly',
        '💪 Consistency in small steps leads to big results'
      ],
      
      [AchievementCategory.CONSISTENCY]: [
        '🔄 Try to use all three features (habits, journal, goals) daily',
        '📱 Make app usage part of your daily routine',
        '⚖️ Balance your activities across different areas',
        '📅 Check your progress weekly to stay motivated',
        '🌟 Aim for perfect days but don\'t stress if you miss one'
      ],

      [AchievementCategory.MASTERY]: [
        '🧠 Focus on understanding rather than just completing',
        '📊 Pay attention to your activity balance',
        '🎯 Quality over quantity in all activities',
        '📈 Track your improvement over time',
        '🏅 Mastery comes from consistent practice'
      ],

      [AchievementCategory.SPECIAL]: [
        '✨ This is a unique challenge designed just for you',
        '🎉 Take your time to explore and learn',
        '📱 Familiarize yourself with app features',
        '🎯 Focus on building foundation habits',
        '💫 Enjoy this special introduction experience'
      ]
    };

    return categoryTips[category] || [
      '📱 Open the app daily to stay engaged',
      '🎯 Focus on consistency over perfection',
      '🎉 Celebrate your progress along the way',
      '💪 Build momentum with small daily actions'
    ];
  }

  /**
   * Generate specific progress guidance based on requirements
   */
  private static generateProgressGuidance(requirements: MonthlyChallengeRequirement[]): string[] {
    const guidance: string[] = [];

    for (const req of requirements) {
      const dailyTarget = req.dailyTarget || Math.ceil(req.target / this.getDaysInMonth());
      if (req.type === 'habits') {
        guidance.push(i18next.t('challenges.guidance.habitsTarget', { target: req.target, daily: dailyTarget }));
        guidance.push(i18next.t('challenges.guidance.habitsTip'));
      } else if (req.type === 'journal') {
        guidance.push(i18next.t('challenges.guidance.journalTarget', { target: req.target, daily: dailyTarget }));
        guidance.push(i18next.t('challenges.guidance.journalTip'));
      } else if (req.type === 'goals') {
        guidance.push(i18next.t('challenges.guidance.goalsTarget', { target: req.target }));
        guidance.push(i18next.t('challenges.guidance.goalsTip'));
      } else if (req.type === 'consistency') {
        guidance.push(i18next.t('challenges.guidance.consistencyTarget', { target: req.target }));
        guidance.push(i18next.t('challenges.guidance.consistencyTip'));
      }
    }

    // Add general guidance
    guidance.push(i18next.t('challenges.guidance.checkProgress'));
    guidance.push(i18next.t('challenges.guidance.buildHabit'));

    return guidance;
  }

  /**
   * Set appropriate expectations for first-month users
   */
  private static getWarmUpExpectations(category: AchievementCategory): {
    difficulty: string;
    timeCommitment: string;
    successRate: string;
  } {
    const expectations = {
      [AchievementCategory.HABITS]: {
        difficulty: 'Gentle introduction - focuses on building consistent daily habits',
        timeCommitment: '5-10 minutes daily for habit tracking and completion',
        successRate: '85%+ completion rate expected with consistent daily engagement'
      },
      
      [AchievementCategory.JOURNAL]: {
        difficulty: 'Easy start - emphasizes daily writing practice over length',
        timeCommitment: '10-15 minutes daily for journaling and reflection',
        successRate: '80%+ completion rate with regular daily entries'
      },
      
      [AchievementCategory.GOALS]: {
        difficulty: 'Manageable - focuses on daily goal engagement rather than completion',
        timeCommitment: '5-10 minutes daily for goal planning and progress tracking',
        successRate: '75%+ completion rate with consistent daily goal work'
      },
      
      [AchievementCategory.CONSISTENCY]: {
        difficulty: 'Comprehensive but achievable - introduces all app features gradually',
        timeCommitment: '15-20 minutes daily across habits, journal, and goals',
        successRate: '70%+ completion rate with balanced daily engagement'
      },

      [AchievementCategory.MASTERY]: {
        difficulty: 'Advanced challenges for experienced users',
        timeCommitment: '20-30 minutes daily for comprehensive personal development',
        successRate: '60%+ completion rate for advanced achievement challenges'
      },

      [AchievementCategory.SPECIAL]: {
        difficulty: 'Unique and time-limited challenges',
        timeCommitment: 'Variable based on specific challenge requirements',
        successRate: '65%+ completion rate for special event achievements'
      }
    };

    return expectations[category] || {
      difficulty: 'Balanced monthly challenge',
      timeCommitment: '10-15 minutes daily',
      successRate: '75%+ completion rate expected'
    };
  }

  /**
   * Create conservative first-month requirements for new users
   */
  private static createWarmUpRequirements(
    template: MonthlyChallengeTemplate,
    starLevel: 1 | 2 | 3 | 4 | 5
  ): MonthlyChallengeRequirement[] {
    const requirements: MonthlyChallengeRequirement[] = [];

    for (const reqTemplate of template.requirementTemplates) {
      const baseTarget = this.getDefaultFallbackForRequirement(reqTemplate.type);
      
      // Extra conservative scaling for first month
      const conservativeMultiplier = 0.7; // 30% reduction from already conservative defaults
      // XP is not a count of days or entries: the type default (consistency
      // 20 × 0.7) made the XP Champion warm-up "earn 14 XP" — one tap.
      // Its own 1★ minimum instead, about a week of ordinary use (E32 audit)
      const target = reqTemplate.trackingKey === 'monthly_xp_total'
        ? this.getMinimumTargetForTemplate(template, 1)
        : Math.ceil(baseTarget * conservativeMultiplier);

      const firstMonthRequirement: MonthlyChallengeRequirement = {
        ...reqTemplate,
        target: Math.max(target, this.getMinimumWarmUpTarget(reqTemplate.type)),
        baselineValue: baseTarget,
        scalingMultiplier: conservativeMultiplier,
        dailyTarget: reqTemplate.dailyTarget ? Math.ceil(target / this.getDaysInMonth()) : undefined,
        weeklyTarget: reqTemplate.weeklyTarget ? Math.ceil(target / 4) : undefined,
        description: reqTemplate.description,
        // Depth Explorer without a baseline: the default length bar (E32)
        ...(reqTemplate.trackingKey === 'deep_journal_entries'
          ? { minEntryLength: DEEP_ENTRY_LENGTH.FALLBACK }
          : {})
      };

      requirements.push(firstMonthRequirement);
    }

    return requirements;
  }

  /**
   * Get absolute minimum targets for first-month users to ensure achievability
   */
  private static getMinimumWarmUpTarget(requirementType: string): number {
    const minimums: Record<string, number> = {
      'habits': 15,        // 15 habit completions/month (very achievable)
      'journal': 20,       // 20 journal entries/month (less than 1/day)
      'goals': 10,         // 10 goal progress days/month (1/3 of days)
      'consistency': 12    // 12 consistency days/month (achievable balance)
    };

    return minimums[requirementType] || 10;
  }

  /**
   * Check if user qualifies for warm-up treatment (< 20 days of activity)
   */
  static shouldUseWarmUpTreatment(userBaseline: UserActivityBaseline | null): boolean {
    if (!userBaseline) {
      console.log('🔍 [Warm-Up Check] No baseline → Warm-Up Treatment');
      return true; // No baseline = new user
    }

    // Warm-up if user has < 20 days of activity (isFirstMonth flag uses WARM_UP_THRESHOLD)
    const isWarmUp = userBaseline.isFirstMonth;

    console.log('🔍 [Warm-Up Check]', {
      isWarmUp,
      totalActiveDays: userBaseline.totalActiveDays,
      dataQuality: userBaseline.dataQuality,
      result: isWarmUp
    });

    return isWarmUp;
  }

  // ===============================================
  // INTELLIGENT CATEGORY SELECTION ALGORITHM
  // ===============================================

  /**
   * Select the best challenge category for the month ensuring variety and user engagement
   */
  static selectChallengeCategory(
    userBaseline: UserActivityBaseline | null,
    starRatings: UserChallengeRatings,
    recentCategoryHistory: AchievementCategory[],
    forceCategory?: AchievementCategory
  ): {
    selectedCategory: AchievementCategory;
    selectionReason: string;
    alternativeCategories: AchievementCategory[];
    categoryWeights: CategorySelectionWeights[];
    warnings: string[];
  } {
    const warnings: string[] = [];
    
    // If category is forced (manual generation), use it
    if (forceCategory) {
      return {
        selectedCategory: forceCategory,
        selectionReason: `Manually selected category: ${forceCategory}`,
        alternativeCategories: this.getAvailableCategories().filter(cat => cat !== forceCategory),
        categoryWeights: [],
        warnings: ['Using manually forced category - variety rules bypassed']
      };
    }

    // Get all available categories
    const availableCategories = this.getAvailableCategories();
    
    // Calculate weights for each category
    const categoryWeights = availableCategories.map(category => 
      this.calculateCategoryWeight(category, userBaseline, starRatings, recentCategoryHistory)
    );

    // Sort by final weight (descending)
    categoryWeights.sort((a, b) => b.finalWeight - a.finalWeight);

    // Validate top choice meets minimum requirements
    const topChoice = categoryWeights[0];
    if (!topChoice || topChoice.finalWeight <= 0) {
      warnings.push('All categories have zero weight, falling back to habits category');
      return {
        selectedCategory: AchievementCategory.HABITS,
        selectionReason: 'Fallback to habits due to insufficient data',
        alternativeCategories: availableCategories.filter(cat => cat !== AchievementCategory.HABITS),
        categoryWeights,
        warnings
      };
    }

    // Check for recent usage penalty (avoid same category 2 months in a row)
    const mostRecentCategory = recentCategoryHistory[0];
    if (topChoice.category === mostRecentCategory && topChoice.recentUsagePenalty > 0) {
      // If top choice was used last month, try to select a different one
      const alternativeChoice = categoryWeights.find(weight => 
        weight.category !== mostRecentCategory && weight.finalWeight > 0
      );

      if (alternativeChoice && alternativeChoice.finalWeight >= topChoice.finalWeight * 0.7) {
        warnings.push(`Avoided repeating ${topChoice.category} category from last month`);
        return {
          selectedCategory: alternativeChoice.category,
          selectionReason: `Selected ${alternativeChoice.category} to avoid repetition (weight: ${alternativeChoice.finalWeight.toFixed(2)})`,
          alternativeCategories: categoryWeights
            .filter(w => w.category !== alternativeChoice.category)
            .map(w => w.category),
          categoryWeights,
          warnings
        };
      }
    }

    // Use top weighted choice
    return {
      selectedCategory: topChoice.category,
      selectionReason: `Highest weighted category (weight: ${topChoice.finalWeight.toFixed(2)})`,
      alternativeCategories: categoryWeights.slice(1).map(w => w.category),
      categoryWeights,
      warnings
    };
  }

  /**
   * Calculate selection weight for a category based on multiple factors
   */
  private static calculateCategoryWeight(
    category: AchievementCategory,
    userBaseline: UserActivityBaseline | null,
    starRatings: UserChallengeRatings,
    recentCategoryHistory: AchievementCategory[]
  ): CategorySelectionWeights {
    // Base weight for each category (preference order)
    const baseWeights: Record<AchievementCategory, number> = {
      [AchievementCategory.HABITS]: 100,      // Most fundamental
      [AchievementCategory.JOURNAL]: 95,      // Core self-reflection
      [AchievementCategory.CONSISTENCY]: 90,  // Multi-feature engagement
      [AchievementCategory.GOALS]: 85,        // Achievement-focused
      [AchievementCategory.MASTERY]: 70,      // Advanced users only
      [AchievementCategory.SPECIAL]: 50,      // Event-based
    };

    const baseWeight = baseWeights[category] || 50;
    
    // User engagement multiplier based on their activity in this category
    const engagementMultiplier = this.calculateUserEngagementMultiplier(category, userBaseline);
    
    // Recent usage penalty (heavily penalize categories used in last 2 months)
    const recentUsagePenalty = this.calculateRecentUsagePenalty(category, recentCategoryHistory);
    
    // Star level bonus (prefer categories where user has good but not perfect ratings)
    const starLevelBonus = this.calculateStarLevelBonus(category, starRatings);
    
    // Data quality bonus (prefer categories where we have good baseline data)
    const dataQualityBonus = this.calculateDataQualityBonus(category, userBaseline);
    
    // Calculate final weight
    const finalWeight = Math.max(0, 
      baseWeight * engagementMultiplier * (1 - recentUsagePenalty) + starLevelBonus + dataQualityBonus
    );

    return {
      category,
      baseWeight,
      userEngagementMultiplier: engagementMultiplier,
      recentUsagePenalty,
      starLevelBonus,
      dataQualityBonus,
      finalWeight
    };
  }

  /**
   * Calculate user engagement multiplier for a category based on their historical activity
   */
  private static calculateUserEngagementMultiplier(
    category: AchievementCategory,
    userBaseline: UserActivityBaseline | null
  ): number {
    if (!userBaseline) return 1.0; // Neutral for new users

    // Define engagement metrics for each category
    const engagementMetrics: Record<AchievementCategory, (baseline: UserActivityBaseline) => number> = {
      [AchievementCategory.HABITS]: (b) => 
        (b.totalHabitCompletions * 0.4) + (b.habitConsistencyDays * 0.6),
      
      [AchievementCategory.JOURNAL]: (b) => 
        (b.totalJournalEntries * 0.3) + (b.journalConsistencyDays * 0.5) + (b.avgEntryLength / 50 * 0.2),
      
      [AchievementCategory.GOALS]: (b) => 
        (b.totalGoalProgressDays * 0.6) + (b.goalsCompleted * 10 * 0.4),
      
      [AchievementCategory.CONSISTENCY]: (b) =>
        (b.tripleFeatureDays * 0.4) + (b.perfectDays * 0.4) + (b.totalActiveDays * 0.2),

      [AchievementCategory.MASTERY]: (b) =>
        (b.balanceScore * 50) + (b.longestEngagementStreak * 2),

      [AchievementCategory.SPECIAL]: () => 0  // Event-based, not engagement driven
    };

    const engagementScore = engagementMetrics[category]?.(userBaseline) || 0;
    
    // Convert to multiplier (0.5 to 1.5 range)
    // Higher engagement = higher multiplier, but not overly punishing low engagement
    return 0.5 + Math.min(1.0, engagementScore / 100);
  }

  /**
   * Calculate penalty for recently used categories to ensure variety
   */
  private static calculateRecentUsagePenalty(
    category: AchievementCategory,
    recentCategoryHistory: AchievementCategory[]
  ): number {
    const penalties = [0.8, 0.4, 0.1]; // Last month: 80% penalty, 2 months ago: 40%, 3 months ago: 10%
    
    let totalPenalty = 0;
    for (let i = 0; i < Math.min(recentCategoryHistory.length, penalties.length); i++) {
      if (recentCategoryHistory[i] === category) {
        totalPenalty += penalties[i]!;
      }
    }
    
    return Math.min(0.9, totalPenalty); // Max 90% penalty
  }

  /**
   * Calculate bonus based on user's star level in the category
   */
  private static calculateStarLevelBonus(
    category: AchievementCategory,
    starRatings: UserChallengeRatings
  ): number {
    const categoryKey = category.toLowerCase() as keyof Omit<UserChallengeRatings, 'history' | 'lastUpdated'>;
    const starLevel = (starRatings[categoryKey] || 1) as 1 | 2 | 3 | 4 | 5;
    
    // Prefer categories with 2-4 stars (room for growth but not too easy)
    const starBonus = {
      1: 5,   // New category, slight bonus
      2: 15,  // Good learning opportunity
      3: 10,  // Balanced challenge
      4: 5,   // Getting challenging
      5: 0    // Already mastered, less priority
    };
    
    return starBonus[starLevel as 1 | 2 | 3 | 4 | 5] || 0;
  }

  /**
   * Calculate bonus based on data quality available for the category
   */
  private static calculateDataQualityBonus(
    category: AchievementCategory,
    userBaseline: UserActivityBaseline | null
  ): number {
    if (!userBaseline) return 0;

    // Check if we have sufficient data for this category
    const dataRequirements: Record<AchievementCategory, (baseline: UserActivityBaseline) => boolean> = {
      [AchievementCategory.HABITS]: (b) => b.totalHabitCompletions >= 10 && b.habitConsistencyDays >= 5,
      [AchievementCategory.JOURNAL]: (b) => b.totalJournalEntries >= 20 && b.journalConsistencyDays >= 7,
      [AchievementCategory.GOALS]: (b) => b.totalGoalProgressDays >= 5 && b.goalsCompleted >= 1,
      [AchievementCategory.CONSISTENCY]: (b) => b.totalActiveDays >= 15 && b.tripleFeatureDays >= 3,
      [AchievementCategory.MASTERY]: (b) => b.totalActiveDays >= 25 && b.balanceScore > 0.5,
      [AchievementCategory.SPECIAL]: () => true,     // Always available
    };

    const hasGoodData = dataRequirements[category]?.(userBaseline) || false;
    return hasGoodData ? 10 : -5; // Bonus for good data, small penalty for poor data
  }

  /**
   * Get list of categories that are currently available for selection
   */
  private static getAvailableCategories(): AchievementCategory[] {
    return [
      AchievementCategory.HABITS,
      AchievementCategory.JOURNAL,
      AchievementCategory.GOALS,
      AchievementCategory.CONSISTENCY
      // Note: MASTERY, SOCIAL, SPECIAL will be added when templates are implemented
    ];
  }

  /**
   * Select template within chosen category based on user star level and data quality
   */
  static selectTemplateForCategory(
    category: AchievementCategory,
    userBaseline: UserActivityBaseline | null,
    starLevel: 1 | 2 | 3 | 4 | 5,
    previousTemplateIds: string[] = [],
    t: TFunction,
    targetMonth?: string, // 'YYYY-MM' — the month the challenge is FOR (N-3.11)
    impossibleKeys: readonly string[] = [] // tracking keys this user cannot move at all
  ): {
    selectedTemplate: MonthlyChallengeTemplate;
    selectionReason: string;
    alternativeTemplates: MonthlyChallengeTemplate[];
    warnings: string[];
  } {
    const warnings: string[] = [];
    const categoryTemplates = this.getTemplatesForCategory(category, t).filter(
      template => !template.requirementTemplates.some(r => impossibleKeys.includes(r.trackingKey))
    );
    
    if (categoryTemplates.length === 0) {
      throw new Error(`No templates available for category: ${category}`);
    }

    // Filter out recently used templates (avoid same template within 6 months)
    const availableTemplates = categoryTemplates.filter(template => 
      !previousTemplateIds.includes(template.id)
    );

    const templatePool = availableTemplates.length > 0 ? availableTemplates : categoryTemplates;
    
    if (availableTemplates.length === 0) {
      warnings.push('All templates recently used, allowing repeats');
    }

    // Filter templates suitable for user's star level and data quality
    const suitableTemplates = templatePool.filter(template => {
      const meetsMinLevel = starLevel >= template.starLevelRequirements.minLevel;
      const hasDataQuality = !userBaseline || 
        template.starLevelRequirements.preferredDataQuality.includes(userBaseline.dataQuality);
      
      return meetsMinLevel && hasDataQuality;
    });

    // If no suitable templates, relax data quality requirements
    const finalTemplatePool = suitableTemplates.length > 0 ? suitableTemplates : 
      templatePool.filter(t => starLevel >= t.starLevelRequirements.minLevel);

    if (finalTemplatePool.length === 0) {
      warnings.push('No templates meet star level requirements, using lowest difficulty template');
      const fallbackTemplate = templatePool.reduce((min, template) => 
        template.starLevelRequirements.minLevel < min.starLevelRequirements.minLevel ? template : min
      );
      
      return {
        selectedTemplate: fallbackTemplate,
        selectionReason: 'Fallback template due to insufficient star level',
        alternativeTemplates: templatePool.filter(t => t.id !== fallbackTemplate.id),
        warnings
      };
    }

    // ===============================================
    // WEIGHTED RANDOM SELECTION WITH ANTI-REPEAT
    // ===============================================
    // Priority acts as weight, but adds randomness to ensure variety
    // Higher priority = higher chance, but not guaranteed selection
    // Like drawing cards from a deck where some cards are duplicated based on priority

    // Seasonality is evaluated for the TARGET month (N-3.11, approved
    // 2026-07-19): preview generation runs on the 25th+ of the previous month,
    // so "current month" missed exactly the months seasonality was made for
    // (a January challenge prepared in December asked "is December seasonal?").
    const monthString = targetMonth?.split('-')[1]
      ?? (new Date().getMonth() + 1).toString().padStart(2, '0');

    // Calculate weighted scores for each template
    const weightedTemplates = finalTemplatePool.map(template => {
      let weight = template.priority; // Base weight from priority (65-100)

      // Seasonal bonus: +15 weight for seasonal templates. Must stay BELOW the
      // ±20 random variance — at the old +30 the seasonal template could not
      // lose in its months, silently restoring the October 2025 monopoly
      // (N-3.16, approved 2026-07-19).
      if (template.seasonality?.includes(monthString)) {
        weight += 15;
      }

      // Anti-repeat penalty: -40 weight if recently used (strong discouragement)
      if (previousTemplateIds.includes(template.id)) {
        weight -= 40;
      }

      // Add random variance (±20 points) to introduce unpredictability
      // This ensures variety while still respecting priority
      const randomVariance = (Math.random() - 0.5) * 40; // Range: -20 to +20
      const finalWeight = Math.max(0, weight + randomVariance);

      return {
        template,
        weight: finalWeight,
        baseWeight: weight,
        randomVariance,
        isSeasonal: template.seasonality?.includes(monthString) || false,
        wasRecentlyUsed: previousTemplateIds.includes(template.id)
      };
    });

    // Sort by final weight (highest to lowest)
    weightedTemplates.sort((a, b) => b.weight - a.weight);

    // Select the template with highest weighted score
    const selectedWeighted = weightedTemplates[0]!; // Array is never empty due to validation above
    const finalSelection = selectedWeighted.template;

    // Build detailed selection reason
    let selectionReason = `Weighted random selection (weight: ${Math.round(selectedWeighted.weight)})`;
    const reasonParts: string[] = [];

    if (selectedWeighted.isSeasonal) {
      reasonParts.push('seasonal bonus +15');
    }
    if (selectedWeighted.wasRecentlyUsed) {
      reasonParts.push('repeat penalty -40');
    }
    reasonParts.push(`random variance ${selectedWeighted.randomVariance >= 0 ? '+' : ''}${Math.round(selectedWeighted.randomVariance)}`);

    if (reasonParts.length > 0) {
      selectionReason += ` (${reasonParts.join(', ')})`;
    }

    // Log selection details for debugging
    console.log('🎲 Template selection weights:', weightedTemplates.map(w => ({
      id: w.template.id,
      priority: w.template.priority,
      finalWeight: Math.round(w.weight),
      seasonal: w.isSeasonal,
      recent: w.wasRecentlyUsed
    })));

    return {
      selectedTemplate: finalSelection,
      selectionReason,
      alternativeTemplates: templatePool.filter(t => t.id !== finalSelection.id),
      warnings
    };
  }

  // ===============================================
  // CHALLENGE GENERATION ENGINE & SCHEDULING
  // ===============================================

  /**
   * Generate a personalized monthly challenge based on user baseline and star ratings
   */
  static async generateMonthlyChallenge(context: MonthlyChallengeGenerationContext, t: TFunction): Promise<MonthlyChallengeGenerationResult> {
    const startTime = Date.now();
    const warnings: string[] = [];
    const alternatives: string[] = [];

    try {
      // CRITICAL (July 2026 log finding): challenge titles/descriptions are
      // resolved through t() at generation time and PERSISTED. i18next
      // initializes asynchronously — generating before it is ready stored raw
      // keys ('help.challenges.templates.…title') as user-visible titles.
      // Wait for readiness before building any template texts.
      if (!i18next.isInitialized) {
        console.log('⏳ [MonthlyChallengeService] Waiting for i18next before generation…');
        await new Promise<void>((resolve) => {
          const done = () => { i18next.off('initialized', done); resolve(); };
          i18next.on('initialized', done);
          if (i18next.isInitialized) done(); // race guard
        });
      }

      // Check if user qualifies for warm-up treatment (< 20 days of activity)
      if (context.isFirstMonth || this.shouldUseWarmUpTreatment(context.userBaseline)) {
        const warmUpResult = this.generateWarmUpChallenge(context.forceCategory, context.userId, t);
        // The days that are left (E32 — a late starter's warm-up, R1)
        warnings.push(...(await this.fitRequirementsToDaysLeft(warmUpResult.challenge.requirements, context.month, warmUpResult.challenge.starLevel)));

        // Save warm-up challenge to storage if not dry run
        if (!context.dryRun) {
          console.log('📝 [MonthlyChallengeService] Saving WARM-UP challenge:', warmUpResult.challenge.id);
          await this.saveGeneratedChallenge(warmUpResult.challenge);
          console.log('📝 [MonthlyChallengeService] Warm-up challenge saved, now updating history');
          await this.updateChallengeHistory(context.userId, warmUpResult.challenge);
          console.log('📝 [MonthlyChallengeService] Warm-up history updated successfully');
        }

        return {
          challenge: warmUpResult.challenge,
          generationMetadata: {
            selectedTemplate: 'warm_up_special',
            appliedStarLevel: 1,
            baselineUsed: 0,
            scalingApplied: 0.7,
            alternativesConsidered: ['warm_up_onboarding'],
            generationTimeMs: Date.now() - startTime,
            warnings: ['Warm-up challenge generated with beginner-friendly settings']
          },
          success: true
        };
      }

      // Get user star ratings
      const starRatings = await this.getUserStarRatings();

      // Select challenge category
      const categorySelection = this.selectChallengeCategory(
        context.userBaseline,
        starRatings,
        context.recentCategoryHistory,
        context.forceCategory
      );
      warnings.push(...categorySelection.warnings);
      alternatives.push(...categorySelection.alternativeCategories.map(cat => `category:${cat}`));

      // Get star level for selected category using StarRatingService
      const currentRatings = await StarRatingService.getCurrentStarRatings();
      const categoryKey = categorySelection.selectedCategory.toLowerCase() as keyof Omit<UserChallengeRatings, 'history' | 'lastUpdated'>;
      const starLevel = (currentRatings[categoryKey] || 1) as 1 | 2 | 3 | 4 | 5;

      // Bonus Hunter needs a day a habit is NOT scheduled — a bonus completion
      // can happen only there. With every habit scheduled every day it is
      // impossible: it never enters the draw (E32 audit; a swap AFTER the draw
      // could pick a template above the user's level, or find none).
      const impossibleKeys: string[] = [];
      if (categorySelection.selectedCategory === AchievementCategory.HABITS) {
        const slots = await this.habitSlotsLeft(context.month);
        if (slots.habits > 0 && slots.free === 0) impossibleKeys.push('bonus_habit_completions');
      }

      // Select template within category
      const templateSelection = this.selectTemplateForCategory(
        categorySelection.selectedCategory,
        context.userBaseline,
        starLevel,
        await this.getRecentTemplateIds(context.userId, 6), // Avoid templates used in last 6 months
        t,
        context.month, // seasonality for the month the challenge is FOR (N-3.11)
        impossibleKeys
      );
      warnings.push(...templateSelection.warnings);
      alternatives.push(...templateSelection.alternativeTemplates.map(t => `template:${t.id}`));

      // Generate challenge parameters
      const challengeParams = this.generateChallengeParameters(
        templateSelection.selectedTemplate,
        context.userBaseline,
        starLevel,
        context.isFirstMonth,
        context.month
      );
      warnings.push(...challengeParams.generationWarnings);

      // Variety cap (N-3.2b, approved 2026-07-18): "unique habits per week"
      // summed over the month can never exceed active habit count × weeks —
      // without this the minimum floor could demand more variety than the
      // user's habit list physically allows (e.g. 4 habits vs. target 25)
      const varietyReq = challengeParams.requirements.find(r => r.trackingKey === 'unique_weekly_habits');
      if (varietyReq) {
        try {
          // Lazy require (not dynamic import) — project convention for Jest compatibility
          const { getHabitStorageImpl } = require('../config/featureFlags') as typeof import('../config/featureFlags');
          const habits = await getHabitStorageImpl().getAll();
          const activeCount = habits.filter((h: { isActive?: boolean }) => h.isActive !== false).length;
          const weeks = Math.ceil(this.getDaysInMonth(context.month) / 7);
          const cap = fairCeiling(Math.max(1, activeCount) * weeks, starLevel);
          if (varietyReq.target > cap) {
            warnings.push(`Variety target ${varietyReq.target} exceeds achievable ${cap} (${activeCount} active habits × ${weeks} weeks), capping`);
            varietyReq.target = cap;
            varietyReq.weeklyTarget = Math.ceil(cap / weeks);
          }
        } catch (error) {
          console.warn('Variety cap check failed, keeping uncapped target:', error);
        }
      }

      // Targets for the days that are really left, and never above what the
      // user's habits allow (E32)
      warnings.push(...(await this.fitRequirementsToDaysLeft(challengeParams.requirements, context.month, starLevel)));

      // Create the monthly challenge object
      const challenge = this.createMonthlyChallengeObject(
        templateSelection.selectedTemplate,
        challengeParams,
        categorySelection.selectedCategory,
        starLevel,
        context,
        t
      );

      // Save challenge to storage if not dry run
      if (!context.dryRun) {
        console.log('📝 [MonthlyChallengeService] Saving generated challenge:', challenge.id);
        await this.saveGeneratedChallenge(challenge);
        console.log('📝 [MonthlyChallengeService] Challenge saved, now updating history');
        await this.updateChallengeHistory(context.userId, challenge);
        console.log('📝 [MonthlyChallengeService] History updated successfully');
      } else {
        console.log('⏭️  [MonthlyChallengeService] Skipping save (dry run mode)');
      }

      return {
        challenge,
        generationMetadata: {
          selectedTemplate: templateSelection.selectedTemplate.id,
          appliedStarLevel: starLevel,
          baselineUsed: context.userBaseline ? 
            this.extractBaselineMetric(templateSelection.selectedTemplate.baselineMetricKey, context.userBaseline) : 0,
          scalingApplied: challengeParams.requirements[0]?.scalingMultiplier || 1.0,
          alternativesConsidered: alternatives,
          generationTimeMs: Date.now() - startTime,
          warnings
        },
        success: true
      };

    } catch (error) {
      console.error('Challenge generation failed:', error);

      // The month still gets a challenge (E32 audit): the fallback used to be
      // returned unsaved with success:false, so the lifecycle saw an error and
      // the user saw "your challenge is on its way" — on every start, if the
      // failure repeats. Saved here unless the month already has one (the
      // failure may come after the real challenge was stored).
      if (!context.dryRun) {
        try {
          const existing = await this.getChallengeForMonthIncludingCompleted(context.month);
          if (existing) {
            return {
              challenge: existing,
              generationMetadata: {
                selectedTemplate: existing.templateId || 'existing',
                appliedStarLevel: existing.starLevel,
                baselineUsed: 0,
                scalingApplied: 1.0,
                alternativesConsidered: [],
                generationTimeMs: Date.now() - startTime,
                warnings: [`Generation failed after the month's challenge was stored: ${error}`],
              },
              success: true,
              alreadyExisted: true,
            };
          }
          const fallback = await this.generateFallbackChallenge(context.userId, context.month, t);
          await this.fitRequirementsToDaysLeft(fallback.requirements, context.month, fallback.starLevel);
          await this.saveGeneratedChallenge(fallback);
          return {
            challenge: fallback,
            generationMetadata: {
              selectedTemplate: 'fallback_challenge',
              appliedStarLevel: 1,
              baselineUsed: 0,
              scalingApplied: 1.0,
              alternativesConsidered: [],
              generationTimeMs: Date.now() - startTime,
              warnings: [`Generation failed: ${error}`, 'Saved the fallback challenge'],
            },
            success: true,
          };
        } catch (fallbackError) {
          console.error('Fallback challenge could not be saved either:', fallbackError);
        }
      }

      return {
        challenge: await this.generateFallbackChallenge(context.userId, context.month, t),
        generationMetadata: {
          selectedTemplate: 'fallback_challenge',
          appliedStarLevel: 1,
          baselineUsed: 0,
          scalingApplied: 1.0,
          alternativesConsidered: [],
          generationTimeMs: Date.now() - startTime,
          warnings: [`Generation failed: ${error}`, 'Using fallback challenge']
        },
        success: false,
        error: `Challenge generation failed: ${error}`
      };
    }
  }

  /**
   * Habit × day slots in the rest of `month`: scheduled ones (Consistency
   * Master) and free ones, where a habit is not scheduled (only there can a
   * bonus completion happen — Bonus Hunter). Zeros when habits can't be read.
   */
  static async habitSlotsLeft(
    month: string,
    todayDate: DateString = today()
  ): Promise<{ habits: number; scheduled: number; free: number }> {
    const start = `${month}-01` as DateString;
    const end = `${month}-${String(this.getDaysInMonth(month)).padStart(2, '0')}` as DateString;
    const from = todayDate > start && todayDate <= end ? todayDate : start;
    const result = { habits: 0, scheduled: 0, free: 0 };
    try {
      const { getHabitStorageImpl } = require('../config/featureFlags') as typeof import('../config/featureFlags');
      const habits = (await getHabitStorageImpl().getAll()).filter((h: any) => h.isActive !== false);
      const { getDayOfWeekFromDateString } = require('../utils/date') as typeof import('../utils/date');
      result.habits = habits.length;
      for (let day = from; day <= end; day = addDays(day, 1) as DateString) {
        const dow = getDayOfWeekFromDateString(day);
        for (const habit of habits) {
          if ((habit.scheduledDays ?? []).includes(dow)) result.scheduled += 1;
          else result.free += 1;
        }
      }
    } catch (error) {
      console.warn('Habit slots unavailable, targets not capped by them:', error);
    }
    return result;
  }

  /**
   * Targets for the days that are really left (E32, audit 2026-12-20).
   *
   * A challenge appears on the first app start of days 1–10 (a late starter's
   * warm-up even later, R1) and counts only from then — but its targets were
   * made for the whole month: generated on day 10, Streak Builder could ask for
   * 31 days in a row. Now:
   * - counts and "days with…" shrink to the share of the month that is left,
   * - a run of days never asks for more than fits into the days left,
   * - averages and scores (level) stay — they do not add up,
   * - and never above what is possible at all: 3 counted entries a day, the
   *   habits' scheduled slots (Consistency Master), their free slots (Bonus
   *   Hunter) — a target the user's own habits cannot reach is no challenge.
   *   Every one of these limits goes through fairCeiling: about 90 % of what is
   *   possible, so a single missed day does not end the month (5★: all of it).
   * A challenge for a later month (preview) keeps the whole month.
   */
  static async fitRequirementsToDaysLeft(
    requirements: MonthlyChallengeRequirement[],
    month: string,
    starLevel: number,
    todayDate: DateString = today()
  ): Promise<string[]> {
    const warnings: string[] = [];
    const start = `${month}-01` as DateString;
    const daysInMonth = this.getDaysInMonth(month);
    const end = `${month}-${String(daysInMonth).padStart(2, '0')}` as DateString;
    const from = todayDate > start && todayDate <= end ? todayDate : start;
    const daysLeft = daysBetweenInclusive(from, end);
    const share = daysLeft / daysInMonth;

    // The habits' slots in the days left — read only when a habit key needs them
    let slots: { scheduled: number; free: number } | null = null;
    const habitSlots = async () => (slots ??= await this.habitSlotsLeft(month, todayDate));

    for (const requirement of requirements) {
      const key = requirement.trackingKey;
      const kind = requirementKind(key);
      if (kind === 'level') continue;
      const before = requirement.target;
      let target = before;

      if (kind === 'inARow') {
        target = Math.min(target, fairCeiling(daysLeft, starLevel));
      } else {
        if (share < 1) target = Math.ceil(Math.round(target * share * 1e6) / 1e6);
        if (kind === 'days') target = Math.min(target, fairCeiling(daysLeft, starLevel));
        if (key === 'quality_journal_entries' || key === 'deep_journal_entries') {
          target = Math.min(target, fairCeiling(DEEP_ENTRIES_PER_DAY * daysLeft, starLevel));
        }
        if (key === 'scheduled_habit_completions') {
          const { scheduled } = await habitSlots();
          if (scheduled > 0) target = Math.min(target, fairCeiling(scheduled, starLevel));
        }
        if (key === 'bonus_habit_completions') {
          const { free } = await habitSlots();
          if (free > 0) target = Math.min(target, fairCeiling(free, starLevel));
        }
      }

      target = Math.max(1, target);
      if (target !== before) {
        requirement.target = target;
        if (requirement.weeklyTarget) requirement.weeklyTarget = Math.ceil(target / 4);
        if (requirement.dailyTarget) requirement.dailyTarget = Math.ceil(target / daysLeft);
        warnings.push(`${key}: target ${before} → ${target} (${daysLeft} of ${daysInMonth} days left)`);
      }
    }
    return warnings;
  }

  /**
   * Create the actual monthly challenge object from generated parameters
   */
  private static createMonthlyChallengeObject(
    template: MonthlyChallengeTemplate,
    params: ReturnType<typeof MonthlyChallengeService.generateChallengeParameters>,
    category: AchievementCategory,
    starLevel: 1 | 2 | 3 | 4 | 5,
    context: MonthlyChallengeGenerationContext,
    t: TFunction
  ): MonthlyChallenge {
    // CRITICAL: Challenge should be for the FULL CALENDAR MONTH (1st to last day)
    // Start date = 1st day of target month
    const startDateStr = context.month + '-01';

    // End date = last day of target month
    // Calculate by going to 1st of NEXT month, then back 1 day
    // Local calendar arithmetic (E32 audit): UTC setters on a LOCAL midnight
    // gave '2027-01-01' as January's end east of UTC
    const endDateStr = `${startDateStr.substring(0, 7)}-${String(
      this.getDaysInMonth(startDateStr.substring(0, 7))
    ).padStart(2, '0')}`;

    return {
      id: generateUUID(),
      title: template.title,
      // Star-based dynamic description — localized (N-3.7); the hardcoded EN
      // string here used to leak into DE/ES
      description: template.id === 'journal_consistency_writer'
        ? t('help.challenges.templates.journal_consistency_writer.descriptionDynamic', { count: starLevel })
        : template.description,
      startDate: startDateStr,
      endDate: endDateStr,
      baseXPReward: params.xpReward,
      starLevel,
      category,
      requirements: params.requirements,
      userBaselineSnapshot: {
        month: context.month,
        analysisStartDate: context.userBaseline?.analysisStartDate || startDateStr,
        analysisEndDate: context.userBaseline?.analysisEndDate || endDateStr,
        dataQuality: context.userBaseline?.dataQuality || 'minimal',
        totalActiveDays: context.userBaseline?.totalActiveDays || 0
      },
      scalingFormula: `baseline * ${params.requirements[0]?.scalingMultiplier || 1.0}`,
      isActive: true,
      generationReason: context.isFirstMonth ? 'warm_up' : 'scheduled',
      categoryRotation: [...context.recentCategoryHistory, category].slice(-3),
      templateId: template.id, // anti-repeat history (N-3.4)
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  /**
   * Save generated challenge to storage
   */
  private static async saveGeneratedChallenge(challenge: MonthlyChallenge): Promise<void> {
    try {
      console.log('💾 [saveGeneratedChallenge] Starting save...', {
        challengeId: challenge.id,
        USE_SQLITE: FEATURE_FLAGS.USE_SQLITE_CHALLENGES,
        hasStorage: !!this.storage
      });

      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        console.log('💾 [saveGeneratedChallenge] Using SQLite storage');
        await this.storage.saveActiveChallenge(challenge);
        console.log('💾 [saveGeneratedChallenge] SQLite save completed');
        return;
      }

      console.log('💾 [saveGeneratedChallenge] Using AsyncStorage fallback');
      // Fallback to AsyncStorage
      const existingChallenges = await this.getAllStoredChallenges();
      const updatedChallenges = existingChallenges.filter(c => c.id !== challenge.id);
      updatedChallenges.push(challenge);

      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(updatedChallenges));
      console.log('💾 [saveGeneratedChallenge] AsyncStorage save completed');
    } catch (error) {
      console.error('❌ [saveGeneratedChallenge] Failed to save generated challenge:', error);
      throw error;
    }
  }

  /**
   * Update challenge history for category rotation tracking
   */
  private static async updateChallengeHistory(userId: string, challenge: MonthlyChallenge): Promise<void> {
    try {
      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        await this.storage.archiveChallenge(challenge);
        return;
      }

      // Fallback to AsyncStorage
      const historyKey = `${this.STORAGE_KEY}_history_${userId}`;
      const existingHistory = await AsyncStorage.getItem(historyKey);
      const history = existingHistory ? JSON.parse(existingHistory) : [];

      history.unshift({
        month: challenge.userBaselineSnapshot?.month || challenge.startDate.substring(0, 7),
        category: challenge.category,
        templateId: challenge.templateId || null, // real template id, not the challenge UUID (N-3.4)
        starLevel: challenge.starLevel,
        generatedAt: challenge.createdAt
      });

      // Keep only last 12 months
      const trimmedHistory = history.slice(0, 12);

      await AsyncStorage.setItem(historyKey, JSON.stringify(trimmedHistory));
    } catch (error) {
      console.error('Failed to update challenge history:', error);
    }
  }

  /**
   * Get recent template IDs to avoid repetition
   */
  private static async getRecentTemplateIds(userId: string, months: number): Promise<string[]> {
    try {
      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        const history = await this.storage.getChallengeHistory(months);
        // Real template ids only (N-3.4) — the old `|| h.id` fallback returned
        // challenge UUIDs, which never match any template.id, so the
        // anti-repeat filter and -40 penalty never applied
        return history
          .map(h => h.templateId || (h as any).metadata?.templateId)
          .filter((id): id is string => Boolean(id));
      }

      // Fallback to AsyncStorage
      const historyKey = `${this.STORAGE_KEY}_history_${userId}`;
      const existingHistory = await AsyncStorage.getItem(historyKey);
      const history = existingHistory ? JSON.parse(existingHistory) : [];

      return history.slice(0, months).map((h: any) => h.templateId).filter(Boolean);
    } catch (error) {
      console.error('Failed to get recent template IDs:', error);
      return [];
    }
  }

  /**
   * Generate fallback challenge when main generation fails
   */
  private static async generateFallbackChallenge(userId: string, month: string, t: TFunction): Promise<MonthlyChallenge> {
    const templates = this.getChallengeTemplates(t);
    const template = templates.HABITS[0]; // Use first habits template as fallback
    if (!template) {
      throw new Error('No fallback template available');
    }
    const requirements = this.createWarmUpRequirements(template, 1);

    // CRITICAL: Challenge should be for the FULL CALENDAR MONTH (1st to last day)
    // Start date = 1st day of target month
    const startDateStr = month + '-01';

    // End date = last day of target month
    // Calculate by going to 1st of NEXT month, then back 1 day
    // Local calendar arithmetic (E32 audit): UTC setters on a LOCAL midnight
    // gave '2027-01-01' as January's end east of UTC
    const endDateStr = `${startDateStr.substring(0, 7)}-${String(
      this.getDaysInMonth(startDateStr.substring(0, 7))
    ).padStart(2, '0')}`;

    return {
      id: generateUUID(),
      title: template.title,
      description: template.description,
      startDate: startDateStr,
      endDate: endDateStr,
      baseXPReward: 300,
      starLevel: 1,
      category: AchievementCategory.HABITS,
      requirements,
      userBaselineSnapshot: {
        month,
        analysisStartDate: startDateStr,
        analysisEndDate: endDateStr,
        dataQuality: 'minimal',
        totalActiveDays: 0
      },
      scalingFormula: 'fallback_conservative',
      isActive: true,
      generationReason: 'retry',
      categoryRotation: [],
      // Lets the UI rebuild the texts in the current language
      // (challengeDisplayText — FALLBACK_TEMPLATE_PREFIX)
      templateId: `fallback:${template.id}`,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  /**
   * Automatic monthly challenge generation trigger - call this on 1st of each month
   */
  static async generateChallengeForCurrentMonth(
    userId: string = 'local_user',
    t: TFunction,
    options: { lateStart?: boolean } = {}
  ): Promise<MonthlyChallengeGenerationResult> {
    const currentMonth = formatDateToString(new Date()).substring(0, 7); // YYYY-MM
    
    // One challenge per month (D-9, Petr 2026-12-07): a challenge finished early
    // is archived as completed and drops out of the ACTIVE list, but it is still
    // this month's challenge — never make a second one next to it.
    const existingChallenge = await this.getChallengeForMonthIncludingCompleted(currentMonth);
    if (existingChallenge) {
      return {
        alreadyExisted: true,
        challenge: existingChallenge,
        generationMetadata: {
          selectedTemplate: existingChallenge.id,
          appliedStarLevel: existingChallenge.starLevel,
          baselineUsed: 0,
          scalingApplied: 1.0,
          alternativesConsidered: [],
          generationTimeMs: 0,
          warnings: ['Challenge already exists for this month']
        },
        success: true
      };
    }

    // Get user baseline
    const userBaseline = await UserActivityTracker.calculateMonthlyBaseline({
      userId,
      cacheResults: true
    });

    // Get recent category history
    const recentCategories = await this.getRecentCategoryHistory(userId, 3);

    // Create generation context
    const context: MonthlyChallengeGenerationContext = {
      month: currentMonth,
      userId,
      userBaseline,
      currentStarRatings: await this.getUserStarRatings(),
      recentCategoryHistory: recentCategories,
      // A late starter (R1, E32) always gets a warm-up: easy, no stars
      isFirstMonth: options.lateStart === true || this.shouldUseWarmUpTreatment(userBaseline),
      dryRun: false
    };

    return await this.generateMonthlyChallenge(context, t);
  }

  /**
   * Get recent category history for variety enforcement
   */
  private static async getRecentCategoryHistory(userId: string, months: number): Promise<AchievementCategory[]> {
    try {
      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        const history = await this.storage.getChallengeHistory(months);
        return history.map(h => h.category).filter(Boolean);
      }

      // Fallback to AsyncStorage
      const historyKey = `${this.STORAGE_KEY}_history_${userId}`;
      const existingHistory = await AsyncStorage.getItem(historyKey);
      const history = existingHistory ? JSON.parse(existingHistory) : [];

      return history.slice(0, months).map((h: any) => h.category).filter(Boolean);
    } catch (error) {
      console.error('Failed to get recent category history:', error);
      return [];
    }
  }

  /**
   * Background challenge generation check - should be called daily
   */
  static async checkAndGenerateMonthlyChallenges(t: TFunction): Promise<{
    challengeGenerated: boolean;
    month: string;
    result?: MonthlyChallengeGenerationResult;
    error?: string;
  }> {
    try {
      const todayDate = new Date();
      const currentMonth = today().substring(0, 7);
      
      // Only generate on the 1st of the month
      if (todayDate.getDate() !== 1) {
        return {
          challengeGenerated: false,
          month: currentMonth
        };
      }

      const result = await this.generateChallengeForCurrentMonth('local_user', t);
      
      return {
        challengeGenerated: true,
        month: currentMonth,
        result
      };
    } catch (error) {
      console.error('Background challenge generation failed:', error);
      return {
        challengeGenerated: false,
        month: formatDateToString(new Date()).substring(0, 7),
        error: `${error}`
      };
    }
  }

  // ===============================================
  // CHALLENGE STORAGE AND RETRIEVAL
  // ===============================================

  /**
   * Get current active monthly challenge
   */
  static async getCurrentChallenge(): Promise<MonthlyChallenge | null> {
    try {
      const currentMonth = formatDateToString(new Date()).substring(0, 7);
      return await this.getChallengeForMonth(currentMonth);
    } catch (error) {
      console.error('Failed to get current challenge:', error);
      return null;
    }
  }

  /**
   * Get challenge for a specific month
   */
  static async getChallengeForMonth(month: string): Promise<MonthlyChallenge | null> {
    try {
      const allChallenges = await this.getAllStoredChallenges();
      return allChallenges.find(challenge =>
        challenge.userBaselineSnapshot.month === month && challenge.isActive
      ) || null;
    } catch (error) {
      console.error(`Failed to get challenge for month ${month}:`, error);
      return null;
    }
  }

  /**
   * Get challenge for a specific month, including completed/inactive challenges
   */
  static async getChallengeForMonthIncludingCompleted(month: string): Promise<MonthlyChallenge | null> {
    try {
      // SQLite: getAllStoredChallenges() holds only ACTIVE rows, so a challenge
      // finished this month must be read by month (E17 "Done" on Home).
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        return await this.storage.getChallengeForMonthIncludingCompleted(month);
      }
      const allChallenges = await this.getAllStoredChallenges();
      return allChallenges.find(challenge =>
        challenge.userBaselineSnapshot.month === month
      ) || null;
    } catch (error) {
      console.error(`Failed to get challenge (including completed) for month ${month}:`, error);
      return null;
    }
  }

  /**
   * Challenges of months before `month` that are still open (never closed),
   * oldest first — what the lifecycle closes at the turn of a month (D-13).
   * Never throws: nothing readable = nothing to close.
   */
  static async getOpenChallengesBefore(month: string): Promise<MonthlyChallenge[]> {
    try {
      const stored = await this.getAllStoredChallenges();
      return stored
        .filter(c => c.isActive && c.userBaselineSnapshot.month < month)
        .sort((a, b) => a.userBaselineSnapshot.month.localeCompare(b.userBaselineSnapshot.month));
    } catch (error) {
      console.error(`Failed to read open challenges before ${month}:`, error);
      return [];
    }
  }

  /**
   * Did the user complete a challenge in `month`? Before D-9 was fixed a month
   * could get a second challenge after the first was done — that leftover must
   * not cost a star for a month the user won. Never throws (false).
   */
  static async hasCompletedChallengeInMonth(month: string): Promise<boolean> {
    try {
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        const results = await this.storage.getMonthResults();
        return results.some(r => r.month === month && r.status === 'completed');
      }
      const stored = await this.getAllStoredChallenges();
      return stored.some(c => c.userBaselineSnapshot.month === month && !c.isActive);
    } catch (error) {
      console.error(`Failed to read completed challenges of ${month}:`, error);
      return false;
    }
  }

  /**
   * Get all stored challenges
   */
  private static async getAllStoredChallenges(): Promise<MonthlyChallenge[]> {
    try {
      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        return await this.storage.getActiveChallenges();
      }

      // Fallback to AsyncStorage
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to get stored challenges:', error);
      return [];
    }
  }

  /** Every month with a challenge, for the shelf "Your months" (Trophy Room). */
  static async getMonths(): Promise<StoredMonth[]> {
    return FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage ? this.storage.getMonths() : [];
  }

  /** Has this install ever had a monthly challenge? (R1 — a late starter has none.) */
  static async hasAnyStoredChallenge(): Promise<boolean> {
    if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
      return this.storage.hasAnyChallenge();
    }
    return (await this.getAllStoredChallenges()).length > 0;
  }

  /**
   * Completed challenge months in a row directly before `month` ('YYYY-MM').
   * Never throws: a streak that cannot be read counts as none, so completing a
   * challenge is never blocked by it.
   */
  static async getCompletedMonthsInRowBefore(month: string): Promise<number> {
    try {
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        const results = await this.storage.getMonthResults();
        return completedMonthsInRowBefore(month, results);
      }
      return 0;
    } catch (error) {
      console.error('Failed to read the month streak:', error);
      return 0;
    }
  }

  /**
   * Archive completed challenge and prepare for next month
   */
  static async archiveCompletedChallenge(
    challengeId: string,
    finalStats?: {
      status: 'completed' | 'failed';
      completionPercentage: number;
      xpEarned: number;
    }
  ): Promise<void> {
    try {
      const finalStatus = finalStats?.status ?? 'completed';

      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        // N-3.17 (2026-07-19): look the challenge up WHILE it is still active —
        // the old order (status update first) meant getActiveChallenges never
        // found it, the history write never ran, and challenge_history kept
        // only the stale generation-time row ('active', 0 %, 0 XP).
        const challenges = await this.storage.getActiveChallenges();
        const challenge = challenges.find(c => c.id === challengeId);

        await this.storage.updateChallengeStatus(challengeId, finalStatus);

        if (challenge) {
          // Carry the real final stats into the history row (the storage
          // layer reads these runtime fields — see SQLiteChallengeStorage)
          const challengeWithStats = Object.assign({}, challenge, {
            status: finalStatus,
            progress: finalStats?.completionPercentage ?? 0,
            xpAwarded: finalStats?.xpEarned ?? 0,
            completedAt: finalStatus === 'completed' ? new Date() : undefined,
          });
          await this.storage.archiveChallenge(challengeWithStats as MonthlyChallenge);
        }
        return;
      }

      // Fallback to AsyncStorage
      const allChallenges = await this.getAllStoredChallenges();
      const updatedChallenges = allChallenges.map(challenge =>
        challenge.id === challengeId
          ? { ...challenge, isActive: false, updatedAt: new Date() }
          : challenge
      );

      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(updatedChallenges));
    } catch (error) {
      console.error('Failed to archive completed challenge:', error);
      throw error;
    }
  }

  /**
   * Get challenge progress for current month
   * TODO: Implement in next phase
   */
  static async getChallengeProgress(challengeId: string): Promise<MonthlyChallengeProgress | null> {
    throw new Error('Not yet implemented');
  }
}