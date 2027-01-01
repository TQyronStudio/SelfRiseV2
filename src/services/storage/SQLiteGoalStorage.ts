/**
 * SQLite implementation of Goal Storage
 * Phase 1.3.4 - Goals storage using SQLite
 */

import { Goal, GoalProgress, CreateGoalInput, GoalStatus, AddGoalProgressInput, GoalStats, GoalTimelineStatus, LoggedGoalProgress } from '../../types/goal';
import { EntityStorage, StorageError, STORAGE_ERROR_CODES, STORAGE_KEYS } from './base';
import { createGoal, updateEntityTimestamp, updateGoalValue, createBaseEntity } from '../../utils/data';
import { DateString } from '../../types/common';
import { today, formatDateToString, daysBetween, parseDate, isValidDateString } from '../../utils/date';
import { GamificationService } from '../gamificationService';
import { XPSourceType } from '../../types/gamification';
import {
  BIG_GOAL_TARGET,
  goalCompletionXP,
  goalCompletionXPByEffort,
  XP_REWARDS,
} from '../../constants/gamification';
import { getDatabase } from '../database/init';
import {
  calculateTimelineStatus,
  fractionOf,
  goalDate,
  milestoneToName,
  goalReached,
  goalStartValue,
  readingEarnsXp,
  replayGoalValues,
} from '../../utils/goalCalculations';
import { goalCompletionBlock } from '../gamification/goalCompletionGuard';
import { refreshChallengeSoon } from '../challengeRefresh';

export class SQLiteGoalStorage implements EntityStorage<Goal> {

  // ========================================
  // GOAL CRUD OPERATIONS
  // ========================================

  async getAll(): Promise<Goal[]> {
    try {
      const db = getDatabase();
      const rows = await db.getAllAsync<any>('SELECT * FROM goals ORDER BY order_index ASC');

      const goals: Goal[] = rows.map(rowToGoal);

      console.log(`📊 SQLite getAll: Found ${goals.length} goals`);
      return goals;
    } catch (error) {
      console.error('❌ SQLite getAll goals error:', error);
      throw new StorageError(
        'Failed to get all goals',
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOALS
      );
    }
  }

  async getById(id: string): Promise<Goal | null> {
    try {
      const db = getDatabase();
      const row = await db.getFirstAsync<any>(
        'SELECT * FROM goals WHERE id = ?',
        [id]
      );

      if (!row) return null;

      const goal: Goal = rowToGoal(row);

      return goal;
    } catch (error) {
      console.error(`❌ SQLite getById goal error (${id}):`, error);
      throw new StorageError(
        `Failed to get goal with id ${id}`,
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOALS
      );
    }
  }

