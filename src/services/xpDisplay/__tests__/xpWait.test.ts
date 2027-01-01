/** XP waits for what a light has lit to be seen (xpWait.ts). */
import { holdXpUntil, xpWait } from '../xpWait';

const NOW = 1_800_000_000_000;

it('waits until the moment the page has said, and only once', () => {
  expect(xpWait(NOW)).toBe(0);
  holdXpUntil(NOW + 950);
  expect(xpWait(NOW)).toBe(950);
  expect(xpWait(NOW + 949)).toBe(1);
  expect(xpWait(NOW + 950)).toBe(0);
  expect(xpWait(NOW)).toBe(0);
});

it('an earlier moment does not shorten it: two lights in the air', () => {
  holdXpUntil(NOW + 900);
  holdXpUntil(NOW + 400);
  expect(xpWait(NOW)).toBe(900);
  xpWait(NOW + 1000);
});

it('a clock set back does not keep XP away', () => {
  holdXpUntil(NOW + 950);
  expect(xpWait(NOW - 3_600_000)).toBe(0);
  // And it is forgotten, not only skipped.
  expect(xpWait(NOW)).toBe(0);
});
