/**
 * Without motion a new state stands in the very render that brings it. `value.setValue(…)` in an
 * effect shows it at once too, but React hears of it only 48 ms later: any render in between puts
 * the old one back. A goal's number went 5 → 6 → 5 → 6 and its bar with it (2026-12-29).
 *
 *   ✅ opacity: reducedMotion ? (done ? 1 : 0) : fade
 *   ❌ useEffect(() => { if (reducedMotion) { fade.setValue(done ? 1 : 0); return; } … })
 *
 * technical-guides:Design-System.md, rule 2.
 */
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '../../..');
/** Its badge is drawn again in the same render as the panel opens or closes. */
const DRAWN_WITH_IT = ['src/components/xp/LevelPanel.tsx'];

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const at = path.join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === '__tests__' ? [] : sources(at);
    return /\.tsx?$/.test(entry.name) ? [at] : [];
  });
}

/** The values a file sets in one step where nothing may move. */
const steps = (code: string): string[] =>
  [
    ...code.matchAll(
      /if \([^)]*(?:[rR]educedMotion|\bstill\b)[^)]*\)\s*\{?\s*(?:\/\/[^\n]*\s*)*([\w.]+)\.setValue\(/g
    ),
  ].map(match => match[1]!);

it('no part of the app sets a value in one step where nothing may move', () => {
  const found = [
    ...sources(path.join(ROOT, 'src')),
    ...sources(path.join(ROOT, 'app')),
  ].flatMap(file => {
    const name = path.relative(ROOT, file);
    if (DRAWN_WITH_IT.includes(name)) return [];
    return steps(fs.readFileSync(file, 'utf8')).map(
      value => `${name}: ${value}`
    );
  });
  expect(found).toEqual([]);
});

it('would find one', () => {
  expect(
    steps('if (reducedMotion) {\n  fade.setValue(1);\n  return;\n}')
  ).toEqual(['fade']);
  expect(
    steps(
      'if (first.current || reducedMotion) {\n  // It stands.\n  fill.setValue(x);'
    )
  ).toEqual(['fill']);
  expect(steps('if (still) lit.setValue(0);')).toEqual(['lit']);
  expect(steps('if (first.current) {\n  fill.setValue(filled);\n}')).toEqual(
    []
  );
  expect(steps('if (reducedMotion) return;\nspring(fade);')).toEqual([]);
});
