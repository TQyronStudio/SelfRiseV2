/**
 * Every spring states its mass. Reanimated 4 fills in 4 where only damping and stiffness are
 * given (Reanimated 3 had 1): the same numbers then move at half the speed and bounce twice
 * as much. Until 2026-12-28 the "LEVEL UP" tag blinked because of it, and a chosen colour in
 * the composer trembled for a second.
 *
 * `withSpring(1)` without any numbers is fine: the library's own set belongs together.
 */
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '../../..');

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const at = path.join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === '__tests__' ? [] : sources(at);
    return /\.tsx?$/.test(entry.name) ? [at] : [];
  });
}

/** The springs of a file that leave their mass to the library. */
function massless(code: string): string[] {
  if (!code.includes("'react-native-reanimated'")) return [];
  const numbers = [
    ...code.matchAll(/\{[^{}]*\b(?:stiffness|damping)\s*:[^{}]*\}/g),
  ]
    .map(match => match[0])
    // React Native's own Animated.spring: its mass is 1.
    .filter(spring => !spring.includes('useNativeDriver'));
  const entrances = [
    ...code.matchAll(/\.springify\([^)]*\)(?:\s*\.\w+\([^)]*\))*/g),
  ].map(match => match[0]);
  return [
    ...numbers.filter(spring => !/\bmass\s*:/.test(spring)),
    ...entrances.filter(
      spring =>
        /\.(stiffness|damping)\(/.test(spring) && !/\.mass\(/.test(spring)
    ),
  ];
}

it('no spring of the app leaves its mass to the library', () => {
  const found = [
    ...sources(path.join(ROOT, 'src')),
    ...sources(path.join(ROOT, 'app')),
  ].flatMap(file =>
    massless(fs.readFileSync(file, 'utf8')).map(
      spring => `${path.relative(ROOT, file)}: ${spring}`
    )
  );
  expect(found).toEqual([]);
});

it('would find one', () => {
  const file = (code: string) =>
    `import x from 'react-native-reanimated';\n${code}`;
  expect(
    massless(file('withSpring(1, { damping: 14, stiffness: 200 })'))
  ).toHaveLength(1);
  expect(
    massless(file('const S = {\n  damping: 24,\n  stiffness: 230,\n};'))
  ).toHaveLength(1);
  expect(massless(file('ZoomIn.springify().damping(14)'))).toHaveLength(1);
  expect(
    massless(file('withSpring(1, { damping: 14, stiffness: 200, mass: 1 })'))
  ).toEqual([]);
  expect(massless(file('ZoomIn.springify().damping(14).mass(1)'))).toEqual([]);
  expect(massless(file('withSpring(1); FadeIn.springify();'))).toEqual([]);
  expect(
    massless(
      file('A.spring(p, { toValue: 1, damping: 9, useNativeDriver: true })')
    )
  ).toEqual([]);
});
