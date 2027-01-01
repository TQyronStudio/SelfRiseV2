/**
 * The sentence under a finished goal (goalMessage.ts): what it took, and only when there is
 * nothing to tell a sentence that is true of every goal.
 */
import { v4 as uuid } from 'uuid';
import type { TFunction } from 'i18next';
import i18n from '@/src/config/i18n';
import { GOAL_MESSAGES, goalMessage, goalMessageNumber } from '../goalMessage';

type Entry = Parameters<typeof goalMessage>[2][number];
const DONE = '2026-12-29';
const goal = { id: 'g1', unit: 'books' };
const log = (
  date: string,
  progressType: Entry['progressType'] = 'add',
  goalId = goal.id
): Entry => ({ goalId, date, progressType });
const t = (lang: string) => i18n.getFixedT(lang) as unknown as TFunction;
const says = (entries: Entry[], lang = 'en', of = goal, done = DONE) =>
  goalMessage(of, done, entries, t(lang));
const generic = (lang = 'en', id = goal.id) =>
  t(lang)(`goals.completion.message${goalMessageNumber(id)}`);

describe('what a finished goal took', () => {
  const entries = [
    log('2026-12-29'),
    log('2026-11-02'),
    log('2026-10-24'),
    // Not a step forward, and not this goal's.
    log('2026-10-20', 'subtract'),
    log('2026-09-01', 'add', 'g2'),
  ];

  it.each([
    ['en', '3 steps, the first on October 24.'],
    ['de', '3 Schritte, der erste am 24. Oktober.'],
    ['es', '3 pasos, el primero el 24 de octubre.'],
  ])(
    'counts its logs and names the day of the first one in %s',
    (lang, text) => {
      expect(says(entries, lang)).toBe(text);
    }
  );

  it('a first day of another year is said with its year', () => {
    expect(says([log('2025-10-24'), log(DONE)])).toBe(
      '2 steps, the first on October 24, 2025.'
    );
  });

  it.each([
    ['one log', [log('2026-10-24')]],
    ['all of it today', [log(DONE), log(DONE)]],
    ['nothing logged (the target was lowered)', []],
  ])('%s: nothing to tell', (_what, few) => {
    expect(says(few)).toBe(generic());
  });

  it('a goal counted in steps does not get "3 steps" under its 10,000', () => {
    expect(says(entries, 'en', { id: 'g1', unit: ' Steps ' })).toBe(generic());
    expect(says(entries, 'de', { id: 'g1', unit: 'Schritte' })).toBe(
      generic('de')
    );
    // A letter of the sentence is no word of it.
    expect(says(entries, 'en', { id: 'g1', unit: 's' })).toMatch(/^3 steps/);
    expect(says(entries, 'en', { id: 'g1', unit: '' })).toMatch(/^3 steps/);
  });
});

describe('a sentence true of every goal', () => {
  it('real ids (UUIDs, all 36 long) reach all of them', () => {
    const seen = new Set(
      Array.from({ length: 300 }, () => goalMessageNumber(uuid()))
    );
    expect([...seen].sort()).toEqual([1, 2]);
  });

  it('the same goal always gets the same one', () => {
    const id = uuid();
    expect(goalMessageNumber(id)).toBe(goalMessageNumber(id));
  });

  it.each(['en', 'de', 'es'])('there is a text for each in %s', lang => {
    const texts = Array.from({ length: GOAL_MESSAGES }, (_, i) => {
      const key = `goals.completion.message${i + 1}`;
      expect(t(lang)(key)).not.toBe(key);
      return t(lang)(key);
    });
    expect(new Set(texts).size).toBe(GOAL_MESSAGES);
  });
});
