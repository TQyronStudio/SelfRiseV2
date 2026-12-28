/**
 * The end of the intro (useFarewell.ts): its crystal lands exactly on Home's, the two together
 * never get weaker on the way, the night and Home are never seen through each other, and
 * nothing that goes wrong holds the end.
 */
import { act, renderHook } from '@testing-library/react-native';
import { router } from 'expo-router';
import { handover, homeShown } from '@/src/components/crystal/crystalHandover';
import { addAppEventListener } from '@/src/utils/appEvents';
import { endingArc } from '../EndingCrystal';
import { useFarewell } from '../useFarewell';

jest.unmock('react-native');
let mockStill = false;
/** The hook's shared values in their order: the time of the way (0–1), where to, the words. */
let mockShared: { value: unknown }[] = [];
/** What Reanimated would run with every frame. */
let mockFrame = () => {};
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    Easing: { linear: null },
    ReduceMotion: { Never: 'never' },
    makeMutable: (value: unknown) => ({ value }),
    useReducedMotion: () => mockStill,
    useSharedValue: (value: unknown) => {
      const ref = useRef(null);
      if (!ref.current) mockShared.push((ref.current = { value }));
      return ref.current;
    },
    withTiming: (to: number, { duration }: { duration: number }) => ({
      to,
      duration,
    }),
    interpolate: (
      x: number,
      [a, b]: [number, number],
      [from, to]: [number, number]
    ) => from + (to - from) * Math.min(1, Math.max(0, (x - a) / (b - a))),
    useAnimatedStyle: (style: () => object) => style,
    useAnimatedReaction: (
      prepare: () => unknown,
      react: (now: unknown, was: unknown) => void
    ) => {
      const was = useRef(null);
      mockFrame = () => {
        const now = prepare();
        react(now, was.current);
        was.current = now;
      };
    },
  };
});
jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), canDismiss: jest.fn(), dismissAll: jest.fn() },
}));
jest.mock('@/src/components/crystal/FloatingCrystal', () => ({
  FloatingCrystal: 'FloatingCrystal',
}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));

const SIZE = 1.3;
const arc = endingArc(SIZE);
const box = { x: 0, y: 130, width: 750, height: 178 };
const home = { cx: 351, cy: 402, radius: 137 };
const measure = jest.fn((done: (spot: typeof home) => void) => done(home));

interface Look {
  opacity: number;
  transform: { translateX?: number; translateY?: number; scale?: number }[];
}

function open() {
  const stage = {
    current: {
      measureInWindow: (done: (...at: number[]) => void) =>
        done(box.x, box.y, box.width, box.height),
    },
  } as never;
  const hook = renderHook(() => useFarewell(stage, SIZE));
  const over = jest.fn();
  return {
    ...hook,
    over,
    play: () =>
      act(() => {
        void hook.result.current.play().then(over);
      }),
    pass: (ms: number) =>
      act(async () => {
        await jest.advanceTimersByTimeAsync(ms);
      }),
    /** The picture at this part of the time. */
    look: (part: number): Look => {
      mockShared[0]!.value = part;
      mockFrame();
      return (hook.result.current.crystalStyle as unknown as () => Look)();
    },
    /** How much there is of the night and of Home's plain colour under it. */
    between: (part: number) => {
      mockShared[0]!.value = part;
      const { skyStyle, veilStyle } = hook.result.current as unknown as Record<
        'skyStyle' | 'veilStyle',
        () => { opacity: number }
      >;
      return { night: skyStyle().opacity, veil: veilStyle().opacity };
    },
  };
}

/** What happened on the way out, in its order. */
let steps: string[] = [];
let quiet = () => {};

beforeEach(() => {
  jest.useFakeTimers({ now: 1_000_000 });
  mockStill = false;
  mockShared = [];
  measure.mockReset().mockImplementation(done => done(home));
  steps = [];
  const step = (name: string) => () => void steps.push(name);
  (router.navigate as jest.Mock).mockReset().mockImplementation(step('home'));
  (router.dismissAll as jest.Mock)
    .mockReset()
    .mockImplementation(step('pages away'));
  (router.canDismiss as jest.Mock).mockReset().mockReturnValue(false);
  const heard = addAppEventListener('introLeaving', step('leaving'));
  quiet = () => heard.remove();
  handover.register(measure as never);
  handover.set('covered');
  homeShown.value = 1;
});
afterEach(() => {
  quiet();
  handover.register(null);
  handover.set('free');
  jest.useRealTimers();
});

it('lands with its arc exactly on that of Home, in its size', async () => {
  const { play, pass, look } = open();
  play();
  expect(homeShown.value).toBe(0); // from the first moment there is one crystal, this one
  await pass(200);
  expect(router.navigate).toHaveBeenCalledWith('/(tabs)');
  const [x, y, size] = look(1).transform;
  // The transform: moved, then scaled around the middle of its box.
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const scale = size!.scale!;
  expect(middle.x + x!.translateX!).toBeCloseTo(home.cx);
  expect(
    middle.y + y!.translateY! + (box.y + arc.cy - middle.y) * scale
  ).toBeCloseTo(home.cy);
  expect(arc.radius * scale).toBeCloseTo(home.radius);
  expect(look(0).transform[2]).toEqual({ scale: 1 });
});

