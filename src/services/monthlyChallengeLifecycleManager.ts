// Monthly Challenge Lifecycle Management System
// Enterprise-grade challenge lifecycle orchestration with state management,
// automatic generation, preview system, and comprehensive error recovery

import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter, AppState, NativeEventSubscription } from 'react-native';
import i18next, { TFunction } from 'i18next';
import { MonthlyChallengeService } from './monthlyChallengeService';
import { MonthlyProgressTracker } from './monthlyProgressTracker';
import { UserActivityTracker } from './userActivityTracker';
import { StarRatingService } from './starRatingService';
import { GamificationService } from './gamificationService';
import { saveMonthRecap } from './monthRecapStore';
import { previousMonth } from './monthlyStreak';

/**
 * The calendar month after `date` as 'YYYY-MM'. Adding 31 days skipped a month
 * from the 31st (31 Jan → March) — E32 audit.
 */
function monthAfter(date: Date): string {
  const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
}
import {
  MonthlyChallenge,
  MonthlyChallengeProgress,
  MonthlyChallengeGenerationResult,
  MonthlyChallengeFailureResult,
  AchievementCategory,
  ChallengeLifecycleState,
  ChallengeLifecycleEvent,
  ChallengePreviewData,
  UserChallengeRatings
} from '../types/gamification';
import { DateString } from '../types/common';
import { formatDateToString, today, addDays, parseDate, subtractDays } from '../utils/date';
import { generateUUID } from '../utils/uuid';
import { FEATURE_FLAGS } from '../config/featureFlags';
import { sqliteChallengeStorage } from './storage/SQLiteChallengeStorage';
import { LATE_START_MIN_DAYS_LEFT } from '../constants/gamification';

// ========================================
// INTERFACES & TYPES
// ========================================

// Using types from gamification.ts instead of duplicating them

// ChallengePreviewData interface is now defined in gamification.ts

/**
 * Lifecycle manager configuration
 */
interface LifecycleManagerConfig {
  enablePreviewGeneration: boolean;      // Generate previews on 25th day
  enableGracePeriod: boolean;            // Allow late-month start
  gracePeriodDays: number;               // Max days for grace period
  enableAutoArchival: boolean;           // Auto-archive old challenges
  archivalDelayDays: number;             // Days to wait before archival
  errorRetryAttempts: number;            // Max retry attempts for errors
  errorRetryDelayMs: number;             // Delay between retry attempts
  backgroundTaskInterval: number;        // Background check interval (ms)
  debugMode: boolean;                    // Enable debug logging
}

/**
 * Lifecycle status with comprehensive metadata
 */
export interface ChallengeLifecycleStatus {
  currentState: ChallengeLifecycleState;
  currentChallenge: MonthlyChallenge | null;
  previewChallenge: ChallengePreviewData | null;
  lastStateChange: Date;
  stateHistory: Array<{
    state: ChallengeLifecycleState;
    timestamp: Date;
    metadata?: Record<string, any>;
  }>;
  pendingActions: string[];
  errors: Array<{
    error: string;
    timestamp: Date;
    context: string;
    retryAttempt: number;
  }>;
  metrics: {
    totalGenerations: number;
    successfulGenerations: number;
    averageGenerationTime: number;
    lastBackgroundCheck: Date;
    systemHealth: 'healthy' | 'warning' | 'error';
  };
}

// ========================================
// MONTHLY CHALLENGE LIFECYCLE MANAGER
// ========================================

export class MonthlyChallengeLifecycleManager {
  private static readonly STORAGE_KEY = 'monthly_challenge_lifecycle';
  private static readonly PREVIEW_STORAGE_KEY = 'monthly_challenge_preview';
  private static readonly STATUS_STORAGE_KEY = 'monthly_challenge_status';

  // Storage adapter - uses SQLite when enabled, AsyncStorage otherwise
  private static get storage() {
    return FEATURE_FLAGS.USE_SQLITE_CHALLENGES ? sqliteChallengeStorage : null;
  }

  private static config: LifecycleManagerConfig = {
    enablePreviewGeneration: true,
    enableGracePeriod: false,
    gracePeriodDays: 0,
    enableAutoArchival: true,
    archivalDelayDays: 3,
    errorRetryAttempts: 3,
    errorRetryDelayMs: 5000,
    backgroundTaskInterval: 60000 * 60, // 1 hour
    debugMode: __DEV__
  };
  
  private static backgroundTaskId: NodeJS.Timeout | null = null;
  private static appStateSubscription: NativeEventSubscription | null = null;
  private static isInitialized = false;
  /** The initialize() run in progress — a second call joins it (see initialize). */
  private static initializing: Promise<void> | null = null;
  /** The start-up check in progress — start-up and "app became active" share it. */
  private static startupCheck: Promise<void> | null = null;
  /** The month transition in progress — the one place a challenge is generated. */
  private static transitioning: Promise<void> | null = null;
  private static eventListeners = new Map<string, Function[]>();
  
  // ===============================================
  // INITIALIZATION & STARTUP
  // ===============================================
  
  /**
   * Initialize lifecycle manager - call this on app startup
   */
  static initialize(customConfig?: Partial<LifecycleManagerConfig>): Promise<void> {
    if (this.isInitialized) {
      this.log('Lifecycle manager already initialized, skipping');
      return Promise.resolve();
    }
    // Single run (2026-12-12): AppInitializationService used to start a second
    // initialize() when the first passed its time limit while still running —
    // two start-up checks at once (two challenges on days 1–10) and a second
    // AppState listener that never went away.
    if (!this.initializing) {
      this.initializing = this.runInitialize(customConfig).finally(() => {
        this.initializing = null;
      });
    }
    return this.initializing;
  }

