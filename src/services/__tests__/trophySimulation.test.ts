// Trophy simulation (E29e) — three kinds of user through the REAL app services
//
// The approved catalog (achievements-rework-plan.md, Petr 2026-10-31) was
// sized with a day-by-day model, not with the app. This suite walks three
// kinds of user through the real storages (which also pay the real XP), the
// real loyalty tracker and the real trophy check, on the real in-memory
// SQLite, and records which trophies unlock on which day.
//
// What it guards (the promises of the rework):
//   * on day one only COMMON trophies can unlock — even for an over-active user;
//   * goal trophies wait until the completed goal is a week old (E29c);
//   * no single day ever brings a flood of trophies.
//
// Only Date is faked (timers stay real, the SQLite mock is synchronous).

import { AchievementService } from '../achievementService';
import { AchievementStorage } from '../achievementStorage';
import { AchievementIntegration } from '../achievementIntegration';
import { LoyaltyService } from '../loyaltyService';
import { getGoalStorageImpl, getGratitudeStorageImpl, getHabitStorageImpl } from '../../config/featureFlags';
import { CORE_ACHIEVEMENTS } from '../../constants/achievementCatalog';
import { AchievementRarity } from '../../types/gamification';
import { DayOfWeek, HabitColor, HabitIcon } from '../../types/common';
import { GoalCategory } from '../../types/goal';
import { today } from '../../utils/date';
import { getDatabase } from '../database/init';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('uuid', () => ({ v4: () => `uuid-${Math.random().toString(36).slice(2)}` }));

const habits = getHabitStorageImpl();
const journal = getGratitudeStorageImpl();
const goals = getGoalStorageImpl();

const RARITY = new Map(CORE_ACHIEVEMENTS.map(a => [a.id, a.rarity]));
const ALL_DAYS = Object.values(DayOfWeek);
const LONG_TEXT = 'Today I am grateful for '.padEnd(230, 'a quiet morning, a long walk and time to think. ');

/** Fake only Date; every timer stays real. */
const DATE_ONLY = {
  doNotFake: [
    'hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame',
    'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback', 'setImmediate',
    'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout',
  ] as const,
};

function setDay(day: number): void {
  // Day 1 = 2026-03-02 (a Monday), 10:00 local.
  jest.setSystemTime(new Date(2026, 2, 1 + day, 10, 0, 0));
}

interface DayPlan {
  newHabits: number;      // habits created this day
  completeHabits: number; // how many of the existing habits are checked off
  entries: number;        // journal entries (4th and later are bonus)
  longEntry: boolean;     // one entry of 200+ characters
  newGoal: boolean;       // create a goal (target 1) …
  completeGoal: boolean;  // … and complete the oldest open goal
}

type Plan = (day: number) => DayPlan;

const REST: DayPlan = { newHabits: 0, completeHabits: 0, entries: 0, longEntry: false, newGoal: false, completeGoal: false };

/** 3 habits, active 4 days out of 5, a bonus entry now and then, one goal a month. */
const regular: Plan = day => {
  if (day % 5 === 0) return REST;
  return {
    newHabits: day === 1 ? 3 : 0,
    completeHabits: 3,
    entries: day % 6 === 0 ? 4 : 3,
    longEntry: day % 10 === 0,
    newGoal: day === 1,
    completeGoal: day === 28,
  };
};

/** 5 habits, active almost daily, frequent bonus entries, a goal completed within a month. */
const active: Plan = day => {
  if (day % 9 === 0) return REST;
  return {
    newHabits: day === 1 ? 5 : 0,
    completeHabits: 5,
    entries: day % 2 === 0 ? 5 : 3,
    longEntry: day % 3 === 0,
    newGoal: day === 1 || day === 15,
    completeGoal: day === 20,
  };
};

/** 7 habits at once, 13 entries a day for the first three days, a goal every week. */
const overActive: Plan = day => ({
  newHabits: day === 1 ? 7 : 0,
  completeHabits: 7,
  entries: day <= 3 ? 13 : 6,
  longEntry: true,
  newGoal: day === 1 || day % 7 === 0,
  completeGoal: true,
});

interface Timeline {
  byDay: Map<number, string[]>;
}

let habitIds: string[] = [];

/** One trophy check, the way the contexts run it after an action. */
async function check(): Promise<void> {
  await AchievementService.runBatchAchievementCheck({ forceUpdate: true });
}

