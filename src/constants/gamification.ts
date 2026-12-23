// Gamification system constants and XP values
import { XPSourceType, AchievementRarity } from '../types/gamification';
import i18next from 'i18next';

// ========================================
// XP REWARD VALUES
// ========================================

/**
 * Base XP rewards for different actions
 * Balanced to encourage diverse engagement without exploitation
 */
/**
 * Missed journal days a frozen streak can be warmed up for (one ad each). Over
 * this the streak resets on its own (SQLiteGratitudeStorage). The help text of
 * the frozen streak prints this number (help.rules.frozen, E12).
 */
export const MAX_DEBT_DAYS = 3;

// Monthly challenge rules (migration E17). One source for the services that
// apply them and the screens / help texts that name them — a number a screen
// promises must be the number the app pays. Monthly-Challenges.md.

/**
 * Below this share of the challenge a month counts as missed for the stars;
 * at or above it the star level stays (StarRatingService).
 */
export const KEEP_LEVEL_SHARE = 0.7;

/**
 * No challenge asks for more than this share of what is possible at all – days
 * of the month, entries that count, habit slots, XP (Petr 2026-12-23). Applied
 * through fairCeiling (monthlyChallengeRules). The top level is the exception:
 * at FULL_TARGET_STAR_LEVEL a challenge may ask for every single day.
 */
export const MAX_TARGET_SHARE = 0.9;
export const FULL_TARGET_STAR_LEVEL = 5;

/** The milestones on the way and the fixed XP each pays (MonthlyProgressTracker). */
export const CHALLENGE_MILESTONES = [
  { at: 25, xp: 50 },
  { at: 50, xp: 100 },
  { at: 75, xp: 150 },
] as const;

/** Warm-ups in a row after which the highest star level steps down (StarRatingService). */
export const WARMUPS_FOR_STEP_DOWN = 3;

/** Fewer active days than this in the last 30 → a warm-up challenge (UserActivityTracker). */
export const WARM_UP_ACTIVE_DAYS = 20;

/**
 * The fixed reward of a warm-up challenge (always 1★). No full challenge pays
 * this (they start at 5000), so it also marks a warm-up in rows stored before
 * SQLite kept the generation reason (SQLiteChallengeStorage).
 */
export const WARM_UP_BASE_XP = 400;

/**
 * Balance Expert (E32, Petr 2026-12-20): one balanced day is not a balanced
 * month. The score counts only from this many active days of the challenge;
 * before that the challenge is "measuring" (MonthlyProgressTracker).
 */
export const BALANCE_MIN_ACTIVE_DAYS = 7;

/**
 * R1 (E32): a new user after day 10 gets a short warm-up — but only while at
 * least this many days are left. A challenge made on the 30th would be done
 * by the first tap; such a user waits for the next month's challenge.
 */
export const LATE_START_MIN_DAYS_LEFT = 7;

/**
 * Depth Explorer (E32, Petr 2026-12-20): the challenge counts entries longer
 * than the user's OWN average (× the star step). At most this many entries
 * count a day — the month cannot be done in one afternoon.
 */
export const DEEP_ENTRIES_PER_DAY = 3;
/** The length bar of a deep entry: never under MIN, never over MAX, FALLBACK without a baseline. */
export const DEEP_ENTRY_LENGTH = { MIN: 40, MAX: 250, FALLBACK: 60 } as const;

/**
 * XP that challenges do NOT count as earned (E32): rewards for having earned
 * (a finished challenge, its own 25/50/75 % marks, trophies). Counting them made
 * XP Champion count its own milestones and lifted next month's target by the
 * last challenge's reward (12 000 XP) — out of reach. They also stay out of the
 * balance score: they are no area of the app.
 */
export const CHALLENGE_EXCLUDED_XP_SOURCES: readonly XPSourceType[] = [
  XPSourceType.MONTHLY_CHALLENGE,
  XPSourceType.ACHIEVEMENT_UNLOCK,
];

