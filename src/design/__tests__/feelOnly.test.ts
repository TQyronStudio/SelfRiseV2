/**
 * E25 (R-35): every touch of the phone's vibration goes through the feel
 * vocabulary — `feel('<moment>')` (src/constants/feel.ts, src/services/feelService.ts).
 * A screen calling impact() / notification() / selection() by hand makes the same
 * moment feel different in two places (technical-guides:Design-System.md, rule 3).
 *
 * Allowed to reach the raw haptics: the feel player and the haptics service
 * itself. The switch (isHapticsEnabled / setHapticsEnabled) may be read anywhere.
 * The rest of the list is dead or dormant code deleted in E26 — THE LIST ONLY
 * SHRINKS: never add a file to make the test pass, call feel() instead.
 */
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '../../..');

const ALLOWED: Record<string, string> = {
  'src/services/feelService.ts': 'the feel player',
  'src/services/hapticsService.ts': 'the haptics wrappers (switch-aware)',
  // Dead / dormant — E26.
  'src/contexts/XpAnimationContext.tsx': 'the old popups’ feedback, disconnected in E7 (E26)',
  'src/hooks/useXpFeedback.ts': 'used only by the unmounted AchievementCelebrationModal (E26)',
  'src/components/habits/HabitCompletionButton.tsx': 'only in the dead HabitItemWithCompletion (E26)',
};

const RAW_HAPTIC_NAMES = /\b(?:impact|notification|selection)\b/;

/** Raw-haptics reach in a file: expo-haptics, or a raw wrapper imported from hapticsService. */
function rawHapticImports(source: string): string[] {
  const found: string[] = [];
  if (/['"]expo-haptics['"]/.test(source)) found.push('expo-haptics');
  for (const m of source.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"][^'"]*hapticsService['"]/g)) {
    if (RAW_HAPTIC_NAMES.test(m[1] ?? '')) found.push(`hapticsService {${(m[1] ?? '').replace(/\s+/g, ' ').trim()}}`);
  }
  if (/require\(\s*['"][^'"]*hapticsService['"]\s*\)\s*\.\s*(?:impact|notification|selection)\b/.test(source)) {
    found.push('require(hapticsService).raw');
  }
  return found;
}

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['__tests__', 'design-lab', 'node_modules'].includes(entry.name)) continue;
      sourceFiles(full, out);
    } else if (/\.tsx?$/.test(entry.name)) {
      out.push(path.relative(ROOT, full));
    }
  }
  return out;
}

describe('vibration only through feel() (E25)', () => {
  const files = [...sourceFiles(path.join(ROOT, 'src')), ...sourceFiles(path.join(ROOT, 'app'))];

  it('no file outside the stated exceptions reaches the raw haptics', () => {
    const found = files
      .filter(f => !(f in ALLOWED))
      .map(f => ({ file: f, uses: rawHapticImports(fs.readFileSync(path.join(ROOT, f), 'utf8')) }))
      .filter(r => r.uses.length > 0);
    expect(found).toEqual([]);
  });

  it('every exception still exists and still needs its place (the list only shrinks)', () => {
    const stale = Object.keys(ALLOWED).filter(f => {
      const full = path.join(ROOT, f);
      if (!fs.existsSync(full)) return true;
      if (f === 'src/services/hapticsService.ts') return false; // defines them
      return rawHapticImports(fs.readFileSync(full, 'utf8')).length === 0;
    });
    expect(stale).toEqual([]);
  });
});

describe('rawHapticImports()', () => {
  it('finds the raw ways, not the switch', () => {
    expect(rawHapticImports(`import * as Haptics from 'expo-haptics';`)).toEqual(['expo-haptics']);
    expect(rawHapticImports(`import { impact, ImpactFeedbackStyle } from '../services/hapticsService';`)).toHaveLength(1);
    expect(rawHapticImports(`import {\n  selection as tick,\n} from '@/src/services/hapticsService';`)).toHaveLength(1);
    expect(rawHapticImports(`const h = require('../services/hapticsService').notification;`)).toHaveLength(1);
    expect(rawHapticImports(`import { isHapticsEnabled, setHapticsEnabled } from '@/src/services/hapticsService';`)).toEqual([]);
    expect(rawHapticImports(`import { feel } from '@/src/services/feelService';`)).toEqual([]);
  });
});
