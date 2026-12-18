/**
 * Regression test (release audit 7.1.0, 2026-12-17): taking XP back must wait its
 * turn behind XP being added.
 *
 * THE BUG: `addXP` ran in `operationQueue`, `subtractXP` did not. Both read the
 * total and open a transaction on the one database connection, so unticking
 * habit A while habit B's XP was still being stored broke one of them ("cannot
 * start a transaction within a transaction"): either the untick kept its XP
 * (total 50 instead of 25) or the tick was stored with 0 XP (total 0).
 */
import { GamificationService } from '../gamificationService';
import { XPSourceType } from '../../types/gamification';
import { today } from '../../utils/date';

const REWARD = 25; // XP_REWARDS.HABIT.SCHEDULED_COMPLETION

const tick = (habitId: string) =>
  GamificationService.addXP(REWARD, {
    source: XPSourceType.HABIT_COMPLETION,
    sourceId: habitId,
  });

const untick = (habitId: string) =>
  GamificationService.subtractXP(REWARD, {
    source: XPSourceType.HABIT_COMPLETION,
    sourceId: habitId,
    metadata: { date: today() },
  });

describe('XP add and subtract at the same moment', () => {
  beforeEach(async () => {
    await GamificationService.clearAllData();
  });

  it('untick A while ticking B: both apply, total stays right', async () => {
    await tick('A');
    const [down, up] = await Promise.all([untick('A'), tick('B')]);
    expect(down.success).toBe(true);
    expect(up.success).toBe(true);
    expect(await GamificationService.getTotalXP()).toBe(REWARD);
  });

  it('tick B while unticking A (other order): total stays right', async () => {
    await tick('A');
    const [up, down] = await Promise.all([tick('B'), untick('A')]);
    expect(up.success).toBe(true);
    expect(down.success).toBe(true);
    expect(await GamificationService.getTotalXP()).toBe(REWARD);
  });
});
