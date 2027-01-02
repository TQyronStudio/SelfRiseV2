/**
 * The goal's row on Home (GoalRow.tsx): it logs like the Goals tab, keeps its goal under the
 * finger, and says over the name what no motion says.
 */
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Goal, GoalProgress, GoalStatus } from '@/src/types/goal';
import { GoalRow } from '../GoalRow';

jest.unmock('react-native');
let mockGoals: Goal[] = [];
let mockProgress: GoalProgress[] = [];
let mockNote: object | null = null;
const mockLog = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: { habit: new Proxy({}, { get: () => '#2F7BF6' }) } }),
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (key: string) => (key === 'common.locale' ? 'en-US' : key),
  }),
}));
jest.mock('@/src/hooks/useToday', () => ({ useToday: () => '2027-01-10' }));
jest.mock('@/src/hooks/useGoalsData', () => ({
  useGoalsData: () => ({ goals: mockGoals, progress: mockProgress }),
}));
jest.mock('@/src/hooks/useGoalActions', () => ({
  useGoalActions: () => ({ log: mockLog, note: mockNote }),
}));
jest.mock('@/src/components/goals/page/GoalTrack', () => ({
  GoalTrack: () => null,
}));
jest.mock('@/src/components/goals/page/GoalCard', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    QuickButton: (p: {
      label: string;
      disabled: boolean;
      onPress: () => void;
    }) => (
      <Text
        onPress={p.disabled ? () => undefined : p.onPress}
      >{`do ${p.label}`}</Text>
    ),
  };
});
jest.mock('@/src/components/goals/page/GoalLogNote', () => {
  const { Text } = jest.requireActual('react-native');
  return { UndoRing: () => <Text>undo</Text> };
});
jest.mock('@/src/components/ui', () => {
  const { Pressable, Text, View } = jest.requireActual('react-native');
  return {
    AppText: Text,
    Arrive: View,
    IconBadge: () => null,
    PressableScale: Pressable,
    RollingNumber: ({ text }: { text: string }) => <Text>{text}</Text>,
    Surface: View,
  };
});

const goal = (id: string, more: Partial<Goal> = {}) =>
  ({
    id,
    title: id,
    unit: 'books',
    category: 'learning',
    kind: 'count',
    status: GoalStatus.ACTIVE,
    currentValue: 1,
    startValue: 0,
    targetValue: 6,
    startDate: '2027-01-01',
    createdAt: new Date('2027-01-01'),
    ...more,
  }) as unknown as Goal;
const onLogReading = jest.fn();
const row = () => <GoalRow onLogReading={onLogReading} />;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockGoals = [goal('books'), goal('money', { targetValue: 5000 })];
  mockProgress = [];
  mockNote = null;
});
afterEach(() => jest.useRealTimers());

it('is not there without an active goal', () => {
  mockGoals = [goal('done', { status: GoalStatus.COMPLETED, currentValue: 6 })];
  expect(render(row()).toJSON()).toBeNull();
});

it('adds the goal’s usual amount today', () => {
  const view = render(row());
  fireEvent.press(view.getByText('do +1'));
  expect(mockLog).toHaveBeenCalledWith(
    expect.objectContaining({ id: 'books' }),
    expect.objectContaining({
      goalId: 'books',
      value: 1,
      date: '2027-01-10',
      progressType: 'add',
    }),
    'add'
  );
});

it('keeps its goal after a log, though another one is the longest untouched now', () => {
  const view = render(row());
  mockProgress = [
    { goalId: 'books', createdAt: new Date('2027-01-10') } as never,
  ];
  mockGoals = [{ ...mockGoals[0]!, currentValue: 2 }, mockGoals[1]!];
  view.rerender(row());
  expect(view.getByText('books')).toBeTruthy();
  expect(view.getByText('2')).toBeTruthy();
});

it('offers Undo, and tells a milestone once its light is there', () => {
  const view = render(row());
  mockNote = {
    key: 1,
    goalId: 'books',
    milestone: 25,
    lightMs: 640,
    noXp: false,
  };
  view.rerender(row());
  expect(view.getByText('undo')).toBeTruthy();
  act(() => void jest.advanceTimersByTime(600));
  expect(view.getByText('books')).toBeTruthy();
  act(() => void jest.advanceTimersByTime(50));
  expect(view.getByText('goals.log.milestone25')).toBeTruthy();
  mockNote = null;
  view.rerender(row());
  expect(view.getByText('books')).toBeTruthy();
  expect(view.queryByText('undo')).toBeNull();
});

it('says in few words that today brings no more XP', () => {
  const view = render(row());
  mockNote = {
    key: 1,
    goalId: 'books',
    milestone: null,
    lightMs: 0,
    noXp: true,
  };
  view.rerender(row());
  act(() => void jest.advanceTimersByTime(1));
  expect(view.getByText('home.goalRowNoXp')).toBeTruthy();
});

it('a reached goal stays, and takes no more, until its window; then the next one comes', () => {
  const view = render(row());
  mockGoals = [
    goal('books', { currentValue: 6, status: GoalStatus.COMPLETED }),
    mockGoals[1]!,
  ];
  view.rerender(row());
  expect(view.getByText('books')).toBeTruthy();
  fireEvent.press(view.getByText('do +1'));
  expect(mockLog).not.toHaveBeenCalled();
  act(() => void jest.advanceTimersByTime(10000));
  expect(view.queryByText('books')).toBeNull();
  expect(view.getByText('money')).toBeTruthy();
});

it('a measure goal asks for a reading instead of adding', () => {
  mockGoals = [
    goal('weight', {
      kind: 'measure',
      startValue: 84,
      currentValue: 82,
      targetValue: 78,
    }),
  ];
  const view = render(row());
  fireEvent.press(view.getByLabelText('goals.log.logReading'));
  expect(onLogReading).toHaveBeenCalledWith(mockGoals[0], expect.any(Function));
  onLogReading.mock.calls[0][1]({ value: 81 }, 'set');
  expect(mockLog).toHaveBeenCalledWith(mockGoals[0], { value: 81 }, 'set');
});

it('opens the goal', () => {
  fireEvent.press(render(row()).getByText('books'));
  expect(mockPush).toHaveBeenCalledWith('/goal-stats?goalId=books');
});
