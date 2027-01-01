/** The measures of the week strip: today's ring among the small ones, and the gaps in it. */
import {
  dayColumns,
  pieceGap,
  PIECE_STROKE,
  TODAY_RING,
} from '../weekStripLogic';

const DAY_RING = 30;

describe('dayColumns()', () => {
  // The card's inner width on the smallest phone (320 pt), an iPhone SE, a Pro Max, a tablet.
  it.each([256, 311, 376, 616])('fills %i pt, wherever today stands', width => {
    for (let today = 0; today < 7; today++) {
      const columns = dayColumns(width, 7, today);
      expect(columns.reduce((sum, c) => sum + c.width, 0)).toBeCloseTo(width);
      columns.forEach((column, i) => {
        const ring = i === today ? TODAY_RING : DAY_RING / 2;
        // Every ring has room in its own column, so none reaches into the next one.
        expect(column.width).toBeGreaterThanOrEqual(i === today ? ring : 27);
        const before = columns.slice(0, i).reduce((sum, c) => sum + c.width, 0);
        expect(column.middle).toBeCloseTo(before + column.width / 2);
      });
    }
  });

  it('is even without a today, and never negative before it is measured', () => {
    expect(dayColumns(350, 7, -1).map(c => c.width)).toEqual(Array(7).fill(50));
    expect(dayColumns(0, 7, 2).every(c => c.width >= 0)).toBe(true);
  });
});

describe('pieceGap()', () => {
  const around = Math.PI * (TODAY_RING - PIECE_STROKE);

  it('leaves one habit a whole circle', () => {
    expect(pieceGap(1).share).toBe(0);
    expect(pieceGap(0).share).toBe(0);
  });

  it('keeps the pieces apart and visible with any number of habits', () => {
    for (let count = 2; count <= 40; count++) {
      const { share, round } = pieceGap(count);
      const way = around / count;
      const caps = round ? PIECE_STROKE : 0;
      const gap = share * way - caps;
      const piece = way - share * way + caps;
      expect(gap).toBeGreaterThanOrEqual(1.5);
      expect(piece).toBeGreaterThan(gap);
    }
  });
});
