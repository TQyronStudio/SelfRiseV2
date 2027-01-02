/**
 * The Year view of Home's HabitStatsCard: twelve calendar months, one column each — pure,
 * tested in __tests__/yearlyOverviewLogic.test.ts.
 *
 * Until 2027-01-02 the year was a calendar of 365 shades. On a phone that left about 4 points
 * for a day: noise, no answer and nothing to tap. A month answers what a year is asked:
 * how it went and when it went best. The days stay in "30 days".
 */
import { DateString } from '@/src/types/common';
import {
  daySoFar,
  DayStat,
  totalsOf,
} from '@/src/screens/home/homeChartsLogic';
import { getDaysInMonth } from '@/src/utils/date';

export const YEAR_MONTHS = 12;
/** With fewer days of data the year would hold what "30 days" already shows. */
export const YEAR_OPENS_AFTER = 31;
/** The lowest a begun month stands, so that its first days are seen at all. */
export const LEAST_COLUMN = 6;

export interface YearMonth extends DayStat {
  /** 'YYYY-MM' */
  month: string;
  /** whole = all its days are in the data; part = the user came during it; running = this month. */
  state: 'whole' | 'part' | 'running' | 'ahead';
  /** Percent of what was planned, bonuses included; null = nothing was planned. */
  rate: number | null;
  /** How much of the month has passed, 0–1. */
  elapsed: number;
}

const monthOf = (date: DateString) => date.slice(0, 7);

/** 'YYYY-MM' moved by `by` months. */
function shiftMonth(month: string, by: number): string {
  const index =
    Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + by;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

export function yearIsOpen(dataRange: readonly DateString[]): boolean {
  return dataRange.length >= YEAR_OPENS_AFTER;
}

/** The days of this month and the eleven before it, from an ascending range that ends today. */
export function yearWindow(dataRangeAscending: DateString[]): DateString[] {
  const last = dataRangeAscending[dataRangeAscending.length - 1];
  if (!last) return [];
  const first = shiftMonth(monthOf(last), 1 - YEAR_MONTHS);
  return dataRangeAscending.filter(date => monthOf(date) >= first);
}

/**
 * Twelve months from the days of yearWindow (ascending, the last one is today, each with its
 * whole plan). Who has been here for less than a year starts at the first column; the months
 * to come follow. What is left of today is not missed yet (daySoFar) — but on the first of a
 * month today is all there is, and its plan stands: otherwise a morning read "Nothing planned".
 */
export function yearMonths(
  days: readonly (DayStat & { date: DateString })[]
): YearMonth[] {
  const first = days[0];
  const today = days[days.length - 1];
  if (!first || !today) return [];
  const thisMonth = monthOf(today.date);
  return Array.from({ length: YEAR_MONTHS }, (_, i) => {
    const month = shiftMonth(monthOf(first.date), i);
    const own = days.filter(d => monthOf(d.date) === month);
    const inMonth = own.some(d => d !== today && d.scheduled > 0)
      ? own.map(d => (d === today ? daySoFar(d) : d))
      : own;
    const size = getDaysInMonth(`${month}-01`);
    const state =
      month > thisMonth
        ? 'ahead'
        : month === thisMonth
          ? 'running'
          : inMonth.length === size
            ? 'whole'
            : 'part';
    return {
      month,
      state,
      ...totalsOf(inMonth),
      elapsed:
        state === 'ahead'
          ? 0
          : state === 'running'
            ? Number(today.date.slice(8)) / size
            : 1,
    };
  });
}

/**
 * The month with the best rate. Only whole months compete (two days in January read as
 * 100 %), and only when there are two to compare; of equals the later one.
 */
export function bestMonth(months: readonly YearMonth[]): YearMonth | null {
  const whole = months.filter(m => m.state === 'whole' && m.rate !== null);
  if (whole.length < 2) return null;
  const best = whole.reduce((a, b) => ((b.rate ?? 0) >= (a.rate ?? 0) ? b : a));
  return best.rate ? best : null;
}

/**
 * A month's column: what was planned stands as high as the month has gone, what was done fills
 * it. So the running month grows through its days, as today's bar grows through the day.
 */
export function monthColumn(
  month: YearMonth,
  plot: number
): { plan: number; done: number } {
  if (month.rate === null) return { plan: 0, done: 0 };
  const plan = Math.max(LEAST_COLUMN, plot * month.elapsed);
  return { plan, done: plan * Math.min(1, month.rate / 100) };
}
