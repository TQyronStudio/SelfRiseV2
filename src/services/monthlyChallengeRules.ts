/**
 * The rules behind the monthly challenge screens — the Home card and the detail
 * (migration E17, from the Design Lab's challengeLogic.ts, kolo 36/45). Free of
 * storage and React Native so they can be tested; every number comes from the
 * app's own constants (src/constants/gamification.ts).
 *
 * - How far a challenge is: the average of its requirements, each capped at 1 —
 *   the same rule as MonthlyProgressTracker.calculateCompletionPercentage.
 * - The pace (new with the design): is the user on track for the month, and what
 *   does a day have to bring from now on? It knows what a requirement CAN grow by
 *   in a day, so it can say honestly when the full challenge is out of reach.
 * - A day in the calendar: 1:1 the rules of the old MonthlyProgressCalendar
 *   (derived keys read snapshot facts, day-guarded keys their own contribution,
 *   counters the sum against an even daily share; thresholds 10 / 51 / 91 %).
 * - The Home card's face before it has its challenge (L-7).
 *
 * technical-guides:Monthly-Challenges.md → "Detail výzvy a tempo".
 */
import { FULL_TARGET_STAR_LEVEL, KEEP_LEVEL_SHARE, MAX_TARGET_SHARE } from '../constants/gamification';

// ---------------------------------------------------------------------------
// Tracking keys
// ---------------------------------------------------------------------------

/**
 * Keys whose value is DERIVED from the daily snapshots, not incremented per
 * event — their `dailyContributions` are always 0. The tracker re-exports this
 * list (COMPLEX_TRACKING_KEYS_LIST); one source for tracker and screens.
 */
export const DERIVED_TRACKING_KEYS: readonly string[] = [
  'triple_feature_days',
  'daily_engagement_streak',
  'perfect_days',
  'monthly_xp_total',
  'balance_score',
  'avg_entry_length',
];

/** Keys that count a day at most once (the tracker's in-memory day guard). */
const DAY_GUARDED_KEYS: readonly string[] = [
  'habit_streak_days',
  'daily_journal_streak',
  'daily_goal_progress',
];

/**
 * What kind of number a requirement is — it decides how the pace speaks:
 * - count: anything that adds up (habits done, entries, XP);
 * - days: days on which something happened, one a day at most;
 * - inARow: a run of days that starts again after a missed day (the tracker
 *   stores the CURRENT run, N-3.5);
 * - level: an average or a score — it does not add up, it rises or falls.
 */
export type RequirementKind = 'count' | 'days' | 'inARow' | 'level';

const KIND_BY_KEY: Record<string, RequirementKind> = {
  daily_goal_progress: 'days',
  triple_feature_days: 'days',
  perfect_days: 'days',
  daily_engagement_streak: 'days',
  habit_streak_days: 'inARow',
  daily_journal_streak: 'inARow',
  avg_entry_length: 'level',
  balance_score: 'level',
};

/** Counters that are capped per day: only entries #1–3 of a day count as detailed. */
const PER_DAY_CAP: Record<string, number> = {
  quality_journal_entries: 3,
  deep_journal_entries: 3,
};

export function requirementKind(trackingKey: string): RequirementKind {
  return KIND_BY_KEY[trackingKey] ?? 'count';
}

/** The most a single day can add to a requirement, or undefined when there is no cap. */
export function requirementPerDayMax(trackingKey: string): number | undefined {
  const kind = requirementKind(trackingKey);
  if (kind === 'days' || kind === 'inARow') return 1;
  return PER_DAY_CAP[trackingKey];
}

/**
 * The highest target a challenge may ask for when `possible` is everything there
 * is (days, entries that count, habit slots): MAX_TARGET_SHARE of it, and always
 * at least one less than possible (Petr 2026-12-23). A target of 31 days out of
 * 31 is lost with the first missed day, and it hit exactly the most loyal users.
 * Only the top level (5★) may ask for everything – there it is meant to be hard.
 */
export function fairCeiling(possible: number, starLevel: number): number {
  if (starLevel >= FULL_TARGET_STAR_LEVEL) return Math.max(1, possible);
  return Math.max(1, Math.min(possible - 1, Math.round(possible * MAX_TARGET_SHARE)));
}

/**
 * A requirement's value as the user reads it: whole numbers with the locale's
 * thousands separator ("9,800 of 15,000", "9.800 von 15.000"). Never a fraction
 * like 0.62 or 46.5.
 *
 * The balance score reads as POINTS out of 100, not a percentage (E32): next to
 * the ring's "74 %" a "52 % of 70 %" spoke two different percentages at once.
 */