  private static async runInitialize(customConfig?: Partial<LifecycleManagerConfig>): Promise<void> {
    try {
      // Apply custom configuration
      if (customConfig) {
        this.config = { ...this.config, ...customConfig };
      }
      
      this.log('Initializing Monthly Challenge Lifecycle Manager');
      
      // Register app state change listener
      this.registerAppStateListener();
      
      // Start background task scheduler
      this.startBackgroundTaskScheduler();
      
      // Perform initial lifecycle check
      await this.performStartupLifecycleCheck();
      
      this.isInitialized = true;
      this.log('Lifecycle manager initialized successfully');
      
      // Emit initialization event
      this.emit(ChallengeLifecycleEvent.CHALLENGE_ACTIVATED, {
        action: 'lifecycle_manager_initialized',
        timestamp: new Date()
      });
      
    } catch (error) {
      console.error('Failed to initialize lifecycle manager:', error);
      await this.handleError('initialization', error as Error, {});
      throw error;
    }
  }
  
  /**
   * Perform comprehensive startup lifecycle check. One run at a time: the
   * "app became active" listener fires on start-up too (a permission or consent
   * dialog closing), and a second check next to the first one did everything twice.
   */
  private static performStartupLifecycleCheck(): Promise<void> {
    if (!this.startupCheck) {
      this.startupCheck = this.runStartupLifecycleCheck().finally(() => {
        this.startupCheck = null;
      });
    }
    return this.startupCheck;
  }

  private static async runStartupLifecycleCheck(): Promise<void> {
    this.log('Performing startup lifecycle check');
    
    try {
      const currentStatus = await this.getLifecycleStatus();
      const currentMonth = today().substring(0, 7);
      
      this.log(`Current lifecycle state: ${currentStatus.currentState}`);
      this.log(`Current month: ${currentMonth}`);
      
      // Close what earlier months left open FIRST — whether or not this month
      // already has its challenge (D-13: a user who got December's challenge
      // still has November's to close).
      await this.closePreviousChallenge(currentMonth);

      // Check if we need to handle month transition
      const existingChallenge = await this.challengeOfMonth(currentMonth);

      if (!existingChallenge) {
        this.log('Month transition detected or no current challenge');
        await this.handleMonthTransition(currentMonth);
      } else {
        this.log(`This month's challenge exists (${existingChallenge.isActive ? 'active' : 'completed'})`);
        await this.setState(
          existingChallenge.isActive ? ChallengeLifecycleState.ACTIVE : ChallengeLifecycleState.COMPLETED
        );
      }
      
      // Check for preview generation needs (25th+ day)
      if (new Date().getDate() >= 25) {
        await this.checkAndGeneratePreview();
      }
      
      // Check for archival needs
      if (this.config.enableAutoArchival) {
        await this.performArchivalCheck();
      }
      
    } catch (error) {
      console.error('Startup lifecycle check failed:', error);
      await this.handleError('startup_check', error as Error, {});
    }
  }
  
  /**
   * Handle month transition with grace period support. One run at a time —
   * start-up, "app became active" and the hourly check can all get here, and
   * the generator's "does this month have one?" check is followed by slow work,
   * so two runs side by side made two challenges in one month (D-9).
   */
  private static handleMonthTransition(newMonth: string): Promise<void> {
    if (!this.transitioning) {
      this.transitioning = this.runMonthTransition(newMonth).finally(() => {
        this.transitioning = null;
      });
    }
    return this.transitioning;
  }

  private static async runMonthTransition(newMonth: string, retryAttempt = 0): Promise<void> {
    this.log(`Handling month transition to ${newMonth}`);

    const today = new Date();
    const dayOfMonth = today.getDate();

    try {
      // (Earlier months are closed by the callers — performStartupLifecycleCheck
      // and checkMonthTransition — before they ask whether this month has one.)

      // ── Generate new challenge for the current month ──
      // Check if we have a preview for this month
      const preview = await this.getPreviewForMonth(newMonth);

      // 🎯 Grace Period Support: a challenge is made on days 1–10; its targets
      // follow the days that are left (fitRequirementsToDaysLeft, E32).
      const gracePeriodDays = this.config.gracePeriodDays || 10;
      const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();

      if (dayOfMonth <= gracePeriodDays) {
        // Within grace period (days 1-10) - generate challenge
        this.log(`✅ Within grace period (day ${dayOfMonth}/${gracePeriodDays}) - generating challenge`);
        await this.setState(ChallengeLifecycleState.GENERATION_NEEDED);
        await this.generateChallengeFromPreview(preview);

      } else if (
        daysInMonth - dayOfMonth + 1 >= LATE_START_MIN_DAYS_LEFT &&
        !(await MonthlyChallengeService.hasAnyStoredChallenge())
      ) {
        // R1 (Petr 2026-12-20): a NEW user after day 10 — someone who never had
        // a challenge — would see "your challenge is on its way" for up to three
        // weeks, the worst first impression. They get a short warm-up for the
        // rest of the month: targets for the days left, no stars at stake.
        // A returning user who skipped days 1–10 still waits for the next month.
        this.log(`🌱 Day ${dayOfMonth} and no challenge ever — a short warm-up for the rest of the month`);
        await this.setState(ChallengeLifecycleState.GENERATION_NEEDED);
        await this.generateChallengeFromPreview(null, { lateStart: true });

      } else {
        // Outside grace period - skip this month, prepare for next
        this.log(`❌ Outside grace period (day ${dayOfMonth} > ${gracePeriodDays}), skipping to next month`);
        await this.setState(ChallengeLifecycleState.AWAITING_MONTH_START);
        await this.checkAndGeneratePreview();
      }

    } catch (error) {
      console.error('Month transition failed:', error);
      await this.handleError('month_transition', error as Error, { newMonth, dayOfMonth }, retryAttempt);
    }
  }

