/**
 * SQLite Challenge Storage
 *
 * Manages monthly challenges data in SQLite database
 * Replaces AsyncStorage for challenge operations
 */

import * as SQLite from 'expo-sqlite';
import { getDatabase } from '../database/init';
import type {
  MonthlyChallenge,
  MonthlyChallengeRequirement,
  ChallengeLifecycleState,
  UserChallengeRatings
} from '../../types/gamification';
import type { DailyProgressSnapshot, WeeklyBreakdown } from '../monthlyProgressTracker';
import type { StoredMonth } from '../monthShelf';
import { WARM_UP_BASE_XP } from '../../constants/gamification';

// Type alias for backward compatibility
type ChallengeLifecycleStatus = any;
type WeeklyProgressData = WeeklyBreakdown;

/**
 * Why a stored challenge was made. Rows saved before 2026-12-07 do not carry the
 * reason; a warm-up is then known by its fixed reward (1★, WARM_UP_BASE_XP —
 * no full challenge pays that).
 */
export function storedGenerationReason(
  generationContext: { generationReason?: MonthlyChallenge['generationReason'] },
  row: { base_xp_reward: number; star_level: number }
): MonthlyChallenge['generationReason'] {
  if (generationContext.generationReason) return generationContext.generationReason;
  return row.base_xp_reward === WARM_UP_BASE_XP && row.star_level === 1 ? 'warm_up' : 'scheduled';
}

// ========================================
// STORAGE INTERFACE
// ========================================

export interface SQLiteChallengeStorageInterface {
  // Active Challenges
  getActiveChallenges(): Promise<MonthlyChallenge[]>;
  saveActiveChallenge(challenge: MonthlyChallenge): Promise<void>;
  updateChallengeProgress(challengeId: string, progress: number): Promise<void>;
  updateChallengeStatus(challengeId: string, status: string): Promise<void>;
  deleteChallenge(challengeId: string): Promise<void>;

  // Requirements
  getRequirements(challengeId: string): Promise<MonthlyChallengeRequirement[]>;
  updateRequirement(challengeId: string, requirement: MonthlyChallengeRequirement): Promise<void>;

  // Daily Snapshots
  saveDailySnapshot(snapshot: DailyProgressSnapshot): Promise<void>;
  getDailySnapshots(challengeId: string): Promise<DailyProgressSnapshot[]>;
  getSnapshotForDate(challengeId: string, date: string): Promise<DailyProgressSnapshot | null>;

  // Weekly Breakdowns
  saveWeeklyBreakdown(challengeId: string, breakdown: WeeklyProgressData): Promise<void>;
  getWeeklyBreakdowns(challengeId: string): Promise<WeeklyProgressData[]>;

  // Lifecycle State
  getLifecycleState(month: string): Promise<ChallengeLifecycleStatus | null>;
  saveLifecycleState(month: string, state: ChallengeLifecycleStatus): Promise<void>;

  // User Ratings
  getUserRatings(): Promise<UserChallengeRatings>;
  updateRating(templateId: string, rating: any): Promise<void>;

  // History
  archiveChallenge(challenge: MonthlyChallenge): Promise<void>;
  getChallengeHistory(limit?: number): Promise<MonthlyChallenge[]>;
  getMonthResults(limit?: number): Promise<{ month: string; status: string }[]>;
  getMonths(limit?: number): Promise<StoredMonth[]>;
}

// ========================================
// SQLITE IMPLEMENTATION
// ========================================

class SQLiteChallengeStorage implements SQLiteChallengeStorageInterface {
  private get db(): SQLite.SQLiteDatabase {
    return getDatabase();
  }

  // ========================================
  // ACTIVE CHALLENGES
  // ========================================

