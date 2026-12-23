/**
 * SQLiteHabitStorage - SQLite implementation for Habits
 * Phase 1.2.4 - Replace AsyncStorage with SQLite for habits
 */

import { Habit, HabitCompletion, CreateHabitInput, ScheduleTimeline, HabitPausePeriod } from '../../types/habit';
import { DateString, DayOfWeek } from '../../types/common';
import { formatDateToString, addDays } from '../../utils/date';
import { getDatabase } from '../database/init';
import { GamificationService } from '../gamificationService';
import { XPSourceType } from '../../types/gamification';
import { XP_REWARDS } from '../../constants/gamification';
import { refreshChallengeSoon } from '../challengeRefresh';

export class SQLiteHabitStorage {
  private db: ReturnType<typeof getDatabase> | null = null;

  private getDb() {
    if (!this.db) {
      this.db = getDatabase();
    }
    return this.db;
  }

  // ========================================
  // HABITS CRUD
  // ========================================

  async getAll(): Promise<Habit[]> {
    try {
      const db = this.getDb();
      const rows = await db.getAllAsync<any>(
        `SELECT * FROM habits WHERE is_archived = 0 ORDER BY order_index ASC`
      );

      console.log(`📊 SQLite getAll: Found ${rows.length} habits in DB`);
      const habits = rows.map(row => this.rowToHabit(row));
      await this.attachScheduleHistories(habits);
      await this.attachPausePeriods(habits);
      console.log(`📊 SQLite getAll: Mapped to ${habits.length} Habit objects`);
      if (habits.length > 0 && habits[0]) {
        console.log(`📊 First habit:`, habits[0].name, habits[0].id);
      }

      return habits;
    } catch (error) {
      console.error('❌ SQLite getAll habits failed:', error);
      throw new Error(`Failed to get all habits: ${error}`);
    }
  }

  async getById(id: string): Promise<Habit | null> {
    try {
      const db = this.getDb();
      const row = await db.getFirstAsync<any>(
        `SELECT * FROM habits WHERE id = ?`,
        [id]
      );

      if (!row) return null;
      const habit = this.rowToHabit(row);
      const history = await this.getScheduleHistory(id);
      if (history) habit.scheduleHistory = history;
      await this.attachPausePeriods([habit]);
      return habit;
    } catch (error) {
      console.error(`❌ SQLite getById habit failed (${id}):`, error);
      throw new Error(`Failed to get habit: ${error}`);
    }
  }

  async create(input: CreateHabitInput): Promise<Habit> {
    try {
      const db = this.getDb();

      // Get max order
      const maxOrderRow = await db.getFirstAsync<{ maxOrder: number | null }>(
        `SELECT MAX(order_index) as maxOrder FROM habits`
      );
      const order = (maxOrderRow?.maxOrder ?? -1) + 1;

      const habitId = `habit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const now = Date.now();
      const scheduledDaysJson = JSON.stringify(input.scheduledDays);

      await db.runAsync(
        `INSERT INTO habits (id, name, color, icon, scheduled_days, order_index, is_active, description, created_at, updated_at, is_archived)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          habitId,
          input.name,
          input.color,
          input.icon,
          scheduledDaysJson,
          order,
          1, // is_active = true
          input.description || null,
          now,
          now,
          0, // is_archived = false
        ]
      );

      const habit = await this.getById(habitId);
      if (!habit) throw new Error('Failed to retrieve created habit');

