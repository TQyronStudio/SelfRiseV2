// E32 second audit (2026-12-20): the lifecycle's way back from a failure.
//
// WHY THIS EXISTS:
// - A failed month transition retried through handleMonthTransition, which
//   handed back the very transition that was retrying — the app waited on
//   itself until it was restarted, and no challenge came that month.
// - Every retry started its count at 0 again, so a failure that kept coming
//   back looped for good, 5 s apart, and a late-start warm-up (R1) retried as
//   an ordinary challenge.
// - A challenge that reached 100 % but stayed open (a write failed between
//   paying and archiving) was never archived as completed — the month streak
//   broke.
// - From the 31st, "today + 31 days" skipped a month (31 Jan → March).

import { MonthlyChallengeLifecycleManager } from '../monthlyChallengeLifecycleManager';
import { MonthlyChallengeService } from '../monthlyChallengeService';
import { MonthlyProgressTracker } from '../monthlyProgressTracker';
import { MonthlyChallenge, MonthlyChallengeProgress, AchievementCategory } from '../../types/gamification';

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
    hasAnyChallenge: jest.fn(async () => true),
  },
}));

const lifecycle = MonthlyChallengeLifecycleManager as unknown as {
  config: { errorRetryDelayMs: number; errorRetryAttempts: number };
  transitioning: Promise<void> | null;
  handleMonthTransition(month: string): Promise<void>;
  generateChallengeFromPreview(preview: null, options?: { lateStart?: boolean }): Promise<void>;
  getPreviewForMonth(month: string): Promise<null>;
  closeQuietly(challenge: MonthlyChallenge): Promise<void>;
  checkAndGeneratePreview(): Promise<void>;
  generatePreview(month: string): Promise<void>;
};

const made = {
  id: 'dec',
  title: 'x',
  startDate: '2026-12-01',
  endDate: '2026-12-31',
  starLevel: 2,
  category: AchievementCategory.HABITS,
  isActive: true,
  requirements: [],
  userBaselineSnapshot: { month: '2026-12' },
} as unknown as MonthlyChallenge;

/** Resolves to 'stuck' when `promise` doesn't settle in time (the old deadlock). */
function settlesOrStuck(promise: Promise<unknown>, ms = 1500): Promise<'settled' | 'stuck'> {
  return Promise.race([
    promise.then(() => 'settled' as const),
    new Promise<'stuck'>(resolve => setTimeout(() => resolve('stuck'), ms)),
  ]);
}

let savedDelay: number;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 5, 10, 0), doNotFake: ['setTimeout', 'setImmediate', 'nextTick', 'clearTimeout'] });
  jest.clearAllMocks();
  savedDelay = lifecycle.config.errorRetryDelayMs;
  lifecycle.config.errorRetryDelayMs = 0;
  lifecycle.transitioning = null;
  jest.spyOn(MonthlyProgressTracker, 'initializeChallengeProgress').mockResolvedValue({} as never);
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  lifecycle.config.errorRetryDelayMs = savedDelay;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('a failed month transition recovers', () => {
  test('the retry runs the transition again instead of waiting on itself', async () => {
    const preview = jest
      .spyOn(lifecycle, 'getPreviewForMonth')
      .mockRejectedValueOnce(new Error('storage busy')) // retriable
      .mockResolvedValue(null);
    const generate = jest
      .spyOn(MonthlyChallengeService, 'generateChallengeForCurrentMonth')
      .mockResolvedValue({ success: true, challenge: made, generationMetadata: {} as never });

    const outcome = await settlesOrStuck(lifecycle.handleMonthTransition('2026-12'));

    expect(outcome).toBe('settled');
    expect(preview).toHaveBeenCalledTimes(2);
    expect(generate).toHaveBeenCalledTimes(1);
  });
});

describe('retries are counted and keep their options', () => {
  test('a failure that keeps coming back stops after the allowed retries', async () => {
    const generate = jest
      .spyOn(MonthlyChallengeService, 'generateChallengeForCurrentMonth')
      .mockRejectedValue(new Error('network down'));

    const outcome = await settlesOrStuck(lifecycle.generateChallengeFromPreview(null, { lateStart: true }));

    expect(outcome).toBe('settled');
    expect(generate).toHaveBeenCalledTimes(1 + lifecycle.config.errorRetryAttempts);
    // Every retry is still the late-start warm-up (R1)
    for (const call of generate.mock.calls) expect(call[2]).toEqual({ lateStart: true });
  });
});

describe('a finished challenge left open is archived as completed', () => {
  test('100 % reached, still active at closure → completed with its XP, not failed', async () => {
    jest.spyOn(MonthlyProgressTracker, 'getChallengeProgress').mockResolvedValue({
      challengeId: made.id,
      isCompleted: true,
      completionPercentage: 100,
      xpEarned: 840,
    } as unknown as MonthlyChallengeProgress);
    const archive = jest.spyOn(MonthlyChallengeService, 'archiveCompletedChallenge').mockResolvedValue(undefined as never);

    await lifecycle.closeQuietly(made);

    expect(archive).toHaveBeenCalledWith(made.id, { status: 'completed', completionPercentage: 100, xpEarned: 840 });
  });
});

describe('the next month from the 31st', () => {
  test('31 January → the preview is for February, not March', async () => {
    jest.setSystemTime(new Date(2027, 0, 31, 10, 0));
    jest.spyOn(lifecycle, 'getPreviewForMonth').mockResolvedValue(null);
    const preview = jest.spyOn(lifecycle, 'generatePreview').mockResolvedValue(undefined);

    await lifecycle.checkAndGeneratePreview();

    expect(preview).toHaveBeenCalledWith('2027-02');
  });
});
