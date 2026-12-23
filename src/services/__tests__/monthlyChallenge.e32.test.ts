/**
 * E32 — audit of the monthly challenges (2026-12-20). Runs against the real
 * in-memory SQLite.
 *
 * - Values read from what the user really did (stored completions, entries,
 *   goal logs, goals), not guessed from in-memory day guards: an undo can no
 *   longer take a day that other habits / goals still hold.
 * - Depth Explorer (R2): the user's usual number of entries, each longer than
 *   their own frozen length bar, at most 3 a day.
 * - Milestones are a latch: a milestone paid once is never paid again.
 * - Targets fit the days that are really left (a challenge made mid-month).
 */
import { MonthlyProgressTracker } from '../monthlyProgressTracker';
import { MonthlyChallengeService } from '../monthlyChallengeService';
import { sqliteChallengeStorage } from '../storage/SQLiteChallengeStorage';
import { getDatabase } from '../database/init';
import { deepEntryMinLength } from '../challengeMetrics';
import {
  AchievementCategory,
  MonthlyChallenge,
  MonthlyChallengeProgress,
  MonthlyChallengeRequirement,
  MonthlyChallengeTemplate,
} from '../../types/gamification';
import { UserActivityBaseline } from '../userActivityTracker';

jest.mock('react-native', () => ({
  DeviceEventEmitter: { emit: jest.fn(), addListener: jest.fn(() => ({ remove: jest.fn() })) },
  AppState: { currentState: 'active', addEventListener: jest.fn(() => ({ remove: jest.fn() })) },
}));

const NOW = new Date(2026, 11, 20, 12, 0); // Sunday 2026-12-20

function requirement(trackingKey: string, target: number, extra: Partial<MonthlyChallengeRequirement> = {}) {
  return {
    type: 'habits',
    description: '',
    trackingKey,
    target,
    baselineValue: 0,
    scalingMultiplier: 1,
    progressMilestones: [0.25, 0.5, 0.75],
    ...extra,
  } as MonthlyChallengeRequirement;
}

function challenge(req: MonthlyChallengeRequirement, extra: Partial<MonthlyChallenge> = {}): MonthlyChallenge {
  return {
    id: `e32_${req.trackingKey}`,
    title: 'x',
    description: '',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    baseXPReward: 500,
    starLevel: 2,
    category: AchievementCategory.HABITS,
    requirements: [req],
    userBaselineSnapshot: {
      month: '2026-12',
      analysisStartDate: '2026-11-01',
      analysisEndDate: '2026-11-30',
      dataQuality: 'complete',
      totalActiveDays: 30,
    },
    scalingFormula: 'test',
    isActive: true,
    generationReason: 'scheduled',
    categoryRotation: [],
    templateId: 'habits_consistency_master',
    createdAt: new Date(2026, 11, 1, 8, 0),
    updatedAt: new Date(2026, 11, 1, 8, 0),
    ...extra,
  } as MonthlyChallenge;
}

function emptyProgress(c: MonthlyChallenge): MonthlyChallengeProgress {
  return { challengeId: c.id, progress: {} } as unknown as MonthlyChallengeProgress;
}

/** Runs the stored-facts step and returns the value of the challenge's key. */
async function derived(c: MonthlyChallenge): Promise<number | undefined> {
  const progress = emptyProgress(c);
  await (MonthlyProgressTracker as any).deriveStoredValues(c, progress);
  return progress.progress[c.requirements[0]!.trackingKey];
}

let seq = 0;
const db = () => getDatabase();
const ms = (date: string) => new Date(`${date}T10:00:00`).getTime();