  async create(input: CreateGoalInput): Promise<Goal> {
    try {
      const db = getDatabase();

      // Get max order
      const maxOrderRow = await db.getFirstAsync<any>(
        'SELECT MAX(order_index) as max_order FROM goals'
      );
      const maxOrder = maxOrderRow?.max_order ?? -1;

      const newGoal = createGoal(input, maxOrder + 1);

      // Convert timestamps
      const createdAtTimestamp = newGoal.createdAt instanceof Date
        ? newGoal.createdAt.getTime()
        : newGoal.createdAt;
      const updatedAtTimestamp = newGoal.updatedAt instanceof Date
        ? newGoal.updatedAt.getTime()
        : newGoal.updatedAt;

      await db.runAsync(
        `INSERT INTO goals (
          id, title, description, unit, target_value, current_value, target_date,
          category, status, order_index, start_date, created_at, updated_at, completed_at,
          kind, start_value
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newGoal.id,
          newGoal.title,
          newGoal.description || null,
          newGoal.unit,
          newGoal.targetValue,
          newGoal.currentValue || 0,
          newGoal.targetDate || null,
          newGoal.category,
          newGoal.status,
          newGoal.order,
          newGoal.startDate,
          createdAtTimestamp,
          updatedAtTimestamp,
          newGoal.completedDate || null,
          newGoal.kind,
          newGoal.startValue,
        ]
      );

      console.log(`✅ SQLite create: Goal created (${newGoal.title})`);
      return newGoal;
    } catch (error) {
      console.error('❌ SQLite create goal error:', error);
      throw new StorageError(
        'Failed to create goal',
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOALS
      );
    }
  }

  async update(id: string, updates: Partial<Goal>): Promise<Goal> {
    try {
      const db = getDatabase();

      const currentGoal = await this.getById(id);
      if (!currentGoal) {
        throw new StorageError(
          `Goal with id ${id} not found`,
          STORAGE_ERROR_CODES.NOT_FOUND,
          STORAGE_KEYS.GOALS
        );
      }

      const updatedGoal = updateEntityTimestamp({
        ...currentGoal,
        ...updates,
      } as Goal);

      // A new target re-decides "reached" (fixed 2026-11-24): raising the target
      // above the current value left the goal COMPLETED (and its XP paid); lowering
      // it under the current value never completed it. Only an edit of the target
      // with no explicit status — the internal writers pass the status themselves.
      // E16: a measure goal's new start re-decides it the same way.
      if (currentGoal.kind !== 'measure') updatedGoal.startValue = 0;
      updatedGoal.kind = currentGoal.kind;
      // A new start moves the value too (review of E16): with no readings the
      // goal IS at its start; with readings the replay from the new start says.
      if (
        currentGoal.kind === 'measure' &&
        updates.startValue !== undefined &&
        updates.startValue !== currentGoal.startValue &&
        updates.currentValue === undefined
      ) {
        const replayed = replayGoalValues(updatedGoal, oldestFirst(await this.getProgressByGoalId(id)));
        updatedGoal.currentValue = replayed.length > 0 ? replayed[replayed.length - 1]!.value : updatedGoal.startValue;
      }
      const targetChanged =
        ((updates.targetValue !== undefined && updates.targetValue !== currentGoal.targetValue) ||
          (currentGoal.kind === 'measure' &&
            updates.startValue !== undefined &&
            updates.startValue !== currentGoal.startValue)) &&
        updates.status === undefined &&
        (currentGoal.status === GoalStatus.ACTIVE ||
          currentGoal.status === GoalStatus.COMPLETED);
      const wasCompleted = currentGoal.status === GoalStatus.COMPLETED;
      const nowReached = targetChanged && goalReached(updatedGoal, updatedGoal.currentValue);
      const justCompleted = targetChanged && nowReached && !wasCompleted;
      const justUncompleted = targetChanged && !nowReached && wasCompleted;
      // Since E16 (O-8) the completion bonus follows the effort, not the target:
      // a completed goal keeps what it was paid when the target is edited.
      if (justCompleted) {
        updatedGoal.status = GoalStatus.COMPLETED;
        updatedGoal.completedDate = today();
      } else if (justUncompleted) {
        updatedGoal.status = GoalStatus.ACTIVE;
        delete updatedGoal.completedDate;
      }

      // Convert timestamps
      // Convert updatedAt to timestamp
      let updatedAtTimestamp: number;
      if (typeof updatedGoal.updatedAt === 'number') {
        updatedAtTimestamp = updatedGoal.updatedAt;
      } else if (updatedGoal.updatedAt instanceof Date) {
        updatedAtTimestamp = updatedGoal.updatedAt.getTime();
      } else {
        updatedAtTimestamp = new Date(updatedGoal.updatedAt as any).getTime();
      }

      // Convert completedDate to timestamp
      // Note: completedDate type is DateString | undefined, but in practice can be number | Date | string
      let completedAtTimestamp: number | null = null;
      const completedDate = updatedGoal.completedDate as any;
      if (completedDate !== undefined && completedDate !== null) {
        if (typeof completedDate === 'number') {
          completedAtTimestamp = completedDate;
        } else if (completedDate instanceof Date) {
          completedAtTimestamp = completedDate.getTime();
        } else {
          // It's a string (DateString) — LOCAL midnight, the way it is read
          // back. `new Date('YYYY-MM-DD')` is UTC midnight: west of UTC the
          // goal read as finished the day before, and every later update
          // moved it one more day back (E32 audit)
          completedAtTimestamp = isValidDateString(completedDate)
            ? parseDate(completedDate).getTime()
            : new Date(completedDate).getTime();
        }
      }

      await db.runAsync(
        `UPDATE goals SET
          title = ?, description = ?, unit = ?, target_value = ?, current_value = ?,
          target_date = ?, category = ?, status = ?, order_index = ?, start_date = ?,
          updated_at = ?, completed_at = ?, start_value = ?, completion_xp = ?
        WHERE id = ?`,
        [
          updatedGoal.title,
          updatedGoal.description || null,
          updatedGoal.unit,
          updatedGoal.targetValue,
          updatedGoal.currentValue,
          updatedGoal.targetDate || null,
          updatedGoal.category,
          updatedGoal.status,
          updatedGoal.order,
          updatedGoal.startDate,
          updatedAtTimestamp,
          completedAtTimestamp,
          // The kind is fixed once the goal exists; a count goal always starts at 0.
          currentGoal.kind === 'measure' ? updatedGoal.startValue : 0,
          updatedGoal.completionXp ?? null,
          id,
        ]
      );

      // Completion XP follows the new status: paid by effort and stored; taken
      // back exactly as paid.
      if (justCompleted) {
        updatedGoal.completionXp = await this.payCompletion(updatedGoal, updatedGoal.completedDate ?? today());
      } else if (justUncompleted) {
        await this.reverseCompletion(currentGoal);
        updatedGoal.completionXp = null;
      }

      console.log(`✅ SQLite update: Goal updated (${id})`);
      return updatedGoal;
    } catch (error) {
      console.error(`❌ SQLite update goal error (${id}):`, error);
      if (error instanceof StorageError) throw error;
      throw new StorageError(
        `Failed to update goal with id ${id}`,
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOALS
      );
    }
  }

  async delete(id: string): Promise<void> {
    try {
      const db = getDatabase();

      const goal = await this.getById(id);
      if (!goal) {
        throw new StorageError(
          `Goal with id ${id} not found`,
          STORAGE_ERROR_CODES.NOT_FOUND,
          STORAGE_KEYS.GOALS
        );
      }

      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM goal_progress WHERE goal_id = ?', [id]);
        await db.runAsync('DELETE FROM goal_milestones WHERE goal_id = ?', [id]);
        await db.runAsync('DELETE FROM goals WHERE id = ?', [id]);
      });

      console.log(`✅ SQLite delete: Goal deleted (${id})`);
      // Its logs and its completion are gone — no XP moves (E32)
      refreshChallengeSoon(XPSourceType.GOAL_PROGRESS, id);
      refreshChallengeSoon(XPSourceType.GOAL_COMPLETION, id);
    } catch (error) {
      console.error(`❌ SQLite delete goal error (${id}):`, error);
      if (error instanceof StorageError) throw error;
      throw new StorageError(
        `Failed to delete goal with id ${id}`,
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOALS
      );
    }
  }

  async deleteAll(): Promise<void> {
    try {
      const db = getDatabase();

      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM goal_progress');
        await db.runAsync('DELETE FROM goal_milestones');
        await db.runAsync('DELETE FROM goals');
      });

      console.log('✅ SQLite deleteAll: All goals deleted');
    } catch (error) {
      console.error('❌ SQLite deleteAll goals error:', error);
      throw new StorageError(
        'Failed to delete all goals',
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOALS
      );
    }
  }

  async count(): Promise<number> {
    try {
      const db = getDatabase();
      const row = await db.getFirstAsync<any>('SELECT COUNT(*) as count FROM goals');
      return row?.count || 0;
    } catch (error) {
      console.error('❌ SQLite count goals error:', error);
      throw new StorageError(
        'Failed to count goals',
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOALS
      );
    }
  }

  // ========================================
  // STATUS-SPECIFIC OPERATIONS
  // ========================================

  async getByStatus(status: GoalStatus): Promise<Goal[]> {
    try {
      const db = getDatabase();
      const rows = await db.getAllAsync<any>(
        'SELECT * FROM goals WHERE status = ? ORDER BY order_index ASC',
        [status]
      );

      const goals: Goal[] = rows.map(rowToGoal);

      return goals;
    } catch (error) {
      console.error(`❌ SQLite getByStatus goals error (${status}):`, error);
      throw new StorageError(
        `Failed to get goals with status ${status}`,
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOALS
      );
    }
  }

  async getActiveGoals(): Promise<Goal[]> {
    return this.getByStatus(GoalStatus.ACTIVE);
  }

  async getCompletedGoals(): Promise<Goal[]> {
    return this.getByStatus(GoalStatus.COMPLETED);
  }

  // ========================================
  // GOAL PROGRESS OPERATIONS
  // ========================================

  async getAllProgress(): Promise<GoalProgress[]> {
    try {
      const db = getDatabase();
      const rows = await db.getAllAsync<any>(
        'SELECT * FROM goal_progress ORDER BY date DESC'
      );

      const progress: GoalProgress[] = rows.map(row => ({
        id: row.id,
        goalId: row.goal_id,
        value: row.value,
        note: row.note,
        date: row.date,
        progressType: row.progress_type || 'add',
        xpAwarded: typeof row.xp_awarded === 'number' ? row.xp_awarded : null,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));

      console.log(`📊 SQLite getAllProgress: Found ${progress.length} progress records`);
      return progress;
    } catch (error) {
      console.error('❌ SQLite getAllProgress error:', error);
      return [];
    }
  }

  async getProgressByGoalId(goalId: string): Promise<GoalProgress[]> {
    try {
      const db = getDatabase();
      const rows = await db.getAllAsync<any>(
        // Newest first — and inside one day by the moment it was written (rowid
        // breaks a tie of the same millisecond). Sorting by date alone left
        // same-day entries in any order, and the recalculation (which replays
        // them oldest first) turned "+5, then =10" into 15 (fixed 2026-11-24).
        'SELECT * FROM goal_progress WHERE goal_id = ? ORDER BY date DESC, created_at DESC, rowid DESC',
        [goalId]
      );

      const progress: GoalProgress[] = rows.map(row => ({
        id: row.id,
        goalId: row.goal_id,
        value: row.value,
        note: row.note,
        date: row.date,
        progressType: row.progress_type || 'add',
        xpAwarded: typeof row.xp_awarded === 'number' ? row.xp_awarded : null,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));

      return progress;
    } catch (error) {
      console.error(`❌ SQLite getProgressByGoalId error (${goalId}):`, error);
      return [];
    }
  }

  async addProgress(input: AddGoalProgressInput): Promise<LoggedGoalProgress> {
    try {
      const db = getDatabase();

      // Verify goal exists
      const goal = await this.getById(input.goalId);
      if (!goal) {
        throw new StorageError(
          `Goal with id ${input.goalId} not found`,
          STORAGE_ERROR_CODES.NOT_FOUND,
          STORAGE_KEYS.GOALS
        );
      }

      // Store previous values for milestone detection
      const previousCurrentValue = goal.currentValue;
      const previousCompletionPercentage = fractionOf(goal, previousCurrentValue) * 100;

      // Create progress entry
      const baseEntity = createBaseEntity();
      const newProgress: GoalProgress = {
        ...baseEntity,
        goalId: input.goalId,
        value: input.value,
        note: input.note,
        date: input.date,
        progressType: input.progressType,
      };

      // Convert Date objects to timestamps (milliseconds) for SQLite
      const createdAtTimestamp = baseEntity.createdAt instanceof Date
        ? baseEntity.createdAt.getTime()
        : baseEntity.createdAt;
      const updatedAtTimestamp = baseEntity.updatedAt instanceof Date
        ? baseEntity.updatedAt.getTime()
        : baseEntity.updatedAt;

      console.log('🔍 DEBUG addProgress - timestamps:', {
        createdAt: createdAtTimestamp,
        updatedAt: updatedAtTimestamp,
      });

      await db.runAsync(
        `INSERT INTO goal_progress (id, goal_id, value, date, note, progress_type, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newProgress.id,
          newProgress.goalId,
          newProgress.value,
          newProgress.date,
          newProgress.note || null,
          newProgress.progressType,
          createdAtTimestamp,
          updatedAtTimestamp,
        ]
      );

      // Update goal's current value
      // The value after ALL entries, replayed by date (review of E16): a reading
      // logged for yesterday must not overwrite today's — the same replay as the
      // recalculation and the detail's chart. The value just before this entry
      // (in date order) judges a reading "closer to the target".
      const replayed = replayGoalValues(goal, oldestFirst(await this.getProgressByGoalId(goal.id)));
      const at = replayed.findIndex(r => (r.entry as GoalProgress).id === newProgress.id);
      const valueBeforeThis = at > 0 ? replayed[at - 1]!.value : goalStartValue(goal);
      const replayedValue = replayed.length > 0 ? replayed[replayed.length - 1]!.value : goalStartValue(goal);
      const updatedGoal = updateGoalValue(goal, replayedValue, 'set');
      // Either direction (a measure goal may go down, 84.6 → 78 kg) — E16.
      const newCompletionPercentage = fractionOf(goal, updatedGoal.currentValue) * 100;

      await this.update(input.goalId, {
        currentValue: updatedGoal.currentValue,
        status: updatedGoal.status,
        completedDate: updatedGoal.completedDate || undefined
      });

      const isCompleted = updatedGoal.status === GoalStatus.COMPLETED;
      const wasCompleted = goal.status === GoalStatus.COMPLETED;
      const justCompleted = isCompleted && !wasCompleted;
      // All the XP of the log that finishes the goal leaves from the goal's window (xpLedger).
      const inWindow = justCompleted ? { metadata: { finishesGoal: true } } : {};

      // Handle XP for goal progress
      let xpResult: { success?: boolean; xpGained?: number } | undefined;
      if (input.progressType === 'subtract' && input.value > 0) {
        xpResult = await GamificationService.subtractXP(XP_REWARDS.GOALS.PROGRESS_ENTRY, {
          source: XPSourceType.GOAL_PROGRESS,
          description: `Goal negative progress: ${goal.title} (-${input.value})`,
          sourceId: input.goalId
        });
        console.log(`🎯 Goal negative progress: ${goal.title} (-${input.value}, -${XP_REWARDS.GOALS.PROGRESS_ENTRY} XP)`);
      } else if (input.progressType === 'add' && input.value > 0) {
        xpResult = await GamificationService.addXP(XP_REWARDS.GOALS.PROGRESS_ENTRY, {
          source: XPSourceType.GOAL_PROGRESS,
          description: `Goal progress: ${goal.title} (+${input.value})`,
          sourceId: input.goalId,
          ...inWindow,
        });
        console.log(`🎯 Goal positive progress: ${goal.title} (+${input.value}, +${XP_REWARDS.GOALS.PROGRESS_ENTRY} XP)`);
      } else if (
        goal.kind === 'measure' &&
        input.progressType === 'set' &&
        readingEarnsXp(goal.targetValue, valueBeforeThis, input.value)
      ) {
        // E16 (Petr 2026-11-29): a reading closer to the target earns what a
        // log earns (same daily cap; it counts for the monthly challenge). A
        // reading further away earns nothing and takes nothing.
        xpResult = await GamificationService.addXP(XP_REWARDS.GOALS.PROGRESS_ENTRY, {
          source: XPSourceType.GOAL_PROGRESS,
          description: `Goal reading closer: ${goal.title} (${input.value})`,
          sourceId: input.goalId,
          ...inWindow,
        });
      }
      // 🚨 Remember what this entry REALLY got (2026-11-25, replaces the
      // accepted edge N-5.9): 0 over the daily cap, 70 under a 2× multiplier,
      // −35 for a subtraction, 0 for "set". Its delete gives back exactly that —
      // with one-tap logging + Undo, "4th tap of the day + Undo" took 35 XP
      // that never came. NULL = the amount is unknown (old path, old entries).
      const xpAwarded = awardedXP(xpResult);
      await db.runAsync('UPDATE goal_progress SET xp_awarded = ? WHERE id = ?', [
        xpAwarded,
        newProgress.id,
      ]);
      // The milestones THIS log paid — the screen says so (E14c, never a guess).
      const milestonesPaid: number[] = [];
      // Reached, but their XP was refused for now (the daily limit).
      const milestonesDeferred: number[] = [];

      // N-5.1: Milestone XP (25/50/75 % → 50/75/100) — lost in the SQLite
      // rewrite (only legacy goalStorage had it). Awarded once per goal per
      // threshold; the awarded set persists in goal_milestones, so oscillating
      // around a threshold cannot re-earn it.
      //
      // 🚨 PAY FIRST, RECORD SECOND (device test 2026-07-26).
      //
      // This used to INSERT the goal_milestones row and only then call addXP —
      // so whenever the reward was refused the milestone was marked as paid for
      // good and the XP vanished silently. That was not an edge case: milestone
      // XP counts against MAX_GOAL_TRANSACTIONS_PER_DAY (3 positive transactions
      // per goal per day, shared with progress entries), so a small goal finished
      // in one step — progress + three thresholds crossed at once = four
      // transactions — always lost its 75 % reward.
      //
      // Two changes make the reward impossible to lose:
      //   1. the row is written only after addXP reports success, so a refusal
      //      leaves the milestone outstanding rather than falsely settled;
      //   2. the trigger is "at or above the threshold and not yet awarded"
      //      instead of "crossed on this very update", so an outstanding
      //      milestone is retried on the next progress entry — by then the daily
      //      transaction budget has usually reset. goal_milestones remains the
      //      only guard against paying twice, exactly as before.
      if (input.progressType !== 'subtract' && newCompletionPercentage > 0) {
        const milestones = [
          { threshold: 25, xp: XP_REWARDS.GOALS.MILESTONE_25_PERCENT, label: '25%' },
          { threshold: 50, xp: XP_REWARDS.GOALS.MILESTONE_50_PERCENT, label: '50%' },
          { threshold: 75, xp: XP_REWARDS.GOALS.MILESTONE_75_PERCENT, label: '75%' },
        ];

        for (const milestone of milestones) {
          if (newCompletionPercentage >= milestone.threshold) {
            const milestoneId = `${goal.id}_xp_${milestone.threshold}`;
            const alreadyAwarded = await db.getFirstAsync<{ id: string }>(
              'SELECT id FROM goal_milestones WHERE id = ?',
              [milestoneId]
            );
            if (alreadyAwarded) continue;

            const xpResult = await GamificationService.addXP(milestone.xp, {
              source: XPSourceType.GOAL_MILESTONE,
              description: `Goal ${milestone.label} milestone: ${goal.title}`,
              sourceId: goal.id,
              ...inWindow,
            });

            if (!xpResult.success) {
              // Stays outstanding — the next progress entry will try again.
              milestonesDeferred.push(milestone.threshold);
              console.warn(
                `⏳ Goal milestone ${milestone.label} deferred (${goal.title}): ${xpResult.error ?? 'XP refused'}`
              );
              continue;
            }

            await db.runAsync(
              `INSERT INTO goal_milestones (id, goal_id, value, description, is_completed, completed_at)
               VALUES (?, ?, ?, ?, 1, ?)`,
              [milestoneId, goal.id, milestone.threshold, `XP milestone ${milestone.label}`, Date.now()]
            );

            milestonesPaid.push(milestone.threshold);
            console.log(`🎯 Goal milestone ${milestone.label}: ${goal.title} (+${xpResult.xpGained} XP)`);
          }
        }
      }

      // Check for goal completion
      // N-5.2: subtract below target un-completes (updateGoalValue downgraded
      // the status) — the completion XP must be reversed, same as the
      // recalculateGoalValue path after entry deletion
      const justUncompleted = !isCompleted && wasCompleted;

      console.log(`🎯 Goal completion check: ${goal.title}`);
      console.log(`   Previous: ${previousCompletionPercentage}% (${goal.currentValue}/${goal.targetValue})`);
      console.log(`   New: ${newCompletionPercentage}% (${updatedGoal.currentValue}/${goal.targetValue})`);
      console.log(`   Status: ${goal.status} → ${updatedGoal.status}`);

      if (justCompleted) {
        await this.payCompletion(goal, updatedGoal.completedDate ?? today());
      } else if (justUncompleted) {
        await this.reverseCompletion(goal);
      }

      // Past the daily XP cap a log earns nothing — no XP event; the challenge
      // reads the logs themselves (E32)
      refreshChallengeSoon(XPSourceType.GOAL_PROGRESS, input.goalId);
      return {
        ...newProgress,
        xpAwarded,
        milestonesPaid,
        milestoneReached: milestoneToName(
          milestonesPaid,
          milestonesDeferred,
          previousCompletionPercentage,
          newCompletionPercentage
        ),
      };
    } catch (error) {
      console.error(`❌ SQLite addProgress error (${input.goalId}):`, error);
      if (error instanceof StorageError) throw error;
      throw new StorageError(
        `Failed to add progress to goal ${input.goalId}`,
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOAL_PROGRESS
      );
    }
  }

