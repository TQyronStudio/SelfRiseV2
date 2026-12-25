/**
 * Home's row of today's habits: the order of the tiles, when they may move, how big they
 * are (technical-guides:Home.md, rule 8). Pure, tested in __tests__/habitStripLogic.test.ts.
 */

/** Nothing moves until this long after the last tap: a tile must not jump away under a finger. */
export const SETTLE_AFTER_TAP_MS = 1500;
/** ... nor right after the row itself was moved. */
export const SETTLE_AFTER_MOVE_MS = 500;
/** ... nor before the tile's own "+25 XP" has popped above it and flown (POP_MS in XpDisplay). */
export const SETTLE_AFTER_XP_MS = 900;
/** The XP comes once storage has written it. Past the day's limit none comes: no longer than this. */
export const XP_PATIENCE_MS = 4000;
/** How often to look again while something still holds the tiles. */
const LOOK_AGAIN_MS = 250;

export const TILE_GAP = 8;
export const CIRCLE = 48;
/** The narrowest tile that still holds a name in two lines. */
const TILE_MIN = 84;
/** From here on the name fits beside the circle. */
const TILE_WIDE = 150;
/** How much of the next tile shows at the edge: the row says it goes on. */
const PEEK = 0.4;
/** Above and below what a tile holds. */
export const TILE_PAD = 12;
/** Between the circle and the name under it. */
export const NAME_GAP = 8;
/** Line heights of the two names (type.caption under the circle, type.label beside it). */
const LINE_BELOW = 16;
const LINE_BESIDE = 18;
/**
 * A line on iOS is a hair higher than its token (design/textGrid.ts). In a box of exactly two
 * lines the second one did not fit and the name was cut after the first (2026-12-24).
 */
const NAME_SLACK = 2;

export interface StripHabit {
  id: string;
  done: boolean;
}

/** Tiles just tapped, with what they were before: they stand where they stood. */
export type Held = ReadonlyMap<string, boolean>;
export const NOTHING_HELD: Held = new Map();

/** Remembers what the tile was before the FIRST tap: ticked and taken back, it has nowhere to go. */
export function hold(held: Held, id: string, wasDone: boolean): Held {
  return held.has(id) ? held : new Map(held).set(id, wasDone);
}

/** What is left to do first, what is done behind it; both in the user's own order. */
export function stripOrder(habits: readonly StripHabit[], held: Held): string[] {
  const stands = (h: StripHabit) => held.get(h.id) ?? h.done;
  return [...habits.filter(h => !stands(h)), ...habits.filter(stands)].map(h => h.id);
}

/** How long the tiles still have to wait (ms); 0 = they may go to their places. */
export function settleIn(input: {
  now: number;
  tappedAt: number;
  /** The last time the row was moving. */
  movedAt: number;
  /** The last time XP came for a tile, and whether some is still to come. */
  paidAt: number;
  owed: boolean;
  /** A finger is on it. */
  touching: boolean;
}): number {
  const { now, tappedAt, movedAt, paidAt, owed, touching } = input;
  if (touching) return LOOK_AGAIN_MS;
  const wait = Math.max(
    tappedAt + SETTLE_AFTER_TAP_MS - now,
    movedAt + SETTLE_AFTER_MOVE_MS - now,
    paidAt + SETTLE_AFTER_XP_MS - now
  );
  if (wait > 0) return wait;
  return owed && now < tappedAt + XP_PATIENCE_MS ? LOOK_AGAIN_MS : 0;
}

/** The finished tiles left; is there still something to do in view? If not, the row goes back to its start. */
export function needsRewind(input: {
  /** How many are left to do (they stand first). */
  open: number;
  /** The room before the first tile. */
  lead: number;
  tile: number;
  scrolled: number;
}): boolean {
  const { open, lead, tile, scrolled } = input;
  if (open === 0) return false;
  const lastEnds = lead + open * (tile + TILE_GAP) - TILE_GAP;
  return lastEnds - scrolled < tile / 2;
}

export interface StripLayout {
  /** Width of a tile, and how far apart two of them start. */
  tile: number;
  step: number;
  height: number;
  /** The name stands beside the circle: one or two habits on a phone, a few more on a tablet. */
  wide: boolean;
  /** All tiles together. */
  length: number;
}

/**
 * All tiles share the page's column while they fit. When they do not, as many whole ones as
 * possible and a piece of the next.
 */
export function stripLayout(input: {
  count: number;
  /** The page's column: where the tiles stand when all of them fit. */
  column: number;
  /** From the first tile to the edge of the screen: the row runs under it. */
  room: number;
  /** The system text size in effect (capped). */
  textScale: number;
}): StripLayout {
  const { column, room, textScale } = input;
  const count = Math.max(1, input.count);
  // Larger text needs a wider tile, but not in full: the name has two lines and may shrink a little.
  const grown = 1 + (Math.max(1, textScale) - 1) * 0.7;
  const least = TILE_MIN * grown;

  let tile = (column - (count - 1) * TILE_GAP) / count;
  if (tile < least) {
    const across = (whole: number) => (room - whole * TILE_GAP) / (whole + PEEK);
    let whole = 1;
    while (across(whole + 1) >= least) whole += 1;
    tile = across(whole);
  }
  const wide = tile >= TILE_WIDE * grown;
  const height = wide
    ? Math.max(CIRCLE, 2 * LINE_BESIDE * textScale + NAME_SLACK) + 2 * TILE_PAD
    : CIRCLE + NAME_GAP + 2 * LINE_BELOW * textScale + NAME_SLACK + 2 * TILE_PAD;
  const step = tile + TILE_GAP;
  return { tile, step, height, wide, length: count * step - TILE_GAP };
}
