/**
 * RN #58970: wrapped text far down a long iOS page drew one line short, because
 * Yoga's float rounding left the box a hair under N × lineHeight. The line
 * height must sit ABOVE the pixel grid so the measured height has slack.
 */
import { gridSafeLineHeight, LINE_HEIGHT_SLACK } from '../textGrid';
import { type } from '../tokens';

/** Measured text height, as React Native rounds it: up to the pixel grid. */
function measured(lines: number, lineHeight: number, ratio: number): number {
  return Math.ceil(lines * lineHeight * ratio - 1e-9) / ratio;
}

/** The float step Yoga can lose on a box straddling y = 2048 (2^-12, see the issue). */
const YOGA_STEP = 2 ** -12;

describe('gridSafeLineHeight', () => {
  test.each([1, 2, 3])('every text token keeps slack for Yoga at %i×', ratio => {
    for (const [variant, t] of Object.entries(type)) {
      const safe = gridSafeLineHeight(t.lineHeight, ratio);
      for (const lines of [1, 2, 3, 8, 40]) {
        const box = measured(lines, safe, ratio) - YOGA_STEP;
        // What TextKit needs to fit every line.
        const need = lines * safe;
        if (box < need) throw new Error(`${variant} at ${ratio}×, ${lines} lines: ${box} < ${need}`);
      }
    }
  });

  test('a whole-point line height alone has no slack (why the fix exists)', () => {
    expect(measured(2, 22, 3) - YOGA_STEP).toBeLessThan(2 * 22);
  });

  test('stays visually the same line height (under a pixel more)', () => {
    expect(gridSafeLineHeight(22, 3)).toBeCloseTo(22 + LINE_HEIGHT_SLACK, 6);
    expect(gridSafeLineHeight(22.2, 3)).toBeCloseTo(22 + 1 / 3 + LINE_HEIGHT_SLACK, 6);
  });
});
