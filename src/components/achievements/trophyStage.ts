/**
 * Where the medal and its panel stand in the big trophy window (TrophyWindow.tsx). The button has
 * to be in sight whatever the text: the medal stands a third down the screen, a tall panel first
 * pushes it up as far as the headline allows, and what still does not fit scrolls above the
 * button (before 2026-12-29 it ended below the edge of a small phone with large text, and on
 * iOS there was no other way out of the window).
 */
import { space } from '@/src/design/tokens';

export const MEDAL = 132;
/** The headline stands over the medal, this far above its top. */
export const HEADLINE_OVER = 78;
/** The panel begins under the medal, which lies over its upper edge. */
const OVER_PANEL = 36;

export interface TrophyStage {
  /** The middle of the medal. */
  medalCy: number;
  panelTop: number;
  /** The tallest the panel may be. */
  panelRoom: number;
  /** The panel is taller than that: its text scrolls. */
  scrolls: boolean;
}

export function trophyStage({
  height,
  top,
  bottom,
  panel,
}: {
  height: number;
  /** The safe area. */
  top: number;
  bottom: number;
  /** The height the whole panel would like; 0 = not known yet. */
  panel: number;
}): TrophyStage {
  const below = MEDAL / 2 - OVER_PANEL;
  const end = height - Math.max(bottom, space.lg) - space.xs;
  const wished = Math.max(top + 190, height * 0.33);
  const highest = top + space.sm + HEADLINE_OVER + MEDAL / 2;
  const medalCy = Math.min(wished, Math.max(highest, end - panel - below));
  const panelTop = medalCy + below;
  const panelRoom = end - panelTop;
  return { medalCy, panelTop, panelRoom, scrolls: panel > panelRoom + 1 };
}
