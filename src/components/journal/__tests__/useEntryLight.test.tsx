/**
 * The light of a new entry on the page (technical-guides:My-Journal.md): where it goes, when
 * there is none, and what waits for it.
 */
import React from 'react';
import { act, renderHook } from '@testing-library/react-native';
import type { View } from 'react-native';
import { FLIGHT_MS } from '@/src/components/home/habitLights';
import { useEntryLight } from '../useEntryLight';

// The global setup replaces react-native with a few stubs; the light has a real clock.
jest.unmock('react-native');
let mockStill = false;
jest.mock('react-native-reanimated', () => ({
  useReducedMotion: () => mockStill,
}));

type Box = [x: number, y: number, width: number, height: number];
const lying = (box: Box) =>
  ({
    measureInWindow: (done: (...b: Box) => void) => done(...box),
  }) as unknown as View;
const ref = (box: Box) => ({ current: lying(box) }) as React.RefObject<View>;

const DAY = '2026-12-29';
const GOLD = '#E9A63A';
const SEGMENT: Box = [150, 300, 100, 10];
const FROM = { x: 325, y: 423 };
/** The page: 0–800 of the window, under a top row that ends at 90. */
const onPage = () => {
  const { result } = renderHook(() =>
    useEntryLight(ref([0, 20, 400, 800]), ref([0, 90, 400, 700]), DAY, GOLD)
  );
  return result.current;
};
const flights = (page: ReturnType<typeof onPage>) =>
  page.entryLights.lights.flights();

beforeEach(() => {
  mockStill = false;
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

it('flies from Add to the left end of the segment, in the points of its own layer', () => {
  const page = onPage();
  page.spots.current.set(2, lying(SEGMENT));
  page.send(2, '#1463D8', FROM);
  expect(flights(page)).toEqual([
    expect.objectContaining({
      color: '#1463D8',
      from: { x: 325, y: 403 },
      to: { x: 155, y: 285 },
    }),
  ]);
  // The card answers on the clock the light flies on; every light has its own.
  const sent = page.entryLights.coming(1);
  expect(sent?.place).toBe(2);
  expect(sent?.clock).toBe(flights(page)[0]!.clock);
  page.send(2, '#1463D8', FROM);
  expect(page.entryLights.coming(1)?.clock).not.toBe(sent?.clock);
});

it('comes into a segment in its direction, and turns gold for a point of the bonus road', () => {
  const page = onPage();
  page.spots.current.set(3, lying(SEGMENT));
  page.spots.current.set(4, lying([150, 380, 24, 24]));
  page.send(3, '#1463D8', FROM);
  page.send(4, '#1463D8', FROM);
  const [segment, point] = flights(page);
  // From the left of its end, and from under it: over it the sentence stands.
  expect(segment!.into!.x).toBeLessThan(segment!.to.x);
  expect(segment!.into!.y).toBeGreaterThan(segment!.to.y);
  expect(segment!.turns).toBeUndefined();
  expect(point!.into).toBeUndefined();
  expect(point!.turns).toBe(GOLD);
});

it('goes to the middle of a point of the road, past the last one always to that one', () => {
  const page = onPage();
  page.spots.current.set(13, lying([340, 380, 24, 24]));
  page.send(15, '#1463D8', FROM);
  expect(flights(page)[0]).toMatchObject({ to: { x: 352, y: 372 } });
  // It is the fifteenth entry all the same.
  expect(page.entryLights.shown(15)).toBe(14);
});

it.each([
  ['above the page', 85],
  ['half under the tab bar', 785],
])('there is none when its place lies %s', (_where, y) => {
  const page = onPage();
  page.spots.current.set(1, lying([20, y, 100, 10]));
  page.send(1, '#1463D8', FROM);
  expect(flights(page)).toHaveLength(0);
  expect(page.entryLights.shown(0)).toBe(0);
});

it('there is none with reduced motion, nor to a place that is not drawn yet', () => {
  const page = onPage();
  page.send(1, '#1463D8', FROM);
  expect(flights(page)).toHaveLength(0);
  mockStill = true;
  const still = onPage();
  still.spots.current.set(1, lying(SEGMENT));
  still.send(1, '#1463D8', FROM);
  expect(flights(still)).toHaveLength(0);
});

it('without a light nothing waits', () => {
  const page = onPage();
  const run = jest.fn();
  page.whenThere(run);
  expect(run).toHaveBeenCalledTimes(1);
  expect(page.entryLights.seenAt()).toBe(0);
});

it('what belongs to the entry answers when the light is there, and only once', () => {
  const page = onPage();
  page.spots.current.set(1, lying(SEGMENT));
  page.send(1, '#1463D8', FROM);
  const run = jest.fn();
  page.whenThere(run);
  act(() => page.entryLights.lights.drawn(flights(page)[0]!.key));
  jest.advanceTimersByTime(FLIGHT_MS - 1);
  expect(run).not.toHaveBeenCalled();
  jest.advanceTimersByTime(1);
  expect(run).toHaveBeenCalledTimes(1);
  // The tail goes out, another entry comes.
  jest.runAllTimers();
  page.send(1, '#1463D8', FROM);
  jest.runAllTimers();
  expect(run).toHaveBeenCalledTimes(1);
});

it('an entry sent before midnight and stored after it does not count for the new day', () => {
  const { result, rerender } = renderHook(
    (day: string) =>
      useEntryLight(ref([0, 0, 400, 800]), ref([0, 90, 400, 700]), day, GOLD),
    { initialProps: DAY }
  );
  const page = result.current;
  page.spots.current.set(3, lying(SEGMENT));
  page.send(3, '#1463D8', FROM);
  jest.runAllTimers();
  // Yesterday: two are stored, the third is on its way.
  expect(page.entryLights.shown(2)).toBe(3);
  rerender('2026-12-30');
  expect(page.entryLights.shown(1)).toBe(1);
  expect(page.entryLights.coming(1)).toBeNull();
});

it('the page goes away: nothing of the light stays', () => {
  const { result, unmount } = renderHook(() =>
    useEntryLight(ref([0, 0, 400, 800]), ref([0, 90, 400, 700]), DAY, GOLD)
  );
  const page = result.current;
  page.spots.current.set(1, lying(SEGMENT));
  page.send(1, '#1463D8', FROM);
  unmount();
  expect(flights(page)).toHaveLength(0);
  expect(jest.getTimerCount()).toBe(0);
});