export const XP_REWARDS = {
  // Habit System XP
  HABIT: {
    SCHEDULED_COMPLETION: 25,    // Standard scheduled habit completion
    BONUS_COMPLETION: 15,        // Bonus completion on non-scheduled day
    STREAK_7_DAYS: 75,          // Weekly streak milestone
    STREAK_14_DAYS: 100,        // Bi-weekly streak milestone
    STREAK_30_DAYS: 150,        // Monthly streak milestone
    STREAK_50_DAYS: 200,        // Extended streak milestone
    STREAK_100_DAYS: 300,       // Mastery streak milestone
  },

  // Journal System XP (with anti-spam protection)
  JOURNAL: {
    FIRST_ENTRY: 20,            // First daily journal entry
    SECOND_ENTRY: 20,           // Second daily journal entry
    THIRD_ENTRY: 20,            // Third daily journal entry (completes daily goal)
    BONUS_ENTRY: 8,             // Bonus entries 4-13 (reduced but consistent reward)
    FOURTEENTH_PLUS_ENTRY: 0,   // No XP for 14+ entries (spam prevention)
    
    // Bonus milestone rewards (on top of regular entry XP)
    FIRST_BONUS_MILESTONE: 25,  // First bonus entry ⭐ (entry #4)
    FIFTH_BONUS_MILESTONE: 50,  // Fifth bonus entry 🔥 (entry #8) 
    TENTH_BONUS_MILESTONE: 100, // Tenth bonus entry 👑 (entry #13) - Big achievement!
    
    // Streak rewards
    STREAK_7_DAYS: 75,          // Weekly journal streak
    STREAK_21_DAYS: 100,        // Habit-forming streak
    STREAK_30_DAYS: 150,        // Monthly streak milestone
    STREAK_100_DAYS: 250,       // Mastery journal streak
    STREAK_365_DAYS: 500,       // Year-long dedication reward
  },

  // Goal System XP
  GOALS: {
    PROGRESS_ENTRY: 35,         // Adding progress to a goal (max 3 positive XP transactions per goal per day — see xpLimits.MAX_GOAL_TRANSACTIONS_PER_DAY)
    MILESTONE_25_PERCENT: 50,   // Reaching 25% completion
    MILESTONE_50_PERCENT: 75,   // Reaching 50% completion
    MILESTONE_75_PERCENT: 100,  // Reaching 75% completion
    GOAL_COMPLETION: 250,       // Completing a goal entirely
    BIG_GOAL_COMPLETION: 350,   // Completing goal with targetValue ≥ 10000
  },

  // Engagement & Meta Actions XP
  ENGAGEMENT: {
    CUSTOMIZATION_USE: 20,      // Using home screen customization
    SHARING_ACTION: 25,         // Sharing streak or achievement
  },

  // Achievement System Bonuses
  ACHIEVEMENTS: {
    UNLOCK_COMMON: 50,          // Unlocking common achievement
    UNLOCK_RARE: 100,           // Unlocking rare achievement
    UNLOCK_EPIC: 200,           // Unlocking epic achievement
    UNLOCK_LEGENDARY: 500,      // Unlocking legendary achievement
  },

  // Monthly Challenge System (10x multiplier for FULL challenges - drives engagement!)
  MONTHLY_CHALLENGES: {
    ONE_STAR: 5000,      // 1★ Full challenge
    TWO_STAR: 7500,      // 2★ Full challenge
    THREE_STAR: 12000,   // 3★ Full challenge
    FOUR_STAR: 17500,    // 4★ Full challenge
    FIVE_STAR: 25000,    // 5★ Full challenge
  },

  // Special Event Bonuses (E26 removed LEVEL_UP_BONUS, PERFECT_DAY and HARMONY_STREAK_7:
  // nothing paid them, and an unpaid number here is a promise the app does not keep)
  SPECIAL: {
    COMEBACK_BONUS: 25,         // Returning after 3+ days absence
  },
} as const;