  async updateProgress(id: string, updates: Partial<GoalProgress>): Promise<GoalProgress> {
    try {
      const db = getDatabase();

      const currentProgress = await db.getFirstAsync<any>(
        'SELECT * FROM goal_progress WHERE id = ?',
        [id]
      );

      if (!currentProgress) {
        throw new StorageError(
          `Progress with id ${id} not found`,
          STORAGE_ERROR_CODES.NOT_FOUND,
          STORAGE_KEYS.GOAL_PROGRESS
        );
      }

      const updatedProgress: GoalProgress = {
        id: currentProgress.id,
        goalId: currentProgress.goal_id,
        value: updates.value ?? currentProgress.value,
        note: updates.note ?? currentProgress.note,
        date: updates.date ?? currentProgress.date,
        progressType: updates.progressType ?? currentProgress.progress_type,
        createdAt: new Date(currentProgress.created_at),
        updatedAt: new Date(),
      };

      await db.runAsync(
        `UPDATE goal_progress SET value = ?, note = ?, date = ?, progress_type = ?, updated_at = ?
         WHERE id = ?`,
        [
          updatedProgress.value,
          updatedProgress.note,
          updatedProgress.date,
          updatedProgress.progressType,
          updatedProgress.updatedAt.getTime(),
          id,
        ]
      );

      // If value changed, recalculate goal's current value
      if (updates.value !== undefined || updates.progressType !== undefined) {
        await this.recalculateGoalValue(updatedProgress.goalId);
        refreshChallengeSoon(XPSourceType.GOAL_PROGRESS, updatedProgress.goalId);
      }

      return updatedProgress;
    } catch (error) {
      console.error(`❌ SQLite updateProgress error (${id}):`, error);
      if (error instanceof StorageError) throw error;
      throw new StorageError(
        `Failed to update progress with id ${id}`,
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOAL_PROGRESS
      );
    }
  }

