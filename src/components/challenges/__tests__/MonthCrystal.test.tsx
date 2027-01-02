/**
 * The crystal of a finished month (MonthCrystal.tsx): at first a small seed, every star of the
 * challenge flies into it and pushes out more of it, the last one brings the flare with the sound, and leaving the window silences it.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { FADE_MS, FLIGHT_MS } from '@/src/components/home/habitLights';
import { feel } from '@/src/services/feelService';
import type { Birth } from '@/src/components/crystal/useBirth';
import {
  MonthCrystal,
  monthCrystalScale,
  MONTH_CRYSTAL_TALL,
  starId,
  starSendsAt,
  useMonthBirth,
} from '../MonthCrystal';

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
let mockShown: Record<string, unknown> = {};
jest.mock('@/src/components/crystal/FloatingCrystal', () => ({
  FloatingCrystal: (props: Record<string, unknown>) => {
    mockShown = props;
    return null;
  },
}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));

const box = {
  measureInWindow: (done: (...at: number[]) => void) => done(20, 300, 30, 30),
} as never;
const heard = () =>
  (feel as jest.Mock).mock.calls.map(([moment]) => moment as string);

function open(stars: number) {
  let birth!: Birth;
  const launched: string[] = [];
  const Window = () => {
    birth = useMonthBirth({ stars, color: '#F5B731', scale: 1 });
    return (
      <MonthCrystal birth={birth} month="2027-02-01" stars={stars} scale={1} />
    );
  };
  const view = render(<Window />);
  const stage = view.UNSAFE_root.findAll(
    (node: { props: { onLayout?: unknown } }) =>
      typeof node.props.onLayout === 'function'
  )[0]!;
  act(() =>
    stage.props.onLayout({
      nativeEvent: { layout: { width: 320, height: 160 } },
    })
  );
  (birth.rootRef as { current: unknown }).current = box;
  (birth.stageRef as { current: unknown }).current = box;
  for (let n = 1; n <= stars; n++) birth.from(starId(n))(box);
  const pass = (ms: number) => {
    for (let left = ms; left > 0; left -= 10)
      act(() => {
        jest.advanceTimersByTime(10);
        birth.lights.flights().forEach(flight => {
          if (!launched.includes(flight.id)) launched.push(flight.id);
          birth.lights.drawn(flight.key);
        });
      });
  };
  return { pass, launched, now: () => birth };
}

beforeEach(() => {
  jest.useFakeTimers();
  mockStill = false;
  mockShown = {};
  (feel as jest.Mock).mockClear();
});
afterEach(() => jest.useRealTimers());

it('grows out of a seed by the stars of the challenge, one by one, and flares up with the last one', () => {
  const window = open(3);
  window.pass(starSendsAt(1) - 40);
  expect(window.launched).toEqual([]);
  expect(mockShown).toMatchObject({ hue: 'amethyst-other', unlit: false });
  const seed = mockShown.growTo as number;
  const dim = mockShown.day as number;
  expect(seed).toBeLessThan(0.3);

  window.pass(60 + FLIGHT_MS + 20);
  expect(mockShown).toMatchObject({ done: 1, level: 1 });
  expect(mockShown.growTo as number).toBeGreaterThan(seed);
  expect(mockShown.growTo as number).toBeLessThan(0.6);
  window.pass(2 * (starSendsAt(2) - starSendsAt(1)) + 20);
  expect(window.launched).toEqual(['star-1', 'star-2', 'star-3']);
  expect(mockShown).toMatchObject({ done: 3, level: 1, growTo: 1 });
  const bright = mockShown.day as number;
  expect(bright).toBeGreaterThan(dim);
  // Stronger and stronger in the hand.
  expect(heard()).toEqual(['tap', 'press', 'check']);
  expect(window.now().born).toBe(false);

  // A breath before the flash: the light draws in, and only then it shines.
  for (let i = 0; i < 200 && !window.now().flared; i++) window.pass(10);
  expect(mockShown.day as number).toBeLessThan(bright);
  window.pass(FADE_MS + 1000);
  expect(mockShown).toMatchObject({ level: 2, grand: true, gold: false });
  expect(mockShown.day as number).toBeGreaterThan(bright);
  expect(window.now().born).toBe(true);
  expect(heard()).toEqual(['tap', 'press', 'check', 'challengeDone']);
});

it('in the hardest month every star still adds something, the last one the most', () => {
  const window = open(5);
  const grown: number[] = [];
  for (let i = 0; i < 400 && window.now().landed < 5; i++) {
    window.pass(10);
    if (grown.length <= window.now().landed)
      grown.push(mockShown.growTo as number);
  }
  expect(grown).toHaveLength(6);
  // All shards are out at about 0.6 (crystalUniforms.ts): the fourth star must stay under it.
  expect(grown[4]!).toBeLessThan(0.5);
  expect(grown[5]).toBe(1);
});

it('the hardest month is not a long wait', () => {
  const window = open(5);
  window.pass(4900);
  expect(window.now().born).toBe(true);
});

it('leaving the window lets nothing begin and nothing sound', () => {
  const window = open(3);
  window.pass(starSendsAt(1) + 40);
  window.now().leave();
  window.pass(4000);
  expect(window.launched).toEqual(['star-1']);
  expect(heard()).toEqual([]);
  expect(mockShown.level).toBe(1);
});

it('left between the flare and its flash, the sound does not come after it', () => {
  const window = open(1);
  for (let i = 0; i < 400 && !window.now().flared; i++) window.pass(10);
  expect(window.now().flared).toBe(true);
  window.now().leave();
  window.pass(2000);
  expect(heard()).toEqual(['check']);
});

it('with reduced motion it is simply there, lit, with its sound', () => {
  mockStill = true;
  const window = open(4);
  expect(mockShown).toMatchObject({ unlit: false });
  window.pass(30);
  expect(window.launched).toEqual([]);
  expect(window.now().born).toBe(true);
  expect(heard()).toEqual(['challengeDone']);
});

it('leaves the reward its place', () => {
  expect(monthCrystalScale(900, 500)).toBe(1.35);
  expect(monthCrystalScale(620, 500)).toBeCloseTo(120 / MONTH_CRYSTAL_TALL);
  // Never so small that it is an icon again.
  expect(monthCrystalScale(500, 500)).toBeGreaterThan(0.6);
});
