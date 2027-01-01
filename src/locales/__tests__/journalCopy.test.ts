/**
 * E12 (Journal) texts render in all three languages with their parameters
 * filled: no raw key, no leftover braces. Decision E12/1: calm sentences under
 * the day's count, and no emoji in texts whose icon a component draws (E12/7).
 */
import i18n from '../../config/i18n';
import { nextMilestone } from '@/src/screens/journal/journalDayLogic';
import { JOURNAL_DAILY_GOAL, journalMilestoneAt } from '@/src/utils/journalXp';

const LANGS = ['en', 'de', 'es'] as const;
const fixed = (lang: string) =>
  i18n.getFixedT(lang) as (key: string, options?: object) => string;

const KEYS = [
  'journal.subline',
  'journal.write.gratitudeHint',
  'journal.write.selfPraiseHint',
  'journal.bonusRoad.title',
  'journal.bonusRoad.toNext',
  'journal.bonusRoad.allCollected',
  'journal.entryCount',
  'journal.progress.ofDay',
  'journal.writingLocked',
  'journal.composer.anotherPrompt',
  'journal.quote.another',
  'journal.iconNames.star',
  'journal.iconNames.flame',
  'journal.iconNames.crown',
  'help.topics.journalDay',
  'help.topics.frozen',
  'help.rules.three.title',
  'help.rules.three.text',
  'help.rules.bonus.title',
  'help.rules.bonus.text',
  'help.rules.frozen.title',
  'help.rules.frozen.text',
  'journal.input.minLengthError',
  'common.errors.gratitude.failedToSave',
];
const PARAMS = { count: 2, total: 3, perEntry: 20, star: 25, flame: 50, crown: 100, each: 8, maxDays: 3, min: 3 };
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

/** The entries of the day that bring a ⭐ 🔥 👑, in words. */
const ORDINALS: Record<(typeof LANGS)[number], Record<number, RegExp>> = {
  en: { 4: /fourth/, 8: /eighth/, 13: /thirteenth/ },
  de: { 4: /vierten/, 8: /achten/, 13: /dreizehnten/ },
  es: { 4: /cuarta/, 8: /octava/, 13: /decimotercera/ },
};

describe.each(LANGS)('Journal texts in %s', lang => {
  const t = fixed(lang);
  it.each([1, 5, 10])('the window of bonus entry %i says which one it was, and what comes next', bonus => {
    const place = JOURNAL_DAILY_GOAL + bonus;
    const text = t(`journal.bonusMilestone${bonus}_text`).toLowerCase();
    const next = nextMilestone(place);
    for (const at of [4, 8, 13]) {
      const told = at === place || at === place + (next?.left ?? 0);
      expect([at, ORDINALS[lang][at]!.test(text)]).toEqual([at, told]);
    }
    for (const kind of [journalMilestoneAt(place)!, ...(next ? [next.kind] : [])])
      expect(text).toContain(t(`journal.iconNames.${kind}`).toLowerCase());
  });
  it.each(KEYS)('%s renders', key => {
    const text = t(key, PARAMS);
    expect(text).not.toBe(key);
    expect(text).not.toMatch(/\{\{|\}\}/);
  });
  it.each([
    'journal.progress.dailyComplete',
    'journal.progress.bonusAmazing',
    'gratitude.bonus.label',
  ])('%s carries no emoji (the component draws icons)', key => {
    expect(t(key)).not.toMatch(EMOJI);
  });
  it('the card says a finished day in other words than the sunrise right above it', () => {
    const words = (key: string) => t(key).replace(/[.!¡]/g, '');
    const card = words('journal.progress.dailyComplete');
    const sunrise = words('home.sunrise.journal');
    expect(sunrise).not.toContain(card);
    expect(card).not.toContain(sunrise);
  });
  it("the day's sentences fit one line of the narrowest phone, beside the flame", () => {
    for (const key of [
      'journal.progress.entriesNeeded',
      'journal.progress.dailyComplete',
      'journal.progress.bonusAmazing',
    ]) {
      // 155 points at 14; a letter of the typeface is 6.3 wide on average.
      expect(t(key, { count: 2 }).length).toBeLessThanOrEqual(24);
    }
  });
  it('one entry vs. many', () => {
    expect(t('journal.entryCount', { count: 1 })).not.toBe(
      t('journal.entryCount', { count: 5 }).replace('5', '1')
    );
  });
});