  async deleteProgress(id: string): Promise<void> {
    try {
      const db = getDatabase();

      const progressToDelete = await db.getFirstAsync<any>(
        'SELECT * FROM goal_progress WHERE id = ?',
        [id]
      );

      if (!progressToDelete) {
        throw new StorageError(
          `Progress with id ${id} not found`,
          STORAGE_ERROR_CODES.NOT_FOUND,
          STORAGE_KEYS.GOAL_PROGRESS
        );
      }

      const goal = await this.getById(progressToDelete.goal_id);

      if (goal) {
        console.log(`🗑️ Goal progress deleted: ${goal.title} (${progressToDelete.progress_type}: ${progressToDelete.value})`);

        // Handle XP for deleted progress
        const progressValue = progressToDelete.value;
        const progressType = progressToDelete.progress_type;
        const awarded: number | null =
          typeof progressToDelete.xp_awarded === 'number' ? progressToDelete.xp_awarded : null;

        if (awarded !== null) {
          // Exactly what the entry got — nothing for an entry over the cap.
          if (awarded > 0) {
            await GamificationService.subtractXP(awarded, {
              source: XPSourceType.GOAL_PROGRESS,
              description: `Deleted goal progress: ${goal.title} (-${progressValue})`,
              sourceId: progressToDelete.goal_id,
              metadata: { exactAmount: true },
            });
          } else if (awarded < 0) {
            // Give back exactly what the subtraction took: not refused by the
            // daily cap, not multiplied again (review 2026-11-25 — a 2×
            // multiplier turned "subtract → Undo" into +70 XP a cycle).
            await GamificationService.addXP(-awarded, {
              source: XPSourceType.GOAL_PROGRESS,
              description: `Reversed goal subtraction: ${goal.title} (+${progressValue})`,
              sourceId: progressToDelete.goal_id,
              skipLimits: true,
              metadata: { exactAmount: true },
            });
          }
          console.log(`↩️ Goal progress delete reversed exactly ${awarded} XP`);
        } else if (progressType === 'add' && progressValue > 0) {
          await GamificationService.subtractXP(XP_REWARDS.GOALS.PROGRESS_ENTRY, {
            source: XPSourceType.GOAL_PROGRESS,
            description: `Deleted goal progress: ${goal.title} (-${progressValue})`,
            sourceId: progressToDelete.goal_id
          });
          console.log(`🔻 Subtracted ${XP_REWARDS.GOALS.PROGRESS_ENTRY} XP for deleted positive progress`);
        } else if (progressType === 'subtract' && progressValue > 0) {
          await GamificationService.addXP(XP_REWARDS.GOALS.PROGRESS_ENTRY, {
            source: XPSourceType.GOAL_PROGRESS,
            description: `Reversed goal subtraction: ${goal.title} (+${progressValue})`,
            sourceId: progressToDelete.goal_id
          });
          console.log(`🔺 Added ${XP_REWARDS.GOALS.PROGRESS_ENTRY} XP for reversing negative progress`);
        }
      }

      await db.runAsync('DELETE FROM goal_progress WHERE id = ?', [id]);
      await this.recalculateGoalValue(progressToDelete.goal_id);

      console.log(`✅ SQLite deleteProgress: Progress deleted (${id})`);
      refreshChallengeSoon(XPSourceType.GOAL_PROGRESS, id);
    } catch (error) {
      console.error(`❌ SQLite deleteProgress error (${id}):`, error);
      if (error instanceof StorageError) throw error;
      throw new StorageError(
        `Failed to delete progress with id ${id}`,
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOAL_PROGRESS
      );
    }
  }

