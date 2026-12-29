/**
 * The lights over Home (technical-guides:Home.md, rule 8): nothing is there without one, and
 * a light's time runs from the moment it is on screen.
 */
import React from 'react';
import type { ViewStyle } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { createHabitLights, FADE_MS, FLIGHT_MS } from '../habitLights';
import { HabitLightLayer } from '../HabitLightLayer';

// The global setup replaces react-native with a few stubs; this test renders.
jest.unmock('react-native');
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));

const way = { from: { x: 60, y: 700 }, to: { x: 200, y: 400 }, color: '#000000' };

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
  // The tail still arrives.
  expect(view.toJSON()).not.toBeNull();
  act(() => jest.advanceTimersByTime(FADE_MS));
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
