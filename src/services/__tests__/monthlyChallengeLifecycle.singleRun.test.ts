// The monthly-challenge start-up runs once at a time (2026-12-12)
//
// WHY THIS EXISTS: on a slow phone the lifecycle manager passed its 8 s start-up
// limit. AppInitializationService counted that as a failure and started a SECOND
// initialize() next to the still-running first one: two start-up checks at once
// and a second "app became active" listener that never went away. The generator
// checks "does this month have a challenge?" and then does slow work, so two runs
// side by side on days 1–10 could make two challenges in one month (D-9).

import { AppInitializationService } from '../appInitializationService';
import { MonthlyChallengeLifecycleManager } from '../monthlyChallengeLifecycleManager';
import { MonthlyChallengeService } from '../monthlyChallengeService';
import { MonthlyProgressTracker } from '../monthlyProgressTracker';
import { UserActivityTracker } from '../userActivityTracker';
import { sqliteChallengeStorage } from '../storage/SQLiteChallengeStorage';
import { MonthlyChallenge, AchievementCategory } from '../../types/gamification';

jest.mock('@react-native-async-storage/async-storage');

jest.mock('../../config/featureFlags', () => ({
  FEATURE_FLAGS: {
    USE_SQLITE_JOURNAL: false,
    USE_SQLITE_HABITS: false,
    USE_SQLITE_GOALS: false,
    USE_SQLITE_GAMIFICATION: false,
    USE_SQLITE_CHALLENGES: true,
  },
  getGratitudeStorageImpl: () => ({ getAll: jest.fn(async () => []) }),
  getHabitStorageImpl: () => ({}),
  getGoalStorageImpl: () => ({}),
}));
jest.mock('../storage/SQLiteChallengeStorage', () => ({
  sqliteChallengeStorage: {
    getActiveChallenges: jest.fn(async () => []),
    getChallengeForMonthIncludingCompleted: jest.fn(async () => null),
    getLifecycleState: jest.fn(async () => null),
    getPreview: jest.fn(async () => null),
    getChallengeHistory: jest.fn(async () => []),
    saveLifecycleState: jest.fn(async () => undefined),
  },
}));

const storage = sqliteChallengeStorage as unknown as {
  getChallengeForMonthIncludingCompleted: jest.Mock;
  getLifecycleState: jest.Mock;
};
// The global test setup mocks react-native without AppState; the manager reads
// it at call time, so it is provided here.
const reactNative = require('react-native') as { AppState?: unknown };
const addListener = (): jest.Mock =>
  (reactNative.AppState as { addEventListener: jest.Mock }).addEventListener;

const lifecycle = MonthlyChallengeLifecycleManager as unknown as {
  performStartupLifecycleCheck(): Promise<void>;
  checkMonthTransition(): Promise<void>;
  registerAppStateListener(): void;
};

const init = AppInitializationService as unknown as {
  initializeService(
    service: {
      name: string;
      initializer: () => Promise<void>;
      dependsOn: string[];
      optional: boolean;
      timeout: number;
    },
    config: { retryAttempts: number }
  ): Promise<{ initialized: boolean; error?: string }>;
};

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const newChallenge = {
  id: 'dec_new',
  title: 'Consistency Master',
  startDate: '2026-12-01',
  endDate: '2026-12-31',
  starLevel: 2,
  category: AchievementCategory.HABITS,
  isActive: true,
  requirements: [],
  userBaselineSnapshot: { month: '2026-12' },
} as unknown as MonthlyChallenge;

let generateSpy: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 3, 10, 0), doNotFake: ['setTimeout', 'setImmediate', 'nextTick'] });
  jest.clearAllMocks();
  reactNative.AppState = {
    currentState: 'active',
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
  };
  MonthlyChallengeLifecycleManager.cleanup();
  // December has no challenge yet and generating one is slow (baseline, history).
  storage.getChallengeForMonthIncludingCompleted.mockResolvedValue(null);
  generateSpy = jest.spyOn(MonthlyChallengeService, 'generateMonthlyChallenge').mockImplementation(async () => {
    await wait(30);
    return { success: true, challenge: newChallenge, generationMetadata: {} as never };
  });
  jest.spyOn(MonthlyProgressTracker, 'initializeChallengeProgress').mockResolvedValue({} as never);
  jest.spyOn(UserActivityTracker, 'calculateMonthlyBaseline').mockResolvedValue({ totalActiveDays: 3 } as never);
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
});

afterEach(() => {
  MonthlyChallengeLifecycleManager.cleanup();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('lifecycle start-up runs once at a time', () => {
  test('start-up, "app became active" and the hourly check at once make ONE challenge', async () => {
    await Promise.all([
      lifecycle.performStartupLifecycleCheck(),
      lifecycle.performStartupLifecycleCheck(),
      lifecycle.checkMonthTransition(),
    ]);

    expect(generateSpy).toHaveBeenCalledTimes(1);
  });

  test('a second initialize() while the first runs joins it — one check, one listener', async () => {
    await Promise.all([
      MonthlyChallengeLifecycleManager.initialize(),
      MonthlyChallengeLifecycleManager.initialize(),
    ]);

    expect(addListener()).toHaveBeenCalledTimes(1);
    expect(generateSpy).toHaveBeenCalledTimes(1);
  });

  test('registering the listener again removes the old one', () => {
    lifecycle.registerAppStateListener();
    const first = addListener().mock.results[0]?.value as { remove: jest.Mock };
    lifecycle.registerAppStateListener();

    expect(first.remove).toHaveBeenCalledTimes(1);
  });

  test('control: a later check (nothing running) still runs', async () => {
    await lifecycle.performStartupLifecycleCheck();
    await lifecycle.performStartupLifecycleCheck();

    expect(storage.getLifecycleState.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});

describe('a service slower than its time limit', () => {
  test('is waited for — never started a second time, and not reported as failed', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    let runs = 0;
    const initializer = async () => {
      runs += 1;
      await wait(60);
    };

    const status = await init.initializeService(
      { name: 'Slow', initializer, dependsOn: [], optional: false, timeout: 10 },
      { retryAttempts: 2 }
    );

    expect(runs).toBe(1);
    expect(status.initialized).toBe(true);
    expect(error).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Slow is slower than 10 ms'));
  });

  test('control: a service that really fails is still retried', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    let runs = 0;
    const initializer = async () => {
      runs += 1;
      if (runs === 1) throw new Error('boom');
    };

    const status = await init.initializeService(
      { name: 'Flaky', initializer, dependsOn: [], optional: false, timeout: 1000 },
      { retryAttempts: 2 }
    );

    expect(runs).toBe(2);
    expect(status.initialized).toBe(true);
  });
});
