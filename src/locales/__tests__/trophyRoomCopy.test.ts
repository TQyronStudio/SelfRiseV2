/**
 * The Trophy Room's texts (E19): every key renders in all three languages with
 * real arguments — no raw key, no leftover braces, plurals that agree, and
 * German says "Routine", never "Gewohnheit".
 */
import i18n from '../../config/i18n';

const LANGS = ['en', 'de', 'es'] as const;
const fixed = (lang: string) => i18n.getFixedT(lang) as (key: string, options?: object) => string;
const R = 'achievements.room';

const PLAIN = [
  'subline', 'unlocked', 'recent', 'recentEmpty', 'comingUp', 'collections', 'collectionNote', 'loyalty',
  'loyaltyAllDone', 'nextLoyaltySecret', 'wall', 'search', 'filter', 'unlockedOnly', 'rarity', 'allRarities', 'sortBy', 'sortCategory',
  'sortRarity', 'sortRecent', 'sortName', 'noResults', 'noResultsHint', 'clearFilters', 'clearSearch', 'secret', 'secretHint',
  'progress', 'whenToday', 'whenYesterday', 'whenUnknown', 'shortToday', 'shortYesterday', 'a11ySecret',
  'loadError', 'retry',
];
const KEYS: [string, object][] = [
  ...PLAIN.map(k => [`${R}.${k}`, {}] as [string, object]),
  [`${R}.xpEarned`, { xp: '4,250' }],
  [`${R}.collectionCount`, { have: 2, total: 4 }],
  [`${R}.collectionReward`, { xp: 200 }],
  [`${R}.collectionComplete`, { xp: 200 }],
  [`${R}.activeDays`, { count: 1 }],
  [`${R}.activeDays`, { count: 148 }],
  [`${R}.nextLoyalty`, { count: 1, name: 'Year Legend' }],
  [`${R}.nextLoyalty`, { count: 17, name: 'Year Legend' }],
  [`${R}.ofTotal`, { count: 12, total: 75 }],
  [`${R}.percent`, { percent: 84 }],
  [`${R}.whenDays`, { count: 3 }],
  [`${R}.whenWeeks`, { count: 1 }],
  [`${R}.whenWeeks`, { count: 3 }],
  [`${R}.whenDate`, { date: '1 Oct 2026' }],
  [`${R}.shortDays`, { count: 3 }],
  [`${R}.shortWeeks`, { count: 1 }],
  [`${R}.shortWeeks`, { count: 3 }],
  [`${R}.a11yLocked`, { name: 'Century Club' }],
  [`${R}.a11yUnlocked`, { name: 'Century Club' }],
];

describe.each(LANGS)('Trophy Room texts in %s', lang => {
  const t = fixed(lang);

  it.each(KEYS)('%s renders cleanly', (key, options) => {
    const text = t(key, options);
    expect(text).not.toBe(key);
    expect(text).not.toMatch(/[{}]/);
    expect(text).not.toMatch(/[\u{1F300}-\u{1FAFF}☀-➿]/u);
  });

  it('one day and one week read as singular', () => {
    expect(t(`${R}.nextLoyalty`, { count: 1, name: 'N' })).not.toBe(
      t(`${R}.nextLoyalty`, { count: 2, name: 'N' }).replace('2', '1')
    );
    expect(t(`${R}.whenWeeks`, { count: 1 })).not.toBe(t(`${R}.whenWeeks`, { count: 2 }).replace('2', '1'));
    expect(t(`${R}.activeDays`, { count: 1 })).not.toBe(t(`${R}.activeDays`, { count: 2 }));
  });

  it('German says Routine, never Gewohnheit', () => {
    if (lang !== 'de') return;
    for (const [key, o] of KEYS) expect(t(key, o)).not.toMatch(/Gewohnheit/);
  });
});
