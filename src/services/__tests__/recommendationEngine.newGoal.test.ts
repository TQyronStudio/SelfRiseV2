/**
 * "Set a new goal" is for who has none (2027-01-01): on the first evening Home offered it to
 * somebody who had made a goal ten minutes before.
 */
import { RecommendationEngine } from '../recommendationEngine';
import { Goal, GoalStatus } from '../../types/goal';

const goal = (status: GoalStatus) =>
  ({
    id: status,
    title: 'Read books',
    unit: 'books',
    targetValue: 6,
    currentValue: 1,
    status,
    createdAt: new Date(),
    startDate: '2027-01-01',
  }) as unknown as Goal;
const offersGoal = async (goals: Goal[]) =>
  (await RecommendationEngine.generateRecommendations([], [], goals, [])).some(
    r => r.type === 'new_goal'
  );

it('offers a goal where there is none, or only finished ones', async () => {
  expect(await offersGoal([])).toBe(true);
  expect(await offersGoal([goal(GoalStatus.COMPLETED)])).toBe(true);
});

it('does not with one active goal', async () => {
  expect(await offersGoal([goal(GoalStatus.ACTIVE)])).toBe(false);
});
