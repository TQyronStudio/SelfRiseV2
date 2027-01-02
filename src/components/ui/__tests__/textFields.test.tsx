/**
 * Every text field of the app: the keyboard under it is as light or dark as the page (iOS alone
 * would follow the phone), a single line stands in the middle of its box, and what a search
 * finds can be reached under the keyboard.
 */
import fs from 'fs';
import path from 'path';
import { palettes, type } from '@/src/design/tokens';
import { fieldColors, fieldType, typeStyle } from '../primitives';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView', createAnimatedComponent: (c: unknown) => c },
  Easing: { inOut: () => null, out: () => null },
}));
jest.mock('react-native-worklets', () => ({}));
jest.mock('react-native-gesture-handler', () => ({}));
jest.mock('@shopify/react-native-skia', () => ({}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: () => null }));
jest.mock('@/src/contexts/ThemeContext', () => ({ useDesign: jest.fn() }));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));

const ROOT = path.resolve(__dirname, '../../../..');
const sources = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const at = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === '__tests__' ? [] : sources(at);
    return e.name.endsWith('.tsx') ? [at] : [];
  });
const found = ['src', 'app']
  .flatMap(dir => sources(path.join(ROOT, dir)))
  .flatMap(file => {
    const source = fs.readFileSync(file, 'utf8');
    return [...source.matchAll(/<TextInput\s[\s\S]*?\n\s*\/>/g)].map(
      ([tag]) => ({ file: path.relative(ROOT, file), source, tag })
    );
  });
const where = (fields: typeof found) => fields.map(({ file }) => file);

it('reads the fields of the app', () => {
  // Two forms, two searches, the journal, the log of a goal, the intro.
  expect(new Set(where(found)).size).toBeGreaterThanOrEqual(7);
});

it('has a keyboard as light or as dark as the page', () => {
  expect(fieldColors(palettes.light).keyboardAppearance).toBe('light');
  expect(fieldColors(palettes.dark).keyboardAppearance).toBe('dark');
  const alone = found.filter(
    ({ tag }) =>
      !tag.includes('{...fieldColors(c)}') &&
      !tag.includes('keyboardAppearance="dark"')
  );
  expect(where(alone)).toEqual([]);
});

/** What a font file says of its line: ascender and descender (hhea) over the units of an em. */
const lineOf = (file: string) => {
  const font = fs.readFileSync(path.join(ROOT, 'assets/fonts', `${file}.ttf`));
  const table = (tag: string) => {
    for (let at = 12; ; at += 16)
      if (font.toString('latin1', at, at + 4) === tag)
        return font.readUInt32BE(at + 8);
  };
  const hhea = table('hhea');
  const em = font.readUInt16BE(table('head') + 18);
  return (font.readInt16BE(hhea + 4) - font.readInt16BE(hhea + 6)) / em;
};

it('gives a single line the line height of its font, which overwrites a used field', () => {
  // iOS reuses native fields: with no line height said, the one of a journal entry stayed in.
  for (const variant of ['body', 'bodyStrong', 'title'] as const) {
    const { fontFamily, fontSize } = type[variant];
    const { lineHeight, ...rest } = fieldType(variant, '#000');
    expect(lineHeight).toBeCloseTo(fontSize * lineOf(fontFamily), 2);
    expect(lineHeight).toBeLessThan(
      Number(typeStyle(variant, '#000').lineHeight)
    );
    expect({ ...typeStyle(variant, '#000'), ...rest }).toEqual(
      typeStyle(variant, '#000')
    );
  }
  // The intro's field is of both kinds: it picks one of the two itself.
  const low = found.filter(
    ({ tag }) => !/\bmultiline\b/.test(tag) && tag.includes('typeStyle(')
  );
  expect(where(low)).toEqual([]);
});

it('puts the keyboard away as somebody looks through what a search has found', () => {
  const searches = found.filter(({ tag }) =>
    tag.includes('returnKeyType="search"')
  );
  expect(searches).toHaveLength(2);
  const under = searches.filter(
    ({ source }) => !source.includes('keyboardDismissMode="on-drag"')
  );
  expect(where(under)).toEqual([]);
});
