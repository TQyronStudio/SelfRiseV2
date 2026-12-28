/**
 * Home's sky (homeSky.ts): plain colours only, the same on both systems, and the edge under the
 * top row can ask what colour it has there.
 */
import { palettes } from '@/src/design/tokens';
import { SKY_HEIGHT, skyAt, skyColours } from '../homeSky';

const rgb = (hex: string) =>
  [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** Straight between the gradient's evenly spread colours, the way both systems draw it. */
function drawn(colours: readonly string[], y: number): number[] {
  const at = (y / SKY_HEIGHT) * (colours.length - 1);
  const piece = Math.min(colours.length - 2, Math.floor(at));
  const [from, to] = [rgb(colours[piece]!), rgb(colours[piece + 1]!)];
  return from.map((v, i) => v + (to[i]! - v) * (at - piece));
}

describe.each(['light', 'dark'] as const)('in %s', mode => {
  const c = palettes[mode];

  it('begins with the whole glow and ends as the ground', () => {
    expect(skyAt(c, 0)).not.toBe(c.canvas.toLowerCase());
    expect(skyAt(c, SKY_HEIGHT)).toBe(c.canvas.toLowerCase());
    expect(skyAt(c, SKY_HEIGHT + 200)).toBe(c.canvas.toLowerCase());
    expect(skyAt(c, -40)).toBe(skyAt(c, 0));
  });

  it('is painted from plain colours, never into a transparent one', () => {
    const colours = skyColours(c);
    expect(colours).toHaveLength(5);
    for (const colour of colours) expect(colour).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('has at every height the colour the edge asks for', () => {
    for (let y = 0; y <= SKY_HEIGHT; y += 5) {
      const asked = rgb(skyAt(c, y));
      drawn(skyColours(c), y).forEach((v, i) => {
        expect(Math.abs(v - asked[i]!)).toBeLessThan(1.5);
      });
    }
  });
});

it('is the sky the iPhone has always drawn', () => {
  // Measured on the phone (light and dark), right under the top row of a large iPhone.
  expect(rgb(skyAt(palettes.light, 118))).toEqual([228, 233, 243]);
  expect(rgb(skyAt(palettes.dark, 118))).toEqual([15, 24, 38]);
});