  async deleteProgressByGoalId(goalId: string): Promise<void> {
    try {
      const db = getDatabase();

      const goal = await this.getById(goalId);
      const progressCount = await db.getFirstAsync<any>(
        'SELECT COUNT(*) as count FROM goal_progress WHERE goal_id = ?',
        [goalId]
      );

      if (goal && progressCount) {
        console.log(`🗑️ Bulk goal progress deletion: ${goal.title} (${progressCount.count} entries)`);
      }

      await db.runAsync('DELETE FROM goal_progress WHERE goal_id = ?', [goalId]);
    } catch (error) {
      console.error(`❌ SQLite deleteProgressByGoalId error (${goalId}):`, error);
      throw new StorageError(
        `Failed to delete progress for goal ${goalId}`,
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOAL_PROGRESS
      );
    }
  }

  // ========================================
  // HELPER METHODS
  // ========================================

  private async recalculateGoalValue(goalId: string): Promise<void> {
    try {
      const goal = await this.getById(goalId);
      if (!goal) return;

      const progress = await this.getProgressByGoalId(goalId);

      // The value after all entries, from the goal's start — the same replay the
      // detail's chart uses (by date, then by when written; E16: a measure goal
      // starts at its start value).
      const replayed = replayGoalValues(goal, oldestFirst(progress));
      const currentValue = replayed.length > 0 ? replayed[replayed.length - 1]!.value : goalStartValue(goal);

      const isCompleted = goalReached(goal, currentValue);
      const wasCompleted = goal.status === GoalStatus.COMPLETED;
      const shouldBeCompleted = isCompleted && goal.status === GoalStatus.ACTIVE;
      const shouldBeActive = !isCompleted && wasCompleted;

      let status = goal.status;
      if (shouldBeCompleted) {
        status = GoalStatus.COMPLETED;
      } else if (shouldBeActive) {
        status = GoalStatus.ACTIVE;
      }

      const completedDate = isCompleted ? (goal.completedDate ?? today()) : undefined;
      if (shouldBeCompleted) {
        await this.payCompletion(goal, completedDate ?? today());
      } else if (shouldBeActive) {
        await this.reverseCompletion(goal);
      }

      await this.update(goalId, {
        currentValue,
        status,
        // An undone completion has no completion day any more.
        completedDate,
      });
    } catch (error) {
      console.error(`❌ SQLite recalculateGoalValue error (${goalId}):`, error);
      throw new StorageError(
        `Failed to recalculate value for goal ${goalId}`,
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOALS
      );
    }
  }

