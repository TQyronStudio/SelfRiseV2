// Goal Progress XP — Milestones / Completion Reversal / Local Dates
//
// WHY THIS EXISTS (super audit Fáze 5, July 2026):
//  - N-5.1: milestone XP (25/50/75 % → 50/75/100) was DEAD in the live SQLite
//    path — only the legacy AsyncStorage goalStorage awarded it, so users
//    silently lost 225 XP per goal. The awarded set now persists in the
//    goal_milestones table (oscillating around a threshold must not re-earn).
//  - N-5.2: subtracting progress below target left the goal COMPLETED and the
//    +250 completion XP was never reversed (the entry-deletion path reversed
//    it correctly — two paths, two behaviors).
//  - N-5.3: completedDate was stamped with the UTC date (yesterday between
//    local and UTC midnight for CET users).
//
// Runs against the real in-memory SQLite (global jest setup).

import { SQLiteGoalStorage } from '../SQLiteGoalStorage';
import { GamificationService } from '../../gamificationService';
import { GoalStatus, GoalCategory } from '../../../types/goal';
import { XPSourceType } from '../../../types/gamification';
import { getDatabase } from '../../database/init';
import { today } from '../../../utils/date';

jest.mock('../../gamificationService', () => ({
  GamificationService: {
    addXP: jest.fn(async () => ({ success: true })),
    subtractXP: jest.fn(async () => ({ success: true })),
  },
}));

const addXPMock = GamificationService.addXP as jest.Mock;
const subtractXPMock = GamificationService.subtractXP as jest.Mock;

const storage = new SQLiteGoalStorage();

function xpCalls(mock: jest.Mock, source: XPSourceType): Array<[number, any]> {
  return mock.mock.calls.filter(([, opts]) => opts.source === source);
}

/** The sources of what waits for the window of the goal just finished (xpLedger). */
const forTheWindow = () =>
  addXPMock.mock.calls.filter(([, opts]) => opts.metadata?.finishesGoal).map(([, opts]) => opts.source);

async function createGoal(targetValue: number): Promise<string> {
  const goal = await storage.create({
    title: `Goal ${Math.random().toString(36).slice(2)}`,
    unit: 'kg',
    targetValue,
    category: GoalCategory.HEALTH,
    targetDate: undefined,
  } as any);
  // A week-old goal: younger ones complete without the bonus (goalCompletionGuard,
  // own test) — here the bonus itself is under test.
  await getDatabase().runAsync('UPDATE goals SET created_at = ? WHERE id = ?', [
    Date.now() - 8 * 24 * 60 * 60 * 1000,
    goal.id,
  ]);
  return goal.id;
}

async function addProgress(goalId: string, value: number, progressType: 'add' | 'subtract' | 'set' = 'add') {
  return storage.addProgress({ goalId, value, progressType, date: today(), note: '' } as any);
}

beforeEach(async () => {
  const db = getDatabase();
  await db.runAsync('DELETE FROM goal_progress');
  await db.runAsync('DELETE FROM goal_milestones');
  await db.runAsync('DELETE FROM goals');
  jest.clearAllMocks();
});

