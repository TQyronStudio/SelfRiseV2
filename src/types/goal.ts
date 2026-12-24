import { BaseEntity, DateString } from './common';

export enum GoalStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  PAUSED = 'paused',
  ARCHIVED = 'archived',
}

export enum GoalCategory {
  FINANCIAL = 'financial',
  HEALTH = 'health',
  LEARNING = 'learning',
  PERSONAL = 'personal',
  CAREER = 'career',
  OTHER = 'other',
}

/**
 * How a goal moves (migration E16, R-16):
 *   count   — adds up as you go (books, money, hours); starts at 0, goes up;
 *   measure — a reading from a start value to a target, in either direction
 *             (weight 84.6 → 78 kg, a debt 1 000 000 → 0). Logs are readings.
 */
export type GoalKind = 'count' | 'measure';

export interface Goal extends BaseEntity {
  title: string;
  description?: string;
  unit: string;
  targetValue: number;
  currentValue: number;
  status: GoalStatus;
  category: GoalCategory;
  targetDate?: DateString;
  startDate: DateString;
  completedDate?: DateString | undefined;
  order: number; // For custom ordering in UI
  /** 'count' for every goal from before E16 (the database default). */
  kind: GoalKind;
  /** Where the goal started: 0 for a count goal; the first reading of a measure goal. */
  startValue: number;
  /**
   * The completion bonus actually paid (O-8, by effort); null = unknown (paid
   * before E16, or not completed) — a reversal then falls back to the old rule.
   */
  completionXp?: number | null;
}

export interface GoalProgress extends BaseEntity {
  goalId: string;
  value: number;
  note: string;
  date: DateString;
  progressType: 'add' | 'subtract' | 'set'; // type of progress update
  /**
   * The XP this entry really got (0 over the daily cap or for "set", negative
   * for a subtraction); null = unknown — an entry from before 2026-11-25.
   */
  xpAwarded?: number | null;
}

/** What a new log did: the entry, and its milestones (25/50/75). */
export interface LoggedGoalProgress extends GoalProgress {
  /** Milestones whose XP this log paid. */
  milestonesPaid: number[];
  /**
   * The milestone to name after this log (null = none). Can be higher than the
   * highest paid one: 0 → 75 % in one log uses the goal's 3 XP a day on the log,
   * 25 % and 50 %, and the 75 % reward waits for the next log.
   */
  milestoneReached: number | null;
}

// Timeline status for goal progress tracking
export type GoalTimelineStatus = 'wayAhead' | 'ahead' | 'onTrack' | 'behind' | 'wayBehind';

export interface GoalStats {
  goalId: string;
  totalProgress: number;
  progressEntries: number;
  averageDaily: number;
  daysActive: number;
  daysWithProgress: number;
  completionPercentage: number;
  estimatedCompletionDate?: DateString | undefined;
  isOnTrack: boolean;
  timelineStatus?: GoalTimelineStatus;
}

// Create goal input interface
export interface CreateGoalInput {
  title: string;
  description?: string | undefined;
  unit: string;
  targetValue: number;
  category: GoalCategory;
  targetDate?: DateString | undefined;
  /** Default 'count'. Fixed once the goal exists. */
  kind?: GoalKind;
  /** A measure goal's first reading (ignored for count, which starts at 0). */
  startValue?: number;
}

// Update goal input interface
export interface UpdateGoalInput {
  title?: string;
  description?: string | undefined;
  unit?: string;
  targetValue?: number;
  status?: GoalStatus;
  category?: GoalCategory;
  targetDate?: DateString | undefined;
  order?: number;
  /** A measure goal's start reading (a count goal always starts at 0). */
  startValue?: number;
}

// Add progress input interface
export interface AddGoalProgressInput {
  goalId: string;
  value: number;
  note: string;
  date: DateString;
  progressType: 'add' | 'subtract' | 'set';
}