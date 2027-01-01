/**
 * The card over the goals while one of them is being finished (GoalsPage.tsx): its numbers and
 * its deadlines keep still until the window stands over the page. With one dated goal the whole
 * line of deadlines folded up as the log was stored, and the goal's card jumped under the eyes
 * (2026-12-29).
 */
import React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { type Goal, GoalCategory, GoalStatus } from '@/src/types/goal';
import { GoalsPage } from '../GoalsPage';
import { FINISHING_MS } from '../useFinishing';

// The global setup replaces react-native with a few stubs; this test renders.
jest.unmock('react-native');
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (key: string) => (key === 'common.locale' ? 'en-US' : key),
  }),
}));
jest.mock('@/src/contexts/ThemeContext', () => {
  const { palettes } = jest.requireActual('@/src/design/tokens');
  return { useDesign: () => ({ c: palettes.light }) };
});
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: jest.requireActual('react-native').View },
}));
jest.mock('../GoalCard', () => ({
  GoalCard: 'GoalCard',
  cardGlide: () => undefined,
}));
jest.mock('../GoalLogSheet', () => ({ GoalLogSheet: () => null }));
jest.mock('../GoalActionsSheet', () => ({ GoalActionsSheet: () => null }));
jest.mock('@/src/components/ui', () => {
  const { Text, View } = jest.requireActual('react-native');
  return {
    AppText: ({ children }: { children?: React.ReactNode }) => (
      <Text>{children}</Text>
    ),
    Arrive: View,
    IconBadge: () => null,
    IntroProvider: View,
    PageEdge: () => null,
    PressableScale: View,
    Rise: View,
    RollingNumber: ({ text }: { text: string }) => <Text>{text}</Text>,
    ScrollCard: View,
    ScrollFrameProvider: View,
    Surface: View,
    useIntro: () => ({ timeline: { header: {}, hero: {}, sections: [{}] } }),
    usePageScrollFrame: () => ({ frame: {} }),
    useScrollToTopOnReselect: () => {},
  };
});

const TODAY = '2026-12-29';
const { ACTIVE, COMPLETED } = GoalStatus;
const books = (currentValue: number, status = ACTIVE) =>
  ({
    id: 'books',
    title: 'Read 12 books',
    unit: 'books',
    kind: 'count',
    category: GoalCategory.LEARNING,
    startDate: '2026-11-01',
    targetDate: '2027-02-01',
    targetValue: 12,
    currentValue,
    status,
    order: 0,
    createdAt: new Date(2026, 10, 1),
    updatedAt: new Date(2026, 10, 1),
    ...(status === COMPLETED && { completedDate: TODAY }),
  }) as unknown as Goal;
const page = (goals: Goal[]) => (
  <GoalsPage
    goals={goals}
    today={TODAY}
    bottomInset={0}
    freshId={null}
    onLog={() => {}}
    note={null}
    onOpenDetail={() => {}}
    onEdit={() => {}}
    onDelete={() => {}}
  />
);
type View = ReturnType<typeof render>;
type Node = {
  type: unknown;
  props: {
    accessibilityLabel?: string;
    onLayout?: (event: unknown) => void;
    style?: object;
  };
};
/** The box of the line of deadlines: it draws once it knows how wide it is. */
const lines = (view: View): Node[] =>
  view.UNSAFE_root.findAll(
    (n: Node) => n.type === 'View' && n.props.onLayout !== undefined
  );
/** What the page says: the three numbers, the goals on the line, the completed ones. */
const said = (view: View): string[] =>
  view.UNSAFE_root.findAll(
    (n: Node) => n.type === 'View' && !!n.props.accessibilityLabel
  ).map((n: Node) => n.props.accessibilityLabel);

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('keeps still from the tap that finishes a goal until its window is there', () => {
  const view = render(page([books(11)]));
  lines(view).forEach(n =>
    act(() => n.props.onLayout?.({ nativeEvent: { layout: { width: 300 } } }))
  );
  const before = said(view);
  expect(before).toEqual([
    '1 goals.dashboard.activeGoals',
    '1/1 goals.dashboard.onTrack',
    '0 goals.dashboard.completedGoals',
    'Read 12 books · Feb 1',
  ]);

  // At the tap: the value is ahead of the storage. Then it is stored.
  view.rerender(page([books(12)]));
  expect(said(view)).toEqual(before);
  view.rerender(page([books(12, COMPLETED)]));
  expect(said(view)).toEqual(before);

  // Behind the window: the numbers, no line, and the goal's row among the completed ones.
  act(() => jest.advanceTimersByTime(FINISHING_MS + 10));
  expect(said(view)).toEqual([
    '0 goals.dashboard.activeGoals',
    '1 goals.dashboard.completedGoals',
    'Read 12 books, goals.completion.statusCompleted',
    'habits.list.more',
  ]);
});

it('leaves the months on the line as much room as their text takes', () => {
  const window = Dimensions.get('window');
  const set = (dims: object) =>
    (Dimensions as unknown as { set: (all: object) => void }).set(dims);
  const height = (fontScale: number) => {
    set({ window: { ...window, fontScale } });
    const view = render(page([books(5)]));
    const { height: room } = StyleSheet.flatten(
      lines(view)[0]!.props.style
    ) as {
      height: number;
    };
    view.unmount();
    return room;
  };
  const usual = height(1);
  expect(height(0.8)).toBe(usual);
  // At the largest text of the system a caption is half as high again, and the sentence under
  // the line touched the months.
  expect(height(3)).toBe(usual + 8);
  set({ window });
});
