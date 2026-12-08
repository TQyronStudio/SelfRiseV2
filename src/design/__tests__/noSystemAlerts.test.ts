/**
 * No system alert boxes (design-migration-plan.md E22 point 3, map 7.9 / O-14).
 *
 * The new look answers a failed action with a calm ProblemNote above the tab bar
 * and asks with a ConfirmSheet — never with the system's Alert, which breaks the
 * look, cannot be themed and shows whatever text it is handed (often the raw
 * error). The last 14 places went in E11–E20; this keeps them gone.
 *
 * Scans every source file under src/ and app/ except tests, as raw text (no
 * comment stripping — a "//" or "/*" inside a string would hide code from it).
 * A comment may say "never an Alert"; it may not spell out the call.
 */
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '../../..');

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === '__tests__' || entry.name === 'node_modules' ? [] : sourceFiles(full);
    }
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

/** Alert imported or required from react-native (alone or among other names), or called. */
export function systemAlertUses(code: string): string[] {
  const found: string[] = [];
  const names = [
    ...code.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]react-native['"]/g),
    ...code.matchAll(/\{([^}]*)\}\s*=\s*require\(\s*['"]react-native['"]\s*\)/g),
  ];
  for (const match of names) {
    if (/(^|[\s,])Alert([\s,:]|$)/.test(match[1] ?? '')) found.push('import Alert');
  }
  if (/\bAlert\s*\.\s*(alert|prompt)\s*\(/.test(code)) found.push('Alert.alert / Alert.prompt');
  return found;
}

describe('no system alerts', () => {
  const files = [...sourceFiles(path.join(ROOT, 'src')), ...sourceFiles(path.join(ROOT, 'app'))];

  test('the scan sees the app (guard on the guard)', () => {
    expect(files.length).toBeGreaterThan(200);
    expect(files.some(f => f.endsWith(path.join('app', '_layout.tsx')))).toBe(true);
  });

  test('the check recognises an alert in its usual shapes', () => {
    expect(systemAlertUses("import { View, Alert } from 'react-native';")).toEqual(['import Alert']);
    expect(systemAlertUses("import {\n  Alert,\n  Text,\n} from 'react-native';")).toEqual(['import Alert']);
    expect(systemAlertUses("RN.Alert.alert('x');")).toEqual(['Alert.alert / Alert.prompt']);
    expect(systemAlertUses("const { Alert } = require('react-native');")).toEqual(['import Alert']);
    expect(systemAlertUses("const glob = '**/*.ts'; Alert.alert('x');")).toEqual(['Alert.alert / Alert.prompt']);
    expect(systemAlertUses("import { AlertTriangle } from 'icons'; const a = 'Alert';")).toEqual([]);
  });

  test('no file under src/ or app/ uses the system Alert', () => {
    const offenders = files
      .map(file => ({
        file: path.relative(ROOT, file),
        uses: systemAlertUses(fs.readFileSync(file, 'utf8')),
      }))
      .filter(entry => entry.uses.length > 0);
    expect(offenders).toEqual([]);
  });
});