// ========================================
// ANTI-SPAM PROTECTION LIMITS
// ========================================

/**
 * Daily XP limits to prevent exploitation
 * Encourages balanced usage across all features
 */
export const DAILY_XP_LIMITS = {
  // Per-feature daily maximums
  HABITS_MAX_DAILY: 500,       // Max XP from habits per day
  JOURNAL_MAX_DAILY: 315,      // Max XP from journal per day: 3×20 + 10×8 + 25 + 50 + 100 = 315 (N-6.2: dřív chybně 415; applied per journal source in xpLimits, never binds — largest single source ≈199)
  GOALS_MAX_DAILY: 400,        // Max XP from goals per day
  ENGAGEMENT_MAX_DAILY: 200,   // Max XP from engagement per day

  // Global daily limits
  TOTAL_DAILY_MAX: 1500,       // Absolute maximum XP per day (increased for bonus milestones)
} as const;

// ========================================
// XP SOURCE DEFINITIONS
// ========================================

/**
 * Complete XP source definitions with limits and requirements
 */
export const XP_SOURCES = {
  [XPSourceType.HABIT_COMPLETION]: {
    baseAmount: XP_REWARDS.HABIT.SCHEDULED_COMPLETION,
    descriptionKey: 'gamification.xpSources.habitCompletion',
    dailyLimit: undefined, // No limit on habit completions
    requirements: ['habit must be scheduled for today'],
  },

  [XPSourceType.HABIT_BONUS]: {
    baseAmount: XP_REWARDS.HABIT.BONUS_COMPLETION,
    descriptionKey: 'gamification.xpSources.habitBonus',
    dailyLimit: undefined, // No limit on bonus completions
    requirements: ['habit must not be scheduled for today'],
  },

  [XPSourceType.HABIT_STREAK_MILESTONE]: {
    baseAmount: XP_REWARDS.HABIT.STREAK_7_DAYS, // Base value, varies by milestone
    descriptionKey: 'gamification.xpSources.habitStreakMilestone',
    dailyLimit: 1000, // Max one major milestone per day
    requirements: ['consecutive days of habit completion'],
  },

  [XPSourceType.JOURNAL_ENTRY]: {
    baseAmount: XP_REWARDS.JOURNAL.FIRST_ENTRY,
    descriptionKey: 'gamification.xpSources.journalEntry',
    // NOTE (N-6.2): this per-source dailyLimit is informational only — actual
    // enforcement uses getSourceDailyLimit() → JOURNAL_MAX_DAILY. Value = 315.
    dailyLimit: XP_REWARDS.JOURNAL.FIRST_ENTRY * 3 + XP_REWARDS.JOURNAL.BONUS_ENTRY * 10 +
                XP_REWARDS.JOURNAL.FIRST_BONUS_MILESTONE + XP_REWARDS.JOURNAL.FIFTH_BONUS_MILESTONE +
                XP_REWARDS.JOURNAL.TENTH_BONUS_MILESTONE, // 3 required + 10 bonus + 3 milestones = 315 XP max
    requirements: ['entry must have minimum 10 characters'],
  },

  [XPSourceType.JOURNAL_BONUS]: {
    baseAmount: XP_REWARDS.JOURNAL.BONUS_ENTRY,
    descriptionKey: 'gamification.xpSources.journalBonus',
    dailyLimit: XP_REWARDS.JOURNAL.BONUS_ENTRY * 10, // Just the bonus entries themselves
    requirements: ['already completed 3 daily entries'],
  },

  [XPSourceType.JOURNAL_BONUS_MILESTONE]: {
    baseAmount: XP_REWARDS.JOURNAL.FIRST_BONUS_MILESTONE, // Base value, varies by milestone
    descriptionKey: 'gamification.xpSources.journalBonusMilestone',
    dailyLimit: XP_REWARDS.JOURNAL.FIRST_BONUS_MILESTONE + XP_REWARDS.JOURNAL.FIFTH_BONUS_MILESTONE +
                XP_REWARDS.JOURNAL.TENTH_BONUS_MILESTONE, // All three milestones per day max
    requirements: ['reached specific bonus entry milestone (⭐🔥👑)'],
  },

  [XPSourceType.JOURNAL_STREAK_MILESTONE]: {
    baseAmount: XP_REWARDS.JOURNAL.STREAK_7_DAYS,
    descriptionKey: 'gamification.xpSources.journalStreakMilestone',
    dailyLimit: 1000, // Max one major milestone per day
    requirements: ['consecutive days with 3+ journal entries'],
  },

  [XPSourceType.GOAL_PROGRESS]: {
    baseAmount: XP_REWARDS.GOALS.PROGRESS_ENTRY,
    descriptionKey: 'gamification.xpSources.goalProgress',
    dailyLimit: XP_REWARDS.GOALS.PROGRESS_ENTRY * 10, // Max 10 goals per day
    requirements: ['max once per goal per day'],
  },

  [XPSourceType.GOAL_COMPLETION]: {
    baseAmount: XP_REWARDS.GOALS.GOAL_COMPLETION,
    descriptionKey: 'gamification.xpSources.goalCompletion',
    dailyLimit: undefined, // No limit on completions
    requirements: ['goal progress must reach 100%'],
  },

  [XPSourceType.GOAL_MILESTONE]: {
    baseAmount: XP_REWARDS.GOALS.MILESTONE_25_PERCENT,
    descriptionKey: 'gamification.xpSources.goalMilestone',
    dailyLimit: 500, // Max milestone XP per day
    requirements: ['goal progress crosses milestone threshold'],
  },

  [XPSourceType.ACHIEVEMENT_UNLOCK]: {
    baseAmount: XP_REWARDS.ACHIEVEMENTS.UNLOCK_COMMON, // Base value, varies by rarity
    descriptionKey: 'gamification.xpSources.achievementUnlock',
    dailyLimit: undefined, // No limit - milestone reward (can unlock multiple achievements)
    requirements: ['achievement conditions must be met'],
  },

  [XPSourceType.MONTHLY_CHALLENGE]: {
    baseAmount: XP_REWARDS.MONTHLY_CHALLENGES.ONE_STAR,
    descriptionKey: 'gamification.xpSources.monthlyChallenge',
    dailyLimit: undefined, // No limit - milestone reward (one per month, Full = 10x XP)
    requirements: ['all challenge requirements must be met'],
  },

  [XPSourceType.XP_MULTIPLIER_BONUS]: {
    baseAmount: 0, // Variable based on multiplied actions
    descriptionKey: 'gamification.xpSources.xpMultiplierBonus',
    dailyLimit: undefined, // No specific limit (naturally limited by base actions)
    requirements: ['active XP multiplier must be present'],
  },
} as const;

