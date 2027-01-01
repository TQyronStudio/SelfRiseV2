/**
 * The check of a habit (CheckButton in primitives.tsx). With motion it springs in; without it
 * the check stands in the very render that brings it. Set in an effect after it, the check came
 * 35 ms later than the rest of the card, and a render in between could take it back.
 */
import React from 'react';
import { Animated, StyleSheet, ViewStyle } from 'react-native';
import { render } from '@testing-library/react-native';
import { CheckButton } from '../primitives';

jest.unmock('react-native');
let mockStill = false;
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {
    View: 'AnimatedView',
    createAnimatedComponent: () => 'AnimatedInput',
  },
  Easing: { inOut: () => undefined, out: () => undefined },
  useReducedMotion: () => mockStill,
  useSharedValue: (value: number) => ({ value }),
  useAnimatedStyle: () => ({}),
}));
jest.mock('react-native-worklets', () => ({}));
jest.mock('@shopify/react-native-skia', () => ({}));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native-gesture-handler', () => ({}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({
    c: { success: '#success', reward: '#reward', textFaint: '#faint' },
    mode: 'light',
  }),
}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('../scrollChoreography', () => ({}));

const check = (done: boolean) => (
  <CheckButton done={done} onToggle={() => {}} label="Morning walk" />
);
type Node = { type: unknown; props: { style?: unknown } };
/** The filled circle, as it stands. */
const fill = (view: ReturnType<typeof render>) =>
  view.UNSAFE_root.findAll((n: Node) => n.type === 'View')
    .map(
      (n: Node) =>
        StyleSheet.flatten(n.props.style as ViewStyle) as ViewStyle | undefined
    )
    .find((style?: ViewStyle) => style?.backgroundColor === '#success');

afterEach(() => {
  jest.restoreAllMocks();
  mockStill = false;
});

it('springs in and out', () => {
  const spring = jest
    .spyOn(Animated, 'spring')
    .mockReturnValue({ start: () => {} } as never);
  const view = render(check(false));
  view.rerender(check(true));
  expect(spring.mock.calls.at(-1)![1]).toMatchObject({
    toValue: 1,
    overshootClamping: false,
  });
  view.rerender(check(false));
  expect(spring.mock.calls.at(-1)![1]).toMatchObject({
    toValue: 0,
    overshootClamping: true,
  });
});

it('without motion it is there in the render that brings it', () => {
  mockStill = true;
  const spring = jest.spyOn(Animated, 'spring');
  const steps = jest.spyOn(Animated.Value.prototype, 'setValue');
  const view = render(check(false));
  expect(fill(view)).toMatchObject({ opacity: 0 });
  view.rerender(check(true));
  expect(fill(view)).toMatchObject({ opacity: 1 });
  view.rerender(check(false));
  expect(fill(view)).toMatchObject({ opacity: 0 });
  expect(spring).not.toHaveBeenCalled();
  expect(steps).not.toHaveBeenCalled();
});
