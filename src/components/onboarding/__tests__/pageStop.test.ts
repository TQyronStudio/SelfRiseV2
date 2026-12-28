/** Where a step's page goes for the card a choice has opened (pageStop.ts). */
import { CARD_AIR, pageStop, TILES_AIR } from '../pageStop';

/** A page with its tiles 130 under the top, the chosen one in their second row. */
const stop = (
  hidden: number,
  more: Partial<Parameters<typeof pageStop>[0]> = {}
) => pageStop({ hidden, headAir: 24, tiles: 130, chosen: 194, ...more });

it('stands still while nothing but air is hidden', () => {
  expect(stop(-80)).toBeNull();
  expect(stop(CARD_AIR)).toBeNull();
});

it('moves by a few points as long as the question stays whole', () => {
  expect(stop(CARD_AIR + 1)).toBe(CARD_AIR + 1);
  expect(stop(24)).toBe(24);
});

it('otherwise puts the tiles at the top: no half a line under the edge', () => {
  expect(stop(25)).toBe(130 - TILES_AIR);
  expect(stop(100)).toBe(130 - TILES_AIR);
  // Further only when the card needs it.
  expect(stop(150)).toBe(150);
});

it('never sends the chosen tile away', () => {
  expect(stop(400)).toBe(194 - TILES_AIR);
  expect(stop(100, { chosen: 130 })).toBe(130 - TILES_AIR);
  // Only for what they have opened under it themselves.
  expect(stop(400, { chosen: Infinity })).toBe(400);
});
