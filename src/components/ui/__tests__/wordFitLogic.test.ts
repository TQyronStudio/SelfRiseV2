/**
 * Words never break in the middle (E27) — the rules behind AppText `wordFit`,
 * Home's 2×2 quick actions and the habit card's header and facts.
 */
import {
  FIT_SLACK,
  MIN_WORD_FIT,
  breakAfterHyphens,
  fitsColumns,
  fitsSideBySide,
  longestSegment,
  quickTileColumns,
  snappedFontSize,
  splitBoxStyle,
  wordFitFactor,
} from '../wordFitLogic';

describe('longestSegment', () => {
  it('picks the longest word', () => {
    expect(longestSegment('Completed goals')).toBe('Completed');
  });

  it('splits after a hyphen — the line may break there', () => {
    expect(longestSegment('Dezember-Herausforderung')).toBe('Herausforderung');
    expect(longestSegment('Self-praise')).toBe('praise');
  });

  it('empty text has no segment', () => {
    expect(longestSegment('')).toBe('');
  });

  it('handles a single word and extra spaces', () => {
    expect(longestSegment('Gratitude')).toBe('Gratitude');
    expect(longestSegment('  Add   habit ')).toBe('habit');
  });
});

describe('breakAfterHyphens', () => {
  it('adds an invisible break after a hyphen inside a word', () => {
    expect(breakAfterHyphens('Self-praise')).toBe('Self-\u200Bpraise');
    expect(breakAfterHyphens('A-B-C')).toBe('A-\u200BB-\u200BC');
  });

  it('leaves text without inner hyphens as it is', () => {
    expect(breakAfterHyphens('Completed goals')).toBe('Completed goals');
    expect(breakAfterHyphens('trailing- ')).toBe('trailing- ');
    expect(breakAfterHyphens('end-')).toBe('end-');
  });

  it('only inside a word — never after a leading or doubled hyphen', () => {
    expect(breakAfterHyphens('-5')).toBe('-5');
    expect(breakAfterHyphens('x -5')).toBe('x -5');
    expect(breakAfterHyphens('a--b')).toBe('a--b');
  });

  it('does not add a second break', () => {
    const once = breakAfterHyphens('Self-praise');
    expect(breakAfterHyphens(once)).toBe(once);
  });
});

describe('wordFitFactor', () => {
  it('keeps a word that fits with room to spare', () => {
    expect(wordFitFactor(100, 80)).toBe(1);
  });

  it('shrinks a word that fits only to the hair (the "Comp|leted" case)', () => {
    // 92.53 in 92.5: without the slack this came out as 0.9997 — no change at all.
    expect(wordFitFactor(92.5, 92.53)).toBeCloseTo((92.5 - FIT_SLACK) / 92.53, 6);
    expect(wordFitFactor(92.5, 92.53)).toBeLessThan(0.99);
  });

  it('never shrinks below the floor', () => {
    expect(wordFitFactor(50, 400)).toBe(MIN_WORD_FIT);
  });

  it('does nothing before both sizes are measured', () => {
    expect(wordFitFactor(0, 120)).toBe(1);
    expect(wordFitFactor(120, 0)).toBe(1);
  });
});

describe('snappedFontSize', () => {
  // Pixel 7-like: 2 px per point, system text capped at 1.5 → 3 px per unit.
  const pxPerUnit = 3;

  it('lands below the next whole pixel, so Android rounding up keeps the shrink', () => {
    const size = snappedFontSize(12, 0.978, pxPerUnit); // 35.2 px → 35 px
    expect(Math.ceil(size * pxPerUnit)).toBe(35);
    expect(Math.ceil(size * pxPerUnit)).toBeLessThan(Math.ceil(12 * pxPerUnit));
  });

  it('never rounds back up to the original pixel size', () => {
    for (const factor of [0.99, 0.95, 0.9, 0.8, 0.7, 0.6]) {
      const size = snappedFontSize(12, factor, pxPerUnit);
      expect(Math.ceil(size * pxPerUnit)).toBeLessThanOrEqual(Math.floor(12 * factor * pxPerUnit));
    }
  });

  it('keeps the size when nothing shrinks', () => {
    expect(snappedFontSize(12, 1, pxPerUnit)).toBe(12);
    expect(snappedFontSize(12, 0.9, 0)).toBe(12);
  });
});

