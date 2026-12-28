/**
 * How the ending shares out the screen (endingRoom.ts): on the phones people really have,
 * everything this run made fits on one page, and what is left makes the crystal larger.
 */
import { CRYSTAL_TALL, endingRoom } from '../endingRoom';
import { SUN_CLEAR } from '../pageStop';

/** Width, height, the insets at the top and at the bottom. */
const PHONES: Record<string, [number, number, number, number]> = {
  'iPhone 17 Pro Max': [440, 956, 62, 34],
  'iPhone 16 Plus': [430, 932, 59, 34],
  'iPhone 13 Pro Max': [428, 926, 47, 34],
  'iPhone Air': [420, 912, 68, 34],
  'iPhone 11': [414, 896, 48, 34],
  'iPhone 17': [402, 874, 62, 34],
  'iPhone 16': [393, 852, 59, 34],
  'iPhone 14': [390, 844, 47, 34],
  'iPhone 13 mini': [375, 812, 50, 34],
  'Android 412 × 915': [412, 915, 24, 24],
  'Android 384 × 854': [384, 854, 24, 24],
  'Android 360 × 800': [360, 800, 24, 24],
  'Android 360 × 780': [360, 780, 24, 24],
};
const roomOf = (
  [width, height, top, bottom]: [number, number, number, number],
  fontScale = 1
) => endingRoom({ width, height, top, bottom, fontScale });

/** What is written on the page, with three medals and this many lines of gratitude. */
const words = (width: number, quoteLines: number) =>
  12 + // air
  (36 + 4 + 22) + // title, its line
  (16 + 26 + 32 + 8 + 32 + 8 + 4 + 22 * quoteLines) + // the card
  (16 + 48 + 4 + (width < 380 ? 32 : 16)) + // medals, their names
  (16 + 22 + 4); // the last sentence
/** Button, link and the gaps around them. */
const FOOT = 56 + 8 + 44 + 12;
const taken = (phone: [number, number, number, number]) => {
  const { scale, sun, above, quoteLines } = roomOf(phone);
  const [width, , top, bottom] = phone;
  return (
    top +
    above +
    CRYSTAL_TALL * scale +
    words(width, quoteLines) +
    (sun === null ? 16 : sun + SUN_CLEAR) +
    FOOT +
    bottom
  );
};

it.each(Object.entries(PHONES))('fits on one page on %s', (_name, phone) => {
  const { sun, quoteLines, scale } = roomOf(phone);
  expect(sun).toBeGreaterThanOrEqual(28);
  expect(quoteLines).toBe(2);
  expect(taken(phone)).toBeLessThanOrEqual(phone[1]);
  // The glow of the crystal is not cut off by the edges of the display.
  expect(scale * 292).toBeLessThanOrEqual(phone[0] + 0.01);
  // And the room is really used: no hole under the words.
  expect(phone[1] - taken(phone)).toBeLessThan(40);
});

it('gives the sun away where there is little room, and still fits', () => {
  const se: [number, number, number, number] = [375, 667, 20, 0];
  expect(roomOf(se)).toMatchObject({ sun: null, quoteLines: 1 });
  expect(taken(se)).toBeLessThanOrEqual(667);
  // The smallest crystal is still a crystal: there the page scrolls instead.
  expect(roomOf([320, 568, 20, 0]).scale).toBe(0.6);
});

it('is larger on a larger phone', () => {
  const [small, middle, large] = [
    'iPhone 13 mini',
    'iPhone 14',
    'iPhone 17 Pro Max',
  ].map(name => roomOf(PHONES[name]!));
  expect(small!.scale).toBeLessThan(middle!.scale);
  expect(middle!.scale).toBeLessThan(large!.scale);
  expect(small!.sun!).toBeLessThan(large!.sun!);
});

it('leaves larger text its room', () => {
  const usual = roomOf(PHONES['iPhone 16']!);
  const larger = roomOf(PHONES['iPhone 16']!, 1.3);
  expect(larger.scale).toBeLessThan(usual.scale);
  // The words themselves do not grow past 1.3.
  expect(roomOf(PHONES['iPhone 16']!, 3)).toEqual(larger);
  expect(roomOf(PHONES['iPhone 16']!, 0.8)).toEqual(usual);
});

it('stands in the middle of a tablet', () => {
  const iPad: [number, number, number, number] = [820, 1180, 24, 20];
  const { above, scale } = roomOf(iPad);
  expect(scale).toBeCloseTo(560 / 292);
  const under = 1180 - taken(iPad);
  expect(Math.abs(above - 28 - under)).toBeLessThan(15);
});
