/**
 * The circle that closes in the window "Goal reached" (goalRingLogic.ts, GoalRing.tsx).
 */
import * as fs from 'fs';
import * as path from 'path';
import React from 'react';
import { render } from '@testing-library/react-native';
import { Animated, StyleSheet, ViewStyle } from 'react-native';
import { lastNote } from '@/src/constants/feel';
import { clockRollMs } from '@/src/components/ui/RollingNumber';
import { GoalRing, useRingClock } from '../GoalRing';
import {
  RING_CLOSES_MS,
  RING_FEEL_MS,
  RING_REWARD_MS,
  RING_SCENE_MS,
  RING_STARTS_MS,
  ringPassesAt,
  ringTurn,
} from '../goalRingLogic';

jest.unmock('react-native');
let mockStill = false;
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  useReducedMotion: () => mockStill,
}));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
// Behind RollingNumber, of which only the length of a roll is read here.
jest.mock('@/src/components/ui/primitives', () => ({}));
jest.mock('@/src/components/ui/scrollChoreography', () => ({}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
let mockMode = 'light';
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({
    mode: mockMode,
    c: { surface: '#surface', track: '#track', textFaint: '#faint' },
  }),
}));

const COLOR = '#2F7BF6';
const start = jest.fn();
const stop = jest.fn();
let timing: jest.SpyInstance;

beforeEach(() => {
  mockStill = false;
  mockMode = 'light';
  jest.clearAllMocks();
  timing = jest
    .spyOn(Animated, 'timing')
    .mockReturnValue({ start, stop, reset: jest.fn() });
});
afterEach(() => jest.restoreAllMocks());

it('the light sets off once the window stands, gathers speed and closes the circle', () => {
  expect(ringPassesAt(0)).toBe(RING_STARTS_MS);
  expect(ringPassesAt(1)).toBe(RING_CLOSES_MS);
  const [first, second, third, last] = [0.25, 0.5, 0.75, 1].map(ringPassesAt);
  expect(second! - first!).toBeGreaterThan(third! - second!);
  expect(third! - second!).toBeGreaterThan(last! - third!);
});

it('the last note of the sound meets the closing, and the reward follows it', () => {
  expect(RING_FEEL_MS + lastNote('complete')).toBe(RING_CLOSES_MS);
  expect(RING_REWARD_MS).toBeGreaterThan(RING_CLOSES_MS);
  // Nobody is kept waiting for it.
  expect(RING_CLOSES_MS).toBeLessThanOrEqual(1200);
  // Its last digit is there before the clock stops ("+10,000 XP").
  expect(RING_REWARD_MS + clockRollMs(5)).toBeLessThanOrEqual(RING_SCENE_MS);
});

it('one half of the line hands over to the other exactly at the bottom', () => {
  const { inputRange, outputRange } = ringTurn(degrees =>
    Math.min(180, degrees)
  );
  const bottom = inputRange.indexOf(ringPassesAt(0.5));
  expect(outputRange[bottom]).toBe('180deg');
  expect(Number.parseFloat(outputRange[bottom - 1]!)).toBeLessThan(180);
  expect([...inputRange].sort((a, b) => a - b)).toEqual(inputRange);
});

type Node = { type: unknown; props: { style?: unknown }; parent: Node | null };
const styleOf = (node: Node) =>
  (StyleSheet.flatten(node.props.style as ViewStyle) ?? {}) as ViewStyle & {
    transform?: Record<string, unknown>[];
  };

const Scene = () => (
  <GoalRing icon="school" color={COLOR} clock={useRingClock()} />
);

