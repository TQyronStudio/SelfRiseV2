/**
 * The day finished on the Habits page (useDayClose.ts): today's ring closes in the clear air,
 * and the sunrise comes just as it is whole.
 */
import { act, renderHook } from '@testing-library/react-native';
import type { RefObject } from 'react';
import type { View } from 'react-native';
import { useDayClose } from '../useDayClose';
import { RING_CLOSED_MS } from '../weekStripLogic';

let mockStill = false;
jest.mock('react-native-reanimated', () => ({
  useReducedMotion: () => mockStill,
}));
const mockCelebrate = jest.fn();
const mockTakenBack = jest.fn();
jest.mock('@/src/components/moments/DayDoneSunrise', () => ({
  celebrateDay: async (kind: string, at: number) => mockCelebrate(kind, at),
  dayTakenBack: (kind: string) => mockTakenBack(kind),
}));

/** The page begins under the top row, at 110. */
const at = (y: number, height: number) =>
  ({
    current: {
      measureInWindow: (done: (...box: number[]) => void) =>
        done(0, y, 390, height),
    },
  }) as unknown as RefObject<View>;
const open = (weekAt = 260) => {
  const page = at(110, 700);
  const week = at(weekAt, 100);
  const hook = renderHook(
    ([done, planned]: number[]) => useDayClose(done!, planned!, week, page),
    { initialProps: [2, 3] }
  );
  return {
    ...hook,
    /** A check made here, and the counts it leaves. */
    check: (done: number, planned = 3) => {
      act(() => hook.result.current());
      hook.rerender([done, planned]);
    },
  };
};
beforeEach(() => {
  mockStill = false;
  jest.useFakeTimers();
  mockCelebrate.mockClear();
  mockTakenBack.mockClear();
});
afterEach(() => jest.useRealTimers());

it('the ring closes first, and the dawn comes as it is whole', () => {
  open().check(3);
  // Asked for with the check: what else the check brings waits for it from now on.
  expect(mockCelebrate.mock.calls).toEqual([
    ['habits', Date.now() + RING_CLOSED_MS],
  ]);
});

it('taken back, it is called off; ticked again, it comes after all', () => {
  const day = open();
  day.check(3);
  mockTakenBack.mockClear();
  day.check(2);
  expect(mockTakenBack.mock.calls).toEqual([['habits']]);
  day.check(3);
  expect(mockCelebrate).toHaveBeenCalledTimes(2);
});

it('a habit taken off the plan of a finished day leaves its sunrise alone', () => {
  const day = open();
  day.check(3);
  mockTakenBack.mockClear();
  day.rerender([2, 2]);
  expect(mockTakenBack).not.toHaveBeenCalled();
  expect(mockCelebrate).toHaveBeenCalledTimes(1);
});

it.each([
  ['the ring is scrolled away', () => open(20)],
  ['nothing moves', () => ((mockStill = true), open())],
])('when %s, it does not wait', (_when, opened) => {
  opened().check(3);
  expect(mockCelebrate.mock.calls).toEqual([['habits', 0]]);
});

it('a day finished elsewhere is not celebrated here', () => {
  open().rerender([3, 3]);
  expect(mockCelebrate).not.toHaveBeenCalled();
});