  /** The closing run in progress — start-up and the periodic check share it. */
  private static closingPrevious: Promise<void> | null = null;

  /**
   * Close every challenge an earlier month left open (D-13, Petr 2026-12-07).
   *
   * Until 2026-12-07 this looked the challenge up through getCurrentChallenge(),
   * which only returns the CURRENT month's — so an unfinished month was never
   * closed: no star change, no streak reset, no month recap, and the challenge
   * stayed 'active' for good.
   *
   * - Last month's challenge: the full closure (stars, streak, recap window).
   * - Anything older (a backlog from those months, or months the app was not
   *   opened) — and a second challenge of a month the user DID complete (made
   *   before D-9 was fixed): closed quietly — archived as failed with its real percentage, but
   *   no window and no star change, so nobody loses stars at once for months
   *   they no longer remember.
   * Oldest first, so the one recap shown is last month's. Never throws: the new
   * month's challenge must still come.
   */
  private static closePreviousChallenge(newMonth: string): Promise<void> {
    if (!this.closingPrevious) {
      this.closingPrevious = this.closeOpenChallengesBefore(newMonth).finally(() => {
        this.closingPrevious = null;
      });
    }
    return this.closingPrevious;
  }

  private static async closeOpenChallengesBefore(newMonth: string): Promise<void> {
    try {
      const open = await MonthlyChallengeService.getOpenChallengesBefore(newMonth);
      const lastMonth = previousMonth(newMonth);
      for (const challenge of open) {
        const month = challenge.userBaselineSnapshot.month;
        if (month === lastMonth && !(await MonthlyChallengeService.hasCompletedChallengeInMonth(month))) {
          await this.closeUnfinishedMonth(challenge);
        } else {
          await this.closeQuietly(challenge);
        }
      }
    } catch (error) {
      console.error('Failed to close earlier challenges:', error);
    }
  }

  /**
   * A finished challenge that is still open (E32 audit): the completion pays
   * its XP before it archives, so a failure in between (the star update, a
   * write) left it 'active' at 100 % for good — never counted as a finished
   * month, so the month streak broke. Archived as completed now; nothing is
   * paid again.
   */
  private static async archiveFinishedLeftOpen(
    challenge: MonthlyChallenge,
    progress: MonthlyChallengeProgress
  ): Promise<void> {
    this.log(`Challenge finished but still open (${challenge.title}) — archiving it as completed`);
    await MonthlyChallengeService.archiveCompletedChallenge(challenge.id, {
      status: 'completed',
      completionPercentage: 100,
      xpEarned: progress.xpEarned ?? 0,
    });
  }

  /** An old month's challenge: archived with its real result, nothing shown, stars kept. */
  private static async closeQuietly(challenge: MonthlyChallenge): Promise<void> {
    try {
      const progress = await MonthlyProgressTracker.getChallengeProgress(challenge.id);
      if (progress?.isCompleted) {
        await this.archiveFinishedLeftOpen(challenge, progress);
        return;
      }
      await MonthlyChallengeService.archiveCompletedChallenge(challenge.id, {
        status: 'failed',
        completionPercentage: progress?.completionPercentage ?? 0,
        xpEarned: 0,
      });
      this.log(`🗃️ Quietly closed old challenge: ${challenge.title} (${challenge.userBaselineSnapshot.month})`);
    } catch (error) {
      console.error(`Failed to close old challenge ${challenge.id}:`, error);
    }
  }

