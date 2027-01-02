/**
 * What a crystal is made of. The level's is ice. A month's is a stone of its own: the month
 * gives the mineral (its colour, its cut, what it does with light), the stars of the challenge
 * how rich it is, the year which side of it is seen (premium-design-plan.md 11.16,
 * technical-guides:Monthly-Challenges.md → "Kámen měsíce"). Gold is none of them: it belongs
 * to the finished day.
 */
import type { CrystalStage } from '@/src/services/levels/crystalStage';
import {
  CRYSTAL_CHAPTERS,
  CRYSTAL_PALETTE,
  type CrystalChapter,
  type CrystalPalette,
} from './crystalData';
import { STONE_COLOURS, type StoneColours } from './stoneColours';

export type StoneName = keyof typeof STONE_COLOURS;
/** ice = the level. A stone, or the same stone with its kinds of shards exchanged. */
export type CrystalHue = 'ice' | StoneName | `${StoneName}-other`;

/** January to December. */
export const STONES = Object.keys(STONE_COLOURS) as StoneName[];

export interface MonthStone {
  name: StoneName;
  hue: Exclude<CrystalHue, 'ice'>;
  /** Its small picture is turned over. */
  mirrored: boolean;
}

/**
 * The stone of a month ('YYYY-MM…'). The same month of the next year shows another side with
 * other shades; only after four years a picture comes back.
 */
export function monthStone(month: string): MonthStone {
  const year = Number(month.slice(0, 4)) || 0;
  const name = STONES[Number(month.slice(5, 7)) - 1] ?? 'garnet';
  return {
    name,
    hue: year % 2 === 1 ? `${name}-other` : name,
    mirrored: year % 4 > 1,
  };
}

const isOther = (hue: CrystalHue): boolean => hue.endsWith('-other');
export const stoneOf = (hue: Exclude<CrystalHue, 'ice'>): StoneName =>
  hue.replace('-other', '') as StoneName;
export const stoneColours = (name: StoneName): StoneColours =>
  STONE_COLOURS[name];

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
/** And back: how many stars have this shape. */
export const starsOf = (stage: CrystalStage): number =>
  Math.max(0, MONTH_STAGES.indexOf(stage)) + 1;

/** The ice's own light and mixing, with the colours of the stone. The gold stays what it is. */
export function crystalPalettes(hue: CrystalHue): {
  dark: CrystalPalette;
  light: CrystalPalette;
} {
  if (hue === 'ice') return CRYSTAL_PALETTE;
  const own = stoneColours(stoneOf(hue))[isOther(hue) ? 'other' : 'usual'];
  return {
    dark: { ...CRYSTAL_PALETTE.dark, ...own.dark },
    light: { ...CRYSTAL_PALETTE.light, ...own.light },
  };
}

type Cut = { chapters: readonly CrystalChapter[] };
/** Each stone is its own file, read when it is first shown: all of them are a megabyte. */
const CUTS: Record<Exclude<StoneName, 'amethyst'>, () => Cut> = {
  garnet: () => require('./stones/garnet'),
  aquamarine: () => require('./stones/aquamarine'),
  diamond: () => require('./stones/diamond'),
  emerald: () => require('./stones/emerald'),
  moonstone: () => require('./stones/moonstone'),
  ruby: () => require('./stones/ruby'),
  peridot: () => require('./stones/peridot'),
  sapphire: () => require('./stones/sapphire'),
  opal: () => require('./stones/opal'),
  topaz: () => require('./stones/topaz'),
  turquoise: () => require('./stones/turquoise'),
};

/** Its shapes, at the places of the level's chapters. The amethyst is cut like the ice. */
export function crystalChapters(hue: CrystalHue): readonly CrystalChapter[] {
  if (hue === 'ice') return CRYSTAL_CHAPTERS;
  const name = stoneOf(hue);
  if (name === 'amethyst') return CRYSTAL_CHAPTERS;
  const { chapters } = CUTS[name]();
  return CRYSTAL_CHAPTERS.map((ice, stage) => {
    const at = MONTH_STAGES.indexOf(stage as CrystalStage);
    return chapters[at] ?? ice;
  });
}
