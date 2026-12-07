// One challenge per month — even after finishing it early (D-9)
//
// WHY THIS EXISTS (2026-12-07): completing a challenge archives it as
// 'completed' at once, and with SQLite the ACTIVE list no longer holds it. The
// start-up check and the generator both asked "is there an ACTIVE challenge this
// month?", so whoever finished by day 10 and restarted the app got a SECOND
// challenge that month (grace period = days 1–10). Petr: "two monthly
// challenges in one month is nonsense". The month's completed challenge counts.

import { MonthlyChallengeLifecycleManager } from '../monthlyChallengeLifecycleManager';
import { MonthlyChallengeService } from '../monthlyChallengeService';
import { MonthlyProgressTracker } from '../monthlyProgressTracker';
import { UserActivityTracker } from '../userActivityTracker';
import { sqliteChallengeStorage } from '../storage/SQLiteChallengeStorage';
import { MonthlyChallenge, AchievementCategory } from '../../types/gamification';
import { TFunction } from 'i18next';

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
  getActiveChallenges: jest.Mock;
  getChallengeForMonthIncludingCompleted: jest.Mock;
};

const t = ((key: string) => key) as TFunction;

/** December's challenge, finished on the 8th and archived as completed. */
const finishedInDecember = {
  id: 'dec_done',
  title: 'Consistency Master',
  startDate: '2026-12-01',
  endDate: '2026-12-31',
  starLevel: 2,
  category: AchievementCategory.HABITS,
  isActive: false,
  requirements: [],
  userBaselineSnapshot: { month: '2026-12' },
} as unknown as MonthlyChallenge;

const lifecycle = MonthlyChallengeLifecycleManager as unknown as {
  performStartupLifecycleCheck(): Promise<void>;
  checkMonthTransition(): Promise<void>;
  generateChallengeFromPreview(preview: null): Promise<void>;
  getLifecycleStatus(): Promise<{ currentState: string }>;
};

let generateSpy: jest.SpyInstance;
let initProgressSpy: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 9, 10, 0), doNotFake: ['setTimeout', 'setImmediate', 'nextTick'] });
  jest.clearAllMocks();
  storage.getActiveChallenges.mockResolvedValue([]);
  storage.getChallengeForMonthIncludingCompleted.mockImplementation(async (month: string) =>
    month === '2026-12' ? finishedInDecember : null
  );
  generateSpy = jest.spyOn(MonthlyChallengeService, 'generateMonthlyChallenge').mockResolvedValue({
    success: true,
    challenge: { ...finishedInDecember, id: 'dec_second', isActive: true },
    generationMetadata: {} as never,
  });
  initProgressSpy = jest
    .spyOn(MonthlyProgressTracker, 'initializeChallengeProgress')
    .mockResolvedValue({} as never);
  jest
    .spyOn(UserActivityTracker, 'calculateMonthlyBaseline')
    .mockResolvedValue({ totalActiveDays: 3 } as never);
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('one challenge per month (D-9)', () => {
  test('a restart on day 9 after finishing early makes no second challenge', async () => {
    await lifecycle.performStartupLifecycleCheck();

    expect(storage.getChallengeForMonthIncludingCompleted).toHaveBeenCalledWith('2026-12');
    expect(generateSpy).not.toHaveBeenCalled();
    expect(initProgressSpy).not.toHaveBeenCalled();
  });

  test('the periodic month check does not make one either', async () => {
    await lifecycle.checkMonthTransition();
    expect(generateSpy).not.toHaveBeenCalled();
  });

  test('the generator itself returns the finished challenge instead of a new one', async () => {
    const result = await MonthlyChallengeService.generateChallengeForCurrentMonth('local_user', t);

    expect(generateSpy).not.toHaveBeenCalled();
    expect(result.alreadyExisted).toBe(true);
    expect(result.challenge.id).toBe('dec_done');
  });

  test('a month that already has its challenge never gets its progress started again', async () => {
    // Reaching generation anyway (e.g. two checks racing) must not zero the
    // finished challenge's progress or announce it as new.
    await lifecycle.generateChallengeFromPreview(null);

    expect(generateSpy).not.toHaveBeenCalled();
    expect(initProgressSpy).not.toHaveBeenCalled();
  });

  test('control: a month without any challenge still gets one in the first 10 days', async () => {
    storage.getChallengeForMonthIncludingCompleted.mockResolvedValue(null);

    await lifecycle.performStartupLifecycleCheck();

    expect(generateSpy).toHaveBeenCalledTimes(1);
    expect(initProgressSpy).toHaveBeenCalledTimes(1);
  });
});