  /**
   * Close last month's challenge if it wasn't completed at 100%.
   * This handles the failure path: star rating update, streak reset, failure modal event.
   * If the challenge was already completed (100% during the month), this is a no-op.
   */
  private static async closeUnfinishedMonth(previousChallenge: MonthlyChallenge): Promise<void> {
    try {
      const challengeMonth = previousChallenge.userBaselineSnapshot.month;

      // Get progress for the previous challenge
      const progress = await MonthlyProgressTracker.getChallengeProgress(previousChallenge.id);

      if (!progress) {
        this.log(`No progress found for previous challenge ${previousChallenge.id}, skipping closure`);
        return;
      }

      // If already completed (100% was reached during the month), nothing to do
      if (progress.isCompleted) {
        await this.archiveFinishedLeftOpen(previousChallenge, progress);
        return;
      }

      // ── FAILURE PATH: Challenge was NOT completed ──
      this.log(`🔴 Closing incomplete challenge: ${previousChallenge.title} (${Math.round(progress.completionPercentage)}%)`);
      await this.setState(ChallengeLifecycleState.COMPLETING);

      const completionPercentage = progress.completionPercentage;
      const isPartial = completionPercentage >= 70;
      // The month streak this miss ends — counted from the stored challenges like
      // the completion payout (progress.currentStreak is never set for an
      // unfinished month, so the recap would never say the streak starts again).
      const previousStreak = await MonthlyChallengeService.getCompletedMonthsInRowBefore(
        previousChallenge.startDate.substring(0, 7)
      );

      // Archive FIRST (N-3.17 real final stats): the archived challenge is no
      // longer open, so a step below that fails (a listener, a write, the app
      // killed) can never make the next start close the month again — the star
      // change and the recap must happen once. A miss of a step is the lesser harm.
      await MonthlyChallengeService.archiveCompletedChallenge(previousChallenge.id, {
        status: 'failed',
        completionPercentage,
        xpEarned: 0, // no XP for a failed challenge
      });
      this.log(`🗃️ Archived failed challenge: ${previousChallenge.title}`);

      // 1. Update star rating (handles partial/failure/demotion logic)
      const completionData = {
        challengeId: previousChallenge.id,
        category: previousChallenge.category,
        completionPercentage,
        month: challengeMonth,
        wasCompleted: false,
        targetValue: previousChallenge.requirements.reduce((sum, req) => sum + req.target, 0),
        actualValue: Object.values(progress.progress).reduce((sum, val) => sum + val, 0),
        isWarmUp: previousChallenge.generationReason === 'warm_up',
      };

      const starResult = await StarRatingService.updateStarRatingForCompletion(completionData);
      this.log(`⭐ Star rating updated: ${starResult.previousStars}★ → ${starResult.newStars}★ (${starResult.reason})`);

      // 2. Get consecutive failures count AFTER the update (for modal warning text)
      const consecutiveFailures = await StarRatingService.getConsecutiveFailures(previousChallenge.category);

      // 3. Reset streak (failed = streak goes to 0)
      await GamificationService.updateMonthlyStreak(
        previousChallenge.category,
        false, // not completed
        previousChallenge.starLevel
      );
      this.log(`📉 Monthly streak reset (was ${previousStreak})`);

      // 4. Calculate stats for the failure modal
      const requirementsCompleted = previousChallenge.requirements.filter(
        req => (progress.progress[req.trackingKey] || 0) >= req.target
      ).length;
      const activeDays = Array.isArray(progress.activeDays)
        ? progress.activeDays.length
        : (progress.daysActive || 0);

      // 5. Emit failure event for the UI modal
      const failureResult: MonthlyChallengeFailureResult = {
        challengeId: previousChallenge.id,
        challengeTitle: previousChallenge.title,
        challengeTemplateId: previousChallenge.templateId,
        category: previousChallenge.category,
        month: challengeMonth,
        completionPercentage,
        requirementsCompleted,
        totalRequirements: previousChallenge.requirements.length,
        activeDays,
        oldStarLevel: starResult.previousStars,
        newStarLevel: starResult.newStars,
        starLevelChanged: starResult.previousStars !== starResult.newStars,
        failureType: isPartial ? 'partial' : 'failure',
        consecutiveFailures,
        previousStreak,
        // E18: the recap window — the star outcome is the service's own (for the
        // third warm-up in a row it is ANOTHER category, warmup_penalty).
        challenge: previousChallenge,
        progressValues: { ...progress.progress },
        starOutcome: {
          category: starResult.category,
          previousStars: starResult.previousStars,
          newStars: starResult.newStars,
          reason: starResult.reason,
        },
      };

      // Kept until shown: this runs at app start, maybe before the UI listens.
      await saveMonthRecap(failureResult);
      DeviceEventEmitter.emit('monthly_challenge_failed', failureResult);
      this.log(`📢 Emitted monthly_challenge_failed event`);

      await this.setState(ChallengeLifecycleState.FAILED);

    } catch (error) {
      console.error('Failed to close previous challenge:', error);
      // Don't throw - we still want to generate the new challenge even if closure fails
    }
  }
  
  // ===============================================
  // CHALLENGE GENERATION & MANAGEMENT
  // ===============================================
  
  /**
   * Generate challenge from preview (if available) or fresh generation
   */
  private static async generateChallengeFromPreview(
    preview: ChallengePreviewData | null,
    options: { lateStart?: boolean } = {},
    retryAttempt = 0
  ): Promise<void> {
    this.log('Generating challenge', { hasPreview: !!preview });
    
    try {
      await this.setState(ChallengeLifecycleState.GENERATING);
      
      let result: MonthlyChallengeGenerationResult;
      
      const t = this.getTranslationFunction();

      if (preview && preview.isReady) {
        this.log('Using preview for challenge generation');
        // Use preview as seed for generation
        result = await MonthlyChallengeService.generateChallengeForCurrentMonth('local_user', t);
      } else {
        this.log('Performing fresh challenge generation');
        result = await MonthlyChallengeService.generateChallengeForCurrentMonth('local_user', t, options);
      }
      
      if (result.success && result.alreadyExisted) {
        // The month had its challenge already: starting its progress again would
        // zero what the user has done, so leave it as it is.
        this.log('This month already has its challenge — nothing generated');
        await this.setState(
          result.challenge.isActive ? ChallengeLifecycleState.ACTIVE : ChallengeLifecycleState.COMPLETED
        );
      } else if (result.success && result.challenge) {
        await this.setState(ChallengeLifecycleState.ACTIVE);
        await this.emit(ChallengeLifecycleEvent.CHALLENGE_GENERATED, {
          challengeId: result.challenge.id,
          category: result.challenge.category,
          starLevel: result.challenge.starLevel
        });
        
        // Initialize progress tracking
        await MonthlyProgressTracker.initializeChallengeProgress(result.challenge);
        
        this.log('Challenge generated successfully', {
          challengeId: result.challenge.id,
          category: result.challenge.category
        });
        
      } else {
        throw new Error('Challenge generation failed: ' + result.generationMetadata?.warnings?.join(', '));
      }
      
    } catch (error) {
      console.error('Challenge generation failed:', error);
      // The options ride along: an R1 retry stays a late-start warm-up
      await this.handleError('challenge_generation', error as Error, { preview, options }, retryAttempt);
    }
  }
  
  
  // ===============================================
  // PREVIEW SYSTEM
  // ===============================================
  
