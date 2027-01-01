/**
 * A newcomer's first challenge must be something every newcomer can move every day. The goals
 * warm-up asks for days with progress on a goal, and the goal the intro offers ("12 books a
 * year") moves once a month.
 */
import { MonthlyChallengeService } from '../monthlyChallengeService';
import { AchievementCategory } from '../../types/gamification';

it('a warm-up picks habits or the journal, never goals', () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  const picked = new Set<string>();
  // By chance: a third category would stay unseen once in 10¹⁰ runs.
  for (let i = 0; i < 60; i++) {
    picked.add(
      MonthlyChallengeService.generateWarmUpChallenge().challenge.category
    );
  }
  expect([...picked].sort()).toEqual(
    [AchievementCategory.HABITS, AchievementCategory.JOURNAL].sort()
  );
});
