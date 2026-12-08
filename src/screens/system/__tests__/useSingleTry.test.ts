/**
 * The database error screen's retry (E22c): it stays while it tries again.
 * Before, a retry hid the screen at once and the user looked at a blank page
 * until the try ended. Now "Trying again…" shows until the try is over, the
 * button comes back after a failure, and a second press starts nothing.
 */
import { act, renderHook } from '@testing-library/react-native';
import { useSingleTry } from '../useSingleTry';

function pending() {
  let finish!: () => void;
  let fail!: (e: Error) => void;
  const promise = new Promise<void>((resolve, reject) => {
    finish = resolve;
    fail = reject;
  });
  return { promise, finish, fail };
}

test('trying from the press until the try is over', async () => {
  const attempt = pending();
  const { result } = renderHook(() => useSingleTry(() => attempt.promise));
  expect(result.current.trying).toBe(false);

  let run!: Promise<void>;
  act(() => {
    run = result.current.run();
  });
  expect(result.current.trying).toBe(true);

  await act(async () => {
    attempt.finish();
    await run;
  });
  expect(result.current.trying).toBe(false);
});

test('a second press during a try starts nothing', async () => {
  const attempt = pending();
  const tryIt = jest.fn(() => attempt.promise);
  const onStart = jest.fn();
  const { result } = renderHook(() => useSingleTry(tryIt, onStart));

  let first!: Promise<void>;
  act(() => {
    first = result.current.run();
    void result.current.run();
  });
  expect(tryIt).toHaveBeenCalledTimes(1);
  expect(onStart).toHaveBeenCalledTimes(1);

  await act(async () => {
    attempt.finish();
    await first;
  });
});

test('a failed try brings the button back (and can be tried again)', async () => {
  const attempt = pending();
  const tryIt = jest.fn(() => attempt.promise);
  const { result } = renderHook(() => useSingleTry(tryIt));

  let run!: Promise<void>;
  act(() => {
    run = result.current.run();
  });
  await act(async () => {
    attempt.fail(new Error('database still closed'));
    await run;
  });
  expect(result.current.trying).toBe(false);

  await act(async () => {
    await result.current.run();
  });
  expect(tryIt).toHaveBeenCalledTimes(2);
});
