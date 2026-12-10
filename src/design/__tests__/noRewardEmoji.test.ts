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
 *   unused tips, the system notification's title (drawn by the OS);
 * - dead code and dead texts, deleted in E26.
 */
import * as fs from 'fs';
import * as path from 'path';
import en from '@/src/locales/en';
import de from '@/src/locales/de';
import es from '@/src/locales/es';

const ROOT = path.resolve(__dirname, '../../..');
const REWARD_EMOJI = /⭐|🔥|👑|🏆/u;

const ALLOWED_FILES: Record<string, string> = {
  // Trophy emblems (per-trophy art, as in the lab).
  'src/constants/achievementCatalog.ts': 'trophy emblems',
  'src/constants/achievements.ts': 'trophy emblems',
  'src/constants/trophyCollections.ts': 'trophy collection emblems',
  'src/services/loyaltyService.ts': 'loyalty level emblems (data)',
  // Never drawn.
  'src/services/storage/SQLiteGratitudeStorage.ts': 'XP transaction labels (stored, not shown)',
  'src/services/monthlyChallengeService.ts': 'warm-up welcome texts (not shown)',
  'src/constants/gamification.ts': 'internal description of an XP source (not shown)',
  'src/services/notifications/notificationScheduler.ts': 'system notification title fallback',
  // Dead — E26.
  'src/components/gamification/MultiplierActivationModal.tsx': 'only the never-used special_event source (E26)',
  'src/components/gamification/XpPopupAnimation.tsx': 'disconnected in E7 (E26)',
  'src/components/gamification/xpNotificationBatching.ts': 'disconnected in E7 (E26)',
  'src/components/achievements/AchievementCelebrationModal.tsx': 'not mounted (E26)',
};

/** Texts with these emoji that no screen shows (E26 deletes them) + the notification. */
const ALLOWED_TEXT_KEYS: ReadonlySet<string> = new Set([
  'home.streakFrozen',
  'home.habitTrends.starPerformer',
  'home.habitTrends.streakChampions',
  'home.monthlyOverview.topPerformer',
  'home.yearlyOverview.excellentYear',
  'home.shareStreakText',
  'home.habitFeedback.exceptionalPerformance.title',
  'home.habitFeedback.outstandingPerformance.title',
  'journal.input.frozenStreakError_one',
  'journal.input.frozenStreakError_other',
  'journal.warmUp.warmingUp',
  'achievements.viewModeBrowseAll',
  'achievements.progressHints.first_star.progress_incomplete',
  'achievements.progressHints.first_star.action',
  'achievements.progressHints.five_stars.requirement',
  'achievements.progressHints.flame_achiever.progress_incomplete',
  'achievements.progressHints.crown_royalty.progress_incomplete',
  'achievements.progressHints.star_beginner.requirement',
  'achievements.progressHints.star_collector.requirement',
  'achievements.progressHints.star_master.requirement',
  'achievements.progressHints.star_champion.requirement',
  'achievements.progressHints.star_legend.requirement',
  'achievements.progressHints.flame_starter.requirement',
  'achievements.progressHints.flame_accumulator.requirement',
  'achievements.progressHints.flame_master.requirement',
  'achievements.progressHints.flame_champion.requirement',
  'achievements.progressHints.flame_legend.requirement',
  'achievements.progressHints.crown_achiever.requirement',
  'achievements.progressHints.crown_collector.requirement',
  'achievements.progressHints.crown_master.requirement',
  'achievements.progressHints.crown_champion.requirement',
  'achievements.progressHints.crown_emperor.requirement',
  'help.habits.bonusConversion.content',
  'help.home.recommendations.content',
  'help.challenges.starDifficulty.content',
  'social.loyalty_progress.journeyTitle',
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
      if (['__tests__', 'design-lab', 'locales', 'node_modules'].includes(entry.name)) continue;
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