async function habitDone(habitId: string, date: string) {
  await db().runAsync(
    'INSERT INTO habit_completions (id, habit_id, date, completed, is_bonus, created_at, updated_at) VALUES (?, ?, ?, 1, 0, ?, ?)',
    [`hc${++seq}`, habitId, date, ms(date), ms(date)]
  );
}
async function habitUndone(habitId: string, date: string) {
  await db().runAsync('DELETE FROM habit_completions WHERE habit_id = ? AND date = ?', [habitId, date]);
}
async function entry(date: string, order: number, length: number): Promise<string> {
  const id = `je${++seq}`;
  await db().runAsync(
    "INSERT INTO journal_entries (id, text, type, date, gratitude_number, created_at, updated_at) VALUES (?, ?, 'gratitude', ?, ?, ?, ?)",
    [id, 'x'.repeat(length), date, order, ms(date), ms(date)]
  );
  return id;
}
async function goalLog(goalId: string, date: string, value: number, type: 'add' | 'subtract' | 'set' = 'add') {
  const id = `gp${++seq}`;
  await db().runAsync(
    'INSERT INTO goal_progress (id, goal_id, value, date, progress_type, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, goalId, value, date, type, ms(date), ms(date)]
  );
  return id;
}
async function goal(id: string, createdOn: string, status: 'active' | 'completed' = 'active', completedOn?: string) {
  await db().runAsync(
    `INSERT INTO goals (id, title, unit, target_value, current_value, category, status, order_index, start_date, created_at, updated_at, completed_at)
     VALUES (?, ?, 'x', 10, 0, 'personal', ?, 0, ?, ?, ?, ?)`,
    [id, id, status, createdOn, ms(createdOn), ms(createdOn), completedOn ? ms(completedOn) : null]
  );
}
async function habit(id: string, scheduledDays: string[]) {
  await db().runAsync(
    `INSERT INTO habits (id, name, color, icon, scheduled_days, order_index, is_active, created_at, updated_at, is_archived)
     VALUES (?, ?, 'blue', 'star', ?, 0, 1, ?, ?, 0)`,
    [id, id, JSON.stringify(scheduledDays), ms('2026-11-01'), ms('2026-11-01')]
  );
}

