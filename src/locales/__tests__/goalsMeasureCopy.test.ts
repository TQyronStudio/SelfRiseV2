/** E16 (measure goals) texts render in all three languages. */
import i18n from '../../config/i18n';

const KEYS = [
  'goals.kind.count',
  'goals.kind.countHint',
  'goals.kind.measure',
  'goals.kind.measureHint',
  'goals.composer.now',
  'goals.form.errors.startRequired',
  'goals.form.errors.targetRequiredMeasure',
  'goals.log.logReading',
  'goals.log.reading',
  'goals.log.readingRequired',
];

describe.each(['en', 'de', 'es'])('measure goal texts in %s', lang => {
  const t = i18n.getFixedT(lang) as (key: string) => string;
  it.each(KEYS)('%s renders', key => {
    expect(t(key)).not.toBe(key);
    expect(t(key)).not.toMatch(/\{\{|\}\}/);
  });
});
