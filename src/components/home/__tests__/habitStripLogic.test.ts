/** Home's row of today's habits (technical-guides:Home.md, rule 8). */
import { gridSafeLineHeight } from '@/src/design/textGrid';
import { type } from '@/src/design/tokens';
import {
  CIRCLE,
  hold,
  NAME_GAP,
  needsRewind,
  NOTHING_HELD,
  SETTLE_AFTER_MOVE_MS,
  SETTLE_AFTER_TAP_MS,
  SETTLE_AFTER_XP_MS,
  settleIn,
  stripLayout,
  stripOrder,
  TILE_GAP,
  TILE_PAD,
  XP_PATIENCE_MS,
} from '../habitStripLogic';

const habits = (done: string) =>
  ['a', 'b', 'c', 'd'].map(id => ({ id, done: done.includes(id) }));

describe('the order of the tiles', () => {
  it('puts what is left first and what is done behind it, both in the user’s order', () => {
    expect(stripOrder(habits(''), NOTHING_HELD)).toEqual(['a', 'b', 'c', 'd']);
    expect(stripOrder(habits('ac'), NOTHING_HELD)).toEqual(['b', 'd', 'a', 'c']);
    expect(stripOrder(habits('abcd'), NOTHING_HELD)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('leaves a tile just ticked or just taken back where it stands', () => {
    // b was ticked a moment ago.
    expect(stripOrder(habits('ab'), hold(NOTHING_HELD, 'b', false))).toEqual(['b', 'c', 'd', 'a']);
    // a was done and has just been taken back.
    expect(stripOrder(habits(''), hold(NOTHING_HELD, 'a', true))).toEqual(['b', 'c', 'd', 'a']);
  });

  it('goes by the first tap: ticked and taken back is as if nothing happened', () => {
    const once = hold(NOTHING_HELD, 'b', false);
    const twice = hold(once, 'b', true);
    expect(twice.get('b')).toBe(false);
    expect(twice).toBe(once);
    expect(NOTHING_HELD.size).toBe(0);
  });
});

describe('when the tiles may move', () => {
  const now = 100_000;
  const still = { now, tappedAt: 0, movedAt: 0, paidAt: 0, owed: false, touching: false };

  it('waits for the last tap and for the row to stop', () => {
    expect(settleIn(still)).toBe(0);
    expect(settleIn({ ...still, tappedAt: now })).toBe(SETTLE_AFTER_TAP_MS);
    expect(settleIn({ ...still, tappedAt: now - SETTLE_AFTER_TAP_MS })).toBe(0);
    expect(settleIn({ ...still, movedAt: now - 100 })).toBe(SETTLE_AFTER_MOVE_MS - 100);
    // The longer of the two.
    expect(settleIn({ ...still, tappedAt: now - 100, movedAt: now })).toBe(SETTLE_AFTER_TAP_MS - 100);
  });

  it('waits for the tile’s own XP to pop above it and fly away', () => {
    const tapped = { ...still, tappedAt: now - SETTLE_AFTER_TAP_MS };
    expect(settleIn({ ...tapped, owed: true })).toBeGreaterThan(0);
    expect(settleIn({ ...tapped, paidAt: now })).toBe(SETTLE_AFTER_XP_MS);
    expect(settleIn({ ...tapped, paidAt: now - SETTLE_AFTER_XP_MS })).toBe(0);
    // Past the day's limit no XP comes.
    expect(settleIn({ ...still, tappedAt: now - XP_PATIENCE_MS + 1, owed: true })).toBeGreaterThan(0);
    expect(settleIn({ ...still, tappedAt: now - XP_PATIENCE_MS, owed: true })).toBe(0);
  });

  it('never while a finger is on the row', () => {
    expect(settleIn({ ...still, touching: true })).toBeGreaterThan(0);
  });
});

describe('going back to the start', () => {
  const row = { lead: 20, tile: 90 };
  it('only when nothing left to do can be seen', () => {
    expect(needsRewind({ ...row, open: 3, scrolled: 0 })).toBe(false);
    // The third one ends at 20 + 3 * 98 - 8 = 306: a sliver of it is not enough.
    expect(needsRewind({ ...row, open: 3, scrolled: 260 })).toBe(false);
    expect(needsRewind({ ...row, open: 3, scrolled: 280 })).toBe(true);
    expect(needsRewind({ ...row, open: 1, scrolled: 150 })).toBe(true);
  });
  it('stays when the day is done', () => {
    expect(needsRewind({ ...row, open: 0, scrolled: 400 })).toBe(false);
  });
});

describe('the size of the tiles', () => {
  // Window widths of an SE, a 17, a Pro Max and a narrow Android.
  const phone = (width: number, count: number, textScale = 1) =>
    stripLayout({ count, column: width - 40, room: width - 20, textScale });
  /** How many tiles are on screen before anyone scrolls. */
  const inView = (width: number, count: number) => (width - 20 + TILE_GAP) / phone(width, count).step;

  it('shares the column while all of them fit', () => {
    for (const width of [360, 375, 402, 440]) {
      for (const count of [1, 2, 3]) {
        expect(phone(width, count).length).toBeCloseTo(width - 40);
      }
    }
    expect(phone(440, 4).length).toBeCloseTo(400);
  });

  it('otherwise shows a piece of the next tile, never a cut that looks like the end', () => {
    for (const width of [360, 375, 390, 402, 412, 430, 440]) {
      const { tile, step } = phone(width, 10);
      const piece = ((width - 20) / step) % 1;
      expect(piece * step).toBeGreaterThan(tile * 0.35);
      expect(piece * step).toBeLessThan(tile * 0.45);
      expect(tile).toBeGreaterThanOrEqual(84);
      expect(tile).toBeLessThan(110);
    }
    expect(Math.floor(inView(440, 10))).toBe(4);
    expect(Math.floor(inView(375, 10))).toBe(3);
  });

  it('puts the name beside the circle where it fits: one or two habits, more on a tablet', () => {
    expect(phone(440, 1).wide).toBe(true);
    expect(phone(375, 2).wide).toBe(true);
    expect(phone(440, 3).wide).toBe(false);
    expect(phone(640, 3).wide).toBe(true);
    expect(phone(375, 2, 1.5).wide).toBe(false);
    expect(phone(375, 2).height).toBeLessThan(phone(375, 3).height);
  });

  it('grows with the system text', () => {
    const usual = phone(375, 10);
    const large = phone(375, 10, 1.5);
    expect(large.tile).toBeGreaterThan(usual.tile * 1.3);
    expect(large.height).toBeCloseTo(usual.height + 16);
  });

  // iOS gives a line a hair more than its token: two of them did not fit a box of exactly two.
  it('has room for two whole lines of the name, at any text size', () => {
    for (const scale of [1, 1.12, 1.35, 1.5]) {
      for (const ratio of [2, 3]) {
        const under = phone(440, 10, scale).height - CIRCLE - NAME_GAP - 2 * TILE_PAD;
        const lines = 2 * Math.ceil(gridSafeLineHeight(type.caption.lineHeight, ratio) * scale * ratio) / ratio;
        expect(under).toBeGreaterThanOrEqual(lines);
        const beside = phone(440, 1, scale).height - 2 * TILE_PAD;
        const wideLines = 2 * Math.ceil(gridSafeLineHeight(type.label.lineHeight, ratio) * scale * ratio) / ratio;
        expect(beside).toBeGreaterThanOrEqual(wideLines);
      }
    }
  });

  it('is never empty or endless', () => {
    expect(phone(375, 0).length).toBeGreaterThan(0);
    expect(phone(200, 10, 1.5).tile).toBeGreaterThan(0);
  });
});
