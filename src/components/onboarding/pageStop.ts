/**
 * Where a step's page goes once a choice has opened its card (TaskFrame in parts.tsx). Pure,
 * tested in __tests__/pageStop.test.ts.
 *
 * What has opened has to be seen, but the choice must not be whisked away for it. It is the
 * app's first answer to the user's first choice:
 *  - as long as only the air under the card is hidden, the page stands still;
 *  - a few points come out of the air over the question, which stays whole;
 *  - otherwise the words leave altogether and the tiles stand at the top: half a line under
 *    the edge reads as a mistake;
 *  - the chosen tile never leaves.
 */

/** Kept under the card: hidden, nobody misses it. */
export const CARD_AIR = 12;
/** Kept over the tiles when they stand at the top, so the melting edge does not touch them. */
export const TILES_AIR = 20;
/**
 * Every page ends this far above the sun: on it white is only 1.7:1, in its glow hard to read.
 */
export const SUN_CLEAR = 12;

export function pageStop({
  hidden,
  headAir,
  tiles,
  chosen,
}: {
  /** So much of the page is under its lower edge when it stands at the top. */
  hidden: number;
  /** Over the first line of the question. */
  headAir: number;
  /** Where the tiles and where the chosen one begin, from the top of the page. */
  tiles: number;
  chosen: number;
}): number | null {
  if (hidden <= CARD_AIR) return null;
  if (hidden <= headAir) return hidden;
  return Math.min(Math.max(hidden, tiles - TILES_AIR), chosen - TILES_AIR);
}
