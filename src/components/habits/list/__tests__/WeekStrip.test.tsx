/**
 * The week with today open in it (WeekStrip.tsx): a piece per planned habit in its colour, the
 * count inside, and a ring that closes with the last one.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { WeekDay, WeekStrip } from '../WeekStrip';
import {
  CLOSES_AFTER_MS,
  CLOSES_MS,
  type DayPiece,
  RING_CLOSED_MS,
} from '../weekStripLogic';

jest.unmock('react-native');
interface MockFill {
  to: number;
  ms: number;
  wait: number;
}
const mockValues: { sets: MockFill[] }[] = [];
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  return {
    Easing: { out: () => undefined, cubic: undefined },
    withTiming: (to: number, { duration }: { duration: number }) => ({
      to,
      ms: duration,
      wait: 0,
    }),
    withDelay: (wait: number, fill: MockFill) => ({ ...fill, wait }),
    useDerivedValue: () => ({}),
    useSharedValue: (first: unknown) => {
      const ref = useRef(null);
      if (!ref.current) {
        const sets: MockFill[] = [];
        mockValues.push({ sets });
        ref.current = {
          first,
          set value(fill: MockFill) {
            sets.push(fill);
          },
        };
      }
      return ref.current;
    },
  };
});
jest.mock('@shopify/react-native-skia', () => ({
  Canvas: 'Canvas',
  Circle: 'Circle',
  Path: 'Path',
  Skia: { Path: { Make: () => ({ addArc: jest.fn() }) }, XYWHRect: jest.fn() },
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({
    c: {
      surface: 'surface',
      track: 'track',
      text: '#101828',
      primary: 'primary',
      success: 'success',
    },
  }),
}));
jest.mock('@/src/components/ui', () => {
  const { Text } = require('react-native');
  return {
    AppText: (p: {
      children: React.ReactNode;
      maxScale?: number;
      style?: object;
    }) => (
      <Text maxFontSizeMultiplier={p.maxScale} style={p.style}>
        {p.children}
      </Text>
    ),
    RollingNumber: (p: { text: string; maxScale?: number }) => (
      <Text maxFontSizeMultiplier={p.maxScale}>{p.text}</Text>
    ),
  };
});

const days: WeekDay[] = Array.from({ length: 7 }, (_, i) => ({
  key: `d${i}`,
  letter: 'MTWTFSS'.charAt(i),
  date: 21 + i,
  fraction: i === 0 ? 1 : i === 1 ? 0.5 : 0,
  isToday: i === 2,
  future: i > 2,
  label: `day ${i}`,
}));
const pieces = (done: number, count = 4): DayPiece[] =>
  Array.from({ length: count }, (_, i) => ({
    color: `habit${i}`,
    done: i < done,
  }));
const EMPTY = 'rgba(16, 24, 40, 0.12)';
const show = (list: DayPiece[], week = days) => (
  <WeekStrip days={week} pieces={list} of={`of ${list.length}`} />
);
const open = (list: DayPiece[], week = days) => {
  const view = render(show(list, week));
  const row = view.UNSAFE_root.findAll(
    (node: { props: Record<string, unknown> }) =>
      typeof node.props['onLayout'] === 'function'
  )[0]!;
  act(() => row.props['onLayout']({ nativeEvent: { layout: { width: 376 } } }));
  return view;
};
type View = ReturnType<typeof open>;
/** A piece's own colour is a value of the UI thread: what it was given at first. */
const colours = (view: View) =>
  view.UNSAFE_getAllByType('Path' as never).map(p => {
    const { color } = p.props as { color: string | { first: string } };
    return typeof color === 'string' ? color : color.first;
  });

beforeEach(() => mockValues.splice(0));

