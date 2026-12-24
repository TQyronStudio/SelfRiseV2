/**
 * The level crystal: one stage per level chapter (levelsJourney tiers), and inside a
 * chapter it grows a little with every level. Drawn live by src/components/crystal, as a
 * picture by src/components/ui/Crystal.tsx.
 */
import { LEVEL_TIERS, tierFill, tierOf } from './levelsJourney';

export type CrystalStage = 0 | 1 | 2 | 3 | 4 | 5;

export function crystalStage(level: number): CrystalStage {
  return LEVEL_TIERS.indexOf(tierOf(level)) as CrystalStage;
}

/** 0.88 at the chapter's first level → 1 at its last: the next chapter brings new shards. */
export function crystalGrowth(level: number): number {
  const tier = tierOf(level);
  const first = tierFill(tier, tier.from);
  const share = (tierFill(tier, Math.max(tier.from, level)) - first) / (1 - first);
  return 0.88 + 0.12 * Math.min(1, share);
}