/** What the picture shows at a moment of its clock. */
function open() {
  const view = render(<Scene />);
  const clock = timing.mock.calls[0]?.[0] as Animated.Value | undefined;
  const at = (ms: number | null) => {
    if (ms !== null) clock!.setValue(ms);
    view.rerender(<Scene />);
    const views: Node[] = view.UNSAFE_root.findAll(
      (n: Node) => n.type === 'View'
    );
    const turns = views.flatMap(n => styleOf(n).transform?.[0]?.rotate ?? []);
    const disc = views
      .map(styleOf)
      .find(s => s.backgroundColor === COLOR && s.transform)!;
    const symbols = view
      .UNSAFE_getAllByType('Ionicons' as never)
      .map((n: Node) => {
        let up = n.parent;
        while (up && up.type !== 'View') up = up.parent;
        return styleOf(up!).opacity;
      });
    const light = views
      .map(styleOf)
      .find(s => s.boxShadow && s.backgroundColor)!;
    // The notches stand together in one layer; their lit faces are the only ones with an opacity.
    const lit = views
      .map(styleOf)
      .filter(s => s.borderWidth === 2 && s.opacity !== undefined)
      .map(s => s.opacity);
    // The white line over the closed ring.
    const flash = views
      .map(styleOf)
      .find(s => s.borderWidth === 10 && s.borderColor === '#FFFFFF')!;
    return {
      flash: flash.opacity,
      drawn: [turns[0], turns[1]],
      light: { at: turns[turns.length - 1], opacity: light.opacity },
      lit,
      filled: disc.transform![0]!.scale,
      symbols,
    };
  };
  return { at };
}

it('runs on one native clock from the first moment', () => {
  open();
  expect(timing).toHaveBeenCalledTimes(1);
  expect(timing.mock.calls[0]![1]).toMatchObject({
    toValue: RING_SCENE_MS,
    duration: RING_SCENE_MS,
    useNativeDriver: true,
  });
  expect(start).toHaveBeenCalledTimes(1);
});

it('draws the line behind the light; where it closes, the symbol fills with the colour', () => {
  const { at } = open();
  expect(at(0)).toEqual({
    flash: 0,
    drawn: ['0deg', '0deg'],
    light: { at: '0deg', opacity: 0 },
    lit: [0, 0, 0],
    filled: 0,
    symbols: [1, 0],
  });
  expect(at(ringPassesAt(0.5) + 50)).toMatchObject({
    drawn: ['180deg', expect.stringMatching(/^\d/)],
    light: { opacity: 1 },
    lit: [1, 1, 0],
    filled: 0,
    symbols: [1, 0],
  });
  expect(at(RING_SCENE_MS)).toEqual({
    flash: 0,
    drawn: ['180deg', '180deg'],
    light: { at: '360deg', opacity: 0 },
    lit: [1, 1, 1],
    filled: 1,
    symbols: [0, 1],
  });
});

it('closes in full colour on white, and blazes on the dark card', () => {
  expect(open().at(RING_CLOSES_MS + 45).flash).toBe(0);
  jest.clearAllMocks();
  mockMode = 'dark';
  expect(open().at(RING_CLOSES_MS + 45).flash).toBeGreaterThan(0.5);
});

it('goes along a line in the colour of the goal, not over an empty place', () => {
  const view = render(<Scene />);
  const lines = view.UNSAFE_root.findAll((n: Node) => n.type === 'View')
    .map(styleOf)
    .filter((s: ViewStyle) => s.borderWidth === 10 && s.opacity === undefined)
    .map((s: ViewStyle) => s.borderColor);
  expect(lines[0]).toBe('rgba(47, 123, 246, 0.28)');
});

it('with reduced motion it is whole at once and nothing runs', () => {
  mockStill = true;
  const { at } = open();
  expect(timing).not.toHaveBeenCalled();
  expect(at(null)).toMatchObject({
    drawn: ['180deg', '180deg'],
    filled: 1,
    symbols: [0, 1],
  });
});

// Skia builds its shaders on the main thread the first time they are drawn (2026-12-29).
it('is drawn without Skia', () => {
  const code = fs.readFileSync(
    path.resolve(__dirname, '../GoalRing.tsx'),
    'utf8'
  );
  expect(code).not.toMatch(/from '@shopify\/react-native-skia'/);
});
