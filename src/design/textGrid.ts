/**
 * A line height a hair above the pixel grid, so wrapped text on iOS never draws
 * one line short.
 *
 * THE BUG (React Native issue #58970, fixed only in RN 0.88.1 — we run 0.83):
 * Yoga rounds a text box's height in float, so a box that straddles y = 2048
 * (or 4096…) in a long scroll page on a 3× screen can come out one float step
 * short — 43.9998 instead of 44. TextKit then decides the last line "doesn't
 * fit" and lays it out unwrapped with NSLineBreakByClipping: the words squeeze
 * onto the line above and are cut at the right edge, with an empty gap below.
 * Seen on "How SelfRise works" (E22a): the challenge section's first rule.
 *
 * THE FIX: text measurement rounds the height UP to the pixel grid, so a line
 * height of grid + 0.001 measures almost a full pixel taller than it needs —
 * slack that swallows Yoga's float step. Whole-point line heights have zero
 * slack, which is why every token line height (22, 20…) was exposed. 0.001 per
 * line stays under one pixel for ~300 lines in one Text.
 *
 * Remove when the app reaches RN 0.88.1+ (the Yoga fix rounds in double).
 * Pure (no react-native import), so it is unit-tested directly.
 */

export const LINE_HEIGHT_SLACK = 0.001;

/** `lineHeight` → the next pixel-grid value at `pixelRatio`, plus the slack. */
export function gridSafeLineHeight(lineHeight: number, pixelRatio: number): number {
  const onGrid = Math.ceil(lineHeight * pixelRatio - 1e-6) / pixelRatio;
  return onGrid + LINE_HEIGHT_SLACK;
}
