/**
 * The rules of a goal's detail (migration E15b, from the Design Lab's
 * GoalDetailConcept) — pure, tested in __tests__/goalDetailLogic.test.ts.
 * The pace is goalCalculations.paceOf (one rule with the card, P37); this file
 * only reads it.
 */
import { DateString } from '@/src/types/common';
import { addDays, daysBetween } from '@/src/utils/date';
import { Goal, GoalProgress } from '@/src/types/goal';
import { fractionOf, goalDate, goalStartValue, Pace, replayGoalValues } from '@/src/utils/goalCalculations';
import { GOAL_MILESTONES } from './goalsPageLogic';

export interface SeriesPoint {
  date: DateString;
  value: number;
}

/**
 * The goal's value after each entry, from its start (0, or a measure goal's
 * start value) — the storage's own replay (goalCalculations.replayGoalValues),
 * so the chart can never disagree with the stored value.
 */
export function goalSeries(goal: Goal, entries: GoalProgress[]): SeriesPoint[] {
  const start = goalDate(goal.startDate) ?? goalDate(entries[0]?.date) ?? ('1970-01-01' as DateString);
  return [
    { date: start, value: goalStartValue(goal) },
    ...replayGoalValues(goal, entries).map(({ entry, value }) => ({ date: entry.date as DateString, value })),
  ];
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
      at: goalStartValue(goal) + ((goal.targetValue - goalStartValue(goal)) * percent) / 100,
      reachedOn: hit ? hit.date : null,
    };
  });
}

export interface ChartDomain {
  start: DateString;
  end: DateString;
  /** The top of the value axis. */
  top: number;
  /**
   * The bottom of the value axis: 0 for a count goal; for a measure goal just
   * under its lowest value — 84.6 → 78 kg drawn from 0 would be a flat line.
   */
  bottom: number;
}

/** How far past the deadline (or today) the chart may reach for the projected finish. */
const PROJECTION_ROOM = 0.5;
const PROJECTION_ROOM_MIN_DAYS = 14;

/**
 * From the start to the latest of deadline, today and completion — and on to the
 * projected finish only while it stays close (half the span again, at least two
 * weeks). A far finish would shrink the plan and your line to a dot; the dotted
 * line is then cut at the edge instead.
 */
export function chartDomain(
  goal: Goal,
  series: SeriesPoint[],
  pace: Pace,
  today: DateString
): ChartDomain {
  const start = series[0]?.date ?? today;
  const base = [goalDate(goal.targetDate), today, goalDate(goal.completedDate)]
    .filter((d): d is DateString => !!d)
    .reduce((a, b) => (b > a ? b : a), today);
  const room = Math.max(PROJECTION_ROOM_MIN_DAYS, Math.ceil(daysBetween(start, base) * PROJECTION_ROOM));
  const limit = addDays(base, room) as DateString;
  const end = pace.projected && pace.projected > base ? (pace.projected < limit ? pace.projected : limit) : base;
  const values = [goal.targetValue, goalStartValue(goal), ...series.map(p => p.value)];
  const highest = Math.max(...values);
  const lowest = Math.min(...values);
  const measure = goal.kind === 'measure';
  const pad = (highest - lowest) * 0.08 || 1;
  return {
    start,
    end: end > start ? end : (addDays(start, 1) as DateString),
    top: measure ? highest + pad : highest * 1.08 || 1,
    bottom: measure ? Math.max(0, lowest - pad) : 0,
  };
}

/**
 * The dotted line to the projected finish, cut where the chart ends: the value it
 * reaches on `end` (straight from today's value to the target on `projected`).
 */
export function projectionEnd(
  current: number,
  target: number,
  today: DateString,
  projected: DateString,
  end: DateString
): { date: DateString; value: number } {
  if (projected <= end) return { date: projected, value: target };
  const share = daysBetween(today, end) / Math.max(1, daysBetween(today, projected));
  return { date: end, value: current + (target - current) * Math.max(0, share) };
}

/**
 * Date labels under the chart: one per date, placed at its own x (clamped to the
 * chart), never on top of each other — today wins a clash, then the earlier date.
 */
export function axisLabels(
  items: { date: DateString; x: number }[],
  today: DateString,
  width: number,
  labelWidth: number
): { date: DateString; left: number }[] {
  const unique = items.filter((it, i) => items.findIndex(o => o.date === it.date) === i);
  const placed = unique.map(it => ({
    date: it.date,
    left: Math.min(Math.max(0, it.x - labelWidth / 2), Math.max(0, width - labelWidth)),
  }));
  const order = [...placed].sort((a, b) => (a.date === today ? -1 : b.date === today ? 1 : a.date < b.date ? -1 : 1));
  const kept: { date: DateString; left: number }[] = [];
  for (const label of order) {
    if (kept.every(k => Math.abs(k.left - label.left) >= labelWidth + 4)) kept.push(label);
  }
  return kept.sort((a, b) => a.left - b.left);
}

/** "+5 km", "−2 km", "= 40 km" — an entry as its history row names it. */
export function entryAmount(entry: GoalProgress): { sign: '+' | '−' | '='; value: number } {
  return {
    sign: entry.progressType === 'subtract' ? '−' : entry.progressType === 'set' ? '=' : '+',
    value: entry.value,
  };
}
