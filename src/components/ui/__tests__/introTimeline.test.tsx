/**
 * The entrance of a page (introTimeline.tsx) plays once: the tabs stay mounted, only asleep
 * (`freezeOnBlur`), and React runs the layout effects of a page again when it wakes up. Until
 * 2026-12-28 every return to a tab blinked and put the whole page together from nothing.
 */
import React, { Suspense } from 'react';
import { render } from '@testing-library/react-native';
import { IntroProvider, type IntroClock } from '../introTimeline';

const mockTiming = jest.fn(
  (to: number, _config: unknown, _done: unknown) => to
);
jest.mock('react-native-reanimated', () => {
  const { useState } = jest.requireActual('react');
  return {
    Easing: { linear: 'linear', out: () => 'out', quad: 'quad' },
    useSharedValue: (value: number) => useState(() => ({ value }))[0],
    withTiming: (to: number, config: unknown, done: unknown) =>
      mockTiming(to, config, done),
  };
});
jest.mock('react-native-worklets', () => ({ scheduleOnRN: jest.fn() }));

/** What the tabs do with a page nobody sees (react-freeze): it waits for what never comes. */
const never = { then() {} };
function Asleep({
  asleep,
  children,
}: {
  asleep: boolean;
  children: React.ReactNode;
}) {
  if (asleep) throw never;
  return children;
}
const page = (asleep: boolean, playKey = 0, clock?: IntroClock) => (
  <Suspense fallback={null}>
    <Asleep asleep={asleep}>
      <IntroProvider kind="settle" playKey={playKey} clock={clock}>
        {null}
      </IntroProvider>
    </Asleep>
  </Suspense>
);

beforeEach(() => mockTiming.mockClear());

it('is not played again when the page wakes up behind another tab', () => {
  const { rerender } = render(page(false));
  expect(mockTiming).toHaveBeenCalledTimes(1);
  rerender(page(true));
  rerender(page(false));
  rerender(page(true));
  rerender(page(false));
  expect(mockTiming).toHaveBeenCalledTimes(1);
});

it('is played again when asked to', () => {
  const { rerender } = render(page(false));
  rerender(page(false, 1));
  expect(mockTiming).toHaveBeenCalledTimes(2);
});

it('leaves a clock run by someone else alone', () => {
  render(
    page(false, 0, {
      t: { value: 1 } as IntroClock['t'],
      done: true,
      skip: () => {},
    })
  );
  expect(mockTiming).not.toHaveBeenCalled();
});
