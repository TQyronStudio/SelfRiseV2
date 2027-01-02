/**
 * What the crystal does when it cannot be drawn (technical-guides:Home.md): the still picture
 * takes its place, the loop stops and it is never tried again. Reduced motion: a beat that
 * changes nothing to see does not blink. And which change plays as what. The drawing itself
 * is not tested here.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import type { CrystalPose } from '../crystalMotion';
import { FloatingCrystal } from '../FloatingCrystal';

// The global setup replaces react-native with a few stubs; this test renders.
jest.unmock('react-native');
jest.mock('@/src/contexts/ThemeContext', () => ({ useDesign: () => ({ mode: 'light' }) }));
jest.mock('@/src/components/ui/Crystal', () => ({ CrystalStill: 'CrystalStill' }));

let mockStill = false;
let mockFrame: (info: { timeSincePreviousFrame: number }) => void;
const mockSetActive = jest.fn();
const mockLevelUp = jest.fn();
const mockTick = jest.fn();
const mockGild = jest.fn();
const TWIN = { angle: 3, spin: 0.2, phase: 1, lift: 4, liftSpeed: 0, day: 0.9 };
const mockTwin = { value: { ...TWIN } };
jest.mock('../crystalHandover', () => ({
  // Asked for late: the component is loaded before this file's own constants.
  get twinNow() {
    return mockTwin;
  },
}));
jest.mock('../crystalMotion', () => {
  const real = jest.requireActual('../crystalMotion');
  return {
    ...real,
    levelUp: (...a: unknown[]) => mockLevelUp(...a.slice(1)),
    tick: (...a: unknown[]) => {
      mockTick(a[1]);
      real.tick(...a);
    },
    gild: (...a: unknown[]) => {
      mockGild();
      real.gild(...a);
    },
  };
});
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
  Rect: 'Rect',
  LinearGradient: 'LinearGradient',
  vec: (x: number, y: number) => ({ x, y }),
  createPicture: () => ({}),
}));

let mockKit: object | null = {};
const mockCreate = jest.fn();
const mockPaint = jest.fn();
jest.mock('../crystalPainter', () => ({
  makeKit: () => mockKit,
  createPainter: () => mockCreate(),
  paintCrystal: (...a: unknown[]) => mockPaint(...a),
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
/** What was drawn last. */
const drawn = () => {
  const [, , pose, dust] = mockPaint.mock.calls.at(-1)!;
  return { ...pose, dust } as CrystalPose & { dust: unknown[] };
};

