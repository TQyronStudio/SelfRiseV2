/**
 * The card of a habit (HabitCard.tsx) is lit in the habit's colour while it is done. Without
 * motion it is lit in the very render that brings the check, together with the check itself.
 */
import React from 'react';
import { Animated, StyleSheet, ViewStyle } from 'react-native';
import { render } from '@testing-library/react-native';
import { withAlpha } from '@/src/design/tokens';
import { HabitCard } from '../HabitCard';

jest.unmock('react-native');
let mockStill = false;
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  Easing: {},
  useAnimatedStyle: () => ({}),
  useReducedMotion: () => mockStill,
  useSharedValue: (value: number) => ({ value }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: {} }),
}));
jest.mock('@/src/components/ui', () => ({
  AppText: 'AppText',
  CheckButton: 'CheckButton',
  IconBadge: 'IconBadge',
  PressableScale: 'PressableScale',
  Surface: 'Surface',
}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));

const COLOR = '#2F6FED';
const card = (done: boolean) => (
  <HabitCard
    id="h1"
    name="Morning walk"
    icon="fitness"
    color={COLOR}
    schedule="Every day"
    kind="planned"
    done={done}
    days={[]}
    week={[]}
    today="2026-12-29"
    letters={[]}
    makeupText={null}
    moreLabel="More"
    checkLabel="Morning walk"
    checkActionLabel="Mark as done"
    highlight={false}
    fresh={false}
    onToggle={() => {}}
    isBusy={() => false}
    onOpen={() => {}}
    onMore={() => {}}
  />
);
type Node = { type: unknown; props: { style?: unknown } };
const lit = (view: ReturnType<typeof render>) =>
  view.UNSAFE_root.findAll((n: Node) => n.type === 'View')
    .map(
      (n: Node) =>
        StyleSheet.flatten(n.props.style as ViewStyle) as ViewStyle | undefined
    )
    .find(
      (style?: ViewStyle) => style?.backgroundColor === withAlpha(COLOR, 0.1)
    )?.opacity;

afterEach(() => {
  jest.restoreAllMocks();
  mockStill = false;
});

it('fades over to the colour of its habit and back', () => {
  const fade = jest
    .spyOn(Animated, 'timing')
    .mockReturnValue({ start: () => {} } as never);
  const view = render(card(false));
  view.rerender(card(true));
  expect(fade.mock.calls.at(-1)![1]).toMatchObject({
    toValue: 1,
    useNativeDriver: true,
  });
  view.rerender(card(false));
  expect(fade.mock.calls.at(-1)![1]).toMatchObject({ toValue: 0 });
});

it('without motion it is lit in the render that brings the check', () => {
  mockStill = true;
  const fade = jest.spyOn(Animated, 'timing');
  const steps = jest.spyOn(Animated.Value.prototype, 'setValue');
  const view = render(card(false));
  expect(lit(view)).toBe(0);
  view.rerender(card(true));
  expect(lit(view)).toBe(1);
  view.rerender(card(false));
  expect(lit(view)).toBe(0);
  expect(fade).not.toHaveBeenCalled();
  expect(steps).not.toHaveBeenCalled();
});