it('has a piece for every planned habit, in its own colour, and the count inside', () => {
  const view = open(pieces(2));
  // Two small rings of days gone, then the four pieces, each on its track.
  expect(colours(view).filter(c => c.startsWith('habit'))).toEqual([
    'habit0',
    'habit1',
    'habit2',
    'habit3',
  ]);
  // The empty ones are there to be counted: stronger than the track of the days.
  expect(colours(view).filter(c => c === EMPTY)).toHaveLength(4);
  // A kept day is green, one that was not blue; days to come have no fill.
  expect(colours(view).filter(c => c === 'success' || c === 'primary')).toEqual(
    ['success', 'primary']
  );
  expect(view.getByText('2')).toBeTruthy();
  // A new digit rolls in from behind it: it covers what is under it with the card's colour.
  expect(StyleSheet.flatten(view.getByText('of 4').props.style)).toMatchObject({
    backgroundColor: 'surface',
    // It reaches the ring with larger text: a square corner bit into it.
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  });
});

it('answers a tick at once, and closes only with the last one', () => {
  const view = open(pieces(3));
  const gaps = () => mockValues.find(v => v.sets.some(s => s.ms === 200))!.sets;
  expect(gaps().map(s => s.to)).toEqual([1]);
  const before = mockValues.map(v => v.sets.length);
  view.rerender(show(pieces(4)));
  const changed = mockValues.flatMap((v, i) => v.sets.slice(before[i]));
  // The fourth piece at once, in its own colour from the start; the gaps while it still fills.
  expect(changed).toEqual(
    expect.arrayContaining([
      { to: 1, ms: 400, wait: 0 },
      'habit3',
      { to: 0, ms: CLOSES_MS, wait: CLOSES_AFTER_MS },
    ])
  );
  expect(changed).toHaveLength(3);
  // It is a whole circle when the dawn comes, not much later than the fourth piece is full.
  expect(RING_CLOSED_MS).toBeLessThan(500);
  // A tick taken back opens it again.
  view.rerender(show(pieces(3)));
  expect(gaps()[gaps().length - 1]).toMatchObject({ to: 1 });
});

it('a habit unticked in the middle: the filled pieces after it go over to their new colours', () => {
  const view = open(pieces(3));
  const before = mockValues.map(v => v.sets.length);
  // The second one is taken back: the third takes its place, and it stands behind them, empty.
  const [a, b, c, d] = pieces(3) as [DayPiece, DayPiece, DayPiece, DayPiece];
  view.rerender(show([a, c, { ...b, done: false }, d]));
  const changed = mockValues.flatMap((v, i) => v.sets.slice(before[i]));
  expect(changed).toEqual(
    expect.arrayContaining([
      { to: 'habit2', ms: 240, wait: 0 },
      // The place it left empties; what is not filled has its colour at once.
      { to: 0, ms: 400, wait: 0 },
      'habit1',
    ])
  );
  expect(changed).toHaveLength(3);
});

it('says every day in words, and a free day has a leaf instead of "0 of 0"', () => {
  const view = open([]);
  expect(days.every(day => view.queryByLabelText(day.label))).toBe(true);
  expect(view.queryByText('0')).toBeNull();
  expect(view.queryByText('of 0')).toBeNull();
  expect(view.UNSAFE_getByType('Ionicons' as never).props).toMatchObject({
    name: 'leaf-outline',
  });
  expect(
    view
      .UNSAFE_queryAllByType('Path' as never)
      .filter(p => (p.props as { color: string }).color === EMPTY)
  ).toHaveLength(0);
});

it('a day with nothing planned has no ring: an empty one would say it was missed', () => {
  const rings = (view: View) =>
    view.UNSAFE_queryAllByType('Circle' as never).length;
  expect(rings(open(pieces(2)))).toBe(6);
  const free = days.map((day, i) =>
    i === 0 || i === 6 ? { ...day, fraction: null } : day
  );
  const view = open(pieces(2), free);
  expect(rings(view)).toBe(4);
  // The day itself stays.
  expect(view.getByText('21')).toBeTruthy();
});

it('the largest system text does not reach what it stands in', () => {
  const view = open(pieces(2));
  const cap = (text: string) =>
    view.getByText(text).props.maxFontSizeMultiplier as number;
  // The count, "of 4" and the dates of the small rings. The letters above them may grow.
  for (const inRing of ['2', 'of 4', '21', '27'])
    expect([inRing, cap(inRing)]).toEqual([inRing, 1.1]);
  expect(cap('F')).toBeUndefined();
});
