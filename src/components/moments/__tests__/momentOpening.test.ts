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
  const open = wait({ at: Date.now() + 850, off: null });
  expect(open.current).toBe(false);
  act(() => jest.advanceTimersByTime(840));
  expect(open.current).toBe(false);
  act(() => jest.advanceTimersByTime(20));
  expect(open.current).toBe(true);
  expect(close).not.toHaveBeenCalled();
});

it('is there at once when another window has kept it waiting, or it waits for nothing', () => {
  expect(wait({ at: Date.now() - 1, off: null }).current).toBe(true);
  expect(wait(undefined).current).toBe(true);
});

describe('called off', () => {
  /** An Undo that is still being stored; its answer comes later. */
  const undo = () => {
    let answer: (takenBack: boolean) => void = () => undefined;
    const off = new Promise<boolean>(resolve => {
      answer = resolve;
    });
    return { off, answer: (it: boolean) => act(async () => answer(it)) };
  };

  it('it leaves the queue without ever opening, once its log is really taken back', async () => {
    const opening: MomentOpening = { at: Date.now() + 850, off: null };
    const open = wait(opening);
    const { off, answer } = undo();
    opening.off = off;
    await act(async () => jest.advanceTimersByTime(900));
    // Its XP are held as long as it is in the queue.
    expect(close).not.toHaveBeenCalled();
    await answer(true);
    expect(open.current).toBe(false);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('it opens after all when the goal is still finished, or the Undo failed', async () => {
    const { off, answer } = undo();
    const open = wait({ at: Date.now() + 850, off });
    await act(async () => jest.advanceTimersByTime(900));
    await answer(false);
    expect(open.current).toBe(true);
    expect(close).not.toHaveBeenCalled();
  });

  it('gone meanwhile, it closes nothing: another window may have its place', async () => {
    const { off, answer } = undo();
    const { unmount } = renderHook(() =>
      useOpened({ at: Date.now() + 850, off }, close)
    );
    await act(async () => jest.advanceTimersByTime(900));
    unmount();
    await answer(true);
    expect(close).not.toHaveBeenCalled();
  });

  it('behind another window it does not flash when its turn comes', async () => {
    const open = wait({ at: Date.now() - 500, off: Promise.resolve(true) });
    expect(open.current).toBe(false);
    await act(async () => jest.advanceTimersByTime(1));
    expect(open.current).toBe(false);
    expect(close).toHaveBeenCalledTimes(1);
  });
});
