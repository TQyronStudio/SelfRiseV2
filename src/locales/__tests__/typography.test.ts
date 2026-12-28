/**
 * The marks in the texts are the printed ones: the apostrophe is ’, never ', and words stand
 * in the marks of their language, never in ". Half of the English texts had the one, half the
 * other, and on one page they stood next to each other.
 */
import de from '../de';
import en from '../en';
import es from '../es';

const texts = (node: unknown, path = ''): [string, string][] =>
  typeof node === 'string'
    ? [[path, node]]
    : node && typeof node === 'object'
      ? Object.entries(node).flatMap(([key, value]) =>
          texts(value, path ? `${path}.${key}` : key)
        )
      : [];

const typed = (text: string) => /\p{L}'|"/u.test(text);

it('knows a typed mark from a printed one', () => {
  expect(typed("Let's go")).toBe(true);
  expect(typed('Reach "Beginner V"')).toBe(true);
  expect(typed('Let’s go')).toBe(false);
  expect(typed('Reach “Beginner V”')).toBe(false);
  expect(typed('„Los geht’s“')).toBe(false);
});

it.each([
  ['English', en],
  ['German', de],
  ['Spanish', es],
])('writes the %s texts with printed marks', (_language, texts_) => {
  const found = texts(texts_)
    .filter(([, text]) => typed(text))
    .map(([path, text]) => `${path}: ${text}`);
  expect(found).toEqual([]);
});
