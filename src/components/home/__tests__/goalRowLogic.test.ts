/** Which goal stands on Home (goalRowLogic.ts). */
import type { Goal, GoalProgress } from '@/src/types/goal';
import { choiceKey, goalForHome } from '../goalRowLogic';

const TODAY = '2027-01-10';
const goal = (id: string, targetDate?: string, made = '2027-01-01') =>
  ({ id, targetDate, createdAt: new Date(made) }) as unknown as Goal;
const entry = (goalId: string, at: string) =>
  ({ goalId, createdAt: new Date(at) }) as unknown as GoalProgress;
const pick = (goals: Goal[], progress: GoalProgress[] = []) =>
  goalForHome(goals, progress, TODAY)?.id ?? null;

it('nobody without a goal has the row', () => expect(pick([])).toBeNull());

it('the nearest deadline still ahead, today included', () => {
  const goals = [
    goal('none'),
    goal('june', '2027-06-01'),
    goal('march', '2027-03-01'),
  ];
  expect(pick(goals)).toBe('march');
  expect(pick([...goals, goal('today', TODAY)])).toBe('today');
  // The form of the old app.
  expect(pick([...goals, goal('old', '01.02.2027')])).toBe('old');
});

it('a passed deadline does not hold the place', () => {
  expect(
    pick([goal('late', '2026-12-31', '2026-12-01'), goal('june', '2027-06-01')])
  ).toBe('june');
});

it('without deadlines the one nobody has touched for the longest time', () => {
  const goals = [goal('books'), goal('money'), goal('run')];
  const progress = [
    entry('books', '2027-01-09'),
    entry('books', '2027-01-02'),
    entry('money', '2027-01-05'),
    entry('run', '2027-01-08'),
  ];
  expect(pick(goals, progress)).toBe('money');
  // Never touched since it was made.
  expect(pick([...goals, goal('new', undefined, '2027-01-03')], progress)).toBe(
    'new'
  );
});

it('is chosen again for a new day, a new goal or deadline; not after a log', () => {
  const goals = [goal('a'), goal('b', '2027-06-01')];
  const key = choiceKey(goals, TODAY);
  const logged = goals.map(g => ({ ...g, currentValue: 5 }));
  expect(choiceKey(logged, TODAY)).toBe(key);
  expect(choiceKey(goals, '2027-01-11')).not.toBe(key);
  expect(choiceKey([...goals, goal('c')], TODAY)).not.toBe(key);
  expect(choiceKey([goals[0]!, goal('b', '2027-05-01')], TODAY)).not.toBe(key);
});
