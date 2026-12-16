/**
 * E24 (R-34, O-15): the reward symbols ⭐ 🔥 👑 🏆 are OUR icons (SignatureIcon /
 * InlineIcon from the SelfRiseIcons font), never emoji — emoji look different on
 * every phone and break the palette. This guard keeps new emoji from slipping in.
 *
 * Scanned: the code in src/ and app/ (comments and log lines do not count) and
 * every text of the three languages.
 *
 * What may still hold them, each for a stated reason (THE LISTS ONLY SHRINK —
 * never add to them to make the test pass; use the icons):
 * - trophy emblems: every trophy has its own emoji picture, among them these
 *   four — as in the Design Lab's Trophy Room (the emblem is per-trophy art,
 *   not the reward symbol);
 * - text that is never drawn: transaction labels, the warm-up challenge's
 *   unused tips, a challenge's guidance list, the system notification's title
 *   (drawn by the OS).
 * E26 deleted the dead code and the dead texts that were listed here.
 */
import * as fs from 'fs';
import * as path from 'path';
import en from '@/src/locales/en';
import de from '@/src/locales/de';
import es from '@/src/locales/es';

const ROOT = path.resolve(__dirname, '../../..');
const REWARD_EMOJI = /⭐|🔥|👑|🏆/u;

const ALLOWED_FILES: Record<string, string> = {
  // Trophy emblems (per-trophy art, as in the lab). The catalog left the list in E31a: every
  // trophy has its own picture now, none of them a reward symbol.
  'src/constants/achievements.ts': 'trophy emblems',
  'src/constants/trophyCollections.ts': 'trophy collection emblems',
  'src/services/loyaltyService.ts': 'loyalty level emblems (data)',
  // Never drawn.
  'src/services/storage/SQLiteGratitudeStorage.ts': 'XP transaction labels (stored, not shown)',
  'src/services/monthlyChallengeService.ts': 'warm-up welcome texts (not shown)',
  'src/constants/gamification.ts': 'internal description of an XP source (not shown)',
  'src/services/notifications/notificationScheduler.ts': 'system notification title fallback',
  // Safety net, practically never shown.
  'src/components/gamification/MultiplierActivationModal.tsx':
    'fallback window for multiplier sources without their own moment — kept in E26 as a safety net',
};

/** Texts that may hold them: none is drawn by the app. */
const ALLOWED_TEXT_KEYS: ReadonlySet<string> = new Set([
  // Built into a challenge's guidance list, which no screen shows.
  'challenges.guidance.consistencyTarget',
  // Drawn by the operating system, not by the app.
  'notifications.reminders.evening.bonus_opportunity.title',
]);

/** Comments may talk about the emoji; only code counts. Line numbers are kept. */
function stripComments(source: string): string {
  const blank = (m: string) => m.replace(/[^\n]/g, ' ');
  return source
    // Block comments anywhere — also the JSX ones, `{/* ⭐ 🔥 👑 */}`.
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/(^|[^:'"`])\/\/.*$/gm, (m, lead: string) => lead + blank(m.slice(lead.length)));
}

const LOG_LINE = /\b(?:console\.(?:log|warn|error|info|debug)|this\.log|log)\(/;

/** Lines of code (not comments, not log lines) that hold a reward emoji. */
function rewardEmojiLines(source: string): number[] {
  const lines: number[] = [];
  stripComments(source)
    .split('\n')
    .forEach((text, i) => {
      if (REWARD_EMOJI.test(text) && !LOG_LINE.test(text)) lines.push(i + 1);
    });
  return lines;
}

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['__tests__', 'locales', 'node_modules'].includes(entry.name)) continue;
      sourceFiles(full, out);
    } else if (/\.tsx?$/.test(entry.name)) {
      out.push(path.relative(ROOT, full));
    }
  }
  return out;
}

function textKeys(tree: unknown, prefix = '', out: [string, string][] = []): [string, string][] {
  if (tree && typeof tree === 'object') {
    for (const [k, v] of Object.entries(tree as Record<string, unknown>)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (typeof v === 'string') out.push([key, v]);
      else textKeys(v, key, out);
    }
  }
  return out;
}

describe('no reward emoji is drawn (E24)', () => {
  const files = [...sourceFiles(path.join(ROOT, 'src')), ...sourceFiles(path.join(ROOT, 'app'))];

  it('the scan sees the code', () => {
    expect(files.length).toBeGreaterThan(200);
    expect(files).toContain('src/components/onboarding/OnboardingEnding.tsx');
  });

  it('no code outside the stated exceptions holds ⭐ 🔥 👑 🏆', () => {
    const found = files
      .filter(f => !(f in ALLOWED_FILES))
      .map(f => ({ file: f, lines: rewardEmojiLines(fs.readFileSync(path.join(ROOT, f), 'utf8')) }))
      .filter(r => r.lines.length > 0);
    expect(found).toEqual([]);
  });

  it('every exception still exists and still needs its place (the list only shrinks)', () => {
    const stale = Object.keys(ALLOWED_FILES).filter(
      f => !fs.existsSync(path.join(ROOT, f)) || rewardEmojiLines(fs.readFileSync(path.join(ROOT, f), 'utf8')).length === 0
    );
    expect(stale).toEqual([]);
  });

  it.each([
    ['en', en],
    ['de', de],
    ['es', es],
  ])('no %s text outside the stated exceptions holds ⭐ 🔥 👑 🏆', (_lang, tree) => {
    const keys = textKeys(tree)
      .filter(([, v]) => REWARD_EMOJI.test(v))
      .map(([k]) => k)
      .filter(k => !ALLOWED_TEXT_KEYS.has(k));
    expect(keys).toEqual([]);
  });

  it('every text exception still exists and still holds one (the list only shrinks)', () => {
    const withEmoji = new Set(
      textKeys(en)
        .filter(([, v]) => REWARD_EMOJI.test(v))
        .map(([k]) => k)
    );
    expect([...ALLOWED_TEXT_KEYS].filter(k => !withEmoji.has(k))).toEqual([]);
  });
});

describe('rewardEmojiLines()', () => {
  it('counts code, not comments or logs', () => {
    expect(rewardEmojiLines(`const title = 'Day 1 done 🔥';`)).toEqual([1]);
    expect(rewardEmojiLines(`<Text>{'⭐'}</Text>`)).toEqual([1]);
    expect(rewardEmojiLines(`// a 🔥 comment\nconst a = 1; // 👑 too\n/* 🏆 */`)).toEqual([]);
    expect(rewardEmojiLines(`console.log('🏆 unlocked');`)).toEqual([]);
    expect(rewardEmojiLines(`<View>\n  {/* ⭐ 🔥 👑 */}\n</View>`)).toEqual([]);
  });
});
