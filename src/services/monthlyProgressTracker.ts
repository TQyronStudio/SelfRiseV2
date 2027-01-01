// Monthly Challenge Progress Tracking System
// Sophisticated real-time progress tracking for 30-day monthly challenges
// with weekly breakdown, milestone detection, and performance optimization

import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import {
  MonthlyChallengeProgress,
  MonthlyChallenge,
  XPSourceType,
  AchievementCategory,
  MonthlyChallengeRequirement
} from '../types/gamification';
import { DateString } from '../types/common';
import { formatDateToString, today, parseDate, addDays } from '../utils/date';
import { GamificationService } from './gamificationService';
import { StarRatingService } from './starRatingService';
import { generateUUID } from '../utils/uuid';
import { FEATURE_FLAGS, getGratitudeStorageImpl } from '../config/featureFlags';
import { sqliteChallengeStorage } from './storage/SQLiteChallengeStorage';
import { monthReward } from './monthlyStreak';
import { creditedXp } from './levels/levelsJourney';
import { DERIVED_TRACKING_KEYS, completionPercent } from './monthlyChallengeRules';
import {
  BALANCE_MIN_ACTIVE_DAYS,
  CHALLENGE_MILESTONES,
  DEEP_ENTRIES_PER_DAY,
  DEEP_ENTRY_LENGTH,
} from '../constants/gamification';
import {
  activeDaysSince,
  balanceScore as balanceScoreOf,
  challengeFrom,
  currentRun,
  dayFeatures,
  deepEntries,
  earnedXP,
  EntryFact,
  qualityEntries,
  weeklyVariety,
  xpByArea,
} from './challengeMetrics';
import { isGoalOldEnoughForTrophies } from './achievements/goalAge';

// Journal entries live in SQLite (USE_SQLITE_JOURNAL) — the legacy AsyncStorage
// singleton used here before returned zero entries, which kept the Depth Explorer
// challenge (avg_entry_length) permanently at 0 despite its July 2026 "fix".
const gratitudeStorage = getGratitudeStorageImpl();

// ========================================
// INTERFACES & TYPES
// ========================================

/**
 * Daily progress snapshot for detailed tracking
 */
export interface DailyProgressSnapshot {
  date: DateString;
  challengeId: string;
  dailyContributions: Record<string, number>; // Today's progress per requirement
  cumulativeProgress: Record<string, number>;  // Total progress so far
  progressPercentage: number;                  // Overall completion percentage
  weekNumber: 1 | 2 | 3 | 4 | 5;              // Week within month
  dayOfMonth: number;                          // Day within month (1-31)
  isTripleFeatureDay: boolean;                 // All 3 features used today
  isPerfectDay: boolean;                       // All daily minimums met
  xpEarnedToday: number;                      // XP from challenge progress today
  timestamp: Date;
}

/**
 * Weekly breakdown within monthly challenge
 */
export interface WeeklyBreakdown {
  challengeId: string;                         // Challenge this breakdown belongs to
  weekNumber: 1 | 2 | 3 | 4 | 5;
  startDate: DateString;
  endDate: DateString;
  weeklyProgress: Record<string, number>;      // Progress per requirement this week
  weeklyTarget: Record<string, number>;        // Expected progress this week
  completionPercentage: number;                // Week completion percentage
  daysActive: number;                          // Days with progress this week
  perfectDays: number;                         // Perfect days this week
  bestDay: { date: DateString; progress: number } | null;
  isCurrentWeek: boolean;
  isCompleted: boolean;
}

/**
 * Milestone detection result
 */
export interface MilestoneResult {
  milestone: 25 | 50 | 75;
  reached: boolean;
  previouslyReached: boolean;
  celebrationTriggered: boolean;
  xpAwarded: number;
  timestamp: Date;
  requirements: Record<string, number>; // Progress when milestone was reached
}

/**
 * Progress update batch for performance optimization
 */
interface ProgressUpdateBatch {
  challengeId: string;
  updates: Array<{
    source: XPSourceType;
    amount: number;
    metadata?: Record<string, any>;
    timestamp: Date;
  }>;
  batchTimestamp: Date;
}

// ========================================
// MONTHLY PROGRESS TRACKER SERVICE
// ========================================

/**
 * Tracking keys whose value is DERIVED from daily snapshots (not incremented
 * per event). Single source of truth — UI (calendar, weekly breakdown) must
 * use snapshot FACTS (isPerfectDay, isTripleFeatureDay, xpEarnedToday) for
 * these instead of dailyContributions, which are always 0 by design.
 */
export const COMPLEX_TRACKING_KEYS_LIST: readonly string[] = DERIVED_TRACKING_KEYS;

export class MonthlyProgressTracker {
  // Storage keys for AsyncStorage
  private static readonly STORAGE_KEYS = {
    MONTHLY_PROGRESS: 'monthly_challenge_progress',
    DAILY_SNAPSHOTS: 'monthly_daily_snapshots',
    WEEKLY_BREAKDOWN: 'monthly_weekly_breakdown',
    MILESTONE_HISTORY: 'monthly_milestone_history',
    PROGRESS_CACHE: 'monthly_progress_cache'
  } as const;

  // Storage adapter - uses SQLite when enabled, AsyncStorage otherwise
  private static get storage() {
    return FEATURE_FLAGS.USE_SQLITE_CHALLENGES ? sqliteChallengeStorage : null;
  }

  // Performance optimization settings
  private static readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  private static readonly BATCH_WINDOW = 500; // 500ms batching window
  private static readonly MAX_SNAPSHOTS_PER_MONTH = 31; // One per day max
  private static readonly SNAPSHOTS_CACHE_TTL = 10000; // 10 seconds for snapshots

  // Cache for performance
  private static progressCache = new Map<string, {
    data: MonthlyChallengeProgress;
    timestamp: number;
  }>();
  private static snapshotsCache: { data: DailyProgressSnapshot[]; timestamp: number } | null = null;

  // Tracking keys whose value is DERIVED (recalculated from daily snapshots /
  // storage analysis in recalculateComplexTrackingKeys) instead of incremented
  // per-event. Their per-event increment is always 0, so progress updates for
  // them must be driven by the recalculation, not by the increment loop.
  // (Exported as COMPLEX_TRACKING_KEYS below for UI consumers — calendar
  // rendering must not derive day intensity from dailyContributions for these.)
  private static readonly COMPLEX_TRACKING_KEYS: readonly string[] = COMPLEX_TRACKING_KEYS_LIST;

  /**
   * Keys whose VALUE is read from the stored facts (E32 — challengeMetrics.ts):
   * completions, entries, goal logs. Their per-event increments still feed the
   * day's snapshot (calendar shade), but the number the user sees and the
   * completion are the stored truth — an undo is never guessed.
   */
  private static readonly STORAGE_DERIVED_KEYS: readonly string[] = [
    // Counted from the completions themselves: a completion whose XP the
    // daily cap or the rate limit swallowed sent no event and never counted,
    // while its undo always took one away (E32 audit)
    'scheduled_habit_completions',
    'bonus_habit_completions',
    'habit_streak_days',
    'daily_journal_streak',
    'unique_weekly_habits',
    'daily_goal_progress',
    'quality_journal_entries',
    'deep_journal_entries',
    'total_journal_entries_with_bonus',
    'goal_completions',
    // The day flags were lost on the way through SQLite (never stored), so
    // Triple Master and Perfect Month read 0 for good — counted from facts now
    'triple_feature_days',
    'perfect_days',
  ];

  // Weekly habits tracking cache for Variety Champion real-time uniqueness.
  // Week key is month-aware ("YYYY-MM-W2") — a bare week number would collide
  // with the same week of another month now that the state is persisted.
  private static currentWeekHabits: Set<string> = new Set();
  private static currentWeekKey: string = '';

  // Daily habit streak tracking cache for Streak Builder real-time consecutive days
  private static streakCompletedToday: boolean = false;
  private static currentStreakDate: string = '';
  private static currentStreakDays: number = 0;

  // Daily journal streak tracking cache for Consistency Writer real-time consecutive days
  private static journalStreakCompletedToday: boolean = false;
  private static currentJournalStreakDate: string = '';
  private static currentJournalStreakDays: number = 0;

  // Journal entries counter for star-based daily requirements
  private static todayJournalEntriesCount: number = 0;
  private static journalCountDate: string = '';

  // Daily dedup guard for Progress Champion (daily_goal_progress = DAYS, not events)
  private static goalProgressCountedDate: string = '';

  // Set by a streak calculator when a qualifying day STARTS A NEW streak after
  // a gap — the apply loop then RESETS the stored progress to 1 instead of
  // incrementing (N-3.5: progress = current consecutive streak, not a
  // cumulative day count). Consumed immediately after each calculator call.
  private static streakResetPending: boolean = false;

  // ========================================
  // DAY-GUARD STATE PERSISTENCE (N-3.5 / NÁLEZ 4)
  // ========================================
  // All the guards above used to be memory-only: an app restart forgot them,
  // which double-counted the current day (NÁLEZ 4, 11.7.) and — with streak
  // reset semantics — would wipe a real streak to 1. Persisted as one small
  // JSON blob; loaded lazily once per app session, saved after each mutation.
  private static readonly DAY_GUARD_STATE_KEY = 'monthly_tracker_day_guard_state';
  private static dayGuardStateLoaded = false;

  private static async ensureDayGuardStateLoaded(): Promise<void> {
    if (this.dayGuardStateLoaded) return;
    this.dayGuardStateLoaded = true;
    try {
      const raw = await AsyncStorage.getItem(this.DAY_GUARD_STATE_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      this.currentWeekHabits = new Set(Array.isArray(s.currentWeekHabits) ? s.currentWeekHabits : []);
      this.currentWeekKey = s.currentWeekKey || '';
      this.streakCompletedToday = !!s.streakCompletedToday;
      this.currentStreakDate = s.currentStreakDate || '';
      this.currentStreakDays = s.currentStreakDays || 0;
      this.journalStreakCompletedToday = !!s.journalStreakCompletedToday;
      this.currentJournalStreakDate = s.currentJournalStreakDate || '';
      this.currentJournalStreakDays = s.currentJournalStreakDays || 0;
      this.todayJournalEntriesCount = s.todayJournalEntriesCount || 0;
      this.journalCountDate = s.journalCountDate || '';
      this.goalProgressCountedDate = s.goalProgressCountedDate || '';
    } catch (error) {
      console.error('MonthlyProgressTracker.ensureDayGuardStateLoaded error:', error);
      // Conservative: keep in-memory defaults
    }
  }

  private static persistDayGuardState(): void {
    // Fire-and-forget — callers are sync calculators; AsyncStorage serializes writes
    AsyncStorage.setItem(this.DAY_GUARD_STATE_KEY, JSON.stringify({
      currentWeekHabits: [...this.currentWeekHabits],
      currentWeekKey: this.currentWeekKey,
      streakCompletedToday: this.streakCompletedToday,
      currentStreakDate: this.currentStreakDate,
      currentStreakDays: this.currentStreakDays,
      journalStreakCompletedToday: this.journalStreakCompletedToday,
      currentJournalStreakDate: this.currentJournalStreakDate,
      currentJournalStreakDays: this.currentJournalStreakDays,
      todayJournalEntriesCount: this.todayJournalEntriesCount,
      journalCountDate: this.journalCountDate,
      goalProgressCountedDate: this.goalProgressCountedDate,
    })).catch(error => {
      console.error('MonthlyProgressTracker.persistDayGuardState error:', error);
    });
  }

  private static batchingTimer: NodeJS.Timeout | null = null;
  private static pendingBatches = new Map<string, ProgressUpdateBatch>();
  
  // Concurrency control to prevent race conditions
  private static updateQueues = new Map<string, Promise<void>>();

  // Event names for DeviceEventEmitter
  private static readonly EVENTS = {
    PROGRESS_UPDATED: 'monthly_progress_updated',
    MILESTONE_REACHED: 'monthly_milestone_reached'
  } as const;

  // ========================================
  // CORE PROGRESS TRACKING METHODS
  // ========================================

  /**
   * Update monthly challenge progress based on XP activity
   * This is the main entry point for real-time progress updates
   */
  public static async updateMonthlyProgress(
    source: XPSourceType,
    amount: number,
    sourceId?: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      console.log(`🔍 [DEBUG] MonthlyProgressTracker.updateMonthlyProgress called with:`, { source, amount, sourceId, metadata });

      // Day-guard state must survive app restarts (N-3.5 / NÁLEZ 4)
      await this.ensureDayGuardStateLoaded();

      // Update journal entries counter for star-based requirements.
      // JOURNAL_BONUS_MILESTONE included: the entry that carries a milestone
      // (#4/#8/#13 of the day) is a real journal entry — its combined XP
      // transaction just uses the milestone source (N-3.1, audit 2026-07-18).
      const isJournalEntrySource =
        source === XPSourceType.JOURNAL_ENTRY ||
        source === XPSourceType.JOURNAL_BONUS ||
        source === XPSourceType.JOURNAL_BONUS_MILESTONE;
      if (isJournalEntrySource && amount > 0) {
        this.incrementTodayJournalCount();
      }
      // Deleting an entry dated today must release its slot in the daily
      // counter, otherwise the star-based requirement stays satisfied by a
      // removed entry (N-3.6). Deletes of past-day entries don't touch it.
      if (isJournalEntrySource && amount < 0 && metadata?.date === today()) {
        this.decrementTodayJournalCount();
      }
      
      // Get active monthly challenges
      const activeChallenges = await this.getActiveMonthlyChallenge();
      console.log(`🔍 [DEBUG] Found ${activeChallenges.length} active challenges:`, activeChallenges.map(c => ({ id: c.id, title: c.title, isActive: c.isActive })));
      
      if (activeChallenges.length === 0) {
        console.log(`❌ [DEBUG] No active monthly challenges found - exiting updateMonthlyProgress`);
        return; // No active challenges to update
      }

      console.log(`📈 Updating monthly progress from ${source} (+${amount} XP)`);

      // Merge top-level sourceId into metadata: increment calculators (e.g.
      // unique_weekly_habits / Variety Champion) read metadata.sourceId, but
      // XP events carry sourceId as a separate field and habit storage sends
      // no metadata at all — without this merge, variety tracking never ran.
      const enrichedMetadata = sourceId
        ? { ...metadata, sourceId: metadata?.sourceId ?? sourceId }
        : metadata;

      // Process each active challenge
      for (const challenge of activeChallenges) {
        console.log(`🔍 [DEBUG] Processing challenge: ${challenge.id} - ${challenge.title}`);
        await this.processProgressUpdate(challenge, source, amount, enrichedMetadata);
      }

    } catch (error) {
      console.error('MonthlyProgressTracker.updateMonthlyProgress error:', error);
      // Don't throw - progress tracking should not break the main flow
    }
  }