beforeEach(() => {
  mockStill = false;
  mockKit = {};
  mockCreate.mockReset().mockReturnValue({});
  mockPaint.mockReset().mockReturnValue({});
  mockSetActive.mockClear();
  mockDissolve.mockClear();
  mockLevelUp.mockClear();
  mockTick.mockClear();
  mockGild.mockClear();
  mockTwin.value = { ...TWIN };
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
  const { pictures, canvases, change } = await open();
  expect(pictures()).toHaveLength(1);
  expect(pictures()[0]!.props.stage).toBe(2);
  // A month that was not finished must not shine there either.
  change({ unlit: true });
  expect(pictures()[0]!.props.unlit).toBe(true);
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

describe('a new level', () => {
  const grown = async () => {
    const view = await open({ level: 5 });
    for (let i = 0; i < 40; i++) frame(); // it has grown
    return view;
  };

  it('flares the crystal up once; the same or a lower level does not', async () => {
    const { change } = await grown();
    change({ level: 6, size: 0.95 });
    expect(mockLevelUp).toHaveBeenCalledTimes(1);
    expect(mockLevelUp).toHaveBeenCalledWith(0, false);
    change({ level: 6, size: 0.95, day: 0.75, done: 3 });
    change({ level: 5, size: 0.94, day: 0.75, done: 3 });
    expect(mockLevelUp).toHaveBeenCalledTimes(1);
  });

  it('lets the gold of the finished day go first', async () => {
    const { change } = await grown();
    change({ level: 6, day: 1, done: 4, gold: true });
    expect(mockLevelUp.mock.calls[0]![0]).toBeGreaterThan(1);
  });

  it('is not lost on a phone where the crystal is not grown yet', async () => {
    const { change } = await open({ level: 5, grand: true });
    for (let i = 0; i < 5; i++) frame();
    expect(drawn().list[0]!.grow).toBeLessThan(0.5);
    change({ level: 6, grand: true });
    expect(mockLevelUp).toHaveBeenCalledWith(0, true);
  });

  it('plays for the very first level, too', async () => {
    const { change } = await open({ level: 0 });
    for (let i = 0; i < 40; i++) frame();
    change({ level: 1 });
    expect(mockLevelUp).toHaveBeenCalledTimes(1);
  });

  it('is left to the new chapter, and to the first known level', async () => {
    const { change } = await grown();
    change({ level: 11, stage: 3 });
    change({ level: null, stage: 4 });
    change({ level: 11, stage: 4 });
    expect(mockLevelUp).not.toHaveBeenCalled();
  });
});

describe('two crystals that are one', () => {
  it('the first one leads, the second is drawn like it', async () => {
    await open({ twin: 'leads' });
    frame();
    expect(mockTwin.value.angle).not.toBe(3);
    expect(mockTwin.value.day).toBe(0.5);
    mockTwin.value = { ...TWIN };
    await open({ twin: 'follows' });
    frame();
    expect(mockTwin.value).toEqual(TWIN);
    expect(drawn().angle).toBeCloseTo(3, 1);
    expect(drawn().day).toBeGreaterThan(0.8);
  });

  it('without motion the second one has its own light at once, not that of the first', async () => {
    mockStill = true;
    await open({ twin: 'follows', day: 0.25, gold: true, done: 1 });
    frame();
    expect(drawn()).toMatchObject({ day: 0.25, goldAmount: expect.any(Number) });
    expect(drawn().angle).not.toBeCloseTo(3, 1);
  });

  it('a habit ticked while Home was covered does not lift the second one off', async () => {
    const { change } = await open({ paused: true, done: 0, day: 0 });
    for (let i = 0; i < 40; i++) frame();
    change({ paused: true, done: 1, day: 1 });
    change({ twin: 'follows', done: 1, day: 1 });
    for (let i = 0; i < 10; i++) {
      frame();
      expect(drawn()).toMatchObject({ surge: 0, dust: [] });
    }
  });
});

describe('looking at another chapter', () => {
  const grown = async (over: object) => {
    const view = await open(over);
    for (let i = 0; i < 40; i++) frame();
    return view;
  };

  it('one still ahead loses its light, a reached one has it back', async () => {
    const { change } = await grown({ browse: true });
    expect(drawn().unlit).toBe(0);
    change({ browse: true, stage: 4, unlit: true });
    for (let i = 0; i < 40; i++) frame();
    expect(drawn()).toMatchObject({ unlit: 1, list: [{ stage: 4, grow: 1 }] });
    change({ browse: true, stage: 2 });
    for (let i = 0; i < 40; i++) frame();
    expect(drawn().unlit).toBe(0);
  });

  it('coming back to a golden day is no new tick', async () => {
    const { change } = await grown({ browse: true, stage: 4, day: 0.8 });
    change({ browse: true, stage: 2, day: 1, gold: true });
    expect(mockGild).toHaveBeenCalledTimes(1);
    expect(mockTick).not.toHaveBeenCalled();
    // The day finished right here is one.
    change({ browse: true, stage: 2, day: 0.8 });
    change({ browse: true, stage: 2, day: 1, gold: true, done: 3 });
    expect(mockTick).toHaveBeenCalledWith(true);
  });

  it('only a crystal just born flares up in full', async () => {
    const { change } = await grown({ level: 1, grand: true });
    change({ level: 2, grand: true });
    expect(mockLevelUp).toHaveBeenCalledWith(0, true);
  });
});