it("gives way to Home's crystal only once that one is there", async () => {
  const { play, pass, look, result, over } = open();
  play();
  await pass(200);
  expect(handover.phase()).toBe('joining');
  expect(result.current).toMatchObject({ leaving: true, arriving: false });
  expect(look(0.5).opacity).toBe(1);
  expect(homeShown.value).toBe(0);
  const landed = look(1).transform;
  for (let step = 50; step <= 100; step++) {
    const { opacity, transform } = look(step / 100);
    // Never weaker together, and never two of them side by side.
    expect(Math.max(opacity, homeShown.value)).toBeGreaterThan(0.99);
    if (homeShown.value > 0) expect(transform).toEqual(landed);
  }
  expect(look(1).opacity).toBe(0);
  expect(homeShown.value).toBe(1);
  await pass(300);
  expect(result.current.arriving).toBe(false);
  await pass(150);
  expect(result.current.arriving).toBe(true); // the night is half gone
  expect(over).not.toHaveBeenCalled();
  await pass(1000);
  expect(over).toHaveBeenCalledTimes(1);
});

it('puts one plain moment between the night and Home', async () => {
  const { play, pass, between } = open();
  play();
  await pass(200);
  expect(between(0)).toEqual({ night: 1, veil: 1 });
  expect(between(0.5)).toEqual({ night: 0, veil: 1 });
  expect(between(1)).toEqual({ night: 0, veil: 0 });
  // Home never looks through the night.
  for (let part = 0; part <= 1; part += 0.01) {
    const { night, veil } = between(part);
    if (veil < 1) expect(night).toBe(0);
  }
});

it('lets the words go at once, however long Home takes, and the button before them', () => {
  handover.register(null);
  const { play, result, look } = open();
  play();
  const { to, duration } = mockShared[2]!.value as {
    to: number;
    duration: number;
  };
  expect(to).toBe(1);
  // Gone before the crystal, which sets off slowly, has come any way down.
  const start = mockShared[1]!;
  start.value = { x: 0, y: 200, scale: 0.7 };
  expect(look(duration / 1400).transform[1]!.translateY).toBeLessThan(20);
  const seen = (which: 'buttonStyle' | 'wordsStyle', part: number) => {
    mockShared[2]!.value = part;
    return (result.current[which] as unknown as () => { opacity: number })()
      .opacity;
  };
  expect(seen('buttonStyle', 0)).toBe(1);
  expect(seen('buttonStyle', 0.4)).toBe(0);
  expect(seen('wordsStyle', 0.4)).toBeGreaterThan(0.5);
  expect(seen('wordsStyle', 1)).toBe(0);
});

it('tells the badge first, and leaves no page open over Home', () => {
  (router.canDismiss as jest.Mock).mockReturnValue(true);
  const { play } = open();
  play();
  expect(steps).toEqual(['leaving', 'pages away', 'home']);
});

it('sends no page away when there is none', () => {
  const { play } = open();
  play();
  expect(steps).toEqual(['leaving', 'home']);
});

it.each([
  ['above', 100],
  ['below', 1400],
])('does not fly to a place out of sight (%s)', async (_where, cy) => {
  measure.mockImplementation(done => done({ ...home, cy }));
  const { play, pass, look } = open();
  play();
  await pass(2000);
  expect(look(0.4).transform).toEqual([]);
  expect(homeShown.value).toBe(1);
});

it("fades in its place when Home's crystal is nowhere to be found", async () => {
  handover.register(null);
  const { play, pass, look, over, result } = open();
  play();
  await pass(850);
  expect(result.current.leaving).toBe(false);
  await pass(200);
  expect(result.current.leaving).toBe(true);
  expect(homeShown.value).toBe(1);
  expect(look(0.5).transform).toEqual([]);
  expect(look(1).opacity).toBe(0);
  await pass(600);
  expect(over).toHaveBeenCalledTimes(1);
});

it('does not fly with reduced motion, nor does it look for the place', async () => {
  mockStill = true;
  const { play, pass, look, over } = open();
  play();
  await pass(10);
  expect(measure).not.toHaveBeenCalled();
  // Home's crystal is the same one from the first moment it can be seen.
  expect(handover.phase()).toBe('joining');
  expect(look(1)).toEqual({ opacity: 0, transform: [] });
  expect(homeShown.value).toBe(1);
  await pass(660);
  expect(over).toHaveBeenCalledTimes(1);
});

it('is back as it was when the end could not be written', async () => {
  const { play, pass, look, result } = open();
  play();
  await pass(1200);
  act(() => result.current.undo());
  expect(result.current).toMatchObject({ leaving: false, arriving: false });
  expect(handover.phase()).toBe('covered');
  expect(mockShared[0]!.value).toBe(0);
  expect(mockShared[2]!.value).toBe(0); // the words are there again
  expect(look(0)).toEqual({ opacity: 1, transform: [] });
});

it('goes nowhere once the ending is no longer there', async () => {
  const { play, pass, unmount } = open();
  unmount();
  play();
  await pass(1200);
  expect(steps).toEqual([]);
  expect(handover.phase()).toBe('covered');
});
