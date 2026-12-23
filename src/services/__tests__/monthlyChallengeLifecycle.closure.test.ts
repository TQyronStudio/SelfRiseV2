// Monthly Challenge Lifecycle — Month-End Closure Regression Suite (audit 3g)
//
// WHY THIS EXISTS (super audit Fáze 3, session #9): the plan demands the
// failure-path closure (`closePreviousChallenge`) verified for ALL 14
// templates, not a spot-check. The closure logic is template-agnostic, so this
// suite drives it once per REAL template shape and asserts the contract:
//   - star rating updated with the real completion percentage (isWarmUp guard),
//   - monthly streak reset (category, false),
//   - challenge archived,
//   - NO XP awarded for a failed challenge,
//   - `monthly_challenge_failed` emitted with correct failureType
//     (< 70 % → 'failure', 70-99 % → 'partial'),
//   - already-completed challenges are a no-op.

import { DeviceEventEmitter } from 'react-native';
import { MonthlyChallengeLifecycleManager } from '../monthlyChallengeLifecycleManager';
import { MonthlyChallengeService } from '../monthlyChallengeService';
import { MonthlyProgressTracker } from '../monthlyProgressTracker';
import { StarRatingService } from '../starRatingService';
import { GamificationService } from '../gamificationService';
import { MonthlyChallenge, AchievementCategory } from '../../types/gamification';
import { TFunction } from 'i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage');
jest.mock('react-native', () => ({
  DeviceEventEmitter: {
    emit: jest.fn(),
    addListener: jest.fn(),
    removeAllListeners: jest.fn(),
  },
  AppState: {
    currentState: 'active',
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
    removeEventListener: jest.fn(),
  },
}));

const t = ((key: string) => key) as TFunction;
const mockEmit = DeviceEventEmitter.emit as jest.Mock;

/** Sensible target per tracking key (balance is a 0-1 fraction). */
function targetFor(trackingKey: string): number {
  switch (trackingKey) {
    case 'balance_score': return 0.8;
    case 'monthly_xp_total': return 2000;
    case 'avg_entry_length': return 60;
    default: return 20;
  }
}

