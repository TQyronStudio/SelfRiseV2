/**
 * The measures of the week strip (WeekStrip.tsx): today's ring is several times as large as
 * the others and has a piece per habit. Pure; tested in __tests__/weekStripLogic.test.ts.
 */

/** Across, today's ring and its stroke. */
export const TODAY_RING = 76;
export const PIECE_STROKE = 8;
/** Air on both sides of today's ring. */
const TODAY_COLUMN = TODAY_RING + 12;

/**
 * With the last habit ticked its piece fills, and while it still does the gaps between the pieces
 * close. The dawn of the finished day comes just then (useDayClose).
 */
export const CLOSES_AFTER_MS = 220;
export const CLOSES_MS = 260;
export const RING_CLOSED_MS = CLOSES_AFTER_MS + CLOSES_MS;

/** One planned habit in today's ring. */
export interface DayPiece {
  color: string;
  done: boolean;
}

/** The width of every day's column and where its middle is; today's is the wide one. */
export function dayColumns(
  width: number,
  count: number,
  today: number
): { width: number; middle: number }[] {
  const wide = today >= 0 ? TODAY_COLUMN : 0;
  const narrow = Math.max(
    0,
    (width - wide) / Math.max(1, count - (today >= 0 ? 1 : 0))
  );
  let left = 0;
  return Array.from({ length: count }, (_, i) => {
    const own = i === today ? wide : narrow;
    const middle = left + own / 2;
    left += own;
    return { width: own, middle };
  });
}

/**
 * The gap between two pieces, as a share of one piece's way round. Rounded ends reach over
 * the end of a line by half its width; with many habits there is no room for them, and the
 * pieces are cut straight.
 */
export function pieceGap(count: number): { share: number; round: boolean } {
  if (count <= 1) return { share: 0, round: true };
  const way = (Math.PI * (TODAY_RING - PIECE_STROKE)) / count;
  const round = way >= PIECE_STROKE * 2.2;
  const gap = round ? PIECE_STROKE + 4 : Math.min(3, way * 0.3);
  return { share: gap / way, round };
}
