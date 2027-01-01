/**
 * The day's count while a new entry flies to it as a light (technical-guides:My-Journal.md):
 * the place is taken when the light is there, however fast or slow the database is.
 */
import type { Animated } from 'react-native';
import { FLIGHT_MS, PATIENCE_MS } from '@/src/components/home/habitLights';
import { BAR_FIRST_MS } from '@/src/screens/goals/goalsPageLogic';
import { xpWait } from '@/src/services/xpDisplay/xpWait';
import { createEntryLights, LOOK_MS } from '../entryLights';

const way = {
  from: { x: 300, y: 400 },
  to: { x: 40, y: 250 },
  color: '#1463D8',
  clock: {} as Animated.Value,
};
/** The light of the entry at this place sets off and is on screen. */
const send = (place: number) => {
  const entry = createEntryLights();
  entry.launch(place, way);
  entry.lights.drawn(entry.lights.flights()[0]!.key);
  return entry;
};

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('without a light it is the count of the database', () => {
  const entry = createEntryLights();
  expect(entry.shown(2)).toBe(2);
  expect(entry.coming(2)).toBeNull();
  expect(entry.flying()).toBe(false);
});

it('a fast database waits for the light', () => {
  const entry = send(2);
  expect(entry.shown(1)).toBe(1);
  entry.settle(2);
  expect(entry.shown(2)).toBe(1);
  jest.advanceTimersByTime(FLIGHT_MS - 1);
  expect(entry.shown(2)).toBe(1);
  jest.advanceTimersByTime(1);
  expect(entry.shown(2)).toBe(2);
});

it('the light does not wait for a slow database, and nothing jumps back when it answers', () => {
  const entry = send(2);
  jest.advanceTimersByTime(FLIGHT_MS);
  expect(entry.flying()).toBe(false);
  expect(entry.shown(1)).toBe(2);
  // The card reports the count it has just drawn: still the old one.
  entry.settle(1);
  expect(entry.shown(1)).toBe(2);
  expect(entry.shown(2)).toBe(2);
  entry.settle(2);
  expect(entry.shown(2)).toBe(2);
});

it('an entry that was not stored gives its place back, and the card hears of it', () => {
  const entry = send(3);
  jest.advanceTimersByTime(FLIGHT_MS);
  const heard = jest.fn();
  entry.subscribe(heard);
  entry.drop();
  expect(heard).toHaveBeenCalled();
  expect(entry.shown(2)).toBe(2);
  expect(entry.coming(2)).toBeNull();
});

it('"+N XP" waits as long as a window, also when the light comes late', () => {
  xpWait(Date.now() + 60_000); // the lights of the tests before
  const entry = createEntryLights();
  entry.launch(3, way);
  // Stored at once: the light has not even been drawn.
  expect(xpWait()).toBe(FLIGHT_MS + LOOK_MS);
  jest.advanceTimersByTime(300);
  entry.lights.drawn(entry.lights.flights()[0]!.key);
  jest.advanceTimersByTime(FLIGHT_MS);
  expect(xpWait()).toBe(LOOK_MS);
});

it('a window waits for the same moment, however fast or slow the database is', () => {
  expect(createEntryLights().seenAt()).toBe(0);
  const start = Date.now();
  const entry = send(4);
  // Stored right away, just before the light lands, just after it, long after it.
  for (const stored of [0, FLIGHT_MS - 1, FLIGHT_MS + 1, FLIGHT_MS + 2000]) {
    jest.advanceTimersByTime(start + stored - Date.now());
    expect(entry.seenAt()).toBe(start + FLIGHT_MS + LOOK_MS);
  }
  // As long as the window of a finished goal waits for its bar.
  expect(FLIGHT_MS + LOOK_MS).toBe(BAR_FIRST_MS);
});

it('a light a busy phone draws late is waited for', () => {
  const entry = createEntryLights();
  const start = Date.now();
  entry.launch(4, way);
  jest.advanceTimersByTime(300);
  entry.lights.drawn(entry.lights.flights()[0]!.key);
  // It should be there by now, and still flies.
  jest.advanceTimersByTime(FLIGHT_MS - 100);
  expect(entry.flying()).toBe(true);
  expect(entry.seenAt()).toBe(Date.now() + LOOK_MS);
  jest.advanceTimersByTime(100);
  expect(entry.seenAt()).toBe(start + 300 + FLIGHT_MS + LOOK_MS);
  entry.clear();
  expect(entry.seenAt()).toBe(0);
});

it('the card knows what is coming from the start, until the day has fewer entries', () => {
  const entry = send(2);
  const sent = entry.coming(1);
  expect(sent).toMatchObject({ place: 2, color: way.color });
  // The very clock its light flies on.
  expect(sent?.clock).toBe(way.clock);
  // The same object as long as it is the same light: the card winds its clock up only once.
  jest.advanceTimersByTime(FLIGHT_MS);
  expect(entry.coming(1)).toBe(sent);
  entry.settle(2);
  expect(entry.coming(2)).toBe(sent);
  // Deleted: the place is empty; an entry that comes without a light does not call the old one back.
  expect(entry.coming(1)).toBeNull();
  entry.settle(1);
  expect(entry.shown(1)).toBe(1);
  expect(entry.coming(2)).toBeNull();
  // Written again: a new light.
  entry.launch(2, way);
  expect(entry.coming(1)).not.toBe(sent);
});

it('a light nobody has drawn lands all the same, and a page that goes away leaves nothing', () => {
  const entry = createEntryLights();
  const heard = jest.fn();
  const stop = entry.subscribe(heard);
  entry.launch(1, way);
  jest.advanceTimersByTime(PATIENCE_MS);
  expect(entry.flying()).toBe(false);
  expect(entry.shown(0)).toBe(1);
  heard.mockClear();
  stop();
  entry.launch(2, way);
  entry.clear();
  expect(heard).not.toHaveBeenCalled();
  expect(entry.shown(1)).toBe(1);
  expect(entry.flying()).toBe(false);
});