  /**
   * Process progress update for a specific challenge with sequential queue processing
   */
  private static async processProgressUpdate(
    challenge: MonthlyChallenge,
    source: XPSourceType,
    amount: number,
    metadata?: Record<string, any>
  ): Promise<void> {
    // Ensure sequential processing using promise chaining
    const queueKey = `progress_${challenge.id}`;
    
    // Chain this update to the existing queue
    const previousPromise = this.updateQueues.get(queueKey) || Promise.resolve();
    
    const currentPromise = previousPromise
      .then(() => this.executeAtomicProgressUpdate(challenge, source, amount, metadata))
      .catch((error) => {
        console.error(`Error in progress update queue for ${challenge.id}:`, error);
        // Don't let one failed update break the queue
      });
    
    // Update the queue with current promise
    this.updateQueues.set(queueKey, currentPromise);
    
    // Wait for this update to complete
    await currentPromise;
  }
  
  /**
   * Execute atomic progress update (internal method)
   */
  private static async executeAtomicProgressUpdate(
    challenge: MonthlyChallenge,
    source: XPSourceType,
    amount: number,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      console.log(`🔍 [DEBUG] executeAtomicProgressUpdate - Challenge: ${challenge.title}, Source: ${source}, Amount: ${amount}`);
      
      // Check if this source contributes to any challenge requirement
      const relevantRequirements = this.getRelevantRequirements(challenge, source);
      console.log(`🔍 [DEBUG] Found ${relevantRequirements.length} relevant requirements:`, relevantRequirements.map(r => r.trackingKey));
      
      if (relevantRequirements.length === 0) {
        console.log(`❌ [DEBUG] No relevant requirements found for source ${source} - skipping`);
        return; // This XP source doesn't contribute to this challenge
      }

      // Get current progress (always fetch fresh to avoid stale cache during concurrent updates)
      this.clearProgressCache(challenge.id); // Clear cache to ensure fresh read
      let currentProgress = await this.getChallengeProgress(challenge.id);
      console.log(`🔍 [DEBUG] Current progress for ${challenge.id}:`, currentProgress ? 'FOUND' : 'NOT FOUND');
      
      if (!currentProgress) {
        console.warn(`❌ [DEBUG] No progress found for challenge ${challenge.id} - attempting to initialize...`);
        
        try {
          currentProgress = await this.initializeChallengeProgress(challenge);
          console.log(`✅ [DEBUG] Progress initialized for ${challenge.id}:`, currentProgress.progress);
        } catch (initError) {
          console.error(`❌ [DEBUG] Failed to initialize progress for ${challenge.id}:`, initError);
          return;
        }
      }

      // Calculate progress increments and apply atomically
      let progressUpdated = false;
      const previousProgress = { ...currentProgress.progress };
      // Increments as actually APPLIED — passed to the snapshot so it never
      // re-computes them (day-guarded keys consume their in-memory guard on
      // first computation; a re-compute returned 0 and zeroed the snapshot
      // contributions → grey calendar). Fix, July 2026.
      const appliedIncrements: Record<string, number> = {};

      // Apply all increments atomically
      for (const requirement of relevantRequirements) {
        const incrementValue = this.calculateProgressIncrement(
          requirement,
          source,
          amount,
          metadata,
          challenge
        );
        appliedIncrements[requirement.trackingKey] = incrementValue;

        // Streak reset (N-3.5): a qualifying day after a gap starts a NEW
        // streak — stored progress becomes 1, not previousValue + 1. The
        // calculator signals this via streakResetPending; appliedIncrements
        // keeps +1 (snapshot/calendar contract: positive = day qualified).
        const resetToNewStreak = this.streakResetPending;
        this.streakResetPending = false;

        if (incrementValue !== 0) {
          // Atomic increment/decrement: always read the current value fresh from storage-backed progress object
          const currentValue = currentProgress.progress[requirement.trackingKey] || 0;
          const newValue = resetToNewStreak
            ? 1
            : Math.max(0, currentValue + incrementValue); // Ensure progress never goes below 0
          currentProgress.progress[requirement.trackingKey] = newValue;
          progressUpdated = true;

          const operation = resetToNewStreak ? `reset→1` : incrementValue > 0 ? `+${incrementValue}` : `${incrementValue}`;
          console.log(`📊 Challenge "${challenge.title}": ${requirement.trackingKey} ${operation} (${currentValue} → ${newValue}/${requirement.target})`);
        }
      }

      // Complex (derived) keys have per-event increments of 0 by design — their
      // value comes from recalculateComplexTrackingKeys. The update pipeline
      // must therefore also run when a matched requirement is complex, even
      // though no simple increment was applied. (Previously the whole block was
      // gated on progressUpdated only, so single-requirement complex challenges
      // — Perfect Month, Triple Master, XP Champion, Balance Expert, Depth
      // Explorer — never progressed at all. Audit fix, July 2026.)
      const hasComplexRelevant = relevantRequirements.some(
        r => this.COMPLEX_TRACKING_KEYS.includes(r.trackingKey)
          || this.STORAGE_DERIVED_KEYS.includes(r.trackingKey)
      );

      if (progressUpdated || hasComplexRelevant) {
        // Update completion percentage (pre-recalc value; stored in snapshot)
        currentProgress.completionPercentage = this.calculateCompletionPercentage(
          challenge,
          currentProgress
        );

        // Create daily snapshot — MUST run before recalculateComplexTrackingKeys,
        // which derives its values from snapshots (isPerfectDay, xpEarnedToday…)
        await this.createDailySnapshot(challenge.id, currentProgress, source, amount, metadata, appliedIncrements);

        // Incrementally update active days (adds today if not already tracked)
        const previousDaysActive = currentProgress.daysActive || 0;
        // A recount without XP (refreshChallengeSoon, E32 — an old entry edited,
        // the day rolled over) is no activity today
        if (amount !== 0) {
          await this.recalculateActiveDays(challenge.id, currentProgress);
        }
        const activeDaysChanged = (currentProgress.daysActive || 0) !== previousDaysActive;

        // Recalculate complex tracking keys (triple_feature_days, perfect_days, etc.)
        await this.recalculateComplexTrackingKeys(challenge, currentProgress);

        // Recompute completion percentage AFTER the recalc so complex challenges
        // reflect this event immediately (not one event late)
        currentProgress.completionPercentage = this.calculateCompletionPercentage(
          challenge,
          currentProgress
        );

        // Did anything user-visible actually change? For complex challenges many
        // XP events legitimately produce no change (e.g. 2nd habit of the day on
        // a Perfect Month challenge) — skip save/emit churn in that case.
        const progressChanged = progressUpdated || activeDaysChanged || challenge.requirements.some(
          r => (currentProgress.progress[r.trackingKey] || 0) !== (previousProgress[r.trackingKey] || 0)
        );

        if (progressChanged) {
          // Update days remaining
          currentProgress.daysRemaining = this.calculateDaysRemaining(challenge);

          // Update projected completion
          currentProgress.projectedCompletion = this.calculateProjectedCompletion(
            currentProgress
          );

          // Update weekly breakdown (requires daily snapshot to exist)
          await this.updateWeeklyBreakdown(challenge.id, currentProgress);

          // Check for milestone achievements
          const milestoneResults = await this.checkMilestoneProgress(challenge.id, currentProgress);

          // Save updated progress
          await this.saveProgressState(currentProgress);

          // Clear cache to ensure fresh data
          this.clearProgressCache(challenge.id);

          // Emit progress update event
          DeviceEventEmitter.emit(this.EVENTS.PROGRESS_UPDATED, {
            challengeId: challenge.id,
            challengeTitle: challenge.title,
            previousProgress,
            newProgress: currentProgress.progress,
            completionPercentage: currentProgress.completionPercentage,
            daysActive: currentProgress.daysActive,
            daysRemaining: currentProgress.daysRemaining,
            activeDays: currentProgress.activeDays,
            milestones: milestoneResults,
            source,
            amount,
            timestamp: new Date()
          });

          // Handle milestone celebrations
          for (const milestone of milestoneResults) {
            if (milestone.reached && milestone.celebrationTriggered) {
              await this.triggerMilestoneCelebration(challenge, milestone, currentProgress.completionPercentage);
            }
          }

          // Check for challenge completion
          if (currentProgress.completionPercentage >= 100 && !currentProgress.isCompleted) {
            await this.completeMonthlyChallenge(
              challenge.id,
              milestoneResults.filter(m => m.celebrationTriggered)
            );
          }
        } else {
          // Snapshot/active-days bookkeeping ran, but derived values are unchanged
          console.log(`⚠️ [DEBUG] Complex recalc produced no change for "${challenge.title}" - skipping save/emit`);
        }
      } else {
        console.log(`⚠️ [DEBUG] Progress not updated - no changes to active days. Current active days: ${JSON.stringify(currentProgress.activeDays)}, count: ${currentProgress.daysActive}`);
      }

    } catch (error) {
      console.error('MonthlyProgressTracker.processProgressUpdate error:', error);
      // Report handled failures — a broken update pipeline means the user's
      // challenge silently stops progressing (see July 2026 tracking repair).
      const { CrashReportingService } = require('./crashReportingService') as typeof import('./crashReportingService');
      CrashReportingService.recordError(error, 'monthly_progress_update_failed');
      // Continue processing other challenges
    }
  }

  /**
   * Get requirements that are affected by the given XP source
   */
  private static getRelevantRequirements(
    challenge: MonthlyChallenge,
    source: XPSourceType
  ): MonthlyChallengeRequirement[] {
    console.log(`🔍 [DEBUG] getRelevantRequirements - Challenge has ${challenge.requirements?.length || 0} requirements:`, 
      challenge.requirements?.map(r => r.trackingKey) || []);
    console.log(`🔍 [DEBUG] Looking for requirements that match XP source: ${source}`);
    
    return challenge.requirements.filter(requirement => {
      let matches = false;
      
      switch (requirement.trackingKey) {
        case 'scheduled_habit_completions':
          matches = source === XPSourceType.HABIT_COMPLETION;
          break;
        case 'bonus_habit_completions':
          matches = source === XPSourceType.HABIT_BONUS;
          break;
        case 'unique_weekly_habits':
          matches = source === XPSourceType.HABIT_COMPLETION || source === XPSourceType.HABIT_BONUS;
          break;
        case 'quality_journal_entries':
          matches = source === XPSourceType.JOURNAL_ENTRY;
          break;
        case 'bonus_journal_entries':
          matches = source === XPSourceType.JOURNAL_BONUS;
          break;
        case 'total_journal_entries_with_bonus':
          // JOURNAL_BONUS_MILESTONE = entry #4/#8/#13 of the day whose XP
          // transaction carries the milestone source — still a journal entry
          // (N-3.1 fix, audit 2026-07-18)
          matches = source === XPSourceType.JOURNAL_ENTRY || source === XPSourceType.JOURNAL_BONUS
            || source === XPSourceType.JOURNAL_BONUS_MILESTONE;
          break;
        case 'daily_journal_streak':
          matches = source === XPSourceType.JOURNAL_ENTRY || source === XPSourceType.JOURNAL_BONUS
            || source === XPSourceType.JOURNAL_BONUS_MILESTONE;
          break;
        case 'habit_streak_days':
          // Streak Builder: real-time consecutive-days tracking on habit activity.
          // (This case was missing — the requirement was never selected, so the
          // Streak Builder challenge never progressed. Audit fix, July 2026.)
          matches = source === XPSourceType.HABIT_COMPLETION || source === XPSourceType.HABIT_BONUS;
          break;
        case 'avg_entry_length':
          // Depth Explorer: average entry length changes only on journal activity.
          // Recalculated in recalculateComplexTrackingKeys (complex key).
          matches = source === XPSourceType.JOURNAL_ENTRY || source === XPSourceType.JOURNAL_BONUS
            || source === XPSourceType.JOURNAL_BONUS_MILESTONE;
          break;
        case 'deep_journal_entries':
          // Depth Explorer (E32): long entries — any journal entry event
          matches = source === XPSourceType.JOURNAL_ENTRY || source === XPSourceType.JOURNAL_BONUS
            || source === XPSourceType.JOURNAL_BONUS_MILESTONE;
          break;
        case 'daily_goal_progress':
          matches = source === XPSourceType.GOAL_PROGRESS;
          break;
        case 'goal_completions':
          matches = source === XPSourceType.GOAL_COMPLETION;
          break;
        case 'triple_feature_days':
        case 'daily_engagement_streak':
        case 'perfect_days':
        case 'monthly_xp_total':
        case 'balance_score':
          matches = true; // These require daily aggregation analysis (all XP sources)
          break;
        default:
          matches = false;
          break;
      }
      
      console.log(`🔍 [DEBUG] Requirement "${requirement.trackingKey}" matches source ${source}: ${matches ? 'YES' : 'NO'}`);
      return matches;
    });
  }

  /**
   * Calculate progress increment based on XP source and requirement
   */
  private static calculateProgressIncrement(
    requirement: MonthlyChallengeRequirement,
    source: XPSourceType,
    amount: number,
    metadata?: Record<string, any>,
    challenge?: MonthlyChallenge
  ): number {
    // Determine increment/decrement direction based on XP amount
    const direction = amount > 0 ? 1 : amount < 0 ? -1 : 0;
    console.log(`🔍 [DEBUG] calculateProgressIncrement - Amount: ${amount}, Direction: ${direction}`);
    
    switch (requirement.trackingKey) {
      case 'scheduled_habit_completions':
        return source === XPSourceType.HABIT_COMPLETION ? direction : 0;
        
      case 'bonus_habit_completions':
        return source === XPSourceType.HABIT_BONUS ? direction : 0;
        
      case 'unique_weekly_habits':
        // Real-time weekly habit variety tracking - TRUE uniqueness per week
        if ((source === XPSourceType.HABIT_COMPLETION || source === XPSourceType.HABIT_BONUS) && metadata?.sourceId) {
          // SYNC call to prevent async issues - use cached snapshots for performance
          return this.calculateWeeklyHabitVarietyIncrement(metadata.sourceId, direction, metadata);
        }
        return 0;
        
      case 'quality_journal_entries':
        // Only count journal entries with 33+ characters (quality entries)
        if (source === XPSourceType.JOURNAL_ENTRY && metadata?.entryLength && metadata.entryLength >= 33) {
          return direction;
        }
        return 0;
        
      case 'bonus_journal_entries':
        return source === XPSourceType.JOURNAL_BONUS ? direction : 0;

      case 'deep_journal_entries': {
        // The day's snapshot share only (calendar); the value is read from the
        // stored entries (STORAGE_DERIVED_KEYS).
        const minLength = requirement.minEntryLength ?? DEEP_ENTRY_LENGTH.FALLBACK;
        const length = Number(metadata?.entryLength ?? 0);
        return length >= minLength ? direction : 0;
      }
        
      case 'total_journal_entries_with_bonus':
        // Combined counter: regular + bonus journal entries (all types, incl.
        // the milestone-carrying entries #4/#8/#13 — N-3.1 fix)
        return (source === XPSourceType.JOURNAL_ENTRY || source === XPSourceType.JOURNAL_BONUS
          || source === XPSourceType.JOURNAL_BONUS_MILESTONE) ? direction : 0;
        
      case 'daily_goal_progress':
        // Progress Champion promises "X DAYS with goal progress" — count each
        // day at most once, not every GOAL_PROGRESS event (fix, July 2026:
        // 3 goals × 3 updates/day previously counted as 9 "days").
        if (source === XPSourceType.GOAL_PROGRESS) {
          return this.calculateDailyGoalProgressIncrement(direction);
        }
        return 0;
        
      case 'goal_completions':
        return source === XPSourceType.GOAL_COMPLETION ? direction : 0;
        
      case 'habit_streak_days':
        // Real-time consecutive days streak tracking - like Consistency Master pattern
        if (source === XPSourceType.HABIT_COMPLETION || source === XPSourceType.HABIT_BONUS) {
          return this.calculateHabitStreakIncrement(direction, metadata);
        }
        return 0;
        
      case 'daily_journal_streak':
        // Real-time consecutive days journal streak tracking with star-based entry requirements
        if (source === XPSourceType.JOURNAL_ENTRY || source === XPSourceType.JOURNAL_BONUS
          || source === XPSourceType.JOURNAL_BONUS_MILESTONE) {
          return this.calculateJournalStreakIncrement(direction, challenge, metadata);
        }
        return 0;
        
      case 'triple_feature_days':
      case 'daily_engagement_streak':
      case 'perfect_days':
      case 'monthly_xp_total':
      case 'balance_score':
      case 'avg_entry_length':
        // These require complex daily analysis - handled separately in recalculateComplexTrackingKeys
        return 0;
        
      default:
        return 0;
    }
  }

  /**
   * Calculate overall completion percentage for a challenge
   */
  private static calculateCompletionPercentage(
    challenge: MonthlyChallenge,
    progress: MonthlyChallengeProgress
  ): number {
    try {
      return completionPercent(
        challenge.requirements.map(requirement => ({
          done: progress.progress[requirement.trackingKey] || 0,
          target: requirement.target,
        }))
      );
    } catch (error) {
      console.error('MonthlyProgressTracker.calculateCompletionPercentage error:', error);
      return 0;
    }
  }

  /**
   * Calculate days remaining in the challenge
   */
  private static calculateDaysRemaining(challenge: MonthlyChallenge): number {
    try {
      const now = new Date();
      const endDate = parseDate(challenge.endDate);
      const timeDiff = endDate.getTime() - now.getTime();
      const daysRemaining = Math.max(0, Math.ceil(timeDiff / (1000 * 60 * 60 * 24)));
      return daysRemaining;
    } catch (error) {
      console.error('MonthlyProgressTracker.calculateDaysRemaining error:', error);
      return 0;
    }
  }

  /**
   * Calculate projected completion percentage based on current pace
   */
  private static calculateProjectedCompletion(
    progress: MonthlyChallengeProgress
  ): number {
    try {
      if (progress.daysActive === 0) return 0;

      const currentPercentage = progress.completionPercentage;
      const daysElapsed = progress.daysActive;
      const totalDays = daysElapsed + progress.daysRemaining;

      if (totalDays === 0) return currentPercentage;

      const dailyRate = currentPercentage / daysElapsed;
      const projectedCompletion = Math.min(dailyRate * totalDays, 100);

      return Math.round(projectedCompletion);
    } catch (error) {
      console.error('MonthlyProgressTracker.calculateProjectedCompletion error:', error);
      return progress.completionPercentage;
    }
  }

  // ========================================
  // PROGRESS PERSISTENCE & RECOVERY
  // ========================================

  /**
   * Get current progress for a monthly challenge
   */
  public static async getChallengeProgress(challengeId: string): Promise<MonthlyChallengeProgress | null> {
    try {
      // Check cache first
      const cached = this.progressCache.get(challengeId);
      if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
        return cached.data;
      }

      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        const challenges = await this.storage.getActiveChallenges();
        // A challenge finished this month is no longer active, but Home and its
        // detail still show it as Done (E17) — read it by id.
        const challenge =
          challenges.find(c => c.id === challengeId) ??
          (await this.storage.getChallengeById(challengeId));
        if (!challenge) return null;

        // Convert challenge to progress format with ALL required fields
        const progressData = challenge.requirements.reduce((acc: Record<string, number>, req: any) => {
          acc[req.trackingKey] = req.currentValue || 0;
          return acc;
        }, {} as Record<string, number>);

        // Completion percentage from requirements — the tracker's own rule
        // (floored: 99.5 % is not done, E32).
        const totalCompletion = completionPercent(
          challenge.requirements.map(req => ({
            done: (req as any).currentValue || 0,
            target: req.target || 1,
          }))
        );

        // Get all daily snapshots for this challenge to calculate active days
        const challengeSnapshots = await this.storage.getDailySnapshots(challengeId);

        // Calculate active days (days with any contribution)
        const activeDays = challengeSnapshots
          .filter((snapshot: any) => {
            const contributions = snapshot.dailyContributions || {};
            return Object.values(contributions).some((val: unknown) => typeof val === 'number' && val > 0);
          })
          .map((snapshot: any) => snapshot.date);

        const daysActive = activeDays.length;

        // Milestones are a LATCH (E32): once paid, a milestone stays reached even
        // when the share drops below it again (undo, a broken run). Deriving them
        // from the current share alone paid 25/50/75 % again on every return.
        // Older rows never stored the latch — their current share counts as paid.
        const statuses: unknown = (challenge.requirements[0] as any)?.milestoneStatuses;
        const latched = (index: number) => Array.isArray(statuses) && statuses[index] === true;
        const milestonesReached = {
          25: { reached: latched(0) || totalCompletion >= 25 },
          50: { reached: latched(1) || totalCompletion >= 50 },
          75: { reached: latched(2) || totalCompletion >= 75 },
        };

        const progress: MonthlyChallengeProgress = {
          // From ChallengeProgress interface
          challengeId: challenge.id,
          userId: (challenge as any).userId || 'local_user',
          progress: progressData,
          isCompleted: totalCompletion >= 100,
          xpEarned: 0,

          // From MonthlyChallengeProgress interface
          completionPercentage: totalCompletion,
          daysActive,
          daysRemaining: this.calculateDaysRemaining(challenge),
          projectedCompletion: 0,
          activeDays,
          currentStreak: 0,
          longestStreak: 0,
          streakBonusEligible: false,
          dailyConsistency: 0,
          weeklyConsistency: 0,
          bestWeek: 1,
          weeklyProgress: {
            week1: {},
            week2: {},
            week3: {},
            week4: {},
          },
          milestonesReached,
          updatedAt: new Date()
        };

        // Update cache
        this.progressCache.set(challengeId, {
          data: progress,
          timestamp: Date.now()
        });

        return progress;
      }

      // Fallback to AsyncStorage
      const stored = await AsyncStorage.getItem(`${this.STORAGE_KEYS.MONTHLY_PROGRESS}_${challengeId}`);
      if (!stored) {
        return null;
      }

      const progress = JSON.parse(stored) as MonthlyChallengeProgress;

      // Update cache
      this.progressCache.set(challengeId, {
        data: progress,
        timestamp: Date.now()
      });

      return progress;
    } catch (error) {
      console.error('MonthlyProgressTracker.getChallengeProgress error:', error);
      return null;
    }
  }

  /**
   * Save progress state to AsyncStorage with caching
   */
  public static async saveProgressState(progress: MonthlyChallengeProgress): Promise<void> {
    try {
      // Update timestamp
      (progress as any).updatedAt = new Date();

      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        // Clear cache FIRST to ensure fresh read on next getChallengeProgress
        this.clearProgressCache(progress.challengeId);

        // Update challenge progress
        await this.storage.updateChallengeProgress(progress.challengeId, progress.completionPercentage);

        // Update individual requirements
        const challenges = await this.storage.getActiveChallenges();
        const challenge = challenges.find(c => c.id === progress.challengeId);
        if (challenge) {
          // The milestone latch rides on the requirement rows (milestone_statuses)
          const reached = progress.milestonesReached;
          const milestoneStatuses = [
            !!reached?.[25]?.reached,
            !!reached?.[50]?.reached,
            !!reached?.[75]?.reached,
          ];
          for (const req of challenge.requirements) {
            if (progress.progress[req.trackingKey] !== undefined) {
              (req as any).currentValue = progress.progress[req.trackingKey];
              (req as any).milestoneStatuses = milestoneStatuses;
              await this.storage.updateRequirement(progress.challengeId, req);
            }
          }
        }

        // Don't cache after save - let getChallengeProgress rebuild from DB
        // This ensures UI always gets fresh data
        return;
      }

      // Fallback to AsyncStorage
      await AsyncStorage.setItem(
        `${this.STORAGE_KEYS.MONTHLY_PROGRESS}_${progress.challengeId}`,
        JSON.stringify(progress)
      );

      // Update cache
      this.progressCache.set(progress.challengeId, {
        data: progress,
        timestamp: Date.now()
      });

      console.log(`💾 Saved progress for challenge ${progress.challengeId}`);
    } catch (error) {
      console.error('MonthlyProgressTracker.saveProgressState error:', error);
      throw error; // Progress saving is critical
    }
  }

  /**
   * Initialize progress tracking for a new monthly challenge
   */
  public static async initializeChallengeProgress(challenge: MonthlyChallenge): Promise<MonthlyChallengeProgress> {
    try {
      const initialProgress: MonthlyChallengeProgress = {
        challengeId: challenge.id,
        userId: 'current_user', // TODO: Get from authentication context
        progress: challenge.requirements.reduce((acc, req) => {
          acc[req.trackingKey] = 0;
          return acc;
        }, {} as Record<string, number>),
        isCompleted: false,
        xpEarned: 0,

        // Enhanced monthly properties
        weeklyProgress: {
          week1: {},
          week2: {},
          week3: {},
          week4: {},
          ...(this.isMonthWith31Days(challenge.startDate) ? { week5: {} } : {})
        },
        
        milestonesReached: {
          25: { reached: false },
          50: { reached: false },
          75: { reached: false }
        },
        
        completionPercentage: 0,
        daysActive: 0,
        daysRemaining: this.calculateDaysRemaining(challenge),
        projectedCompletion: 0,
        
        currentStreak: 0,
        longestStreak: 0,
        streakBonusEligible: false,
        
        dailyConsistency: 0,
        weeklyConsistency: 0,
        bestWeek: 1,
        
        activeDays: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Save initial progress
      await this.saveProgressState(initialProgress);

      return initialProgress;
    } catch (error) {
      console.error('MonthlyProgressTracker.initializeChallengeProgress error:', error);
      throw error;
    }
  }

  /**
   * Check if a month has 31 days (for week5 initialization)
   */
  private static isMonthWith31Days(startDateString: DateString): boolean {
    try {
      const startDate = parseDate(startDateString);
      const month = startDate.getMonth();
      const year = startDate.getFullYear();
      
      // Get last day of month
      const lastDay = new Date(year, month + 1, 0).getDate();
      return lastDay === 31;
    } catch (error) {
      console.error('MonthlyProgressTracker.isMonthWith31Days error:', error);
      return false;
    }
  }

  // ========================================
  // UTILITY METHODS
  // ========================================

  /**
   * Get active monthly challenges - fully integrated with MonthlyChallengeService
   */
  private static async getActiveMonthlyChallenge(): Promise<MonthlyChallenge[]> {
    try {
      console.log(`🔍 [DEBUG] getActiveMonthlyChallenge - Starting search for active challenges...`);
      
      // Import MonthlyChallengeService 
      const { MonthlyChallengeService } = require('./monthlyChallengeService');
      console.log(`🔍 [DEBUG] MonthlyChallengeService imported successfully`);
      
      // Get current active challenge
      const currentChallenge = await MonthlyChallengeService.getCurrentChallenge();
      console.log(`🔍 [DEBUG] MonthlyChallengeService.getCurrentChallenge() returned:`, currentChallenge ? 
        { id: currentChallenge.id, title: currentChallenge.title, isActive: currentChallenge.isActive, startDate: currentChallenge.startDate, endDate: currentChallenge.endDate } : 
        'null');
      
      if (currentChallenge && currentChallenge.isActive) {
        console.log(`✅ [DEBUG] Found active challenge: ${currentChallenge.title} (${currentChallenge.id})`);
        return [currentChallenge];
      } else if (currentChallenge && !currentChallenge.isActive) {
        console.log(`❌ [DEBUG] Challenge found but not active: ${currentChallenge.title} (isActive: ${currentChallenge.isActive})`);
      } else {
        console.log(`❌ [DEBUG] No current challenge found`);
      }
      
      return [];
    } catch (error) {
      console.error('MonthlyProgressTracker.getActiveMonthlyChallenge error:', error);
      return [];
    }
  }

  /**
   * Clear progress cache for a specific challenge
   */
  private static clearProgressCache(challengeId: string): void {
    this.progressCache.delete(challengeId);
  }

  /**
   * Recount the values read from stored facts (E32): a run of days breaks at
   * midnight without any event — the card kept showing yesterday's run. Called
   * by Home when the day changes. Only for this month's open challenge.
   */
  public static recountStoredFacts(challenge: MonthlyChallenge): void {
    if (!FEATURE_FLAGS.USE_SQLITE_CHALLENGES || !challenge.isActive) return;
    const todayString = today();
    if (todayString < challenge.startDate || todayString > challenge.endDate) return;
    const SOURCE_FOR_KEY: Record<string, XPSourceType> = {
      scheduled_habit_completions: XPSourceType.HABIT_COMPLETION,
      bonus_habit_completions: XPSourceType.HABIT_BONUS,
      habit_streak_days: XPSourceType.HABIT_COMPLETION,
      unique_weekly_habits: XPSourceType.HABIT_COMPLETION,
      triple_feature_days: XPSourceType.HABIT_COMPLETION,
      perfect_days: XPSourceType.HABIT_COMPLETION,
      daily_journal_streak: XPSourceType.JOURNAL_ENTRY,
      quality_journal_entries: XPSourceType.JOURNAL_ENTRY,
      deep_journal_entries: XPSourceType.JOURNAL_ENTRY,
      total_journal_entries_with_bonus: XPSourceType.JOURNAL_ENTRY,
      daily_goal_progress: XPSourceType.GOAL_PROGRESS,
      goal_completions: XPSourceType.GOAL_COMPLETION,
    };
    const { refreshChallengeSoon } = require('./challengeRefresh') as typeof import('./challengeRefresh');
    const sources = new Set(
      challenge.requirements.map(r => SOURCE_FOR_KEY[r.trackingKey]).filter((x): x is XPSourceType => !!x)
    );
    sources.forEach(source => refreshChallengeSoon(source));
  }

  /**
   * Clear all progress cache (for testing/debugging)
   */
  public static clearAllProgressCache(): void {
    this.progressCache.clear();
  }

  /**
   * Incrementally update active days - only checks today instead of reloading all snapshots
   */
  private static async recalculateActiveDays(
    challengeId: string,
    progress: MonthlyChallengeProgress
  ): Promise<void> {
    try {
      // LOCAL date (see parseDate/today in date utils) — the previous UTC
      // toISOString() shifted the active-day date after local evening for
      // users west of UTC (same bug class as audit N4).
      const todayString: string = today();

      // Initialize activeDays array if missing
      if (!progress.activeDays) {
        progress.activeDays = [];
      }

      // If today is already tracked, nothing to do
      if (progress.activeDays.includes(todayString)) {
        return;
      }

      // Today had relevant activity for this challenge, so track it as active
      progress.activeDays.push(todayString);
      progress.activeDays.sort();
      progress.daysActive = progress.activeDays.length;

    } catch (error) {
      console.error('MonthlyProgressTracker.recalculateActiveDays error:', error);
      // Don't throw - active days calculation should not break main flow
    }
  }

  /**
   * Recalculate complex tracking keys that require daily snapshot analysis
   */
  private static async recalculateComplexTrackingKeys(
    challenge: MonthlyChallenge,
    progress: MonthlyChallengeProgress
  ): Promise<void> {
    try {
      console.log(`🔍 [DEBUG] recalculateComplexTrackingKeys - Starting for challenge: ${challenge.title}`);
      
      // Get all daily snapshots for this challenge
      const allSnapshots = await this.getAllSnapshots();
      const challengeSnapshots = allSnapshots.filter(s => s.challengeId === challenge.id);
      
      console.log(`🔍 [DEBUG] Found ${challengeSnapshots.length} snapshots for challenge ${challenge.id}`);
      
      // Check each requirement to see if it needs complex daily analysis
      for (const requirement of challenge.requirements) {
        const trackingKey = requirement.trackingKey;
        
        switch (trackingKey) {
          case 'triple_feature_days':
            const tripleFeatureDays = challengeSnapshots.filter(s => s.isTripleFeatureDay === true).length;
            const previousTripleCount = progress.progress[trackingKey] || 0;
            progress.progress[trackingKey] = tripleFeatureDays;
            console.log(`📊 Triple Feature Days: ${previousTripleCount} → ${tripleFeatureDays}`);
            break;
            
          case 'perfect_days':
            const perfectDays = challengeSnapshots.filter(s => s.isPerfectDay === true).length;
            const previousPerfectCount = progress.progress[trackingKey] || 0;
            progress.progress[trackingKey] = perfectDays;
            console.log(`📊 Perfect Days: ${previousPerfectCount} → ${perfectDays}`);
            break;
            
          case 'daily_engagement_streak':
            // Count days with any XP earned (hasAppUsage equivalent)
            const engagementDays = challengeSnapshots.filter(s => (s.xpEarnedToday || 0) > 0).length;
            const previousEngagementCount = progress.progress[trackingKey] || 0;
            progress.progress[trackingKey] = engagementDays;
            console.log(`📊 Daily Engagement Days: ${previousEngagementCount} → ${engagementDays}`);
            break;
            
          case 'monthly_xp_total':
            // Sum all XP earned from daily snapshots for this challenge
            const totalXP = challengeSnapshots.reduce((sum, s) => sum + (s.xpEarnedToday || 0), 0);
            const previousXPTotal = progress.progress[trackingKey] || 0;
            progress.progress[trackingKey] = totalXP;
            console.log(`📊 Monthly XP Total: ${previousXPTotal} → ${totalXP}`);
            break;
            
          case 'balance_score':
            // Balance of the app's areas — 0 while still measuring (R3, E32)
            const balanceScore = await this.calculateBalanceScore(challenge, challengeSnapshots);
            const previousBalanceScore = progress.progress[trackingKey] || 0;
            progress.progress[trackingKey] = balanceScore;
            console.log(`📊 Balance Score: ${previousBalanceScore.toFixed(2)} → ${balanceScore.toFixed(2)}`);
            break;

          case 'avg_entry_length':
            // Calculate average journal entry length within challenge date range
            try {
              // Filter by the DateString field directly. challenge.startDate/endDate are
              // already 'YYYY-MM-DD', so lexicographic comparison is exact — no Date
              // round-trip, hence no timezone shift (N4 bug class).
              const allEntries = await gratitudeStorage.getAll();
              const entries = allEntries.filter(
                e => e.date >= challenge.startDate && e.date <= challenge.endDate
              );
              const entriesWithContent = entries.filter(e => e.content && e.content.length > 0);
              const avgLength = entriesWithContent.length > 0
                ? Math.round(entriesWithContent.reduce((sum, e) => sum + e.content.length, 0) / entriesWithContent.length)
                : 0;
              const previousAvgLength = progress.progress[trackingKey] || 0;
              progress.progress[trackingKey] = avgLength;
              console.log(`📊 Avg Entry Length: ${previousAvgLength} → ${avgLength} (from ${entriesWithContent.length} entries)`);
            } catch (avgError) {
              console.error('Failed to calculate avg_entry_length:', avgError);
            }
            break;

          default:
            // Skip non-complex tracking keys
            break;
        }
      }
      
      // Values read from the stored facts (E32) — after the snapshot ones
      await this.deriveStoredValues(challenge, progress);

      console.log(`✅ [DEBUG] recalculateComplexTrackingKeys completed for ${challenge.title}`);
    } catch (error) {
      console.error('MonthlyProgressTracker.recalculateComplexTrackingKeys error:', error);
      // Don't throw - complex tracking calculation should not break main flow
    }
  }

  /**
   * The values of STORAGE_DERIVED_KEYS, read from what is stored (E32). Only
   * days from the challenge's own first day (challengeFrom) through today count.
   * Without SQLite (legacy tests) the incremental value stays.
   */
  private static async deriveStoredValues(
    challenge: MonthlyChallenge,
    progress: MonthlyChallengeProgress
  ): Promise<void> {
    const keys = challenge.requirements
      .map(r => r.trackingKey)
      .filter(k => this.STORAGE_DERIVED_KEYS.includes(k));
    if (keys.length === 0 || !FEATURE_FLAGS.USE_SQLITE_CHALLENGES) return;

    const todayString = today();
    const from = challengeFrom(challenge.startDate, challenge.createdAt);
    const to = todayString < challenge.endDate ? todayString : challenge.endDate;
    if (to < from) return;

    try {
      const { getDatabase } = require('./database/init') as typeof import('./database/init');
      const db = getDatabase();

      let habitRows: { habit_id: string; date: string; is_bonus: number }[] | null = null;
      const habits = async () =>
        (habitRows ??= await db.getAllAsync<{ habit_id: string; date: string; is_bonus: number }>(
          'SELECT habit_id, date, is_bonus FROM habit_completions WHERE completed = 1 AND date >= ? AND date <= ?',
          [from, to]
        ));
      let entryRows: EntryFact[] | null = null;
      const entries = async () =>
        (entryRows ??= (
          await db.getAllAsync<{ date: string; text: string; gratitude_number: number }>(
            'SELECT date, text, gratitude_number FROM journal_entries WHERE date >= ? AND date <= ?',
            [from, to]
          )
        ).map(r => ({ date: r.date, length: (r.text ?? '').length, order: r.gratitude_number })));

      // Days with a goal step forward (a logged amount or a reading) — a
      // subtraction is no progress, an undo removes the log itself
      let goalDayRows: Set<string> | null = null;
      const goalDays = async () =>
        (goalDayRows ??= new Set(
          (
            await db.getAllAsync<{ date: string }>(
              `SELECT DISTINCT date FROM goal_progress
               WHERE date >= ? AND date <= ?
               AND (progress_type = 'set' OR (progress_type = 'add' AND value > 0))`,
              [from, to]
            )
          ).map(r => r.date)
        ));

      for (const requirement of challenge.requirements) {
        const key = requirement.trackingKey;
        if (!this.STORAGE_DERIVED_KEYS.includes(key)) continue;
        let value: number | null = null;

        switch (key) {
          case 'habit_streak_days': {
            // Any habit done (scheduled or bonus) makes the day
            const days = new Set((await habits()).map(r => r.date));
            value = currentRun(days, from, todayString);
            break;
          }
          case 'daily_journal_streak': {
            // Star-based: N★ = N entries a day (Consistency Writer)
            const perDay = new Map<string, number>();
            for (const e of await entries()) perDay.set(e.date, (perDay.get(e.date) ?? 0) + 1);
            const need = challenge.starLevel || 1;
            const days = new Set([...perDay].filter(([, n]) => n >= need).map(([d]) => d));
            value = currentRun(days, from, todayString);
            break;
          }
          case 'scheduled_habit_completions':
            value = (await habits()).filter(r => !r.is_bonus).length;
            break;
          case 'bonus_habit_completions':
            value = (await habits()).filter(r => !!r.is_bonus).length;
            break;
          case 'unique_weekly_habits':
            value = weeklyVariety((await habits()).map(r => ({ habitId: r.habit_id, date: r.date })));
            break;
          case 'daily_goal_progress':
            value = (await goalDays()).size;
            break;
          case 'triple_feature_days': {
            // A habit, an entry and a goal step on the same day
            const habitDays = new Set((await habits()).map(r => r.date));
            const entryDays = new Set((await entries()).map(e => e.date));
            const steps = await goalDays();
            value = [...habitDays].filter(d => entryDays.has(d) && steps.has(d)).length;
            break;
          }
          case 'perfect_days': {
            // 1+ habit (scheduled or bonus) and 3+ entries; goals optional
            const habitDays = new Set((await habits()).map(r => r.date));
            const perDay = new Map<string, number>();
            for (const e of await entries()) perDay.set(e.date, (perDay.get(e.date) ?? 0) + 1);
            value = [...habitDays].filter(d => (perDay.get(d) ?? 0) >= 3).length;
            break;
          }
          case 'quality_journal_entries':
            value = qualityEntries(await entries());
            break;
          case 'deep_journal_entries':
            value = deepEntries(
              await entries(),
              requirement.minEntryLength ?? DEEP_ENTRY_LENGTH.FALLBACK,
              DEEP_ENTRIES_PER_DAY
            );
            break;
          case 'total_journal_entries_with_bonus':
            value = (await entries()).length;
            break;
          case 'goal_completions': {
            // Completed goals that were a week old on the day — the same rule
            // as the completion bonus (goalCompletionGuard): a goal made and
            // finished today is no achievement. A daily-limit completion counts.
            const { getGoalStorageImpl } = require('../config/featureFlags') as typeof import('../config/featureFlags');
            const goals = await getGoalStorageImpl().getAll();
            value = goals.filter((g: any) => {
              if (g.status !== 'completed' || !g.completedDate) return false;
              const done = String(g.completedDate).substring(0, 10);
              return done >= from && done <= to && isGoalOldEnoughForTrophies(g.createdAt, done as DateString);
            }).length;
            break;
          }
        }

        if (value !== null) {
          const previous = progress.progress[key] || 0;
          progress.progress[key] = value;
          if (previous !== value) {
            console.log(`📊 ${key} (stored facts): ${previous} → ${value}`);
          }
        }
      }
    } catch (error) {
      console.error('MonthlyProgressTracker.deriveStoredValues error:', error);
      // Keep the incremental values — never break the update
    }
  }

  // ========================================
  // DAILY SNAPSHOTS & WEEKLY BREAKDOWN SYSTEM
  // ========================================

  /**
   * Create daily progress snapshot with comprehensive day analysis
   */
  private static async createDailySnapshot(
    challengeId: string,
    progress: MonthlyChallengeProgress,
    source: XPSourceType,
    amount: number,
    metadata?: Record<string, any>,
    appliedIncrements?: Record<string, number>
  ): Promise<void> {
    try {
      const todayString = today();

      // Check if snapshot already exists for today
      const existingSnapshot = await this.getDailySnapshot(challengeId, todayString);

      if (existingSnapshot) {
        // Update existing snapshot
        await this.updateExistingSnapshot(existingSnapshot, source, amount, progress, metadata, appliedIncrements);
      } else {
        // Create new daily snapshot
        await this.createNewDailySnapshot(challengeId, progress, source, amount, metadata, appliedIncrements);
      }

      console.log(`📸 Daily snapshot created/updated for ${challengeId} on ${todayString}`);
    } catch (error) {
      console.error('MonthlyProgressTracker.createDailySnapshot error:', error);
      // Don't throw - snapshot creation should not block main flow
    }
  }

  /**
   * Create new daily snapshot
   */
  private static async createNewDailySnapshot(
    challengeId: string,
    progress: MonthlyChallengeProgress,
    source: XPSourceType,
    amount: number,
    metadata?: Record<string, any>,
    appliedIncrements?: Record<string, number>
  ): Promise<void> {
    try {
      const now = new Date();
      const todayString = formatDateToString(now);

      // Get challenge to validate date range
      const challenge = await this.getChallengeById(challengeId);
      if (!challenge) {
        console.warn(`Cannot create snapshot: challenge ${challengeId} not found`);
        return;
      }

      // CRITICAL: Validate that today's date falls within challenge date range
      // This prevents snapshots from previous month being saved to new month's challenge
      if (todayString < challenge.startDate || todayString > challenge.endDate) {
        console.warn(`⚠️ Skipping snapshot creation: date ${todayString} is outside challenge range ${challenge.startDate} to ${challenge.endDate}`);
        return;
      }

      const dayOfMonth = now.getDate();
      const weekNumber = this.calculateWeekNumber(now) as 1 | 2 | 3 | 4 | 5;

      // Calculate daily contributions (what was added today)
      const dailyContributions: Record<string, number> = {};
      const relevantRequirements = await this.getRequirementsForChallenge(challengeId);
      
      for (const requirement of relevantRequirements) {
        // Use APPLIED increments when provided — recomputing consumes
        // day-guard state and records 0 (see executeAtomicProgressUpdate)
        const increment = appliedIncrements
          ? (appliedIncrements[requirement.trackingKey] ?? 0)
          : this.calculateProgressIncrement(requirement, source, amount, metadata, challenge);
        dailyContributions[requirement.trackingKey] = increment;
      }

      // Get current cumulative progress
      const cumulativeProgress = { ...progress.progress };

      // Analyze daily features usage
      const dailyAnalysis = await this.analyzeDailyFeatureUsage(todayString);

      // Calculate total XP earned today from all transactions (not just this one)
      const todayTotalXP = await this.calculateTotalXPForDate(todayString);

      // Create snapshot
      const snapshot: DailyProgressSnapshot = {
        date: todayString,
        challengeId,
        dailyContributions,
        cumulativeProgress,
        progressPercentage: progress.completionPercentage,
        weekNumber,
        dayOfMonth,
        isTripleFeatureDay: dailyAnalysis.usedAllThreeFeatures,
        isPerfectDay: dailyAnalysis.metDailyMinimums,
        xpEarnedToday: todayTotalXP,
        timestamp: new Date()
      };

      // Save snapshot
      await this.saveDailySnapshot(snapshot);

    } catch (error) {
      console.error('MonthlyProgressTracker.createNewDailySnapshot error:', error);
    }
  }

  /**
   * Update existing daily snapshot
   */
  private static async updateExistingSnapshot(
    snapshot: DailyProgressSnapshot,
    source: XPSourceType,
    amount: number,
    progress: MonthlyChallengeProgress,
    metadata?: Record<string, any>,
    appliedIncrements?: Record<string, number>
  ): Promise<void> {
    try {
      // Update daily contributions — use the increments as APPLIED by the
      // atomic update when provided (recomputing consumed day-guard state and
      // recorded 0 — see executeAtomicProgressUpdate). Legacy recompute kept
      // as fallback for callers without increments.
      const relevantRequirements = await this.getRequirementsForChallenge(snapshot.challengeId);

      for (const requirement of relevantRequirements) {
        const increment = appliedIncrements
          ? (appliedIncrements[requirement.trackingKey] ?? 0)
          : this.calculateProgressIncrement(requirement, source, amount, metadata);
        if (increment !== 0) {
          const currentContribution = snapshot.dailyContributions[requirement.trackingKey] || 0;
          snapshot.dailyContributions[requirement.trackingKey] = Math.max(0, currentContribution + increment);
        }
      }

      // Update cumulative progress and percentage
      snapshot.cumulativeProgress = { ...progress.progress };
      snapshot.progressPercentage = progress.completionPercentage;
      
      // Recalculate total XP earned today from all transactions (not just increment)
      snapshot.xpEarnedToday = await this.calculateTotalXPForDate(snapshot.date);
      
      // Re-analyze daily features (in case this update changes triple/perfect status)
      const dailyAnalysis = await this.analyzeDailyFeatureUsage(snapshot.date);
      snapshot.isTripleFeatureDay = dailyAnalysis.usedAllThreeFeatures;
      snapshot.isPerfectDay = dailyAnalysis.metDailyMinimums;
      
      // Update timestamp
      snapshot.timestamp = new Date();

      // Save updated snapshot
      await this.saveDailySnapshot(snapshot);

    } catch (error) {
      console.error('MonthlyProgressTracker.updateExistingSnapshot error:', error);
    }
  }

  /**
   * Update weekly breakdown with latest progress
   */
  private static async updateWeeklyBreakdown(
    challengeId: string,
    progress: MonthlyChallengeProgress
  ): Promise<void> {
    try {
      const now = new Date();
      const currentWeekNumber = this.calculateWeekNumber(now);
      
      // Get or create weekly breakdown for current week
      let weeklyBreakdown = await this.getWeeklyBreakdown(challengeId, currentWeekNumber);
      
      if (!weeklyBreakdown) {
        weeklyBreakdown = await this.initializeWeeklyBreakdown(challengeId, currentWeekNumber);
      }

      // Update weekly progress - use current today() for consistency with snapshot creation
      const todayString = today();
      const todaySnapshot = await this.getDailySnapshot(challengeId, todayString);
      if (todaySnapshot && todaySnapshot.dailyContributions) {
        // Update weekly progress based on today's contributions
        for (const [trackingKey, contribution] of Object.entries(todaySnapshot.dailyContributions)) {
          weeklyBreakdown.weeklyProgress[trackingKey] =
            (weeklyBreakdown.weeklyProgress[trackingKey] || 0) + contribution;
        }

        // Update weekly statistics
        weeklyBreakdown.completionPercentage = this.calculateWeeklyCompletionPercentage(weeklyBreakdown);
        
        // Update days active this week
        const weekSnapshots = await this.getWeeklySnapshots(challengeId, currentWeekNumber);
        weeklyBreakdown.daysActive = weekSnapshots.length;
        weeklyBreakdown.perfectDays = weekSnapshots.filter(s => s.isPerfectDay).length;
        
        // Find best day this week (with fallback for empty array)
        const bestSnapshot = weekSnapshots.length > 0 
          ? weekSnapshots.reduce((best, current) => 
              current.progressPercentage > (best?.progressPercentage || 0) ? current : best
            )
          : null;
        
        if (bestSnapshot) {
          weeklyBreakdown.bestDay = {
            date: bestSnapshot.date,
            progress: bestSnapshot.progressPercentage
          };
        }

        // Check if week is completed
        weeklyBreakdown.isCompleted = weeklyBreakdown.completionPercentage >= 100;
        weeklyBreakdown.isCurrentWeek = currentWeekNumber === weeklyBreakdown.weekNumber;

        // Update progress object with weekly data
        const weekKey = `week${currentWeekNumber}` as keyof typeof progress.weeklyProgress;
        progress.weeklyProgress[weekKey] = { ...(weeklyBreakdown.weeklyProgress || {}) };

        // Calculate overall weekly consistency
        progress.weeklyConsistency = await this.calculateWeeklyConsistency(challengeId);
        
        // Update best week if this week is better
        if (weeklyBreakdown.completionPercentage > this.getBestWeekPerformance(progress)) {
          progress.bestWeek = currentWeekNumber;
        }

        // Save updated weekly breakdown
        await this.saveWeeklyBreakdown(weeklyBreakdown);

      }

      console.log(`📅 Weekly breakdown updated for ${challengeId}, week ${currentWeekNumber}`);
    } catch (error) {
      console.error('MonthlyProgressTracker.updateWeeklyBreakdown error:', error);
    }
  }

  // ========================================
  // MILESTONE DETECTION & CELEBRATION SYSTEM
  // ========================================

  /**
   * Check for milestone achievements (25%, 50%, 75%)
   */
  private static async checkMilestoneProgress(
    challengeId: string,
    progress: MonthlyChallengeProgress
  ): Promise<MilestoneResult[]> {
    try {
      const milestones: (25 | 50 | 75)[] = [25, 50, 75];
      const results: MilestoneResult[] = [];

      for (const milestone of milestones) {
        const milestoneData = progress.milestonesReached[milestone];
        const currentlyReached = progress.completionPercentage >= milestone;
        const previouslyReached = milestoneData.reached;

        if (currentlyReached && !previouslyReached) {
          // New milestone reached!
          const xpBonus = this.calculateMilestoneXPBonus(milestone, progress);
          
          // Update milestone data
          progress.milestonesReached[milestone] = {
            reached: true,
            timestamp: new Date(),
            xpAwarded: xpBonus
          };

          // Award XP bonus
          let credited = xpBonus;
          if (xpBonus > 0) {
            const paid = await GamificationService.addXP(xpBonus, {
              source: XPSourceType.MONTHLY_CHALLENGE,
              sourceId: challengeId,
              description: `Monthly challenge milestone ${milestone}%`,
              metadata: {
                milestone,
                type: 'monthly_challenge_milestone',
                // The same write finishes the month: its window tells of this milestone, too, and
                // the XP wait for it (xpLedger).
                ...(progress.completionPercentage >= 100 ? { finishesChallenge: true } : null),
              }
            });
            credited = creditedXp(paid?.xpGained, xpBonus);
          }

          const result: MilestoneResult = {
            milestone,
            reached: true,
            previouslyReached: false,
            celebrationTriggered: true,
            // The note names what flew into the badge (a running multiplier too).
            xpAwarded: credited,
            timestamp: new Date(),
            requirements: { ...progress.progress }
          };

          results.push(result);

          console.log(`🎯 Milestone ${milestone}% reached for challenge ${challengeId}! Awarded ${xpBonus} XP`);
        } else {
          // No change in milestone status
          results.push({
            milestone,
            reached: currentlyReached,
            previouslyReached,
            celebrationTriggered: false,
            xpAwarded: 0,
            timestamp: new Date(),
            requirements: { ...progress.progress }
          });
        }
      }

      return results;
    } catch (error) {
      console.error('MonthlyProgressTracker.checkMilestoneProgress error:', error);
      return [];
    }
  }

  /**
   * Calculate XP bonus for milestone achievement
   */
  private static calculateMilestoneXPBonus(
    milestone: 25 | 50 | 75,
    progress: MonthlyChallengeProgress
  ): number {
    try {
      // Exactly these amounts (CHALLENGE_MILESTONES: 50 / 100 / 150) — the
      // screen names them before the user earns them. (Until 2026-11-12 an
      // "activity" multiplier compared active DAYS with the milestone PERCENT
      // and paid 55/110/165 to most users.)
      return CHALLENGE_MILESTONES.find(m => m.at === milestone)?.xp ?? 0;
    } catch (error) {
      console.error('MonthlyProgressTracker.calculateMilestoneXPBonus error:', error);
      return 0;
    }
  }

  /**
   * Did THIS completion switch the 1.5× multiplier on? (It is not switched on
   * while another multiplier runs or during its cooldown.) Never throws.
   */
  private static async completionMultiplierSince(startedAt: number): Promise<boolean> {
    try {
      const { XPMultiplierService } = require('./xpMultiplierService') as typeof import('./xpMultiplierService');
      const info = await XPMultiplierService.getActiveMultiplier();
      if (!info.isActive || info.source !== 'weekly_challenge' || !info.activatedAt) return false;
      return new Date(info.activatedAt).getTime() >= startedAt;
    } catch (error) {
      console.error('MonthlyProgressTracker.completionMultiplierSince error:', error);
      return false;
    }
  }

  /**
   * Trigger milestone celebration
   */
  private static async triggerMilestoneCelebration(
    challenge: MonthlyChallenge,
    milestone: MilestoneResult,
    completionPercentage: number
  ): Promise<void> {
    try {
      // Trigger celebration modal/animation
      DeviceEventEmitter.emit(this.EVENTS.MILESTONE_REACHED, {
        challengeId: challenge.id,
        challengeTitle: challenge.title,
        challengeTemplateId: challenge.templateId, // UI renders the title in the current language
        milestone: milestone.milestone,
        xpAwarded: milestone.xpAwarded,
        requirements: milestone.requirements,
        timestamp: milestone.timestamp,
        celebrationType: 'monthly_milestone',
        // At 100 % the same write completes the challenge: its window speaks (E18).
        completionPercentage,
      });

      console.log(`🎉 Milestone celebration triggered: ${challenge.title} - ${milestone.milestone}%`);
    } catch (error) {
      console.error('MonthlyProgressTracker.triggerMilestoneCelebration error:', error);
    }
  }

  /**
   * Complete monthly challenge and integrate with star rating system
   */
  private static async completeMonthlyChallenge(
    challengeId: string,
    /** Crossed by the same write: a small target goes from 50 % right to the end. */
    milestones: MilestoneResult[]
  ): Promise<void> {
    try {
      const progress = await this.getChallengeProgress(challengeId);
      const challenge = await this.getChallengeById(challengeId);
      
      if (!progress || !challenge) {
        console.error(`Cannot complete challenge ${challengeId}: missing data`);
        return;
      }

      // Mark as completed
      progress.isCompleted = true;
      progress.completedAt = new Date();

      // Calculate final XP reward
      const baseXPReward = challenge.baseXPReward;
      // Month-streak bonus: a share of the base XP for consecutive completed
      // months, this one included (see monthlyStreak.ts for why it is counted
      // from the stored challenges and not from progress.currentStreak).
      const { MonthlyChallengeService } = require('./monthlyChallengeService');
      const monthsBefore: number = await MonthlyChallengeService.getCompletedMonthsInRowBefore(
        challenge.startDate.substring(0, 7)
      );
      const streak = monthsBefore + 1;
      // The detail names this reward before the month ends — one rule for both.
      const { streakBonus, total: totalXP } = monthReward(baseXPReward, streak);
      progress.currentStreak = streak;

      // Award XP
      const paid = await GamificationService.addXP(totalXP, {
        source: XPSourceType.MONTHLY_CHALLENGE,
        sourceId: challengeId,
        description: `Monthly challenge completed: ${challenge?.title}`,
        metadata: {
          type: 'monthly_challenge_completion',
          baseReward: baseXPReward,
          streakBonus,
          streak
        }
      });
      // The record of the month (the shelf in Trophies) says what its window says: the XP really
      // credited, a running multiplier too.
      progress.xpEarned = milestones.reduce(
        (sum, m) => sum + m.xpAwarded,
        creditedXp(paid?.xpGained, totalXP)
      );

      // Update star rating for this category
      // IMPORTANT: Warm-up challenges don't award stars (isWarmUp flag)
      const completionData = {
        challengeId,
        category: challenge.category,
        completionPercentage: progress.completionPercentage,
        month: challenge.startDate.substring(0, 7), // YYYY-MM format
        wasCompleted: true,
        targetValue: challenge.requirements.reduce((sum, req) => sum + req.target, 0),
        actualValue: Object.values(progress.progress).reduce((sum, val) => sum + val, 0),
        isWarmUp: challenge.generationReason === 'warm_up'
      };

      // StarRatingService switches the 1.5× multiplier on inside this call — unless
      // another multiplier runs or the cooldown is on. The window says it only when
      // it really happened now (E18, plan L-11 point 4).
      const starsStartedAt = Date.now();
      const starResult = await StarRatingService.updateStarRatingForCompletion(completionData);
      const multiplierActivated = await this.completionMultiplierSince(starsStartedAt);

      // Update streak
      await this.updateChallengeStreak(challengeId, true);

      // Save completed progress
      await this.saveProgressState(progress);

      // Archive challenge
      await this.archiveCompletedChallenge(challenge, progress);

      console.log(`✅ Monthly challenge completed: ${challenge.title} (${totalXP} XP awarded)`);

      // Calculate completion stats for modal
      const requirementsCompleted = challenge.requirements.filter(
        req => (progress.progress[req.trackingKey] || 0) >= req.target
      ).length;
      const activeDays = Array.isArray(progress.activeDays) ? progress.activeDays.length : (progress.daysActive || 0);
      const milestonesReached = progress.milestonesReached
        ? Object.values(progress.milestonesReached).filter(m => m.reached).length
        : 0;
      const monthlyStreak = streak;
      const oldStarLevel = starResult.previousStars;
      const newStarLevel = starResult.newStars;

      // Emit completion event with full MonthlyChallengeCompletionResult data
      DeviceEventEmitter.emit('monthly_challenge_completed', {
        challengeId,
        completed: true,
        xpEarned: totalXP,
        completedAt: progress.completedAt,
        celebrationLevel: progress.completionPercentage >= 100 ? 'epic' : 'milestone',
        // XP breakdown
        baseXP: baseXPReward,
        streakBonus,
        totalXPEarned: totalXP,
        milestonesNow: milestones.map(m => m.milestone),
        // Completion statistics
        completionPercentage: progress.completionPercentage,
        requirementsCompleted,
        activeDays,
        milestonesReached,
        // Star progression
        oldStarLevel,
        newStarLevel,
        starLevelChanged: oldStarLevel !== newStarLevel,
        // Streak
        monthlyStreak,
        // Next month
        nextMonthEligible: true,
        suggestedStarLevel: newStarLevel,
        // E18: the window reads these — old/newStarLevel above belong to the
        // category the star service touched, which for the third warm-up in a
        // row is NOT the challenge's (warmup_penalty).
        challenge,
        starOutcome: {
          category: starResult.category,
          previousStars: starResult.previousStars,
          newStars: starResult.newStars,
          reason: starResult.reason,
        },
        multiplierActivated,
      });

    } catch (error) {
      console.error('MonthlyProgressTracker.completeMonthlyChallenge error:', error);
    }
  }

  // ========================================
  // UTILITY & HELPER METHODS
  // ========================================

  /**
   * Calculate which week of the month a date falls into (1-5)
   */
  private static calculateWeekNumber(date: Date): number {
    try {
      const dayOfMonth = date.getDate();
      return Math.ceil(dayOfMonth / 7);
    } catch (error) {
      console.error('MonthlyProgressTracker.calculateWeekNumber error:', error);
      return 1;
    }
  }

  /**
   * Calculate weekly habit variety increment - SYNC version for real-time tracking  
   * Returns +1 only if habitId is NEW for current week, 0 if already completed
   */
  /**
   * Monday-based week bucket for a DateString (N-3.10: the user sees Monday
   * weeks in the calendar — the old day-of-month weeks 1-7/8-14/… disagreed
   * with the UI). The month component keeps the bucket challenge-fair: a week
   * straddling a month boundary restarts counting for the new month's challenge.
   */
  private static mondayWeekKey(dateString: string): string {
    const d = parseDate(dateString);
    const day = d.getDay(); // 0 = Sunday
    const monday = addDays(d, -(day === 0 ? 6 : day - 1));
    return `${dateString.substring(0, 7)}|${formatDateToString(monday as Date)}`;
  }

  private static calculateWeeklyHabitVarietyIncrement(
    habitId: string,
    direction: number,
    metadata?: Record<string, any>
  ): number {
    try {
      // Monday-based, month-aware week key (N-3.10) — state is persisted, so
      // the key must be unique across months too
      const todayString = today();
      const weekKey = this.mondayWeekKey(todayString);

      // Reset weekly cache if week changed
      if (this.currentWeekKey !== weekKey) {
        console.log(`📅 [DEBUG] Week changed from ${this.currentWeekKey} to ${weekKey} - resetting weekly habits cache`);
        this.currentWeekHabits.clear();
        this.currentWeekKey = weekKey;
        this.persistDayGuardState();
      }

      // Undo (N-3.6): deleting a completion of a habit counted this week
      // releases its uniqueness slot. Only for completions dated in the
      // current week window; if the habit was completed more than once this
      // week the release is transiently wrong and self-heals on its next
      // completion (same accepted trade-off as daily_goal_progress).
      if (direction < 0) {
        const deletedDate: string | undefined = metadata?.date;
        // Same Monday-based bucket as the positive path (N-3.10)
        const inCurrentWeek = !!deletedDate && this.mondayWeekKey(deletedDate) === weekKey;
        if (inCurrentWeek && this.currentWeekHabits.has(habitId)) {
          this.currentWeekHabits.delete(habitId);
          this.persistDayGuardState();
          console.log(`↩️ [DEBUG] Habit ${habitId} released from week ${weekKey} - returning -1`);
          return -1;
        }
        return 0;
      }
      if (direction === 0) return 0;

      // Check if habit already completed this week
      if (this.currentWeekHabits.has(habitId)) {
        console.log(`🔁 [DEBUG] Habit ${habitId} already completed this week - returning 0`);
        return 0; // Already completed this week
      }

      // New habit for this week - add to cache and return +1
      this.currentWeekHabits.add(habitId);
      this.persistDayGuardState();
      console.log(`✨ [DEBUG] NEW habit ${habitId} for week ${weekKey} - returning 1. Total unique: ${this.currentWeekHabits.size}`);
      return 1;

    } catch (error) {
      console.error('MonthlyProgressTracker.calculateWeeklyHabitVarietyIncrement error:', error);
      // Optimistic fallback - better than losing progress
      return direction > 0 ? 1 : 0;
    }
  }

  /**
   * Calculate habit streak increment - SYNC version for real-time consecutive days tracking
   * Returns +1 only for FIRST habit completion today, 0 for subsequent same-day completions
   */
  /**
   * Daily-deduplicated increment for `daily_goal_progress` (Progress Champion).
   * The template promises "X DAYS with goal progress" — only the FIRST
   * GOAL_PROGRESS event of the local day counts (+1); later events return 0.
   * Undo (negative direction) removes the day only if it was counted today.
   * Same in-memory day-guard pattern as calculateHabitStreakIncrement
   * (restart caveat shared — see monthly-challenge-fix-plan.md NÁLEZ 4).
   */
  private static calculateDailyGoalProgressIncrement(direction: number): number {
    const todayString = today();

    if (direction > 0) {
      if (this.goalProgressCountedDate === todayString) {
        return 0; // Day already counted
      }
      this.goalProgressCountedDate = todayString;
      this.persistDayGuardState();
      return 1;
    }

    if (direction < 0 && this.goalProgressCountedDate === todayString) {
      // Undo of today's (only counted) goal progress — release the day
      this.goalProgressCountedDate = '';
      this.persistDayGuardState();
      return -1;
    }

    return 0;
  }

  private static calculateHabitStreakIncrement(direction: number, metadata?: Record<string, any>): number {
    try {
      // Get current date (YYYY-MM-DD format)
      const todayString: string = today(); // LOCAL date — UTC toISOString() shifted after local evening (audit N4 class)

      // Undo (N-3.6): deleting today's completion releases today's guard.
      // Imprecise when multiple habits were completed today (the day still
      // qualifies) — self-heals on the next completion today, same accepted
      // trade-off as daily_goal_progress. Past-day deletes don't touch it.
      if (direction < 0) {
        if (this.streakCompletedToday && this.currentStreakDate === todayString
          && metadata?.date === todayString) {
          this.streakCompletedToday = false;
          this.currentStreakDays = Math.max(0, this.currentStreakDays - 1);
          this.persistDayGuardState();
          console.log(`↩️ [DEBUG] Habit streak day released (undo) - returning -1`);
          return -1;
        }
        return 0;
      }
      if (direction === 0) return 0;

      // Check if date changed since last tracking
      if (this.currentStreakDate !== todayString) {
        console.log(`📅 [DEBUG] Date changed from ${this.currentStreakDate} to ${todayString}`);

        // Calculate if today continues yesterday's streak
        const isConsecutive = this.currentStreakDate ? this.isConsecutiveDay(this.currentStreakDate, todayString) : false;

        if (isConsecutive && this.currentStreakDays > 0) {
          // Continue streak - increment by 1
          this.currentStreakDays += 1;
          console.log(`🔥 [DEBUG] Streak continues! Day ${this.currentStreakDays}`);
        } else {
          // Start new streak — stored progress must RESET to 1, not keep
          // accumulating (N-3.5: value = current consecutive streak)
          this.currentStreakDays = 1;
          this.streakResetPending = true;
          console.log(`✨ [DEBUG] New streak started! Day ${this.currentStreakDays}`);
        }

        // Update tracking state for today
        this.currentStreakDate = todayString;
        this.streakCompletedToday = true;
        this.persistDayGuardState();

        return 1; // First completion today extends/starts streak
      }

      // Same day - check if already counted
      if (this.streakCompletedToday) {
        console.log(`🔁 [DEBUG] Streak already counted today - returning 0`);
        return 0; // Already counted streak today
      }

      // The day qualifies again after an undo released it: the run grows back
      // (the undo took one off — without this an undo + redo on day 1 left
      // the run at 0 and the next day restarted it, E32)
      this.streakCompletedToday = true;
      this.currentStreakDays += 1;
      this.persistDayGuardState();
      return 1;

    } catch (error) {
      console.error('MonthlyProgressTracker.calculateHabitStreakIncrement error:', error);
      // Optimistic fallback - better than losing progress
      return direction > 0 ? 1 : 0;
    }
  }

  /**
   * Calculate journal streak increment - SYNC version with star-based entry requirements
   * Star Level determines daily journal entries needed: 1⭐=1 entry, 2⭐=2 entries, 5⭐=5 entries
   * Returns +1 only when reaching required entries for the day, 0 otherwise
   */
  private static calculateJournalStreakIncrement(
    direction: number,
    challenge?: MonthlyChallenge,
    metadata?: Record<string, any>
  ): number {
    try {
      // Get challenge star level (default to 1 if not available)
      const starLevel = challenge?.starLevel || 1;
      const requiredEntriesPerDay = starLevel; // 1⭐=1 entry, 2⭐=2 entries, 5⭐=5 entries

      // Get current date (YYYY-MM-DD format)
      const todayString: string = today(); // LOCAL date — UTC toISOString() shifted after local evening (audit N4 class)

      // Undo (N-3.6): the daily counter was already decremented in
      // updateMonthlyProgress (deletes dated today). If the count fell BELOW
      // the star requirement and today was counted, release the day —
      // precise, unlike the habit variant, because the counter is exact.
      if (direction < 0) {
        if (metadata?.date === todayString
          && this.journalStreakCompletedToday
          && this.currentJournalStreakDate === todayString
          && this.countTodayJournalEntries(todayString) < requiredEntriesPerDay) {
          this.journalStreakCompletedToday = false;
          this.currentJournalStreakDays = Math.max(0, this.currentJournalStreakDays - 1);
          this.persistDayGuardState();
          console.log(`↩️ [DEBUG] Journal streak day released (undo below ${requiredEntriesPerDay} entries) - returning -1`);
          return -1;
        }
        return 0;
      }
      if (direction === 0) return 0;

      console.log(`📝⭐ [DEBUG] Consistency Writer requires ${requiredEntriesPerDay} entries/day (${starLevel}⭐ level)`);

      // Count today's journal entries (synchronous count using transactions)
      const todayJournalCount = this.countTodayJournalEntries(todayString);
      console.log(`📝📊 [DEBUG] Today's journal entries so far: ${todayJournalCount}/${requiredEntriesPerDay}`);

      // Check if we've reached the required number of entries
      if (todayJournalCount < requiredEntriesPerDay) {
        console.log(`📝⏳ [DEBUG] Not enough entries yet (${todayJournalCount}/${requiredEntriesPerDay}) - streak not counted today`);
        return 0; // Not enough entries for star level requirement
      }

      // Check if date changed since last tracking
      if (this.currentJournalStreakDate !== todayString) {
        console.log(`📅 [DEBUG] Journal date changed from ${this.currentJournalStreakDate} to ${todayString}`);

        // Calculate if today continues yesterday's streak
        const isConsecutive = this.currentJournalStreakDate ? this.isConsecutiveDay(this.currentJournalStreakDate, todayString) : false;

        if (isConsecutive && this.currentJournalStreakDays > 0) {
          // Continue streak - increment by 1
          this.currentJournalStreakDays += 1;
          console.log(`📝🔥 [DEBUG] Journal streak continues! Day ${this.currentJournalStreakDays} (${requiredEntriesPerDay} entries achieved)`);
        } else {
          // Start new streak — stored progress must RESET to 1, not keep
          // accumulating (N-3.5: value = current consecutive streak)
          this.currentJournalStreakDays = 1;
          this.streakResetPending = true;
          console.log(`📝✨ [DEBUG] New journal streak started! Day ${this.currentJournalStreakDays} (${requiredEntriesPerDay} entries achieved)`);
        }

        // Update tracking state for today
        this.currentJournalStreakDate = todayString;
        this.journalStreakCompletedToday = true;
        this.persistDayGuardState();

        return 1; // First time reaching requirement today extends/starts streak
      }

      // Same day - check if already counted
      if (this.journalStreakCompletedToday) {
        console.log(`🔁 [DEBUG] Journal streak already counted today - returning 0`);
        return 0; // Already counted streak today
      }

      // Reaching the requirement again after an undo released the day: the
      // run grows back (E32 — see the habit variant)
      this.journalStreakCompletedToday = true;
      this.currentJournalStreakDays += 1;
      this.persistDayGuardState();
      console.log(`📝✅ [DEBUG] Reached ${requiredEntriesPerDay} entries requirement - streak +1`);
      return 1;

    } catch (error) {
      console.error('MonthlyProgressTracker.calculateJournalStreakIncrement error:', error);
      // Conservative fallback - require at least 1 entry
      return direction > 0 ? 1 : 0;
    }
  }

  /**
   * Count today's journal entries for star-based requirements (synchronous)
   */
  private static countTodayJournalEntries(todayString: string): number {
    try {
      // Reset counter if date changed
      if (this.journalCountDate !== todayString) {
        console.log(`📅 [DEBUG] Journal count date changed from ${this.journalCountDate} to ${todayString} - resetting counter`);
        this.todayJournalEntriesCount = 0;
        this.journalCountDate = todayString;
      }
      
      return this.todayJournalEntriesCount;
    } catch (error) {
      console.error('MonthlyProgressTracker.countTodayJournalEntries error:', error);
      return 0; // Conservative fallback
    }
  }

  /**
   * Increment today's journal entries counter (called on each journal entry)
   */
  private static incrementTodayJournalCount(): void {
    try {
      const todayString = today(); // LOCAL date — consistent with the streak calculators above

      // Reset counter if date changed
      if (this.journalCountDate !== todayString) {
        this.todayJournalEntriesCount = 0;
        this.journalCountDate = todayString;
      }

      this.todayJournalEntriesCount += 1;
      this.persistDayGuardState();
      console.log(`📝🔢 [DEBUG] Journal entries today: ${this.todayJournalEntriesCount}`);
    } catch (error) {
      console.error('MonthlyProgressTracker.incrementTodayJournalCount error:', error);
    }
  }

  /**
   * Decrement today's journal entries counter (deleting an entry dated today
   * releases its slot in the star-based daily requirement — N-3.6)
   */
  private static decrementTodayJournalCount(): void {
    try {
      const todayString = today();
      if (this.journalCountDate !== todayString) return; // counter belongs to another day

      this.todayJournalEntriesCount = Math.max(0, this.todayJournalEntriesCount - 1);
      this.persistDayGuardState();
      console.log(`📝🔢 [DEBUG] Journal entries today (after delete): ${this.todayJournalEntriesCount}`);
    } catch (error) {
      console.error('MonthlyProgressTracker.decrementTodayJournalCount error:', error);
    }
  }

  /**
   * Balance Expert's score (R3, E32): how evenly the user's XP comes from
   * habits, journal and goals since the challenge's first day — net (an undo
   * takes its XP back), without rewards (CHALLENGE_EXCLUDED_XP_SOURCES).
   * One balanced day is not a balanced month: until BALANCE_MIN_ACTIVE_DAYS
   * days with earned XP the challenge is "measuring" and the value stays 0
   * (no completion, no milestone). challengeMetrics.balanceScore is the scale.
   */
  private static async calculateBalanceScore(
    challenge: MonthlyChallenge,
    challengeSnapshots: DailyProgressSnapshot[]
  ): Promise<number> {
    try {
      const from = challengeFrom(challenge.startDate, challenge.createdAt);
      const todayString = today();
      const activeDays = activeDaysSince(challengeSnapshots, from, todayString);
      if (activeDays < BALANCE_MIN_ACTIVE_DAYS) {
        console.log(`⚖️ Balance still measuring: ${activeDays}/${BALANCE_MIN_ACTIVE_DAYS} active days`);
        return 0;
      }

      const { GamificationService } = require('./gamificationService');
      const transactions = await GamificationService.getTransactionsByDateRange(from, todayString);
      const score = balanceScoreOf(xpByArea(transactions || []));
      console.log(`⚖️ Balance score: ${score} (${activeDays} active days)`);
      return score;
    } catch (error) {
      console.error('MonthlyProgressTracker.calculateBalanceScore error:', error);
      return 0;
    }
  }

  /**
   * Check if two dates are consecutive (today follows yesterday)
   */
  private static isConsecutiveDay(previousDateString: string, currentDateString: string): boolean {
    try {
      if (!previousDateString) return false; // No previous date = not consecutive

      const previousDate = new Date(previousDateString);
      const currentDate = new Date(currentDateString);
      
      // Add 1 day to previous date
      const expectedNextDate = new Date(previousDate);
      expectedNextDate.setDate(expectedNextDate.getDate() + 1);
      
      // Check if current date matches expected next date
      return currentDate.toDateString() === expectedNextDate.toDateString();
      
    } catch (error) {
      console.error('MonthlyProgressTracker.isConsecutiveDay error:', error);
      return false; // Conservative fallback
    }
  }


  /**
   * Analyze daily feature usage for triple feature and perfect day detection
   */
  private static async analyzeDailyFeatureUsage(dateString: DateString): Promise<{
    usedAllThreeFeatures: boolean;
    metDailyMinimums: boolean;
  }> {
    try {
      // Net per action (E32): an undo cancels what it takes back — check +
      // uncheck a habit is no habit day (the old count took any transaction).
      const dailyTransactions = await this.getDailyXPTransactions(dateString);
      const features = dayFeatures(dailyTransactions);

      const usedAllThreeFeatures = features.habits > 0 && features.journal > 0 && features.goals > 0;

      // Daily minimums (1+ habits, 3+ journal entries) - goals optional for perfect day.
      // Bonus habit completions count too (N-3.15b, 2026-07-19).
      const metDailyMinimums = features.habits >= 1 && features.journal >= 3;

      return {
        usedAllThreeFeatures,
        metDailyMinimums
      };
    } catch (error) {
      console.error('MonthlyProgressTracker.analyzeDailyFeatureUsage error:', error);
      return {
        usedAllThreeFeatures: false,
        metDailyMinimums: false
      };
    }
  }

  /**
   * Calculate total XP earned on a specific date from all transactions
   */
  private static async calculateTotalXPForDate(dateString: DateString): Promise<number> {
    try {
      const transactions = await this.getDailyXPTransactions(dateString);

      // Net sum with a floor of 0 (N-3.14): undo transactions are negative.
      // Without rewards for having earned (E32 — CHALLENGE_EXCLUDED_XP_SOURCES):
      // XP Champion counted its own milestone XP and trophies.
      const totalXP = earnedXP(transactions);

      console.log(`🔍 [DEBUG] Total XP for ${dateString}: ${totalXP} (from ${transactions.length} transactions)`);

      return totalXP;
    } catch (error) {
      console.error('MonthlyProgressTracker.calculateTotalXPForDate error:', error);
      return 0; // Fallback to 0 XP
    }
  }

  /**
   * Get daily XP transactions for analysis - fully integrated with GamificationService
   */
  private static async getDailyXPTransactions(dateString: DateString): Promise<any[]> {
    try {
      // Import GamificationService using require for Jest compatibility
      const { GamificationService } = require('./gamificationService');
      
      // Get all XP transactions for the specific date
      const transactions = await GamificationService.getTransactionsByDateRange(dateString, dateString);
      
      if (!transactions || transactions.length === 0) {
        return [];
      }
      
      // Return transactions with all necessary properties for analysis
      return transactions.map((transaction: any) => ({
        id: transaction.id,
        amount: transaction.amount,
        source: transaction.source,
        sourceId: transaction.sourceId,
        description: transaction.description,
        date: transaction.date,
        timestamp: transaction.createdAt?.getTime() || Date.now(),
        metadata: {}
      }));
    } catch (error) {
      console.error('MonthlyProgressTracker.getDailyXPTransactions error:', error);
      return [];
    }
  }

  // ========================================
  // STORAGE & PERSISTENCE HELPER METHODS
  // ========================================

  /**
   * Load all snapshots with caching for performance
   */
  private static async getAllSnapshots(): Promise<DailyProgressSnapshot[]> {
    try {
      // Check cache first
      if (this.snapshotsCache && Date.now() - this.snapshotsCache.timestamp < this.SNAPSHOTS_CACHE_TTL) {
        return this.snapshotsCache.data;
      }

      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        // Get snapshots for all active challenges
        const challenges = await this.storage.getActiveChallenges();
        const allSnapshots: DailyProgressSnapshot[] = [];
        for (const challenge of challenges) {
          const snapshots = await this.storage.getDailySnapshots(challenge.id);
          allSnapshots.push(...snapshots);
        }

        // Update cache
        this.snapshotsCache = {
          data: allSnapshots,
          timestamp: Date.now()
        };

        return allSnapshots;
      }

      // Fallback to AsyncStorage
      const stored = await AsyncStorage.getItem(this.STORAGE_KEYS.DAILY_SNAPSHOTS);
      const allSnapshots: DailyProgressSnapshot[] = stored ? JSON.parse(stored) : [];

      // Update cache
      this.snapshotsCache = {
        data: allSnapshots,
        timestamp: Date.now()
      };

      return allSnapshots;
    } catch (error) {
      console.error('MonthlyProgressTracker.getAllSnapshots error:', error);
      return [];
    }
  }

  /**
   * The daily snapshots of one challenge inside its own month — the calendar of
   * the challenge detail (E17). Same source as the old MonthlyProgressCalendar;
   * the date range keeps a neighbouring month's day out (e.g. October 31 in a
   * November challenge).
   *
   * SQLite reads the challenge's own rows: getAllSnapshots() covers only ACTIVE
   * challenges, so a finished challenge's calendar would come back empty.
   */
  public static async getChallengeSnapshots(
    challenge: Pick<MonthlyChallenge, 'id' | 'startDate' | 'endDate'>
  ): Promise<DailyProgressSnapshot[]> {
    try {
      const all =
        FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage
          ? await this.storage.getDailySnapshots(challenge.id)
          : await this.getAllSnapshots();
      return this.withinChallenge(all, challenge);
    } catch (error) {
      console.error('MonthlyProgressTracker.getChallengeSnapshots error:', error);
      return [];
    }
  }

  private static withinChallenge(
    all: DailyProgressSnapshot[],
    challenge: Pick<MonthlyChallenge, 'id' | 'startDate' | 'endDate'>
  ): DailyProgressSnapshot[] {
    return all.filter(
      s =>
        s.challengeId === challenge.id &&
        s.date >= challenge.startDate &&
        s.date <= challenge.endDate
    );
  }

  /**
   * Get daily snapshot from storage (from centralized array with caching)
   */
  private static async getDailySnapshot(challengeId: string, date: DateString): Promise<DailyProgressSnapshot | null> {
    try {
      const allSnapshots = await this.getAllSnapshots();
      
      // Find specific snapshot
      const snapshot = allSnapshots.find(s => 
        s.challengeId === challengeId && s.date === date
      );
      
      return snapshot || null;
    } catch (error) {
      console.error('MonthlyProgressTracker.getDailySnapshot error:', error);
      return null;
    }
  }

  /**
   * Save daily snapshot to storage (centralized array strategy with cache invalidation)
   */
  private static async saveDailySnapshot(snapshot: DailyProgressSnapshot): Promise<void> {
    try {
      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        await this.storage.saveDailySnapshot(snapshot);
        // CRITICAL: Invalidate cache after write
        this.snapshotsCache = null;
        return;
      }

      // Fallback to AsyncStorage
      const allSnapshots = await this.getAllSnapshots();

      // Find and update existing snapshot or add new one
      const existingIndex = allSnapshots.findIndex(s =>
        s.challengeId === snapshot.challengeId && s.date === snapshot.date
      );

      if (existingIndex >= 0) {
        // Update existing snapshot
        allSnapshots[existingIndex] = snapshot;
      } else {
        // Add new snapshot
        allSnapshots.push(snapshot);
      }

      // Save all snapshots back to storage
      await AsyncStorage.setItem(this.STORAGE_KEYS.DAILY_SNAPSHOTS, JSON.stringify(allSnapshots));

      // CRITICAL: Invalidate cache after write to ensure consistency
      this.snapshotsCache = null;
      
    } catch (error) {
      console.error('MonthlyProgressTracker.saveDailySnapshot error:', error);
      throw error;
    }
  }

  // ========================================
  // INTEGRATION METHODS - FULLY IMPLEMENTED
  // ========================================

  /**
   * Get requirements for a challenge - fully integrated with MonthlyChallengeService
   */
  private static async getRequirementsForChallenge(challengeId: string): Promise<MonthlyChallengeRequirement[]> {
    try {
      // Get the challenge object which contains requirements
      const challenge = await this.getChallengeById(challengeId);
      
      if (!challenge) {
        console.warn(`Challenge ${challengeId} not found, cannot retrieve requirements`);
        return [];
      }
      
      // Return the requirements array from the challenge
      return challenge.requirements || [];
    } catch (error) {
      console.error('MonthlyProgressTracker.getRequirementsForChallenge error:', error);
      return [];
    }
  }

  /**
   * Get challenge by ID - fully integrated with MonthlyChallengeService
   */
  private static async getChallengeById(challengeId: string): Promise<MonthlyChallenge | null> {
    try {
      // Import MonthlyChallengeService using require for Jest compatibility
      const { MonthlyChallengeService } = require('./monthlyChallengeService');
      
      // First try to get current challenge
      const currentChallenge = await MonthlyChallengeService.getCurrentChallenge();
      if (currentChallenge && currentChallenge.id === challengeId) {
        return currentChallenge;
      }
      
      // If not current challenge, search through recent challenges
      // Extract month from challengeId if possible or use current month
      const currentMonth = today().substring(0, 7); // YYYY-MM
      const challengeForMonth = await MonthlyChallengeService.getChallengeForMonth(currentMonth);
      
      if (challengeForMonth && challengeForMonth.id === challengeId) {
        return challengeForMonth;
      }
      
      // Try previous month as fallback
      const lastMonth = new Date();
      lastMonth.setMonth(lastMonth.getMonth() - 1);
      const lastMonthString = formatDateToString(lastMonth).substring(0, 7);
      const lastMonthChallenge = await MonthlyChallengeService.getChallengeForMonth(lastMonthString);
      
      if (lastMonthChallenge && lastMonthChallenge.id === challengeId) {
        return lastMonthChallenge;
      }
      
      console.warn(`Challenge with ID ${challengeId} not found`);
      return null;
    } catch (error) {
      console.error('MonthlyProgressTracker.getChallengeById error:', error);
      return null;
    }
  }

  /**
   * Weekly breakdown operations - fully implemented
   */
  
  /**
   * Get weekly breakdown data from storage
   */
  private static async getWeeklyBreakdown(challengeId: string, weekNumber: number): Promise<WeeklyBreakdown | null> {
    try {
      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        const breakdowns = await this.storage.getWeeklyBreakdowns(challengeId);
        return breakdowns.find(b => b.weekNumber === weekNumber) || null;
      }

      // Fallback to AsyncStorage
      const key = `${this.STORAGE_KEYS.WEEKLY_BREAKDOWN}_${challengeId}_week${weekNumber}`;
      const stored = await AsyncStorage.getItem(key);

      if (!stored) return null;

      return JSON.parse(stored) as WeeklyBreakdown;
    } catch (error) {
      console.error('MonthlyProgressTracker.getWeeklyBreakdown error:', error);
      return null;
    }
  }
  
  /**
   * Initialize weekly breakdown for a new week
   */
  private static async initializeWeeklyBreakdown(challengeId: string, weekNumber: number): Promise<WeeklyBreakdown> {
    try {
      const challenge = await this.getChallengeById(challengeId);
      if (!challenge) {
        throw new Error(`Challenge ${challengeId} not found for weekly breakdown initialization`);
      }
      
      // Calculate week date range
      const startDate = parseDate(challenge.startDate);
      const weekStartDay = (weekNumber - 1) * 7 + 1;
      const weekStart = addDays(startDate, weekStartDay - 1) as Date;
      const weekEnd = addDays(weekStart, 6) as Date;
      
      // Initialize empty weekly breakdown
      const breakdown: WeeklyBreakdown = {
        challengeId,
        weekNumber: weekNumber as 1 | 2 | 3 | 4 | 5,
        startDate: formatDateToString(weekStart),
        endDate: formatDateToString(weekEnd),
        weeklyProgress: {},
        weeklyTarget: {},
        completionPercentage: 0,
        daysActive: 0,
        perfectDays: 0,
        bestDay: null,
        isCurrentWeek: this.calculateWeekNumber(new Date()) === weekNumber,
        isCompleted: false
      };
      
      // Initialize progress tracking for each requirement
      for (const requirement of challenge.requirements) {
        breakdown.weeklyProgress[requirement.trackingKey] = 0;
        breakdown.weeklyTarget[requirement.trackingKey] = Math.ceil(requirement.target / 4); // Rough weekly target
      }
      
      // Note: Don't save here - let updateWeeklyBreakdown save after updating progress
      return breakdown;
    } catch (error) {
      console.error('MonthlyProgressTracker.initializeWeeklyBreakdown error:', error);
      throw error;
    }
  }
  
  /**
   * Get all daily snapshots for a specific week (optimized - single array load)
   */
  private static async getWeeklySnapshots(challengeId: string, weekNumber: number): Promise<DailyProgressSnapshot[]> {
    try {
      const challenge = await this.getChallengeById(challengeId);
      if (!challenge) return [];
      
      // Calculate week date range
      const startDate = parseDate(challenge.startDate);
      const weekStartDay = (weekNumber - 1) * 7 + 1;
      const weekStart = addDays(startDate, weekStartDay - 1) as Date;
      const weekEnd = addDays(weekStart, 6) as Date;
      
      // Load ALL snapshots ONCE (using cached method for better performance)
      const allSnapshots = await this.getAllSnapshots();
      
      // Filter snapshots for this challenge and week
      const weekSnapshots = allSnapshots.filter(snapshot => {
        if (snapshot.challengeId !== challengeId || snapshot.weekNumber !== weekNumber) {
          return false;
        }
        
        // Double-check date is within week range
        const snapshotDate = parseDate(snapshot.date);
        return snapshotDate >= weekStart && snapshotDate <= weekEnd;
      });
      
      return weekSnapshots.sort((a, b) => a.date.localeCompare(b.date));
    } catch (error) {
      console.error('MonthlyProgressTracker.getWeeklySnapshots error:', error);
      return [];
    }
  }
  
  /**
   * Calculate weekly completion percentage based on weekly targets
   */
  private static calculateWeeklyCompletionPercentage(breakdown: WeeklyBreakdown): number {
    try {
      if (Object.keys(breakdown.weeklyTarget).length === 0) return 0;
      
      let totalWeight = 0;
      let completedWeight = 0;
      
      for (const [trackingKey, target] of Object.entries(breakdown.weeklyTarget)) {
        const progress = breakdown.weeklyProgress[trackingKey] || 0;
        const completionRatio = Math.min(progress / target, 1);
        
        totalWeight += 1;
        completedWeight += completionRatio;
      }
      
      return Math.round((completedWeight / totalWeight) * 100);
    } catch (error) {
      console.error('MonthlyProgressTracker.calculateWeeklyCompletionPercentage error:', error);
      return 0;
    }
  }
  
  /**
   * Calculate weekly consistency across all weeks
   */
  private static async calculateWeeklyConsistency(challengeId: string): Promise<number> {
    try {
      const challenge = await this.getChallengeById(challengeId);
      if (!challenge) return 0;
      
      // Get number of weeks in the month
      const totalWeeks = this.isMonthWith31Days(challenge.startDate) ? 5 : 4;
      let consistentWeeks = 0;
      
      // Check each week for consistency (>50% completion)
      for (let week = 1; week <= totalWeeks; week++) {
        const breakdown = await this.getWeeklyBreakdown(challengeId, week);
        if (breakdown && breakdown.completionPercentage >= 50) {
          consistentWeeks++;
        }
      }
      
      return Math.round((consistentWeeks / totalWeeks) * 100) / 100;
    } catch (error) {
      console.error('MonthlyProgressTracker.calculateWeeklyConsistency error:', error);
      return 0;
    }
  }
  
  /**
   * Get best week performance from progress data
   */
  private static getBestWeekPerformance(progress: MonthlyChallengeProgress): number {
    try {
      const weeks = ['week1', 'week2', 'week3', 'week4', 'week5'] as const;
      let bestPerformance = 0;
      
      for (const weekKey of weeks) {
        const weekData = progress.weeklyProgress[weekKey];
        if (weekData && Object.keys(weekData).length > 0) {
          // Calculate week performance based on progress values
          const weekTotal = Object.values(weekData).reduce((sum, val) => sum + val, 0);
          if (weekTotal > bestPerformance) {
            bestPerformance = weekTotal;
          }
        }
      }
      
      return bestPerformance;
    } catch (error) {
      console.error('MonthlyProgressTracker.getBestWeekPerformance error:', error);
      return 0;
    }
  }
  
  /**
   * Save weekly breakdown to storage
   */
  private static async saveWeeklyBreakdown(breakdown: WeeklyBreakdown): Promise<void> {
    try {
      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        await this.storage.saveWeeklyBreakdown(breakdown.challengeId, breakdown);
        return;
      }

      // Fallback to AsyncStorage
      const key = `${this.STORAGE_KEYS.WEEKLY_BREAKDOWN}_${breakdown.challengeId}_week${breakdown.weekNumber}`;
      await AsyncStorage.setItem(key, JSON.stringify(breakdown));
    } catch (error) {
      console.error('MonthlyProgressTracker.saveWeeklyBreakdown error:', error);
      throw error;
    }
  }
  
  /**
   * Update challenge streak data
   */
  private static async updateChallengeStreak(challengeId: string, completed: boolean): Promise<void> {
    try {
      const challenge = await this.getChallengeById(challengeId);
      if (!challenge) return;
      
      // Update monthly streak through GamificationService
      await GamificationService.updateMonthlyStreak(
        challenge.category,
        completed,
        challenge.starLevel
      );
      
      console.log(`📈 Challenge streak updated: ${challengeId}, completed: ${completed}`);
    } catch (error) {
      console.error('MonthlyProgressTracker.updateChallengeStreak error:', error);
      // Don't throw - streak updates are not critical for core functionality
    }
  }
  
  /**
   * Archive completed challenge for historical reference
   */
  private static async archiveCompletedChallenge(
    challenge: MonthlyChallenge,
    progress: MonthlyChallengeProgress
  ): Promise<void> {
    try {
      // Import MonthlyChallengeService using require for Jest compatibility
      const { MonthlyChallengeService } = require('./monthlyChallengeService');
      // Pass the real final stats so the history row is accurate (N-3.17)
      await MonthlyChallengeService.archiveCompletedChallenge(challenge.id, {
        status: 'completed',
        completionPercentage: progress.completionPercentage,
        xpEarned: progress.xpEarned || 0,
      });

      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        // SQLite archival is handled by MonthlyChallengeService.archiveCompletedChallenge
        // No additional storage needed here
        console.log(`🗃️ Challenge archived to SQLite: ${challenge.title}`);
        return;
      }

      // Fallback to AsyncStorage
      const archiveData = {
        challenge,
        progress,
        archivedAt: new Date(),
        completionStatus: 'completed',
        finalStats: {
          completionPercentage: progress.completionPercentage,
          daysActive: progress.daysActive,
          xpEarned: progress.xpEarned,
          streakAtCompletion: progress.currentStreak,
          weeklyConsistency: progress.weeklyConsistency
        }
      };

      // Save to archive storage
      const archiveKey = `monthly_challenge_archive_${challenge.id}`;
      await AsyncStorage.setItem(archiveKey, JSON.stringify(archiveData));

      console.log(`🗃️ Challenge archived to AsyncStorage: ${challenge.title}`);
    } catch (error) {
      console.error('MonthlyProgressTracker.archiveCompletedChallenge error:', error);
      // Don't throw - archival is not critical for core functionality
    }
  }
}