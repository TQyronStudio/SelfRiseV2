/**
 * The lights over Home (technical-guides:Home.md, rule 8): nothing is there without one, and
 * a light's time runs from the moment it is on screen.
 */
import React from 'react';
import { Animated, StyleSheet, type ViewStyle } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { createHabitLights, FADE_MS, FLIGHT_MS, LINGERS_MS } from '../habitLights';
import { HabitLightLayer } from '../HabitLightLayer';

// The global setup replaces react-native with a few stubs; this test renders.
jest.unmock('react-native');
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));

const way = { from: { x: 60, y: 700 }, to: { x: 200, y: 400 }, color: '#000000' };
/** What hangs on a clock, as the page sees it. */
type Moving = { __getValue: () => number };

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('is empty until a light flies, starts its time as it appears, and is empty again', () => {
  const lights = createHabitLights();
  const view = render(<HabitLightLayer lights={lights} />);
  expect(view.toJSON()).toBeNull();

  act(() => lights.launch('a', way));
  expect(view.toJSON()).not.toBeNull();
  act(() => jest.advanceTimersByTime(FLIGHT_MS - 1));
  expect(lights.waiting().has('a')).toBe(true);
  act(() => jest.advanceTimersByTime(1));
  expect(lights.waiting().has('a')).toBe(false);
  // The tail still arrives, and on a busy phone the light itself.
  act(() => jest.advanceTimersByTime(FADE_MS));
  expect(view.toJSON()).not.toBeNull();
  act(() => jest.advanceTimersByTime(LINGERS_MS));
  expect(view.toJSON()).toBeNull();
});

it('is out of the way of fingers and screen readers', () => {
  const lights = createHabitLights();
  const view = render(<HabitLightLayer lights={lights} />);
  act(() => lights.launch('a', way));
  const layer = view.toJSON() as { props: Record<string, unknown> };
  expect(layer.props).toMatchObject({
    pointerEvents: 'none',
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants',
  });
});

it('is a dot of light on Home, and a star in the window of the finished monthly challenge', () => {
  const stars = (asked: { star?: boolean }) => {
    const lights = createHabitLights();
    const view = render(<HabitLightLayer lights={lights} {...asked} />);
    act(() => lights.launch('a', way));
    return JSON.stringify(view.toJSON()).split('"Ionicons"').length - 1;
  };
  // Home does not ask for anything.
  expect(stars({})).toBe(0);
  // One: the head. The dots of the tail stay dots.
  expect(stars({ star: true })).toBe(1);
});

it('shows the whole star: larger than its head, it needs a size of its own', () => {
  const lights = createHabitLights();
  const view = render(<HabitLightLayer lights={lights} star />);
  act(() => lights.launch('a', way));
  const { size, style } = view.UNSAFE_getByType('Ionicons' as never).props as { size: number; style: ViewStyle };
  expect(style).toMatchObject({ width: size, height: size });
});

it('goes out into the crystal while still flying, on a thin bar only once it is there', () => {
  // The native driver never writes back to JS: its clock is set by hand here.
  let clock: Animated.Value | undefined;
  const timing = jest.spyOn(Animated, 'timing').mockImplementation(value => {
    clock = value as Animated.Value;
    return { start: () => undefined, stop: () => undefined } as unknown as Animated.CompositeAnimation;
  });
  const headAt = (ms: number, asked: { toTheEnd?: boolean }) => {
    const lights = createHabitLights();
    const view = render(<HabitLightLayer lights={lights} {...asked} />);
    act(() => lights.launch('a', way));
    // The spark flies in front of its tail: it is the last one.
    const head = view.UNSAFE_getAllByType(Animated.View).at(-1);
    clock!.setValue(ms);
    const { opacity } = StyleSheet.flatten(head.props.style) as { opacity: unknown };
    return (opacity as { __getValue: () => number }).__getValue();
  };
  expect(headAt(FLIGHT_MS / 2, {})).toBe(1);
  expect(headAt(FLIGHT_MS, {})).toBe(0);
  expect(headAt(FLIGHT_MS, { toTheEnd: true })).toBe(1);
  // And it does go out.
  expect(headAt(FLIGHT_MS + FADE_MS, { toTheEnd: true })).toBe(0);
  timing.mockRestore();
});

