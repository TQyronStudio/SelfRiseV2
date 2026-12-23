/**
 * Monthly challenge measures that are read from what the user really did (E32,
 * audit 2026-12-20) — pure functions, no storage, so they can be tested.
 *
 * Why: the tracker used to count some requirements with in-memory "day guards"
 * (+1 on the first event of a day, −1 on an undo). Every undo then guessed:
 * unchecking ONE habit released the whole Streak Builder day although other
 * habits stayed done, a mis-tapped habit lost its Variety slot, an undo + redo
 * on the first day of a run broke the next day, deleting another goal's entry
 * took a Progress Champion day. MonthlyProgressTracker now reads these values
 * from the stored facts (completions, entries, goal logs) and these functions
 * turn the facts into the number — an undo can never be guessed wrong again.
 *
 * technical-guides:Monthly-Challenges.md → "Hodnoty ze skutečných dat (E32)".
 */
import { CHALLENGE_EXCLUDED_XP_SOURCES, DEEP_ENTRY_LENGTH } from '../constants/gamification';
import { XPSourceType } from '../types/gamification';
import { DateString } from '../types/common';
import { addDays, formatDateToString, parseDate } from '../utils/date';

// ---------------------------------------------------------------------------
// The challenge's own days
// ---------------------------------------------------------------------------

/**
 * The first day the challenge counts: its month's first day, or the day it was
 * made when that is later (a challenge appears on the first app start of days
 * 1–10, a late starter's warm-up even later). Activity before it was never
 * part of the challenge.
 */
export function challengeFrom(startDate: DateString, createdAt: Date | string | number | undefined): DateString {
  if (createdAt === undefined || createdAt === null) return startDate;
  const created = createdAt instanceof Date ? createdAt : new Date(createdAt);
  if (isNaN(created.getTime())) return startDate;
  const createdDay = formatDateToString(created);
  return createdDay > startDate ? createdDay : startDate;
}

/** Days from `from` through `end`, both included (0 when `from` is after `end`). */
export function daysBetweenInclusive(from: DateString, end: DateString): number {
  const ms = parseDate(end).getTime() - parseDate(from).getTime();
  return Math.max(0, Math.round(ms / 86_400_000) + 1);
}

// ---------------------------------------------------------------------------
// Runs of days (Streak Builder, Consistency Writer)
// ---------------------------------------------------------------------------

/**
 * The run of qualifying days that is still alive today: it ends today, or —
 * while today has nothing yet — yesterday. A missed day before that breaks it.
 * Days before `from` never count (the challenge did not exist).
 */
export function currentRun(qualifying: ReadonlySet<string>, from: DateString, today: DateString): number {
  let day: DateString = qualifying.has(today) ? today : (addDays(today, -1) as DateString);
  let run = 0;
  while (day >= from && qualifying.has(day)) {
    run += 1;
    day = addDays(day, -1) as DateString;
  }
  return run;
}

// ---------------------------------------------------------------------------
// Variety Champion
// ---------------------------------------------------------------------------

/** Monday of the date's week ('YYYY-MM-DD'). */
export function mondayOf(date: DateString): DateString {
  const d = parseDate(date);
  const day = d.getDay(); // 0 = Sunday
  return addDays(date, -(day === 0 ? 6 : day - 1)) as DateString;
}

/**
 * Different habits done per Monday week, summed over the weeks. A habit done
 * twice in a week counts once; the same habit in the next week counts again.
 */
export function weeklyVariety(completions: readonly { habitId: string; date: DateString }[]): number {
  const weeks = new Map<string, Set<string>>();
  for (const c of completions) {
    const week = mondayOf(c.date);
    const set = weeks.get(week) ?? new Set<string>();
    set.add(c.habitId);
    weeks.set(week, set);
  }
  let sum = 0;
  for (const set of weeks.values()) sum += set.size;
  return sum;
}

// ---------------------------------------------------------------------------
// Journal
// ---------------------------------------------------------------------------

export interface EntryFact {
  date: DateString;
  length: number;
  /** Position within the day (the entry's number); the first three of a day are its regular entries. */
  order: number;
}

/** Reflection Expert: of each day's first three entries, the ones with 33+ characters. */
export const QUALITY_ENTRY_LENGTH = 33;

export function qualityEntries(entries: readonly EntryFact[]): number {
  const byDay = new Map<string, EntryFact[]>();
  for (const e of entries) {
    const list = byDay.get(e.date) ?? [];
    list.push(e);
    byDay.set(e.date, list);
  }
  let count = 0;
  for (const list of byDay.values()) {
    list.sort((a, b) => a.order - b.order);
    count += list.slice(0, 3).filter(e => e.length >= QUALITY_ENTRY_LENGTH).length;
  }
  return count;
}

/**
 * Depth Explorer: entries at least `minLength` characters long, at most
 * `perDay` of them a day.
 */
export function deepEntries(entries: readonly EntryFact[], minLength: number, perDay: number): number {
  const byDay = new Map<string, number>();
  for (const e of entries) {
    if (e.length < minLength) continue;
    byDay.set(e.date, (byDay.get(e.date) ?? 0) + 1);
  }
  let count = 0;
  for (const n of byDay.values()) count += Math.min(perDay, n);
  return count;
}

