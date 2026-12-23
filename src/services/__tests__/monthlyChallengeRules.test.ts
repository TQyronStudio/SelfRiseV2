// Monthly challenge screens — the rules behind the Home card and the detail (E17).
//
// WHY THIS EXISTS: the detail promises things in words — "about 2 a day gets
// you there", "7 more keeps your star level", "50 % · +100 XP". Each sentence
// must come from the app's own rules, and the calendar must keep the old
// calendar's meaning of a day (derived keys, day-guarded keys, counters).

import {
  calendarDailyTarget,
  calendarDayLevel,
  challengeCardState,
  challengeDay,
  challengePace,
  challengeShare,
  dayLevel,
  fairCeiling,
  DERIVED_TRACKING_KEYS,
  doneWindowStars,
  foldMilestones,
  recapWindowStars,
  formatRequirementValue,
  requirementKind,
  requirementPerDayMax,
  requirementProgress,
  requirementShare,
  SKELETON_DELAY_MS,
} from '../monthlyChallengeRules';
import { KEEP_LEVEL_SHARE } from '../../constants/gamification';

describe('monthly challenge: the highest fair target', () => {
  it('is about 90 % of what is possible', () => {
    expect([28, 30, 31].map(days => fairCeiling(days, 4))).toEqual([25, 27, 28]); // days of a month
    expect(fairCeiling(93, 1)).toBe(84); // detailed entries
  });

  it('always leaves room for one miss, and never asks for less than 1', () => {
    for (let possible = 2; possible <= 200; possible++) {
      expect(fairCeiling(possible, 4)).toBeLessThan(possible);
    }
    expect([1, 2, 4].map(possible => fairCeiling(possible, 4))).toEqual([1, 1, 3]);
  });

  it('at the top level it is everything there is', () => {
    expect([31, 93, 1, 0].map(possible => fairCeiling(possible, 5))).toEqual([31, 93, 1, 1]);
  });
});

describe('monthly challenge: how far it is', () => {
  it('never counts a requirement above its target', () => {
    expect(requirementShare({ done: 80, target: 62 })).toBe(1);
    expect(requirementShare({ done: 31, target: 62 })).toBe(0.5);
    expect(requirementShare({ done: -3, target: 62 })).toBe(0);
    expect(requirementShare({ done: 0, target: 0 })).toBe(1);
  });

  it('is the average of the requirements, like the tracker’s percentage', () => {
    expect(
      challengeShare([
        { done: 62, target: 62 },
        { done: 5, target: 10 },
      ])
    ).toBe(0.75);
    // Overshooting one does not hide the other.
    expect(
      challengeShare([
        { done: 200, target: 62 },
        { done: 0, target: 10 },
      ])
    ).toBe(0.5);
    expect(challengeShare([])).toBe(0);
  });

  it('reads a requirement from the tracker’s progress map', () => {
    expect(
      requirementProgress(
        { trackingKey: 'triple_feature_days', target: 18 },
        { triple_feature_days: 9 }
      )
    ).toEqual({ done: 9, target: 18, perDayMax: 1, kind: 'days' });
    expect(
      requirementProgress({ trackingKey: 'scheduled_habit_completions', target: 62 }, undefined)
    ).toEqual({ done: 0, target: 62, perDayMax: undefined, kind: 'count' });
  });
});

