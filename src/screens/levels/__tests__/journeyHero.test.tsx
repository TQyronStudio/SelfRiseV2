/**
 * The top of the levels page (JourneyHero.tsx): what is reached and what is not is told by
 * the crystal's colour, looking at a chapter is no celebration, and the words change with the
 * crystal, not before it.
 */
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { JourneyHero } from '../JourneyHero';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    FadeIn: { duration: () => null },
    makeMutable: (value: unknown) => ({ value }),
    useSharedValue: (value: unknown) => useRef({ value }).current,
  };
});
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: { track: 'grey', arcGradient: [] }, mode: 'light' }),
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (key: string, o?: Record<string, unknown>) =>
      key.split('.').pop() + (o ? JSON.stringify(o) : ''),
  }),
}));
jest.mock('@/src/components/xp/XpDisplay', () => ({
  useMomentNotes: () => ({ windowUp: false }),
}));
jest.mock('@/src/components/ui/Crystal', () => ({
  LevelCrystal: 'LevelCrystal',
}));
jest.mock('@/src/components/ui', () => {
  const { Text, View } = jest.requireActual('react-native');
  return {
    AppText: Text,
    Divider: View,
    Surface: View,
    PressableScale: 'PressableScale',
    typeStyle: () => ({}),
  };
});
const mockCrystal = jest.fn();
jest.mock('@/src/components/crystal/FloatingCrystal', () => ({
  FloatingCrystal: (props: unknown) => {
    mockCrystal(props);
    return null;
  },
}));

const onPeek = jest.fn();
const hero = (over: object = {}) => (
  <JourneyHero
    level={16}
    day={0.75}
    dayDone={false}
    toNext="213 XP"
    milestone={{ line: 'Level 25', toGo: '9' }}
    running={{ value: 1 } as never}
    onPeek={onPeek}
    {...over}
  />
);
const drawn = () => mockCrystal.mock.calls.at(-1)![0];

function open(over: object = {}) {
  const view = render(hero(over));
  const boxes = view.UNSAFE_root.findAll(
    (node: { props: Record<string, unknown> }) =>
      typeof node.props.onLayout === 'function'
  );
  fireEvent(boxes[0]!, 'layout', { nativeEvent: { layout: { width: 350 } } });
  const gems = () => view.UNSAFE_getAllByType('PressableScale' as never);
  return {
    ...view,
    tap: (chapter: number) => act(() => gems()[chapter]!.props.onPress()),
    gems,
  };
}

beforeEach(() => {
  jest.useFakeTimers();
  mockCrystal.mockClear();
  onPeek.mockClear();
});
afterEach(() => jest.useRealTimers());

it("shows the user's own crystal in the light of their day", () => {
  const { rerender } = open();
  expect(drawn()).toMatchObject({
    stage: 1,
    day: 0.75,
    gold: false,
    unlit: false,
    level: 16,
  });
  rerender(hero({ day: 0 })); // never weak here, whatever is done
  expect(drawn().day).toBeGreaterThan(0.5);
  rerender(hero({ day: 1, dayDone: true }));
  expect(drawn()).toMatchObject({ day: 1, gold: true });
});

it('takes the light from a chapter ahead and keeps it in a finished one, without celebrating either', () => {
  const { tap } = open({ dayDone: true });
  tap(4);
  expect(drawn()).toMatchObject({
    stage: 4,
    size: 1,
    unlit: true,
    gold: false,
    level: null,
    browse: true,
  });
  expect(onPeek).toHaveBeenLastCalledWith('legendary');
  tap(0);
  expect(drawn()).toMatchObject({
    stage: 0,
    unlit: false,
    gold: false,
    level: null,
    browse: true,
  });
  tap(1);
  expect(drawn()).toMatchObject({
    stage: 1,
    gold: true,
    level: 16,
    browse: true,
  });
  expect(onPeek).toHaveBeenLastCalledWith(null);
});

it('lets a chapter opened by XP be the big moment', () => {
  const { rerender } = open({ level: 20 });
  rerender(hero({ level: 21 }));
  const change = mockCrystal.mock.calls.find(
    ([props]) => props.stage === 2
  )![0];
  expect(change).toMatchObject({ browse: false, level: 21 });
});

it('changes the words as the crystal is thrown up, not before', () => {
  const { tap, queryByText } = open();
  expect(queryByText('growing')).toBeTruthy(); // the chip names their chapter
  tap(4);
  act(() => jest.advanceTimersByTime(140));
  expect(queryByText('legendary')).toBeNull();
  expect(
    queryByText('statLevel{"level":16} ofTotal{"total":100}')
  ).toBeTruthy();
  act(() => jest.advanceTimersByTime(20));
  expect(queryByText('ahead')).toBeTruthy(); // the chip says it is not reached…
  expect(queryByText('legendary')).toBeTruthy(); // …and the headline which one it is
  expect(queryByText('range{"from":61,"to":80}')).toBeTruthy();
  expect(queryByText('toGo{"count":45}')).toBeTruthy();
  tap(0);
  act(() => jest.advanceTimersByTime(160));
  expect(queryByText('allReached')).toBeTruthy();
  expect(queryByText('beginner')).toBeTruthy();
});

it('puts away the next milestone of the user while another chapter is shown', () => {
  const { tap, getByTestId } = open();
  const seen = () => {
    const row = getByTestId('milestone', { includeHiddenElements: true });
    return {
      shown: Object.assign({}, ...[row.props.style].flat()).opacity !== 0,
      // VoiceOver and TalkBack have a switch of their own each.
      read: [
        !row.props.accessibilityElementsHidden,
        row.props.importantForAccessibility === 'auto',
      ],
    };
  };
  const after = (ms: number) => act(() => jest.advanceTimersByTime(ms));
  expect(seen()).toEqual({ shown: true, read: [true, true] });
  tap(4);
  after(140); // it goes with the words, not before them
  expect(seen()).toEqual({ shown: true, read: [true, true] });
  after(20);
  expect(seen()).toEqual({ shown: false, read: [false, false] });
  tap(1);
  after(160);
  expect(seen()).toEqual({ shown: true, read: [true, true] });
});

it('offers the way back in its place', () => {
  const { tap, queryByText, queryByLabelText } = open();
  const back = 'back{"rank":"apprentice I"}';
  expect(queryByText(back)).toBeNull();
  tap(4);
  act(() => jest.advanceTimersByTime(160));
  expect(queryByText(back)).toBeTruthy();
  onPeek.mockClear();
  act(() => queryByLabelText(back)!.props.onPress());
  expect(onPeek).toHaveBeenCalledWith(null);
  expect(drawn()).toMatchObject({ stage: 1, level: 16, browse: true });
  act(() => jest.advanceTimersByTime(160));
  expect(queryByText(back)).toBeNull();
});

it('marks where the user stands while they look at another chapter', () => {
  const { tap, gems } = open();
  // The dot is the only thing over a gem's own part of the road.
  const dots = () =>
    gems().map(gem => [gem.props.children].flat().filter(Boolean).length > 1);
  expect(dots()).toEqual([false, false, false, false, false, false]);
  tap(4);
  expect(dots()).toEqual([false, true, false, false, false, false]);
  expect(gems().map(gem => gem.props.accessibilityState.selected)).toEqual([
    false,
    false,
    false,
    false,
    true,
    false,
  ]);
});