export function formatRequirementValue(trackingKey: string, value: number, locale?: string): string {
  const whole =
    trackingKey === 'balance_score'
      ? // Down, like the finish line: 0.696 is not "70 of 70" (E32 audit)
        Math.floor(value * 100 + 1e-6)
      : requirementKind(trackingKey) === 'level'
        ? Math.round(value)
        : Math.floor(Math.max(0, value));
  return locale ? whole.toLocaleString(locale) : String(whole);
}

// ---------------------------------------------------------------------------
// How far it is
// ---------------------------------------------------------------------------

export interface RequirementProgress {
  done: number;
  target: number;
  /** The most a single day can add (1 for "days with…" and runs of days). */
  perDayMax?: number | undefined;
  kind?: RequirementKind;
}

/** Builds the pace's input from a requirement and the tracker's progress map. */
export function requirementProgress(
  requirement: { trackingKey: string; target: number },
  progress: Record<string, number> | undefined
): RequirementProgress {
  return {
    done: progress?.[requirement.trackingKey] ?? 0,
    target: requirement.target,
    perDayMax: requirementPerDayMax(requirement.trackingKey),
    kind: requirementKind(requirement.trackingKey),
  };
}

/** One requirement's share, never above 1 (extra work does not count twice). */
export function requirementShare({ done, target }: RequirementProgress): number {
  if (target <= 0) return 1;
  return Math.min(1, Math.max(0, done / target));
}

/** The whole challenge, 0..1: the average of its requirements. */
export function challengeShare(requirements: RequirementProgress[]): number {
  if (requirements.length === 0) return 0;
  const sum = requirements.reduce((s, r) => s + requirementShare(r), 0);
  return sum / requirements.length;
}

/**
 * The challenge's share as a whole percent, ROUNDED DOWN (E32): a challenge at
 * 99.5 % is not done, and a milestone counts only once it is really reached.
 * Rounding to nearest completed challenges one entry short. The tracker, the
 * stored progress and the screens all use this one rule.
 */
export function completionPercent(requirements: { done: number; target: number }[]): number {
  if (requirements.length === 0) return 0;
  const share = challengeShare(requirements);
  // The epsilon absorbs float noise (0.7 / 0.7 * 100 = 99.99999…)
  return Math.min(100, Math.floor(share * 100 + 1e-9));
}

// ---------------------------------------------------------------------------
// The pace
// ---------------------------------------------------------------------------

export type PaceState =
  | 'done'
  | 'onTrack'
  | 'behind'
  | 'outOfReach'
  /** A run of days that is still reachable: it only has to keep going. */
  | 'inARow'
  /** An average or a score: no "per day", only where it is and where it must be. */
  | 'level';

export interface Pace {
  state: PaceState;
  /** Still to do, of the requirement that is furthest behind. */
  left: number;
  /** Days still open, today included. */
  daysLeft: number;
  /** What a day has to bring from now on (rounded up, at least 1 while not done). */
  perDay: number;
  /**
   * Out of reach only: how much more still protects the star level
   * (KEEP_LEVEL_SHARE of the challenge), or null when even that cannot be
   * reached any more; 0 = the level is already safe.
   */
  toKeepLevel: number | null;
}

/**
 * Is the user on track? The yardstick is an even month: by the start of today,
 * `(day - 1) / days` of every requirement should be done — today itself still
 * counts in the user's favour. The sentence speaks about the requirement that is
 * furthest behind, because that one decides the month.
 *
 * A requirement that can only grow so much a day can become impossible; then
 * the honest sentence is not "2 a day gets you there" but what is still worth
 * doing: KEEP_LEVEL_SHARE keeps the star level.
 */
export function challengePace(
  requirements: RequirementProgress[],
  day: number,
  days: number
): Pace {
  const daysLeft = Math.max(1, days - day + 1);
  const open = requirements.filter(r => requirementShare(r) < 1);
  if (open.length === 0) {
    return { state: 'done', left: 0, daysLeft, perDay: 0, toKeepLevel: null };
  }
  const slowest = open.reduce((a, b) =>
    requirementShare(b) < requirementShare(a) ? b : a
  );
  if (slowest.kind === 'level') {
    return { state: 'level', left: 0, daysLeft, perDay: 0, toKeepLevel: null };
  }
  const left = Math.ceil(slowest.target - slowest.done);
  const perDay = Math.max(1, Math.ceil(left / daysLeft));
  const room =
    slowest.perDayMax === undefined ? Infinity : daysLeft * slowest.perDayMax;
  if (left > room) {
    const toKeep = Math.max(
      0,
      Math.ceil(slowest.target * KEEP_LEVEL_SHARE - slowest.done)
    );
    return {
      state: 'outOfReach',
      left,
      daysLeft,
      perDay,
      toKeepLevel: toKeep <= room ? toKeep : null,
    };
  }
  if (slowest.kind === 'inARow') {
    return { state: 'inARow', left, daysLeft, perDay, toKeepLevel: null };
  }
  const expected = (day - 1) / days;
  return {
    state: requirementShare(slowest) >= expected ? 'onTrack' : 'behind',
    left,
    daysLeft,
    perDay,
    toKeepLevel: null,
  };
}