beforeEach(async () => {
  jest.useFakeTimers({
    now: NOW,
    doNotFake: ['setTimeout', 'setImmediate', 'nextTick', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask'],
  });
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
  for (const table of [
    'habit_completions',
    'habits',
    'journal_entries',
    'goal_progress',
    'goals',
    'challenge_daily_snapshots',
    'challenge_requirements',
    'monthly_challenges',
  ]) {
    await db().runAsync(`DELETE FROM ${table}`);
  }
  await habit('h1', []);
  await habit('h2', []);
  await habit('h3', []);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

// ---------------------------------------------------------------------------
// Values from the stored facts
// ---------------------------------------------------------------------------

describe('Streak Builder reads its run from the stored completions', () => {
  test('unchecking ONE of two habits today keeps the day (and the run)', async () => {
    for (const d of ['2026-12-18', '2026-12-19', '2026-12-20']) {
      await habitDone('h1', d);
      await habitDone('h2', d);
    }
    await habitUndone('h1', '2026-12-20');
    expect(await derived(challenge(requirement('habit_streak_days', 20)))).toBe(3);
  });

  test('a missed day breaks the run; today without anything yet does not', async () => {
    await habitDone('h1', '2026-12-15');
    await habitDone('h1', '2026-12-17');
    await habitDone('h1', '2026-12-18');
    await habitDone('h1', '2026-12-19');
    expect(await derived(challenge(requirement('habit_streak_days', 20)))).toBe(3);
  });

  test('undo + redo on the first day of the run does not break it', async () => {
    await habitDone('h1', '2026-12-19');
    await habitUndone('h1', '2026-12-19');
    await habitDone('h1', '2026-12-19');
    await habitDone('h1', '2026-12-20');
    expect(await derived(challenge(requirement('habit_streak_days', 20)))).toBe(2);
  });

  test('days before the challenge was made never count', async () => {
    for (const d of ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']) await habitDone('h1', d);
    const late = challenge(requirement('habit_streak_days', 20), { createdAt: new Date(2026, 11, 10, 9, 0) });
    // (run ends on the 11th, so it is broken today — check the window instead)
    await habitDone('h1', '2026-12-12');
    for (let day = 13; day <= 20; day++) await habitDone('h1', `2026-12-${day}`);
    expect(await derived(late)).toBe(11); // 10th..20th, not from the 8th
  });
});

describe('Variety Champion counts only habits that stayed done', () => {
  test('a mis-tapped habit (checked, then unchecked) takes no slot', async () => {
    await habitDone('h1', '2026-12-14'); // Monday week 14–20
    await habitDone('h2', '2026-12-15');
    await habitDone('h3', '2026-12-16');
    await habitUndone('h3', '2026-12-16');
    await habitDone('h1', '2026-12-07'); // previous week
    expect(await derived(challenge(requirement('unique_weekly_habits', 20)))).toBe(3);
  });
});

describe('Progress Champion counts days with a step forward', () => {
  test("deleting another goal's entry keeps the day; backdated logs count on their date", async () => {
    await goal('gA', '2026-11-01');
    await goal('gB', '2026-11-01');
    await goalLog('gA', '2026-12-18', 2);
    const other = await goalLog('gB', '2026-12-18', 1);
    await db().runAsync('DELETE FROM goal_progress WHERE id = ?', [other]);
    await goalLog('gA', '2026-12-10', 1); // logged later, dated the 10th
    await goalLog('gA', '2026-12-19', 3, 'subtract'); // a step back is no progress
    expect(await derived(challenge(requirement('daily_goal_progress', 20)))).toBe(2);
  });
});

describe('Depth Explorer (R2): long entries, at most 3 a day', () => {
  const deep = (minEntryLength: number) =>
    challenge(requirement('deep_journal_entries', 20, { minEntryLength }), { templateId: 'journal_depth_explorer' });

  test('only entries at or over the bar count, and 3 a day at most', async () => {
    for (let order = 1; order <= 5; order++) await entry('2026-12-19', order, 70);
    await entry('2026-12-20', 1, 49);
    await entry('2026-12-20', 2, 50);
    expect(await derived(deep(50))).toBe(4); // 3 of the 19th + one of the 20th
  });

  test('an edited entry is counted again from its new text', async () => {
    const id = await entry('2026-12-20', 1, 30);
    expect(await derived(deep(50))).toBe(0);
    await db().runAsync('UPDATE journal_entries SET text = ? WHERE id = ?', ['y'.repeat(80), id]);
    expect(await derived(deep(50))).toBe(1);
  });
});

describe('Reflection Expert counts entries #1–3 with a full thought', () => {
  test('a long bonus entry (#4) does not count', async () => {
    await entry('2026-12-20', 1, 40);
    await entry('2026-12-20', 2, 10);
    await entry('2026-12-20', 3, 5);
    await entry('2026-12-20', 4, 200);
    expect(await derived(challenge(requirement('quality_journal_entries', 20)))).toBe(1);
  });
});

describe('Achievement Unlocked counts completed goals from the goals themselves', () => {
  test('a week-old goal finished this month counts, a brand-new one or last month’s does not', async () => {
    await goal('old', '2026-12-01', 'completed', '2026-12-15');
    await goal('young', '2026-12-14', 'completed', '2026-12-15');
    await goal('november', '2026-10-01', 'completed', '2026-11-30');
    await goal('open', '2026-11-01');
    expect(await derived(challenge(requirement('goal_completions', 3)))).toBe(1);
  });
});

describe('Triple Master and Perfect Month count their days from the stored facts', () => {
  test('a triple day needs a habit, an entry and a goal step on the same day', async () => {
    await goal('g', '2026-11-01');
    for (const date of ['2026-12-18', '2026-12-19']) {
      await habitDone('h1', date);
      await entry(date, 1, 20);
    }
    await goalLog('g', '2026-12-18', 1);
    await goalLog('g', '2026-12-19', 1, 'subtract'); // a step back: no triple day
    expect(await derived(challenge(requirement('triple_feature_days', 10)))).toBe(1);
  });

  test('a perfect day needs a habit and 3+ entries', async () => {
    await habitDone('h1', '2026-12-18');
    for (let order = 1; order <= 3; order++) await entry('2026-12-18', order, 20);
    await habitDone('h1', '2026-12-19');
    await entry('2026-12-19', 1, 20);
    expect(await derived(challenge(requirement('perfect_days', 10)))).toBe(1);
  });

  test("a day's Triple / Perfect flags survive the round trip through SQLite (calendar)", async () => {
    const c = challenge(requirement('perfect_days', 10));
    await sqliteChallengeStorage.saveActiveChallenge(c);
    await sqliteChallengeStorage.saveDailySnapshot({
      date: '2026-12-18',
      challengeId: c.id,
      dailyContributions: { perfect_days: 0 },
      cumulativeProgress: {},
      progressPercentage: 0,
      weekNumber: 3,
      dayOfMonth: 18,
      isTripleFeatureDay: true,
      isPerfectDay: true,
      xpEarnedToday: 80,
      timestamp: new Date(),
    } as any);
    const [day] = await sqliteChallengeStorage.getDailySnapshots(c.id);
    expect(day!.isPerfectDay).toBe(true);
    expect(day!.isTripleFeatureDay).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Milestones and the finish line
// ---------------------------------------------------------------------------

describe('milestones are a latch', () => {
  test('a milestone reached once stays reached after the value drops (never paid twice)', async () => {
    const c = challenge(
      requirement('scheduled_habit_completions', 100, {
        currentValue: 10,
        milestoneStatuses: [true, false, false],
      } as any)
    );
    await sqliteChallengeStorage.saveActiveChallenge(c);
    (MonthlyProgressTracker as any).clearProgressCache?.(c.id);
    const progress = await MonthlyProgressTracker.getChallengeProgress(c.id);
    expect(progress!.completionPercentage).toBe(10);
    expect(progress!.milestonesReached[25].reached).toBe(true);
    expect(progress!.milestonesReached[50].reached).toBe(false);
  });

  test('99.5 % is not done', async () => {
    const c = challenge(requirement('scheduled_habit_completions', 200, { currentValue: 199 } as any));
    await sqliteChallengeStorage.saveActiveChallenge(c);
    (MonthlyProgressTracker as any).clearProgressCache?.(c.id);
    const progress = await MonthlyProgressTracker.getChallengeProgress(c.id);
    expect(progress!.completionPercentage).toBe(99);
    expect(progress!.isCompleted).toBe(false);
  });
});

describe("Depth Explorer's length bar survives storage", () => {
  test('minEntryLength is read back onto the deep-entries requirement', async () => {
    const c = challenge(requirement('deep_journal_entries', 30, { minEntryLength: 95 }), {
      templateId: 'journal_depth_explorer',
      category: AchievementCategory.JOURNAL,
    });
    await sqliteChallengeStorage.saveActiveChallenge(c);
    const read = await sqliteChallengeStorage.getChallengeById(c.id);
    expect(read!.requirements[0]!.minEntryLength).toBe(95);
  });
});

// ---------------------------------------------------------------------------
// Generation
// ---------------------------------------------------------------------------

describe('targets fit the days that are left', () => {
  test('made on the 11th: counts shrink to 21/31, runs cap at 19 (90 % of 21), levels stay', async () => {
    const reqs = [
      requirement('total_journal_entries_with_bonus', 62),
      requirement('habit_streak_days', 31),
      requirement('triple_feature_days', 25),
      requirement('balance_score', 0.7),
      requirement('quality_journal_entries', 100),
    ];
    await MonthlyChallengeService.fitRequirementsToDaysLeft(reqs, '2026-12', 4, '2026-12-11');
    expect(reqs.map(r => r.target)).toEqual([42, 19, 17, 0.7, 57]);
  });

  test('a challenge for a later month keeps the whole month', async () => {
    const reqs = [requirement('total_journal_entries_with_bonus', 62), requirement('habit_streak_days', 31)];
    await MonthlyChallengeService.fitRequirementsToDaysLeft(reqs, '2027-01', 4, '2026-12-20');
    expect(reqs.map(r => r.target)).toEqual([62, 28]); // the whole month = 90 % of its 31 days
  });

  test("Consistency Master and Bonus Hunter never ask for every slot the habits have", async () => {
    await db().runAsync('DELETE FROM habits');
    await habit('only', ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']); // 9 weekdays left from the 20th
    const reqs = [requirement('scheduled_habit_completions', 40), requirement('bonus_habit_completions', 40)];
    await MonthlyChallengeService.fitRequirementsToDaysLeft(reqs, '2026-12', 4, '2026-12-20');
    // 90 % of the 9 scheduled and of the 3 free slots (20th, 26th, 27th), one always to spare
    expect(reqs.map(r => r.target)).toEqual([8, 2]);
  });

  test('at 5★ everything that is left may be asked for, still never more', async () => {
    await db().runAsync('DELETE FROM habits');
    await habit('only', ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']);
    const reqs = ['habit_streak_days', 'perfect_days', 'quality_journal_entries', 'scheduled_habit_completions', 'bonus_habit_completions']
      .map(key => requirement(key, 200));
    await MonthlyChallengeService.fitRequirementsToDaysLeft(reqs, '2026-12', 5, '2026-12-20');
    expect(reqs.map(r => r.target)).toEqual([12, 12, 36, 9, 3]);
  });
});

describe('Depth Explorer template (R2)', () => {
  test('the count is the usual number of entries (no star scaling), the length bar follows the star step', () => {
    const template = MonthlyChallengeService.getTemplatesForCategory(
      AchievementCategory.JOURNAL,
      ((k: string) => k) as any
    ).find(t => t.id === 'journal_depth_explorer') as MonthlyChallengeTemplate;
    expect(template.requirementTemplates[0]!.trackingKey).toBe('deep_journal_entries');

    const baseline = {
      regularJournalEntries: 45,
      avgEntryLength: 80,
      totalActiveDays: 30,
      dataQuality: 'complete',
      isFirstMonth: false,
    } as unknown as UserActivityBaseline;
    const result = MonthlyChallengeService.calculateTargetFromBaseline(template, baseline, 3, 10, '2027-01');
    expect(result.target).toBe(45);
    expect(result.minEntryLength).toBe(deepEntryMinLength(80, result.scalingMultiplier));
    expect(result.minEntryLength!).toBeGreaterThan(80);
  });
});

// ---------------------------------------------------------------------------
// Second audit (2026-12-20)
// ---------------------------------------------------------------------------

const keyT = ((k: string) => k) as any;
function template(category: AchievementCategory, id: string): MonthlyChallengeTemplate {
  return MonthlyChallengeService.getTemplatesForCategory(category, keyT).find(t => t.id === id) as MonthlyChallengeTemplate;
}

describe('nothing measured yet → the template minimum, not a generic number', () => {
  test.each([
    [AchievementCategory.GOALS, 'goals_completion_master', 2],
    [AchievementCategory.HABITS, 'habits_bonus_hunter', 5],
    [AchievementCategory.HABITS, 'habits_streak_builder', 5],
    [AchievementCategory.CONSISTENCY, 'consistency_triple_master', 8],
  ])('%s %s at 1★ with a zero baseline asks %i', (category, id, expected) => {
    const tpl = template(category, id);
    const baseline = {
      [tpl.baselineMetricKey]: 0,
      totalActiveDays: 30,
      dataQuality: 'complete',
      isFirstMonth: false,
    } as unknown as UserActivityBaseline;
    // 15 = the old generic goals fallback: × 1.15 asked for 18 goals
    const result = MonthlyChallengeService.calculateTargetFromBaseline(tpl, baseline, 1, 15, '2027-01');
    expect(result.target).toBe(expected);
  });
});

describe('free habit days (Bonus Hunter needs one)', () => {
  test('every habit scheduled every day → no free slot', async () => {
    await db().runAsync('DELETE FROM habits');
    const all = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    await habit('a', all);
    await habit('b', all);
    const slots = await MonthlyChallengeService.habitSlotsLeft('2026-12', '2026-12-20');
    expect(slots).toEqual({ habits: 2, scheduled: 24, free: 0 });
  });

  test('a habit on Mondays only → the other days are free', async () => {
    await db().runAsync('DELETE FROM habits');
    await habit('only', ['monday']);
    const slots = await MonthlyChallengeService.habitSlotsLeft('2026-12', '2026-12-20');
    expect(slots).toEqual({ habits: 1, scheduled: 2, free: 10 });
  });
});

describe('scheduled and bonus completions are counted from the completions', () => {
  async function bonusDone(habitId: string, date: string) {
    await db().runAsync(
      'INSERT INTO habit_completions (id, habit_id, date, completed, is_bonus, created_at, updated_at) VALUES (?, ?, ?, 1, 1, ?, ?)',
      [`hc${++seq}`, habitId, date, ms(date), ms(date)]
    );
  }

  test('a completion without an XP event still counts; one before the challenge does not', async () => {
    await habitDone('h1', '2026-11-30'); // last month
    await habitDone('h1', '2026-12-18');
    await habitDone('h2', '2026-12-18');
    await bonusDone('h3', '2026-12-19');
    expect(await derived(challenge(requirement('scheduled_habit_completions', 40)))).toBe(2);
    expect(await derived(challenge(requirement('bonus_habit_completions', 10)))).toBe(1);
  });

  test('deleting a habit recounts the challenge (its completions go without an XP event)', async () => {
    const refresh = require('../challengeRefresh') as typeof import('../challengeRefresh');
    const ping = jest.spyOn(refresh, 'refreshChallengeSoon').mockImplementation(() => undefined);
    const { sqliteHabitStorage } = require('../storage/SQLiteHabitStorage') as typeof import('../storage/SQLiteHabitStorage');
    await sqliteHabitStorage.delete('h1');
    expect(ping.mock.calls.map(c => c[0]).sort()).toEqual(['habit_bonus', 'habit_completion']);
  });
});

describe('the baseline counts days the way the challenge does', () => {
  test('triple = a habit, ANY entry and a goal step; a subtraction is no step; a bonus habit keeps a run', async () => {
    const { UserActivityTracker } = require('../userActivityTracker') as typeof import('../userActivityTracker');
    const { GamificationService } = require('../gamificationService') as typeof import('../gamificationService');
    jest.spyOn(GamificationService, 'getTransactionsByDateRange').mockResolvedValue([]);
    await goal('g1', '2026-11-01');
    // 18th: habit + ONE entry + goal step → triple
    await habitDone('h1', '2026-12-18');
    await entry('2026-12-18', 1, 20);
    await goalLog('g1', '2026-12-18', 5);
    // 19th: habit + entry + a subtraction → no goal step, no triple
    await habitDone('h1', '2026-12-19');
    await entry('2026-12-19', 1, 20);
    await goalLog('g1', '2026-12-19', 2, 'subtract');
    // 20th: only a BONUS completion — still a habit day for Streak Builder
    await db().runAsync(
      'INSERT INTO habit_completions (id, habit_id, date, completed, is_bonus, created_at, updated_at) VALUES (?, ?, ?, 1, 1, ?, ?)',
      [`hc${++seq}`, 'h2', '2026-12-20', ms('2026-12-20'), ms('2026-12-20')]
    );

    const tracker = UserActivityTracker as any;
    const summaries = await tracker.gatherDailyActivitySummaries('2026-12-18', '2026-12-20');
    expect(summaries.map((s: any) => s.hasTripleFeature)).toEqual([true, false, false]);
    expect(summaries.map((s: any) => s.hasGoalActivity)).toEqual([true, false, false]);

    const baseline = await tracker.calculateBaselineFromSummaries(summaries, {
      month: '2026-12',
      userId: 'local_user',
      analysisStartDate: '2026-12-18',
      analysisEndDate: '2026-12-20',
      totalActiveDays: 3,
    });
    expect(baseline.tripleFeatureDays).toBe(1);
    expect(baseline.longestHabitStreak).toBe(3);
  });

  test('Consistency Writer builds on the longest run, not the count of scattered days', () => {
    expect(template(AchievementCategory.JOURNAL, 'journal_consistency_writer').baselineMetricKey).toBe('longestJournalStreak');
  });
});

describe('XP Champion warm-up', () => {
  test('asks a real month of XP, not 14 XP (one tap)', () => {
    const tpl = template(AchievementCategory.CONSISTENCY, 'consistency_xp_champion');
    const reqs = (MonthlyChallengeService as any).createWarmUpRequirements(tpl, 1);
    expect(reqs[0].target).toBe(500);
  });
});

describe('a goal finished today stays finished today', () => {
  test('an update keeps the completion date at local midnight (no slide a day back west of UTC)', async () => {
    const midnight = new Date(2026, 11, 20).getTime();
    await goal('done', '2026-12-01', 'completed');
    await db().runAsync('UPDATE goals SET completed_at = ?, current_value = 10 WHERE id = ?', [midnight, 'done']);
    const { sqliteGoalStorage } = require('../storage/SQLiteGoalStorage') as typeof import('../storage/SQLiteGoalStorage');
    await sqliteGoalStorage.update('done', { title: 'renamed' });
    const row = await db().getFirstAsync<{ completed_at: number }>('SELECT completed_at FROM goals WHERE id = ?', ['done']);
    expect(row!.completed_at).toBe(midnight);
  });
});
