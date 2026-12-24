/**
 * One trophy check reads each table once (E33b, 2026-12-24). It evaluates dozens
 * of conditions; when each read the whole history for itself, every ticked habit
 * loaded it again and again and the app stuttered.
 */
import { AchievementService } from '../achievementService';
import { AchievementIntegration } from '../achievementIntegration';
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
