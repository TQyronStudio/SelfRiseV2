/**
 * The numbers a help rule prints (E22) — from the app's own constants, never
 * written into the text, so the "How SelfRise works" page and the help sheets
 * cannot drift from what the app pays. Free of React Native, so the locale guard
 * test can check that every {{value}} a rule's text asks for is supplied here.
 */
import {
  CHALLENGE_MILESTONES,
  KEEP_LEVEL_SHARE,
  MAX_DEBT_DAYS,
  WARM_UP_ACTIVE_DAYS,
  WARMUPS_FOR_STEP_DOWN,
  XP_MULTIPLIERS,
  XP_REWARDS,
} from './gamification';
import { ACHIEVEMENT_XP_REWARDS } from './achievements';
import { RuleId } from './helpTopics';
import { JOURNAL_STREAK_REWARDS } from '../utils/journalStreakMilestones';
import { MAX_GOAL_TRANSACTIONS_PER_DAY } from '../services/gamification/xpLimits';
import { MAX_PAID_GOAL_COMPLETIONS_PER_DAY } from '../services/gamification/goalCompletionGuard';
import { LEVEL_TIERS } from '../services/levels/levelsJourney';
import { printFactor } from '../services/xpDisplay/multiplierDisplay';
import { AchievementRarity } from '../types/gamification';

/** "7, 21, 30, 100 and 365" — the last two joined by the language's "and". */
function listOf(items: number[], and: string): string {
  const parts = items.map(String);
  const last = parts.pop() ?? '';
  return parts.length ? `${parts.join(', ')} ${and} ${last}` : last;
}

/**
 * Numbers a rule's text prints — from the app's constants, never written into
 * the text, so the page and the sheets cannot drift from what the app pays.
 * `and` joins a list ("help.page.and"); `locale` writes a factor ("common.locale": 2.5× / 2,5×).
 */
export function ruleParams(id: RuleId, and: string, locale: string): Record<string, string | number> {
  const J = XP_REWARDS.JOURNAL;
  const G = XP_REWARDS.GOALS;
  switch (id) {
    case 'habitXp':
      return {
        planned: XP_REWARDS.HABIT.SCHEDULED_COMPLETION,
        extra: XP_REWARDS.HABIT.BONUS_COMPLETION,
      };
    case 'three':
      return { perEntry: J.FIRST_ENTRY };
    case 'bonus':
      return {
        star: J.FIRST_BONUS_MILESTONE,
        flame: J.FIFTH_BONUS_MILESTONE,
        crown: J.TENTH_BONUS_MILESTONE,
        each: J.BONUS_ENTRY,
      };
    case 'frozen':
      return { maxDays: MAX_DEBT_DAYS };
    case 'long':
      return { days: listOf(Object.keys(JOURNAL_STREAK_REWARDS).map(Number), and) };
    case 'goalXp':
      return { perLog: G.PROGRESS_ENTRY, perDay: MAX_GOAL_TRANSACTIONS_PER_DAY };
    case 'goalMilestones':
      return {
        m25: G.MILESTONE_25_PERCENT,
        m50: G.MILESTONE_50_PERCENT,
        m75: G.MILESTONE_75_PERCENT,
        done: G.GOAL_COMPLETION,
        perDay: MAX_PAID_GOAL_COMPLETIONS_PER_DAY,
      };
    case 'harmony':
      return {
        days: XP_MULTIPLIERS.HARMONY_STREAK_DAYS_REQUIRED,
        factor: printFactor(XP_MULTIPLIERS.HARMONY_STREAK_MULTIPLIER, locale),
        hours: XP_MULTIPLIERS.HARMONY_STREAK_DURATION,
        cooldownDays: Math.round(XP_MULTIPLIERS.HARMONY_STREAK_COOLDOWN / 24),
      };
    case 'crystal':
      // The chapters after the first: where the crystal changes.
      return { levels: listOf(LEVEL_TIERS.slice(1).map(tier => tier.from), and) };
    case 'combo':
      return {
        count: XP_MULTIPLIERS.ACHIEVEMENT_COMBO_COUNT,
        factor: printFactor(XP_MULTIPLIERS.ACHIEVEMENT_COMBO_MULTIPLIER, locale),
        hours: XP_MULTIPLIERS.ACHIEVEMENT_COMBO_DURATION,
        cooldownDays: Math.round(XP_MULTIPLIERS.ACHIEVEMENT_COMBO_COOLDOWN / 24),
      };
    case 'stars':
      return { keepPercent: Math.round(KEEP_LEVEL_SHARE * 100) };
    case 'warmUp':
      return { activeDays: WARM_UP_ACTIVE_DAYS, inRow: WARMUPS_FOR_STEP_DOWN };
    case 'challengeXp':
      return {
        m25: CHALLENGE_MILESTONES[0].xp,
        m50: CHALLENGE_MILESTONES[1].xp,
        m75: CHALLENGE_MILESTONES[2].xp,
      };
    case 'rarity':
      return {
        common: ACHIEVEMENT_XP_REWARDS[AchievementRarity.COMMON],
        rare: ACHIEVEMENT_XP_REWARDS[AchievementRarity.RARE],
        epic: ACHIEVEMENT_XP_REWARDS[AchievementRarity.EPIC],
        legendary: ACHIEVEMENT_XP_REWARDS[AchievementRarity.LEGENDARY],
      };
    default:
      return {};
  }
}