  /**
   * Check and generate preview for next month (25th+ day)
   */
  private static async checkAndGeneratePreview(): Promise<void> {
    if (!this.config.enablePreviewGeneration) return;
    
    const today = new Date();
    if (today.getDate() < 25) return;
    
    const nextMonth = monthAfter(today);
    
    try {
      const existingPreview = await this.getPreviewForMonth(nextMonth);
      
      if (existingPreview && !this.isPreviewExpired(existingPreview)) {
        this.log('Preview already exists for next month', { nextMonth });
        return;
      }
      
      this.log(`Generating preview for next month: ${nextMonth}`);
      await this.generatePreview(nextMonth);
      
    } catch (error) {
      console.error('Preview generation check failed:', error);
      await this.handleError('preview_check', error as Error, { nextMonth });
    }
  }
  
  /**
   * Generate preview for specified month
   */
  private static async generatePreview(month: string): Promise<ChallengePreviewData> {
    this.log(`Generating preview for month ${month}`);
    
    try {
      // Get user baseline for preview
      const baseline = await UserActivityTracker.calculateMonthlyBaseline({
        userId: 'local_user',
        cacheResults: true
      });
      
      // Get current star ratings
      const starRatings = await StarRatingService.getCurrentStarRatings();
      
      // Select category for preview (avoid recent categories)
      const t = this.getTranslationFunction();
      const recentCategories = await this.getRecentCategoryHistory(3);
      const availableCategories = Object.values(AchievementCategory).filter(cat =>
        !recentCategories.includes(cat) &&
        MonthlyChallengeService.getTemplatesForCategory(cat, t).length > 0
      );

      const selectedCategory = availableCategories[Math.floor(Math.random() * availableCategories.length)]
        || AchievementCategory.HABITS;

      // Select template
      const templates = MonthlyChallengeService.getTemplatesForCategory(selectedCategory, t);
      const selectedTemplate = templates[Math.floor(Math.random() * templates.length)];
      
      if (!selectedTemplate) {
        throw new Error(`No template found for category ${selectedCategory}`);
      }
      
      // Estimate star level
      const categoryKey = selectedCategory.toLowerCase() as keyof Omit<UserChallengeRatings, 'history' | 'lastUpdated'>;
      const categoryRating = starRatings[categoryKey] || 1;
      
      // Create preview
      const preview: ChallengePreviewData = {
        id: generateUUID(),
        month,
        category: selectedCategory,
        templateId: selectedTemplate.id,
        title: selectedTemplate.title,
        description: selectedTemplate.description,
        estimatedStarLevel: categoryRating as 1 | 2 | 3 | 4 | 5,
        estimatedXPReward: MonthlyChallengeService.getXPRewardForStarLevel(categoryRating as 1 | 2 | 3 | 4 | 5),
        baselineSnapshot: {
          totalActiveDays: baseline.totalActiveDays,
          dataQuality: baseline.dataQuality,
          generatedAt: new Date()
        },
        isReady: true,
        generatedAt: new Date(),
        expires: new Date(new Date().getTime() + (7 * 24 * 60 * 60 * 1000)) // 7 days
      };
      
      // Store preview
      await this.storePreview(preview);
      
      await this.emit(ChallengeLifecycleEvent.PREVIEW_GENERATED, {
        previewId: preview.id,
        month: preview.month,
        category: preview.category
      });
      
      this.log('Preview generated successfully', { 
        month: preview.month, 
        category: preview.category 
      });
      
      return preview;
      
    } catch (error) {
      console.error('Preview generation failed:', error);
      await this.handleError('preview_generation', error as Error, { month });
      throw error;
    }
  }
  
  // ===============================================
  // BACKGROUND TASK SCHEDULER
  // ===============================================
  
  /**
   * Start background task scheduler for periodic checks
   */
  private static startBackgroundTaskScheduler(): void {
    if (this.backgroundTaskId) {
      clearInterval(this.backgroundTaskId);
    }
    
    this.backgroundTaskId = setInterval(async () => {
      await this.performBackgroundTasks();
    }, this.config.backgroundTaskInterval) as any;
    
    this.log('Background task scheduler started', {
      interval: this.config.backgroundTaskInterval
    });
  }
  
  /**
   * Perform periodic background tasks
   */
  private static async performBackgroundTasks(): Promise<void> {
    try {
      this.log('Performing background tasks');
      
      // Update metrics
      await this.updateMetrics();
      
      // Check for month transition
      await this.checkMonthTransition();
      
      // Check for preview generation (25th+ day)
      await this.checkAndGeneratePreview();
      
      // Check for archival needs
      if (this.config.enableAutoArchival) {
        await this.performArchivalCheck();
      }
      
      // Clean up expired previews
      await this.cleanupExpiredPreviews();
      
      // Health check
      await this.performHealthCheck();
      
    } catch (error) {
      console.error('Background tasks failed:', error);
      await this.handleError('background_tasks', error as Error, {});
    }
  }
  
  // ===============================================
  // STATE MANAGEMENT
  // ===============================================
  