describe('monthly challenge: what a requirement can grow by', () => {
  it('knows the kind of every template’s key', () => {
    expect(requirementKind('scheduled_habit_completions')).toBe('count');
    expect(requirementKind('unique_weekly_habits')).toBe('count');
    expect(requirementKind('bonus_habit_completions')).toBe('count');
    expect(requirementKind('quality_journal_entries')).toBe('count');
    expect(requirementKind('total_journal_entries_with_bonus')).toBe('count');
    expect(requirementKind('goal_completions')).toBe('count');
    expect(requirementKind('monthly_xp_total')).toBe('count');
    expect(requirementKind('daily_goal_progress')).toBe('days');
    expect(requirementKind('triple_feature_days')).toBe('days');
    expect(requirementKind('perfect_days')).toBe('days');
    expect(requirementKind('habit_streak_days')).toBe('inARow');
    expect(requirementKind('daily_journal_streak')).toBe('inARow');
    expect(requirementKind('avg_entry_length')).toBe('level');
    expect(requirementKind('balance_score')).toBe('level');
  });

  it('caps days at one a day and detailed entries at three', () => {
    expect(requirementPerDayMax('perfect_days')).toBe(1);
    expect(requirementPerDayMax('habit_streak_days')).toBe(1);
    expect(requirementPerDayMax('quality_journal_entries')).toBe(3);
    expect(requirementPerDayMax('scheduled_habit_completions')).toBeUndefined();
  });

  it('never shows a fraction', () => {
    // The balance score reads as points out of 100, not a second percentage (E32)
    expect(formatRequirementValue('balance_score', 0.623)).toBe('62');
    // Down, like the finish line: 0.696 of a 0.70 target must not read "70 of 70"
    expect(formatRequirementValue('balance_score', 0.696)).toBe('69');
    expect(formatRequirementValue('balance_score', 0.7)).toBe('70');
    expect(formatRequirementValue('avg_entry_length', 71.6)).toBe('72');
    expect(formatRequirementValue('scheduled_habit_completions', 46)).toBe('46');
    expect(formatRequirementValue('monthly_xp_total', -5)).toBe('0');
    // With the user's locale: thousands separators (E32 — "9800 von 15000")
    expect(formatRequirementValue('monthly_xp_total', 15000, 'en-US')).toBe('15,000');
    expect(formatRequirementValue('monthly_xp_total', 15000, 'de-DE')).toBe('15.000');
  });
});

