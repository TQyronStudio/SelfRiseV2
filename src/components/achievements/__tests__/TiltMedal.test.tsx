/**
 * The trophy that can be held (TiltMedal.tsx): it answers the first touch, leans away where it
 * is pressed and springs back; a pull down stays the sheet's; with reduced motion only the
 * light moves. How the light is drawn: medalShine.test.ts.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { MOST_TILT } from '../medalShine';
import { leanAt, TiltMedal } from '../TiltMedal';

// The global setup replaces react-native with a few stubs; this test renders.
jest.unmock('react-native');
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ mode: 'light' }),
}));
jest.mock('../MedalLight', () => ({ MedalLight: 'MedalLight' }));
jest.mock('@/src/components/ui/Crystal', () => ({
  CrystalRing: 'CrystalRing',
  hasCrystalRing: () => true,
}));

let mockStill = false;
const mockDelay = jest.fn();
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  const easing = () => 0;
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    Easing: { linear: easing, quad: easing, inOut: easing, out: easing },
    useReducedMotion: () => mockStill,
    useSharedValue: (value: unknown) => useRef({ value }).current,
    useDerivedValue: (look: () => unknown) => ({
      get value() {
        return look();
      },
    }),
    useAnimatedStyle: (style: () => unknown) => style(),
    withDelay: (ms: number, to: number) => {
      mockDelay(ms);
      return to;
    },
    withRepeat: (to: number) => to,
    withSequence: (...to: number[]) => to[to.length - 1],
    withSpring: (to: number) => to,
    withTiming: (to: number) => to,
  };
});
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (f: (...a: unknown[]) => void, ...a: unknown[]) => f(...a),
}));

interface MockPan {
  set: Record<string, unknown>;
  on: Record<string, (e: { x: number; y: number }) => void>;
}
let mockPan: MockPan;
jest.mock('react-native-gesture-handler', () => ({
  Gesture: {
    Pan: () => {
      const pan: MockPan = { set: {}, on: {} };
      mockPan = pan;
      const gesture: unknown = new Proxy(
        {},
        {
          get: (_, name: string) => (value: never) => {
            (name.startsWith('on') ? pan.on : pan.set)[name] = value;
            return gesture;
          },
        }
      );
      return gesture;
    },
  },
  GestureDetector: ({ children }: { children: unknown }) => children,
}));

beforeEach(() => {
  mockStill = false;
  mockDelay.mockClear();
});

const SIZE = 120;
const medal = (over: object = {}) => (
  <TiltMedal rarity="epic" size={SIZE} sway="once" {...over}>
    {() => null}
  </TiltMedal>
);
const tiltOf = (view: ReturnType<typeof render>) =>
  (
    view.UNSAFE_getByType('MedalLight' as never).props as {
      tilt: { value: { x: number; y: number } };
    }
  ).tilt.value;

it('leans away where it is pressed, never more than it may', () => {
  expect(leanAt(SIZE / 2, SIZE)).toBe(0);
  expect(leanAt(SIZE, SIZE)).toBeGreaterThan(MOST_TILT * 0.8);
  expect(leanAt(0, SIZE)).toBe(-leanAt(SIZE, SIZE));
  expect(leanAt(SIZE * 9, SIZE)).toBeLessThanOrEqual(MOST_TILT);
});

it('answers the first touch, follows the finger and springs back', () => {
  const onTouch = jest.fn();
  const view = render(medal({ onTouch }));
  act(() => mockPan.on['onBegin']!({ x: SIZE, y: 0 }));
  expect(onTouch).toHaveBeenCalledTimes(1);
  // The right and the upper edge go away.
  expect(tiltOf(view).x).toBeGreaterThan(0.3);
  expect(tiltOf(view).y).toBeGreaterThan(0.3);
  act(() => mockPan.on['onUpdate']!({ x: 0, y: SIZE }));
  expect(tiltOf(view).x).toBeLessThan(-0.3);
  expect(tiltOf(view).y).toBeLessThan(-0.3);
  act(() => mockPan.on['onFinalize']!({ x: 0, y: 0 }));
  expect(Math.abs(tiltOf(view).x) + Math.abs(tiltOf(view).y)).toBe(0);
});

it('leaves the pull down to its sheet, which takes it after 12 points', () => {
  render(medal({ inSheet: true }));
  expect(mockPan.set['failOffsetY']).toBeLessThan(12);
  // A pull up to some 30° off the vertical closes the sheet, a slanting stroke leans the medal
  // (4 took crooked pulls, 10 let go of a stroke at 45°).
  expect(mockPan.set['activeOffsetX']).toEqual([-6, 6]);
  expect(mockPan.set['minDistance']).toBeUndefined();
  render(medal());
  expect(mockPan.set['minDistance']).toBe(0);
  expect(mockPan.set['failOffsetY']).toBeUndefined();
});

it('sways by itself again after the finger has left, where it sways all the time', () => {
  const view = render(medal({ sway: 'always' }));
  act(() => mockPan.on['onBegin']!({ x: SIZE / 2, y: SIZE / 2 }));
  expect(tiltOf(view).x).toBe(0);
  act(() => mockPan.on['onFinalize']!({ x: 0, y: 0 }));
  expect(tiltOf(view).x).toBeGreaterThan(0.1);
});

it('with reduced motion lies still and only the light answers', () => {
  mockStill = true;
  const view = render(medal({ sway: 'always', inSheet: true }));
  expect(mockDelay).not.toHaveBeenCalled();
  act(() => mockPan.on['onBegin']!({ x: SIZE, y: 0 }));
  expect(tiltOf(view).x).toBeGreaterThan(0.3);
  view.rerender(medal({ sway: 'always', inSheet: true }));
  for (const part of view.UNSAFE_getAllByType('AnimatedView' as never)) {
    const { transform } = StyleSheet.flatten(
      (part.props as { style: object }).style
    ) as { transform: unknown[] };
    expect(transform).toEqual([]);
  }
  act(() => mockPan.on['onFinalize']!({ x: 0, y: 0 }));
  expect(tiltOf(view).x).toBe(0);
});
