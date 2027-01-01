/**
 * A goal's log is on the screen at the tap (GoalsContext, LOG_AHEAD): the storage takes a while —
 * the entry, the XP, the milestones — and until 2026-12-29 the number waited for all of it, so
 * the XP came before what they were for. The storage still has the last word.
 */
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { GoalStatus } from '../../types/goal';
import { addDays, today } from '../../utils/date';
import { GoalsProvider, useGoals } from '../GoalsContext';

/** What the storage holds. */
let mockStored = {
  id: 'g',
  currentValue: 11,
  targetValue: 12,
  status: 'active',
};
let mockAnswer: {
  stored: (entry: object) => void;
  failed: (error: Error) => void;
};
const mockGetById = jest.fn(async () => ({ ...mockStored }));
jest.mock('../../config/featureFlags', () => ({
  getGoalStorageImpl: () => ({
    cleanupInvalidData: async () => undefined,
    getAll: async () => [{ ...mockStored }],
    getAllProgress: async () => [],
    getGoalStats: async () => ({ goalId: 'g' }),
    getById: () => mockGetById(),
    addProgress: () =>
      new Promise((stored, failed) => {
        mockAnswer = { stored, failed };
      }),
  }),
}));
jest.mock('../../services/achievementService', () => ({
  AchievementService: {},
}));
jest.mock('../TutorialContext', () => ({}));

const log = (more: object = {}) =>
  ({
    goalId: 'g',
    value: 1,
    note: '',
    date: today(),
    progressType: 'add',
    ...more,
  }) as const;

async function open() {
  const view = renderHook(() => useGoals(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <GoalsProvider>{children}</GoalsProvider>
    ),
  });
  await act(async () => view.result.current.actions.loadGoals());
  const goal = () => view.result.current.state.goals[0]!;
  /** The tap: the storage has the entry, but has not answered yet. `end`: what came of it. */
  const tap = async (entry = log()) => {
    const log: { end?: unknown } = {};
    await act(async () => {
      view.result.current.actions.addProgress(entry as never).then(
        stored => (log.end = stored),
        error => (log.end = error)
      );
    });
    return log;
  };
  return { goal, tap };
}

beforeEach(() => {
  mockStored = { id: 'g', currentValue: 11, targetValue: 12, status: 'active' };
  mockGetById.mockClear();
});

it('shows the new value before the storage has answered', async () => {
  const { goal, tap } = await open();
  await tap();
  expect(goal().currentValue).toBe(12);
  // Whether the goal is finished is the storage's to say: it pays for it.
  expect(goal().status).toBe(GoalStatus.ACTIVE);

  mockStored = { ...mockStored, currentValue: 12, status: 'completed' };
  await act(async () => mockAnswer.stored({ id: 'p' }));
  expect(goal()).toMatchObject({ currentValue: 12, status: 'completed' });
});

it('takes off and sets like the storage does', async () => {
  const { goal, tap } = await open();
  await tap(log({ progressType: 'subtract', value: 20 }) as never);
  expect(goal().currentValue).toBe(0);
  await tap(log({ progressType: 'set', value: 7 }) as never);
  expect(goal().currentValue).toBe(7);
});

it('has the stored goal before the next log may begin', async () => {
  const { goal, tap } = await open();
  const first = await tap();
  mockStored = { ...mockStored, currentValue: 11.5 };
  await act(async () => mockAnswer.stored({ id: 'p' }));
  expect(first.end).toEqual({ id: 'p' });
  // Not a moment later: it would come over the number of a second tap.
  expect(goal().currentValue).toBe(11.5);
});

it('goes back when it could not be stored, also when the storage cannot be read', async () => {
  const { goal, tap } = await open();
  const first = await tap();
  expect(goal().currentValue).toBe(12);
  await act(async () => mockAnswer.failed(new Error('db')));
  expect(first.end).toBeInstanceOf(Error);
  expect(goal().currentValue).toBe(11);

  await tap();
  mockGetById.mockRejectedValueOnce(new Error('db'));
  await act(async () => mockAnswer.failed(new Error('db')));
  expect(goal().currentValue).toBe(11);
});

it('a stored entry is no failure because the goal could not be read after it', async () => {
  const { goal, tap } = await open();
  const first = await tap();
  mockGetById.mockRejectedValueOnce(new Error('db'));
  mockStored = { ...mockStored, currentValue: 12, status: 'completed' };
  await act(async () => mockAnswer.stored({ id: 'p' }));
  expect(first.end).toEqual({ id: 'p' });
  // Read once more: a goal at its end and never completed would hold its card for good.
  await waitFor(() => expect(goal().status).toBe('completed'));
});

it('a log for an earlier day waits for the storage: a newer reading may stand over it', async () => {
  const { goal, tap } = await open();
  await tap(log({ date: addDays(today(), -1) }) as never);
  expect(goal().currentValue).toBe(11);
});
