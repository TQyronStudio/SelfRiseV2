/**
 * Developer tool (plan D-6, E18): play the monthly challenge moments without
 * waiting for a milestone, a finished challenge or the end of a month.
 *
 * It sends the SAME events the services send, built from this month's real
 * challenge — and changes nothing: no XP, no stars, no stored data (the only
 * listeners besides the moments layer just reload the card and the detail).
 * Shown in Settings only in development builds (__DEV__).
 */
import { DeviceEventEmitter } from 'react-native';
import { MonthlyChallengeService } from '@/src/services/monthlyChallengeService';
import { monthReward } from '@/src/services/monthlyStreak';
import { AchievementCategory, MonthlyChallenge, MonthlyChallengeFailureResult } from '@/src/types/gamification';

export type DevChallengeMoment = 
  | 'milestone'
  | 'milestones'
  | 'complete'
  | 'complete1'
  | 'complete5'
  | 'warmUpThird'
  | 'monthKept'
  | 'monthLost';

export const DEV_CHALLENGE_MOMENTS: { id: DevChallengeMoment; label: string }[] = [
  { id: 'milestone', label: 'Milestone 25 % (quiet note)' },
  { id: 'milestones', label: 'Two milestones in one log' },
  { id: 'complete', label: 'Challenge complete (+1 star, 1.5×)' },
  { id: 'complete1', label: 'The same with a 1★ challenge (smallest crystal)' },
  { id: 'complete5', label: 'The same with a 5★ challenge (richest crystal)' },
  { id: 'warmUpThird', label: 'Third warm-up complete (step-down)' },
  { id: 'monthKept', label: 'Month ended at 75 % (star kept)' },
  { id: 'monthLost', label: 'Month ended at 40 % (star lost)' },
];

const clampStars = (n: number) => Math.min(5, Math.max(1, n));

/** 'YYYY-MM-DD' → the first day of the month before, as the ended month's challenge would start. */
const monthBefore = (date: string): string => {
  const y = Number(date.slice(0, 4));
  const m = Number(date.slice(5, 7));
  const year = m === 1 ? y - 1 : y;
  const month = m === 1 ? 12 : m - 1;
  return `${year}-${String(month).padStart(2, '0')}-01`;
};

/** Another category than the challenge's: the warm-up penalty hits the highest one. */
const otherCategory = (category: string): AchievementCategory =>
  category === AchievementCategory.CONSISTENCY ? AchievementCategory.HABITS : AchievementCategory.CONSISTENCY;

export async function playDevChallengeMoment(moment: DevChallengeMoment): Promise<boolean> {
  const challenge: MonthlyChallenge | null = await MonthlyChallengeService.getCurrentChallenge();
  if (!challenge) return false;
  const milestone = (at: number, xp: number, share: number) =>
    DeviceEventEmitter.emit('monthly_milestone_reached', {
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      challengeTemplateId: challenge.templateId,
      milestone: at,
      xpAwarded: xp,
      requirements: {},
      timestamp: new Date(),
      celebrationType: 'monthly_milestone',
      completionPercentage: share,
    });

  switch (moment) {
    case 'milestone':
      milestone(25, 50, 30);
      return true;
    case 'milestones':
      milestone(50, 100, 80);
      milestone(75, 150, 80);
      return true;
    case 'complete':
    case 'complete1':
    case 'complete5':
    case 'warmUpThird': {
      const warm = moment === 'warmUpThird';
      const starLevel: MonthlyChallenge['starLevel'] =
        moment === 'complete1' ? 1 : moment === 'complete5' ? 5 : challenge.starLevel;
      const shown: MonthlyChallenge = warm
        ? { ...challenge, generationReason: 'warm_up' }
        : { ...challenge, starLevel };
      const months = warm ? 1 : 3;
      const reward = monthReward(challenge.baseXPReward, months);
      const outcome = warm
        ? { category: otherCategory(challenge.category), previousStars: 3, newStars: 2, reason: 'warmup_penalty' as const }
        : {
            category: challenge.category,
            previousStars: starLevel,
            newStars: clampStars(starLevel + 1),
            reason: 'success' as const,
          };
      DeviceEventEmitter.emit('monthly_challenge_completed', {
        challengeId: challenge.id,
        completed: true,
        xpEarned: reward.total,
        completedAt: new Date(),
        baseXP: reward.base,
        streakBonus: reward.streakBonus,
        totalXPEarned: reward.total,
        completionPercentage: 100,
        requirementsCompleted: challenge.requirements.length,
        activeDays: 20,
        milestonesReached: 3,
        oldStarLevel: outcome.previousStars,
        newStarLevel: outcome.newStars,
        starLevelChanged: outcome.previousStars !== outcome.newStars,
        monthlyStreak: months,
        challenge: shown,
        starOutcome: outcome,
        multiplierActivated: !warm,
      });
      return true;
    }
    case 'monthKept':
    case 'monthLost': {
      const lost = moment === 'monthLost';
      const percent = lost ? 40 : 75;
      const first = challenge.requirements[0];
      // The month that ended is the one before this month's challenge.
      const endedStart = monthBefore(challenge.startDate);
      // A star can only be lost from 2 up — start there, so the lost path is really shown.
      const from = lost ? Math.max(2, challenge.starLevel) : challenge.starLevel;
      const to = lost ? from - 1 : from;
      const recap: MonthlyChallengeFailureResult = {
        // A test id: the real month's recap would be shown only once.
        challengeId: `${challenge.id}_dev_${Date.now()}`,
        challengeTitle: challenge.title,
        challengeTemplateId: challenge.templateId,
        category: challenge.category,
        month: endedStart.substring(0, 7),
        completionPercentage: percent,
        requirementsCompleted: 0,
        totalRequirements: challenge.requirements.length,
        activeDays: 12,
        oldStarLevel: from,
        newStarLevel: to,
        starLevelChanged: from !== to,
        failureType: lost ? 'failure' : 'partial',
        consecutiveFailures: lost ? 2 : 1,
        previousStreak: 2,
        // A different id than this month's: the window then offers this month's challenge as the next one.
        challenge: { ...challenge, id: `${challenge.id}_dev`, startDate: endedStart, starLevel: from as MonthlyChallenge['starLevel'] },
        progressValues: first ? { [first.trackingKey]: Math.round((first.target * percent) / 100) } : {},
        starOutcome: {
          category: challenge.category,
          previousStars: from,
          newStars: to,
          reason: lost ? 'double_failure' : 'failure',
        },
      };
      DeviceEventEmitter.emit('monthly_challenge_failed', recap);
      return true;
    }
  }
}
