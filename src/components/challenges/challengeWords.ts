/**
 * What the monthly challenge card and detail say about a challenge (E17). The
 * texts always come through challengeDisplayText.ts — rebuilt from the template
 * in the CURRENT language (Monthly-Challenges.md → i18n Coverage).
 */
import { useMemo } from 'react';
import { useI18n } from '@/src/hooks/useI18n';
import {
  getChallengeDescription,
  getChallengeTitle,
  getRequirementDescription,
} from '@/src/services/challengeDisplayText';
import { MonthlyChallenge } from '@/src/types/gamification';

export const STAR_NAMES = ['novice', 'explorer', 'challenger', 'expert', 'master'] as const;

/** The four areas a challenge comes from, in the order the levels are listed. */
export const CHALLENGE_AREAS = ['habits', 'journal', 'goals', 'consistency'] as const;
export type ChallengeArea = (typeof CHALLENGE_AREAS)[number];

/** A warm-up is made easy on purpose and gives no stars (StarRatingService). */
export function isWarmUp(challenge: MonthlyChallenge): boolean {
  return challenge.generationReason === 'warm_up';
}

/** "December" in the user's language — the card's overline. */
export function monthName(date: string, locale: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(locale, { month: 'long' });
}

/**
 * Old stored challenges (fallbacks without a template) may carry a
 * "beginner-friendly target" label — never shown (UI Content Restrictions).
 * Moved 1:1 from the old detail window.
 */
export function withoutBeginnerLabel(text: string): string {
  return text
    .replace(/\(?\s*beginner[-\s]?friendly\s+target\s*\)?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function useChallengeWords(challenge: MonthlyChallenge) {
  const { t } = useI18n();
  return useMemo(() => {
    const title = getChallengeTitle(challenge);
    return {
      title: isWarmUp(challenge) ? `${t('monthlyChallenge.warmUpPrefix')}: ${title}` : title,
      description: getChallengeDescription(challenge),
      requirement: (index: number) => {
        const requirement = challenge.requirements[index];
        return requirement ? withoutBeginnerLabel(getRequirementDescription(challenge, requirement)) : '';
      },
      area: t(`monthlyChallenge.categories.${challenge.category}`),
      starName: (stars: number) =>
        t(`monthlyChallenge.starLevels.${STAR_NAMES[Math.min(5, Math.max(1, stars)) - 1]}`),
    };
  }, [challenge, t]);
}
