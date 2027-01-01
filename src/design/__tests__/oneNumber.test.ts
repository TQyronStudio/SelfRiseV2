/**
 * "3/5" is one number, so it is set in one typeface. The count is in the numbers' face
 * (Figtree); its "/5" borrows the size of a headline and with it came the headline's face
 * (Fraunces, whose figures dance above and below the line). Fixed on Home and in the Trophy
 * Room on 2026-12-25, found again on Habits, Journal and Goals four days later.
 */
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '../../..');

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const at = path.join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === '__tests__' ? [] : sources(at);
    return entry.name.endsWith('.tsx') ? [at] : [];
  });
}

/** The "/5" (or a `suffix`) in a headline's size whose style does not give it the numbers' face. */
function strangers(code: string): string[] {
  const parts = code.matchAll(
    /<AppText variant="(?:title|titleSm|display)"[^>]*style=\{styles\.(\w+)\}[^>]*>\s*(?:\/\{|\{`\/|\{suffix\})/g
  );
  return [...parts]
    .map(match => match[1]!)
    .filter(name => {
      const style = new RegExp(`\\n  ${name}: \\{([^}]*)\\}`).exec(code);
      return !/fontFamily: fonts\.semibold/.test(style?.[1] ?? '');
    });
}

it('sets a count and its total in one typeface', () => {
  const files = [
    ...sources(path.join(ROOT, 'src')),
    ...sources(path.join(ROOT, 'app')),
  ].map(file => ({ file, code: fs.readFileSync(file, 'utf8') }));
  expect(
    files.flatMap(({ file, code }) =>
      strangers(code).map(name => `${path.relative(ROOT, file)}: ${name}`)
    )
  ).toEqual([]);
});

it('would find one', () => {
  const page = (style: string) =>
    `<AppText variant="title" tone="faint" style={styles.of}>\n  {\`/\${total}\`}\n</AppText>\nconst styles = {\n  of: {${style}},\n}`;
  expect(strangers(page(' marginLeft: 2 '))).toEqual(['of']);
  expect(strangers(page(' fontFamily: fonts.semibold '))).toEqual([]);
});
