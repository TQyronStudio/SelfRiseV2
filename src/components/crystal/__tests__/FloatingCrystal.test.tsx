/**
 * What the crystal does when it cannot be drawn (technical-guides:Home.md): the still picture
 * takes its place, the loop stops and it is never tried again. And reduced motion: a beat
 * that changes nothing to see does not blink. The drawing itself is not tested here.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { FloatingCrystal } from '../FloatingCrystal';

// The global setup replaces react-native with a few stubs; this test renders.
jest.unmock('react-native');
jest.mock('@/src/contexts/ThemeContext', () => ({ useDesign: () => ({ mode: 'light' }) }));
jest.mock('@/src/components/ui/Crystal', () => ({ CrystalStill: 'CrystalStill' }));

let mockStill = false;
let mockFrame: (info: { timeSincePreviousFrame: number }) => void;
const mockSetActive = jest.fn();
const mockDissolve = jest.fn();
jest.mock('react-native-reanimated', () => {
  const { useEffect, useRef } = jest.requireActual('react');
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    Easing: {},
    ReduceMotion: {},
    cancelAnimation: () => {},
    useReducedMotion: () => mockStill,
    useSharedValue: (value: unknown) => useRef({ value }).current,
    useAnimatedStyle: (style: () => unknown) => style(),
    useFrameCallback: (frame: typeof mockFrame) => {
      mockFrame = frame;
      return { setActive: mockSetActive };
    },
    useAnimatedReaction: (
      look: () => boolean,
      react: (now: boolean, was: boolean | null) => void,
      deps: unknown[]
    ) => {
      const was = useRef(null);
      useEffect(() => {
        const now = look();
        react(now, was.current);
        was.current = now;
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, deps);
    },
    withTiming: (to: number) => {
      mockDissolve(to);
      return to;
    },
  };
});
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (f: (...a: unknown[]) => void, ...a: unknown[]) => f(...a),
  scheduleOnUI: (f: (...a: unknown[]) => void, ...a: unknown[]) => f(...a),
}));
jest.mock('react-native-gesture-handler', () => {
  const gesture: unknown = new Proxy({}, { get: () => () => gesture });
  return {
    Gesture: { Pan: () => gesture, Tap: () => gesture, Exclusive: () => gesture },
    GestureDetector: ({ children }: { children: unknown }) => children,
  };
});
jest.mock('@shopify/react-native-skia', () => ({
  Canvas: 'Canvas',
  Picture: 'Picture',
  createPicture: () => ({}),
}));

let mockKit: object | null = {};
const mockCreate = jest.fn();
const mockPaint = jest.fn();
jest.mock('../crystalPainter', () => ({
  makeKit: () => mockKit,
  createPainter: () => mockCreate(),
  paintCrystal: () => mockPaint(),
}));
jest.mock('../crystalWarmUp', () => ({ warmUpCrystal: () => Promise.resolve() }));

const alive = { value: 1 } as never;
const crystal = (over: object = {}) => (
  <FloatingCrystal
    arcRadius={120}
    cx={190}
    cy={200}
    stage={2}
    size={1}
    day={0.5}
    done={2}
    gold={false}
    running={alive}
    entrance={alive}
    {...over}
  />
);
async function open(over: object = {}) {
  const view = render(crystal(over));
  await act(async () => {}); // the rehearsal ends
  return {
    pictures: () => view.UNSAFE_queryAllByType('CrystalStill' as never),
    canvases: () => view.UNSAFE_queryAllByType('Canvas' as never),
    change: (next: object) => view.rerender(crystal(next)),
  };
}
const frame = () => act(() => mockFrame({ timeSincePreviousFrame: 40 }));

beforeEach(() => {
  mockStill = false;
  mockKit = {};
  mockCreate.mockReset().mockReturnValue({});
  mockPaint.mockReset().mockReturnValue({});
  mockSetActive.mockClear();
  mockDissolve.mockClear();
});

it('draws itself while the page is at rest', async () => {
  const { pictures, canvases } = await open();
  expect(mockSetActive).toHaveBeenLastCalledWith(true);
  frame();
  frame();
  expect(mockPaint).toHaveBeenCalledTimes(2);
  expect(canvases()).toHaveLength(1);
  expect(pictures()).toHaveLength(0);
});

it('is a still picture of the same chapter on a phone that cannot draw it', async () => {
  mockKit = null;
  const { pictures, canvases } = await open();
  expect(pictures()).toHaveLength(1);
  expect(pictures()[0]!.props.stage).toBe(2);
  expect(canvases()).toHaveLength(0);
  expect(mockSetActive).not.toHaveBeenCalledWith(true);
});

it.each([
  { what: 'there is no surface', fail: () => mockCreate.mockReturnValue(null) },
  {
    what: 'the drawing fails',
    fail: () =>
      mockPaint.mockImplementation(() => {
        throw new Error('lost');
      }),
  },
])('gives way to the still picture for good when $what', async ({ fail }) => {
  const { pictures, change } = await open();
  frame();
  expect(pictures()).toHaveLength(0);
  fail();
  if (mockCreate() === null) change({ arcRadius: 130 }); // a new size asks for a new surface
  frame();
  expect(pictures()).toHaveLength(1);
  expect(mockSetActive).toHaveBeenLastCalledWith(false);

  const tried = mockCreate.mock.calls.length + mockPaint.mock.calls.length;
  frame();
  frame();
  expect(mockCreate.mock.calls.length + mockPaint.mock.calls.length).toBe(tried);
});

it('with reduced motion dissolves what can be seen, and nothing else', async () => {
  mockStill = true;
  const { change } = await open();
  change({ done: 3 }); // the beat of the new-chapter window: no wave, no reason to blink
  expect(mockDissolve).not.toHaveBeenCalled();
  change({ done: 4, day: 0.75 });
  expect(mockDissolve).toHaveBeenCalledWith(0);
});
