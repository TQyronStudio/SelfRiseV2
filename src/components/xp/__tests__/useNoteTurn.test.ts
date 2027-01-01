/** The quiet note beside the badge comes in its turn: not over the LEVEL UP tag (useNoteTurn). */
import { act, renderHook } from '@testing-library/react-native';
import { useNoteTurn } from '../useNoteTurn';

let until = 0;
const busy = () => Math.max(0, until - Date.now());
const out = { current: false };
const turnOf = (id: number | null) =>
  renderHook(
    ({ note }: { note: number | null }) => useNoteTurn(note, busy, out),
    {
      initialProps: { note: id },
    }
  );
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

beforeEach(() => {
  jest.useFakeTimers();
  until = 0;
  out.current = false;
});
afterEach(() => jest.useRealTimers());

it('comes at once while nothing is beside the badge', async () => {
  const { result } = turnOf(1);
  await pass(0);
  expect(result.current).toBe(true);
  expect(out.current).toBe(true);
});

it('waits for the XP of the window closed in the same pass, and then for the tag they bring', async () => {
  const { result } = turnOf(1);
  until = Date.now() + 1000; // said at the very end of that pass
  await pass(900);
  until = Date.now() + 2000; // they have landed: a new level
  await pass(1999);
  expect(result.current).toBe(false);
  expect(out.current).toBe(false);
  await pass(1);
  expect(result.current).toBe(true);
});

it('each note is asked about anew', async () => {
  const { result, rerender } = turnOf(1);
  await pass(0);
  until = Date.now() + 500;
  rerender({ note: 2 });
  expect(result.current).toBe(false);
  expect(out.current).toBe(false);
  await pass(500);
  expect(result.current).toBe(true);
});

it('covered or gone before its turn, it does not come, and nothing is out', async () => {
  const { result, rerender, unmount } = turnOf(1);
  until = Date.now() + 500;
  rerender({ note: null });
  await pass(5000);
  expect(result.current).toBe(false);
  rerender({ note: 1 });
  await pass(0);
  expect(out.current).toBe(true);
  // Covered while it was out (the level panel had taken its place), and back: it asks again.
  rerender({ note: null });
  until = Date.now() + 500;
  rerender({ note: 1 });
  expect(result.current).toBe(false);
  await pass(500);
  expect(result.current).toBe(true);
  expect(out.current).toBe(true);
  unmount();
  expect(out.current).toBe(false);
});
