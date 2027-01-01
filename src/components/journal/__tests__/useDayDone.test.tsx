/**
 * What follows the third entry on the Today card (useDayDone.ts): first the light lands, then
 * the sun rises, then the streak goes up, then the bonus road opens — and nothing of it is lost
 * when there is no sunrise, the page was left, or the entry could not be stored.
 */
import { act, renderHook } from '@testing-library/react-native';
import {
  SUNRISE_MS,
  SUNRISE_TIMELINE,
} from '@/src/components/moments/dayDoneLogic';
import { LOOK_MS } from '../entryLights';
import {
  ROAD_COMES_MS,
  STREAK_COMES_MS,
  useDayDone,
  useHeld,
} from '../useDayDone';

jest.mock('react-native-reanimated', () => ({
  Easing: { out: () => 0, inOut: () => 0, cubic: 0 },
  useSharedValue: (value: unknown) => ({ value }),
  withSequence: (value: unknown) => value,
  withTiming: (value: unknown) => value,
}));
const mockCelebrate = jest.fn();
jest.mock('@/src/components/moments/DayDoneSunrise', () => ({
  celebrateDay: (kind: string, at: number) => mockCelebrate(kind, at),
}));
const mockFeel = jest.fn();
jest.mock('@/src/services/feelService', () => ({
  feel: (moment: string) => mockFeel(moment),
}));

/** When what the last light has lit was seen; 0 = it came without one. */
let seen = 0;
interface Day {
  /** On the card, and in the database. */
  count: number;
  stored: number;
  focused?: boolean;
}
const open = (day: Day) => {
  const hook = renderHook(
    ({ count, stored, focused = true }: Day) =>
      useDayDone(count, stored, focused, () => seen),
    { initialProps: day }
  );
  const waits = () => [
    ...(hook.result.current.streakWaits ? ['streak'] : []),
    ...(hook.result.current.roadWaits ? ['road'] : []),
  ];
  return { ...hook, waits };
};
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

beforeEach(() => {
  jest.useFakeTimers();
  seen = 0;
  mockFeel.mockClear();
  mockCelebrate.mockClear().mockResolvedValue(true);
});
afterEach(() => jest.useRealTimers());

it('the streak comes as the sun melts away, the road once it is gone', async () => {
  const day = open({ count: 2, stored: 2 });
  expect(day.waits()).toEqual([]);
  // The light has landed; the database answers a little later.
  day.rerender({ count: 3, stored: 2 });
  expect(day.waits()).toEqual(['streak', 'road']);
  expect(mockCelebrate).not.toHaveBeenCalled();
  await pass(200);
  day.rerender({ count: 3, stored: 3 });
  expect(mockCelebrate.mock.calls).toEqual([['journal', 0]]);
  await pass(STREAK_COMES_MS - 1);
  expect(day.waits()).toEqual(['streak', 'road']);
  await pass(1);
  expect(day.waits()).toEqual(['road']);
  await pass(ROAD_COMES_MS - STREAK_COMES_MS);
  expect(day.waits()).toEqual([]);
  expect(mockFeel).not.toHaveBeenCalled();
  // Seen through the melting sun, and finished after it.
  expect(STREAK_COMES_MS).toBeGreaterThan(SUNRISE_TIMELINE.melt[0]);
  expect(STREAK_COMES_MS).toBeLessThan(SUNRISE_MS);
  expect(ROAD_COMES_MS).toBeGreaterThan(SUNRISE_MS);
});

it('the light lands lightly, and its piece is seen before the sun rises', async () => {
  const day = open({ count: 2, stored: 2 });
  seen = Date.now() + LOOK_MS;
  day.rerender({ count: 3, stored: 3 });
  expect(mockCelebrate.mock.calls).toEqual([['journal', seen]]);
  expect(mockFeel.mock.calls).toEqual([['lastPiece']]);
  await pass(ROAD_COMES_MS);
  // The sunrise has a touch of its own.
  expect(mockFeel).toHaveBeenCalledTimes(1);
});