async function unlockedIds(): Promise<Set<string>> {
  return new Set((await AchievementStorage.getUserAchievements()).unlockedAchievements);
}

async function live(plan: Plan, days: number): Promise<Timeline> {
  const byDay = new Map<number, string[]>();
  habitIds = [];
  for (let day = 1; day <= days; day++) {
    setDay(day);
    const before = await unlockedIds();
    const p = plan(day);
    const date = today();
    const anything = p.newHabits + p.completeHabits + p.entries > 0 || p.newGoal || p.completeGoal;
    if (anything) await LoyaltyService.trackDailyActivity();

    for (let i = 0; i < p.newHabits; i++) {
      const h = await habits.create({
        name: `Habit ${habitIds.length + 1}`,
        color: HabitColor.BLUE,
        icon: HabitIcon.BOOK,
        scheduledDays: ALL_DAYS,
      });
      habitIds.push(h.id);
      await check();
    }
    for (const id of habitIds.slice(0, p.completeHabits)) {
      await habits.toggleCompletion(id, date, false);
      await check();
    }
    for (let i = 0; i < p.entries; i++) {
      await journal.create({
        content: p.longEntry && i === 0 ? LONG_TEXT : `Entry ${i + 1} of day ${day}`,
        type: 'gratitude',
        date,
      });
      await journal.calculateAndUpdateStreak();
      await check();
    }
    if (p.newGoal) {
      await goals.create({ title: `Goal day ${day}`, unit: 'times', targetValue: 1, category: GoalCategory.PERSONAL });
      await check();
    }
    if (p.completeGoal) {
      const open = (await goals.getActiveGoals()).sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
      if (open[0]) {
        await goals.addProgress({ goalId: open[0].id, value: 1, note: '', date, progressType: 'add' });
        await check();
      }
    }
    const after = await unlockedIds();
    byDay.set(day, [...after].filter(id => !before.has(id)));
  }
  return { byDay };
}

function dayOf(t: Timeline, id: string): number | undefined {
  for (const [day, ids] of t.byDay) if (ids.includes(id)) return day;
  return undefined;
}

