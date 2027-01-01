/**
 * What one action unlocked → ONE moment (migration E8 point 1) — pure, tested in
 * __tests__/trophyBatch.test.ts. AchievementContext collects the service's
 * `achievementUnlocked` events of one instant into a batch and asks this rule.
 *
 * - Epic or legendary in the batch → one big window for the rarest, the others
 *   inside it ("Also unlocked") — momentFor().
 * - Only common / rare → one quiet note next to the level badge.
 * - Onboarding: NOTHING opens (Tutorial.md rule 3, E21). Onboarding trophies wait
 *   for the ending, which shows them all at once (tutorialAchievementGate.ts);
 *   anything else unlocked meanwhile stays silent, as it always did. Their XP is
 *   credited as usual — the badge is hidden during onboarding and its sparks fly
 *   once the ending closes.
 */
import { creditedXp } from '../levels/levelsJourney';
import { momentFor, MomentTrophy, TrophyMoment } from './moments';

/** The trophies the onboarding ending can show, in the order it shows them. */
export const ONBOARDING_TROPHIES: readonly string[] = ['first-habit', 'first-goal', 'first-journal'];

export function routeTrophyBatch<T extends MomentTrophy>(
  batch: T[],
  onboardingActive: boolean
): TrophyMoment<T> | null {
  // One trophy per id (the service may report one twice in a burst).
  const seen = new Set<string>();
  const unique = batch.filter(t => (seen.has(t.id) ? false : (seen.add(t.id), true)));
  // Two windows must never meet, and the ending is where onboarding celebrates.
  if (onboardingActive) return null;
  return momentFor(unique);
}

/** The number of that moment: the same XP that flies into the badge, not the catalogue. */
export function trophyBatchXp(credited: number, shown: readonly MomentTrophy[]): number {
  return creditedXp(credited, shown.reduce((sum, item) => sum + item.xp, 0));
}