// ---------------------------------------------------------------------------
// The month
// ---------------------------------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000;

function utcDay(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

/**
 * Today's day of the challenge and the month's length, from 'YYYY-MM-DD'
 * dates (local calendar days — no time zone can shift them). Today is clamped
 * into the month.
 */
export function challengeDay(
  startDate: string,
  endDate: string,
  todayDate: string
): { day: number; days: number } {
  const days = Math.max(1, Math.round((utcDay(endDate) - utcDay(startDate)) / DAY_MS) + 1);
  const raw = Math.round((utcDay(todayDate) - utcDay(startDate)) / DAY_MS) + 1;
  return { day: Math.min(days, Math.max(1, raw)), days };
}

export type DayLevel = 'none' | 'some' | 'good' | 'full';

/**
 * A day's work against an even daily share of the month's target, in the app's
 * thresholds (10 / 51 / 91 %). The screen shows them as four shades, never as
 * percentages.
 */
export function dayLevel(value: number, dailyTarget: number): DayLevel {
  if (dailyTarget <= 0) return value > 0 ? 'full' : 'none';
  const share = value / dailyTarget;
  if (share >= 0.91) return 'full';
  if (share >= 0.51) return 'good';
  if (share >= 0.1) return 'some';
  return 'none';
}

/** The even daily share of all requirements together (the old calendar's rule). */
export function calendarDailyTarget(
  requirements: { target: number }[],
  days: number
): number {
  if (days <= 0) return 0;
  return requirements.reduce((sum, r) => sum + r.target / days, 0);
}

/** What the calendar needs of a day's snapshot (MonthlyProgressTracker.DailyProgressSnapshot). */
export interface CalendarDay {
  dailyContributions?: Record<string, number>;
  isPerfectDay?: boolean;
  isTripleFeatureDay?: boolean;
  xpEarnedToday?: number;
}

/**
 * How a past day looks in the calendar — 1:1 the old MonthlyProgressCalendar:
 * - derived keys (contributions are 0 by design) read the snapshot's facts;
 * - day-guarded keys: the day counted (full) or there was other activity (some);
 * - counters: the day's sum against the even daily share; a day with activity
 *   that added nothing to THIS challenge still shows faintly (N-3.10).
 */
export function calendarDayLevel(
  primaryKey: string,
  snapshot: CalendarDay | undefined,
  dailyTarget: number
): DayLevel {
  if (!snapshot) return 'none';
  const xp = snapshot.xpEarnedToday ?? 0;
  const active: DayLevel = xp > 0 ? 'some' : 'none';

  if (DERIVED_TRACKING_KEYS.includes(primaryKey)) {
    switch (primaryKey) {
      case 'perfect_days':
        return snapshot.isPerfectDay ? 'full' : active;
      case 'triple_feature_days':
        return snapshot.isTripleFeatureDay ? 'full' : active;
      case 'daily_engagement_streak':
        return xp > 0 ? 'full' : 'none';
      case 'monthly_xp_total':
        return dailyTarget > 0 ? dayLevel(xp, dailyTarget) : 'none';
      default:
        // balance_score, avg_entry_length: no per-day value — an active day.
        return xp > 0 ? 'good' : 'none';
    }
  }

  const contributions = snapshot.dailyContributions ?? {};
  if (DAY_GUARDED_KEYS.includes(primaryKey)) {
    return (contributions[primaryKey] ?? 0) > 0 ? 'full' : active;
  }

  const total = Object.values(contributions).reduce((a, b) => a + b, 0);
  const level = total > 0 ? dayLevel(total, dailyTarget) : 'none';
  return level === 'none' ? active : level;
}

// ---------------------------------------------------------------------------
// The Home card's face (L-7)
// ---------------------------------------------------------------------------

export type ChallengeCardState = 'ready' | 'loading' | 'preparing' | 'error';

/**
 * Which face the Home card shows. Known data always wins: a refresh in the
 * background (or a refresh that fails) keeps the card the user already sees.
 * The skeleton is for the first load only; "preparing" is the month before its
 * challenge exists (the lifecycle manager makes it, the card then fills itself).
 */
export function challengeCardState({
  hasChallenge,
  loading,
  failed,
}: {
  hasChallenge: boolean;
  loading: boolean;
  failed: boolean;
}): ChallengeCardState {
  if (hasChallenge) return 'ready';
  if (failed) return 'error';
  if (loading) return 'loading';
  return 'preparing';
}

/** The skeleton waits this long: a fast load never flashes it. */
export const SKELETON_DELAY_MS = 250;

// ---------------------------------------------------------------------------
// The moments (E18, R-37/R-38): what the note and the two windows say
// ---------------------------------------------------------------------------

/** One `monthly_milestone_reached` event, as the tracker emits it. */
export interface MilestoneEvent {
  challengeId: string;
  milestone: number;
  xpAwarded: number;
  /** The challenge's share after the write (absent in events of an old app). */
  completionPercentage?: number | undefined;
}

/**
 * The milestone events of ONE write become ONE quiet note (L-8): a big log
 * (45 % → 80 %) crosses 50 and 75, the tracker emits two events, the user gets
 * "50 % and 75 % of …" with the XP of both. When that write also completed the
 * challenge, there is no note at all — the "challenge complete" window is the
 * bigger news and comes right after (null).
 */
export function foldMilestones(
  events: readonly MilestoneEvent[]
): { challengeId: string; percents: number[]; xp: number } | null {
  const first = events[0];
  if (!first) return null;
  const same = events.filter(e => e.challengeId === first.challengeId);
  if (same.some(e => (e.completionPercentage ?? 0) >= 100)) return null;
  const percents = [...new Set(same.map(e => e.milestone))].sort((a, b) => a - b);
  const xp = same.reduce((sum, e) => sum + Math.max(0, e.xpAwarded), 0);
  return { challengeId: first.challengeId, percents, xp };
}

/** What StarRatingService did when the challenge ended (types/gamification ChallengeStarOutcome). */
export interface StarOutcome {
  category: string;
  previousStars: number;
  newStars: number;
  reason: string;
}

/** The third warm-up in a row lowered a category (maybe another than the challenge's). */
export interface StepDown {
  category: string;
  to: number;
}

const stepDownOf = (outcome: StarOutcome | undefined): StepDown | null =>
  outcome?.reason === 'warmup_penalty' && outcome.newStars < outcome.previousStars
    ? { category: outcome.category, to: outcome.newStars }
    : null;

/** The challenge's own category level before/after — from the outcome only when it is about that category. */
function ownStars(
  challenge: { category: string; starLevel: number },
  outcome: StarOutcome | undefined
): { from: number; to: number } {
  if (outcome && outcome.category === challenge.category && outcome.reason !== 'warmup_penalty') {
    return { from: outcome.previousStars, to: outcome.newStars };
  }
  return { from: challenge.starLevel, to: challenge.starLevel };
}

/**
 * "Challenge complete": which stars change in front of the user and what the
 * line under them says. A warm-up never changes its stars; a full one raises
 * its category by one (or holds the top level). The third warm-up's step-down
 * is told in the same window, never one of its own.
 */
export function doneWindowStars(
  challenge: { category: string; starLevel: number; warmUp: boolean },
  outcome: StarOutcome | undefined
): { from: number; to: number; line: 'warmUp' | 'starUp' | 'topLevel'; stepDown: StepDown | null } {
  const stepDown = stepDownOf(outcome);
  if (challenge.warmUp) {
    return { from: challenge.starLevel, to: challenge.starLevel, line: 'warmUp', stepDown };
  }
  const { from, to } = ownStars(challenge, outcome);
  return { from, to, line: to > from ? 'starUp' : 'topLevel', stepDown };
}

/**
 * "Your month" (ended unfinished): the star level stays, or drops after the
 * second miss in a row (StarRatingService `double_failure`). A failed third
 * warm-up steps a category down — said in the same window too.
 */
export function recapWindowStars(
  challenge: { category: string; starLevel: number },
  outcome: StarOutcome | undefined
): { from: number; to: number; line: 'kept' | 'lost'; stepDown: StepDown | null } {
  const { from, to } = ownStars(challenge, outcome);
  return { from, to, line: to < from ? 'lost' : 'kept', stepDown: stepDownOf(outcome) };
}