  /**
   * Set current lifecycle state with history tracking
   */
  private static async setState(
    newState: ChallengeLifecycleState,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      const currentStatus = await this.getLifecycleStatus();
      
      if (currentStatus.currentState === newState) {
        this.log(`State already ${newState}, skipping state change`);
        return;
      }
      
      this.log(`State transition: ${currentStatus.currentState} → ${newState}`);
      
      const updatedStatus: ChallengeLifecycleStatus = {
        ...currentStatus,
        currentState: newState,
        lastStateChange: new Date(),
        stateHistory: [
          ...currentStatus.stateHistory,
          {
            state: newState,
            timestamp: new Date(),
            ...(metadata && { metadata })
          }
        ].slice(-20) // Keep last 20 state changes
      };
      
      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        const currentMonth = today().substring(0, 7);
        await this.storage.saveLifecycleState(currentMonth, updatedStatus);
      } else {
        // Fallback to AsyncStorage
        await AsyncStorage.setItem(this.STATUS_STORAGE_KEY, JSON.stringify(updatedStatus));
      }

    } catch (error) {
      console.error('Failed to set lifecycle state:', error);
      throw error;
    }
  }
  
  /**
   * Get current lifecycle status
   */
  static async getLifecycleStatus(): Promise<ChallengeLifecycleStatus> {
    try {
      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        const currentMonth = today().substring(0, 7);
        const status = await this.storage.getLifecycleState(currentMonth);

        if (status) {
          return status;
        }

        // Return default status
        return {
          currentState: ChallengeLifecycleState.GENERATION_NEEDED,
          currentChallenge: null,
          previewChallenge: null,
          lastStateChange: new Date(),
          stateHistory: [],
          pendingActions: [],
          errors: [],
          metrics: {
            totalGenerations: 0,
            successfulGenerations: 0,
            averageGenerationTime: 0,
            lastBackgroundCheck: new Date(),
            systemHealth: 'healthy' as const
          }
        };
      }

      // Fallback to AsyncStorage
      const stored = await AsyncStorage.getItem(this.STATUS_STORAGE_KEY);

      if (stored) {
        const status = JSON.parse(stored);
        // Ensure dates are properly parsed
        status.lastStateChange = new Date(status.lastStateChange);
        status.stateHistory = status.stateHistory.map((entry: any) => ({
          ...entry,
          timestamp: new Date(entry.timestamp)
        }));
        status.errors = status.errors.map((error: any) => ({
          ...error,
          timestamp: new Date(error.timestamp)
        }));
        // CRITICAL FIX: Parse lastBackgroundCheck as Date object for proper test compatibility
        if (status.metrics && status.metrics.lastBackgroundCheck) {
          status.metrics.lastBackgroundCheck = new Date(status.metrics.lastBackgroundCheck);
        }
        return status;
      }

      // Return default status
      return {
        currentState: ChallengeLifecycleState.GENERATION_NEEDED,
        currentChallenge: null,
        previewChallenge: null,
        lastStateChange: new Date(),
        stateHistory: [],
        pendingActions: [],
        errors: [],
        metrics: {
          totalGenerations: 0,
          successfulGenerations: 0,
          averageGenerationTime: 0,
          lastBackgroundCheck: new Date(),
          systemHealth: 'healthy'
        }
      };
      
    } catch (error) {
      console.error('Failed to get lifecycle status:', error);
      throw error;
    }
  }
  
  // ===============================================
  // ERROR HANDLING & RECOVERY
  // ===============================================
  
  /**
   * Handle errors with retry logic and recovery mechanisms
   */
  private static async handleError(
    context: string,
    error: Error,
    metadata: Record<string, any>,
    retryAttempt = 0
  ): Promise<void> {
    this.log(`Error in ${context}:`, error);
    
    try {
      const status = await this.getLifecycleStatus();
      
      // Add error to history
      const updatedStatus = {
        ...status,
        errors: [
          ...status.errors,
          {
            error: error.message,
            timestamp: new Date(),
            context,
            retryAttempt
          }
        ].slice(-10) // Keep last 10 errors
      };
      
      // Determine if retry is appropriate
      const shouldRetry = retryAttempt < this.config.errorRetryAttempts && 
                         this.isRetriableError(error);

      // Store the error FIRST (E32 audit): saved after setState(ERROR), this
      // older copy put the previous state back and dropped the ERROR entry
      updatedStatus.metrics.systemHealth = shouldRetry ? 'warning' : 'error';
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        await this.storage.saveLifecycleState(today().substring(0, 7), updatedStatus);
      } else {
        await AsyncStorage.setItem(this.STATUS_STORAGE_KEY, JSON.stringify(updatedStatus));
      }
      
      if (shouldRetry) {
        this.log(`Retrying ${context} (attempt ${retryAttempt + 1}/${this.config.errorRetryAttempts})`);
        
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, this.config.errorRetryDelayMs));
        
        // Implement context-specific retry logic
        await this.performErrorRecovery(context, metadata, retryAttempt + 1);
        
      } else {
        this.log(`Max retries exceeded for ${context}, entering error state`);
        await this.setState(ChallengeLifecycleState.ERROR, { error: error.message, context });
        
        // Emit error event
        await this.emit(ChallengeLifecycleEvent.ERROR_OCCURRED, {
          context,
          error: error.message,
          retryAttempt,
          recoveryAttempted: shouldRetry
        });
      }
      
    } catch (storageError) {
      console.error('Failed to handle error:', storageError);
    }
  }
  
  /**
   * Determine if error is retriable
   */
  private static isRetriableError(error: Error): boolean {
    const retriablePatterns = [
      /network/i,
      /timeout/i,
      /connection/i,
      /temporary/i,
      /storage/i
    ];
    
    return retriablePatterns.some(pattern => pattern.test(error.message));
  }
  
  /**
   * Perform context-specific error recovery
   */
  private static async performErrorRecovery(
    context: string,
    metadata: Record<string, any>,
    retryAttempt: number
  ): Promise<void> {
    await this.setState(ChallengeLifecycleState.RECOVERY);
    
    switch (context) {
      // The attempt count travels on — it restarted at 0 on every retry, so a
      // retriable failure looped for good, 5 s apart (E32 audit)
      case 'challenge_generation':
        await this.generateChallengeFromPreview(metadata.preview || null, metadata.options || {}, retryAttempt);
        break;
        
        
      case 'preview_generation':
        await this.generatePreview(metadata.month);
        break;
        
      // runMonthTransition, NOT handleMonthTransition: the retry runs inside
      // the transition it recovers, and handleMonthTransition returned that
      // same pending promise — the app waited on itself until restarted and
      // no challenge came (E32 audit)
      case 'month_transition':
        await this.runMonthTransition(metadata.newMonth, retryAttempt);
        break;
        
      default:
        this.log(`No specific recovery procedure for context: ${context}`);
        break;
    }
    
    await this.emit(ChallengeLifecycleEvent.RECOVERY_COMPLETED, {
      context,
      retryAttempt
    });
  }
  
  // ===============================================
  // UTILITY & HELPER METHODS
  // ===============================================
  
  /**
   * Register app state change listener
   * CRITICAL FIX: Defensive check for test environment compatibility
   */
  private static registerAppStateListener(): void {
    try {
      // Defensive check for AppState availability (important for Jest tests)
      if (!AppState || typeof AppState.addEventListener !== 'function') {
        this.log('AppState not available - skipping listener registration (likely test environment)');
        return;
      }

      // Never two listeners: each one ran a full lifecycle check on every return to the app.
      this.appStateSubscription?.remove();
      this.appStateSubscription = AppState.addEventListener('change', async (nextAppState) => {
        if (nextAppState === 'active') {
          this.log('App became active, performing lifecycle check');
          await this.performStartupLifecycleCheck();
        }
      });
      
    } catch (error) {
      this.log(`Failed to register AppState listener: ${error}. Continuing without app state monitoring.`);
    }
  }
  
  /**
   * Emit lifecycle event to listeners
   */
  private static async emit(event: ChallengeLifecycleEvent, data: any): Promise<void> {
    try {
      // React Native DeviceEventEmitter
      DeviceEventEmitter.emit(`monthly_challenge_${event}`, data);
      
      // Custom event listeners
      const listeners = this.eventListeners.get(event) || [];
      for (const listener of listeners) {
        try {
          await listener(data);
        } catch (error) {
          console.error(`Event listener error for ${event}:`, error);
        }
      }
      
    } catch (error) {
      console.error('Failed to emit lifecycle event:', error);
    }
  }
  
  /**
   * Add event listener
   */
  static addEventListener(event: ChallengeLifecycleEvent, listener: Function): void {
    const listeners = this.eventListeners.get(event) || [];
    listeners.push(listener);
    this.eventListeners.set(event, listeners);
  }
  
  /**
   * Remove event listener
   */
  static removeEventListener(event: ChallengeLifecycleEvent, listener: Function): void {
    const listeners = this.eventListeners.get(event) || [];
    const index = listeners.indexOf(listener);
    if (index > -1) {
      listeners.splice(index, 1);
      this.eventListeners.set(event, listeners);
    }
  }
  
  /**
   * Debug logging with conditional output
   */
  private static log(message: string, data?: any): void {
    if (this.config.debugMode) {
      if (data) {
        console.log(`[MonthlyChallengeLifecycle] ${message}`, data);
      } else {
        console.log(`[MonthlyChallengeLifecycle] ${message}`);
      }
    }
  }
  
  // ===============================================
  // PUBLIC API METHODS
  // ===============================================
  
  /**
   * Manual challenge refresh for debugging/testing
   */
  static async manualRefresh(forceRegenerate = false): Promise<MonthlyChallengeGenerationResult> {
    this.log('Manual refresh requested', { forceRegenerate });
    
    try {
      if (forceRegenerate) {
        // Archive current challenge
        const current = await MonthlyChallengeService.getCurrentChallenge();
        if (current) {
          await MonthlyChallengeService.archiveCompletedChallenge(current.id);
        }
      }
      
      // Force regeneration
      const t = this.getTranslationFunction();
      const result = await MonthlyChallengeService.generateChallengeForCurrentMonth('local_user', t);
      
      if (result.success) {
        await this.setState(ChallengeLifecycleState.ACTIVE);
        this.log('Manual refresh completed successfully');
      }
      
      return result;
      
    } catch (error) {
      console.error('Manual refresh failed:', error);
      await this.handleError('manual_refresh', error as Error, { forceRegenerate });
      throw error;
    }
  }
  
  /**
   * Get preview for specific month
   */
  static async getPreviewForMonth(month: string): Promise<ChallengePreviewData | null> {
    try {
      // Use SQLite when enabled
      if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
        const preview = await this.storage.getPreview(month);
        return preview;
      }

      // Fallback to AsyncStorage
      const stored = await AsyncStorage.getItem(`${this.PREVIEW_STORAGE_KEY}_${month}`);
      if (stored) {
        const preview = JSON.parse(stored);
        preview.generatedAt = new Date(preview.generatedAt);
        preview.expires = new Date(preview.expires);
        preview.baselineSnapshot.generatedAt = new Date(preview.baselineSnapshot.generatedAt);
        return preview;
      }
      return null;
    } catch (error) {
      console.error('Failed to get preview:', error);
      return null;
    }
  }
  
  /**
   * Force preview generation for next month
   */
  static async forcePreviewGeneration(): Promise<ChallengePreviewData> {
    const today = new Date();
    const nextMonth = monthAfter(today);
    return await this.generatePreview(nextMonth);
  }
  
  /**
   * Get system health status
   */
  static async getSystemHealth(): Promise<{
    health: 'healthy' | 'warning' | 'error';
    lastCheck: Date;
    errors: number;
    uptime: number;
    activeChallenge: boolean;
    previewReady: boolean;
  }> {
    const status = await this.getLifecycleStatus();
    const currentChallenge = await MonthlyChallengeService.getCurrentChallenge();
    const today = new Date();
    const nextMonth = monthAfter(today);
    const preview = await this.getPreviewForMonth(nextMonth);
    
    return {
      health: status.metrics.systemHealth,
      lastCheck: status.metrics.lastBackgroundCheck,
      errors: status.errors.length,
      // Clamped to 0: lastStateChange can be in the future after a device
      // clock change (or a mocked clock in tests) — uptime must never be negative.
      uptime: Math.max(0, new Date().getTime() - (this.isInitialized ? status.lastStateChange.getTime() : 0)),
      activeChallenge: !!currentChallenge,
      previewReady: !!preview && !this.isPreviewExpired(preview)
    };
  }
  
  // ===============================================
  // PRIVATE HELPER METHODS
  // ===============================================
  
  private static async storePreview(preview: ChallengePreviewData): Promise<void> {
    // Use SQLite when enabled
    if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
      await this.storage.savePreview(preview.month, preview);
      return;
    }

    // Fallback to AsyncStorage
    await AsyncStorage.setItem(
      `${this.PREVIEW_STORAGE_KEY}_${preview.month}`,
      JSON.stringify(preview)
    );
  }
  
  
  private static isPreviewExpired(preview: ChallengePreviewData): boolean {
    return new Date() > preview.expires;
  }
  
  private static async getRecentCategoryHistory(months: number): Promise<AchievementCategory[]> {
    // Implementation to get recent challenge categories
    return [];
  }
  
  private static async checkMonthTransition(): Promise<void> {
    const currentMonth = formatDateToString(new Date()).substring(0, 7);
    await this.closePreviousChallenge(currentMonth);
    if (!(await this.challengeOfMonth(currentMonth))) {
      await this.handleMonthTransition(currentMonth);
    }
  }

  /**
   * The month's ONE challenge, active or already completed (D-9, Petr
   * 2026-12-07: one challenge per month). Finishing early archives the
   * challenge as completed, so the ACTIVE lookup alone (getCurrentChallenge)
   * came back empty after a restart and days 1–10 generated a second one.
   */
  private static challengeOfMonth(month: string): Promise<MonthlyChallenge | null> {
    return MonthlyChallengeService.getChallengeForMonthIncludingCompleted(month);
  }
  
  private static async performArchivalCheck(): Promise<void> {
    // Implementation for archival check
    this.log('Performing archival check');
  }
  
  private static async cleanupExpiredPreviews(): Promise<void> {
    // Implementation for cleaning up expired previews
    this.log('Cleaning up expired previews');
  }
  
  private static async performHealthCheck(): Promise<void> {
    // Implementation for system health check
    const status = await this.getLifecycleStatus();
    const now = new Date();

    // Update last check time
    status.metrics.lastBackgroundCheck = now;

    // Save updated status
    if (FEATURE_FLAGS.USE_SQLITE_CHALLENGES && this.storage) {
      const currentMonth = today().substring(0, 7);
      await this.storage.saveLifecycleState(currentMonth, status);
    } else {
      await AsyncStorage.setItem(this.STATUS_STORAGE_KEY, JSON.stringify(status));
    }
  }
  
  private static async updateMetrics(): Promise<void> {
    // Implementation for updating system metrics
    this.log('Updating system metrics');
  }
  
  /**
   * The REAL translation function for challenge generation.
   *
   * Challenge title/description/requirements are resolved through t() at
   * generation time and PERSISTED. This used to return a mock `(key) => key`,
   * so every challenge generated by the lifecycle manager (startup, month
   * boundary) stored raw keys — 'help.challenges.templates.….title' on the
   * milestone/failure modals, broken interpolation ({{count}}) and a raw
   * fallback title prefix (device test 2026-10-10). Calling i18next.t at call
   * time is safe: generateMonthlyChallenge() awaits i18next initialization
   * before it builds any template text.
   */
  private static getTranslationFunction(): TFunction {
    return ((...args: Parameters<TFunction>) => i18next.t(...args)) as TFunction;
  }

  /**
   * Cleanup resources on app shutdown
   */
  static cleanup(): void {
    if (this.backgroundTaskId) {
      clearInterval(this.backgroundTaskId);
      this.backgroundTaskId = null;
    }
    
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }
    
    this.eventListeners.clear();
    this.isInitialized = false;
    
    this.log('Lifecycle manager cleaned up');
  }
}