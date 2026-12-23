/**
 * E32 — the monthly challenge measures as pure functions (challengeMetrics.ts).
 */
import {
  activeDaysSince,
  balanceScore,
  challengeFrom,
  currentRun,
  dayFeatures,
  daysBetweenInclusive,
  deepEntries,
  deepEntryMinLength,
  earnedXP,
  qualityEntries,
  weeklyVariety,
  xpByArea,
} from '../challengeMetrics';
import { XPSourceType } from '../../types/gamification';
import { DateString } from '../../types/common';

const d = (s: string) => s as DateString;
const tx = (source: XPSourceType, amount: number) => ({ source, amount });

describe('the challenge window', () => {
  test('counts from the later of the month start and the day it was made', () => {
    expect(challengeFrom(d('2026-12-01'), new Date(2026, 11, 10, 9))).toBe('2026-12-10');
    expect(challengeFrom(d('2026-12-01'), new Date(2026, 10, 28, 9))).toBe('2026-12-01');
    expect(challengeFrom(d('2026-12-01'), undefined)).toBe('2026-12-01');
    expect(challengeFrom(d('2026-12-01'), 'not a date')).toBe('2026-12-01');
  });

  test('days between, both included', () => {
    expect(daysBetweenInclusive(d('2026-12-11'), d('2026-12-31'))).toBe(21);
    expect(daysBetweenInclusive(d('2026-12-31'), d('2026-12-31'))).toBe(1);
    expect(daysBetweenInclusive(d('2027-01-01'), d('2026-12-31'))).toBe(0);
  });
});

describe('a run of days', () => {
  const set = (...days: string[]) => new Set(days);
  test('ends today, or yesterday while today has nothing yet', () => {
    expect(currentRun(set('2026-12-18', '2026-12-19', '2026-12-20'), d('2026-12-01'), d('2026-12-20'))).toBe(3);
    expect(currentRun(set('2026-12-18', '2026-12-19'), d('2026-12-01'), d('2026-12-20'))).toBe(2);
    expect(currentRun(set('2026-12-17', '2026-12-18'), d('2026-12-01'), d('2026-12-20'))).toBe(0);
  });
  test('never reaches before the window', () => {
    expect(currentRun(set('2026-12-09', '2026-12-10', '2026-12-11'), d('2026-12-10'), d('2026-12-11'))).toBe(2);
  });
});

describe('variety per Monday week', () => {
  test('a habit counts once a week, again the next week', () => {
    const c = (habitId: string, date: string) => ({ habitId, date: d(date) });
    // 2026-12-20 is a Sunday: the 14th–20th is one week
    expect(weeklyVariety([c('a', '2026-12-14'), c('a', '2026-12-20'), c('b', '2026-12-15'), c('a', '2026-12-21')])).toBe(3);
  });
});

describe('journal entries', () => {
  const e = (date: string, order: number, length: number) => ({ date, order, length });
  test('quality: entries #1–3 of a day with 33+ characters', () => {
    expect(qualityEntries([e('x', 1, 33), e('x', 2, 32), e('x', 3, 50), e('x', 4, 300)])).toBe(2);
  });
  test('deep: at or over the bar, at most N a day', () => {
    expect(deepEntries([e('x', 1, 60), e('x', 2, 60), e('x', 3, 60), e('x', 5, 60), e('y', 1, 59)], 60, 3)).toBe(3);
  });
  test("the length bar: own average × step, rounded to 5, between 40 and 250", () => {
    expect(deepEntryMinLength(80, 1.3)).toBe(105);
    expect(deepEntryMinLength(10, 1.3)).toBe(40);
    expect(deepEntryMinLength(900, 1.4)).toBe(250);
    expect(deepEntryMinLength(0, 1.3)).toBe(60); // no average yet
  });
});

describe('XP the challenge counts', () => {
  test('net, without the rewards for having earned (challenge, trophies)', () => {
    expect(
      earnedXP([
        tx(XPSourceType.HABIT_COMPLETION, 25),
        tx(XPSourceType.MONTHLY_CHALLENGE, 12000),
        tx(XPSourceType.ACHIEVEMENT_UNLOCK, 500),
        tx(XPSourceType.HABIT_COMPLETION, -25),
        tx(XPSourceType.JOURNAL_ENTRY, 20),
      ])
    ).toBe(20);
    expect(earnedXP([tx(XPSourceType.HABIT_COMPLETION, -25)])).toBe(0);
  });
});

describe('balance', () => {
  test('areas are net and never negative; milestones go with their area', () => {
    expect(
      xpByArea([
        tx(XPSourceType.JOURNAL_ENTRY, 500),
        tx(XPSourceType.JOURNAL_BONUS_MILESTONE, 100),
        tx(XPSourceType.HABIT_COMPLETION, 25),
        tx(XPSourceType.HABIT_COMPLETION, -50),
      ])
    ).toEqual({ habits: 0, journal: 600, goals: 0 });
  });
  test('the scale: ≤ 50 % = 1, 60 % = 0.75, all from one area = 0, nothing = 0', () => {
    expect(balanceScore({ habits: 50, journal: 25, goals: 25 })).toBe(1);
    expect(balanceScore({ habits: 60, journal: 40, goals: 0 })).toBe(0.75);
    expect(balanceScore({ habits: 100, journal: 0, goals: 0 })).toBe(0);
    expect(balanceScore({ habits: 0, journal: 0, goals: 0 })).toBe(0);
  });
  test('active days: days with XP inside the window', () => {
    const s = (date: string, xp: number) => ({ date, xpEarnedToday: xp });
    expect(activeDaysSince([s('2026-12-09', 10), s('2026-12-10', 10), s('2026-12-11', 0), s('2026-12-21', 5)], d('2026-12-10'), d('2026-12-20'))).toBe(1);
  });
});

describe("a day's features are counted net", () => {
  test('check + uncheck a habit is no habit day', () => {
    expect(
      dayFeatures([tx(XPSourceType.HABIT_COMPLETION, 25), tx(XPSourceType.HABIT_COMPLETION, -25), tx(XPSourceType.JOURNAL_ENTRY, 20)])
    ).toEqual({ habits: 0, journal: 1, goals: 0 });
  });
});