describe('monthly challenge: the pace', () => {
  it('is on track when an even month would be no further', () => {
    // Day 22 of 31: 21/31 = 67.7 % should be behind the user.
    expect(challengePace([{ done: 46, target: 62 }], 22, 31)).toEqual({
      state: 'onTrack',
      left: 16,
      daysLeft: 10,
      perDay: 2,
      toKeepLevel: null,
    });
  });

  it('is behind when it is not, and says what a day must bring', () => {
    expect(challengePace([{ done: 9, target: 18 }], 22, 31)).toEqual({
      state: 'behind',
      left: 9,
      daysLeft: 10,
      perDay: 1,
      toKeepLevel: null,
    });
    expect(challengePace([{ done: 20, target: 62 }], 22, 31)).toMatchObject({
      state: 'behind',
      perDay: 5,
    });
  });

  it('gives today the benefit of the doubt', () => {
    expect(challengePace([{ done: 0, target: 62 }], 1, 31).state).toBe('onTrack');
    expect(challengePace([{ done: 30, target: 60 }], 16, 30).state).toBe('onTrack');
    expect(challengePace([{ done: 29, target: 60 }], 16, 30).state).toBe('behind');
  });

  it('speaks about the requirement that is furthest behind', () => {
    const pace = challengePace(
      [
        { done: 60, target: 62 },
        { done: 4, target: 20 },
      ],
      22,
      31
    );
    expect(pace).toMatchObject({ state: 'behind', left: 16 });
  });

  it('is done only when every requirement is', () => {
    expect(
      challengePace(
        [
          { done: 62, target: 62 },
          { done: 19, target: 20 },
        ],
        30,
        31
      ).state
    ).not.toBe('done');
    expect(challengePace([{ done: 62, target: 62 }], 27, 31)).toMatchObject({
      state: 'done',
      left: 0,
      perDay: 0,
    });
  });

  it('says so when a day-capped requirement cannot be reached any more', () => {
    // "Days with…": one a day at most. 12 left, 7 days open.
    const days = { done: 6, target: 18, perDayMax: 1 };
    expect(challengePace([days], 25, 31)).toEqual({
      state: 'outOfReach',
      left: 12,
      daysLeft: 7,
      perDay: 2,
      // 70 % of 18 = 12.6 → 13; 7 more, and 7 days are open.
      toKeepLevel: 7,
    });
    // Still exactly reachable: 7 left in 7 days.
    expect(challengePace([{ done: 11, target: 18, perDayMax: 1 }], 25, 31).state).toBe(
      'behind'
    );
    // Without a cap anything can still be caught up.
    expect(challengePace([{ done: 6, target: 18 }], 25, 31).state).toBe('behind');
  });

  it('knows detailed entries are three a day at most', () => {
    // 40 left in 10 days: 3 a day is 30 — out of reach; 4 a day would not be.
    const quality = requirementProgress(
      { trackingKey: 'quality_journal_entries', target: 90 },
      { quality_journal_entries: 50 }
    );
    expect(challengePace([quality], 22, 31).state).toBe('outOfReach');
  });

  it('protects the star level with the app’s own share', () => {
    const target = 20;
    const pace = challengePace([{ done: 0, target, perDayMax: 1 }], 31, 31);
    // Nothing is reachable in one day, so nothing is promised.
    expect(pace).toMatchObject({ state: 'outOfReach', toKeepLevel: null });
    const keep = challengePace([{ done: 5, target, perDayMax: 1 }], 22, 31);
    expect(keep.toKeepLevel).toBe(Math.ceil(target * KEEP_LEVEL_SHARE) - 5);
  });

  it('does not promise the star level when even 70 % is gone', () => {
    expect(challengePace([{ done: 2, target: 18, perDayMax: 1 }], 27, 31)).toMatchObject({
      state: 'outOfReach',
      toKeepLevel: null,
    });
  });

  it('tells a user past 70 % that the level is already safe', () => {
    expect(challengePace([{ done: 13, target: 18, perDayMax: 1 }], 29, 31)).toMatchObject({
      state: 'outOfReach',
      toKeepLevel: 0,
    });
  });

  it('asks a run of days only to keep going, while it can still be made', () => {
    const run = requirementProgress(
      { trackingKey: 'habit_streak_days', target: 12 },
      { habit_streak_days: 5 }
    );
    expect(challengePace([run], 20, 31)).toMatchObject({ state: 'inARow', left: 7 });
    // 7 more in a row, 3 days open: gone this month.
    expect(challengePace([run], 29, 31).state).toBe('outOfReach');
  });

  it('never gives an average a "per day"', () => {
    const avg = requirementProgress(
      { trackingKey: 'avg_entry_length', target: 84 },
      { avg_entry_length: 71 }
    );
    expect(challengePace([avg], 20, 31)).toMatchObject({ state: 'level', perDay: 0 });
    const reached = requirementProgress(
      { trackingKey: 'balance_score', target: 0.81 },
      { balance_score: 0.83 }
    );
    expect(challengePace([reached], 20, 31).state).toBe('done');
  });

  it('never speaks in fractions and survives odd input', () => {
    expect(challengePace([{ done: 8.5, target: 18 }], 22, 31).left).toBe(10);
    expect(challengePace([{ done: 1, target: 18 }], 40, 31).daysLeft).toBe(1);
  });

  it('counts the last day as one day left', () => {
    expect(challengePace([{ done: 59, target: 62 }], 31, 31)).toMatchObject({
      daysLeft: 1,
      perDay: 3,
    });
  });
});

describe('monthly challenge: the month', () => {
  it('finds today in the month and clamps it into it', () => {
    expect(challengeDay('2026-12-01', '2026-12-31', '2026-12-06')).toEqual({ day: 6, days: 31 });
    expect(challengeDay('2026-02-01', '2026-02-28', '2026-02-28')).toEqual({ day: 28, days: 28 });
    expect(challengeDay('2026-12-01', '2026-12-31', '2027-01-02').day).toBe(31);
    expect(challengeDay('2026-12-01', '2026-12-31', '2026-11-30').day).toBe(1);
    // A daylight-saving change inside the month moves nothing.
    expect(challengeDay('2026-03-01', '2026-03-31', '2026-03-30')).toEqual({ day: 30, days: 31 });
  });

  it('spreads every requirement over the month', () => {
    expect(calendarDailyTarget([{ target: 62 }], 31)).toBe(2);
    expect(calendarDailyTarget([{ target: 31 }, { target: 62 }], 31)).toBe(3);
    expect(calendarDailyTarget([{ target: 62 }], 0)).toBe(0);
  });
});

