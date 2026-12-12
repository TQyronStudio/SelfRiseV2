/**
 * The Home journal card counted "13 of 3 entries today" once bonus entries
 * were written. Past the goal the extras are named as bonuses.
 */
import i18n from '../../../config/i18n';
import { entriesTodayText } from '../journalCardText';

const t = (lang: string) =>
  i18n.getFixedT(lang) as (key: string, options: { count: number; goal: number }) => string;

describe('entriesTodayText', () => {
  it('counts toward the goal up to it', () => {
    expect(entriesTodayText(t('en'), 0, 3)).toBe('0 of 3 entries today');
    expect(entriesTodayText(t('en'), 2, 3)).toBe('2 of 3 entries today');
    expect(entriesTodayText(t('en'), 3, 3)).toBe('3 of 3 entries today');
  });

  it('names entries past the goal as bonuses, never "13 of 3"', () => {
    expect(entriesTodayText(t('en'), 13, 3)).toBe('3 of 3 + 10 bonus');
    expect(entriesTodayText(t('en'), 4, 3)).toBe('3 of 3 + 1 bonus');
    expect(entriesTodayText(t('de'), 13, 3)).toBe('3 von 3 + 10 Bonus');
    expect(entriesTodayText(t('es'), 4, 3)).toBe('3 de 3 + 1 extra');
    expect(entriesTodayText(t('es'), 13, 3)).toBe('3 de 3 + 10 extras');
  });
});