  async getActiveChallenges(): Promise<MonthlyChallenge[]> {
    console.log('🔍 [SQLite] Querying active challenges...');

    // First check what's in the table
    const allRows = await this.db.getAllAsync<any>('SELECT id, month, status, title FROM monthly_challenges');
    console.log(`📊 [SQLite] Total challenges in DB: ${allRows.length}`, allRows);

    const rows = await this.db.getAllAsync<any>(
      `SELECT
        c.*,
        json_group_array(
          json_object(
            'id', r.id,
            'type', r.requirement_type,
            'description', r.description,
            'trackingKey', r.tracking_key,
            'targetValue', r.target_value,
            'currentValue', r.current_value,
            'progressPercentage', r.progress_percentage,
            'weeklyTarget', r.weekly_target,
            'dailyTarget', r.daily_target,
            'progressMilestones', json(r.milestones),
            'milestoneStatuses', json(r.milestone_statuses)
          )
        ) as requirements_json
      FROM monthly_challenges c
      LEFT JOIN challenge_requirements r ON c.id = r.challenge_id
      WHERE c.status = 'active'
      GROUP BY c.id
      ORDER BY c.created_at DESC`
    );

    console.log(`✅ [SQLite] Found ${rows.length} active challenges`);
    return rows.map(row => this.rowToChallengeWithRequirements(row));
  }

