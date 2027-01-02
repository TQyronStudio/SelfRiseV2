/**
 * The E17 texts (monthly challenge card, its states, the detail and the stars
 * help) render in all three languages with real arguments: no raw key, no
 * leftover braces, plurals that agree — and nothing a screen must never show
 * (baselines, "beginner", emoji, a promise of "next month N stars").
 */
import i18n from '../../config/i18n';

const LANGS = ['en', 'de', 'es'] as const;
const fixed = (lang: string) =>
  i18n.getFixedT(lang) as (key: string, options?: object) => string;

const C = 'monthlyChallenge.card';
const D = 'monthlyChallenge.detail';
const M = 'monthlyChallenge.moments';

const KEYS: [string, object][] = [
  [`${C}.overline`, { month: 'December' }],
  [`${C}.count`, { done: '46', target: '62' }],
  [`${C}.day`, { day: 6, days: 31 }],
  ...['done', 'loadingLabel', 'preparingTitle', 'preparingText', 'errorTitle', 'errorText', 'retry', 'retrying'].map(
    k => [`${C}.${k}`, {}] as [string, object]
  ),
  [`${D}.daysLeft`, { count: 1 }],
  [`${D}.daysLeft`, { count: 10 }],
  [`${D}.done`, {}],
  [`${D}.pace.done`, {}],
  [`${D}.pace.onTrack`, { left: 16, count: 10 }],
  [`${D}.pace.onTrack`, { left: 3, count: 1 }],
  [`${D}.pace.behind`, { left: 9, count: 10, perDay: 1 }],
  [`${D}.pace.out`, { toKeep: 7, count: 7 }],
  [`${D}.pace.outSafe`, {}],
  [`${D}.pace.outFar`, {}],
  [`${D}.pace.inARow`, { count: 1 }],
  [`${D}.pace.inARow`, { count: 7 }],
  [`${D}.pace.level`, { now: '71', target: '84' }],
  [`${D}.milestone`, { percent: 25, xp: 50 }],
  ...['requirements', 'reached', 'calendar', 'less', 'more', 'reward', 'earned', 'streakHint', 'topLevel', 'warmUp', 'levels'].map(
    k => [`${D}.${k}`, {}] as [string, object]
  ),
  [`${D}.starChallenge`, { count: 1 }],
  [`${D}.starChallenge`, { count: 3 }],
  [`${D}.streak`, { count: 4, percent: 10 }],
  [`${D}.levelRises`, { category: 'Habits', count: 4 }],
  [`${D}.starUp`, { category: 'Habits', stars: 4, name: 'Expert' }],
  ...['habits', 'journal', 'goals', 'consistency'].map(
    k => [`${D}.categoryName.${k}`, {}] as [string, object]
  ),
  // E18: the moments
  [`${M}.milestoneNote`, { percent: 25, title: 'Consistency Master' }],
  [`${M}.milestonesTwo`, { first: 50, second: 75, title: 'Consistency Master' }],
  [`${M}.milestonesThree`, { first: 25, second: 50, third: 75, title: 'Consistency Master' }],
  [`${M}.congratulations`, {}],
  [`${M}.warmUpDone`, {}],
  [`${M}.yourStone`, { stone: 'garnet', month: 'January' }],
  [`${M}.total`, {}],
  [`${M}.warmUpStepDown`, { category: 'Habits', count: 1, name: 'Novice' }],
  [`${M}.warmUpStepDown`, { category: 'Habits', count: 3, name: 'Challenger' }],
  [`${M}.recapTitle`, { percent: 75 }],
  [`${M}.starKept`, { category: 'Habits', count: 1, name: 'Novice' }],
  [`${M}.starKept`, { category: 'Habits', count: 3, name: 'Challenger' }],
  [`${M}.starLost`, { category: 'Habits', count: 2, name: 'Explorer' }],
  [`${M}.streakReset`, {}],
  [`${M}.newChallenge`, { month: 'January' }],
  [`${M}.recapButton`, { month: 'January' }],
  ['help.topics.stars', {}],
  ['help.rules.stars.title', {}],
  ['help.rules.stars.text', { keepPercent: 70 }],
  ['help.rules.warmUp.title', {}],
  ['help.rules.warmUp.text', { activeDays: 20, inRow: 3 }],
];

describe.each(LANGS)('E17 texts in %s', lang => {
  const t = fixed(lang);

  it.each(KEYS)('%s renders cleanly', (key, options) => {
    const text = t(key, options);
    expect(text).not.toBe(key);
    expect(text).not.toMatch(/[{}]/);
    // No emoji, no baselines, nothing condescending (Monthly-Challenges.md).
    expect(text).not.toMatch(/[\u{1F300}-\u{1FAFF}☀-➿]/u);
    expect(text).not.toMatch(/baseline|beginner|Anfänger|principiante/i);
  });

  it('one day and one star read as singular', () => {
    expect(t(`${D}.pace.inARow`, { count: 1 })).not.toBe(t(`${D}.pace.inARow`, { count: 2 }).replace('2', '1'));
    expect(t(`${D}.daysLeft`, { count: 1 })).not.toMatch(/1/);
  });

  it('a moment with one star says it in the singular', () => {
    if (lang === 'en') return; // "1-star" is the same in English
    expect(t(`${M}.starKept`, { category: 'X', count: 1, name: 'N' })).not.toBe(
      t(`${M}.starKept`, { category: 'X', count: 2, name: 'N' }).replace('2', '1')
    );
  });

  it('German says Routinen, never Gewohnheit', () => {
    if (lang !== 'de') return;
    for (const [key, o] of KEYS) expect(t(key, o)).not.toMatch(/Gewohnheit/);
  });

  it('never promises next month’s stars', () => {
    for (const [key, o] of KEYS) expect(t(key, o)).not.toMatch(/next month|nächsten Monat|próximo mes/i);
  });
});