/**
 * Depth Explorer's length bar: the user's own average entry length × the star
 * step, rounded to 5, never under MIN or over MAX (a short writer is asked for
 * a little more, an essayist is not asked for a novel). No average → FALLBACK.
 */
export function deepEntryMinLength(avgEntryLength: number, multiplier: number): number {
  const base = avgEntryLength > 0 ? avgEntryLength * multiplier : DEEP_ENTRY_LENGTH.FALLBACK;
  const rounded = Math.round(base / 5) * 5;
  return Math.min(DEEP_ENTRY_LENGTH.MAX, Math.max(DEEP_ENTRY_LENGTH.MIN, rounded));
}

// ---------------------------------------------------------------------------
// XP: what counts as earned, and the balance between areas
// ---------------------------------------------------------------------------

export interface XPFact {
  amount: number;
  source: XPSourceType | string;
}

const isExcluded = (source: XPSourceType | string) =>
  (CHALLENGE_EXCLUDED_XP_SOURCES as readonly string[]).includes(source);

/**
 * XP the user earned by doing things — net (an undo takes its XP back), never
 * below 0, without rewards for having earned (CHALLENGE_EXCLUDED_XP_SOURCES).
 */
export function earnedXP(transactions: readonly XPFact[]): number {
  const sum = transactions.reduce((s, t) => (isExcluded(t.source) ? s : s + t.amount), 0);
  return Math.max(0, sum);
}

export type BalanceArea = 'habits' | 'journal' | 'goals';

export function balanceAreaOf(source: XPSourceType | string): BalanceArea | null {
  switch (source) {
    case XPSourceType.HABIT_COMPLETION:
    case XPSourceType.HABIT_BONUS:
    case XPSourceType.HABIT_STREAK_MILESTONE:
      return 'habits';
    case XPSourceType.JOURNAL_ENTRY:
    case XPSourceType.JOURNAL_BONUS:
    case XPSourceType.JOURNAL_BONUS_MILESTONE:
    case XPSourceType.JOURNAL_STREAK_MILESTONE:
      return 'journal';
    case XPSourceType.GOAL_PROGRESS:
    case XPSourceType.GOAL_COMPLETION:
    case XPSourceType.GOAL_MILESTONE:
      return 'goals';
    default:
      return null;
  }
}

/** Net XP per area (an undo subtracts, an area never goes below 0). */
export function xpByArea(transactions: readonly XPFact[]): Record<BalanceArea, number> {
  const areas: Record<BalanceArea, number> = { habits: 0, journal: 0, goals: 0 };
  for (const t of transactions) {
    const area = balanceAreaOf(t.source);
    if (area) areas[area] += t.amount;
  }
  for (const key of Object.keys(areas) as BalanceArea[]) areas[key] = Math.max(0, areas[key]);
  return areas;
}

/**
 * Balance score 0..1 from the biggest area's share: ≤ 50 % = 1.0, 60 % = 0.75,
 * 100 % = 0. Nothing earned yet = 0 (there is nothing balanced about nothing).
 * The same scale for the tracker and the baseline (they used to differ).
 */
export function balanceScore(areas: Record<BalanceArea, number>): number {
  const total = areas.habits + areas.journal + areas.goals;
  if (total <= 0) return 0;
  const maxShare = Math.max(areas.habits, areas.journal, areas.goals) / total;
  let score: number;
  if (maxShare <= 0.5) score = 1;
  else if (maxShare <= 0.6) score = 1 - (maxShare - 0.5) * 2.5;
  else score = 0.75 - (maxShare - 0.6) * 1.875;
  return Math.round(Math.max(0, Math.min(1, score)) * 1000) / 1000;
}

/**
 * Active days of the challenge so far — days with XP earned, from the day it
 * counts from through today. The balance score waits for BALANCE_MIN_ACTIVE_DAYS
 * of them (R3, E32): from one or two days a share says nothing — one habit on
 * day 1 was "perfectly unbalanced", one of each "perfectly balanced".
 */
export function activeDaysSince(
  snapshots: readonly { date: string; xpEarnedToday?: number }[],
  from: DateString,
  today: DateString
): number {
  return snapshots.filter(s => s.date >= from && s.date <= today && (s.xpEarnedToday || 0) > 0).length;
}

// ---------------------------------------------------------------------------
// A day's features (Triple Master, Perfect Month)
// ---------------------------------------------------------------------------

/**
 * What a day's XP says the user did — counted NET per transaction: an undo
 * (a negative transaction) cancels the action it takes back. The old count
 * took the undo itself as activity: check + uncheck a habit = "habits done".
 */
export function dayFeatures(transactions: readonly XPFact[]): {
  habits: number;
  journal: number;
  goals: number;
} {
  let habits = 0;
  let journal = 0;
  let goals = 0;
  for (const t of transactions) {
    const step = t.amount > 0 ? 1 : t.amount < 0 ? -1 : 0;
    if (t.source === XPSourceType.HABIT_COMPLETION || t.source === XPSourceType.HABIT_BONUS) habits += step;
    else if (t.source === XPSourceType.JOURNAL_ENTRY) journal += step;
    else if (t.source === XPSourceType.GOAL_PROGRESS || t.source === XPSourceType.GOAL_COMPLETION) goals += step;
  }
  return { habits: Math.max(0, habits), journal: Math.max(0, journal), goals: Math.max(0, goals) };
}
