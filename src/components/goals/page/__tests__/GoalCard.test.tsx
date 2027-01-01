/**
 * The goal card (GoalCard.tsx): what moves together with the page around it, and what a goal
 * that has just been reached still says until its window tells the news.
 */
import React from 'react';
import { render } from '@testing-library/react-native';
import { type Goal, GoalStatus } from '@/src/types/goal';
import type { DateString } from '@/src/types/common';
import type { GoalLogNote } from '@/src/hooks/useGoalActions';
import { cardGlide, GoalCard } from '../GoalCard';

jest.unmock('react-native');
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  const way = (kind: string, wait = 0) => ({
    delay: (ms: number) => way(kind, ms),
    duration: (ms: number) => ({ kind, wait, ms }),
  });
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    Easing: { linear: undefined },
    FadeIn: way('in'),
    FadeOut: way('out'),
    LinearTransition: way('glide'),
    ReduceMotion: {},
    ZoomOut: way('zoom'),
    useAnimatedStyle: () => ({}),
    useSharedValue: (value: unknown) => useRef({ value }).current,
    withDelay: (_: number, to: unknown) => to,
    withSequence: () => 0,
    withSpring: () => 1,
    withTiming: () => 0,
  };
});
jest.mock('@shopify/react-native-skia', () => ({
  Canvas: () => null,
  Circle: () => null,
  Path: () => null,
  Skia: { Path: { Make: () => ({ addArc: jest.fn() }) }, XYWHRect: jest.fn() },
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({
    c: { habit: new Proxy({}, { get: () => '#2F7BF6' }), track: '#EEEEEE' },
  }),
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (key: string, params?: { count?: number }) =>
      key === 'common.locale'
        ? 'en-US'
        : `${key}${params?.count !== undefined ? ` ${params.count}` : ''}`,
  }),
}));
jest.mock('@/src/hooks/useGoalActions', () => ({ NOTE_MS: 5000 }));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('../GoalTrack', () => ({ GoalTrack: () => null }));
jest.mock('@/src/components/ui', () => {
  const { Text, View } = jest.requireActual('react-native');
  return {
    AppText: Text,
    Arrive: View,
    Chip: ({ label }: { label: string }) => <Text>{label}</Text>,
    IconBadge: () => null,
    PressableScale: View,
    RollingNumber: ({ text }: { text: string }) => <Text>{text}</Text>,
    Surface: 'Surface',
  };
});

const TODAY = '2026-12-29' as DateString;
const books = (currentValue: number, status = GoalStatus.ACTIVE) =>
  ({
    id: 'books',
    title: 'Read 12 books',
    unit: 'books',
    category: 'learning',
    kind: 'count',
    status,
    currentValue,
    startValue: 0,
    targetValue: 12,
    startDate: '2026-10-24',
    targetDate: '2027-04-22',
  }) as unknown as Goal;
const note = (more: Partial<GoalLogNote>) =>
  ({
    key: 1,
    goalId: 'books',
    mode: 'add',
    value: 1,
    milestone: null,
    lightMs: 640,
    noXp: false,
    shownAt: Date.now(),
    undo: jest.fn(),
    ...more,
  }) as unknown as GoalLogNote;

const show = (
  goal: Goal,
  finishing: Goal | null = null,
  log: GoalLogNote | null = null
) =>
  render(
    <GoalCard
      goal={goal}
      today={TODAY}
      fresh={false}
      finishing={finishing}
      actions={{
        open: jest.fn(),
        more: jest.fn(),
        quick: jest.fn(),
        other: jest.fn(),
      }}
      note={log}
    />
  );
type View = ReturnType<typeof show>;
const fades = (view: View) =>
  view
    .UNSAFE_queryAllByType('AnimatedView' as never)
    .map(
      (n: { props: { entering?: object; exiting?: { kind: string } } }) =>
        n.props
    );

it('moves its own frame with the cards under it: one transition for both', () => {
  const card = show(books(6)).UNSAFE_getByType('Surface' as never);
  expect(card.props.layout).toEqual(cardGlide());
  expect(card.props.layout).toMatchObject({ kind: 'glide', ms: 220 });
});

it('the words under the buttons are never seen outside of the frame', () => {
  const view = show(books(6), null, note({ milestone: 50, noXp: true }));
  const leaves = fades(view).find(p => p.exiting?.kind === 'out')!;
  // The edge comes up to the line in about 120 ms; the line is gone by then.
  expect(leaves.exiting).toMatchObject({ ms: 120 });
  const comes = fades(view).flatMap(p => (p.entering ? [p.entering] : []));
  // The milestone with its light, the other one when the frame is open for it.
  expect(comes).toEqual([
    { kind: 'in', wait: 640, ms: 220 },
    { kind: 'in', wait: 120, ms: 220 },
  ]);
});

it('without a light the milestone waits for the frame as well', () => {
  const view = show(books(6), null, note({ milestone: 50, lightMs: 0 }));
  const comes = fades(view).flatMap(p => (p.entering ? [p.entering] : []));
  expect(comes).toEqual([{ kind: 'in', wait: 120, ms: 220 }]);
});

it('a goal just reached keeps its words until the window tells the news', () => {
  const before = books(11);
  const view = show(books(12), before);
  expect(view.getByText('100%')).toBeTruthy();
  expect(view.getByText(/goals.pace.ahead/)).toBeTruthy();
  expect(view.getByText('goals.pace.daysLeft 114')).toBeTruthy();
  expect(view.queryByText('goals.completion.statusCompleted')).toBeNull();
  // Nothing more can be logged, by a screen reader neither.
  const actions = view.UNSAFE_root.findAll(
    (n: { props: Record<string, unknown> }) =>
      Array.isArray(n.props['accessibilityActions'])
  )[0]!.props.accessibilityActions as { name: string }[];
  expect(actions.map(a => a.name)).toEqual(['more']);
});

it('a goal reached before says so', () => {
  const view = show(books(12, GoalStatus.COMPLETED));
  expect(view.getByText('goals.completion.statusCompleted')).toBeTruthy();
  expect(view.queryByText(/daysLeft/)).toBeNull();
});
