/**
 * The habits' loading state after a start (HabitsContext): an empty list is "no habits"
 * only once they have been read. Home and the intro decide by it.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { HabitsProvider, useHabits } from '../HabitsContext';

let mockRead: { done: (habits: object[]) => void; fail: () => void };
jest.mock('../../config/featureFlags', () => ({
  getHabitStorageImpl: () => ({
    getAll: () =>
      new Promise((resolve, reject) => {
        mockRead = { done: resolve, fail: () => reject(new Error('disk')) };
      }),
    getAllCompletions: async () => [],
  }),
}));
jest.mock('../../services/achievementService', () => ({ AchievementService: {} }));
jest.mock('../../services/analytics', () => ({ FirstDayAnalytics: {} }));
jest.mock('../TutorialContext', () => ({}));

const seen: string[] = [];
function Probe() {
  const { state } = useHabits();
  seen.push(`${state.habits.length} ${state.isLoading ? 'loading' : 'read'}`);
  return null;
}
const start = () =>
  render(
    <HabitsProvider>
      <Probe />
    </HabitsProvider>
  );

beforeEach(() => {
  seen.length = 0;
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

it('never says "no habits" before they are read', async () => {
  start();
  await act(async () => mockRead.done([{ id: 'a' }, { id: 'b' }]));
  expect(seen[0]).toBe('0 loading');
  expect(seen).not.toContain('0 read');
  expect(seen.at(-1)).toBe('2 read');
});

it('says it once it is true', async () => {
  start();
  await act(async () => mockRead.done([]));
  expect(seen.at(-1)).toBe('0 read');
});

it('stops waiting when the read fails', async () => {
  start();
  await act(async () => mockRead.fail());
  expect(seen.at(-1)).toBe('0 read');
});
