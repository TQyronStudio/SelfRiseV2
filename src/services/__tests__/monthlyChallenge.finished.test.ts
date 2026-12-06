// A challenge finished mid-month stays visible (E17)
//
// WHY THIS EXISTS (2026-12-06): with SQLite, the tracker and the service read
// challenges through getActiveChallenges() — status 'active' only. Completing a
// challenge archives it as 'completed' at once, so after a restart:
//   - Home found no challenge and said "Your challenge is on its way" for the
//     rest of the month (the new "Done" card was unreachable),
//   - the detail's calendar of a finished challenge came back empty.
// The reads of THIS month's challenge must include the completed one.

import { MonthlyProgressTracker } from '../monthlyProgressTracker';
import { sqliteChallengeStorage } from '../storage/SQLiteChallengeStorage';
import { MonthlyChallenge, AchievementCategory } from '../../types/gamification';

jest.mock('@react-native-async-storage/async-storage');
jest.mock('react-native', () => ({
  DeviceEventEmitter: { emit: jest.fn(), addListener: jest.fn() },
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
    getChallengeById: jest.fn(async () => null),
    getDailySnapshots: jest.fn(async () => []),
  },
}));
jest.mock('../gamificationService', () => ({
  GamificationService: { getTransactionsByDateRange: jest.fn(async () => []), addXP: jest.fn() },
}));
jest.mock('../starRatingService', () => ({ StarRatingService: {} }));
jest.mock('../monthlyChallengeService', () => ({ MonthlyChallengeService: {} }));

const storage = sqliteChallengeStorage as unknown as {
  getActiveChallenges: jest.Mock;
  getChallengeById: jest.Mock;
  getDailySnapshots: jest.Mock;
};

const finished = {
  id: 'dec_done',
  title: 'Consistency Master',
  description: '',
  startDate: '2026-12-01',
  endDate: '2026-12-31',
  baseXPReward: 500,
  starLevel: 2,
  category: AchievementCategory.HABITS,
  isActive: false,
  requirements: [
    {
      type: 'habits',
      target: 40,
      currentValue: 40,
      description: '',
      trackingKey: 'scheduled_habit_completions',
      progressMilestones: [0.25, 0.5, 0.75],
    },
  ],
} as unknown as MonthlyChallenge;

const snapshot = (date: string, challengeId = 'dec_done') => ({
  challengeId,
  date,
  dailyContributions: { scheduled_habit_completions: 2 },
});

beforeEach(() => {
  jest.clearAllMocks();
  (MonthlyProgressTracker as unknown as { clearProgressCache(id: string): void }).clearProgressCache('dec_done');
  storage.getActiveChallenges.mockResolvedValue([]);
  storage.getChallengeById.mockImplementation(async (id: string) => (id === 'dec_done' ? finished : null));
});

describe('a challenge finished this month', () => {
  it('still has its progress — Done, not "on its way"', async () => {
    const progress = await MonthlyProgressTracker.getChallengeProgress('dec_done');
    expect(progress).not.toBeNull();
    expect(progress!.isCompleted).toBe(true);
    expect(progress!.progress.scheduled_habit_completions).toBe(40);
  });

  it('an unknown challenge still has none', async () => {
    expect(await MonthlyProgressTracker.getChallengeProgress('nope')).toBeNull();
  });

  it('keeps its calendar: its own days, only inside its month', async () => {
    storage.getDailySnapshots.mockImplementation(async (id: string) =>
      id === 'dec_done' ? [snapshot('2026-11-30'), snapshot('2026-12-05'), snapshot('2026-12-06')] : []
    );
    const days = await MonthlyProgressTracker.getChallengeSnapshots(finished);
    expect(days.map(d => d.date)).toEqual(['2026-12-05', '2026-12-06']);
    // Read by its own id — never through the active-only list.
    expect(storage.getDailySnapshots).toHaveBeenCalledWith('dec_done');
  });
});
