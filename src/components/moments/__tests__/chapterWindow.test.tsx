/**
 * The window of a new chapter (ChapterWindow in MomentWindows.tsx) names one level, and it is
 * the badge's. The level-up events come one by one and say what is stored, also XP that still
 * wait for a window of their own: it said "Level 21" over a badge with 23 (2026-12-29).
 */
import React from 'react';
import { View } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { keepWindowXp } from '@/src/services/xpDisplay/windowXp';
import { takeMomentOrigin } from '@/src/services/xpDisplay/xpOriginRegistry';
import { ChapterWindow } from '../MomentWindows';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  Easing: { out: () => undefined, cubic: undefined },
  useReducedMotion: () => true,
  useSharedValue: (value: unknown) => ({ value }),
  useAnimatedStyle: () => ({}),
  withSpring: (to: number) => to,
  withTiming: (to: number) => to,
}));
jest.mock('react-native-worklets', () => ({ scheduleOnRN: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 20, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('@/src/components/ui', () => {
  const { Pressable, Text } = jest.requireActual('react-native');
  return { AppText: Text, PressableScale: Pressable, typeStyle: () => ({}) };
});
jest.mock('@/src/components/crystal/ChapterCrystal', () => ({
  ChapterCrystal: 'ChapterCrystal',
}));
jest.mock('@/src/components/crystal/RoadPart', () => ({
  RoadPart: 'RoadPart',
}));
jest.mock('../GoalRing', () => ({}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('@/src/hooks/useGoalsData', () => ({ useGoalsData: jest.fn() }));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (key: string, values?: { level?: number }) =>
      values?.level ? `Level ${values.level}` : key,
  }),
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({
    c: { primaryGradient: ['#000', '#111'] },
    mode: 'light',
  }),
}));

let badge = 23;
let leave: () => void;
beforeEach(() => {
  badge = 23;
  leave = keepWindowXp(
    () => 0,
    () => badge
  );
});
afterEach(() => leave());

const trophy = { id: 't1', nameKey: 'trophy', icon: '🏆' } as never;
const open = (also: never[] = [], level = 21) => {
  const window = () => (
    <ChapterWindow
      level={level}
      tierId="rare"
      also={also}
      payers={['t1', 'trophy_collection:c1']}
      onClose={jest.fn()}
    />
  );
  const view = render(window());
  const crystal = () =>
    view.UNSAFE_getByType('ChapterCrystal' as never).props.level;
  return { ...view, again: () => view.rerender(window()), crystal };
};

it('names the level of the badge, in words and in its crystal', () => {
  const view = open();
  view.getByText(/^Level 23 · /);
  expect(view.crystal()).toBe(23);
  // It has said it: what comes under it changes nothing.
  badge = 24;
  view.again();
  view.getByText(/^Level 23 · /);
});

it('with trophies inside names where their XP lead: they leave from its button', () => {
  badge = 20;
  const { getByText, unmount } = open([trophy]);
  getByText(/^Level 21 · /);
  unmount();
  // The badge in the same chapter, but not there yet.
  badge = 22;
  open([trophy], 23).getByText(/^Level 23 · /);
});

it('with trophies inside never names less than the badge shows', () => {
  // The month finished by the same tap had its window first, and took the badge further.
  badge = 24;
  open([trophy]).getByText(/^Level 24 · /);
});

it('with trophies inside lets go of their XP, and of no other trophy', () => {
  jest.useFakeTimers();
  const view = open([trophy]);
  const { measureInWindow } = view.UNSAFE_getAllByType(View)[0]!.instance;
  (measureInWindow as jest.Mock).mockImplementation(
    (done: (...box: number[]) => void) => done(20, 600, 350, 52)
  );
  act(() => fireEvent.press(view.getByText('ui.continue')));
  expect(takeMomentOrigin('trophy')).toEqual({
    point: { x: 195, y: 626 },
    payers: ['t1', 'trophy_collection:c1'],
  });
  view.unmount();
  jest.useRealTimers();
});
