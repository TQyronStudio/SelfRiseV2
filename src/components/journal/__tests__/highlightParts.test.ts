/** The journal search highlight marks exactly the matching letters (release audit 7.1.0). */
import { highlightParts } from '../highlightParts';

const hits = (text: string, term: string) =>
  highlightParts(text, term)
    .filter(p => p.hit)
    .map(p => p.s);

it('finds every match regardless of case', () => {
  expect(hits('Run, then run again. RUN!', 'run')).toEqual(['Run', 'run', 'RUN']);
});

it('keeps the plain text around the matches intact', () => {
  const parts = highlightParts('a walk in the park', 'walk');
  expect(parts.map(p => p.s).join('')).toBe('a walk in the park');
  expect(parts).toEqual([
    { s: 'a ', hit: false },
    { s: 'walk', hit: true },
    { s: ' in the park', hit: false },
  ]);
});

it('does not slide after a letter whose lower case is longer (Turkish İ)', () => {
  // 'İ'.toLowerCase() is two units: a plain lower-cased copy shifts every index after it.
  expect(hits('İstanbul trip with Anna', 'anna')).toEqual(['Anna']);
  expect(hits('İİ run', 'run')).toEqual(['run']);
});

it('an empty term marks nothing', () => {
  expect(highlightParts('anything', '  ')).toEqual([{ s: 'anything', hit: false }]);
});
