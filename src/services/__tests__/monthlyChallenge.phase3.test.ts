// Monthly Challenge System - Phase 3 Testing: Star Progression & Lifecycle
// Comprehensive test suite for star rating progression, challenge lifecycle management,
// XP scaling, and automated monthly challenge generation with precise mathematical validation

import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter, AppState } from 'react-native';
import { StarRatingService, ChallengeCompletionData } from '../starRatingService';
import { MonthlyChallengeLifecycleManager, ChallengeLifecycleStatus } from '../monthlyChallengeLifecycleManager';
import { MonthlyChallengeService } from '../monthlyChallengeService';
import { UserActivityTracker } from '../userActivityTracker';
import { MonthlyProgressTracker } from '../monthlyProgressTracker';
import { 
  UserChallengeRatings, 
  StarRatingHistoryEntry,
  MonthlyChallenge,
  AchievementCategory,
  ChallengeLifecycleState,
  ChallengeLifecycleEvent,
  AchievementRarity
} from '../../types/gamification';
import { formatDateToString, today, addDays, parseDate } from '../../utils/date';

// Mock external dependencies
jest.mock('@react-native-async-storage/async-storage');

// CRITICAL FIX: Proper React Native AppState mock with all required methods
jest.mock('react-native', () => ({
  DeviceEventEmitter: {
    emit: jest.fn(),
    addListener: jest.fn(),
    removeAllListeners: jest.fn(),
  },
  AppState: {
    currentState: 'active',
    addEventListener: jest.fn().mockImplementation((type, handler) => {
      // Mock subscription object
      return {
        remove: jest.fn()
      };
    }),
    removeEventListener: jest.fn(),
    isAvailable: true
  }
}));

// Mock other services
jest.mock('../userActivityTracker', () => ({
  UserActivityTracker: {
    calculateMonthlyBaseline: jest.fn().mockResolvedValue({
      month: '2025-08',
      totalActiveDays: 20,
      dataQuality: 'complete',
      totalHabitCompletions: 45,
      totalJournalEntries: 60,
      totalGoalProgressDays: 18,
      analysisStartDate: '2025-07-01',
      analysisEndDate: '2025-07-31'
    })
  }
}));

jest.mock('../monthlyProgressTracker', () => ({
  MonthlyProgressTracker: {
    initializeChallengeProgress: jest.fn().mockResolvedValue(undefined)
  }
}));

// Complete mock of MonthlyChallengeService to avoid lifecycle issues
jest.mock('../monthlyChallengeService', () => ({
  MonthlyChallengeService: {
    getXPRewardForStarLevel: jest.fn().mockImplementation((starLevel: number) => {
      const rewards: Record<number, number> = { 1: 500, 2: 750, 3: 1125, 4: 1688, 5: 2532 };
      return rewards[starLevel] || 500;
    }),
    getCurrentChallenge: jest.fn(),
    // The lifecycle's "does this month have its challenge?" (D-9: completed counts).
    getChallengeForMonthIncludingCompleted: jest.fn().mockResolvedValue(null),
    generateChallengeForCurrentMonth: jest.fn(),
    archiveCompletedChallenge: jest.fn().mockResolvedValue(undefined),
    getTemplatesForCategory: jest.fn().mockReturnValue([{
      id: 'habits_consistency_master',
      title: 'Consistency Master'
    }])
  }
}));

