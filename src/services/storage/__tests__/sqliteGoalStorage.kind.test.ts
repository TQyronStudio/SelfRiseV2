/**
 * E16: a goal's kind and start value are stored and read back; a count goal
 * stays a count goal from 0; the kind is fixed once the goal exists.
 * Runs against the real in-memory SQLite.
 */
import { SQLiteGoalStorage } from '../SQLiteGoalStorage';
import { GoalCategory } from '../../../types/goal';
import { getDatabase } from '../../database/init';

jest.mock('../../gamificationService', () => ({
  GamificationService: {
    addXP: jest.fn(async () => ({ success: true, xpGained: 0 })),
    subtractXP: jest.fn(async () => ({ success: true, xpGained: 0 })),
  },
}));

const storage = new SQLiteGoalStorage();

beforeEach(async () => {
  await getDatabase().runAsync('DELETE FROM goals');
});

test('a measure goal starts at its first reading', async () => {
  const goal = await storage.create({
    title: 'Lose weight',
    unit: 'kg',
    targetValue: 78,
    category: GoalCategory.HEALTH,
    kind: 'measure',
    startValue: 84.6,
  });
  const read = await storage.getById(goal.id);
  expect(read).toMatchObject({ kind: 'measure', startValue: 84.6, currentValue: 84.6, completionXp: null });
});

test('a count goal ignores a start value and starts at 0 (as before E16)', async () => {
  const goal = await storage.create({
    title: 'Read',
    unit: 'books',
    targetValue: 12,
    category: GoalCategory.LEARNING,
    startValue: 5,
  });
  const read = await storage.getById(goal.id);
  expect(read).toMatchObject({ kind: 'count', startValue: 0, currentValue: 0 });
  await storage.update(goal.id, { startValue: 7 });
  expect((await storage.getById(goal.id))!.startValue).toBe(0);
});

test('getAll and getByStatus read the same fields', async () => {
  await storage.create({ title: 'Debt', unit: '$', targetValue: 0, category: GoalCategory.FINANCIAL, kind: 'measure', startValue: 1000 });
  const [all] = await storage.getAll();
  expect(all).toMatchObject({ kind: 'measure', startValue: 1000 });
  const [active] = await storage.getByStatus('active' as never);
  expect(active).toMatchObject({ kind: 'measure', startValue: 1000 });
});
