/**
 * The English texts are written like sentences: "Create habit", not "Create Habit". Half of
 * the labels had grown the other way, so one window mixed both. A capital letter inside a text
 * belongs to a name only; a new name is added to NAMES, a whole list of names to NAMED.
 */
import en from '../en';

/** Trophies, challenges, collections and ranks: every one of these is a name. */
const NAMED =
  /^(achievements\.(?!celebration|room|title)[^.]+\.name|help\.challenges\.templates\.[^.]+\.title|social\.trophy_combinations\.|social\.loyalty_progress\.levels\.|quotes\.|gamification\.levels\.titles|common\.locale$)/;
const NAMES = new Set(
  (
    'I XP LEVEL UP SelfRise Level Day Club Trophy Room Settings Home Habits Journal Goals ' +
    'Monday Sunday Notifications Sounds English German Spanish Android Apple Google App Store Play MULTIPLIER ACTIVATED ' +
    'YYYY-MM-DD'
  ).split(' ')
);

const texts = (node: unknown, path = ''): [string, string][] =>
  typeof node === 'string'
    ? [[path, node]]
    : node && typeof node === 'object'
      ? Object.entries(node).flatMap(([key, value]) =>
          texts(value, path ? `${path}.${key}` : key)
        )
      : [];

/** The words that carry a capital letter for no reason. */
function strays(text: string): string[] {
  return (
    text
      .replace(/\{\{[^}]*\}\}/g, '#')
      // Ranks stand in quotes: Reach level 10 “Beginner V”.
      .replace(/“[^”]*”/g, '#')
      // Whatever ends a sentence or opens a new one: a stop, a colon, a dash, an emoji, a line.
      .split(/[.!?:…–—·→/\n]+|\p{Extended_Pictographic}/u)
      .flatMap(part => part.match(/[\p{L}\d][\p{L}\d'’-]*/gu)?.slice(1) ?? [])
      .filter(
        word =>
          /^\p{Lu}/u.test(word) && !NAMES.has(word.replace(/['’]\p{L}+$/u, ''))
      )
  );
}

it('finds a stray capital and lets names be', () => {
  expect(strays('Create Habit')).toEqual(['Habit']);
  expect(strays('Which days? Tap one.')).toEqual([]);
  expect(strays("🎯 Target: write in the Journal, then I'll rest")).toEqual([]);
});

it('writes the English texts like sentences', () => {
  const found = texts(en)
    .filter(([path]) => !NAMED.test(path))
    .map(([path, text]) => [path, strays(text)] as const)
    .filter(([, words]) => words.length > 0)
    .map(([path, words]) => `${path}: ${words.join(', ')}`);
  expect(found).toEqual([]);
});
