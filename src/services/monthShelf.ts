/**
 * "Your months" in the Trophy Room: every month with a challenge keeps its crystal, lit when
 * the challenge was finished (technical-guides:Monthly-Challenges.md → "Krystal měsíce").
 * No React and no database here; the rows come from SQLiteChallengeStorage.getMonths.
 */
import type { MonthlyChallenge } from '../types/gamification';

/** One stored challenge and how its month ended. */
export interface StoredMonth {
  /** 'YYYY-MM' */
  month: string;
  /** 'active' | 'completed' | 'failed' | 'expired' */
  status: string;
  challenge: MonthlyChallenge;
  /** The share reached, in percent; null = not recorded (months from old versions). */
  reached: number | null;
  /** What it paid; null = nothing or not recorded. */
  xp: number | null;
}

export interface ShelfMonth {
  month: string;
  challenge: MonthlyChallenge;
  /** done = lit; running = this month, still open; unfinished = without its light, no reproach. */
  state: 'done' | 'running' | 'unfinished';
  reached: number | null;
  xp: number | null;
}

const RANK: Record<ShelfMonth['state'], number> = {
  done: 2,
  running: 1,
  unfinished: 0,
};

/**
 * One crystal a month, the newest first. Before D-9 a month could hold two challenges: the
 * finished one counts. A past month that is still open is just being closed (the start of the
 * app does it), so it says nothing yet.
 */
export function monthShelf(
  rows: readonly StoredMonth[],
  thisMonth: string
): ShelfMonth[] {
  const best = new Map<string, ShelfMonth>();
  for (const { month, status, challenge, reached, xp } of rows) {
    if (status === 'active' && month !== thisMonth) continue;
    const state =
      status === 'completed'
        ? 'done'
        : status === 'active'
          ? 'running'
          : 'unfinished';
    const before = best.get(month);
    if (before && RANK[before.state] >= RANK[state]) continue;
    best.set(month, { month, challenge, state, reached, xp });
  }
  return [...best.values()].sort((a, b) =>
    a.month < b.month ? 1 : a.month > b.month ? -1 : 0
  );
}

/** A year of the room "Your months": its months in order, and those right after them. */
export interface MonthYear {
  year: number;
  months: ShelfMonth[];
  /** 'YYYY-MM' still to come, only as many as fill the last row that has begun. */
  ahead: string[];
  /** Stones that shine. */
  lit: number;
}

/**
 * The room "Your months": the newest year first, in it January first. Months before the first
 * challenge are simply not there: nobody missed them.
 */
export function monthYears(
  months: readonly ShelfMonth[],
  thisMonth: string,
  columns: number
): MonthYear[] {
  const years = new Map<number, ShelfMonth[]>();
  for (const item of months) {
    const year = Number(item.month.slice(0, 4));
    years.set(year, [item, ...(years.get(year) ?? [])]);
  }
  return [...years].map(([year, own]) => {
    const ahead: string[] = [];
    const last = Number(own[own.length - 1]?.month.slice(5, 7));
    if (year === Number(thisMonth.slice(0, 4)))
      for (
        let m = last + 1;
        m <= 12 && (own.length + ahead.length) % columns;
        m++
      )
        ahead.push(`${year}-${String(m).padStart(2, '0')}`);
    return {
      year,
      months: own,
      ahead,
      lit: own.filter(item => item.state === 'done').length,
    };
  });
}
