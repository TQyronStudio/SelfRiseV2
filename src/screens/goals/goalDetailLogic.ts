/**
 * The rules of a goal's detail (migration E15b, from the Design Lab's
 * GoalDetailConcept) — pure, tested in __tests__/goalDetailLogic.test.ts.
 * The pace is goalCalculations.paceOf (one rule with the card, P37); this file
 * only reads it.
 */
import { DateString } from '@/src/types/common';
import { Goal, GoalProgress } from '@/src/types/goal';
import { goalDate, Pace, fractionOf } from '@/src/utils/goalCalculations';
import { GOAL_MILESTONES } from './goalsPageLogic';

export interface SeriesPoint {
  date: DateString;
  value: number;
}

const createdMs = (p: GoalProgress) => new Date(p.createdAt).getTime();

/** Entries oldest first: by date, then by when they were written (as the storage replays them). */
export function entriesInOrder(entries: GoalProgress[]): GoalProgress[] {
  return [...entries].sort((a, b) =>
    a.date === b.date ? createdMs(a) - createdMs(b) : a.date < b.date ? -1 : 1
  );
}

/**
 * The goal's value after each entry, from its start: add / subtract (never
 * below 0) / set — the same replay as the storage's recalculateGoalValue.
 */
export function goalSeries(goal: Goal, entries: GoalProgress[]): SeriesPoint[] {
  const start = goalDate(goal.startDate) ?? goalDate(entries[0]?.date) ?? ('1970-01-01' as DateString);
  const points: SeriesPoint[] = [{ date: start, value: 0 }];
  let value = 0;
  for (const e of entriesInOrder(entries)) {
    if (e.progressType === 'set') value = e.value;
    else if (e.progressType === 'subtract') value = Math.max(0, value - e.value);
    else value = value + e.value;
    points.push({ date: e.date, value });
  }
  return points;
}

export interface MilestoneRow {
  percent: number;
  /** The value that reaches it. */
  at: number;
  /** The first day the series reached it; null = not yet. */
  reachedOn: DateString | null;
}

/** 25 / 50 / 75 / 100 % — with the day each was first reached. */
export function milestoneRows(goal: Goal, series: SeriesPoint[]): MilestoneRow[] {
  return [...GOAL_MILESTONES, 100].map(percent => {
    const hit = series.find(p => fractionOf(goal, p.value) * 100 >= percent);
    return {
      percent,
      at: (goal.targetValue * percent) / 100,
      reachedOn: hit ? hit.date : null,
    };
  });
}

export interface ChartDomain {
  start: DateString;
  end: DateString;
  /** The top of the value axis (the bottom is 0). */
  top: number;
}

/** From the start to the latest of: deadline, projected finish, today, completion. */
export function chartDomain(
  goal: Goal,
  series: SeriesPoint[],
  pace: Pace,
  today: DateString
): ChartDomain {
  const start = series[0]?.date ?? today;
  const candidates = [goalDate(goal.targetDate), pace.projected, today, goalDate(goal.completedDate)]
    .filter((d): d is DateString => !!d);
  const end = candidates.reduce((a, b) => (b > a ? b : a), today);
  const highest = Math.max(goal.targetValue, ...series.map(p => p.value));
  return { start, end: end > start ? end : today, top: highest * 1.08 || 1 };
}

/** "+5 km", "−2 km", "= 40 km" — an entry as its history row names it. */
export function entryAmount(entry: GoalProgress): { sign: '+' | '−' | '='; value: number } {
  return {
    sign: entry.progressType === 'subtract' ? '−' : entry.progressType === 'set' ? '=' : '+',
    value: entry.value,
  };
}