      return habit;
    } catch (error) {
      console.error('❌ SQLite create habit failed:', error);
      throw new Error(`Failed to create habit: ${error}`);
    }
  }

  async update(id: string, updates: Partial<Habit>): Promise<Habit> {
    try {
      const db = this.getDb();

      // Get current habit
      const currentHabit = await this.getById(id);
      if (!currentHabit) {
        throw new Error(`Habit with id ${id} not found`);
      }

      // Check if scheduledDays changed - create schedule history entry
      if (updates.scheduledDays &&
          JSON.stringify(updates.scheduledDays) !== JSON.stringify(currentHabit.scheduledDays)) {

        // Local calendar date — toISOString() is UTC and would make a change
        // after local midnight effective from "yesterday"
        const today = formatDateToString(new Date());
        const scheduledDaysJson = JSON.stringify(updates.scheduledDays);

        // First change ever: seed the ORIGINAL schedule as effective since
        // creation, so dates before this change keep resolving to the
        // pre-change schedule ("MINULOST SE NEMĚNÍ"). Skipped when the habit
        // was created today — there is no pre-change past to preserve.
        const existing = await db.getFirstAsync<{ count: number }>(
          `SELECT COUNT(*) as count FROM habit_schedule_history WHERE habit_id = ?`,
          [id]
        );
        const creationDate = formatDateToString(
          currentHabit.createdAt instanceof Date ? currentHabit.createdAt : new Date(currentHabit.createdAt)
        );
        if ((existing?.count ?? 0) === 0 && creationDate !== today) {
          await db.runAsync(
            `INSERT INTO habit_schedule_history (id, habit_id, scheduled_days, effective_from_date, created_at)
             VALUES (?, ?, ?, ?, ?)`,
            [`${id}_${creationDate}_seed`, id, JSON.stringify(currentHabit.scheduledDays), creationDate, Date.now()]
          );
        }

        // A second change on the same day replaces that day's entry — the
        // timeline keeps one entry per effective date
        const sameDay = await db.getFirstAsync<{ id: string }>(
          `SELECT id FROM habit_schedule_history WHERE habit_id = ? AND effective_from_date = ?`,
          [id, today]
        );
        if (sameDay) {
          await db.runAsync(
            `UPDATE habit_schedule_history SET scheduled_days = ?, created_at = ? WHERE id = ?`,
            [scheduledDaysJson, Date.now(), sameDay.id]
          );
        } else {
          await db.runAsync(
            `INSERT INTO habit_schedule_history (id, habit_id, scheduled_days, effective_from_date, created_at)
             VALUES (?, ?, ?, ?, ?)`,
            [`${id}_${today}_${Date.now()}`, id, scheduledDaysJson, today, Date.now()]
          );
        }
      }

      // Pause / resume — record WHEN, so paused days never count as missed
      if (updates.isActive !== undefined && updates.isActive !== currentHabit.isActive) {
        await this.recordPauseChange(id, updates.isActive);
      }

      // Build UPDATE query dynamically
      const updateFields: string[] = [];
      const updateValues: any[] = [];

      if (updates.name !== undefined) {
        updateFields.push('name = ?');
        updateValues.push(updates.name);
      }
      if (updates.color !== undefined) {
        updateFields.push('color = ?');
        updateValues.push(updates.color);
      }
      if (updates.icon !== undefined) {
        updateFields.push('icon = ?');
        updateValues.push(updates.icon);
      }
      if (updates.scheduledDays !== undefined) {
        updateFields.push('scheduled_days = ?');
        updateValues.push(JSON.stringify(updates.scheduledDays));
      }
      if (updates.order !== undefined) {
        updateFields.push('order_index = ?');
        updateValues.push(updates.order);
      }
      if (updates.isActive !== undefined) {
        updateFields.push('is_active = ?');
        updateValues.push(updates.isActive ? 1 : 0);
      }
      if (updates.description !== undefined) {
        updateFields.push('description = ?');
        updateValues.push(updates.description);
      }

      // Always update updated_at
      updateFields.push('updated_at = ?');
      updateValues.push(Date.now());

      if (updateFields.length === 0) {
        return currentHabit;
      }

      updateValues.push(id); // WHERE id = ?

      await db.runAsync(
        `UPDATE habits SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );

      const updatedHabit = await this.getById(id);
      if (!updatedHabit) throw new Error('Failed to retrieve updated habit');

      return updatedHabit;
    } catch (error) {
      console.error(`❌ SQLite update habit failed (${id}):`, error);
      throw new Error(`Failed to update habit: ${error}`);
    }
  }

  async delete(id: string): Promise<void> {
    try {
      const db = this.getDb();

      // Soft delete - mark as archived
      await db.runAsync(
        `UPDATE habits SET is_archived = 1, updated_at = ? WHERE id = ?`,
        [Date.now(), id]
      );

      // Also delete related completions
      await this.deleteCompletionsByHabitId(id);

      // The completions went without any XP event — recount the monthly
      // challenge, or its counts and runs stay stale (E32 audit)
      refreshChallengeSoon(XPSourceType.HABIT_COMPLETION);
      refreshChallengeSoon(XPSourceType.HABIT_BONUS);
    } catch (error) {
      console.error(`❌ SQLite delete habit failed (${id}):`, error);
      throw new Error(`Failed to delete habit: ${error}`);
    }
  }

  async count(): Promise<number> {
    try {
      const db = this.getDb();
      const result = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM habits WHERE is_archived = 0`
      );
      return result?.count || 0;
    } catch (error) {
      console.error('❌ SQLite count habits failed:', error);
      throw new Error(`Failed to count habits: ${error}`);
    }
  }

  /**
   * Habits ever created, including soft-deleted (is_archived = 1) rows.
   * Used by creation-count achievements (habit-builder): "create 5 habits"
   * must stay earned-able even when the user deletes habits along the way.
   */
  async countCreatedTotal(): Promise<number> {
    try {
      const db = this.getDb();
      const result = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM habits`
      );
      return result?.count || 0;
    } catch (error) {
      console.error('❌ SQLite countCreatedTotal failed:', error);
      throw new Error(`Failed to count created habits: ${error}`);
    }
  }

  // ========================================
  // HABIT COMPLETIONS
  // ========================================

  async getAllCompletions(): Promise<HabitCompletion[]> {
    try {
      const db = this.getDb();
      const rows = await db.getAllAsync<any>(
        `SELECT * FROM habit_completions ORDER BY date DESC, created_at DESC`
      );

      return rows.map(row => this.rowToCompletion(row));
    } catch (error) {
      console.error('❌ SQLite getAllCompletions failed:', error);
      throw new Error(`Failed to get all completions: ${error}`);
    }
  }

  async getCompletionsByHabitId(habitId: string): Promise<HabitCompletion[]> {
    try {
      const db = this.getDb();
      const rows = await db.getAllAsync<any>(
        `SELECT * FROM habit_completions WHERE habit_id = ? ORDER BY date DESC`,
        [habitId]
      );

      return rows.map(row => this.rowToCompletion(row));
    } catch (error) {
      console.error(`❌ SQLite getCompletionsByHabitId failed (${habitId}):`, error);
      throw new Error(`Failed to get completions: ${error}`);
    }
  }

  async getCompletionsByDate(date: DateString): Promise<HabitCompletion[]> {
    try {
      const db = this.getDb();
      const rows = await db.getAllAsync<any>(
        `SELECT * FROM habit_completions WHERE date = ? ORDER BY created_at DESC`,
        [date]
      );

      return rows.map(row => this.rowToCompletion(row));
    } catch (error) {
      console.error(`❌ SQLite getCompletionsByDate failed (${date}):`, error);
      throw new Error(`Failed to get completions: ${error}`);
    }
  }

  async getCompletion(habitId: string, date: DateString): Promise<HabitCompletion | null> {
    try {
      const db = this.getDb();
      const row = await db.getFirstAsync<any>(
        `SELECT * FROM habit_completions WHERE habit_id = ? AND date = ?`,
        [habitId, date]
      );

      if (!row) return null;
      return this.rowToCompletion(row);
    } catch (error) {
      console.error(`❌ SQLite getCompletion failed (${habitId}, ${date}):`, error);
      throw new Error(`Failed to get completion: ${error}`);
    }
  }

  async createCompletion(
    habitId: string,
    date: DateString,
    isBonus: boolean = false,
    note?: string,
    completionId?: string
  ): Promise<HabitCompletion> {
    try {
      const db = this.getDb();

      // Check if completion already exists
      const existing = await this.getCompletion(habitId, date);
      if (existing) {
        throw new Error(`Completion for habit ${habitId} on ${date} already exists`);
      }

      const finalCompletionId = completionId || `completion_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const now = Date.now();

      await db.runAsync(
        `INSERT INTO habit_completions (
          id, habit_id, date, completed, is_bonus, completed_at, note,
          is_converted, converted_from_date, converted_to_date, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          finalCompletionId,
          habitId,
          date,
          1, // completed = true
          isBonus ? 1 : 0,
          now,
          note || null,
          0, // is_converted = false
          null,
          null,
          now,
          now,
        ]
      );

      // Award XP
      const habit = await this.getById(habitId);
      const xpAmount = isBonus ? XP_REWARDS.HABIT.BONUS_COMPLETION : XP_REWARDS.HABIT.SCHEDULED_COMPLETION;
      const xpSource = isBonus ? XPSourceType.HABIT_BONUS : XPSourceType.HABIT_COMPLETION;
      const description = isBonus ?
        `Completed bonus habit: ${habit?.name || 'Unknown'}` :
        `Completed scheduled habit: ${habit?.name || 'Unknown'}`;

      await GamificationService.addXP(xpAmount, {
        source: xpSource,
        description,
        sourceId: habitId
      });

      console.log(`✅ Habit completion created (+${xpAmount} XP)`);
      // A completion whose XP the daily limit refused sends no XP event — the
      // monthly challenge counts it all the same (E32)
      refreshChallengeSoon(xpSource, habitId);

      // Return the completion object directly (no need to query DB again)
      // This avoids READ-AFTER-WRITE consistency issues with SQLite WAL mode
      const completion: HabitCompletion = {
        id: finalCompletionId,
        habitId,
        date,
        completed: true,
        isBonus,
        completedAt: new Date(now),
        isConverted: false,
        createdAt: new Date(now),
        updatedAt: new Date(now),
      };
      if (note) completion.note = note;
      return completion;
    } catch (error) {
      console.error('❌ SQLite createCompletion failed:', error);
      throw new Error(`Failed to create completion: ${error}`);
    }
  }

  async updateCompletion(id: string, updates: Partial<HabitCompletion>): Promise<HabitCompletion> {
    try {
      const db = this.getDb();

      // Build UPDATE query
      const updateFields: string[] = [];
      const updateValues: any[] = [];

      if (updates.completed !== undefined) {
        updateFields.push('completed = ?');
        updateValues.push(updates.completed ? 1 : 0);
      }
      if (updates.isBonus !== undefined) {
        updateFields.push('is_bonus = ?');
        updateValues.push(updates.isBonus ? 1 : 0);
      }
      if (updates.note !== undefined) {
        updateFields.push('note = ?');
        updateValues.push(updates.note);
      }
      if (updates.isConverted !== undefined) {
        updateFields.push('is_converted = ?');
        updateValues.push(updates.isConverted ? 1 : 0);
      }
      if (updates.convertedFromDate !== undefined) {
        updateFields.push('converted_from_date = ?');
        updateValues.push(updates.convertedFromDate);
      }
      if (updates.convertedToDate !== undefined) {
        updateFields.push('converted_to_date = ?');
        updateValues.push(updates.convertedToDate);
      }

      // Always update updated_at
      updateFields.push('updated_at = ?');
      updateValues.push(Date.now());

      updateValues.push(id);

      await db.runAsync(
        `UPDATE habit_completions SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );

      // Get updated completion
      const row = await db.getFirstAsync<any>(
        `SELECT * FROM habit_completions WHERE id = ?`,
        [id]
      );

      if (!row) throw new Error(`Completion with id ${id} not found after update`);
      return this.rowToCompletion(row);
    } catch (error) {
      console.error(`❌ SQLite updateCompletion failed (${id}):`, error);
      throw new Error(`Failed to update completion: ${error}`);
    }
  }

  async deleteCompletion(id: string): Promise<void> {
    try {
      const db = this.getDb();

      // Get completion info for XP calculation
      const row = await db.getFirstAsync<any>(
        `SELECT * FROM habit_completions WHERE id = ?`,
        [id]
      );

      if (!row) {
        throw new Error(`Completion with id ${id} not found`);
      }

      const completion = this.rowToCompletion(row);
      const habit = await this.getById(completion.habitId);

      // Delete completion
      await db.runAsync(`DELETE FROM habit_completions WHERE id = ?`, [id]);

      // Subtract XP
      const xpAmount = completion.isBonus ? XP_REWARDS.HABIT.BONUS_COMPLETION : XP_REWARDS.HABIT.SCHEDULED_COMPLETION;
      const xpSource = completion.isBonus ? XPSourceType.HABIT_BONUS : XPSourceType.HABIT_COMPLETION;
      const description = completion.isBonus ?
        `Uncompleted bonus habit: ${habit?.name || 'Unknown'}` :
        `Uncompleted scheduled habit: ${habit?.name || 'Unknown'}`;

      await GamificationService.subtractXP(xpAmount, {
        source: xpSource,
        description,
        sourceId: completion.habitId,
        // Monthly Challenge tracker reverses variety/streak progress only for
        // deletions dated in the current day/week (N-3.6)
        metadata: { date: completion.date },
      });

      console.log(`✅ Habit completion deleted (-${xpAmount} XP)`);
    } catch (error) {
      console.error(`❌ SQLite deleteCompletion failed (${id}):`, error);
      throw new Error(`Failed to delete completion: ${error}`);
    }
  }

  async deleteCompletionsByHabitId(habitId: string): Promise<void> {
    try {
      const db = this.getDb();
      await db.runAsync(`DELETE FROM habit_completions WHERE habit_id = ?`, [habitId]);
    } catch (error) {
      console.error(`❌ SQLite deleteCompletionsByHabitId failed (${habitId}):`, error);
      throw new Error(`Failed to delete completions: ${error}`);
    }
  }

  async toggleCompletion(habitId: string, date: DateString, isBonus: boolean = false, completionId?: string): Promise<HabitCompletion | null> {
    try {
      const existingCompletion = await this.getCompletion(habitId, date);

      if (existingCompletion) {
        // If completed, remove the completion
        console.log(`🔄 Habit toggle: REMOVING completion for habit ${habitId} (${isBonus ? 'bonus' : 'scheduled'})`);
        await this.deleteCompletion(existingCompletion.id);
        return null;
      } else {
        // If not completed, create completion (XP will be awarded in createCompletion)
        console.log(`🔄 Habit toggle: CREATING completion for habit ${habitId} (${isBonus ? 'bonus' : 'scheduled'})`);
        return await this.createCompletion(habitId, date, isBonus, undefined, completionId);
      }
    } catch (error) {
      console.error(`❌ SQLite toggleCompletion failed (${habitId}, ${date}):`, error);
      throw new Error(`Failed to toggle completion: ${error}`);
    }
  }

  // ========================================
  // BULK OPERATIONS
  // ========================================

  async updateHabitOrder(habitOrders: { id: string; order: number }[]): Promise<void> {
    try {
      const db = this.getDb();

      await db.execAsync('BEGIN TRANSACTION;');

      try {
        for (const item of habitOrders) {
          await db.runAsync(
            `UPDATE habits SET order_index = ?, updated_at = ? WHERE id = ?`,
            [item.order, Date.now(), item.id]
          );
        }

        await db.execAsync('COMMIT;');
      } catch (error) {
        await db.execAsync('ROLLBACK;');
        throw error;
      }
    } catch (error) {
      console.error('❌ SQLite updateHabitOrder failed:', error);
      throw new Error(`Failed to update habit order: ${error}`);
    }
  }

  async getUniqueHabitsCompletedOnDate(date: DateString): Promise<string[]> {
    try {
      const completions = await this.getCompletionsByDate(date);
      const uniqueHabitIds = [...new Set(completions.map(c => c.habitId))];
      return uniqueHabitIds;
    } catch (error) {
      console.error('❌ SQLite getUniqueHabitsCompletedOnDate error:', error);
      return [];
    }
  }

  // ========================================
  // HELPER METHODS
  // ========================================

  private rowToHabit(row: any): Habit {
    const scheduledDays: DayOfWeek[] = JSON.parse(row.scheduled_days);

    return {
      id: row.id,
      name: row.name,
      color: row.color,
      icon: row.icon,
      scheduledDays,
      isActive: row.is_active === 1,
      description: row.description || undefined,
      order: row.order_index,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      // scheduleHistory attached by getAll/getById (attachScheduleHistories)
    };
  }

  /**
   * Attach schedule timelines to habit objects in one batch query.
   * Without the timeline every historical calculation silently falls back
   * to the CURRENT scheduledDays (habitImmutability.getScheduledDaysForDate),
   * which breaks the "MINULOST SE NEMĚNÍ" principle.
   */
  private async attachScheduleHistories(habits: Habit[]): Promise<void> {
    if (habits.length === 0) return;

    const db = this.getDb();
    const rows = await db.getAllAsync<any>(
      `SELECT habit_id, scheduled_days, effective_from_date FROM habit_schedule_history
       ORDER BY effective_from_date ASC, created_at ASC`
    );
    if (rows.length === 0) return;

    const byHabit = new Map<string, ScheduleTimeline>();
    for (const row of rows) {
      const entry = {
        scheduledDays: JSON.parse(row.scheduled_days) as DayOfWeek[],
        effectiveFromDate: row.effective_from_date as DateString,
      };
      const timeline = byHabit.get(row.habit_id);
      if (timeline) {
        timeline.entries.push(entry);
      } else {
        byHabit.set(row.habit_id, { entries: [entry] });
      }
    }

    for (const habit of habits) {
      const timeline = byHabit.get(habit.id);
      if (timeline) habit.scheduleHistory = timeline;
    }
  }

  /**
   * Open or close a pause period when the habit is paused / resumed.
   *
   * - Pause: the period starts today — unless the habit was already completed
   *   today, then tomorrow, so today's completion stays a scheduled one.
   * - Resume: the open period ends today (exclusive), so today is a normal
   *   scheduled day again. A period that never covered a whole day (paused and
   *   resumed the same day) is removed instead of being kept empty.
   */
  private async recordPauseChange(habitId: string, isActive: boolean): Promise<void> {
    const db = this.getDb();
    const today = formatDateToString(new Date());

    const openPeriod = await db.getFirstAsync<{ id: string; start_date: string }>(
      `SELECT id, start_date FROM habit_pause_periods WHERE habit_id = ? AND end_date IS NULL`,
      [habitId]
    );

    if (!isActive) {
      if (openPeriod) return; // already paused

      const completedToday = await db.getFirstAsync<{ id: string }>(
        `SELECT id FROM habit_completions WHERE habit_id = ? AND date = ?`,
        [habitId, today]
      );
      const startDate = completedToday ? (addDays(today, 1) as DateString) : today;

      await db.runAsync(
        `INSERT INTO habit_pause_periods (id, habit_id, start_date, end_date, created_at)
         VALUES (?, ?, ?, NULL, ?)`,
        [`${habitId}_pause_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`, habitId, startDate, Date.now()]
      );
      return;
    }

    if (!openPeriod) return; // nothing to close

    if (openPeriod.start_date >= today) {
      await db.runAsync(`DELETE FROM habit_pause_periods WHERE id = ?`, [openPeriod.id]);
    } else {
      await db.runAsync(
        `UPDATE habit_pause_periods SET end_date = ? WHERE id = ?`,
        [today, openPeriod.id]
      );
    }
  }

  /** Attach pause periods to habit objects in one batch query. */
  private async attachPausePeriods(habits: Habit[]): Promise<void> {
    if (habits.length === 0) return;

    const db = this.getDb();
    const rows = await db.getAllAsync<{ habit_id: string; start_date: string; end_date: string | null }>(
      `SELECT habit_id, start_date, end_date FROM habit_pause_periods ORDER BY start_date ASC`
    );
    if (rows.length === 0) return;

    const byHabit = new Map<string, HabitPausePeriod[]>();
    for (const row of rows) {
      const period: HabitPausePeriod = { startDate: row.start_date as DateString };
      if (row.end_date) period.endDate = row.end_date as DateString;
      const periods = byHabit.get(row.habit_id);
      if (periods) {
        periods.push(period);
      } else {
        byHabit.set(row.habit_id, [period]);
      }
    }

    for (const habit of habits) {
      const periods = byHabit.get(habit.id);
      if (periods) habit.pausePeriods = periods;
    }
  }

  private rowToCompletion(row: any): HabitCompletion {
    const completion: HabitCompletion = {
      id: row.id,
      habitId: row.habit_id,
      date: row.date as DateString,
      completed: row.completed === 1,
      isBonus: row.is_bonus === 1,
      isConverted: row.is_converted === 1,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
    if (row.completed_at) completion.completedAt = new Date(row.completed_at);
    if (row.note) completion.note = row.note;
    if (row.converted_from_date) completion.convertedFromDate = row.converted_from_date as DateString;
    if (row.converted_to_date) completion.convertedToDate = row.converted_to_date as DateString;
    return completion;
  }

  // ========================================
  // SCHEDULE HISTORY
  // ========================================

  async getScheduleHistory(habitId: string): Promise<ScheduleTimeline | undefined> {
    try {
      const db = this.getDb();
      const rows = await db.getAllAsync<any>(
        `SELECT * FROM habit_schedule_history WHERE habit_id = ? ORDER BY effective_from_date ASC, created_at ASC`,
        [habitId]
      );

      if (rows.length === 0) return undefined;

      const entries = rows.map(row => ({
        scheduledDays: JSON.parse(row.scheduled_days) as DayOfWeek[],
        effectiveFromDate: row.effective_from_date as DateString,
      }));

      return { entries };
    } catch (error) {
      console.error(`❌ SQLite getScheduleHistory failed (${habitId}):`, error);
      return undefined;
    }
  }
}

// Export singleton instance
export const sqliteHabitStorage = new SQLiteHabitStorage();
