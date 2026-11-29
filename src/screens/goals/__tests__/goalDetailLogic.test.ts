import { GoalStatus } from '@/src/types/goal';
import { paceOf } from '@/src/utils/goalCalculations';
import { chartDomain, entriesInOrder, entryAmount, goalSeries, milestoneRows } from '../goalDetailLogic';

const goal = (over: Record<string, unknown> = {}) =>
  ({
    id: 'g',
    title: 'Run',
    unit: 'km',
    targetValue: 100,
    currentValue: 0,
    status: GoalStatus.ACTIVE,
    category: 'health',
    startDate: '2026-11-01',
    targetDate: '2027-01-30',
    order: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...over,
  }) as never;

const entry = (id: string, date: string, value: number, type: 'add' | 'subtract' | 'set', at: number) =>
  ({ id, goalId: 'g', date, value, note: '', progressType: type, createdAt: new Date(at), updatedAt: new Date(at) }) as never;

describe('goalSeries — the storage’s replay', () => {
  it('add, subtract (never below 0) and set, from the start', () => {
    const s = goalSeries(goal(), [
      entry('a', '2026-11-02', 30, 'add', 1),
      entry('b', '2026-11-03', 50, 'subtract', 2),
      entry('c', '2026-11-04', 40, 'set', 3),
      entry('d', '2026-11-05', 5, 'add', 4),
    ]);
    expect(s.map(p => p.value)).toEqual([0, 30, 0, 40, 45]);
    expect(s[0]!.date).toBe('2026-11-01');
  });
  it('one day’s entries in the order they were written (“+5, then =10” is 10)', () => {
    const s = goalSeries(goal(), [
      entry('late', '2026-11-02', 10, 'set', 2),
      entry('early', '2026-11-02', 5, 'add', 1),
    ]);
    expect(s[s.length - 1]!.value).toBe(10);
    expect(entriesInOrder([entry('x', '2026-11-03', 1, 'add', 9), entry('y', '2026-11-02', 1, 'add', 1)]).map(
      (e: { id: string }) => e.id
    )).toEqual(['y', 'x']);
  });
});

describe('milestoneRows', () => {
  it('the first day each milestone was reached; not yet = null', () => {
    const g = goal();
    const rows = milestoneRows(g, goalSeries(g, [
      entry('a', '2026-11-05', 30, 'add', 1),
      entry('b', '2026-11-09', 30, 'add', 2),
    ]));
    expect(rows.map(r => [r.percent, r.reachedOn])).toEqual([
      [25, '2026-11-05'],
      [50, '2026-11-09'],
      [75, null],
      [100, null],
    ]);
    expect(rows[2]!.at).toBe(75);
  });
});

describe('chartDomain', () => {
  it('runs to the latest of deadline, projection and today; the top leaves room', () => {
    const g = goal();
    const s = goalSeries(g, [entry('a', '2026-11-10', 20, 'add', 1)]);
    const d = chartDomain(g, s, paceOf(g, '2026-11-29'), '2026-11-29');
    expect(d.start).toBe('2026-11-01');
    expect(d.end >= '2027-01-30').toBe(true);
    expect(d.top).toBeCloseTo(108);
  });
});

describe('entryAmount', () => {
  it('names add, subtract and set', () => {
    expect(entryAmount(entry('a', '2026-11-10', 5, 'add', 1)).sign).toBe('+');
    expect(entryAmount(entry('a', '2026-11-10', 5, 'subtract', 1)).sign).toBe('−');
    expect(entryAmount(entry('a', '2026-11-10', 5, 'set', 1)).sign).toBe('=');
  });
});
