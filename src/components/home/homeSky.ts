/**
 * Home's sky: the glow at the top of the page, running out into the ground.
 *
 * It is painted from plain colours, not from a glow into "transparent": iOS and Android mix
 * those two differently (on Android it reached lower and was brighter), and the edge under the
 * top row melts what scrolls away into the sky's own colour, so it has to know it (PageEdge).
 */
import type { Palette } from '@/src/design/tokens';

type SkyPalette = Pick<Palette, 'canvas' | 'canvasGlow'>;

/** How far down it reaches. */
export const SKY_HEIGHT = 380;
/** Straight pieces of its curve: nowhere a whole step of a colour away from it. */
const PIECES = 4;

function channels(colour: string): number[] {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(colour);
  if (hex) return [...hex.slice(1).map(part => parseInt(part, 16)), 1];
  const parts = /^rgba\(([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)\)$/.exec(colour);
  if (!parts)
    throw new Error(`Home's sky: "${colour}" is not a colour it can mix`);
  return parts.slice(1).map(Number);
}

/** Its colour `y` points under the top of the screen. The glow loses strength and light at once. */
export function skyAt(c: SkyPalette, y: number): string {
  const ground = channels(c.canvas);
  const glow = channels(c.canvasGlow);
  const left = 1 - Math.min(1, Math.max(0, y / SKY_HEIGHT));
  const strength = glow[3]! * left;
  const mixed = [0, 1, 2].map(i =>
    Math.round(ground[i]! + (glow[i]! * left - ground[i]!) * strength)
      .toString(16)
      .padStart(2, '0')
  );
  return `#${mixed.join('')}`;
}

/** The colours of its gradient, evenly spread over SKY_HEIGHT. */
export function skyColours(c: SkyPalette): [string, string, ...string[]] {
  const at = (piece: number) => skyAt(c, (piece / PIECES) * SKY_HEIGHT);
  return [
    at(0),
    at(1),
    ...Array.from({ length: PIECES - 1 }, (_, i) => at(i + 2)),
  ];
}