describe('Trophy simulation through the real services (E29e)', () => {
  // A fresh install's database: captured once, restored before every user.
  // (The storages keep their database handle, so tables are refilled, not reopened.)
  let freshInstall: Array<{ name: string; rows: Record<string, unknown>[] }> = [];

  beforeAll(async () => {
    const db = getDatabase();
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'"
    );
    freshInstall = [];
    for (const { name } of tables) {
      freshInstall.push({ name, rows: await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM "${name}"`) });
    }
  });

  async function freshInstallNow(): Promise<void> {
    const db = getDatabase();
    for (const { name, rows } of freshInstall) {
      await db.runAsync(`DELETE FROM "${name}"`);
      for (const row of rows) {
        const cols = Object.keys(row);
        await db.runAsync(
          `INSERT INTO "${name}" (${cols.map(c => `"${c}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
          cols.map(c => row[c]) as any
        );
      }
    }
    await AsyncStorage.clear();
    AchievementIntegration.streakMemo = null;
  }

  const timelines = new Map<string, Timeline>();
  const USERS: Array<[string, Plan]> = [['regular', regular], ['active', active], ['over-active', overActive]];

  // One 30-day life per user, each on a fresh install; the tests below only read the results.
  beforeAll(async () => {
    for (const [name, plan] of USERS) {
      await freshInstallNow();
      jest.useFakeTimers(DATE_ONLY as any);
      timelines.set(name, await live(plan, 30));
      jest.useRealTimers();
    }
  }, 180000);

  test.each(USERS.map(([name]) => name))('%s user: day one brings only common trophies', name => {
    const dayOne = timelines.get(name)!.byDay.get(1)!;
    expect(dayOne.length).toBeGreaterThan(0);
    expect(dayOne.filter(id => RARITY.get(id) !== AchievementRarity.COMMON)).toEqual([]);
  });

  test.each(USERS.map(([name]) => name))('%s user: no day floods (≤ 6 trophies, ≤ 3 above common)', name => {
    for (const ids of timelines.get(name)!.byDay.values()) {
      expect(ids.length).toBeLessThanOrEqual(6);
      expect(ids.filter(id => RARITY.get(id) !== AchievementRarity.COMMON).length).toBeLessThanOrEqual(3);
    }
  });

  test('nobody gets a legendary trophy in the first month', () => {
    for (const t of timelines.values()) {
      const all = [...t.byDay.values()].flat();
      expect(all.filter(id => RARITY.get(id) === AchievementRarity.LEGENDARY)).toEqual([]);
    }
  });

  test('a goal completed on day one counts on the day it turns a week old (E29c)', () => {
    expect(dayOf(timelines.get('over-active')!, 'goal-getter')).toBe(8);
  });

  test('habit streak trophies unlock on the day the streak gets there', () => {
    // Daily habits kept every day: 7 → Weekly Warrior, 21 → Streak Champion, 30 → Monthly Master.
    const over = timelines.get('over-active')!;
    expect(dayOf(over, 'weekly-warrior')).toBe(7);
    expect(dayOf(over, 'streak-champion')).toBe(21);
    expect(dayOf(over, 'monthly-master')).toBe(30);
    expect(dayOf(timelines.get('active')!, 'weekly-warrior')).toBe(7);
    // Every 5th day missed → never 7 in a row.
    expect(dayOf(timelines.get('regular')!, 'weekly-warrior')).toBeUndefined();
  });
  test('a Mon/Wed/Fri habit counts its streak in planned days, like the habit detail', async () => {
    await freshInstallNow();
    jest.useFakeTimers(DATE_ONLY as any);
    try {
      setDay(1); // Monday
      const h = await habits.create({
        name: 'Gym',
        color: HabitColor.RED,
        icon: HabitIcon.DUMBBELL,
        scheduledDays: [DayOfWeek.MONDAY, DayOfWeek.WEDNESDAY, DayOfWeek.FRIDAY],
      });
      // Seven planned days kept: Mon/Wed/Fri, Mon/Wed/Fri, Mon (days 1…15).
      for (const day of [1, 3, 5, 8, 10, 12, 15]) {
        setDay(day);
        await habits.toggleCompletion(h.id, today(), false);
      }
      expect(await AchievementIntegration.getMaxHabitStreak()).toBe(7);

      // Week 3: Wednesday (day 17) missed, Friday (19) kept, Saturday (20) done as a
      // make-up that rescues Wednesday, Monday (22) kept → 7 + Wed + Fri + Mon = 10.
      for (const day of [19, 20, 22]) {
        setDay(day);
        await habits.toggleCompletion(h.id, today(), day === 20);
      }
      expect(await AchievementIntegration.getMaxHabitStreak()).toBe(10);

      // A missed planned day without a make-up ends the run; the best one stays.
      for (const day of [29, 31]) { // Mon 29 kept after Wed 24 + Fri 26 missed; Wed 31
        setDay(day);
        await habits.toggleCompletion(h.id, today(), false);
      }
      expect(await AchievementIntegration.getMaxHabitStreak()).toBe(10);
    } finally {
      jest.useRealTimers();
    }
  });
  test('one check shares the habit streak; any change to the habit data recomputes it', async () => {
    await freshInstallNow();
    jest.useFakeTimers(DATE_ONLY as any);
    const compute = jest.spyOn(AchievementIntegration as any, 'computeMaxHabitStreak');
    try {
      setDay(1);
      const h = await habits.create({ name: 'Walk', color: HabitColor.GREEN, icon: HabitIcon.BOOK, scheduledDays: ALL_DAYS });
      await habits.toggleCompletion(h.id, today(), false);
      compute.mockClear();

      // A trophy check asks several times in a row → computed once.
      expect(await AchievementIntegration.getMaxHabitStreak()).toBe(1);
      expect(await AchievementIntegration.getMaxHabitStreak()).toBe(1);
      expect(await AchievementIntegration.getMaxHabitStreak()).toBe(1);
      expect(compute).toHaveBeenCalledTimes(1);

      // Next day's check-off changes the data → a fresh number.
      setDay(2);
      await habits.toggleCompletion(h.id, today(), false);
      expect(await AchievementIntegration.getMaxHabitStreak()).toBe(2);
      // Undoing it (row deleted) changes it again.
      await habits.toggleCompletion(h.id, today(), false);
      expect(await AchievementIntegration.getMaxHabitStreak()).toBe(1);
      // A schedule change alone (habit row updated) is seen too.
      compute.mockClear();
      await habits.update(h.id, { scheduledDays: [DayOfWeek.MONDAY] });
      await AchievementIntegration.getMaxHabitStreak();
      expect(compute).toHaveBeenCalledTimes(1);
    } finally {
      compute.mockRestore();
      jest.useRealTimers();
    }
  });
});