  /**
   * Pays a goal's completion bonus by EFFORT (O-8, E16): the big reward for a
   * goal worked on ≥ 30 days with ≥ 10 entries, else the normal one — and
   * stores what was really granted (multiplier included) in completion_xp, so a
   * reversal gives back exactly that, any day. Returns the stored amount.
   */
  private async payCompletion(goal: Goal, completedOn: DateString): Promise<number> {
    const db = getDatabase();
    // Anti-farm guards (goalCompletionGuard): a week-old goal, at most 3 bonuses a
    // day. Paid today = grants minus their reversals, like the goal progress cap.
    const paidRow = await db.getFirstAsync<{ count: number | null }>(
      `SELECT SUM(CASE WHEN amount > 0 THEN 1 WHEN amount < 0 THEN -1 ELSE 0 END) as count
       FROM xp_transactions
       WHERE DATE(timestamp / 1000, 'unixepoch', 'localtime') = ?
       AND source = ?`,
      [today(), XPSourceType.GOAL_COMPLETION]
    );
    const block = goalCompletionBlock(goal.createdAt, completedOn, Math.max(0, paidRow?.count ?? 0));
    if (block) {
      await db.runAsync('UPDATE goals SET completion_xp = 0 WHERE id = ?', [goal.id]);
      console.log(`🏁 Goal completed without bonus (${block}): ${goal.title}`);
      // No XP = no XP event, but the goal IS completed: tell the monthly
      // challenge, which counts completions from the stored goals (E32 —
      // a daily-limit completion counts for "Goal Finisher"). Deferred:
      // recalculateGoalValue pays BEFORE it stores the new status.
      refreshChallengeSoon(XPSourceType.GOAL_COMPLETION, goal.id);
      return 0;
    }
    const countRow = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM goal_progress WHERE goal_id = ?',
      [goal.id]
    );
    const days = goalDate(goal.startDate) ? daysBetween(goalDate(goal.startDate)!, completedOn) : 0;
    const amount = goalCompletionXPByEffort(days, countRow?.count ?? 0);
    const result = await GamificationService.addXP(amount, {
      source: XPSourceType.GOAL_COMPLETION,
      description: `🎉 Goal completed: ${goal.title}`,
      sourceId: goal.id
    });
    const paid =
      result && result.success === false
        ? 0
        : typeof result?.xpGained === 'number'
          ? Math.round(result.xpGained)
          : amount;
    await db.runAsync('UPDATE goals SET completion_xp = ? WHERE id = ?', [paid, goal.id]);
    console.log(`🏆 Goal completed: ${goal.title} (+${paid} XP, ${days} days, ${countRow?.count ?? 0} entries)`);
    return paid;
  }

  /**
   * Takes a completion back: exactly what was paid (completion_xp). A goal
   * completed before E16 has none stored — the old rule (by target) decides.
   */
  private async reverseCompletion(goal: Goal): Promise<void> {
    const db = getDatabase();
    const row = await db.getFirstAsync<{ completion_xp: number | null }>(
      'SELECT completion_xp FROM goals WHERE id = ?',
      [goal.id]
    );
    const stored = typeof row?.completion_xp === 'number' ? row.completion_xp : null;
    if (stored === null) {
      await GamificationService.subtractXP(goalCompletionXP(goal.targetValue), {
        source: XPSourceType.GOAL_COMPLETION,
        description: `📉 Goal dropped below completion: ${goal.title}`,
        sourceId: goal.id
      });
    } else if (stored > 0) {
      await GamificationService.subtractXP(stored, {
        source: XPSourceType.GOAL_COMPLETION,
        description: `📉 Goal dropped below completion: ${goal.title}`,
        sourceId: goal.id,
        metadata: { exactAmount: true },
      });
    }
    await db.runAsync('UPDATE goals SET completion_xp = NULL WHERE id = ?', [goal.id]);
    // An unpaid completion takes no XP back — no XP event (E32)
    refreshChallengeSoon(XPSourceType.GOAL_COMPLETION, goal.id);
    console.log(`📉 Goal completion reversed: ${goal.title} (-${stored ?? goalCompletionXP(goal.targetValue)} XP)`);
  }

  // ========================================
  // BULK OPERATIONS
  // ========================================

  async updateGoalOrder(goalOrders: Array<{ id: string; order: number }>): Promise<void> {
    try {
      const db = getDatabase();

      await db.withTransactionAsync(async () => {
        for (const { id, order } of goalOrders) {
          await db.runAsync(
            'UPDATE goals SET order_index = ?, updated_at = ? WHERE id = ?',
            [order, Date.now(), id]
          );
        }
      });

      console.log(`✅ SQLite updateGoalOrder: Updated ${goalOrders.length} goal orders`);
    } catch (error) {
      console.error('❌ SQLite updateGoalOrder error:', error);
      throw new StorageError(
        'Failed to update goal order',
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOALS
      );
    }
  }

  // ========================================
  // STATISTICS
  // ========================================

  async getCompletionRate(): Promise<number> {
    try {
      const db = getDatabase();
      const totalRow = await db.getFirstAsync<any>('SELECT COUNT(*) as count FROM goals');
      const completedRow = await db.getFirstAsync<any>(
        'SELECT COUNT(*) as count FROM goals WHERE status = ?',
        [GoalStatus.COMPLETED]
      );

      const total = totalRow?.count || 0;
      const completed = completedRow?.count || 0;

      if (total === 0) return 0;
      return (completed / total) * 100;
    } catch (error) {
      console.error('❌ SQLite getCompletionRate error:', error);
      throw new StorageError(
        'Failed to get goal completion rate',
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOALS
      );
    }
  }

  async getGoalStats(goalId: string): Promise<GoalStats> {
    try {
      const goal = await this.getById(goalId);
      if (!goal) {
        return {
          goalId,
          totalProgress: 0,
          progressEntries: 0,
          averageDaily: 0,
          daysActive: 0,
          daysWithProgress: 0,
          completionPercentage: 0,
          isOnTrack: false,
          timelineStatus: 'onTrack' as GoalTimelineStatus,
        };
      }

      const progress = await this.getProgressByGoalId(goalId);

      const sortedProgress = progress.sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeA - timeB;
      });

      const totalProgress = sortedProgress.reduce((sum, entry) => {
        switch (entry.progressType) {
          case 'add':
            return sum + entry.value;
          case 'subtract':
            return sum - entry.value;
          case 'set':
            return entry.value;
          default:
            return sum;
        }
      }, 0);

      const progressEntries = sortedProgress.length;
      const startDate = new Date(goal.startDate);
      const todayDate = new Date();
      const daysActive = Math.ceil((todayDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

      const uniqueProgressDays = new Set(sortedProgress.map(p => p.date)).size;
      const averageDaily = uniqueProgressDays > 0 ? totalProgress / uniqueProgressDays : 0;
      const completionPercentage = fractionOf(goal) * 100;

      let estimatedCompletionDate: DateString | undefined;
      let isOnTrack = false;

      if (goal.targetDate && averageDaily > 0) {
        const remainingValue = goal.targetValue - totalProgress;
        const daysToComplete = Math.ceil(remainingValue / averageDaily);
        const estimatedDate = new Date(todayDate.getTime() + daysToComplete * 24 * 60 * 60 * 1000);
        estimatedCompletionDate = estimatedDate.toISOString().split('T')[0] as DateString;

        let targetDate: Date;
        if (goal.targetDate.includes('.')) {
          const parts = goal.targetDate.split('.');
          if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
            targetDate = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
          } else {
            targetDate = new Date(goal.targetDate);
          }
        } else {
          targetDate = new Date(goal.targetDate);
        }
        isOnTrack = estimatedDate <= targetDate;
      }

      const timelineStatus = calculateTimelineStatus(estimatedCompletionDate, goal.targetDate);

      return {
        goalId,
        totalProgress,
        progressEntries,
        averageDaily,
        daysActive,
        daysWithProgress: uniqueProgressDays,
        completionPercentage,
        estimatedCompletionDate: estimatedCompletionDate || undefined,
        isOnTrack,
        timelineStatus,
      };
    } catch (error) {
      console.error(`❌ SQLite getGoalStats error (${goalId}):`, error);
      if (error instanceof StorageError) throw error;
      throw new StorageError(
        `Failed to get stats for goal ${goalId}`,
        STORAGE_ERROR_CODES.UNKNOWN,
        STORAGE_KEYS.GOALS
      );
    }
  }

  async cleanupInvalidData(): Promise<void> {
    // SQLite enforces data integrity at database level, no cleanup needed
    console.log('✅ SQLite cleanupInvalidData: Not needed (database enforces integrity)');
  }

  // ========================================
  // ACHIEVEMENT STATISTICS
  // ========================================

  async getAchievementStats(): Promise<{
    totalGoalsCompleted: number;
    totalGoalsCreated: number;
    bigGoalsCompleted: number;
    averageGoalValue: number;
    goalCompletionRate: number;
    totalProgressEntries: number;
    goalsWithProgressToday: number;
    consecutiveGoalProgressDays: number;
  }> {
    try {
      const db = getDatabase();
      const todayString = today();

      const allGoals = await this.getAll();
      const allProgress = await this.getAllProgress();

      const totalGoalsCreated = allGoals.length;
      const completedGoals = allGoals.filter(g => g.status === GoalStatus.COMPLETED);
      const totalGoalsCompleted = completedGoals.length;
      // Big by EFFORT (O-8, E16) — never by the paid amount, which a multiplier
      // inflates (a normal goal under 2× was paid 500). Before E16 the target decided.
      const entriesOf = (goalId: string) => allProgress.filter(p => p.goalId === goalId).length;
      const bigGoalsCompleted = completedGoals.filter(g => {
        if (typeof g.completionXp !== 'number') return g.targetValue >= BIG_GOAL_TARGET;
        const start = goalDate(g.startDate);
        const done = goalDate(g.completedDate);
        const days = start && done ? daysBetween(start, done) : 0;
        return goalCompletionXPByEffort(days, entriesOf(g.id)) === XP_REWARDS.GOALS.BIG_GOAL_COMPLETION;
      }).length;

      const averageGoalValue = totalGoalsCreated > 0
        ? allGoals.reduce((sum, g) => sum + g.targetValue, 0) / totalGoalsCreated
        : 0;

      const goalCompletionRate = totalGoalsCreated > 0
        ? (totalGoalsCompleted / totalGoalsCreated) * 100
        : 0;

      const totalProgressEntries = allProgress.length;
      const todayProgress = allProgress.filter(p => p.date === todayString);
      const uniqueGoalsWithProgressToday = new Set(todayProgress.map(p => p.goalId)).size;

      const consecutiveGoalProgressDays = await this.calculateConsecutiveProgressDays();

      return {
        totalGoalsCompleted,
        totalGoalsCreated,
        bigGoalsCompleted,
        averageGoalValue: Math.round(averageGoalValue),
        goalCompletionRate: Math.round(goalCompletionRate * 100) / 100,
        totalProgressEntries,
        goalsWithProgressToday: uniqueGoalsWithProgressToday,
        consecutiveGoalProgressDays,
      };
    } catch (error) {
      console.error('❌ SQLite getAchievementStats error:', error);
      return {
        totalGoalsCompleted: 0,
        totalGoalsCreated: 0,
        bigGoalsCompleted: 0,
        averageGoalValue: 0,
        goalCompletionRate: 0,
        totalProgressEntries: 0,
        goalsWithProgressToday: 0,
        consecutiveGoalProgressDays: 0,
      };
    }
  }

  private async calculateConsecutiveProgressDays(): Promise<number> {
    try {
      const allProgress = await this.getAllProgress();
      if (allProgress.length === 0) return 0;

      const progressDates = [...new Set(allProgress.map(p => p.date))]
        .sort((a, b) => b.localeCompare(a));

      if (progressDates.length === 0) return 0;

      const todayString = today();
      let consecutiveDays = 0;
      let currentDate = new Date(todayString);

      for (const dateString of progressDates) {
        const expectedDateString = currentDate.toISOString().split('T')[0];

        if (dateString === expectedDateString) {
          consecutiveDays++;
          currentDate.setDate(currentDate.getDate() - 1);
        } else {
          break;
        }
      }

      return consecutiveDays;
    } catch (error) {
      console.error('❌ SQLite calculateConsecutiveProgressDays error:', error);
      return 0;
    }
  }

  // ========================================
  // WEEKLY CHALLENGE SUPPORT
  // ========================================

  async getMaxGoalTargetValue(): Promise<number> {
    try {
      const db = getDatabase();

      // The biggest goal by its size either way, |target − start| (E16): a debt
      // 1 000 000 → 0 is a big goal although its target is 0.
      const row = await db.getFirstAsync<any>(
        `SELECT MAX(CASE WHEN kind = 'measure' THEN ABS(target_value - start_value) ELSE target_value END) as max_value FROM goals`
      );

      return row?.max_value || 0;
    } catch (error) {
      console.error('❌ SQLite getMaxGoalTargetValue error:', error);
      return 0;
    }
  }
}

