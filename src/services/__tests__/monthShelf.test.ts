/**
 * The shelf "Your months" (monthShelf.ts): one crystal a month, lit for a finished one.
 */
import { monthShelf, type StoredMonth } from '../monthShelf';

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
