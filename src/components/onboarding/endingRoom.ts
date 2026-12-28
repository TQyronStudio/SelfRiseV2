/**
 * How the ending shares out the height of the screen (OnboardingEnding.tsx). Pure, tested in
 * __tests__/endingRoom.test.ts.
 *
 * The words come first: everything this run made, its medals and two lines of gratitude fit
 * on one page at rest. Of what is left a sixth shows the sun, the rest is the crystal's.
 * Where little is left (iPhone SE, the lowest Androids), the sun stays down from the start
 * and the gratitude gets one line.
 */
import { SUN_CLEAR } from './pageStop';

/** The part of the crystal's stage that is shown, in its points, and the width of its glow. */
export const CRYSTAL_TALL = 162;
const CRYSTAL_WIDE = 292;
/** On a tablet the words keep this width, and the crystal keeps to them. */
const COLUMN = 560;

/** The air on top 28, title 74, card 170, medals 84, last sentence 42, button and link 120. */
const WORDS = 518;
/** Without the sun: less air, and one line of the gratitude less. */
const SAVED_WITHOUT_SUN = 18;
const AIR = 28;
const LITTLE_AIR = 16;
/** So much of the words are lines of text: they grow with the phone's text size. */
const LINES = 140;
const LARGEST_TEXT = 1.3;
/** On a narrow display the name of a medal takes two lines. */
const NARROW = 380;
const SECOND_LINE = 22;
/** Stays free under the words. */
const SPARE = 10;

const SUN_SHARE = 0.17;
const SUN = [28, 56] as const;
const LEAST_SCALE = 0.7;
const SCALE_WITHOUT_SUN = [0.6, 1] as const;

export interface EndingRoom {
  /** The crystal's. */
  scale: number;
  /** How much of the sun looks out above the button; null = none. */
  sun: number | null;
  /** The air between the clock and the crystal. */
  above: number;
  quoteLines: 1 | 2;
}

const within = (x: number, [least, most]: readonly [number, number]) =>
  Math.min(most, Math.max(least, x));

export function endingRoom({
  width,
  height,
  top,
  bottom,
  fontScale,
}: {
  width: number;
  height: number;
  /** The insets. */
  top: number;
  bottom: number;
  fontScale: number;
}): EndingRoom {
  const left =
    height -
    top -
    bottom -
    WORDS -
    LINES * (within(fontScale, [1, LARGEST_TEXT]) - 1) -
    (width < NARROW ? SECOND_LINE : 0);
  const sun = Math.round(within(left * SUN_SHARE, SUN));
  const free = left - sun - SUN_CLEAR - SPARE;
  if (free < LEAST_SCALE * CRYSTAL_TALL) {
    return {
      scale: within(
        (left + SAVED_WITHOUT_SUN) / CRYSTAL_TALL,
        SCALE_WITHOUT_SUN
      ),
      sun: null,
      above: LITTLE_AIR,
      quoteLines: 1,
    };
  }
  const scale = Math.min(
    free / CRYSTAL_TALL,
    Math.min(width, COLUMN) / CRYSTAL_WIDE
  );
  return {
    scale,
    sun,
    // What even the largest crystal does not need: half over it, half under the words.
    above: AIR + (free - scale * CRYSTAL_TALL) / 2,
    quoteLines: 2,
  };
}