// Singleton instance
export const sqliteGoalStorage = new SQLiteGoalStorage();

/**
 * The XP a new progress entry really got, from its XP call's result: the
 * granted amount (multiplier included), negative for a subtraction, 0 when
 * refused (the daily cap) or when no XP was due (no call: "set" on a count
 * goal, a reading further from the target). Null when the amount cannot be
 * known — its delete then keeps the old reversal.
 */
export function awardedXP(
  result: { success?: boolean; xpGained?: number } | undefined
): number | null {
  if (!result) return 0;
  if (result.success === false) return 0;
  return typeof result.xpGained === 'number' ? Math.round(result.xpGained) : null;
}

/**
 * One row of `goals` → a Goal: the ONE mapping getAll, getById and getByStatus
 * share (three copies made a new column easy to forget in one of them).
 */
export function rowToGoal(row: any): Goal {
  return {
    id: row.id,
    title: row.title,
    description: row.description || undefined,
    unit: row.unit,
    targetValue: row.target_value,
    currentValue: row.current_value,
    targetDate: row.target_date || undefined,
    category: row.category,
    status: row.status as GoalStatus,
    order: row.order_index,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    // completed_at is stored as epoch millis — map back to the LOCAL
    // DateString the Goal type declares (raw number broke the completion
    // modal display and achievement timeframe string comparisons, N-5.3b)
    completedDate: row.completed_at ? formatDateToString(new Date(row.completed_at)) : undefined,
    startDate: row.start_date || formatDateToString(new Date(row.created_at)),
    // E16: a goal from before the columns existed is a count goal from 0.
    kind: row.kind === 'measure' ? 'measure' : 'count',
    startValue: typeof row.start_value === 'number' ? row.start_value : 0,
    completionXp: typeof row.completion_xp === 'number' ? row.completion_xp : null,
  };
}

/**
 * getProgressByGoalId lists newest first (date DESC, created_at DESC, rowid
 * DESC). The replay sorts by date and time but keeps the given order on a tie
 * (two entries written in the same millisecond) — so it must get them oldest
 * first, the order they were inserted.
 */
function oldestFirst<T>(entries: T[]): T[] {
  return [...entries].reverse();
}
