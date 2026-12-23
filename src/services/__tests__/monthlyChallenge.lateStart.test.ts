// R1 (Petr 2026-12-20): a NEW user after day 10 gets a short warm-up
//
// WHY THIS EXISTS: a challenge is made only on days 1–10. Someone who installed
// the app on the 15th saw "Your challenge is on its way" for up to three weeks —
// the worst first impression. Now a user who never had a challenge gets a
// warm-up for the rest of the month (targets for the days left, no stars). A
// returning user who skipped days 1–10 still waits for the next month.

import { MonthlyChallengeLifecycleManager } from '../monthlyChallengeLifecycleManager';
import { MonthlyChallengeService } from '../monthlyChallengeService';
import { MonthlyProgressTracker } from '../monthlyProgressTracker';
import { UserActivityTracker } from '../userActivityTracker';
import { sqliteChallengeStorage } from '../storage/SQLiteChallengeStorage';
import { MonthlyChallenge, AchievementCategory } from '../../types/gamification';

jest.mock('@react-native-async-storage/async-storage');
jest.mock('react-native', () => ({
  DeviceEventEmitter: { emit: jest.fn(), addListener: jest.fn(), removeAllListeners: jest.fn() },
  AppState: {
    currentState: 'active',
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
  },
}));
jest.mock('../../config/featureFlags', () => ({
  FEATURE_FLAGS: {
    USE_SQLITE_JOURNAL: false,
    USE_SQLITE_HABITS: false,
    USE_SQLITE_GOALS: false,
    USE_SQLITE_GAMIFICATION: false,
    USE_SQLITE_CHALLENGES: true,
  },
  getGratitudeStorageImpl: () => ({ getAll: jest.fn(async () => []) }),
  getHabitStorageImpl: () => ({ getAll: jest.fn(async () => []) }),
  getGoalStorageImpl: () => ({ getAll: jest.fn(async () => []) }),
}));
jest.mock('../storage/SQLiteChallengeStorage', () => ({
  sqliteChallengeStorage: {
    getActiveChallenges: jest.fn(async () => []),
    getChallengeForMonthIncludingCompleted: jest.fn(async () => null),
    getLifecycleState: jest.fn(async () => null),
    getPreview: jest.fn(async () => null),
    getChallengeHistory: jest.fn(async () => []),
    saveLifecycleState: jest.fn(async () => undefined),
    hasAnyChallenge: jest.fn(async () => false),
  },
}));

const storage = sqliteChallengeStorage as unknown as { hasAnyChallenge: jest.Mock };

const lifecycle = MonthlyChallengeLifecycleManager as unknown as {
  performStartupLifecycleCheck(): Promise<void>;
};

const made = {
  id: 'dec_warm',
  title: 'x',
  startDate: '2026-12-01',
  endDate: '2026-12-31',
  starLevel: 1,
  category: AchievementCategory.HABITS,
  isActive: true,
  requirements: [],
  userBaselineSnapshot: { month: '2026-12' },
} as unknown as MonthlyChallenge;

let generateSpy: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 15, 10, 0), doNotFake: ['setTimeout', 'setImmediate', 'nextTick'] });
  jest.clearAllMocks();
  generateSpy = jest.spyOn(MonthlyChallengeService, 'generateMonthlyChallenge').mockResolvedValue({
    success: true,
    challenge: made,
    generationMetadata: {} as never,
  });
  jest.spyOn(MonthlyProgressTracker, 'initializeChallengeProgress').mockResolvedValue({} as never);
  // Plenty of history: without R1's late start this user would get a FULL challenge
  jest
    .spyOn(UserActivityTracker, 'calculateMonthlyBaseline')
    .mockResolvedValue({ totalActiveDays: 30, isFirstMonth: false } as never);
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('late start (R1)', () => {
  test('day 15, never had a challenge → a warm-up for the rest of the month', async () => {
    storage.hasAnyChallenge.mockResolvedValue(false);

    await lifecycle.performStartupLifecycleCheck();

    expect(generateSpy).toHaveBeenCalledTimes(1);
    const context = generateSpy.mock.calls[0][0];
    expect(context.month).toBe('2026-12');
    expect(context.isFirstMonth).toBe(true); // warm-up: easy, no stars
  });

  test('under 7 days left, never had a challenge → waits for next month', async () => {
    // 23 February 2027: 6 days left (and before the preview days from the 25th)
    jest.setSystemTime(new Date(2027, 1, 23, 10, 0));
    storage.hasAnyChallenge.mockResolvedValue(false);

    await lifecycle.performStartupLifecycleCheck();

    expect(generateSpy).not.toHaveBeenCalled();
  });

  test('day 15, a returning user who skipped days 1–10 → waits for next month', async () => {
    storage.hasAnyChallenge.mockResolvedValue(true);

    await lifecycle.performStartupLifecycleCheck();

    expect(generateSpy).not.toHaveBeenCalled();
  });
});
