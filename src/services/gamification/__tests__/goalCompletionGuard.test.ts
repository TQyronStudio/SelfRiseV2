/**
 * The goal completion bonus cannot be farmed (release audit 7.1.0, Petr 2026-12-18):
 * a week-old goal, at most 3 bonuses a day.
 */
import {
  goalCompletionBlock,
  goalCompletionPaysFrom,
  MAX_PAID_GOAL_COMPLETIONS_PER_DAY,
} from '../goalCompletionGuard';

const at = (d: string) => new Date(`${d}T12:00:00`);

it('a goal created today pays no bonus', () => {
  expect(goalCompletionBlock(at('2026-12-18'), '2026-12-18', 0)).toBe('too_young');
});

it('pays from the day it is one week old', () => {
  expect(goalCompletionBlock(at('2026-12-11'), '2026-12-17', 0)).toBe('too_young');
  expect(goalCompletionBlock(at('2026-12-11'), '2026-12-18', 0)).toBeNull();
});

it('pays at most 3 bonuses a day', () => {
  const old = at('2026-11-01');
  expect(MAX_PAID_GOAL_COMPLETIONS_PER_DAY).toBe(3);
  expect(goalCompletionBlock(old, '2026-12-18', 2)).toBeNull();
  expect(goalCompletionBlock(old, '2026-12-18', 3)).toBe('daily_limit');
});

it('old data without a creation date still pays (the rule stops new shortcuts)', () => {
  expect(goalCompletionBlock(undefined, '2026-12-18', 0)).toBeNull();
});

it('tells the first paying day', () => {
  expect(goalCompletionPaysFrom(at('2026-12-11'))).toBe('2026-12-18');
  expect(goalCompletionPaysFrom(undefined)).toBeNull();
});
