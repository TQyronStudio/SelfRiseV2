/**
 * Which texts onboarding screen 3 shows (FirstCheckCard + DayOneCelebration).
 *
 * Kept import-free like checkDetection.ts, so the rules below are tested without
 * mounting anything:
 * - the ask names the user's habit when it is known, generic wording otherwise;
 * - "Day 1 done" only after a real check — "later" gets an honest variant;
 * - a reminder is promised only to someone who will get one.
 */

/** Where screen 3 is: the ask card, or the full-screen ending after a check / "later". */
export type ScreenThreeEnding = 'done' | 'later';

export interface AskCopyKeys {
  titleKey: 'onboarding.done.askTitleNamed' | 'onboarding.done.title';
  bodyKey: 'onboarding.done.askBodyNamed' | 'onboarding.done.body';
}

export interface EndingCopyKeys {
  titleKey: 'onboarding.done.dayOneTitle' | 'onboarding.done.laterTitle';
  bodyKey:
    | 'onboarding.done.dayOneBodyReminders'
    | 'onboarding.done.dayOneBodyNoReminders'
    | 'onboarding.done.laterBodyNamed'
    | 'onboarding.done.laterBody';
  /** Extra line under the body, or null. */
  reminderLineKey: 'onboarding.done.laterReminder' | null;
  /** XP / level / streak — a reward exists only after a real check. */
  showRewards: boolean;
}

/** Longest habit name quoted in a sentence before it is shortened with "…". */
export const QUOTED_HABIT_NAME_MAX = 40;

/**
 * The habit name as it goes INTO a sentence. Cut in code rather than by the
 * Text's line limit: German puts the verb after the name („Hake „…“ ab"), so a
 * line-limit ellipsis on a very long name would swallow the verb.
 */
export function quotedHabitName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length <= QUOTED_HABIT_NAME_MAX) return trimmed;
  return `${trimmed.slice(0, QUOTED_HABIT_NAME_MAX - 1).trimEnd()}…`;
}

/** @param habitKnown screen 3 knows the onboarding habit and its name */
export function askCopyKeys(habitKnown: boolean): AskCopyKeys {
  return habitKnown
    ? { titleKey: 'onboarding.done.askTitleNamed', bodyKey: 'onboarding.done.askBodyNamed' }
    : { titleKey: 'onboarding.done.title', bodyKey: 'onboarding.done.body' };
}

/**
 * @param ending 'done' after a real check, 'later' after "I'll do it later"
 * @param remindersOn the afternoon reminder is switched on
 * @param habitKnown screen 3 knows the onboarding habit and its name
 */
export function endingCopyKeys(
  ending: ScreenThreeEnding,
  remindersOn: boolean,
  habitKnown: boolean
): EndingCopyKeys {
  if (ending === 'done') {
    return {
      titleKey: 'onboarding.done.dayOneTitle',
      bodyKey: remindersOn
        ? 'onboarding.done.dayOneBodyReminders'
        : 'onboarding.done.dayOneBodyNoReminders',
      reminderLineKey: null,
      showRewards: true,
    };
  }
  return {
    titleKey: 'onboarding.done.laterTitle',
    bodyKey: habitKnown ? 'onboarding.done.laterBodyNamed' : 'onboarding.done.laterBody',
    reminderLineKey: remindersOn ? 'onboarding.done.laterReminder' : null,
    showRewards: false,
  };
}

// ---------------------------------------------------------------------------
// The whole ending (E21): every text it can say, from the facts of THIS run
// ---------------------------------------------------------------------------

/** What really happened in this run — the ending says nothing beyond it (P53). */
export interface EndingFacts {
  /** 'done' only after a real check of the onboarding habit. */
  ending: ScreenThreeEnding;
  /** The onboarding habit's name, or null when the habit step was skipped. */
  habitName: string | null;
  /** The afternoon reminder is already on (a restart) — only then may a line promise one. */
  remindersOn: boolean;
  /** Today's XP from the XP ledger; null while loading (no flash of 0). */
  xpToday: number | null;
  /** The current level; null while loading. */
  level: number | null;
  /** Onboarding trophies this run really unlocked. */
  trophies: number;
}

export interface CopyLine {
  key: string;
  params?: Record<string, string | number>;
}

export interface EndingCopy {
  title: CopyLine;
  body: CopyLine;
  reminderLine: CopyLine | null;
  /** The reward pills — only what was really earned. */
  stats: CopyLine[];
  /** "3 trophies earned", or null without any. */
  trophyLine: CopyLine | null;
  /** The 🔥 of a 1-day streak: only after a real check. */
  flame: boolean;
}

/**
 * The texts of the onboarding ending. Pure, so the test can list EVERY variant
 * and read it: a skippable step must never leave a sentence claiming it happened.
 *
 * - No habit → no "Day 1 done", no streak, no "tick off …": the no-habit body.
 * - "Later" → the honest variant: the task that makes Day 1, no streak.
 * - XP and level are real (the ledger), whichever ending: trophies and the
 *   gratitude earn them without a check. "Level 0" is no reward and stays out.
 */
export function onboardingEndingCopy(facts: EndingFacts): EndingCopy {
  // A check needs a habit: 'done' without one cannot happen, and must not say so.
  const done = facts.ending === 'done' && facts.habitName !== null;
  const keys = endingCopyKeys(done ? 'done' : 'later', facts.remindersOn, facts.habitName !== null);

  const body: CopyLine =
    facts.habitName === null
      ? { key: 'onboarding.done.noHabitBody' }
      : done
        ? { key: keys.bodyKey }
        : { key: keys.bodyKey, params: { habit: facts.habitName } };

  const stats: CopyLine[] = [];
  if (facts.xpToday !== null && facts.xpToday > 0) {
    stats.push({ key: 'onboarding.done.statXp', params: { xp: facts.xpToday } });
  }
  if (facts.level !== null && facts.level > 0) {
    stats.push({ key: 'onboarding.done.statLevel', params: { level: facts.level } });
  }
  if (done) stats.push({ key: 'onboarding.done.statStreak' });

  return {
    title: { key: keys.titleKey },
    body,
    reminderLine:
      facts.habitName !== null && keys.reminderLineKey ? { key: keys.reminderLineKey } : null,
    stats,
    trophyLine:
      facts.trophies > 0
        ? { key: 'onboarding.done.trophiesEarned', params: { count: facts.trophies } }
        : null,
    flame: done,
  };
}
