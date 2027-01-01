/**
 * One action, one trophy moment (AchievementContext): it carries the XP of its own trophies and
 * whose payments they are, so that exactly these leave as it closes. Two moments of one tap used
 * to let go of each other's: the window said +200 and 300 flew (2027-01-01).
 */
import React from 'react';
import { DeviceEventEmitter } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { postTrophyNote } from '../../services/moments/noteBus';
import { AchievementProvider } from '../AchievementContext';

const mockEnqueue = jest.fn();
jest.mock('../ModalQueueContext', () => ({
  useModalQueue: () => ({ enqueue: mockEnqueue }),
  ModalPriority: { ACHIEVEMENT: 41, LEVEL_UP: 42 },
}));
jest.mock('../TutorialContext', () => ({
  isTutorialActive: async () => false,
}));
jest.mock('../../services/moments/noteBus', () => ({
  postTrophyNote: jest.fn(),
}));
jest.mock('../../services/achievementService', () => ({
  AchievementService: {},
}));
jest.mock('../../services/achievementStorage', () => ({
  AchievementStorage: {
    getUserAchievements: async () => ({ unlockedAchievements: [] }),
  },
}));
let mockTotal = 0;
jest.mock('../../services/gamificationService', () => ({
  GamificationService: { getTotalXP: async () => mockTotal },
}));

// The test setup mocks DeviceEventEmitter: hand the events to who registered.
const addListener = DeviceEventEmitter.addListener as unknown as jest.Mock;
const emit = (name: string, event: unknown) =>
  act(() =>
    addListener.mock.calls
      .filter(([registered]) => registered === name)
      .forEach(([, listener]) => listener(event))
  );
const pays = (sourceId: string, amount: number) =>
  emit('xpGained', { amount, source: 'achievement_unlock', sourceId });
const unlocks = (id: string, rarity: string, xpReward: number) =>
  emit('achievementUnlocked', {
    achievement: { id, rarity, xpReward, nameKey: id, icon: '🏆' },
    xpAwarded: xpReward,
    timestamp: Date.now(),
  });
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

let clock = Date.now();
beforeEach(async () => {
  jest.useFakeTimers({ now: (clock += 60_000) });
  addListener.mockClear();
  mockEnqueue.mockClear();
  (postTrophyNote as jest.Mock).mockClear();
  mockTotal = 5000;
  render(<AchievementProvider>{null}</AchievementProvider>);
  await pass(10);
});
afterEach(() => jest.useRealTimers());

it('the window and the note of one tap each name their own payments, a collection with them', async () => {
  // A completed collection is paid before its trophy; it belongs to the same moment.
  pays('trophy_collection:c1', 75);
  unlocks('big', 'epic', 200);
  pays('big', 200);
  await pass(450);
  unlocks('small', 'common', 100);
  pays('small', 100);
  await pass(450);
  expect(mockEnqueue).toHaveBeenCalledTimes(1);
  expect(mockEnqueue.mock.calls[0][0].props).toMatchObject({
    xpAwarded: 275,
    payers: ['trophy_collection:c1', 'big'],
  });
  expect(postTrophyNote).toHaveBeenCalledTimes(1);
  expect(postTrophyNote).toHaveBeenCalledWith(
    expect.objectContaining({ xp: 100, payers: ['small'] })
  );
});

it('a new chapter with trophies inside names them as well', async () => {
  const { getXPRequiredForLevel } = jest.requireActual(
    '../../services/levelCalculation'
  );
  mockTotal = getXPRequiredForLevel(11) + 20;
  unlocks('small', 'common', 100);
  pays('small', 100);
  await pass(450);
  expect(mockEnqueue).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'level_up',
      props: expect.objectContaining({ xp: 100, payers: ['small'] }),
    })
  );
});

it('a payment from long ago belongs to no later trophy', async () => {
  pays('trophy_collection:old', 75);
  await pass(5000);
  unlocks('small', 'common', 100);
  pays('small', 100);
  await pass(450);
  expect(postTrophyNote).toHaveBeenCalledWith(
    expect.objectContaining({ xp: 100, payers: ['small'] })
  );
});