  async saveActiveChallenge(challenge: MonthlyChallenge): Promise<void> {
    await this.db.execAsync('BEGIN TRANSACTION');

    try {
      // Map isActive to status for backward compatibility
      const status = (challenge as any).status || (challenge.isActive ? 'active' : 'completed');
      const month = (challenge as any).month || challenge.userBaselineSnapshot?.month || new Date().toISOString().substring(0, 7);

      console.log('💾 [SQLite] Saving challenge:', {
        id: challenge.id,
        month,
        status,
        isActive: challenge.isActive,
        title: challenge.title,
        category: challenge.category
      });

      // Insert/update challenge
      await this.db.runAsync(
        `INSERT OR REPLACE INTO monthly_challenges (
          id, month, category, template_id, title, description,
          star_level, base_xp_reward, status, progress,
          created_at, completed_at, expired_at, updated_at,
          generation_context, bonus_conditions, tags
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          challenge.id,
          month,
          challenge.category,
          challenge.templateId || (challenge as any).metadata?.templateId || challenge.id,
          challenge.title,
          challenge.description,
          challenge.starLevel,
          challenge.baseXPReward,
          status,
          (challenge as any).progress || 0,
          new Date(challenge.createdAt).getTime(),
          (challenge as any).completedAt ? new Date((challenge as any).completedAt).getTime() : null,
          (challenge as any).expiredAt ? new Date((challenge as any).expiredAt).getTime() : null,
          Date.now(),
          // The generation reason rides in the context JSON (no column of its own):
          // without it a warm-up came back as 'scheduled' — no warm-up title and
          // the star rules of a full challenge (D-13, 2026-12-07).
          JSON.stringify({
            ...((challenge as any).metadata?.generationContext || challenge.userBaselineSnapshot || {}),
            generationReason: challenge.generationReason,
            // Depth Explorer's length bar, frozen when the challenge is made
            // (R2, E32) — rides in the context too (no column of its own)
            ...(() => {
              const deep = challenge.requirements.find(r => r.minEntryLength !== undefined);
              return deep ? { minEntryLength: deep.minEntryLength } : {};
            })(),
          }),
          JSON.stringify((challenge as any).bonusXPConditions || []),
          JSON.stringify((challenge as any).tags || [])
        ]
      );

      // Insert/update requirements
      for (const req of challenge.requirements || []) {
        // Map target to target_value for backward compatibility
        const targetValue = (req as any).targetValue || req.target || 0;
        const currentValue = (req as any).currentValue || 0;

        await this.db.runAsync(
          `INSERT OR REPLACE INTO challenge_requirements (
            id, challenge_id, requirement_type, description,
            tracking_key, target_value, current_value,
            progress_percentage, weekly_target, daily_target,
            milestones, milestone_statuses, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            `${challenge.id}_${req.trackingKey}`,
            challenge.id,
            req.type,
            req.description,
            req.trackingKey,
            targetValue,
            currentValue,
            Math.round((currentValue / Math.max(1, targetValue)) * 100),
            req.weeklyTarget || null,
            req.dailyTarget || null,
            JSON.stringify(req.progressMilestones || [0.25, 0.50, 0.75]),
            JSON.stringify((req as any).milestoneStatuses || [false, false, false]),
            Date.now()
          ]
        );
      }

      await this.db.execAsync('COMMIT');
      console.log('✅ [SQLite] Challenge saved successfully:', challenge.id);
    } catch (error) {
      await this.db.execAsync('ROLLBACK');
      console.error('❌ [SQLite] Failed to save challenge:', error);
      throw error;
    }
  }

  async updateChallengeProgress(challengeId: string, progress: number): Promise<void> {
    await this.db.runAsync(
      `UPDATE monthly_challenges
       SET progress = ?, updated_at = ?
       WHERE id = ?`,
      [progress, Date.now(), challengeId]
    );
  }

  async updateChallengeStatus(challengeId: string, status: string): Promise<void> {
    await this.db.runAsync(
      `UPDATE monthly_challenges
       SET status = ?, updated_at = ?
       WHERE id = ?`,
      [status, Date.now(), challengeId]
    );
  }

  async deleteChallenge(challengeId: string): Promise<void> {
    // CASCADE will auto-delete requirements, snapshots, weekly breakdowns
    await this.db.runAsync(
      'DELETE FROM monthly_challenges WHERE id = ?',
      [challengeId]
    );
  }

  // ========================================
  // REQUIREMENTS
  // ========================================

  async getRequirements(challengeId: string): Promise<MonthlyChallengeRequirement[]> {
    const rows = await this.db.getAllAsync<any>(
      'SELECT * FROM challenge_requirements WHERE challenge_id = ? ORDER BY id',
      [challengeId]
    );

    return rows.map(row => this.rowToRequirement(row));
  }

  async updateRequirement(challengeId: string, requirement: MonthlyChallengeRequirement): Promise<void> {
    const req = requirement as any;
    await this.db.runAsync(
      `UPDATE challenge_requirements
       SET current_value = ?,
           progress_percentage = ?,
           milestone_statuses = ?,
           updated_at = ?
       WHERE challenge_id = ? AND tracking_key = ?`,
      [
        req.currentValue || 0,
        Math.round(((req.currentValue || 0) / (req.targetValue || requirement.target || 1)) * 100),
        JSON.stringify(req.milestoneStatuses || [false, false, false]),
        Date.now(),
        challengeId,
        requirement.trackingKey
      ]
    );
  }

  // ========================================
  // DAILY SNAPSHOTS
  // ========================================

  async saveDailySnapshot(snapshot: DailyProgressSnapshot): Promise<void> {
    // Extract counts from dailyContributions based on ALL possible tracking keys
    const habitsCompleted = snapshot.dailyContributions['scheduled_habit_completions'] ||
                           snapshot.dailyContributions['habit_variety'] ||
                           snapshot.dailyContributions['habit_streak_days'] || 0;
    const journalEntries = snapshot.dailyContributions['daily_journal_entries'] ||
                          snapshot.dailyContributions['daily_journal_streak'] || 0;
    // CRITICAL FIX: Include 'daily_goal_progress' which is the actual tracking key used
    const goalProgress = snapshot.dailyContributions['daily_goal_progress'] ||
                        snapshot.dailyContributions['goal_completions'] ||
                        snapshot.dailyContributions['goal_progress_updates'] || 0;

    // Also save the full dailyContributions as JSON for accurate reconstruction
    const dailyContributionsJson = JSON.stringify(snapshot.dailyContributions || {});

    await this.db.runAsync(
      `INSERT OR REPLACE INTO challenge_daily_snapshots (
        id, challenge_id, date,
        habits_completed, journal_entries, goal_progress_updates,
        xp_earned_today, balance_score, calculated_at, daily_contributions,
        is_triple_day, is_perfect_day
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `${snapshot.challengeId}_${snapshot.date}`,
        snapshot.challengeId,
        snapshot.date,
        habitsCompleted,
        journalEntries,
        goalProgress,
        snapshot.xpEarnedToday || 0,
        0, // balance_score - calculated separately if needed
        snapshot.timestamp ? new Date(snapshot.timestamp).getTime() : Date.now(),
        dailyContributionsJson,
        snapshot.isTripleFeatureDay ? 1 : 0,
        snapshot.isPerfectDay ? 1 : 0,
      ]
    );
  }

  async getDailySnapshots(challengeId: string): Promise<DailyProgressSnapshot[]> {
    const rows = await this.db.getAllAsync<any>(
      'SELECT * FROM challenge_daily_snapshots WHERE challenge_id = ? ORDER BY date ASC',
      [challengeId]
    );

    return rows.map(row => this.rowToSnapshot(row));
  }

  async getSnapshotForDate(challengeId: string, date: string): Promise<DailyProgressSnapshot | null> {
    const row = await this.db.getFirstAsync<any>(
      'SELECT * FROM challenge_daily_snapshots WHERE challenge_id = ? AND date = ?',
      [challengeId, date]
    );

    return row ? this.rowToSnapshot(row) : null;
  }

  // ========================================
  // WEEKLY BREAKDOWNS
  // ========================================

  async saveWeeklyBreakdown(challengeId: string, breakdown: WeeklyProgressData): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO challenge_weekly_breakdown (
        id, challenge_id, week_number, start_date, end_date,
        progress, target_achieved, days_active, contributions, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `${challengeId}_week${breakdown.weekNumber}`,
        challengeId,
        breakdown.weekNumber,
        breakdown.startDate,
        breakdown.endDate,
        breakdown.completionPercentage || 0,
        breakdown.isCompleted ? 1 : 0,
        breakdown.daysActive || 0,
        JSON.stringify(breakdown.weeklyProgress || {}),
        Date.now()
      ]
    );
  }

  async getWeeklyBreakdowns(challengeId: string): Promise<WeeklyProgressData[]> {
    const rows = await this.db.getAllAsync<any>(
      'SELECT * FROM challenge_weekly_breakdown WHERE challenge_id = ? ORDER BY week_number ASC',
      [challengeId]
    );

    return rows.map(row => this.rowToWeeklyBreakdown(row));
  }

  // ========================================
  // LIFECYCLE STATE
  // ========================================

  async getLifecycleState(month: string): Promise<ChallengeLifecycleStatus | null> {
    const row = await this.db.getFirstAsync<any>(
      'SELECT * FROM challenge_lifecycle_state WHERE month = ?',
      [month]
    );

    if (!row) return null;

    // Get current challenge if exists
    let currentChallenge = null;
    if (row.current_challenge_id) {
      const challengeRows = await this.db.getAllAsync<any>(
        `SELECT c.*,
          json_group_array(
            json_object(
              'trackingKey', r.tracking_key,
              'currentValue', r.current_value,
              'targetValue', r.target_value
            )
          ) as requirements_json
        FROM monthly_challenges c
        LEFT JOIN challenge_requirements r ON c.id = r.challenge_id
        WHERE c.id = ?
        GROUP BY c.id`,
        [row.current_challenge_id]
      );

      if (challengeRows.length > 0) {
        currentChallenge = this.rowToChallengeWithRequirements(challengeRows[0]);
      }
    }

    // Parse persisted metrics; fall back to a fully-populated default object
    // so callers can rely on metrics.systemHealth etc. (rows saved before the
    // metrics column existed have NULL here).
    const defaultMetrics = {
      totalGenerations: 0,
      successfulGenerations: 0,
      averageGenerationTime: 0,
      lastBackgroundCheck: new Date(),
      systemHealth: 'healthy' as const,
    };
    let metrics = defaultMetrics;
    if (row.metrics) {
      const parsed = JSON.parse(row.metrics);
      metrics = {
        ...defaultMetrics,
        ...parsed,
        // Revive Date (JSON.stringify stores it as an ISO string)
        lastBackgroundCheck: parsed.lastBackgroundCheck
          ? new Date(parsed.lastBackgroundCheck)
          : new Date(),
      };
    }

    return {
      currentState: row.current_state,
      currentChallenge: currentChallenge,
      previewChallenge: null, // TODO: Implement preview loading if needed
      lastStateChange: new Date(row.last_state_change),
      stateHistory: JSON.parse(row.state_history || '[]'),
      pendingActions: JSON.parse(row.pending_actions || '[]'),
      errors: JSON.parse(row.error_log || '[]'),
      metrics
    };
  }

  async saveLifecycleState(month: string, state: ChallengeLifecycleStatus): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO challenge_lifecycle_state (
        month, current_state, current_challenge_id, preview_challenge_id,
        last_state_change, pending_actions, state_history, error_log, metrics, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        month,
        state.currentState,
        state.currentChallenge?.id || null,
        state.previewChallenge?.previewChallenge?.id || null,
        new Date(state.lastStateChange).getTime(),
        JSON.stringify(state.pendingActions || []),
        JSON.stringify(state.stateHistory || []),
        JSON.stringify(state.errors || []),
        JSON.stringify(state.metrics || {}),
        Date.now()
      ]
    );
  }

  // ========================================
  // USER RATINGS
  // ========================================

  async getUserRatings(): Promise<UserChallengeRatings> {
    const rows = await this.db.getAllAsync<any>(
      'SELECT * FROM user_challenge_ratings'
    );

    // Note: This method seems misnamed - it returns template ratings, not star ratings
    // Using 'any' to match dynamic template_id keys
    const ratings: any = {};

    for (const row of rows) {
      ratings[row.template_id] = {
        timesGenerated: row.times_generated,
        timesCompleted: row.times_completed,
        averageCompletionRate: row.average_completion_rate,
        lastGenerated: row.last_generated,
        userPreference: row.user_preference || 'neutral'
      };
    }

    return ratings as UserChallengeRatings;
  }

  async updateRating(templateId: string, rating: any): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO user_challenge_ratings (
        template_id, times_generated, times_completed,
        average_completion_rate, last_generated, user_preference, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        templateId,
        rating.timesGenerated,
        rating.timesCompleted,
        rating.averageCompletionRate,
        rating.lastGenerated,
        rating.userPreference || 'neutral',
        Date.now()
      ]
    );
  }

  // ========================================
  // HISTORY
  // ========================================

  async archiveChallenge(challenge: MonthlyChallenge): Promise<void> {
    // Extract runtime properties that exist in DB but not in TypeScript interface
    const challengeAny = challenge as any;
    const month = challengeAny.month || challenge.userBaselineSnapshot?.month || challenge.startDate.substring(0, 7);
    const status = challengeAny.status || (challenge.isActive ? 'active' : 'completed');
    const progress = challengeAny.progress || 0;
    const xpAwarded = challengeAny.xpAwarded || 0;
    const templateId = challenge.templateId || challengeAny.metadata?.templateId || '';

    // INSERT OR REPLACE (N-3.17): the generation-time history row (stale
    // 'active'/0 stats) must be overwritten by the month-end archive with the
    // real final stats — a plain INSERT hit the history_<id> primary key
    await this.db.runAsync(
      `INSERT OR REPLACE INTO challenge_history (
        id, challenge_id, month, template_id, final_status,
        completion_rate, xp_earned, completed_at, archived_at, summary
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `history_${challenge.id}`,
        challenge.id,
        month,
        templateId,
        status,
        progress,
        xpAwarded,
        challengeAny.completedAt ? new Date(challengeAny.completedAt).getTime() : null,
        Date.now(),
        null
      ]
    );
  }

  async getChallengeHistory(limit: number = 10): Promise<MonthlyChallenge[]> {
    const rows = await this.db.getAllAsync<any>(
      `SELECT c.* FROM monthly_challenges c
       JOIN challenge_history h ON c.id = h.challenge_id
       WHERE c.status IN ('completed', 'failed')
       ORDER BY h.archived_at DESC
       LIMIT ?`,
      [limit]
    );

    return rows.map(row => this.rowToChallengeWithRequirements(row));
  }

  /** Is there any challenge at all (any month, any status)? */
  async hasAnyChallenge(): Promise<boolean> {
    const row = await this.db.getFirstAsync<{ n: number }>('SELECT COUNT(*) as n FROM monthly_challenges');
    return (row?.n ?? 0) > 0;
  }

  /**
   * Month and final status of the stored challenges, newest first — the record
   * the month streak is counted from (src/services/monthlyStreak.ts).
   */
  async getMonthResults(limit: number = 36): Promise<{ month: string; status: string }[]> {
    return this.db.getAllAsync<{ month: string; status: string }>(
      `SELECT month, status FROM monthly_challenges
       WHERE status != 'active'
       ORDER BY month DESC
       LIMIT ?`,
      [limit]
    );
  }

  /**
   * Every stored challenge with how its month ended, newest first — the shelf "Your months"
   * (src/services/monthShelf.ts). The share and the XP are in the history row; one written
   * before the month ended (still 'active' there) says nothing about the end.
   */
  async getMonths(limit: number = 60): Promise<StoredMonth[]> {
    const rows = await this.db.getAllAsync<any>(
      `SELECT c.*, h.final_status, h.completion_rate, h.xp_earned
       FROM monthly_challenges c
       LEFT JOIN challenge_history h ON h.id = 'history_' || c.id
       ORDER BY c.month DESC, c.created_at DESC
       LIMIT ?`,
      [limit]
    );
    return rows.map(row => {
      const told = row.final_status === row.status && row.status !== 'active';
      return {
        month: row.month,
        status: row.status,
        challenge: this.rowToChallengeWithRequirements(row),
        reached: told ? row.completion_rate : null,
        xp: told && row.xp_earned > 0 ? row.xp_earned : null,
      };
    });
  }

  // ========================================
  // HELPER METHODS
  // ========================================

  private rowToChallengeWithRequirements(row: any): MonthlyChallenge {
    const requirements = row.requirements_json
      ? JSON.parse(row.requirements_json).filter((r: any) => r.id !== null)
      : [];

    const generationContext = JSON.parse(row.generation_context || '{}');

    // Calculate start/end dates from month (UTC-safe, no timezone conversion)
    const startDate = row.month + '-01';
    const [yearNum, monthNum] = row.month.split('-').map(Number);
    const lastDay = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();
    const endDate = `${row.month}-${String(lastDay).padStart(2, '0')}`;

    return {
      id: row.id,
      category: row.category,
      title: row.title,
      description: row.description,
      startDate,
      endDate,
      requirements: requirements.map((r: any) => ({
        type: r.type,
        description: r.description,
        trackingKey: r.trackingKey,
        target: r.targetValue,
        targetValue: r.targetValue, // Backward compat
        currentValue: r.currentValue || 0,
        baselineValue: 0,
        scalingMultiplier: 1.0,
        progressMilestones: r.progressMilestones || [0.25, 0.50, 0.75],
        weeklyTarget: r.weeklyTarget,
        dailyTarget: r.dailyTarget,
        milestoneStatuses: r.milestoneStatuses || [false, false, false],
        ...(r.trackingKey === 'deep_journal_entries' && typeof generationContext.minEntryLength === 'number'
          ? { minEntryLength: generationContext.minEntryLength }
          : {})
      })),
      starLevel: row.star_level,
      baseXPReward: row.base_xp_reward,
      userBaselineSnapshot: {
        month: row.month,
        analysisStartDate: startDate,
        analysisEndDate: endDate,
        dataQuality: generationContext.dataQuality || 'minimal',
        totalActiveDays: generationContext.totalActiveDays || 0
      },
      scalingFormula: 'baseline * 1.0',
      isActive: row.status === 'active',
      generationReason: storedGenerationReason(generationContext, row),
      categoryRotation: [],
      // Guard against legacy rows where template_id was backfilled with the
      // challenge UUID (pre-N-3.4) — a UUID must not masquerade as a template
      templateId: row.template_id && row.template_id !== row.id ? row.template_id : undefined,
      createdAt: new Date(row.created_at),
      updatedAt: row.updated_at ? new Date(row.updated_at) : new Date(row.created_at)
    } as MonthlyChallenge;
  }

  private rowToRequirement(row: any): MonthlyChallengeRequirement {
    return {
      type: row.requirement_type,
      description: row.description,
      trackingKey: row.tracking_key,
      target: row.target_value, // DB column: target_value → interface: target
      baselineValue: 0, // Not stored in old schema
      scalingMultiplier: 1.0, // Not stored in old schema
      progressMilestones: JSON.parse(row.milestones || '[25, 50, 75]'),
      weeklyTarget: row.weekly_target,
      dailyTarget: row.daily_target
      // Note: currentValue and milestoneStatuses are runtime properties added by rowToChallengeWithRequirements
    } as any; // Use 'any' to allow runtime properties
  }

  private rowToSnapshot(row: any): DailyProgressSnapshot {
    // Try to parse saved JSON if available (new format)
    let dailyContributions: Record<string, number> = {};

    if (row.daily_contributions) {
      try {
        dailyContributions = JSON.parse(row.daily_contributions);
      } catch {
        // Fall back to column-based reconstruction
      }
    }

    // If no JSON data, reconstruct from individual columns
    // CRITICAL: Include ALL possible tracking keys that map to each column
    if (Object.keys(dailyContributions).length === 0) {
      // Habits tracking keys
      if (row.habits_completed > 0) {
        dailyContributions['scheduled_habit_completions'] = row.habits_completed;
        dailyContributions['habit_variety'] = row.habits_completed;
        dailyContributions['habit_streak_days'] = row.habits_completed;
      }
      // Journal tracking keys
      if (row.journal_entries > 0) {
        dailyContributions['daily_journal_entries'] = row.journal_entries;
        dailyContributions['daily_journal_streak'] = row.journal_entries;
      }
      // Goal tracking keys - CRITICAL FIX: include 'daily_goal_progress'
      if (row.goal_progress_updates > 0) {
        dailyContributions['daily_goal_progress'] = row.goal_progress_updates;
        dailyContributions['goal_completions'] = row.goal_progress_updates;
        dailyContributions['goal_progress_updates'] = row.goal_progress_updates;
      }
    }

    return {
      date: row.date,
      challengeId: row.challenge_id,
      dailyContributions,
      cumulativeProgress: {}, // Will be populated from challenge progress
      progressPercentage: 0, // Will be calculated
      weekNumber: 1, // Will be calculated from date
      dayOfMonth: new Date(row.date + 'T00:00:00').getDate(), // Fix UTC timezone issue
      // Stored flags (E32); rows from before them fall back to the count columns
      isTripleFeatureDay:
        row.is_triple_day !== null && row.is_triple_day !== undefined
          ? row.is_triple_day === 1
          : row.habits_completed > 0 && row.journal_entries > 0 && row.goal_progress_updates > 0,
      isPerfectDay:
        row.is_perfect_day !== null && row.is_perfect_day !== undefined
          ? row.is_perfect_day === 1
          : row.habits_completed >= 1 && row.journal_entries >= 3,
      xpEarnedToday: row.xp_earned_today || 0,
      timestamp: new Date(row.calculated_at)
    };
  }

  private rowToWeeklyBreakdown(row: any): WeeklyProgressData {
    const contributions = JSON.parse(row.contributions || '{}');

    return {
      // Map old format to new WeeklyBreakdown format
      challengeId: row.challenge_id,
      weekNumber: row.week_number as 1 | 2 | 3 | 4 | 5,
      startDate: row.start_date,
      endDate: row.end_date,
      weeklyProgress: contributions, // Old 'contributions' → new 'weeklyProgress'
      weeklyTarget: {}, // Not stored in old schema
      completionPercentage: row.progress || 0, // Old 'progress' → new 'completionPercentage'
      daysActive: row.days_active || 0,
      perfectDays: 0, // Not stored in old schema
      bestDay: null, // Not stored in old schema
      isCurrentWeek: false, // Will be calculated
      isCompleted: row.target_achieved === 1
    };
  }

  // ========================================
  // PREVIEW METHODS
  // ========================================

  async getPreview(month: string): Promise<any | null> {
    const row = await this.db.getFirstAsync<any>(
      'SELECT * FROM challenge_previews WHERE month = ?',
      [month]
    );

    if (!row) return null;

    return {
      month: row.month,
      generatedAt: new Date(row.generated_at),
      expires: new Date(row.expires_at),
      challenge: await this.getChallengeById(row.preview_challenge_id),
      baselineSnapshot: {} // TODO: Add baseline snapshot if needed
    };
  }

  async savePreview(month: string, preview: any): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO challenge_previews
       (month, generated_at, preview_challenge_id, expires_at, user_can_choose)
       VALUES (?, ?, ?, ?, ?)`,
      [
        month,
        preview.generatedAt.getTime(),
        preview.challenge?.id || '',
        preview.expires.getTime(),
        0
      ]
    );
  }

  /**
   * This month's challenge even after it was finished: the active one first,
   * else the completed one (E17 — Home keeps showing "Done" for the rest of the
   * month). Failed challenges are closed only in the next month, never here.
   */
  async getChallengeForMonthIncludingCompleted(month: string): Promise<MonthlyChallenge | null> {
    const row = await this.db.getFirstAsync<{ id: string }>(
      `SELECT id FROM monthly_challenges
       WHERE month = ? AND status IN ('active', 'completed')
       ORDER BY CASE status WHEN 'active' THEN 0 ELSE 1 END, created_at DESC
       LIMIT 1`,
      [month]
    );
    return row ? this.getChallengeById(row.id) : null;
  }

  /** Any challenge by id, whatever its status. */
  async getChallengeById(id: string): Promise<MonthlyChallenge | null> {
    const row = await this.db.getFirstAsync<any>(
      `SELECT
        c.*,
        json_group_array(
          json_object(
            'id', r.id,
            'type', r.requirement_type,
            'description', r.description,
            'trackingKey', r.tracking_key,
            'targetValue', r.target_value,
            'currentValue', r.current_value,
            'progressPercentage', r.progress_percentage,
            'weeklyTarget', r.weekly_target,
            'dailyTarget', r.daily_target,
            'progressMilestones', json(r.milestones),
            'milestoneStatuses', json(r.milestone_statuses)
          )
        ) as requirements_json
      FROM monthly_challenges c
      LEFT JOIN challenge_requirements r ON c.id = r.challenge_id
      WHERE c.id = ?
      GROUP BY c.id`,
      [id]
    );

    return row ? this.rowToChallengeWithRequirements(row) : null;
  }
}

// ========================================
// SINGLETON INSTANCE
// ========================================

export const sqliteChallengeStorage = new SQLiteChallengeStorage();
