/**
 * The bar of a goal (GoalTrack.tsx): a log that passes a notch sends a light to it, and the
 * notch stays dark until the light is there.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { Animated, StyleSheet, type ViewStyle } from 'react-native';
import { LIGHT_MS, lightPassesAt } from '@/src/screens/goals/goalsPageLogic';
import { GoalTrack } from '../GoalTrack';

// The global setup replaces react-native with a few stubs; this test renders.
jest.unmock('react-native');
let mockReducedMotion = false;
jest.mock('react-native-reanimated', () => ({
  useReducedMotion: () => mockReducedMotion,
}));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({
    c: {
      track: '#track',
      surface: '#surface',
      textFaint: '#faint',
      text: '#text',
    },
  }),
}));

const COLOR = '#2F6FED';
type Node = {
  type: unknown;
  props: { style?: unknown; onLayout?: (e: unknown) => void };
};
type View = ReturnType<typeof render>;
const bar = (fraction: number) => (
  <GoalTrack fraction={fraction} expected={null} color={COLOR} />
);
const styleOf = (node: Node) =>
  (StyleSheet.flatten(node.props.style as ViewStyle) ?? {}) as ViewStyle;
/** Every host view on screen, once. */
const views = (view: View): Node[] =>
  view.UNSAFE_root.findAll((n: Node) => n.type === 'View');
let shown = 0;
const show = (view: View, fraction: number) => {
  shown = fraction;
  view.rerender(bar(fraction));
};
/** How lit the notches of 25, 50 and 75 % are (another render reads where they have got to). */
const lit = (view: View) => {
  show(view, shown);
  return views(view)
    .filter(
      n => styleOf(n).borderWidth === 2 && styleOf(n).opacity !== undefined
    )
    .map(n => styleOf(n).opacity);
};
/** The trail inside the bar: only a light has one. */
const lights = (view: View) =>
  view.UNSAFE_queryAllByType('LinearGradient' as never).length;
const pass = (ms: number) => act(() => jest.advanceTimersByTime(ms));
const open = (fraction: number) => {
  shown = fraction;
  const view = render(bar(fraction));
  const track = view.UNSAFE_root.findAll(
    (n: Node) => n.props.onLayout !== undefined
  )[0];
  act(() => track.props.onLayout({ nativeEvent: { layout: { width: 300 } } }));
  return view;
};

/** On the JS driver: the native one does not tell a test where an animation has got to. */
const inJs = (name: 'timing' | 'spring') => {
  const real = Animated[name] as (
    value: Animated.Value,
    config: object
  ) => Animated.CompositeAnimation;
  jest
    .spyOn(Animated, name)
    .mockImplementation(((value: Animated.Value, config: object) =>
      real(value, { ...config, useNativeDriver: false })) as never);
};

beforeEach(() => {
  jest.useFakeTimers();
  mockReducedMotion = false;
  inJs('timing');
  inJs('spring');
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it('opens as it stands: no light, the reached notches lit', () => {
  const view = open(0.6);
  expect(lights(view)).toBe(0);
  expect(lit(view)).toEqual([1, 1, 0]);
});

it('keeps the notch dark until the light comes to it', () => {
  const view = open(0.4);
  show(view, 0.55);
  expect(lights(view)).toBe(1);
  expect(lit(view)).toEqual([1, 0, 0]);
  pass(LIGHT_MS - 40);
  expect(lit(view)).toEqual([1, 0, 0]);
  pass(200);
  expect(lit(view)).toEqual([1, 1, 0]);
});

it('lights the notches one after another on the way to the end', () => {
  const view = open(0.1);
  show(view, 1);
  const first = lightPassesAt(0.25, 1);
  pass(first - 30);
  expect(lit(view)).toEqual([0, 0, 0]);
  pass(130);
  expect(lit(view)[0]).toBe(1);
  expect(lit(view)[2]).toBe(0);
  pass(LIGHT_MS);
  expect(lit(view)).toEqual([1, 1, 1]);
});

it('a further log leaves the light alone; a longer way takes over and nothing goes dark', () => {
  const view = open(0.4);
  show(view, 0.5);
  pass(LIGHT_MS / 2);
  show(view, 0.6);
  expect(lights(view)).toBe(1);
  expect(lit(view)).toEqual([1, 0, 0]);
  show(view, 0.8);
  // The notch the first light did not get to is reached all the same.
  expect(lit(view)).toEqual([1, 1, 0]);
  pass(LIGHT_MS + 200);
  expect(lit(view)).toEqual([1, 1, 1]);
});

it('taken back, the light is gone and the notch stays dark', () => {
  const view = open(0.4);
  show(view, 0.55);
  pass(LIGHT_MS / 2);
  show(view, 0.4);
  expect(lights(view)).toBe(0);
  pass(LIGHT_MS * 2);
  expect(lit(view)).toEqual([1, 0, 0]);
});

// Seen on the simulator (2027-01-01): the same view keeps what the native driver gave it last.
it('taken back once lit, the notch is a new view: the old one would stay lit', () => {
  const faces = (view: View) =>
    views(view).filter(
      n => styleOf(n).borderWidth === 2 && styleOf(n).opacity !== undefined
    );
  const view = open(0.4);
  show(view, 0.55);
  pass(LIGHT_MS * 2);
  const wasLit = faces(view)[1];
  show(view, 0.4);
  expect(faces(view)[1]).not.toBe(wasLit);
  expect(lit(view)).toEqual([1, 0, 0]);
});

describe('with reduced motion', () => {
  beforeEach(() => {
    mockReducedMotion = true;
  });

  it('nothing runs and nothing waits', () => {
    const view = open(0.4);
    show(view, 0.55);
    expect(lights(view)).toBe(0);
    expect(lit(view)).toEqual([1, 1, 0]);
  });

  it('the bar stands at its new place in the render that brings the log', () => {
    // Moved in an effect it went there, back and there again: the next render still had the
    // old place (2026-12-29).
    const steps = jest.spyOn(Animated.Value.prototype, 'setValue');
    const view = open(0.4);
    const left = () =>
      views(view)
        .filter(n => styleOf(n).backgroundColor === COLOR)
        .map(n => (styleOf(n).transform as { translateX: number }[])?.[0])
        .find(Boolean)?.translateX;
    expect(left()).toBeCloseTo(-180);
    show(view, 0.5);
    expect(left()).toBeCloseTo(-150);
    show(view, 0.4);
    expect(left()).toBeCloseTo(-180);
    expect(steps).not.toHaveBeenCalled();
  });
});