describe('Goal milestone XP (N-5.1)', () => {
  test('crossing 25 % awards exactly 50 XP with GOAL_MILESTONE source', async () => {
    const id = await createGoal(100);
    await addProgress(id, 30); // 0 → 30 %

    const milestoneCalls = xpCalls(addXPMock, XPSourceType.GOAL_MILESTONE);
    expect(milestoneCalls).toHaveLength(1);
    expect(milestoneCalls[0]![0]).toBe(50);
    expect(milestoneCalls[0]![1].sourceId).toBe(id);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Refused rewards must stay outstanding, not be marked as paid
  //
  // Device test 2026-07-26: milestone XP counts against
  // MAX_GOAL_TRANSACTIONS_PER_DAY (3 per goal per day, shared with progress
  // entries), so a small goal finished in one step — progress plus three
  // thresholds = four transactions — always lost its 75 % reward. The
  // goal_milestones row had already been written, so it was gone for good.
  //
  // These cases cannot be produced through addXP itself: validation is skipped
  // entirely under Jest (gamificationService.ts, `isTestEnvironment`), which is
  // precisely why this class of bug survived every audit phase. The refusal is
  // therefore injected at the mock.
  // ────────────────────────────────────────────────────────────────────────
  describe('refused milestone XP', () => {
    const milestoneRows = async (goalId: string): Promise<number[]> => {
      const rows = await getDatabase().getAllAsync<{ value: number }>(
        'SELECT value FROM goal_milestones WHERE goal_id = ? ORDER BY value ASC',
        [goalId]
      );
      return rows.map(r => r.value);
    };

    test('a refused milestone is NOT recorded as awarded', async () => {
      addXPMock.mockImplementation(async (_amount: number, opts: any) =>
        opts.source === XPSourceType.GOAL_MILESTONE
          ? { success: false, error: 'Goal has reached daily XP limit' }
          : { success: true }
      );

      const id = await createGoal(100);
      await addProgress(id, 30); // reaches 25 %

      expect(await milestoneRows(id)).toEqual([]); // nothing settled
    });

    test('an outstanding milestone is retried on the next progress entry', async () => {
      addXPMock.mockImplementation(async (_amount: number, opts: any) =>
        opts.source === XPSourceType.GOAL_MILESTONE
          ? { success: false, error: 'Goal has reached daily XP limit' }
          : { success: true }
      );

      const id = await createGoal(100);
      await addProgress(id, 30);
      expect(await milestoneRows(id)).toEqual([]);

      // Budget resets (next day / next entry) — XP is accepted now.
      addXPMock.mockImplementation(async () => ({ success: true, xpGained: 50 }));
      addXPMock.mockClear();
      await addProgress(id, 1); // 30 → 31 %, still only past the 25 % mark

      const retried = xpCalls(addXPMock, XPSourceType.GOAL_MILESTONE);
      expect(retried).toHaveLength(1);
      expect(retried[0]![0]).toBe(50);
      expect(await milestoneRows(id)).toEqual([25]);
    });

    test('only the refused threshold is retried; settled ones are left alone', async () => {
      // 25 % and 50 % are accepted, 75 % is refused (the 4th transaction).
      addXPMock.mockImplementation(async (amount: number, opts: any) =>
        opts.source === XPSourceType.GOAL_MILESTONE && amount === 100
          ? { success: false, error: 'Goal has reached daily XP limit' }
          : { success: true }
      );

      const id = await createGoal(100);
      await addProgress(id, 80); // crosses 25, 50, 75 at once
      expect(await milestoneRows(id)).toEqual([25, 50]); // 75 still outstanding

      addXPMock.mockImplementation(async () => ({ success: true }));
      addXPMock.mockClear();
      await addProgress(id, 1); // 80 → 81 %

      const retried = xpCalls(addXPMock, XPSourceType.GOAL_MILESTONE);
      expect(retried.map(c => c[0])).toEqual([100]); // only the 75 % reward
      expect(await milestoneRows(id)).toEqual([25, 50, 75]);
    });

    test('settled milestones are never re-awarded despite the "at or above" trigger', async () => {
      const id = await createGoal(100);
      await addProgress(id, 80); // 25, 50, 75 all settled
      addXPMock.mockClear();

      await addProgress(id, 5); // 80 → 85 %, still above every threshold

      expect(xpCalls(addXPMock, XPSourceType.GOAL_MILESTONE)).toHaveLength(0);
      expect(await milestoneRows(id)).toEqual([25, 50, 75]);
    });
  });

  test('one entry crossing several thresholds awards each of them (50+75+100)', async () => {
    const id = await createGoal(100);
    await addProgress(id, 80); // 0 → 80 % crosses 25, 50, 75

    const amounts = xpCalls(addXPMock, XPSourceType.GOAL_MILESTONE).map(c => c[0]);
    expect(amounts).toEqual([50, 75, 100]);
  });

  test('oscillating around a threshold does NOT re-earn the milestone', async () => {
    const id = await createGoal(100);
    await addProgress(id, 30);              // crosses 25 → +50 XP
    await addProgress(id, 20, 'subtract');  // back to 10 %
    await addProgress(id, 30);              // crosses 25 again

    const milestoneCalls = xpCalls(addXPMock, XPSourceType.GOAL_MILESTONE);
    expect(milestoneCalls).toHaveLength(1); // only the first crossing paid

    // The awarded set is persisted in goal_milestones
    const db = getDatabase();
    const row = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM goal_milestones WHERE id = ?', [`${id}_xp_25`]
    );
    expect(row).not.toBeNull();
  });

  test('subtract-direction crossings never award milestones', async () => {
    const id = await createGoal(100);
    await addProgress(id, 60);              // crosses 25+50
    addXPMock.mockClear();
    await addProgress(id, 40, 'subtract');  // 60 % → 20 %

    expect(xpCalls(addXPMock, XPSourceType.GOAL_MILESTONE)).toHaveLength(0);
  });
});

describe('Goal completion XP and reversal (N-5.2)', () => {
  test('reaching target awards 250 XP (standard goal)', async () => {
    const id = await createGoal(100);
    await addProgress(id, 100);

    const calls = xpCalls(addXPMock, XPSourceType.GOAL_COMPLETION);
    expect(calls).toHaveLength(1);
    expect(calls[0]![0]).toBe(250);

    const goal = (await storage.getById(id))!;
    expect(goal.status).toBe(GoalStatus.COMPLETED);
  });

  test('a big number alone is no longer a big goal (O-8, E16): 10 000 done in a day pays 250', async () => {
    const id = await createGoal(10000);
    await addProgress(id, 10000);

    const calls = xpCalls(addXPMock, XPSourceType.GOAL_COMPLETION);
    expect(calls[0]![0]).toBe(250);
  });

  test('subtracting below target un-completes the goal and reverses the 250 XP [N-5.2]', async () => {
    const id = await createGoal(100);
    await addProgress(id, 100); // completed, +250

    await addProgress(id, 30, 'subtract'); // 70 % — must revert

    const goal = (await storage.getById(id))!;
    expect(goal.status).toBe(GoalStatus.ACTIVE);
    expect(goal.completedDate).toBeUndefined();

    const reversals = xpCalls(subtractXPMock, XPSourceType.GOAL_COMPLETION);
    expect(reversals).toHaveLength(1);
    expect(reversals[0]![0]).toBe(250);
  });

  test('re-completing after a reversal awards the 250 XP again (symmetric cycle)', async () => {
    const id = await createGoal(100);
    await addProgress(id, 100);            // +250
    await addProgress(id, 30, 'subtract'); // −250
    await addProgress(id, 30);             // +250 again

    expect(xpCalls(addXPMock, XPSourceType.GOAL_COMPLETION)).toHaveLength(2);
    expect(xpCalls(subtractXPMock, XPSourceType.GOAL_COMPLETION)).toHaveLength(1);
  });
});

describe('Goal dates are LOCAL calendar dates (N-5.3)', () => {
  test('completedDate equals the local today, not the UTC date', async () => {
    const id = await createGoal(100);
    await addProgress(id, 100);

    const goal = (await storage.getById(id))!;
    expect(goal.completedDate).toBe(today());
  });

  test('startDate equals the local today on creation', async () => {
    const id = await createGoal(100);
    const goal = (await storage.getById(id))!;
    expect(goal.startDate).toBe(today());
  });
});

// ────────────────────────────────────────────────────────────────────────────
// Undo gives back exactly what the entry got (2026-11-25, replaces N-5.9)
//
// The accepted edge N-5.9 — deleting an entry logged over the daily cap took
// 35 XP that never came — became everyday with one-tap logging + Undo (4th tap
// of the day + Undo). Each entry now records its real XP (xp_awarded).
// ────────────────────────────────────────────────────────────────────────────
describe('deleting a progress entry reverses exactly its own XP', () => {
  const progressReversals = () =>
    xpCalls(subtractXPMock, XPSourceType.GOAL_PROGRESS);

  test('an entry that earned 35 gives back 35, exactly', async () => {
    addXPMock.mockImplementation(async () => ({ success: true, xpGained: 35 }));
    const id = await createGoal(1000);
    const entry = await addProgress(id, 1);
    subtractXPMock.mockClear();

    await storage.deleteProgress(entry.id);
    expect(progressReversals()).toHaveLength(1);
    expect(progressReversals()[0]![0]).toBe(35);
    expect(progressReversals()[0]![1].metadata).toEqual({ exactAmount: true });
  });

  test('an entry over the daily cap (no XP) takes nothing back', async () => {
    addXPMock.mockImplementation(async () => ({ success: false, error: 'Goal has reached daily XP limit' }));
    const id = await createGoal(1000);
    const entry = await addProgress(id, 1);
    subtractXPMock.mockClear();

    await storage.deleteProgress(entry.id);
    expect(progressReversals()).toHaveLength(0);
  });

  test('an entry under a 2× multiplier gives back its 70', async () => {
    addXPMock.mockImplementation(async () => ({ success: true, xpGained: 70 }));
    const id = await createGoal(1000);
    const entry = await addProgress(id, 1);
    subtractXPMock.mockClear();

    await storage.deleteProgress(entry.id);
    expect(progressReversals()[0]![0]).toBe(70);
  });

  test('a subtraction that took 35 is given back 35; "set" moves no XP', async () => {
    addXPMock.mockImplementation(async () => ({ success: true, xpGained: 35 }));
    subtractXPMock.mockImplementation(async () => ({ success: true, xpGained: -35 }));
    const id = await createGoal(1000);
    await addProgress(id, 10);
    const minus = await addProgress(id, 2, 'subtract');
    const set = await addProgress(id, 8, 'set');
    addXPMock.mockClear();
    subtractXPMock.mockClear();

    await storage.deleteProgress(minus.id);
    const giveBack = xpCalls(addXPMock, XPSourceType.GOAL_PROGRESS);
    expect(giveBack).toHaveLength(1);
    expect(giveBack[0]![0]).toBe(35);
    // exact: neither refused by the daily cap nor multiplied again
    expect(giveBack[0]![1].skipLimits).toBe(true);
    expect(giveBack[0]![1].metadata).toEqual({ exactAmount: true });

    addXPMock.mockClear();
    await storage.deleteProgress(set.id);
    expect(xpCalls(addXPMock, XPSourceType.GOAL_PROGRESS)).toHaveLength(0);
    expect(progressReversals()).toHaveLength(0);
  });

  test('an entry from before (amount unknown) keeps the old reversal', async () => {
    addXPMock.mockImplementation(async () => ({ success: true, xpGained: 35 }));
    const id = await createGoal(1000);
    const entry = await addProgress(id, 1);
    await getDatabase().runAsync('UPDATE goal_progress SET xp_awarded = NULL WHERE id = ?', [entry.id]);
    subtractXPMock.mockClear();

    await storage.deleteProgress(entry.id);
    expect(progressReversals()).toHaveLength(1);
    expect(progressReversals()[0]![0]).toBe(35);
    expect(progressReversals()[0]![1].metadata).toBeUndefined();
  });
});

// What a log reports back (E14c): the Goals note says only what really happened.
describe('addProgress reports its real XP and the milestones it paid', () => {
  test('a log that crosses 25 % and 50 % reports both, with its XP', async () => {
    addXPMock.mockImplementation(async (amount: number) => ({ success: true, xpGained: amount }));
    const id = await createGoal(100);
    const logged = await addProgress(id, 60);
    expect(logged.xpAwarded).toBe(35);
    expect(logged.milestonesPaid).toEqual([25, 50]);
    const stored = await storage.getProgressByGoalId(id);
    expect(stored[0]!.xpAwarded).toBe(35);
  });

  test('over the daily cap: 0 XP and no milestone (it stays outstanding)', async () => {
    addXPMock.mockImplementation(async () => ({ success: false, error: 'Goal has reached daily XP limit' }));
    const id = await createGoal(100);
    const logged = await addProgress(id, 60);
    expect(logged.xpAwarded).toBe(0);
    expect(logged.milestonesPaid).toEqual([]);
  });

  test('0 → 75 % in one log: the 75 % XP waits for the daily limit, the note still names 75', async () => {
    // The real limit: 3 positive transactions per goal per day.
    let left = 3;
    addXPMock.mockImplementation(async (amount: number) =>
      left-- > 0 ? { success: true, xpGained: amount } : { success: false, error: 'Goal has reached daily XP limit' }
    );
    const id = await createGoal(100);
    const logged = await addProgress(id, 75);
    expect(logged.milestonesPaid).toEqual([25, 50]);
    expect(logged.milestoneReached).toBe(75);
    // Still over the limit: the waiting reward is not announced with every log.
    expect((await addProgress(id, 1)).milestoneReached).toBeNull();
    // The next day it is paid: its XP show, and no milestone is named — it was reached yesterday.
    left = 3;
    const nextDay = await addProgress(id, 1);
    expect(nextDay.milestonesPaid).toEqual([75]);
    expect(nextDay.milestoneReached).toBeNull();
  });

  test('the log that finishes the goal names no quarter it passed: it has its own window', async () => {
    addXPMock.mockImplementation(async (amount: number) => ({ success: true, xpGained: amount }));
    const id = await createGoal(100);
    await addProgress(id, 60);
    const last = await addProgress(id, 40);
    expect(last.milestonesPaid).toEqual([75]);
    expect(last.milestoneReached).toBeNull();
  });

  test('all the XP of the log that finishes the goal is marked for its window, no other', async () => {
    const id = await createGoal(100);
    await addProgress(id, 60); // 25 % and 50 % on the way
    expect(forTheWindow()).toEqual([]);
    await addProgress(id, 40); // the last quarter and the end
    expect(forTheWindow()).toEqual([XPSourceType.GOAL_PROGRESS, XPSourceType.GOAL_MILESTONE]);
    // Finished already: more of it opens no window.
    addXPMock.mockClear();
    await addProgress(id, 5);
    expect(xpCalls(addXPMock, XPSourceType.GOAL_PROGRESS)).toHaveLength(1);
    expect(forTheWindow()).toEqual([]);
  });

  test('a milestone paid once is not reported again', async () => {
    addXPMock.mockImplementation(async (amount: number) => ({ success: true, xpGained: amount }));
    const id = await createGoal(100);
    await addProgress(id, 30);
    const second = await addProgress(id, 5);
    expect(second.milestonesPaid).toEqual([]);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// E16 (Petr 2026-11-29): the completion bonus by effort, given back exactly;
// measure goals in either direction.
// ────────────────────────────────────────────────────────────────────────────
describe('completion bonus by effort (O-8)', () => {
  const startDaysAgo = (id: string, days: number) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return getDatabase().runAsync('UPDATE goals SET start_date = ? WHERE id = ?', [iso, id]);
  };

  test('30+ days and 10+ entries pay the big reward, and it is stored', async () => {
    addXPMock.mockImplementation(async (amount: number) => ({ success: true, xpGained: amount }));
    const id = await createGoal(100);
    await startDaysAgo(id, 40);
    for (let i = 0; i < 9; i++) await addProgress(id, 1);
    await addProgress(id, 91); // the 10th entry completes it
    const calls = xpCalls(addXPMock, XPSourceType.GOAL_COMPLETION);
    expect(calls.map(c => c[0])).toEqual([350]);
    expect((await storage.getById(id))!.completionXp).toBe(350);
  });

  test('too few days or entries pay the normal reward', async () => {
    addXPMock.mockImplementation(async (amount: number) => ({ success: true, xpGained: amount }));
    const id = await createGoal(100);
    await startDaysAgo(id, 40);
    await addProgress(id, 100); // 1 entry
    expect(xpCalls(addXPMock, XPSourceType.GOAL_COMPLETION).map(c => c[0])).toEqual([250]);
  });

  test('undoing a completion gives back exactly what was paid — even after entries are gone', async () => {
    addXPMock.mockImplementation(async (amount: number) => ({ success: true, xpGained: amount * 2 })); // a 2× multiplier
    const id = await createGoal(100);
    await startDaysAgo(id, 40);
    const entries = [];
    for (let i = 0; i < 9; i++) entries.push(await addProgress(id, 1));
    const last = await addProgress(id, 91); // completes: paid 350 × 2 = 700
    expect((await storage.getById(id))!.completionXp).toBe(700);
    subtractXPMock.mockClear();
    // Fewer entries now: a recount would say 250 — the reversal must not.
    await storage.deleteProgress(entries[0]!.id);
    await storage.deleteProgress(last.id); // back under the target
    const reversal = xpCalls(subtractXPMock, XPSourceType.GOAL_COMPLETION);
    expect(reversal).toHaveLength(1);
    expect(reversal[0]![0]).toBe(700);
    expect(reversal[0]![1].metadata).toEqual({ exactAmount: true });
    const goal = (await storage.getById(id))!;
    expect(goal.status).toBe(GoalStatus.ACTIVE);
    expect(goal.completionXp).toBeNull();
    expect(goal.completedDate).toBeUndefined();
  });
});

describe('measure goals (E16)', () => {
  async function weightGoal(start: number, target: number): Promise<string> {
    const goal = await storage.create({
      title: 'Lose weight',
      unit: 'kg',
      targetValue: target,
      category: GoalCategory.HEALTH,
      kind: 'measure',
      startValue: start,
    });
    return goal.id;
  }
  const reading = (id: string, value: number) => addProgress(id, value, 'set');

  test('a reading closer to the target earns a log’s XP; further away earns nothing', async () => {
    addXPMock.mockImplementation(async (amount: number) => ({ success: true, xpGained: amount }));
    const id = await weightGoal(84.6, 78);
    const closer = await reading(id, 84.0);
    expect(closer.xpAwarded).toBe(35);
    const further = await reading(id, 84.4);
    expect(further.xpAwarded).toBe(0);
    expect(xpCalls(subtractXPMock, XPSourceType.GOAL_PROGRESS)).toHaveLength(0);
  });

  test('milestones and completion going down (84.6 → 78 kg)', async () => {
    addXPMock.mockImplementation(async (amount: number) => ({ success: true, xpGained: amount }));
    const id = await weightGoal(84.6, 78);
    const half = await reading(id, 81.3); // 50 % of the way
    expect(half.milestonesPaid).toEqual([25, 50]);
    expect(forTheWindow()).toEqual([]);
    await reading(id, 78);
    expect(forTheWindow()).toEqual([XPSourceType.GOAL_PROGRESS, XPSourceType.GOAL_MILESTONE]);
    const goal = (await storage.getById(id))!;
    expect(goal.status).toBe(GoalStatus.COMPLETED);
    expect(goal.currentValue).toBe(78);
  });

  test('a reading back above the target un-completes it; a debt can go to 0', async () => {
    addXPMock.mockImplementation(async (amount: number) => ({ success: true, xpGained: amount }));
    const id = await weightGoal(84.6, 78);
    await reading(id, 77.5);
    await reading(id, 79);
    expect((await storage.getById(id))!.status).toBe(GoalStatus.ACTIVE);
    const debt = await weightGoal(1000, 0);
    await reading(debt, 0);
    expect((await storage.getById(debt))!.status).toBe(GoalStatus.COMPLETED);
  });

  test('deleting a reading replays from the start value', async () => {
    const id = await weightGoal(84.6, 78);
    const a = await reading(id, 83);
    await reading(id, 82);
    await storage.deleteProgress((await storage.getProgressByGoalId(id))[0]!.id); // the newest (82)
    expect((await storage.getById(id))!.currentValue).toBe(83);
    await storage.deleteProgress(a.id);
    expect((await storage.getById(id))!.currentValue).toBe(84.6);
  });
});

describe('E16 review fixes', () => {
  const yesterday = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  async function weight(start: number, target: number): Promise<string> {
    const g = await storage.create({ title: 'W', unit: 'kg', targetValue: target, category: GoalCategory.HEALTH, kind: 'measure', startValue: start });
    return g.id;
  }

  test('a reading for yesterday does not overwrite today’s value', async () => {
    const id = await weight(84.6, 78);
    await addProgress(id, 80, 'set'); // today
    await storage.addProgress({ goalId: id, value: 82, progressType: 'set', date: yesterday(), note: '' } as any);
    expect((await storage.getById(id))!.currentValue).toBe(80);
  });

  test('a new start with no readings moves the value to it', async () => {
    const id = await weight(84.6, 78);
    await storage.update(id, { startValue: 86 });
    const goal = (await storage.getById(id))!;
    expect(goal.startValue).toBe(86);
    expect(goal.currentValue).toBe(86);
  });

  test('a normal goal paid 500 under 2× is not a big goal in the stats', async () => {
    addXPMock.mockImplementation(async (amount: number) => ({ success: true, xpGained: amount * 2 }));
    const id = await createGoal(100);
    await addProgress(id, 100); // completed in a day with one entry → 250 × 2 stored
    expect((await storage.getById(id))!.completionXp).toBe(500);
    const stats = await storage.getAchievementStats();
    expect(stats.bigGoalsCompleted).toBe(0);
  });
});
