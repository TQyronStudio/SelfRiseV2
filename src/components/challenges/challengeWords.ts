/**
 * What the monthly challenge card and detail say about a challenge (E17). The
 * texts always come through challengeDisplayText.ts — rebuilt from the template
 * in the CURRENT language (Monthly-Challenges.md → i18n Coverage).
 */
import { useEffect, useMemo, useState } from 'react';
import type { TFunction } from 'i18next';
import { useI18n } from '@/src/hooks/useI18n';
import {
  getChallengeDescription,
  getChallengeTitle,
  getRequirementDescription,
} from '@/src/services/challengeDisplayText';
import { MonthlyChallenge, MonthlyChallengeProgress } from '@/src/types/gamification';
import { MonthlyProgressTracker } from '@/src/services/monthlyProgressTracker';
import { activeDaysSince, challengeFrom } from '@/src/services/challengeMetrics';
import { BALANCE_MIN_ACTIVE_DAYS } from '@/src/constants/gamification';
import { today as todayString } from '@/src/utils/date';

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

/** The same at the start of a line: Spanish months are written small. */
export function monthTitle(date: string, locale: string): string {
  const name = monthName(date, locale);
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}

/** The stone's name inside a sentence: only German writes it large there. */
export function inSentence(name: string, locale: string): string {
  return locale.startsWith('de') ? name : name.toLocaleLowerCase(locale);
}

/** "50% and 75% of the way" — the milestones one step has crossed. */
export function milestoneWords(t: TFunction, percents: readonly number[]): string {
  const [a, b, c] = percents;
  if (percents.length >= 3)
    return t('monthlyChallenge.moments.milestonesThree', { first: a, second: b, third: c });
  return percents.length === 2
    ? t('monthlyChallenge.moments.milestonesTwo', { first: a, second: b })
    : t('monthlyChallenge.moments.milestoneNote', { percent: a });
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
      /** The card's one sentence: what counts, without the count of characters. */
      onCard: () => {
        const first = challenge.requirements[0];
        if (!first) return getChallengeDescription(challenge);
        return first.trackingKey === 'quality_journal_entries'
          ? t('monthlyChallenge.card.fullEntries')
          : withoutBeginnerLabel(getRequirementDescription(challenge, first)) || getChallengeDescription(challenge);
      },
      area: t(`monthlyChallenge.categories.${challenge.category}`),
      starName: (stars: number) =>
        t(`monthlyChallenge.starLevels.${STAR_NAMES[Math.min(5, Math.max(1, stars)) - 1]}`),
    };
  }, [challenge, t]);
}

/**
 * A balance challenge that is still measuring (R3, E32): the score counts only
 * from BALANCE_MIN_ACTIVE_DAYS active days. Returns the active days still
 * needed, null when the challenge has no balance score or it already counts,
 * and undefined while that is not known yet (say nothing rather than flash
 * "0 of 70" first). Re-read whenever the progress changes (a new active day).
 */
export function useBalanceMeasuring(
  challenge: MonthlyChallenge,
  progress: MonthlyChallengeProgress
): number | null | undefined {
  const hasBalance = challenge.requirements.some(r => r.trackingKey === 'balance_score');
  const [missing, setMissing] = useState<number | null | undefined>(hasBalance ? undefined : null);
  useEffect(() => {
    if (!hasBalance) {
      setMissing(null);
      return undefined;
    }
    let alive = true;
    MonthlyProgressTracker.getChallengeSnapshots(challenge)
      .then(snapshots => {
        if (!alive) return;
        const from = challengeFrom(challenge.startDate, challenge.createdAt);
        const active = activeDaysSince(snapshots, from, todayString());
        setMissing(active < BALANCE_MIN_ACTIVE_DAYS ? BALANCE_MIN_ACTIVE_DAYS - active : null);
      })
      .catch(() => {
        if (alive) setMissing(null);
      });
    return () => {
      alive = false;
    };
  }, [challenge, progress, hasBalance]);
  return missing;
}
