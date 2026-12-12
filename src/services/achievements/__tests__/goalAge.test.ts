/**
 * E29c: a completed goal counts toward goal trophies only once it is 7 days old
 * (Petr 2026-10-31), measured today — a goal finished on day 2 counts on day 7
 * (Petr 2026-12-12). XP is not affected (not tested here: XP never reads this).
 */
import { AchievementIntegration } from '../../achievementIntegration';
import { AchievementService } from '../../achievementService';
import { CORE_ACHIEVEMENTS } from '../../../constants/achievementCatalog';
import { AchievementCondition } from '../../../types/gamification';
import { isGoalOldEnoughForTrophies, GOAL_TROPHY_MIN_AGE_DAYS } from '../goalAge';

const local = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h, 0);

describe('isGoalOldEnoughForTrophies', () => {
  it('needs 7 calendar days', () => {
    expect(GOAL_TROPHY_MIN_AGE_DAYS).toBe(7);
    expect(isGoalOldEnoughForTrophies(local(2026, 12, 5), '2026-12-11')).toBe(false); // 6 days
    expect(isGoalOldEnoughForTrophies(local(2026, 12, 5), '2026-12-12')).toBe(true); // 7 days
    expect(isGoalOldEnoughForTrophies(local(2026, 12, 12), '2026-12-12')).toBe(false); // today
  });

  it('uses the local calendar day, not 7 × 24 hours', () => {
    // Created late on the 5th: still counts on the morning of the 12th.
    expect(isGoalOldEnoughForTrophies(local(2026, 12, 5, 23), '2026-12-12')).toBe(true);
  });

  it('reads a stored date string too', () => {
    expect(isGoalOldEnoughForTrophies(local(2026, 11, 1).toISOString(), '2026-12-12')).toBe(true);
  });

  it('a goal without a readable creation date counts (old data)', () => {
    expect(isGoalOldEnoughForTrophies(undefined, '2026-12-12')).toBe(true);
    expect(isGoalOldEnoughForTrophies('nonsense', '2026-12-12')).toBe(true);
  });
});

describe('goal trophies count only week-old goals', () => {
  const goalGetter = CORE_ACHIEVEMENTS.find(a => a.id === 'goal-getter')!.condition as AchievementCondition;
  const daysAgo = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d;
  };
  const setGoals = (goals: object[]) => {
    (AchievementIntegration as any).goalStorage = { getAll: jest.fn(async () => goals) };
  };

  afterEach(() => jest.restoreAllMocks());

  it('a goal created and completed today does not unlock Goal Getter', async () => {
    setGoals([{ id: 'quick', status: 'completed', createdAt: new Date(), completedDate: '2026-12-12' }]);

    const result = await AchievementService.evaluateCondition(goalGetter, {} as never);
    expect(result.currentValue).toBe(0);
    expect(result.isMet).toBe(false);
  });

  it('the same goal counts once it is 7 days old, even if it was finished on day 2', async () => {
    setGoals([{ id: 'early', status: 'completed', createdAt: daysAgo(7), completedDate: '2026-12-07' }]);

    const result = await AchievementService.evaluateCondition(goalGetter, {} as never);
    expect(result.currentValue).toBe(1);
    expect(result.isMet).toBe(true);
  });

  it('active goals never count, however old', async () => {
    setGoals([{ id: 'open', status: 'active', createdAt: daysAgo(30) }]);
    expect(await AchievementIntegration.getCompletedGoalsCount()).toBe(0);
  });
});
