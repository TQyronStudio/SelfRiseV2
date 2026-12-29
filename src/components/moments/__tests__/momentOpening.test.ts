/**
 * A window that waits for what happens behind it (momentOpening.ts): a goal's bar fills up,
 * then its window opens; an Undo meanwhile calls it off.
 */
import { act, renderHook } from '@testing-library/react-native';
import { type MomentOpening, useOpened } from '../momentOpening';

const close = jest.fn();
const wait = (opening: MomentOpening | undefined) =>
  renderHook(() => useOpened(opening, close)).result;

beforeEach(() => {
  jest.useFakeTimers();
  close.mockClear();
});
afterEach(() => jest.useRealTimers());

it('opens when its time comes, not before', () => {
  const open = wait({ at: Date.now() + 850, off: false });
  expect(open.current).toBe(false);
  act(() => jest.advanceTimersByTime(840));
  expect(open.current).toBe(false);
  act(() => jest.advanceTimersByTime(20));
  expect(open.current).toBe(true);
  expect(close).not.toHaveBeenCalled();
});

it('is there at once when another window has kept it waiting, or it waits for nothing', () => {
  expect(wait({ at: Date.now() - 1, off: false }).current).toBe(true);
  expect(wait(undefined).current).toBe(true);
});

it('called off, it leaves the queue without ever opening', () => {
  const opening = { at: Date.now() + 850, off: false };
  const open = wait(opening);
  opening.off = true;
  act(() => jest.advanceTimersByTime(900));
  expect(open.current).toBe(false);
  expect(close).toHaveBeenCalledTimes(1);
});

it('called off behind another window, it does not flash when its turn comes', () => {
  const open = wait({ at: Date.now() - 500, off: true });
  expect(open.current).toBe(false);
  act(() => jest.advanceTimersByTime(1));
  expect(close).toHaveBeenCalledTimes(1);
});
