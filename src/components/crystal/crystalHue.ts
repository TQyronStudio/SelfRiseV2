/**
 * The month's crystal: the same crystals, lit from inside by amethyst instead of ice. A finished
 * monthly challenge is not a level and not a finished day, so its crystal is neither blue nor
 * gold (premium-design-plan.md 11.11, B2). The gold stays what it is: it belongs to the day.
 *
 * Only the colours turn, not their light or how they are mixed, so the crystal keeps every
 * facet it has. The small pictures are drawn with the same palette (stills.mjs).
 */
import type { CrystalStage } from '@/src/services/levels/crystalStage';
import { CRYSTAL_PALETTE, type CrystalPalette } from './crystalData';

/** ice = the level, amethyst = a month. */
export type CrystalHue = 'ice' | 'amethyst';

/**
 * The shape of a month's crystal by the stars of its challenge (1–5): each one richer than the
 * one before. The fourth chapter is left out, a slim tower that looks like less than the third,
 * and the fifth, a broad fan, is the top prize: the sixth has more pieces but less crystal.
 */
const MONTH_STAGES: readonly CrystalStage[] = [0, 1, 2, 5, 4];

export function monthStage(stars: number): CrystalStage {
  const at = Math.min(5, Math.max(1, Math.round(stars))) - 1;
  return MONTH_STAGES[at] ?? 0;
}

/** Where the ice (its middle is at 200°) goes, how far its shades stay apart, and how full they are. */
const AMETHYST = { from: 200, to: 272, spread: 0.6, fullness: 0.82 } as const;

/** One colour in linear light: turned around the wheel, as light as it was. */
export function toAmethyst(
  rgb: readonly number[],
  spread: number = AMETHYST.spread
): [number, number, number] {
  const [r = 0, g = 0, b = 0] = rgb;
  const value = Math.max(r, g, b);
  const range = value - Math.min(r, g, b);
  if (value === 0 || range === 0) return [r, g, b];
  const sixth =
    value === r
      ? (g - b) / range
      : value === g
        ? (b - r) / range + 2
        : (r - g) / range + 4;
  const degrees = (sixth * 60 + 360) % 360;
  const hue =
    (AMETHYST.to + (degrees - AMETHYST.from) * spread + 360) % 360;
  const full = Math.min(1, (range / value) * AMETHYST.fullness);
  const part = (n: number) => {
    const k = (n + hue / 60) % 6;
    return value - value * full * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [part(5), part(3), part(1)];
}

/** Stops are [where, r, g, b]. */
const stops = (list: readonly (readonly number[])[], spread?: number) =>
  list.map(([at = 0, ...rgb]) => [at, ...toAmethyst(rgb, spread)]);

function amethystPalette(p: CrystalPalette): CrystalPalette {
  const body: number[] = [];
  for (let i = 0; i < p.body.length; i += 3)
    body.push(...toAmethyst(p.body.slice(i, i + 3)));
  return {
    ...p,
    g0: stops(p.g0),
    g1: stops(p.g1),
    g2: stops(p.g2),
    halo: stops(p.halo),
    fa: stops(p.fa),
    // The light on the ground is the bluest of all: spread like the rest it came out pink.
    fb: stops(p.fb, 0),
    fh: stops(p.fh),
    body,
  };
}

export const CRYSTAL_PALETTES: Record<
  CrystalHue,
  { dark: CrystalPalette; light: CrystalPalette }
> = {
  ice: CRYSTAL_PALETTE,
  amethyst: {
    dark: amethystPalette(CRYSTAL_PALETTE.dark),
    light: amethystPalette(CRYSTAL_PALETTE.light),
  },
};
