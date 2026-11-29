import { GoalStatus } from '@/src/types/goal';
import { paceOf } from '@/src/utils/goalCalculations';
import {
  axisLabels,
  chartDomain,
  entryAmount,
  goalSeries,
  milestoneRows,
  projectionEnd,
} from '../goalDetailLogic';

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
  });
});

describe('a measure goal (E16)', () => {
  it('starts at its start value and goes down with its readings', () => {
    const g = goal({ kind: 'measure', startValue: 84.6, targetValue: 78 });
    const s = goalSeries(g, [entry('a', '2026-11-05', 81.3, 'set', 1), entry('b', '2026-11-09', 79, 'set', 2)]);
    expect(s.map(p => p.value)).toEqual([84.6, 81.3, 79]);
    const rows = milestoneRows(g, s);
    expect(rows.map(r => r.reachedOn)).toEqual(['2026-11-05', '2026-11-05', '2026-11-09', null]); // 79 kg = 85 % of the way
    expect(rows[1]!.at).toBeCloseTo(81.3);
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

describe('the chart does not run away with a far finish', () => {
  it('reaches a finish close after the deadline, cuts a far one', () => {
    const g = goal({ targetValue: 100, startDate: '2026-11-01', targetDate: '2026-12-31' });
    const s = goalSeries(g, [entry('a', '2026-11-02', 1, 'add', 1)]);
    const pace = { ...paceOf(g, '2026-11-29'), projected: '2030-01-01' as never };
    const d = chartDomain(g, s, pace, '2026-11-29');
    // 60 days to the deadline → at most half again (30 days) beyond it
    expect(d.end).toBe('2027-01-30');
    const near = { ...pace, projected: '2027-01-10' as never };
    expect(chartDomain(g, s, near, '2026-11-29').end).toBe('2027-01-10');
  });
  it('the dotted line ends at the edge, at the value it reaches there', () => {
    const tip = projectionEnd(20, 100, '2026-12-01', '2027-03-01', '2027-01-15');
    expect(tip.date).toBe('2027-01-15');
    expect(tip.value).toBeGreaterThan(20);
    expect(tip.value).toBeLessThan(100);
    expect(projectionEnd(20, 100, '2026-12-01', '2027-01-01', '2027-01-15')).toEqual({ date: '2027-01-01', value: 100 });
  });
});

describe('axisLabels', () => {
  it('one label per date: a goal started today has a single "today"', () => {
    const labels = axisLabels(
      [{ date: '2026-11-29', x: 6 }, { date: '2026-11-29', x: 6 }, { date: '2027-02-28', x: 300 }],
      '2026-11-29',
      320,
      56
    );
    expect(labels.map(l => l.date)).toEqual(['2026-11-29', '2027-02-28']);
    expect(labels[1]!.left).toBe(320 - 56);
  });
  it('a passed deadline sits at its own place; clashing labels give way to today', () => {
    const labels = axisLabels(
      [{ date: '2026-09-01', x: 6 }, { date: '2026-11-29', x: 300 }, { date: '2026-11-20', x: 280 }],
      '2026-11-29',
      320,
      56
    );
    expect(labels.map(l => l.date)).toEqual(['2026-09-01', '2026-11-29']);
    expect(labels[0]!.left).toBe(0);
  });
});

describe('a measure goal’s chart (E16)', () => {
  it('the axis hugs its values — 84.6 → 78 kg is not drawn from 0', () => {
    const g = goal({ kind: 'measure', startValue: 84.6, targetValue: 78 });
    const s = goalSeries(g, [entry('a', '2026-11-05', 84.3, 'set', 1)]);
    const d = chartDomain(g, s, paceOf(g, '2026-11-29'), '2026-11-29');
    expect(d.bottom).toBeGreaterThan(70);
    expect(d.bottom).toBeLessThan(78);
    expect(d.top).toBeGreaterThan(84.6);
  });
  it('a count goal keeps 0 at the bottom', () => {
    const g = goal();
    expect(chartDomain(g, goalSeries(g, []), paceOf(g, '2026-11-29'), '2026-11-29').bottom).toBe(0);
  });
});