it('no sunrise after a landing: it was felt already', async () => {
  mockCelebrate.mockResolvedValue(false);
  const day = open({ count: 2, stored: 2 });
  seen = Date.now() + LOOK_MS;
  day.rerender({ count: 3, stored: 3 });
  await pass(LOOK_MS);
  expect(mockFeel.mock.calls).toEqual([['lastPiece']]);
  expect(day.waits()).toEqual([]);
});

it('stored long after its light has landed: the sunrise does not wait any more', () => {
  const day = open({ count: 2, stored: 2 });
  day.rerender({ count: 3, stored: 2 });
  seen = Date.now() - 1;
  day.rerender({ count: 3, stored: 3 });
  expect(mockFeel).not.toHaveBeenCalled();
  expect(mockCelebrate).toHaveBeenCalledTimes(1);
});

it('stored before the light is there: the streak waits already then', () => {
  const day = open({ count: 2, stored: 3 });
  expect(day.waits()).toEqual(['streak']);
  day.rerender({ count: 3, stored: 3 });
  expect(day.waits()).toEqual(['streak', 'road']);
});

it('no sunrise, the second time in a day: the last piece is looked at, then the rest comes', async () => {
  mockCelebrate.mockResolvedValue(false);
  const day = open({ count: 2, stored: 2 });
  day.rerender({ count: 3, stored: 3 });
  await pass(LOOK_MS - 1);
  expect(day.waits()).toEqual(['streak', 'road']);
  await pass(1);
  expect(day.waits()).toEqual([]);
  // Nothing else would answer the entry.
  expect(mockFeel.mock.calls).toEqual([['saved']]);
});

it('an entry that could not be stored leaves nothing waiting', async () => {
  const day = open({ count: 2, stored: 2 });
  day.rerender({ count: 3, stored: 2 });
  day.rerender({ count: 2, stored: 2 });
  expect(day.waits()).toEqual([]);
  // The next try finishes the day like the first one would have.
  day.rerender({ count: 3, stored: 2 });
  day.rerender({ count: 3, stored: 3 });
  await pass(ROAD_COMES_MS);
  expect(mockCelebrate).toHaveBeenCalledTimes(1);
  expect(day.waits()).toEqual([]);
});

it('the page left before the entry was stored: no sunrise, and nothing is kept back', () => {
  const day = open({ count: 2, stored: 2 });
  day.rerender({ count: 3, stored: 2 });
  day.rerender({ count: 3, stored: 2, focused: false });
  day.rerender({ count: 3, stored: 3, focused: false });
  expect(mockCelebrate).not.toHaveBeenCalled();
  expect(day.waits()).toEqual([]);
});

it('the page goes away in the middle of it: nothing of it runs on', async () => {
  const day = open({ count: 2, stored: 2 });
  day.rerender({ count: 3, stored: 3 });
  await pass(STREAK_COMES_MS / 2);
  expect(jest.getTimerCount()).toBe(2);
  day.unmount();
  expect(jest.getTimerCount()).toBe(0);
});

it.each([
  ['the entries arrive after launch', 0, 5],
  ['a bonus entry comes', 3, 4],
  ['an entry goes', 4, 3],
])('nothing waits when %s', (_when, before, after) => {
  const day = open({ count: before, stored: before });
  day.rerender({ count: after, stored: after });
  expect(day.waits()).toEqual([]);
  expect(mockCelebrate).not.toHaveBeenCalled();
});

it('a held number stands as it was, and then is what it should be', () => {
  const { result, rerender } = renderHook(
    ({ value, waits }: { value: number; waits: boolean }) =>
      useHeld(value, waits),
    { initialProps: { value: 6, waits: false } }
  );
  // The streak changes in the same moment in which the wait begins.
  rerender({ value: 7, waits: true });
  expect(result.current).toBe(6);
  rerender({ value: 7, waits: false });
  expect(result.current).toBe(7);
  rerender({ value: 0, waits: false });
  expect(result.current).toBe(0);
});