describe('monthly challenge: a day in the calendar', () => {
  it('uses the app’s thresholds against an even daily share', () => {
    expect(dayLevel(0, 2)).toBe('none');
    expect(dayLevel(0.1, 2)).toBe('none');
    expect(dayLevel(0.2, 2)).toBe('some');
    expect(dayLevel(1, 2)).toBe('some');
    expect(dayLevel(1.02, 2)).toBe('good');
    expect(dayLevel(1.8, 2)).toBe('good');
    expect(dayLevel(1.82, 2)).toBe('full');
    expect(dayLevel(5, 2)).toBe('full');
    expect(dayLevel(1, 0)).toBe('full');
    expect(dayLevel(0, 0)).toBe('none');
  });

  it('shows a counter’s day by its sum, and an active day faintly', () => {
    const key = 'scheduled_habit_completions';
    expect(calendarDayLevel(key, { dailyContributions: { [key]: 2 } }, 2)).toBe('full');
    expect(calendarDayLevel(key, { dailyContributions: { [key]: 1.1 } }, 2)).toBe('good');
    expect(calendarDayLevel(key, { dailyContributions: { [key]: 0.5 } }, 2)).toBe('some');
    // Activity that added nothing to THIS challenge (N-3.10).
    expect(calendarDayLevel(key, { dailyContributions: {}, xpEarnedToday: 25 }, 2)).toBe('some');
    expect(calendarDayLevel(key, { dailyContributions: {} }, 2)).toBe('none');
    expect(calendarDayLevel(key, undefined, 2)).toBe('none');
  });

  it('reads derived keys from the day’s facts, not its contributions', () => {
    expect(DERIVED_TRACKING_KEYS).toContain('perfect_days');
    expect(calendarDayLevel('perfect_days', { isPerfectDay: true }, 1)).toBe('full');
    expect(calendarDayLevel('perfect_days', { isPerfectDay: false, xpEarnedToday: 10 }, 1)).toBe(
      'some'
    );
    expect(calendarDayLevel('triple_feature_days', { isTripleFeatureDay: true }, 1)).toBe('full');
    expect(calendarDayLevel('daily_engagement_streak', { xpEarnedToday: 5 }, 1)).toBe('full');
    expect(calendarDayLevel('monthly_xp_total', { xpEarnedToday: 30 }, 50)).toBe('good');
    expect(calendarDayLevel('avg_entry_length', { xpEarnedToday: 30 }, 50)).toBe('good');
    expect(calendarDayLevel('balance_score', { xpEarnedToday: 0 }, 50)).toBe('none');
  });

  it('counts a day-guarded key’s day once it counted', () => {
    const key = 'daily_journal_streak';
    expect(calendarDayLevel(key, { dailyContributions: { [key]: 1 } }, 0.8)).toBe('full');
    expect(calendarDayLevel(key, { dailyContributions: { [key]: 0 }, xpEarnedToday: 8 }, 0.8)).toBe(
      'some'
    );
  });
});

describe("monthly challenge: the Home card's face", () => {
  it('keeps the card the user sees while it refreshes, even if the refresh fails', () => {
    expect(challengeCardState({ hasChallenge: true, loading: true, failed: false })).toBe('ready');
    expect(challengeCardState({ hasChallenge: true, loading: false, failed: true })).toBe('ready');
  });

  it('shows the error with a way to try again only when there is nothing to show', () => {
    expect(challengeCardState({ hasChallenge: false, loading: false, failed: true })).toBe('error');
    // A retry that is running is still the error's retry, not a blank skeleton.
    expect(challengeCardState({ hasChallenge: false, loading: true, failed: true })).toBe('error');
  });

  it("loads first, and waits for the month's challenge after that", () => {
    expect(challengeCardState({ hasChallenge: false, loading: true, failed: false })).toBe(
      'loading'
    );
    expect(challengeCardState({ hasChallenge: false, loading: false, failed: false })).toBe(
      'preparing'
    );
    expect(SKELETON_DELAY_MS).toBe(250);
  });
});

