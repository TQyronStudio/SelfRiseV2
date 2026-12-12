/**
 * Words never break in the middle (E27, the largest system text on a small phone).
 *
 * A label in a narrow place — a tile, a stat column, a tab — can hold a word
 * wider than itself once the system text grows. Android and iOS then break that
 * word between letters ("Gratitu|de", "Compl|eted"). The rules here decide what
 * to do instead; the measuring is done on screen by hidden `TextProbe`s
 * (primitives.tsx: `AppText wordFit`; QuickActions; HabitStatsCard).
 */

/**
 * The widest piece of a label that must stay on one line: words split at spaces,
 * and after a hyphen ("Self-praise" may break as "Self-" / "praise").
 * Picks the longest by characters — the probe then measures it for real.
 */
export function longestSegment(text: string): string {
  let best = '';
  for (const word of text.split(/\s+/)) {
    for (const piece of word.split(/(?<=-)/)) {
      if (piece.length > best.length) best = piece;
    }
  }
  return best;
}

/**
 * The label as drawn: an invisible break opportunity (zero-width space) after
 * each hyphen inside a word. Android does not break after "-" on its own — it
 * split "DEZEMBER-HERA|USFORDERUNG" and "Self-pr|aise" mid-word instead (E27);
 * iOS already breaks there, so nothing changes on iOS.
 */
export function breakAfterHyphens(text: string): string {
  return text.replace(/(?<=[^\s-])-(?=[^\s\u200B-])/g, '-\u200B');
}

/** The smallest a label may shrink to keep its longest word whole. */
export const MIN_WORD_FIT = 0.6;

/**
 * Points kept free when a word must fit: a word measured 92.53 wide in a 92.5
 * column, shrunk by a hair, still broke on Android ("Comp|leted", E27).
 */
export const FIT_SLACK = 2;

/**
 * How much to shrink a label so its widest word fits its width (1 = as is).
 * Unknown sizes (0 — not measured yet) never shrink anything.
 */
export function wordFitFactor(
  width: number,
  wordWidth: number,
  min: number = MIN_WORD_FIT
): number {
  if (width <= 0 || wordWidth <= 0) return 1;
  const room = width - FIT_SLACK;
  if (wordWidth <= room) return 1;
  return Math.max(min, room / wordWidth);
}

/**
 * The font size for a shrink factor, snapped DOWN to a whole device pixel.
 * Android rounds a font size UP to whole pixels, so 2 % smaller (35.2 px) drew
 * at the old 36 px and "Comp|leted" still broke (E27). `pxPerUnit` = device
 * pixels per font unit: pixel ratio × the system text scale in effect (capped).
 * The tiny step under the whole pixel keeps float noise from rounding back up.
 */
export function snappedFontSize(fontSize: number, factor: number, pxPerUnit: number): number {
  if (factor >= 1 || pxPerUnit <= 0) return fontSize;
  const px = Math.floor(fontSize * factor * pxPerUnit);
  return Math.max(1, px - 0.01) / pxPerUnit;
}

/**
 * Does the widest piece fit one of `columns` equal columns of a row? Unknown
 * sizes (0 — not measured yet) say yes: the usual layout stays until measured.
 */
export function fitsColumns(input: {
  width: number;
  columns: number;
  gap: number;
  /** A column's own horizontal padding, both sides together. */
  padding?: number;
  /** The widest piece that must stay whole on one line. */
  widest: number;
}): boolean {
  const { width, columns, gap, padding = 0, widest } = input;
  if (width <= 0 || widest <= 0) return true;
  const inner = (width - (columns - 1) * gap) / columns - padding;
  return widest <= inner - FIT_SLACK;
}

/**
 * Home's quick-action tiles: four in a row while every label's widest word fits
 * a tile, otherwise two by two (the large text stays large instead of shrinking).
 * Not measured yet = four (the usual case, no jump on a normal phone).
 */
export function quickTileColumns(input: {
  rowWidth: number;
  gap: number;
  /** A tile's own horizontal padding, both sides together. */
  tilePadding: number;
  /** The widest word over all four labels (0 = not measured yet). */
  maxWordWidth: number;
}): 2 | 4 {
  const { rowWidth, gap, tilePadding, maxWordWidth } = input;
  return fitsColumns({ width: rowWidth, columns: 4, gap, padding: tilePadding, widest: maxWordWidth })
    ? 4
    : 2;
}

/**
 * Do two pieces fit side by side on one line (a title and its switch)? Unknown
 * sizes (0) say yes — the usual layout stays until measured. Android's own
 * flex-wrap cannot be trusted here: it squeezed "Your habits" to "Yo|ur" next
 * to the period switch instead of wrapping (E27).
 */
export function fitsSideBySide(input: {
  width: number;
  first: number;
  second: number;
  gap: number;
}): boolean {
  const { width, first, second, gap } = input;
  if (width <= 0 || first <= 0 || second <= 0) return true;
  return first + gap + second <= width - FIT_SLACK;
}

/** Style keys that place a box (they go on the wrapper of a word-fit label). */
const BOX_KEYS = [
  'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight',
  'marginHorizontal', 'marginVertical', 'marginStart', 'marginEnd',
  'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf',
  'width', 'minWidth', 'maxWidth',
] as const;

/** Splits a flattened text style into the box's placement and the text's own look. */
export function splitBoxStyle<T extends object>(flat: T): { box: Partial<T>; text: Partial<T> } {
  const box: Record<string, unknown> = {};
  const text: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(flat ?? {})) {
    if ((BOX_KEYS as readonly string[]).includes(key)) box[key] = value;
    else text[key] = value;
  }
  return { box: box as Partial<T>, text: text as Partial<T> };
}
