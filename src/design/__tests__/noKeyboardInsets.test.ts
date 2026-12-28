/**
 * No scroll view lets iOS make room for the keyboard (premium-design-plan.md 11.11).
 *
 * React Native (0.83) uses a scroll view again for another page and does not take that room out
 * of it. A form closed with the keyboard up left 900 empty points at the end of whatever page
 * was opened next, and in the Trophy Room iOS then scrolled the search out of sight. The pages
 * make the room themselves, the same way on both systems: useFieldReveal.ts.
 */
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '../../..');
const PROP = 'automaticallyAdjustKeyboardInsets';

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === '__tests__' ? [] : sourceFiles(full);
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

/** As a prop, alone or with a value, or in an object that is spread; a comment may name it. */
const asked = (code: string) =>
  new RegExp(`[\\s{,]${PROP}\\s*([=:/>]|\\n)`).test(code);

it('knows the prop in its usual shapes, and a comment about it', () => {
  expect(asked(`<ScrollView ${PROP} />`)).toBe(true);
  expect(asked(`<ScrollView\n  ${PROP}\n  horizontal\n>`)).toBe(true);
  expect(asked(`<ScrollView ${PROP}={typing}>`)).toBe(true);
  expect(asked(`const props = { ${PROP}: true };`)).toBe(true);
  expect(asked(` * iOS could do that itself (\`${PROP}\`), but`)).toBe(false);
});

it('finds it nowhere in the app', () => {
  const files = ['src', 'app'].flatMap(dir =>
    sourceFiles(path.join(ROOT, dir))
  );
  expect(files.length).toBeGreaterThan(200);
  const found = files.filter(file => asked(fs.readFileSync(file, 'utf8')));
  expect(found.map(file => path.relative(ROOT, file))).toEqual([]);
});