/**
 * Get localized XP source description
 */
export function getXPSourceDescription(sourceType: XPSourceType): string {
  const source = (XP_SOURCES as Record<string, { descriptionKey: string }>)[sourceType];
  return source?.descriptionKey ? i18next.t(source.descriptionKey) : '';
}

// ========================================
// LEVEL PROGRESSION CONSTANTS
// ========================================

/**
 * Level progression parameters for mathematical model
 */
export const LEVEL_PROGRESSION = {
  // Base values
  BASE_XP_LEVEL_1: 100,        // XP required to reach level 1
  BASE_XP_LEVEL_2: 250,        // XP required to reach level 2

  // Phase thresholds (labels/titles only — XP math above level 10 is one curve)
  BEGINNER_PHASE_END: 10,      // Levels 1-10: linear progression (historical, unchanged)
  INTERMEDIATE_PHASE_END: 25,   // Levels 11-25: display phase 'intermediate'
  ADVANCED_PHASE_END: 50,      // Levels 26-50: display phase 'advanced'

  // Levels 1-10 (linear phase)
  LINEAR_MULTIPLIER: 1.2,      // Gentle increase for beginners

  // Levels 11+ (power-law curve, 2026-07-16 rebalance — audit F1, N-1.7b):
  // cum(L) = cum(10) × (L/10)^PROGRESSION_EXPONENT. Calibrated so level 100
  // ≈ 2.0M XP total → max-effort user (1200 XP/day) reaches it in ~4.6 years
  // ("level 100 in ~5 years" — Petr). validateProgressionTimeline() must
  // return isValid: true; re-check it whenever this exponent changes.
  PROGRESSION_EXPONENT: 2.66,

  // Milestone levels with special rewards
  MILESTONE_LEVELS: [10, 25, 50, 75, 100] as const,
} as const;