function buildChallenge(templateId: string, category: AchievementCategory, trackingKey: string, starLevel: 1 | 2 | 3 | 4 | 5): MonthlyChallenge {
  return {
    id: `closure_test_${templateId}`,
    title: `Closure: ${templateId}`,
    description: 'closure regression',
    startDate: '2026-06-01',
    endDate: '2026-06-30',
    baseXPReward: 5000,
    starLevel,
    category,
    requirements: [{
      type: 'habits',
      description: 'r',
      trackingKey,
      target: targetFor(trackingKey),
      baselineValue: 0,
      scalingMultiplier: 1,
      progressMilestones: [0.25, 0.5, 0.75],
    } as any],
    userBaselineSnapshot: {
      month: '2026-06', // previous month → closure must trigger
      analysisStartDate: '2026-06-01',
      analysisEndDate: '2026-06-30',
      dataQuality: 'complete',
      totalActiveDays: 20,
    },
    scalingFormula: 'test',
    isActive: true,
    generationReason: 'scheduled',
    categoryRotation: [],
    templateId,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function buildProgress(challenge: MonthlyChallenge, completionPercentage: number, isCompleted = false) {
  const req = challenge.requirements[0]!;
  return {
    challengeId: challenge.id,
    progress: { [req.trackingKey]: (completionPercentage / 100) * req.target },
    completionPercentage,
    isCompleted,
    currentStreak: 2,
    daysActive: 10,
    daysRemaining: 0,
    activeDays: [],
    projectedCompletion: completionPercentage,
    weeklyProgress: {},
    milestonesReached: {},
    xpEarned: 0,
  } as any;
}

/** All 14 real template shapes (id, category, trackingKey, a valid starLevel). */
function allTemplateShapes(): Array<{ id: string; category: AchievementCategory; trackingKey: string; starLevel: 1 | 2 | 3 | 4 | 5 }> {
  const categories = [
    AchievementCategory.HABITS,
    AchievementCategory.JOURNAL,
    AchievementCategory.GOALS,
    AchievementCategory.CONSISTENCY,
  ];
  const shapes: Array<{ id: string; category: AchievementCategory; trackingKey: string; starLevel: 1 | 2 | 3 | 4 | 5 }> = [];
  for (const category of categories) {
    for (const template of MonthlyChallengeService.getTemplatesForCategory(category, t)) {
      shapes.push({
        id: template.id,
        category,
        trackingKey: template.requirementTemplates[0]!.trackingKey,
        starLevel: template.starLevelRequirements.minLevel as 1 | 2 | 3 | 4 | 5,
      });
    }
  }
  return shapes;
}

describe('Month-end closure (closePreviousChallenge) — all 14 templates (3g)', () => {
  let starSpy: jest.SpyInstance;
  let failuresSpy: jest.SpyInstance;
  let streakSpy: jest.SpyInstance;
  let archiveSpy: jest.SpyInstance;
  let addXPSpy: jest.SpyInstance;
  let storedSpy: jest.SpyInstance;
  let getProgressSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    starSpy = jest.spyOn(StarRatingService, 'updateStarRatingForCompletion').mockResolvedValue({
      previousStars: 3, newStars: 3, reason: 'failure',
    } as any);
    failuresSpy = jest.spyOn(StarRatingService, 'getConsecutiveFailures').mockResolvedValue(1);
    streakSpy = jest.spyOn(GamificationService, 'updateMonthlyStreak').mockResolvedValue(undefined as any);
    addXPSpy = jest.spyOn(GamificationService, 'addXP').mockResolvedValue({ success: true } as any);
    archiveSpy = jest.spyOn(MonthlyChallengeService, 'archiveCompletedChallenge').mockResolvedValue(undefined);
    // The STORED list (what SQLite's getActiveChallenges returns), not the
    // lookup on top of it: D-13 was that very lookup (getCurrentChallenge only
    // ever returned the current month), so the test must run the real one.
    storedSpy = jest.spyOn(MonthlyChallengeService as any, 'getAllStoredChallenges');
    getProgressSpy = jest.spyOn(MonthlyProgressTracker, 'getChallengeProgress');
    jest.spyOn(MonthlyChallengeService, 'hasCompletedChallengeInMonth').mockResolvedValue(false);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function closeWith(challenge: MonthlyChallenge, progress: any): Promise<void> {
    storedSpy.mockResolvedValue([challenge]);
    getProgressSpy.mockResolvedValue(progress);
    await (MonthlyChallengeLifecycleManager as any).closePreviousChallenge('2026-07');
  }

  test('failure path holds the contract for every template (50 % < 70 %)', async () => {
    const shapes = allTemplateShapes();
    expect(shapes).toHaveLength(14); // catalog completeness guard

    for (const shape of shapes) {
      jest.clearAllMocks();
      const challenge = buildChallenge(shape.id, shape.category, shape.trackingKey, shape.starLevel);
      await closeWith(challenge, buildProgress(challenge, 50));

      // Star rating gets the REAL percentage and the failure flag
      expect(starSpy).toHaveBeenCalledTimes(1);
      expect(starSpy.mock.calls[0]![0]).toMatchObject({
        challengeId: challenge.id,
        category: shape.category,
        completionPercentage: 50,
        wasCompleted: false,
        isWarmUp: false,
      });

      // Streak reset for the right category
      expect(streakSpy).toHaveBeenCalledWith(shape.category, false, shape.starLevel);

      // Archived with the REAL final stats (N-3.17: history must not keep
      // the stale generation-time row, and a failed challenge is 'failed')
      expect(archiveSpy).toHaveBeenCalledWith(challenge.id, expect.objectContaining({
        status: 'failed',
        completionPercentage: 50,
        xpEarned: 0,
      }));

      // NO XP for a failed challenge
      expect(addXPSpy).not.toHaveBeenCalled();

      // Failure modal event with correct classification
      const failedEmit = mockEmit.mock.calls.find(c => c[0] === 'monthly_challenge_failed');
      expect({ id: shape.id, emitted: !!failedEmit }).toEqual({ id: shape.id, emitted: true });
      expect(failedEmit![1]).toMatchObject({
        challengeId: challenge.id,
        category: shape.category,
        completionPercentage: 50,
        failureType: 'failure', // < 70 %
        totalRequirements: 1,
        requirementsCompleted: 0,
      });
    }
  });

  // E18: the month recap is kept until shown (the closure runs at app start,
  // maybe before the UI listens) and carries what its window tells.
  test('the recap is saved before the event and carries the challenge, its values and the star outcome', async () => {
    const challenge = buildChallenge('habits_consistency_master', AchievementCategory.HABITS, 'scheduled_habit_completions', 3);
    starSpy.mockResolvedValue({
      category: AchievementCategory.HABITS, previousStars: 3, newStars: 2, reason: 'double_failure',
    } as any);
    // The streak this miss ends comes from the stored months, not from the
    // progress record (whose currentStreak an unfinished month never sets).
    const streakRead = jest.spyOn(MonthlyChallengeService, 'getCompletedMonthsInRowBefore').mockResolvedValue(5);
    await closeWith(challenge, { ...buildProgress(challenge, 40), currentStreak: 0 });

    expect(streakRead).toHaveBeenCalledWith(challenge.startDate.substring(0, 7));
    const failedEmit = mockEmit.mock.calls.find(c => c[0] === 'monthly_challenge_failed');
    expect(failedEmit![1]).toMatchObject({
      previousStreak: 5,
      challenge: expect.objectContaining({ id: challenge.id }),
      progressValues: { scheduled_habit_completions: 8 },
      starOutcome: { category: AchievementCategory.HABITS, previousStars: 3, newStars: 2, reason: 'double_failure' },
    });
    const setItem = AsyncStorage.setItem as jest.Mock;
    const saved = setItem.mock.calls.find(c => c[0] === 'pending_month_recap');
    expect(saved).toBeDefined();
    expect(JSON.parse(saved![1])).toMatchObject({ challengeId: challenge.id, completionPercentage: 40 });
    // Saved first: a listener that is not there yet still gets it on mount.
    expect(setItem.mock.invocationCallOrder[setItem.mock.calls.indexOf(saved!)]!).toBeLessThan(
      mockEmit.mock.invocationCallOrder[mockEmit.mock.calls.indexOf(failedEmit!)]!
    );
  });

  test('partial completion (70-99 %) is classified as partial, still no XP', async () => {
    const challenge = buildChallenge('habits_consistency_master', AchievementCategory.HABITS, 'scheduled_habit_completions', 1);
    await closeWith(challenge, buildProgress(challenge, 75));

    expect(starSpy.mock.calls[0]![0]).toMatchObject({ completionPercentage: 75, wasCompleted: false });
    expect(addXPSpy).not.toHaveBeenCalled();
    const failedEmit = mockEmit.mock.calls.find(c => c[0] === 'monthly_challenge_failed');
    expect(failedEmit![1]).toMatchObject({ failureType: 'partial' });
  });

  test('warm-up challenge closure carries the isWarmUp flag (no star demotion)', async () => {
    const challenge = buildChallenge('habits_consistency_master', AchievementCategory.HABITS, 'scheduled_habit_completions', 1);
    challenge.generationReason = 'warm_up';
    await closeWith(challenge, buildProgress(challenge, 30));

    expect(starSpy.mock.calls[0]![0]).toMatchObject({ isWarmUp: true });
  });

  test('a challenge finished at 100 % but left open is archived as completed — nothing paid or rated again', async () => {
    // E32 audit: the completion pays first and archives after; a failure in
    // between left it 'active' at 100 % for good (never a finished month)
    const challenge = buildChallenge('habits_consistency_master', AchievementCategory.HABITS, 'scheduled_habit_completions', 1);
    await closeWith(challenge, buildProgress(challenge, 100, true));

    expect(starSpy).not.toHaveBeenCalled();
    expect(streakSpy).not.toHaveBeenCalled();
    expect(archiveSpy).toHaveBeenCalledWith(challenge.id, expect.objectContaining({ status: 'completed', completionPercentage: 100 }));
    expect(mockEmit.mock.calls.find(c => c[0] === 'monthly_challenge_failed')).toBeUndefined();
  });

  test('current-month challenge is not closed', async () => {
    const challenge = buildChallenge('habits_consistency_master', AchievementCategory.HABITS, 'scheduled_habit_completions', 1);
    challenge.userBaselineSnapshot.month = '2026-07'; // same as newMonth
    await closeWith(challenge, buildProgress(challenge, 50));

    expect(starSpy).not.toHaveBeenCalled();
    expect(archiveSpy).not.toHaveBeenCalled();
  });
  // D-13 (2026-12-07): the closure never ran in the real app — it looked for the
  // "previous" challenge through getCurrentChallenge(), which only returns the
  // CURRENT month's. Last month's challenge stayed 'active' for good.
  describe('closing what earlier months left open (D-13)', () => {
    function inMonth(month: string, templateId = 'habits_consistency_master'): MonthlyChallenge {
      const challenge = buildChallenge(templateId, AchievementCategory.HABITS, 'scheduled_habit_completions', 3);
      challenge.id = `open_${month}`;
      challenge.startDate = `${month}-01`;
      challenge.userBaselineSnapshot.month = month;
      return challenge;
    }

    test("last month's challenge is closed even when this month already has its own", async () => {
      const june = inMonth('2026-06');
      const july = inMonth('2026-07');
      storedSpy.mockResolvedValue([july, june]);
      getProgressSpy.mockResolvedValue(buildProgress(june, 40));

      await (MonthlyChallengeLifecycleManager as any).closePreviousChallenge('2026-07');

      expect(starSpy).toHaveBeenCalledTimes(1);
      expect(starSpy.mock.calls[0]![0]).toMatchObject({ challengeId: 'open_2026-06' });
      expect(archiveSpy).toHaveBeenCalledTimes(1);
      expect(archiveSpy).toHaveBeenCalledWith('open_2026-06', expect.objectContaining({ status: 'failed' }));
      expect(mockEmit.mock.calls.filter(c => c[0] === 'monthly_challenge_failed')).toHaveLength(1);
    });

    test('older months are closed quietly: archived with their result, no window, stars kept', async () => {
      const march = inMonth('2026-03');
      const april = inMonth('2026-04');
      const june = inMonth('2026-06');
      storedSpy.mockResolvedValue([june, march, april]);
      getProgressSpy.mockImplementation(async (id: string) =>
        buildProgress(id === 'open_2026-03' ? march : id === 'open_2026-04' ? april : june,
          id === 'open_2026-03' ? 20 : id === 'open_2026-04' ? 65 : 40)
      );

      await (MonthlyChallengeLifecycleManager as any).closePreviousChallenge('2026-07');

      // Only last month touches the stars, the streak and the window.
      expect(starSpy).toHaveBeenCalledTimes(1);
      expect(starSpy.mock.calls[0]![0]).toMatchObject({ challengeId: 'open_2026-06' });
      expect(streakSpy).toHaveBeenCalledTimes(1);
      const failed = mockEmit.mock.calls.filter(c => c[0] === 'monthly_challenge_failed');
      expect(failed).toHaveLength(1);
      expect(failed[0]![1]).toMatchObject({ challengeId: 'open_2026-06' });
      // Every open month is archived as failed with its real percentage, oldest first.
      expect(archiveSpy.mock.calls.map(c => [c[0], c[1].completionPercentage])).toEqual([
        ['open_2026-03', 20],
        ['open_2026-04', 65],
        ['open_2026-06', 40],
      ]);
      expect(archiveSpy.mock.calls.every(c => c[1].status === 'failed' && c[1].xpEarned === 0)).toBe(true);
      expect(addXPSpy).not.toHaveBeenCalled();
    });

    test('an old month finished at 100 % but left open is archived as completed, stars untouched', async () => {
      const april = inMonth('2026-04');
      storedSpy.mockResolvedValue([april]);
      getProgressSpy.mockResolvedValue(buildProgress(april, 100, true));

      await (MonthlyChallengeLifecycleManager as any).closePreviousChallenge('2026-07');

      expect(archiveSpy).toHaveBeenCalledWith('open_2026-04', expect.objectContaining({ status: 'completed' }));
      expect(starSpy).not.toHaveBeenCalled();
    });

    test('the month is archived before stars, streak and recap — a failing step never closes it twice', async () => {
      const june = inMonth('2026-06');
      storedSpy.mockResolvedValue([june]);
      getProgressSpy.mockResolvedValue(buildProgress(june, 40));
      // A recap listener that throws (or the app killed after the star write).
      mockEmit.mockImplementation((name: string) => {
        if (name === 'monthly_challenge_failed') throw new Error('listener failed');
      });
      try {
        await (MonthlyChallengeLifecycleManager as any).closePreviousChallenge('2026-07');

        expect(archiveSpy).toHaveBeenCalledWith('open_2026-06', expect.objectContaining({ status: 'failed' }));
        expect(archiveSpy.mock.invocationCallOrder[0]!).toBeLessThan(starSpy.mock.invocationCallOrder[0]!);
        expect(archiveSpy.mock.invocationCallOrder[0]!).toBeLessThan(streakSpy.mock.invocationCallOrder[0]!);
      } finally {
        mockEmit.mockReset(); // never leak the throwing listener into the next test
      }
    });

    test('a leftover second challenge of a month the user completed costs no star (pre-D-9 data)', async () => {
      const june = inMonth('2026-06');
      storedSpy.mockResolvedValue([june]);
      getProgressSpy.mockResolvedValue(buildProgress(june, 10));
      (MonthlyChallengeService.hasCompletedChallengeInMonth as jest.Mock).mockResolvedValue(true);

      await (MonthlyChallengeLifecycleManager as any).closePreviousChallenge('2026-07');

      expect(starSpy).not.toHaveBeenCalled();
      expect(streakSpy).not.toHaveBeenCalled();
      expect(mockEmit.mock.calls.find(c => c[0] === 'monthly_challenge_failed')).toBeUndefined();
      expect(archiveSpy).toHaveBeenCalledWith('open_2026-06', expect.objectContaining({ status: 'failed' }));
    });

    test('the periodic check closes last month too, although this month has its challenge', async () => {
      jest.useFakeTimers({ now: new Date(2026, 6, 20, 9, 0), doNotFake: ['setTimeout', 'setImmediate', 'nextTick'] });
      try {
        const june = inMonth('2026-06');
        const july = inMonth('2026-07');
        storedSpy.mockResolvedValue([july, june]);
        jest.spyOn(MonthlyChallengeService, 'getChallengeForMonthIncludingCompleted').mockResolvedValue(july);
        jest.spyOn(MonthlyChallengeLifecycleManager as any, 'setState').mockResolvedValue(undefined);
        getProgressSpy.mockResolvedValue(buildProgress(june, 40));

        await (MonthlyChallengeLifecycleManager as any).checkMonthTransition();

        expect(archiveSpy).toHaveBeenCalledWith('open_2026-06', expect.objectContaining({ status: 'failed' }));
        expect(starSpy).toHaveBeenCalledTimes(1);
      } finally {
        jest.useRealTimers();
      }
    });

    test('start-up and the periodic check at once close the month only once', async () => {
      const june = inMonth('2026-06');
      storedSpy.mockResolvedValue([june]);
      getProgressSpy.mockResolvedValue(buildProgress(june, 40));

      await Promise.all([
        (MonthlyChallengeLifecycleManager as any).closePreviousChallenge('2026-07'),
        (MonthlyChallengeLifecycleManager as any).closePreviousChallenge('2026-07'),
      ]);

      expect(starSpy).toHaveBeenCalledTimes(1);
      expect(mockEmit.mock.calls.filter(c => c[0] === 'monthly_challenge_failed')).toHaveLength(1);
    });

    test('the app start closes last month although this month already has its challenge', async () => {
      jest.useFakeTimers({ now: new Date(2026, 6, 14, 9, 0), doNotFake: ['setTimeout', 'setImmediate', 'nextTick'] });
      try {
        const june = inMonth('2026-06');
        const july = inMonth('2026-07');
        storedSpy.mockResolvedValue([july, june]);
        jest.spyOn(MonthlyChallengeService, 'getChallengeForMonthIncludingCompleted').mockResolvedValue(july);
        jest.spyOn(MonthlyChallengeLifecycleManager as any, 'setState').mockResolvedValue(undefined);
        jest.spyOn(MonthlyChallengeLifecycleManager, 'getLifecycleStatus').mockResolvedValue({ currentState: 'active' } as any);
        const generate = jest.spyOn(MonthlyChallengeService, 'generateChallengeForCurrentMonth');
        getProgressSpy.mockResolvedValue(buildProgress(june, 40));

        await (MonthlyChallengeLifecycleManager as any).performStartupLifecycleCheck();

        expect(archiveSpy).toHaveBeenCalledWith('open_2026-06', expect.objectContaining({ status: 'failed' }));
        expect(mockEmit.mock.calls.filter(c => c[0] === 'monthly_challenge_failed')).toHaveLength(1);
        expect(generate).not.toHaveBeenCalled();
      } finally {
        jest.useRealTimers();
      }
    });
  });
});
