/**
 * The one clock of a light and of everything it lights up (lightClock.ts): nothing on it may
 * wait for JavaScript.
 */
import * as fs from 'fs';
import * as path from 'path';
import { Animated } from 'react-native';
import { along, runLightClock, SETTLED_MS, swell } from '../lightClock';

jest.unmock('react-native');

/** What an interpolation gives at each of these moments. */
const at = (make: (clock: Animated.Value) => unknown, moments: number[]) => {
  const clock = new Animated.Value(0);
  const value = make(clock) as { __getValue: () => number };
  return moments.map(ms => {
    clock.setValue(ms);
    return value.__getValue();
  });
};

it('goes between two moments along its easing, and stays before and after them', () => {
  const run = (clock: Animated.Value) => along(clock, [100, 300], [10, 30]);
  expect(at(run, [0, 100, 200, 300, 900])).toEqual([10, 10, 20, 30, 30]);
  const eased = at(
    clock => along(clock, [0, 100], [0, 1], t => t * t),
    [25, 50, 75]
  );
  [0.0625, 0.25, 0.5625].forEach((value, i) =>
    expect(eased[i]).toBeCloseTo(value, 5)
  );
});

it('swells at its moment, and has settled in time', () => {
  const s = (clock: Animated.Value) => swell(clock, 500, 1.9);
  const [before, start, peak, end, later] = at(s, [
    0,
    500,
    600,
    500 + SETTLED_MS,
    3000,
  ]);
  expect([before, start, end, later]).toEqual([1, 1, 1, 1]);
  expect(peak).toBeCloseTo(1.9, 5);
  const all = at(
    s,
    Array.from({ length: 65 }, (_, i) => 500 + i * 10)
  );
  expect(Math.max(...all)).toBeCloseTo(1.9, 5);
  // It swings back under its size, but never turns inside out.
  expect(Math.min(...all)).toBeGreaterThan(0.6);
  expect(Math.min(...all)).toBeLessThan(1);
});

it('runs on the native driver from the first moment', () => {
  const start = jest.fn();
  const stop = jest.fn();
  const timing = jest
    .spyOn(Animated, 'timing')
    .mockReturnValue({ start, stop, reset: jest.fn() });
  const clock = new Animated.Value(0);
  const end = runLightClock(clock, 1200);
  expect(timing).toHaveBeenCalledWith(
    clock,
    expect.objectContaining({
      toValue: 1200,
      duration: 1200,
      useNativeDriver: true,
    })
  );
  expect(timing.mock.calls[0]![1]).not.toHaveProperty('delay');
  expect(start).toHaveBeenCalledTimes(1);
  end();
  expect(stop).toHaveBeenCalledTimes(1);
  timing.mockRestore();
});

// In React Native's Animated a delay and a sequence go through JavaScript, which is busy just then.
it('what a light lights up has no other animation of its own', () => {
  const root = path.resolve(__dirname, '../../../..');
  for (const file of [
    'src/components/goals/page/GoalTrack.tsx',
    'src/components/journal/TodayCard.tsx',
    'src/components/moments/GoalRing.tsx',
    'src/components/ui/Bloom.tsx',
    'src/components/ui/lightClock.ts',
  ]) {
    const code = fs.readFileSync(path.join(root, file), 'utf8');
    expect([
      file,
      code.match(/Animated\.(sequence|delay|stagger|spring)\(/g),
    ]).toEqual([file, null]);
    expect([file, code.match(/\bdelay:/g)]).toEqual([file, null]);
  }
});