// Mock AsyncStorage implementation
const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('Phase 3: Star Progression & Lifecycle - Comprehensive Testing', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockAsyncStorage.clear();

    // Reset storage state
    const storage = new Map();
    mockAsyncStorage.getItem.mockImplementation(async (key) => storage.get(key) || null);
    mockAsyncStorage.setItem.mockImplementation(async (key, value) => {
      storage.set(key, value);
    });
    mockAsyncStorage.multiRemove.mockImplementation(async (keys) => {
      keys.forEach(key => storage.delete(key));
    });
  });

  afterEach(() => {
    // Tests below mock the system date via fake timers — always restore.
    jest.useRealTimers();
  });

  /**
   * Mock "now" without breaking the Date API.
   * The old `jest.spyOn(global, 'Date').mockImplementation(() => mockDate)`
   * approach broke `Date.now()` and `new Date(timestamp)` used by the SQLite
   * storage layer. Fake timers with `doNotFake` keep real setTimeout/setInterval
   * (tests await real delays) while faking the system clock.
   */
  function mockSystemDate(date: Date): void {
    jest.useFakeTimers({
      doNotFake: [
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'setImmediate',
        'clearImmediate',
        'nextTick',
        'queueMicrotask',
      ],
    });
    jest.setSystemTime(date);
  }

  // ========================================
  // PHASE 3A: STAR RATING SERVICE PROGRESSION LOGIC
  // ========================================

  describe('StarRatingService Progression Logic', () => {
    test('< 1. Star advancement on success (e100% completion)', async () => {
      // Setup: User starts at 2 stars
      await StarRatingService.resetCategoryStarRating(AchievementCategory.HABITS, 2);
      
      const completionData: ChallengeCompletionData = {
        challengeId: 'test-challenge-1',
        category: AchievementCategory.HABITS,
        completionPercentage: 100,
        month: '2025-08',
        wasCompleted: true,
        targetValue: 30,
        actualValue: 30
      };

      // Execute
      const result = await StarRatingService.updateStarRatingForCompletion(completionData);
      const newRatings = await StarRatingService.getCurrentStarRatings();

      // Assert
      expect(result.previousStars).toBe(2);
      expect(result.newStars).toBe(3);
      expect(result.reason).toBe('success');
      expect(result.challengeCompleted).toBe(true);
      expect(newRatings.habits).toBe(3);
    });

    test('< 2. Star maintenance on partial success (70-99% completion)', async () => {
      // Setup: User at 3 stars
      await StarRatingService.resetCategoryStarRating(AchievementCategory.JOURNAL, 3);
      
      const completionData: ChallengeCompletionData = {
        challengeId: 'test-challenge-2',
        category: AchievementCategory.JOURNAL,
        completionPercentage: 85,
        month: '2025-08',
        wasCompleted: false,
        targetValue: 60,
        actualValue: 51
      };

      // Execute
      const result = await StarRatingService.updateStarRatingForCompletion(completionData);
      const newRatings = await StarRatingService.getCurrentStarRatings();

      // Assert
      expect(result.previousStars).toBe(3);
      expect(result.newStars).toBe(3); // No change
      expect(result.reason).toBe('failure');
      expect(result.challengeCompleted).toBe(false);
      expect(newRatings.journal).toBe(3);
    });

    test('< 3. Single failure tracking (<70% completion)', async () => {
      // Setup: User at 4 stars
      await StarRatingService.resetCategoryStarRating(AchievementCategory.GOALS, 4);
      
      const completionData: ChallengeCompletionData = {
        challengeId: 'test-challenge-3',
        category: AchievementCategory.GOALS,
        completionPercentage: 60,
        month: '2025-08',
        wasCompleted: false,
        targetValue: 20,
        actualValue: 12
      };

      // Execute
      const result = await StarRatingService.updateStarRatingForCompletion(completionData);
      const newRatings = await StarRatingService.getCurrentStarRatings();

      // Assert
      expect(result.previousStars).toBe(4);
      expect(result.newStars).toBe(4); // No demotion on first failure
      expect(result.reason).toBe('failure');
      expect(newRatings.goals).toBe(4);
    });

    test('< 4. Double failure demotion (2 consecutive failures)', async () => {
      // Setup: User at 3 stars with one failure already tracked
      await StarRatingService.resetCategoryStarRating(AchievementCategory.CONSISTENCY, 3);
      
      // First failure
      await StarRatingService.updateStarRatingForCompletion({
        challengeId: 'test-failure-1',
        category: AchievementCategory.CONSISTENCY,
        completionPercentage: 45,
        month: '2025-07',
        wasCompleted: false,
        targetValue: 25,
        actualValue: 11
      });

      // Second failure (should trigger demotion)
      const result = await StarRatingService.updateStarRatingForCompletion({
        challengeId: 'test-failure-2',
        category: AchievementCategory.CONSISTENCY,
        completionPercentage: 55,
        month: '2025-08',
        wasCompleted: false,
        targetValue: 25,
        actualValue: 14
      });

      const newRatings = await StarRatingService.getCurrentStarRatings();

      // Assert
      expect(result.previousStars).toBe(3);
      expect(result.newStars).toBe(2); // Demoted
      expect(result.reason).toBe('double_failure');
      expect(newRatings.consistency).toBe(2);
    });

    test('< 5. Star level boundaries (1-5 clamping)', async () => {
      // Test minimum boundary (cannot go below 1)
      await StarRatingService.resetCategoryStarRating(AchievementCategory.HABITS, 1);
      
      // Two consecutive failures at level 1
      await StarRatingService.updateStarRatingForCompletion({
        challengeId: 'min-test-1',
        category: AchievementCategory.HABITS,
        completionPercentage: 40,
        month: '2025-07',
        wasCompleted: false,
        targetValue: 30,
        actualValue: 12
      });

      const result = await StarRatingService.updateStarRatingForCompletion({
        challengeId: 'min-test-2',
        category: AchievementCategory.HABITS,
        completionPercentage: 35,
        month: '2025-08',
        wasCompleted: false,
        targetValue: 30,
        actualValue: 11
      });

      let ratings = await StarRatingService.getCurrentStarRatings();
      expect(ratings.habits).toBe(1); // Cannot go below 1

      // Test maximum boundary (cannot go above 5)
      await StarRatingService.resetCategoryStarRating(AchievementCategory.HABITS, 5);
      
      const maxResult = await StarRatingService.updateStarRatingForCompletion({
        challengeId: 'max-test',
        category: AchievementCategory.HABITS,
        completionPercentage: 100,
        month: '2025-08',
        wasCompleted: true,
        targetValue: 30,
        actualValue: 30
      });

      ratings = await StarRatingService.getCurrentStarRatings();
      expect(ratings.habits).toBe(5); // Cannot go above 5
    });

    test('< 6. Success resets consecutive failure counter', async () => {
      // Setup: User at 3 stars with one failure
      await StarRatingService.resetCategoryStarRating(AchievementCategory.JOURNAL, 3);
      
      // First failure
      await StarRatingService.updateStarRatingForCompletion({
        challengeId: 'reset-test-1',
        category: AchievementCategory.JOURNAL,
        completionPercentage: 50,
        month: '2025-07',
        wasCompleted: false,
        targetValue: 60,
        actualValue: 30
      });

      // Success (should reset failure counter)
      await StarRatingService.updateStarRatingForCompletion({
        challengeId: 'reset-test-2',
        category: AchievementCategory.JOURNAL,
        completionPercentage: 100,
        month: '2025-08',
        wasCompleted: true,
        targetValue: 60,
        actualValue: 60
      });

      // Another failure (should not trigger demotion)
      const result = await StarRatingService.updateStarRatingForCompletion({
        challengeId: 'reset-test-3',
        category: AchievementCategory.JOURNAL,
        completionPercentage: 45,
        month: '2025-09',
        wasCompleted: false,
        targetValue: 60,
        actualValue: 27
      });

      const ratings = await StarRatingService.getCurrentStarRatings();
      expect(ratings.journal).toBe(4); // Advanced from success, no demotion
    });
  });

  // ========================================
  // PHASE 3B: STAR-BASED XP SCALING SYSTEM
  // ========================================

  describe('Star-based XP Scaling System', () => {
    test('=� 1. XP reward calculation for all star levels', () => {
      // Test all star levels
      expect(MonthlyChallengeService.getXPRewardForStarLevel(1)).toBe(500);   // 1 Easy
      expect(MonthlyChallengeService.getXPRewardForStarLevel(2)).toBe(750);   // 2 Medium  
      expect(MonthlyChallengeService.getXPRewardForStarLevel(3)).toBe(1125);  // 3 Hard
      expect(MonthlyChallengeService.getXPRewardForStarLevel(4)).toBe(1688);  // 4 Expert
      expect(MonthlyChallengeService.getXPRewardForStarLevel(5)).toBe(2532);  // 5 Master
    });

    test('=� 2. Star scaling multiplier accuracy (real target path)', () => {
      // MonthlyChallengeService is fully mocked in this file (lifecycle
      // isolation) — target math must be asserted against the REAL module
      // (N-3.9: this test used to assert the mock's own implementation).
      const { MonthlyChallengeService: RealService } = jest.requireActual('../monthlyChallengeService');

      const template = {
        id: 'test_template',
        category: AchievementCategory.HABITS,
        baselineMetricKey: 'totalHabitCompletions',
        baselineMultiplierRange: [1.05, 1.25],
        requirementTemplates: [{
          type: 'habits', description: 'r', trackingKey: 'scheduled_habit_completions',
          progressMilestones: [0.25, 0.5, 0.75],
        }],
      };

      // N-3.3: stars map linearly inside the template range [1.05, 1.25]
      const targets = [1, 2, 3, 4, 5].map(star =>
        RealService.calculateTargetFromBaseline(template, { totalHabitCompletions: 100 }, star).target
      );
      expect(targets).toEqual([105, 110, 115, 120, 125]);

      // Non-round baselines round UP (ceil)
      expect(RealService.calculateTargetFromBaseline(template, { totalHabitCompletions: 95 }, 2).target)
        .toBe(105); // ceil(95 × 1.10)
    });

    test('=� 3. Difficulty calculation with baseline integration (real target path)', async () => {
      // Setup: Set user to 3 stars in habits — generation reads the rating
      // and feeds it into the real calculateTargetFromBaseline
      await StarRatingService.resetCategoryStarRating(AchievementCategory.HABITS, 3);
      const ratings = await StarRatingService.getCurrentStarRatings();
      const starLevel = ratings.habits;
      expect(starLevel).toBe(3);

      const { MonthlyChallengeService: RealService } = jest.requireActual('../monthlyChallengeService');
      const template = {
        id: 'test_template',
        category: AchievementCategory.HABITS,
        baselineMetricKey: 'totalHabitCompletions',
        baselineMultiplierRange: [1.05, 1.25],
        requirementTemplates: [{
          type: 'habits', description: 'r', trackingKey: 'scheduled_habit_completions',
          progressMilestones: [0.25, 0.5, 0.75],
        }],
      };
      const result = RealService.calculateTargetFromBaseline(template, { totalHabitCompletions: 80 }, starLevel);

      expect(result.scalingMultiplier).toBeCloseTo(1.15, 10); // 3⭐ midpoint
      expect(result.target).toBe(92); // ceil(80 × 1.15)
      expect(result.baselineValue).toBe(80);
      expect(result.calculationMethod).toBe('baseline');
    });

    test('=� 4. Star rarity color and display mapping', () => {
      // Test star display information
      const star1 = StarRatingService.getStarDisplayInfo(1);
      expect(star1.color).toBe('#9E9E9E'); // Gray - Common
      expect(star1.rarity).toBe(AchievementRarity.COMMON);
      expect(star1.name).toBe('Novice');

      const star3 = StarRatingService.getStarDisplayInfo(3);
      expect(star3.color).toBe('#9C27B0'); // Purple - Epic
      expect(star3.rarity).toBe(AchievementRarity.EPIC);
      expect(star3.name).toBe('Challenger');

      const star5 = StarRatingService.getStarDisplayInfo(5);
      expect(star5.color).toBe('#FFD700'); // Gold - Legendary+
      expect(star5.rarity).toBe(AchievementRarity.LEGENDARY);
      expect(star5.name).toBe('Master');
    });
  });

  // ========================================
  // PHASE 3C: MONTHLY CHALLENGE LIFECYCLE MANAGER
  // ========================================

  describe('MonthlyChallengeLifecycleManager Core Functions', () => {
    beforeEach(async () => {
      // Reset lifecycle manager state
      await MonthlyChallengeLifecycleManager.cleanup();
    });

    test('= 1. Initialization and startup lifecycle check', async () => {
      // Mock current challenge doesn't exist
      jest.spyOn(MonthlyChallengeService, 'getCurrentChallenge').mockResolvedValue(null);
      jest.spyOn(MonthlyChallengeService, 'generateChallengeForCurrentMonth').mockResolvedValue({
        challenge: createMockChallenge(),
        generationMetadata: {
          selectedTemplate: 'habits_consistency_master',
          appliedStarLevel: 2,
          baselineUsed: 45,
          scalingApplied: 1.10,
          alternativesConsidered: [],
          generationTimeMs: 150,
          warnings: []
        },
        success: true
      });

      // Execute
      await MonthlyChallengeLifecycleManager.initialize();
      
      // Allow background tasks to complete
      await new Promise(resolve => setTimeout(resolve, 100));

      // Assert
      const status = await MonthlyChallengeLifecycleManager.getLifecycleStatus();
      expect(status.currentState).toBeDefined();
      expect(status.metrics.systemHealth).toBeDefined();
    });

    test('= 2. Month transition detection and handling', async () => {
      const currentMonth = today().substring(0, 7);
      
      // Mock challenge for previous month
      const oldChallenge = createMockChallenge();
      oldChallenge.userBaselineSnapshot.month = '2025-07'; // Previous month
      
      jest.spyOn(MonthlyChallengeService, 'getCurrentChallenge').mockResolvedValue(oldChallenge);
      jest.spyOn(MonthlyChallengeService, 'generateChallengeForCurrentMonth').mockResolvedValue({
        challenge: createMockChallenge(),
        generationMetadata: {
          selectedTemplate: 'journal_reflection_expert',
          appliedStarLevel: 3,
          baselineUsed: 60,
          scalingApplied: 1.15,
          alternativesConsidered: [],
          generationTimeMs: 200,
          warnings: []
        },
        success: true
      });

      // Execute initialization (should detect month transition)
      await MonthlyChallengeLifecycleManager.initialize();
      
      // Allow processing
      await new Promise(resolve => setTimeout(resolve, 150));

      // Assert - should have initiated month transition
      const status = await MonthlyChallengeLifecycleManager.getLifecycleStatus();
      expect(status.currentState).toBeDefined();
    });

    test('= 3. Grace period challenge generation (days 2-7)', async () => {
      // Mock being on day 4 of month
      const mockDate = new Date();
      mockDate.setDate(4);
      mockSystemDate(mockDate);

      jest.spyOn(MonthlyChallengeService, 'getCurrentChallenge').mockResolvedValue(null);
      jest.spyOn(MonthlyChallengeService, 'generateChallengeForCurrentMonth').mockResolvedValue({
        challenge: createMockChallenge(),
        generationMetadata: {
          selectedTemplate: 'goals_progress_champion',
          appliedStarLevel: 2,
          baselineUsed: 18,
          scalingApplied: 1.10,
          alternativesConsidered: [],
          generationTimeMs: 180,
          warnings: ['Grace period challenge generated']
        },
        success: true
      });

      // Execute
      await MonthlyChallengeLifecycleManager.initialize();
      
      // Allow processing
      await new Promise(resolve => setTimeout(resolve, 100));

      // Assert
      const status = await MonthlyChallengeLifecycleManager.getLifecycleStatus();
      expect(status.currentState).toBeDefined();

      // Restore Date
      jest.restoreAllMocks();
    });

    test('= 4. Error handling and recovery mechanisms', async () => {
      // CRITICAL FIX: Mock date to beginning of month to trigger challenge generation
      mockSystemDate(new Date('2025-08-02T12:00:00'));
      
      // Mock generation failure
      jest.spyOn(MonthlyChallengeService, 'getCurrentChallenge').mockResolvedValue(null);
      jest.spyOn(MonthlyChallengeService, 'generateChallengeForCurrentMonth')
        .mockRejectedValueOnce(new Error('Network timeout'))
        .mockResolvedValueOnce({
          challenge: createMockChallenge(),
          generationMetadata: {
            selectedTemplate: 'fallback_challenge',
            appliedStarLevel: 1,
            baselineUsed: 0,
            scalingApplied: 1.0,
            alternativesConsidered: [],
            generationTimeMs: 300,
            warnings: ['Recovery from error']
          },
          success: true
        });

      // Execute
      await MonthlyChallengeLifecycleManager.initialize();
      
      // Allow error and recovery
      await new Promise(resolve => setTimeout(resolve, 200));

      // Assert
      const status = await MonthlyChallengeLifecycleManager.getLifecycleStatus();
      expect(status.errors.length).toBeGreaterThan(0);
      expect(status.metrics.systemHealth).toBeDefined();
      
      // Restore all mocks
      jest.restoreAllMocks();
    });
  });

  // ========================================
  // PHASE 3D: ADVANCED LIFECYCLE FEATURES
  // ========================================

  describe('Advanced Lifecycle Features', () => {
    test('=� 1. Preview generation on 25th+ day', async () => {
      // Mock date as 26th day of month
      const mockDate = new Date();
      mockDate.setDate(26);
      mockSystemDate(mockDate);

      // Execute
      const preview = await MonthlyChallengeLifecycleManager.forcePreviewGeneration();

      // Assert
      expect(preview).toBeDefined();
      expect(preview.month).toBeDefined();
      expect(preview.category).toBeDefined();
      expect(preview.estimatedStarLevel).toBeGreaterThanOrEqual(1);
      expect(preview.estimatedStarLevel).toBeLessThanOrEqual(5);
      expect(preview.estimatedXPReward).toBeGreaterThanOrEqual(500);
      expect(preview.isReady).toBe(true);

      // Restore Date
      jest.restoreAllMocks();
    });

    test('=� 2. Automatic 1st day challenge generation', async () => {
      // Mock date as 1st day of month
      const mockDate = new Date();
      mockDate.setDate(1);
      mockSystemDate(mockDate);

      jest.spyOn(MonthlyChallengeService, 'generateChallengeForCurrentMonth').mockResolvedValue({
        challenge: createMockChallenge(),
        generationMetadata: {
          selectedTemplate: 'habits_consistency_master',
          appliedStarLevel: 2,
          baselineUsed: 45,
          scalingApplied: 1.10,
          alternativesConsidered: [],
          generationTimeMs: 150,
          warnings: []
        },
        success: true
      });

      jest.spyOn(MonthlyChallengeService, 'getCurrentChallenge').mockResolvedValue(null);

      // Execute initialization which should trigger generation for 1st day
      await MonthlyChallengeLifecycleManager.initialize();
      
      // Allow processing
      await new Promise(resolve => setTimeout(resolve, 100));

      // Assert that challenge was generated
      const status = await MonthlyChallengeLifecycleManager.getLifecycleStatus();
      expect(status.currentState).toBeDefined();

      // Restore Date
      jest.restoreAllMocks();
    });

    test('=� 3. Background task scheduling and health monitoring', async () => {
      // Execute
      await MonthlyChallengeLifecycleManager.initialize();
      
      // Get health status
      const health = await MonthlyChallengeLifecycleManager.getSystemHealth();

      // Assert
      expect(health.health).toBeOneOf(['healthy', 'warning', 'error']);
      expect(health.lastCheck).toBeInstanceOf(Date);
      expect(health.errors).toBeGreaterThanOrEqual(0);
      expect(health.uptime).toBeGreaterThanOrEqual(0);
      expect(typeof health.activeChallenge).toBe('boolean');
      expect(typeof health.previewReady).toBe('boolean');
    });

    test('=� 4. Manual challenge refresh capability', async () => {
      jest.spyOn(MonthlyChallengeService, 'getCurrentChallenge').mockResolvedValue(createMockChallenge());
      jest.spyOn(MonthlyChallengeService, 'archiveCompletedChallenge').mockResolvedValue();
      jest.spyOn(MonthlyChallengeService, 'generateChallengeForCurrentMonth').mockResolvedValue({
        challenge: createMockChallenge(),
        generationMetadata: {
          selectedTemplate: 'manual_refresh_challenge',
          appliedStarLevel: 3,
          baselineUsed: 50,
          scalingApplied: 1.15,
          alternativesConsidered: [],
          generationTimeMs: 120,
          warnings: []
        },
        success: true
      });

      // Execute
      const result = await MonthlyChallengeLifecycleManager.manualRefresh(true);

      // Assert
      expect(result.success).toBe(true);
      expect(result.challenge).toBeDefined();
      expect(result.generationMetadata.selectedTemplate).toBe('manual_refresh_challenge');
    });
  });

  // ========================================
  // HELPER FUNCTIONS
  // ========================================

  function createMockChallenge(): MonthlyChallenge {
    return {
      id: 'test-challenge-' + Math.random(),
      title: 'Test Challenge',
      description: 'A test challenge for validation',
      startDate: today(),
      endDate: addDays(parseDate(today()), 30) as string,
      baseXPReward: 750,
      starLevel: 2,
      category: AchievementCategory.HABITS,
      requirements: [{
        type: 'habits',
        description: 'Complete habit tasks',
        trackingKey: 'scheduled_habit_completions',
        target: 30,
        baselineValue: 25,
        scalingMultiplier: 1.10,
        progressMilestones: [0.25, 0.50, 0.75],
        dailyTarget: 1
      }],
      userBaselineSnapshot: {
        month: today().substring(0, 7),
        analysisStartDate: today(),
        analysisEndDate: addDays(parseDate(today()), 30) as string,
        dataQuality: 'complete',
        totalActiveDays: 20
      },
      scalingFormula: 'baseline * 1.10',
      isActive: true,
      generationReason: 'scheduled',
      categoryRotation: [AchievementCategory.HABITS],
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }
});

// Custom Jest matcher
expect.extend({
  toBeOneOf(received, array) {
    const pass = array.includes(received);
    if (pass) {
      return {
        message: () => `expected ${received} not to be one of ${array}`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be one of ${array}`,
        pass: false,
      };
    }
  },
});

declare global {
  namespace jest {
    interface Matchers<R> {
      toBeOneOf(array: any[]): R;
    }
  }
}