describe('fitsColumns', () => {
  it('fits when the widest piece is narrower than a column', () => {
    // (300 - 2·8) / 3 = 94.67 → room 92.67
    expect(fitsColumns({ width: 300, columns: 3, gap: 8, widest: 90 })).toBe(true);
  });

  it('does not fit inside the slack', () => {
    expect(fitsColumns({ width: 300, columns: 3, gap: 8, widest: 93 })).toBe(false);
  });

  it('subtracts a column padding', () => {
    expect(fitsColumns({ width: 300, columns: 3, gap: 8, padding: 10, widest: 90 })).toBe(false);
  });

  it('says yes until measured — the usual layout stays', () => {
    expect(fitsColumns({ width: 0, columns: 3, gap: 8, widest: 500 })).toBe(true);
    expect(fitsColumns({ width: 300, columns: 3, gap: 8, widest: 0 })).toBe(true);
  });
});

describe('quickTileColumns', () => {
  const base = { rowWidth: 320, gap: 12, tilePadding: 8 };

  it('four in a row on a normal phone', () => {
    // A tile's inner width: (320 - 36) / 4 - 8 = 63
    expect(quickTileColumns({ ...base, maxWordWidth: 55 })).toBe(4);
  });

  it('two by two when a word no longer fits a tile (the largest text)', () => {
    expect(quickTileColumns({ ...base, maxWordWidth: 80 })).toBe(2);
  });

  it('four before anything is measured', () => {
    expect(quickTileColumns({ ...base, maxWordWidth: 0 })).toBe(4);
    expect(quickTileColumns({ ...base, rowWidth: 0, maxWordWidth: 80 })).toBe(4);
  });
});

describe('fitsSideBySide', () => {
  it('title and switch share a line while both fit', () => {
    expect(fitsSideBySide({ width: 278, first: 120, second: 140, gap: 8 })).toBe(true);
  });

  it('the switch moves under the title when they do not (the "Yo|ur" case)', () => {
    expect(fitsSideBySide({ width: 278, first: 200, second: 232, gap: 8 })).toBe(false);
  });

  it('stays side by side until all three are measured', () => {
    expect(fitsSideBySide({ width: 0, first: 200, second: 232, gap: 8 })).toBe(true);
    expect(fitsSideBySide({ width: 278, first: 0, second: 232, gap: 8 })).toBe(true);
    expect(fitsSideBySide({ width: 278, first: 200, second: 0, gap: 8 })).toBe(true);
  });
});

describe('splitBoxStyle', () => {
  it('puts placement on the box and the look on the text', () => {
    const { box, text } = splitBoxStyle({
      flex: 1,
      marginTop: 8,
      marginRight: 12,
      alignSelf: 'center' as const,
      fontSize: 12,
      color: '#000',
      textAlign: 'center' as const,
    });
    expect(box).toEqual({ flex: 1, marginTop: 8, marginRight: 12, alignSelf: 'center' });
    expect(text).toEqual({ fontSize: 12, color: '#000', textAlign: 'center' });
  });

  it('sizes and side margins go on the box; padding and position stay on the text', () => {
    const { box, text } = splitBoxStyle({
      width: 120,
      minWidth: 40,
      marginHorizontal: 4,
      marginStart: 2,
      flexBasis: 10,
      padding: 6,
      position: 'relative' as const,
    });
    expect(box).toEqual({ width: 120, minWidth: 40, marginHorizontal: 4, marginStart: 2, flexBasis: 10 });
    expect(text).toEqual({ padding: 6, position: 'relative' });
  });

  it('copes with an empty style', () => {
    expect(splitBoxStyle({})).toEqual({ box: {}, text: {} });
  });
});