describe('the moments (E18): one note, one window, nothing told twice', () => {
  const m = (milestone: number, xp: number, completionPercentage?: number) => ({
    challengeId: 'c1',
    milestone,
    xpAwarded: xp,
    completionPercentage,
  });

  it('folds the milestones of one write into one note with their XP summed', () => {
    expect(foldMilestones([m(50, 100, 80), m(75, 150, 80)])).toEqual({
      challengeId: 'c1',
      percents: [50, 75],
      xp: 250,
    });
    expect(foldMilestones([m(25, 50, 30)])).toEqual({ challengeId: 'c1', percents: [25], xp: 50 });
  });

  it('says nothing when the same write completed the challenge — its window speaks', () => {
    expect(foldMilestones([m(75, 150, 100)])).toBeNull();
    expect(foldMilestones([])).toBeNull();
  });

  it('a duplicate event never shows a milestone twice; old events without a share still fold', () => {
    expect(foldMilestones([m(25, 50), m(25, 50)])).toEqual({ challengeId: 'c1', percents: [25], xp: 100 });
  });

  const habits = { category: 'habits', starLevel: 3 };

  it('challenge complete: the new star arrives inside the window', () => {
    expect(
      doneWindowStars({ ...habits, warmUp: false }, { category: 'habits', previousStars: 3, newStars: 4, reason: 'success' })
    ).toEqual({ from: 3, to: 4, line: 'starUp', stepDown: null });
    // Already at the top: it holds.
    expect(
      doneWindowStars(
        { category: 'habits', starLevel: 5, warmUp: false },
        { category: 'habits', previousStars: 5, newStars: 5, reason: 'success' }
      )
    ).toEqual({ from: 5, to: 5, line: 'topLevel', stepDown: null });
  });

  it('the third warm-up: own stars unchanged, the OTHER category steps down in the same window', () => {
    // StarRatingService lowered Journal, the warm-up was a Habits challenge — the
    // old window showed Journal's 4 → 3 as if it were the Habits level.
    expect(
      doneWindowStars(
        { category: 'habits', starLevel: 1, warmUp: true },
        { category: 'journal', previousStars: 4, newStars: 3, reason: 'warmup_penalty' }
      )
    ).toEqual({ from: 1, to: 1, line: 'warmUp', stepDown: { category: 'journal', to: 3 } });
  });

  it('your month: the level stays, or drops after the second miss in a row', () => {
    expect(
      recapWindowStars(habits, { category: 'habits', previousStars: 3, newStars: 3, reason: 'failure' })
    ).toEqual({ from: 3, to: 3, line: 'kept', stepDown: null });
    expect(
      recapWindowStars(habits, { category: 'habits', previousStars: 3, newStars: 2, reason: 'double_failure' })
    ).toEqual({ from: 3, to: 2, line: 'lost', stepDown: null });
    // A failed third warm-up lowers another category; this one is kept.
    expect(
      recapWindowStars(
        { category: 'goals', starLevel: 1 },
        { category: 'consistency', previousStars: 2, newStars: 1, reason: 'warmup_penalty' }
      )
    ).toEqual({ from: 1, to: 1, line: 'kept', stepDown: { category: 'consistency', to: 1 } });
  });

  it('never below one star: a step-down that changed nothing is not told', () => {
    expect(
      doneWindowStars(
        { category: 'habits', starLevel: 1, warmUp: true },
        { category: 'consistency', previousStars: 1, newStars: 1, reason: 'warmup_penalty' }
      ).stepDown
    ).toBeNull();
  });
});
