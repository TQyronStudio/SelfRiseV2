/**
 * Every ending the onboarding can show (E21, P53): with / without a habit, a goal,
 * a gratitude, a check, reminders. Each step can be skipped, so the ending must
 * never contain a sentence claiming a skipped step happened.
 *
 * The EN texts of the main variants are written out below on purpose — they were
 * read, not just checked by a rule.
 */
import i18n from '../../../config/i18n';
import { EndingFacts, onboardingEndingCopy, CopyLine } from '../firstCheckCopy';

const LANGS = ['en', 'de', 'es'] as const;
const fixed = (lang: string) => i18n.getFixedT(lang) as (key: string, options?: object) => string;

interface Run {
  habit: boolean;
  goal: boolean;
  gratitude: boolean;
  checked: boolean;
  remindersOn: boolean;
}

/** A first run: each thing made earns its trophy; XP is whatever the ledger says. */
function factsOf(run: Run): EndingFacts {
  const trophies = Number(run.habit) + Number(run.goal) + Number(run.gratitude);
  const xp = trophies * 50 + (run.gratitude ? 20 : 0) + (run.checked ? 25 : 0);
  return {
    ending: run.habit && run.checked ? 'done' : 'later',
    habitName: run.habit ? 'Drink water' : null,
    remindersOn: run.remindersOn,
    xpToday: xp,
    level: xp >= 100 ? 1 : 0,
    trophies,
  };
}

function render(lang: string, run: Run): string {
  const t = fixed(lang);
  const copy = onboardingEndingCopy(factsOf(run));
  const line = (l: CopyLine | null) => (l ? t(l.key, l.params) : '');
  return [
    line(copy.title),
    copy.stats.map(line).join(' · '),
    line(copy.trophyLine),
    line(copy.body),
    line(copy.reminderLine),
  ]
    .filter(Boolean)
    .join(' | ');
}

const ALL_RUNS: Run[] = [];
for (const habit of [true, false])
  for (const goal of [true, false])
    for (const gratitude of [true, false])
      for (const checked of habit ? [true, false] : [false])
        for (const remindersOn of [true, false])
          ALL_RUNS.push({ habit, goal, gratitude, checked, remindersOn });

describe('onboarding ending — the main variants, read in English', () => {
  it('everything done, ticked', () => {
    expect(render('en', { habit: true, goal: true, gratitude: true, checked: true, remindersOn: false })).toBe(
      'Day 1 done 🔥 | +195 XP today · Level 1 · 1-day streak | 3 trophies earned | ' +
        "That's SelfRise: one small step a day. Come back tomorrow and keep your streak growing."
    );
  });

  it('everything made, tick left for later', () => {
    expect(render('en', { habit: true, goal: true, gratitude: true, checked: false, remindersOn: false })).toBe(
      'Your journey starts today 🌱 | +170 XP today · Level 1 | 3 trophies earned | ' +
        "Tick off “Drink water” once you've done it today. That's your Day 1."
    );
  });

  it('only a habit, later, reminders already on (a restart)', () => {
    expect(render('en', { habit: true, goal: false, gratitude: false, checked: false, remindersOn: true })).toBe(
      "Your journey starts today 🌱 | +50 XP today | 1 trophy earned | Tick off “Drink water” once you've done it today. That's your Day 1. | We'll remind you."
    );
  });

  it('habit skipped, only a gratitude', () => {
    expect(render('en', { habit: false, goal: false, gratitude: true, checked: false, remindersOn: false })).toBe(
      "Your journey starts today 🌱 | +70 XP today | 1 trophy earned | Add your first habit whenever you're ready. That's your Day 1."
    );
  });

  it('every step skipped: no reward, no trophy, nothing claimed', () => {
    expect(render('en', { habit: false, goal: false, gratitude: false, checked: false, remindersOn: true })).toBe(
      "Your journey starts today 🌱 | Add your first habit whenever you're ready. That's your Day 1."
    );
  });
});

describe.each(LANGS)('onboarding ending — all %s variants say only what happened', lang => {
  const t = fixed(lang);
  const dayOne = t('onboarding.done.dayOneTitle');
  const streak = t('onboarding.done.statStreak');
  const remind = t('onboarding.done.laterReminder');
  const remindTomorrow = t('onboarding.done.dayOneBodyReminders');

  it.each(ALL_RUNS)('%j', run => {
    const text = render(lang, run);
    // Clean: no raw key, no leftover braces.
    expect(text).not.toMatch(/onboarding\./);
    expect(text).not.toMatch(/[{}]/);
    // "Day 1 done" and the streak only after a real tick.
    if (!(run.habit && run.checked)) {
      expect(text).not.toContain(dayOne);
      expect(text).not.toContain(streak);
    }
    // No habit → no habit named, nothing to tick.
    if (!run.habit) {
      expect(text).not.toContain('Drink water');
      expect(text).toContain(t('onboarding.done.noHabitBody'));
    }
    // A reminder is promised only to someone who has one, and never without a habit.
    if (!run.remindersOn || !run.habit) {
      expect(text).not.toContain(remind);
      expect(text).not.toContain(remindTomorrow);
    }
    // The trophy line counts exactly what was made.
    const made = Number(run.habit) + Number(run.goal) + Number(run.gratitude);
    if (made === 0) expect(text).not.toContain(t('onboarding.done.trophiesEarned', { count: 1 }));
    else expect(text).toContain(t('onboarding.done.trophiesEarned', { count: made }));
  });
});

describe('onboarding ending — loading and edge facts', () => {
  it('while the ledger loads: no XP or level pill (never a flash of 0)', () => {
    const copy = onboardingEndingCopy({
      ending: 'done',
      habitName: 'Read',
      remindersOn: false,
      xpToday: null,
      level: null,
      trophies: 1,
    });
    expect(copy.stats.map(s => s.key)).toEqual(['onboarding.done.statStreak']);
  });

  it("'done' without a habit cannot claim a check", () => {
    const copy = onboardingEndingCopy({
      ending: 'done',
      habitName: null,
      remindersOn: true,
      xpToday: 0,
      level: 0,
      trophies: 0,
    });
    expect(copy.title.key).toBe('onboarding.done.laterTitle');
    expect(copy.flame).toBe(false);
    expect(copy.stats).toEqual([]);
    expect(copy.reminderLine).toBeNull();
  });
});
