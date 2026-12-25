/**
 * One trophy check reads each table once (E33b, 2026-12-24). It evaluates dozens
 * of conditions; when each read the whole history for itself, every ticked habit
 * loaded it again and again and the app stuttered.
 */
import { AchievementService } from '../achievementService';
import { AchievementIntegration } from '../achievementIntegration';
import { AchievementStorage } from '../achievementStorage';
import { GamificationService } from '../gamificationService';
import { XPSourceType } from '../../types/gamification';

const integration = AchievementIntegration as any;

describe('the reads of one trophy check', () => {
  afterEach(() => jest.restoreAllMocks());

  test('each table is read once per check, and afresh by the next one', async () => {
    const reads = {
      transactions: jest.spyOn(GamificationService, 'getAllTransactions'),
      habits: jest.spyOn(integration.habitStorage, 'getAll'),
      completions: jest.spyOn(integration.habitStorage, 'getAllCompletions'),
      entries: jest.spyOn(integration.gratitudeStorage, 'getAll'),
      goals: jest.spyOn(integration.goalStorage, 'getAll'),
    };
    const counts = () => Object.fromEntries(Object.entries(reads).map(([k, spy]) => [k, spy.mock.calls.length]));

    await AchievementService.checkAchievementsAfterXPAction(XPSourceType.HABIT_COMPLETION, 25);
    const first = counts();
    expect(first.transactions).toBe(1);
    for (const [table, n] of Object.entries(first)) expect({ table, ok: n <= 1 }).toEqual({ table, ok: true });

    await AchievementService.checkAchievementsAfterXPAction(XPSourceType.HABIT_COMPLETION, 25);
    expect(counts().transactions).toBe(2); // nothing is remembered between checks
  });

  test('a check started during another one waits and reads afresh', async () => {
    const log: string[] = [];
    let finish!: () => void;
    const first = AchievementIntegration.withSharedReads(async () => {
      log.push('first');
      await new Promise<void>(resolve => (finish = resolve));
      throw new Error('broken');
    });
    const second = AchievementIntegration.withSharedReads(async () => {
      log.push('second');
    });
    await new Promise(resolve => setTimeout(resolve, 5));
    expect(log).toEqual(['first']);
    finish();
    await expect(first).rejects.toThrow('broken');
    await second;
    expect(log).toEqual(['first', 'second']);
  });

  test('a streak counted from the tables of one check is not kept for the next', async () => {
    const { getDatabase } = jest.requireActual('../database/init') as typeof import('../database/init');
    jest.spyOn(getDatabase(), 'getFirstAsync').mockResolvedValue({ k: 'the data of now' });
    const compute = jest.spyOn(integration, 'computeMaxHabitStreak').mockResolvedValueOnce(20).mockResolvedValue(21);
    integration.streakMemo = null;
    const ask = () => AchievementIntegration.getMaxHabitStreak();
    // Twice in one check: counted once.
    expect(await AchievementIntegration.withSharedReads(async () => [await ask(), await ask()])).toEqual([20, 20]);
    expect(compute).toHaveBeenCalledTimes(1);
    expect(await AchievementIntegration.withSharedReads(ask)).toBe(21);
    integration.streakMemo = null;
  });

  test('a progress write leaves an unlocked trophy unlocked', async () => {
    const { getDatabase } = jest.requireActual('../database/init') as typeof import('../database/init');
    const db = getDatabase();
    const row = () =>
      db.getFirstAsync<object>(
        "SELECT current_value, unlocked, unlocked_at, xp_awarded FROM achievement_progress WHERE achievement_id = 'x'"
      );
    // Unlocked by another check after this one has looked, before it writes.
    const look = jest.spyOn(db, 'getFirstAsync').mockResolvedValueOnce({ unlocked: 0, unlocked_at: null, xp_awarded: 0 });
    await db.runAsync(
      "INSERT INTO achievement_progress (achievement_id, current_value, target_value, unlocked, unlocked_at, xp_awarded, updated_at) VALUES ('x', 100, 100, 1, 5, 50, 5)"
    );
    await AchievementStorage.updateAchievementProgress('x', 95);
    look.mockRestore();
    expect(await row()).toEqual({ current_value: 95, unlocked: 1, unlocked_at: 5, xp_awarded: 50 });
  });

  test('a read that failed is tried again within the check', async () => {
    const load = jest
      .spyOn(GamificationService, 'getAllTransactions')
      .mockRejectedValueOnce(new Error('busy'))
      .mockResolvedValue([]);
    await AchievementIntegration.withSharedReads(async () => {
      await expect(AchievementIntegration.allTransactions()).rejects.toThrow('busy');
      await expect(AchievementIntegration.allTransactions()).resolves.toEqual([]);
    });
    expect(load).toHaveBeenCalledTimes(2);
  });
});
