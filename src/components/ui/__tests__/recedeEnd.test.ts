/**
 * E31d: a card leaving at the top recedes in place — it must never slide under the
 * next section (the hero's text showed between the quick-action tiles).
 */
import { recedeEnd } from '../scrollChoreographyLogic';

/** Where the card's bottom edge ends up: scale shrinks around the centre, then the shift. */
const bottomAfter = (h: number, hero: boolean) => {
  const { scale, shift } = recedeEnd(h, hero);
  return h / 2 + (h / 2) * scale + shift;
};

describe('recedeEnd', () => {
  it.each([
    [1000, true],
    [380, false],
    [120, false],
  ])('keeps the bottom edge of a %ipx card (hero %s) where it was', (h, hero) => {
    expect(bottomAfter(h, hero)).toBeCloseTo(h, 6);
  });

  it('still recedes: the card gets smaller', () => {
    expect(recedeEnd(500, true).scale).toBeLessThan(1);
    expect(recedeEnd(500, false).scale).toBeLessThan(1);
  });
});