it('flies on the clock of what it lights when it is given one, and leaves the running to it', () => {
  const timing = jest.spyOn(Animated, 'timing');
  timing.mockClear();
  const lights = createHabitLights();
  const view = render(<HabitLightLayer lights={lights} toTheEnd />);
  const clock = new Animated.Value(0);
  act(() => lights.launch('a', { ...way, clock }));
  // Two clocks started at once drift apart on a busy phone: the point was lit before its light came.
  expect(timing).not.toHaveBeenCalled();
  const head = view.UNSAFE_getAllByType(Animated.View).at(-1);
  const style = StyleSheet.flatten(head.props.style) as {
    transform: { translateX?: Moving; translateY?: Moving }[];
  };
  const where = (ms: number) => {
    clock.setValue(ms);
    return [style.transform[0]!.translateX!.__getValue(), style.transform[1]!.translateY!.__getValue()];
  };
  expect(where(0)).toEqual([way.from.x, way.from.y]);
  const [x, y] = where(FLIGHT_MS);
  expect(x).toBeCloseTo(way.to.x);
  expect(y).toBeCloseTo(way.to.y);
  // Its time in the list runs all the same.
  act(() => jest.advanceTimersByTime(FLIGHT_MS));
  expect(lights.waiting().size).toBe(0);
  timing.mockRestore();
});

it('takes on the colour of what it lights only in its last moments', () => {
  let clock: Animated.Value | undefined;
  const timing = jest.spyOn(Animated, 'timing').mockImplementation(value => {
    clock = value as Animated.Value;
    return { start: () => undefined, stop: () => undefined } as unknown as Animated.CompositeAnimation;
  });
  const lights = createHabitLights();
  const view = render(<HabitLightLayer lights={lights} toTheEnd />);
  act(() => lights.launch('a', { ...way, color: '#2F7BF6', turns: '#E9A63A' }));
  type Dot = { width: number; boxShadow?: string; opacity: Moving; transform: { translateY: Moving }[] };
  const dots: Dot[] = view.UNSAFE_getAllByType(Animated.View).map(dot => StyleSheet.flatten(dot.props.style));
  const blue = dots.filter(dot => dot.boxShadow?.includes('47, 123, 246'));
  const gold = dots.filter(dot => dot.boxShadow?.includes('233, 166, 58'));
  const [spark, ...others] = dots.filter(dot => !dot.boxShadow);
  // The spark and its tail in both colours, and the bare spark. The heads fly in front.
  expect([blue.length, gold.length, others.length]).toEqual([5, 5, 0]);
  expect(dots.slice(-3)).toEqual([blue.at(-1), spark, gold.at(-1)]);

  const seen = (dot: Dot) => dot.opacity.__getValue();
  const brightest = (all: Dot[], ms: number) => {
    clock!.setValue(ms);
    return Math.max(...all.map(seen));
  };
  expect([blue, gold].map(all => brightest(all, FLIGHT_MS / 2))).toEqual([1, 0]);
  expect(brightest(gold, FLIGHT_MS)).toBe(1);
  expect(brightest(dots, FLIGHT_MS + FADE_MS)).toBe(0);

  // Blue and gold over each other are grey. They pass each other nearly out, dot by dot, and
  // nothing blue gets as far as the golden star, neither the spark nor its tail.
  let together = 0;
  let nearest = Infinity;
  let dimmest = 1;
  for (let ms = 50; ms <= FLIGHT_MS + FADE_MS; ms += 5) {
    if (brightest([spark!], ms) < 1 && ms <= FLIGHT_MS) dimmest = 0;
    blue.forEach((dot, i) => {
      together = Math.max(together, Math.min(seen(dot), seen(gold[i]!)));
      if (seen(dot) > 0) nearest = Math.min(nearest, dot.transform[1]!.translateY.__getValue() - way.to.y);
    });
  }
  expect(together).toBeLessThan(0.25);
  expect(nearest).toBeGreaterThan(24);
  expect(dimmest).toBe(1);
  timing.mockRestore();
});
