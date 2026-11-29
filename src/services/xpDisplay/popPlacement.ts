/**
 * Where the "+N XP" / "−N XP" note sits (Petr 2026-11-29): the amount is shown
 * ONCE, where the user acted — but above the finger, not under it (the control
 * the user just tapped is under the thumb, and its card lights up when checked),
 * and always whole on screen (the habit check sits at the right edge).
 *
 * Pure — tested in __tests__/popPlacement.test.ts. The sparks of a gain leave
 * from this same point, so the note visibly bursts into them.
 */
export interface PopPoint {
  x: number;
  y: number;
}

/** The note's centre sits this far above the control's centre (a 44 pt control + a gap). */
export const POP_LIFT = 34;
/** Half the widest everyday note ("+150 XP" at the largest allowed text size). */
export const POP_HALF_WIDTH = 48;
/** Room kept between the note and the screen's edges. */
export const POP_EDGE = 12;

export function popPlacement(at: PopPoint, layerWidth: number): PopPoint {
  const min = POP_EDGE + POP_HALF_WIDTH;
  const max = Math.max(min, layerWidth - POP_EDGE - POP_HALF_WIDTH);
  return {
    x: Math.min(max, Math.max(min, at.x)),
    y: Math.max(POP_EDGE + POP_LIFT / 2, at.y - POP_LIFT),
  };
}
