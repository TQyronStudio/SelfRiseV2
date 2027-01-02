/**
 * The birth of a crystal (useBirth.ts), as the end of the intro plays it: one light for each
 * thing the user really made, the sound that meets the flash, and nobody has to wait for it.
 */
import { act, renderHook } from '@testing-library/react-native';
import {
  FADE_MS,
  FLIGHT_MS,
  LINGERS_MS,
} from '@/src/components/home/habitLights';
import { feel } from '@/src/services/feelService';
import type { FeelMoment } from '@/src/constants/feel';
import { ENDING_PACE } from '@/src/components/onboarding/EndingCrystal';
import { useBirth } from '../useBirth';

jest.unmock('react-native');
let mockStill = false;
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    useReducedMotion: () => mockStill,
    useSharedValue: (value: unknown) => useRef({ value }).current,
  };
});
jest.mock('@/src/components/crystal/FloatingCrystal', () => ({
  FloatingCrystal: 'FloatingCrystal',
}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));

const things = [
  { id: 'gratitude', color: '#222222' },
  { id: 'habit', color: '#111111' },
];
const view = {
  measureInWindow: (done: (...box: number[]) => void) => done(20, 500, 32, 32),
} as never;
/** The big sound of the flash (a light that lands only ticks). */
const heard = () =>
  (feel as jest.Mock).mock.calls.filter(([moment]) => moment !== 'tap');
const ticks = () =>
  (feel as jest.Mock).mock.calls.filter(([moment]) => moment === 'tap');

function open(made = things) {
  const hook = renderHook(
    ({ ready, moment }: { ready: boolean; moment: FeelMoment | null }) =>
      useBirth({ things: made, middle: 67, pace: ENDING_PACE, ready, moment }),
    {
      initialProps: {
        ready: false,
        moment: 'trophyWindow' as FeelMoment | null,
      },
    }
  );
  (hook.result.current.rootRef as { current: unknown }).current = view;
  (hook.result.current.stageRef as { current: unknown }).current = view;
  made.forEach(thing => hook.result.current.from(thing.id)(view));
  /** The layer has drawn whatever is new in the air. */
  const draw = () =>
    act(() =>
      hook.result.current.lights
        .flights()
        .forEach(f => hook.result.current.lights.drawn(f.key))
    );
  const pass = (ms: number) => {
    for (let left = ms; left > 0; left -= 10) {
      act(() => jest.advanceTimersByTime(10));
      draw();
    }
  };
  return {
    ...hook,
    pass,
    begin: () => hook.rerender({ ready: true, moment: 'trophyWindow' }),
    goOn: () => hook.rerender({ ready: true, moment: null }),
  };
}

beforeEach(() => {
  jest.useFakeTimers();
  mockStill = false;
  (feel as jest.Mock).mockClear();
});
afterEach(() => jest.useRealTimers());

it('takes a light from each thing they made, one after another, and then flares up', () => {
  const { result, pass, begin } = open();
  pass(3000);
  expect(result.current).toMatchObject({ landed: 0, share: 0, flared: false }); // the facts first
  begin();
  // The words have come by now.
  pass(1380);
  expect(result.current.lights.flights()).toHaveLength(0);
  pass(20 + FLIGHT_MS + 30);
  expect(result.current).toMatchObject({
    landed: 1,
    share: 0.5,
    flared: false,
  });
  pass(430);
  expect(result.current).toMatchObject({ landed: 2, share: 1 });
  expect(ticks()).toHaveLength(2);
  pass(FADE_MS + 30);
  expect(result.current).toMatchObject({ flared: false, born: false });
  pass(LINGERS_MS);
  expect(result.current.lights.flights()).toHaveLength(0);
});

it('sends the light of a thing scrolled away from the edge of what is seen', () => {
  const { result, pass, begin } = open();
  // jest's window is 1334 high; this one lies under the button.
  result.current.from('gratitude')({
    measureInWindow: (done: (...box: number[]) => void) =>
      done(20, 1900, 32, 32),
  } as never);
  begin();
  pass(1410);
  expect(result.current.lights.flights()[0]).toMatchObject({
    from: { y: 1334 - 210 },
  });
});

it('flashes with the last note of the sound, and only then lets the rest come', () => {
  const { result, pass, begin } = open([]);
  begin();
  // Grown at 1150, a breath of 420: now it heats up. The flash is 460 later; the last note
  // of the trophies' sound comes 140 after its start.
  pass(1560);
  expect(result.current.flared).toBe(false);
  pass(20);
  expect(result.current).toMatchObject({ flared: true, born: false });
  pass(300);
  expect(heard()).toHaveLength(0);
  pass(40);
  expect(heard()).toEqual([['trophyWindow']]);
  expect(result.current.born).toBe(false);
  pass(140);
  expect(result.current.born).toBe(true);
  expect(ticks()).toHaveLength(0); // every step was skipped: no light came
});

it('is silent for somebody who has gone on to the question', () => {
  const { result, pass, begin, goOn } = open();
  begin();
  pass(1000);
  goOn();
  act(() => result.current.hurry());
  pass(3000);
  expect(result.current.born).toBe(true);
  expect(heard()).toHaveLength(0);
});

it('begins nothing new on the way to Home', () => {
  const { result, pass, begin } = open();
  begin();
  pass(1200);
  act(() => result.current.calm());
  expect(result.current).toMatchObject({ landed: 2, share: 1 });
  pass(3000);
  expect(result.current).toMatchObject({ flared: false, born: false });
  expect(heard()).toHaveLength(0);
});

it('everything arrives at once when the user goes on', () => {
  const { result, pass, begin } = open();
  begin();
  pass(1200);
  act(() => result.current.hurry());
  expect(result.current).toMatchObject({ landed: 2, share: 1 });
  expect(result.current.lights.flights()).toHaveLength(0);
  pass(2000);
  expect(result.current.born).toBe(true);
  expect(heard()).toHaveLength(1);
});

it('has grown before it flares up, however fast the user goes on', () => {
  const { result, pass, begin } = open();
  begin();
  pass(100);
  act(() => result.current.hurry());
  pass(900);
  expect(result.current.flared).toBe(false);
  pass(700);
  expect(result.current.flared).toBe(true);
});

it('a user who does not wait even for its beginning is not sent the lights after all', () => {
  const { result, pass, begin } = open();
  act(() => result.current.hurry());
  begin();
  for (let ms = 0; ms < 2600; ms += 50) {
    pass(50);
    expect(result.current.lights.flights()).toHaveLength(0);
    expect(result.current.share).toBe(1);
  }
  expect(result.current.born).toBe(true);
});

it('a light measured while the user goes on does not leave any more', () => {
  const { result, pass, begin } = open();
  let measured = () => {};
  result.current.from('gratitude')({
    measureInWindow: (done: (...box: number[]) => void) => {
      measured = () => done(20, 500, 32, 32);
    },
  } as never);
  begin();
  pass(1410);
  act(() => result.current.hurry());
  act(() => measured());
  expect(result.current.lights.flights()).toHaveLength(0);
  expect(result.current.share).toBe(1);
});

it('with reduced motion is simply there', () => {
  mockStill = true;
  const { result, pass, begin } = open();
  begin();
  expect(result.current.share).toBe(1);
  expect(result.current.lights.flights()).toHaveLength(0);
  pass(20);
  expect(result.current.born).toBe(true);
  expect(heard()).toHaveLength(1);
});
