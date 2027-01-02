/**
 * Home's habit statistics, the Year (technical-guides:Home.md → "Statistiky návyků"): offered
 * only when it can say more than "30 days", and a tap on a month says that month's numbers.
 */
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { getDateRange as mockRange } from '@/src/utils/date';
import { HabitStatsCard } from '../HabitStatsCard';

// The global setup replaces react-native with a few stubs; this test renders.
jest.unmock('react-native');
jest.mock('@/src/contexts/ThemeContext', () => {
  const { designThemes } = jest.requireActual('@/src/design/tokens');
  return { useDesign: () => designThemes.light };
});
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('@/src/hooks/useToday', () => ({ useToday: () => mockToday }));
jest.mock('@/src/hooks/useI18n', () => {
  const en = jest.requireActual('@/src/locales/en').default;
  return {
    useI18n: () => ({
      t: (key: string, vars: Record<string, unknown> = {}) => {
        const at = (path: string) =>
          path.split('.').reduce((o: any, k: string) => o?.[k], en);
        const text =
          at(key) ?? at(`${key}_${vars.count === 1 ? 'one' : 'other'}`);
        return String(text).replace(/{{(\w+)}}/g, (_, k) => String(vars[k]));
      },
    }),
  };
});
jest.mock('@/src/components/ui', () => {
  const { Text, View } = jest.requireActual('react-native');
  return {
    AppText: Text,
    Surface: View,
    Divider: View,
    TextProbe: () => null,
    typeStyle: () => ({}),
  };
});

/** One habit for every day; November is the best whole month. */
let mockFrom = '2026-10-21';
let mockToday = '2027-01-02';
/** Today still has everything ahead. */
let mockMorning = false;
const mockMissed = (date: string) =>
  date.startsWith('2026-12') && Number(date.slice(8)) > 25;
jest.mock('@/src/hooks/useHabitsData', () => ({
  useHabitsData: () => {
    const habit = {
      id: 'h',
      scheduledDays: [
        'monday',
        'tuesday',
        'wednesday',
        'thursday',
        'friday',
        'saturday',
        'sunday',
      ],
      createdAt: new Date('2026-01-01'),
    };
    return {
      habits: [habit],
      getHabitsByDate: (date: string) => [
        {
          ...habit,
          isCompleted:
            !mockMissed(date) && !(mockMorning && date === mockToday),
          completion: { isBonus: date === '2026-11-30' },
        },
      ],
      getRelevantDatesForHabit: (_: unknown, dates: string[]) =>
        dates.filter(d => d >= mockFrom),
      getDataDateRange: () => mockRange(mockFrom, mockToday),
    };
  },
}));

beforeEach(() => {
  mockFrom = '2026-10-21';
  mockToday = '2027-01-02';
  mockMorning = false;
});

it('the Year is not offered before there are 31 days of data', () => {
  mockFrom = '2026-12-04';
  const early = render(<HabitStatsCard />);
  expect(early.getByText('30 days')).toBeTruthy();
  expect(early.queryByText('Year')).toBeNull();
  early.unmount();

  mockFrom = '2026-12-03';
  expect(render(<HabitStatsCard />).getByText('Year')).toBeTruthy();
});

it('names the best whole month and starts at the running one', () => {
  const card = render(<HabitStatsCard />);
  fireEvent.press(card.getByText('Year'));
  card.getByText('Best month: November');
  card.getByText('January so far');
  card.getByText('2 of 2');
  card.getByText('Active days');
});

it('a tapped month says its own numbers; a month to come says nothing', () => {
  const card = render(<HabitStatsCard />);
  fireEvent.press(card.getByText('Year'));
  fireEvent.press(card.getByTestId('year-2026-12'));
  card.getByText('December 2026');
  card.getByText('25 of 31');
  card.getByText('81%');
  fireEvent.press(
    card.getByTestId('year-2027-02', { includeHiddenElements: true })
  );
  card.getByText('December 2026');
});

it('a newcomer without two whole months reads since when', () => {
  mockFrom = '2026-11-20';
  const card = render(<HabitStatsCard />);
  fireEvent.press(card.getByText('Year'));
  card.getByText('Since November 20, 2026');
});

it('data cleared under an open Year leaves the 30 days, not an empty year', () => {
  const card = render(<HabitStatsCard />);
  fireEvent.press(card.getByText('Year'));
  mockFrom = '2026-12-20';
  card.rerender(<HabitStatsCard />);
  expect(card.queryByText('January so far')).toBeNull();
  card.getByText('Today');
});

it('on the first morning of a month its plan stands, without a "0 %"', () => {
  mockToday = '2027-01-01';
  mockMorning = true;
  const card = render(<HabitStatsCard />);
  fireEvent.press(card.getByText('Year'));
  card.getByText('January so far');
  card.getByText('0 of 1');
  expect(card.queryByText('0%')).toBeNull();
  expect(card.queryByText('Nothing planned')).toBeNull();
});

it('a screen reader gets every month as a button, without those to come', () => {
  const card = render(<HabitStatsCard />);
  fireEvent.press(card.getByText('Year'));
  const months = card.getAllByRole('button');
  expect(months.map(m => m.props.accessibilityLabel)).toEqual([
    'October 2026, 11 of 11, 100%',
    'November 2026, 30 of 30, 100%',
    'December 2026, 25 of 31, 81%',
    'January so far, 2 of 2, 100%',
  ]);
  // Nothing above them may swallow them into one element (iOS does that).
  for (let up = months[0]?.parent; up; up = up.parent)
    if (up.props.testID !== 'year-2026-10')
      expect(up.props.accessible).toBeFalsy();
  // iOS and Android each have their own way to hide.
  const ahead = card.getByTestId('year-2027-02', {
    includeHiddenElements: true,
  });
  expect(ahead.props.accessibilityElementsHidden).toBe(true);
  expect(ahead.props.importantForAccessibility).toBe('no-hide-descendants');
  card.getByLabelText(/^Your habits, Year: 92%. Completed 68 of 74.*Best month: November\.$/);
});

it('the months add up to "Completed": both count the bonuses', () => {
  const card = render(<HabitStatsCard />);
  fireEvent.press(card.getByText('Year'));
  card.getByText('68 of 74'); // 11 + 30 (one of them a bonus) + 25 + 2
});