// ========================================
// XP MULTIPLIER CONSTANTS
// ========================================

/**
 * XP multiplier system configuration
 */
export const XP_MULTIPLIERS = {
  // Multiplier values
  HARMONY_STREAK_MULTIPLIER: 2.0,    // 2x XP for balanced usage
  CHALLENGE_COMPLETION_MULTIPLIER: 1.5, // 1.5x XP after challenge
  ACHIEVEMENT_COMBO_MULTIPLIER: 2.5,  // 2.5x XP for achievement combos

  // Durations (in hours)
  HARMONY_STREAK_DURATION: 24,       // 24 hours of 2x XP
  CHALLENGE_COMPLETION_DURATION: 12,  // 12 hours of 1.5x XP
  ACHIEVEMENT_COMBO_DURATION: 6,     // 6 hours of 2.5x XP
  COMEBACK_MULTIPLIER: 2,            // returning after a break (E9: moved from the service)
  COMEBACK_DURATION: 48,             // hours of the comeback 2x XP

  // Activation requirements
  HARMONY_STREAK_DAYS_REQUIRED: 7,   // 7 days of all features used
  ACHIEVEMENT_COMBO_COUNT: 3,        // 3 achievements in 24 hours
  
  // Cooldowns (in hours)
  HARMONY_STREAK_COOLDOWN: 168,      // 7 days before next harmony multiplier
  CHALLENGE_COMPLETION_COOLDOWN: 168, // 7 days before next challenge multiplier
  ACHIEVEMENT_COMBO_COOLDOWN: 72,    // 3 days before next combo multiplier
} as const;

// ========================================
// ACHIEVEMENT RARITY XP REWARDS
// ========================================

/**
 * XP rewards based on achievement rarity
 */
export const ACHIEVEMENT_RARITY_XP = {
  [AchievementRarity.COMMON]: XP_REWARDS.ACHIEVEMENTS.UNLOCK_COMMON,
  [AchievementRarity.RARE]: XP_REWARDS.ACHIEVEMENTS.UNLOCK_RARE,
  [AchievementRarity.EPIC]: XP_REWARDS.ACHIEVEMENTS.UNLOCK_EPIC,
  [AchievementRarity.LEGENDARY]: XP_REWARDS.ACHIEVEMENTS.UNLOCK_LEGENDARY,
} as const;

// ========================================
// BALANCE VALIDATION CONSTANTS
// ========================================

/**
 * Constants for validating XP balance and preventing exploitation
 */
export const BALANCE_VALIDATION = {
  // Minimum time between identical XP gains (milliseconds)
  MIN_TIME_BETWEEN_IDENTICAL_GAINS: 100, // 0.1 second - allow fast habit toggling
  
  // Maximum XP gain in single transaction
  MAX_SINGLE_TRANSACTION_XP: 1000,
  
  // Suspicious activity thresholds
  SUSPICIOUS_XP_PER_MINUTE: 200,      // More than 200 XP/minute is suspicious
  SUSPICIOUS_IDENTICAL_GAINS: 10,     // More than 10 identical gains in a row
  
  // Rate limiting
  MAX_XP_TRANSACTIONS_PER_MINUTE: 60, // Max 60 XP transactions per minute
} as const;

