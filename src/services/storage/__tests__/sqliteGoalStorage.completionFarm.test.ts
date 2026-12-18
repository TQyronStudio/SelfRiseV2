/**
 * The farm (release audit 7.1.0): create a goal "1", finish it with one tap
 * (+250 XP), delete it, repeat. Real SQLite and the real XP service.
 */
import { SQLiteGoalStorage } from '../SQLiteGoalStorage';
import { GamificationService } from '../../gamificationService';
import { GoalCategory, GoalStatus } from '../../../types/goal';
import { getDatabase } from '../../database/init';
import { today } from '../../../utils/date';

const storage = new SQLiteGoalStorage();
const WEEK_AGO = () => Date.now() - 8 * 24 * 60 * 60 * 1000;

async function goal(ageMs?: number): Promise<string> {
  const g = await storage.create({
    title: `Goal ${Math.random().toString(36).slice(2)}`,
    unit: 'x',
    targetValue: 1,
    category: GoalCategory.PERSONAL,
    targetDate: undefined,
  } as any);
  if (ageMs !== undefined) {
    await getDatabase().runAsync('UPDATE goals SET created_at = ? WHERE id = ?', [ageMs, g.id]);
  }
  return g.id;
}

const finish = (goalId: string) =>
  storage.addProgress({ goalId, value: 1, progressType: 'add', date: today(), note: '' } as any);

const completionXp = async (goalId: string) => (await storage.getById(goalId))?.completionXp;

beforeEach(async () => {
  await GamificationService.clearAllData();
  const db = getDatabase();
  await db.runAsync('DELETE FROM goal_progress');
  await db.runAsync('DELETE FROM goal_milestones');
  await db.runAsync('DELETE FROM goals');
});

it('a goal created and finished today completes, but pays no bonus', async () => {
  const id = await goal();
  await finish(id);
  expect((await storage.getById(id))?.status).toBe(GoalStatus.COMPLETED);
  expect(await completionXp(id)).toBe(0);
});

it('create → finish → delete, five times, earns no completion bonus', async () => {
  const paidBonus = async () =>
    (
      await getDatabase().getFirstAsync<{ sum: number | null }>(
        "SELECT SUM(amount) as sum FROM xp_transactions WHERE source = 'goal_completion'"
      )
    )?.sum ?? 0;
  for (let i = 0; i < 5; i++) {
    const id = await goal();
    await finish(id);
    expect(await completionXp(id)).toBe(0);
    await storage.delete(id);
  }
  expect(await paidBonus()).toBe(0);
});

it('week-old goals pay, but only 3 bonuses a day', async () => {
  const paid: number[] = [];
  for (let i = 0; i < 5; i++) {
    const id = await goal(WEEK_AGO());
    await finish(id);
    paid.push((await completionXp(id)) ?? -1);
  }
  expect(paid.filter(xp => xp > 0)).toHaveLength(3);
  expect(paid.slice(3)).toEqual([0, 0]);
});

it('a completion without a bonus takes nothing back when undone', async () => {
  const id = await goal();
  await finish(id);
  const before = await GamificationService.getTotalXP();
  await storage.addProgress({ goalId: id, value: 1, progressType: 'subtract', date: today(), note: '' } as any);
  expect((await storage.getById(id))?.status).not.toBe(GoalStatus.COMPLETED);
  // Nothing of the unpaid bonus is taken back.
  const reversed = await getDatabase().getFirstAsync<{ n: number }>(
    "SELECT COUNT(*) as n FROM xp_transactions WHERE source = 'goal_completion' AND amount < 0"
  );
  expect(reversed?.n).toBe(0);
  expect(await GamificationService.getTotalXP()).toBeLessThanOrEqual(before);
});
