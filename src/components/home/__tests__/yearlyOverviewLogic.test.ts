/**
 * The Year view: twelve calendar months (Petr 2027-01-02: 365 shades were chaotic). Guards
 * which months are shown, which of them may be called the best and how high they stand.
 */
import { getDateRange } from '@/src/utils/date';
import {
  bestMonth,
  LEAST_COLUMN,
  monthColumn,
  yearIsOpen,
  yearMonths,
  yearWindow,
} from '../yearlyOverviewLogic';

/** Four habits a day; `done(date)` of them finished. */
const days = (from: string, to: string, done: (date: string) => number) =>
  getDateRange(from, to).map(date => ({
    date,
    scheduled: 4,
    done: done(date),
    bonus: 0,
  }));

describe('yearWindow()', () => {
  it('takes this month and the eleven before it, whole', () => {
    const window = yearWindow(getDateRange('2025-01-10', '2026-11-24'));
    expect(window[0]).toBe('2025-12-01');
    expect(window[window.length - 1]).toBe('2026-11-24');
  });

  it('crosses the new year', () => {
    expect(yearWindow(getDateRange('2025-01-10', '2027-01-02'))[0]).toBe(
      '2026-02-01'
    );
    expect(yearWindow(getDateRange('2025-01-10', '2026-12-31'))[0]).toBe(
      '2026-01-01'
    );
  });

  it('keeps a shorter history whole', () => {
    const range = getDateRange('2026-11-05', '2026-11-24');
    expect(yearWindow(range)).toEqual(range);
    expect(yearWindow([])).toEqual([]);
  });
});

describe('yearIsOpen()', () => {
  it('waits for a day more than "30 days" shows', () => {
    expect(yearIsOpen(getDateRange('2026-12-04', '2027-01-02'))).toBe(false);
    expect(yearIsOpen(getDateRange('2026-12-03', '2027-01-02'))).toBe(true);
  });
});

describe('yearMonths()', () => {
  it('always has twelve; a full year ends with this month', () => {
    const months = yearMonths(days('2026-02-01', '2027-01-02', () => 3));
    expect(months).toHaveLength(12);
    expect(months[0]).toMatchObject({ month: '2026-02', state: 'whole' });
    expect(months[11]).toMatchObject({
      month: '2027-01',
      state: 'running',
      // Four yesterday, and the three of today that are done.
      scheduled: 7,
      done: 6,
      rate: 86,
    });
    expect(months[11]?.elapsed).toBeCloseTo(2 / 31);
  });

  it('starts a newcomer at the first column, the months to come follow', () => {
    const months = yearMonths(days('2026-10-21', '2027-01-02', () => 4));
    expect(months.map(m => m.state)).toEqual([
      'part',
      'whole',
      'whole',
      'running',
      ...Array(8).fill('ahead'),
    ]);
    expect(months[11]?.month).toBe('2027-09');
    expect(months[11]?.rate).toBeNull();
  });
});

describe('the first day of a month', () => {
  const month = (done: number, to = '2027-01-01') =>
    yearMonths(days('2026-10-21', to, date => (date === to ? done : 4))).find(
      m => m.state === 'running'
    );

  it('its plan stands, done or not: never "nothing planned"', () => {
    expect(month(0)).toMatchObject({ scheduled: 4, done: 0, rate: 0 });
    expect(month(1)).toMatchObject({ scheduled: 4, done: 1, rate: 25 });
  });

  it('from the second day on, what is left of today is not missed', () => {
    expect(month(1, '2027-01-02')).toMatchObject({
      scheduled: 5,
      done: 5,
      rate: 100,
    });
  });
});

describe('bestMonth()', () => {
  it('only a whole month wins: two perfect days of January do not', () => {
    const months = yearMonths(
      days('2026-10-21', '2027-01-02', date =>
        date.startsWith('2026-11') ? 3 : date.startsWith('2026-12') ? 2 : 4
      )
    );
    expect(bestMonth(months)?.month).toBe('2026-11');
  });

  it('has nothing to say before there are two whole months', () => {
    expect(
      bestMonth(yearMonths(days('2026-11-20', '2027-01-02', () => 4)))
    ).toBeNull();
  });

  it('names no month of a year in which nothing was done', () => {
    expect(
      bestMonth(yearMonths(days('2026-02-01', '2027-01-02', () => 0)))
    ).toBeNull();
  });

  it('of equal months takes the later one', () => {
    expect(
      bestMonth(yearMonths(days('2026-02-01', '2027-01-02', () => 2)))?.month
    ).toBe('2026-12');
  });
});

describe('monthColumn()', () => {
  const base = {
    month: '2026-11',
    state: 'whole' as const,
    scheduled: 100,
    done: 50,
    bonus: 0,
    rate: 50,
    elapsed: 1,
  };

  it('a past month stands full height, filled by its rate', () => {
    expect(monthColumn(base, 104)).toEqual({ plan: 104, done: 52 });
  });

  it('the running month grows with its days', () => {
    expect(
      monthColumn({ ...base, state: 'running', rate: 100, elapsed: 0.5 }, 104)
    ).toEqual({ plan: 52, done: 52 });
    // Its first days are still seen.
    expect(
      monthColumn({ ...base, state: 'running', rate: 100, elapsed: 0.03 }, 104)
    ).toEqual({ plan: LEAST_COLUMN, done: LEAST_COLUMN });
  });

  it('bonuses never push a column over the top; nothing planned has none', () => {
    expect(monthColumn({ ...base, rate: 130 }, 104).done).toBe(104);
    expect(monthColumn({ ...base, rate: null }, 104)).toEqual({
      plan: 0,
      done: 0,
    });
  });
});