// ========================================
// NOTIFICATION BATCHING CONSTANTS
// ========================================

/**
 * Configuration for batching XP notifications to reduce spam
 */
export const NOTIFICATION_BATCHING = {
  // Time window for batching (milliseconds)
  BATCH_WINDOW_MS: 3000,              // 3 seconds
  
  // Minimum XP gain to show individual notification
  MIN_XP_FOR_INDIVIDUAL_NOTIFICATION: 50,
  
  // Maximum notifications per batch
  MAX_NOTIFICATIONS_PER_BATCH: 5,
  
  // Priority levels for different XP sources
  NOTIFICATION_PRIORITIES: {
    [XPSourceType.ACHIEVEMENT_UNLOCK]: 'high',
    [XPSourceType.MONTHLY_CHALLENGE]: 'high',
    [XPSourceType.JOURNAL_BONUS_MILESTONE]: 'high', // ⭐🔥👑 milestones are exciting!
    [XPSourceType.GOAL_COMPLETION]: 'medium',
    [XPSourceType.HABIT_STREAK_MILESTONE]: 'medium',
    [XPSourceType.JOURNAL_STREAK_MILESTONE]: 'medium',
    [XPSourceType.HABIT_COMPLETION]: 'low',
    [XPSourceType.JOURNAL_ENTRY]: 'low',
    [XPSourceType.JOURNAL_BONUS]: 'low',
    [XPSourceType.GOAL_PROGRESS]: 'low',
  } as const,
} as const;

// ========================================
// EXPORT ALL CONSTANTS
// ========================================

export const GAMIFICATION_CONSTANTS = {
  XP_REWARDS,
  DAILY_XP_LIMITS,
  XP_SOURCES,
  LEVEL_PROGRESSION,
  XP_MULTIPLIERS,
  ACHIEVEMENT_RARITY_XP,
  BALANCE_VALIDATION,
  NOTIFICATION_BATCHING,
} as const;

// Type exports for use in other files
export type XPRewardValues = typeof XP_REWARDS;
export type DailyXPLimits = typeof DAILY_XP_LIMITS;
export type XPSourceDefinitions = typeof XP_SOURCES;
// ========================================
// GOAL COMPLETION XP — one rule for storage and screens
// ========================================

/** From this target value up, completing a goal pays the big reward. */
export const BIG_GOAL_TARGET = 10000;

/**
 * XP for completing a goal (before any running multiplier). The storage pays it
 * (SQLiteGoalStorage) and the completion window shows it — both read this, so
 * they can never disagree again (the window showed 250 for a big goal until
 * 2026-11-23).
 */
export function goalCompletionXP(targetValue: number): number {
  return targetValue >= BIG_GOAL_TARGET
    ? XP_REWARDS.GOALS.BIG_GOAL_COMPLETION
    : XP_REWARDS.GOALS.GOAL_COMPLETION;
}

// ========================================
// GOAL COMPLETION XP BY EFFORT (O-8, E16 — Petr 2026-11-16 / 2026-11-29)
// ========================================

/** A goal worked on at least this many days (start → completion) … */
export const BIG_GOAL_MIN_DAYS = 30;
/** … with at least this many progress entries pays the big reward. */
export const BIG_GOAL_MIN_ENTRIES = 10;

/**
 * XP for completing a goal since E16: by EFFORT, not by the size of the number
 * (a goal of 10 000 crowns is not ten times the work of 1 000). The storage pays
 * it and stores what was paid (goals.completion_xp); a reversal gives back
 * exactly that. goalCompletionXP(target) stays only for goals completed before
 * E16 (completion_xp NULL).
 */
export function goalCompletionXPByEffort(daysWorked: number, entries: number): number {
  return daysWorked >= BIG_GOAL_MIN_DAYS && entries >= BIG_GOAL_MIN_ENTRIES
    ? XP_REWARDS.GOALS.BIG_GOAL_COMPLETION
    : XP_REWARDS.GOALS.GOAL_COMPLETION;
}
