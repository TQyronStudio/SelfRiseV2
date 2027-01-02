/**
 * The shelf "Your months" (monthShelf.ts): one crystal a month, lit for a finished one.
 */
import { arrivingMonth } from '../monthArrival';
import { monthShelf, monthYears, type StoredMonth } from '../monthShelf';

jest.mock('@react-native-async-storage/async-storage', () => ({}));

const row = (month: string, status: string, more: Partial<StoredMonth> = {}) =>
  ({
    month,
    status,
    challenge: { id: `${month}-${status}` },
    reached: null,
    xp: null,
    ...more,
  }) as StoredMonth;
const shelf = (rows: StoredMonth[]) =>
  monthShelf(rows, '2026-12').map(item => `${item.month} ${item.state}`);

it('shows the newest month first, whatever the order they come in', () => {
  expect(
    shelf([
      row('2025-12', 'completed'),
      row('2026-12', 'active'),
      row('2026-11', 'failed'),
      row('2026-02', 'expired'),
    ])
  ).toEqual([
    '2026-12 running',
    '2026-11 unfinished',
    '2026-02 unfinished',
    '2025-12 done',
  ]);
});

it('a month with two challenges counts as finished when one of them was', () => {
  const rows = [
    row('2026-11', 'failed'),
    row('2026-11', 'completed', { xp: 1125 }),
  ];
  expect(shelf(rows)).toEqual(['2026-11 done']);
  expect(shelf([...rows].reverse())).toEqual(['2026-11 done']);
  expect(monthShelf(rows, '2026-12')[0]).toMatchObject({
    xp: 1125,
    challenge: { id: '2026-11-completed' },
  });
  // This month finished, and a leftover still open beside it.
  expect(
    shelf([row('2026-12', 'active'), row('2026-12', 'completed')])
  ).toEqual(['2026-12 done']);
});

it('says nothing yet about a past month that is only being closed', () => {
  expect(shelf([row('2026-11', 'active'), row('2026-12', 'active')])).toEqual([
    '2026-12 running',
  ]);
});

it('is empty without any challenge', () => {
  expect(shelf([])).toEqual([]);
});

describe('the room with all of them', () => {
  const room = (rows: StoredMonth[], columns = 3, now = '2027-02') =>
    monthYears(monthShelf(rows, now), now, columns);

  it('has the newest year first and January first in it', () => {
    const [first, second] = room([
      row('2026-11', 'completed'),
      row('2027-02', 'active'),
      row('2026-12', 'failed'),
      row('2027-01', 'completed'),
    ]);
    expect(first).toMatchObject({ year: 2027, lit: 1 });
    expect(first!.months.map(m => m.month)).toEqual(['2027-01', '2027-02']);
    expect(second).toMatchObject({ year: 2026, lit: 1 });
    expect(second!.months.map(m => m.month)).toEqual(['2026-11', '2026-12']);
  });

  it('fills the row that has begun, and only this year', () => {
    const rows = [row('2026-12', 'completed'), row('2027-02', 'active')];
    expect(room(rows).map(year => year.ahead)).toEqual([
      ['2027-03', '2027-04'],
      [],
    ]);
    expect(room(rows, 6)[0]!.ahead).toHaveLength(5);
  });

  it('does not go past December', () => {
    const rows = [row('2026-12', 'active')];
    expect(room(rows, 3, '2026-12')[0]!.ahead).toEqual([]);
  });
});

describe('the stone that arrives', () => {
  const months = monthShelf(
    [
      row('2027-02', 'active'),
      row('2027-01', 'completed'),
      row('2026-12', 'completed'),
    ],
    '2027-02'
  );

  it('is the newest finished one, once', () => {
    expect(arrivingMonth(months, null)).toBe('2027-01');
    expect(arrivingMonth(months, '2026-12')).toBe('2027-01');
    expect(arrivingMonth(months, '2027-01')).toBeNull();
  });

  it('is none when nothing newer was finished', () => {
    expect(arrivingMonth(months, '2027-06')).toBeNull();
    expect(
      arrivingMonth(monthShelf([row('2027-02', 'active')], '2027-02'), null)
    ).toBeNull();
  });
});
