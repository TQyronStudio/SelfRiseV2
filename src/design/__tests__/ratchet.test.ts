/**
 * The ratchet (design-migration-plan.md E1, point 5): files converted to the new
 * look may only use tokens. In a converted file there is
 * - no hex or rgba colour (tokens + withAlpha()),
 * - no literal fontSize or borderRadius (type / radius tokens),
 * - no fontWeight (one font family per weight — Android drops the family),
 * - no measureLabPerf (the lab's measuring probe is never converted, P48),
 * - no Modal imported from react-native (stacked native modals froze the app;
 *   windows are views in one layer, E8).
 *
 * THE LIST ONLY GROWS: after each migration stage add the files it converted.
 * Never remove a file to make the test pass — fix the file.
 */
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '../../..');

const CONVERTED: readonly string[] = [
  // E1 – the new theme plumbing
  'src/contexts/ThemeContext.tsx',
  'src/design/fontFiles.ts',
  // E2 – the building blocks and the feel of the new look
  'src/components/ui/primitives.tsx',
  'src/components/ui/RollingNumber.tsx',
  'src/components/ui/rollingNumberLogic.ts',
  'src/components/ui/lightClock.ts',
  'src/components/ui/Bloom.tsx',
  'src/components/ui/StreakFlame.tsx',
  'src/components/ui/SignatureIcon.tsx',
  'src/components/ui/Ring.tsx',
  'src/components/ui/Stars.tsx',
  'src/components/ui/scrollChoreography.tsx',
  'src/components/ui/introTimeline.tsx',
  'src/components/ui/index.ts',
  // E3 – the chrome: tab bar and top row
  'src/components/ui/TabBar.tsx',
  'src/components/ui/tabBarLogic.ts',
  'src/components/ui/tabPage.ts',
  'src/components/ui/glass.ts',
  'src/components/ui/TopRow.tsx',
  'app/(tabs)/_layout.tsx',
  // E4 – shared parts: sheets, details, drag to close, overlays, windows
  'src/components/ui/overlayRegistry.ts',
  'src/components/ui/dragToClose.tsx',
  'src/components/ui/dragToCloseLogic.ts',
  'src/components/ui/sheets.tsx',
  'src/components/ui/DetailFrame.tsx',
  'src/components/ui/windowFrame.tsx',
  // E5 – the Habits list (pilot)
  'src/screens/habits/HabitsScreen.tsx',
  'src/screens/habits/habitListLogic.ts',
  'src/components/habits/list/HabitsListView.tsx',
  'src/components/habits/list/HabitCard.tsx',
  'src/components/habits/list/PausedHabitCard.tsx',
  'src/components/habits/list/WeekStrip.tsx',
  'src/components/habits/list/weekStripLogic.ts',
  'src/components/habits/list/HabitActionsSheet.tsx',
  // E6 – habit detail and in-place help
  'src/components/habits/detail/HabitDetail.tsx',
  'src/components/ui/help.tsx',
  'src/components/habits/composer/HabitComposer.tsx',
  'src/components/habits/habitFormRules.ts',
  'src/components/habits/list/HabitsReorderView.tsx',
  // E7 (part 2) – the level badge and the sparks
  'src/components/xp/XpDisplay.tsx',
  'src/components/xp/useBadgeMark.ts',
  'src/services/xpDisplay/heldMoments.ts',
  // E8 (part 2) – one action, one moment
  'src/services/moments/trophyBatch.ts',
  'src/services/moments/noteBus.ts',
  'src/components/achievements/TrophyWindow.tsx',
  'src/contexts/windowLayer.ts',
  // E9 – level panel
  'src/components/xp/LevelPanel.tsx',
  'src/components/xp/useMultiplierState.ts',
  'src/services/levels/rankTitle.ts',
  'src/screens/levels/LevelsJourneyScreen.tsx',
  // E10 – the other celebration windows
  'src/components/moments/MomentWindows.tsx',
  'src/components/moments/GoalRing.tsx',
  'src/components/moments/goalRingLogic.ts',
  'src/services/moments/chapterShown.ts',
  // E11 – Home
  'src/hooks/useStreakWarmUp.ts',
  'src/components/home/HomePage.tsx',
  'src/components/home/HabitStrip.tsx',
  'src/components/home/habitStripLogic.ts',
  'src/components/home/HabitLightLayer.tsx',
  'src/components/home/habitLights.ts',
  'src/components/home/QuickActions.tsx',
  'src/screens/home/homeHeroLogic.ts',
  'src/components/home/JournalStreakCard.tsx',
  'src/screens/home/journalCardText.ts',
  'src/components/home/HabitStatsCard.tsx',
  'src/components/home/HomeCustomizeSheet.tsx',
  'src/components/home/InsightsCard.tsx',
  'src/components/home/ForYouCard.tsx',
  'src/screens/home/homeInsightsLogic.ts',
  // E12 – Journal
  'src/components/journal/JournalPage.tsx',
  'src/components/journal/TodayCard.tsx',
  'src/components/journal/entryLights.ts',
  'src/components/journal/useEntryLight.ts',
  'src/components/journal/JournalBlocks.tsx',
  'src/components/journal/EntryCard.tsx',
  'src/components/journal/EntryComposer.tsx',
  'src/screens/journal/journalDayLogic.ts',
  'src/screens/journal/journalWritingGate.ts',
  'src/utils/journalXp.ts',
  // E13 – Journal history and statistics
  'src/components/journal/JournalHistoryPage.tsx',
  'src/screens/journal/journalHistoryLogic.ts',
  'app/journal-history.tsx',
  'app/journal-stats.tsx',
  'src/components/journal/JournalStatsPage.tsx',
  // E14 — Goals list
  'src/screens/goals/GoalsScreen.tsx',
  'src/components/goals/page/GoalsPage.tsx',
  'src/components/goals/page/GoalCard.tsx',
  'src/components/goals/page/GoalTrack.tsx',
  'src/components/goals/page/GoalLogSheet.tsx',
  'src/components/goals/page/GoalActionsSheet.tsx',
  'src/components/goals/page/GoalsReorderView.tsx',
  // E15 — goal composer
  'src/components/goals/composer/GoalComposer.tsx',
  'src/components/goals/detail/GoalDetailPage.tsx',
  'app/goal-stats.tsx',
  'src/screens/journal/journalStatsLogic.ts',
  'src/components/ui/ProblemNote.tsx',
  'src/hooks/useJournalFlame.ts',
  // E7 (part 1) – the XP display: books, origins, multiplier mark rules
  'src/services/xpDisplay/xpLedger.ts',
  'src/services/xpDisplay/xpOriginRegistry.ts',
  'src/services/xpDisplay/multiplierDisplay.ts',
  // E8 (part 1) – one action, one moment: pure rules, the queue's ordering rule
  'src/services/moments/moments.ts',
  'src/services/moments/momentRules.ts',
  'src/services/levels/levelsJourney.ts',
  'src/contexts/modalQueueOrdering.ts',
  // Prep for E9 / E11 – lab rules moved with their tests
  'src/services/levels/levelPanelLogic.ts',
  'src/screens/home/homeChartsLogic.ts',
  'src/constants/feel.ts',
  'src/services/feelService.ts',
  // E22 – "How SelfRise works", the help sheet's pictures, the day look, the text grid
  'app/how-it-works.tsx',
  'src/screens/help/HowItWorksScreen.tsx',
  'src/components/ui/rulePictures.tsx',
  'src/components/habits/detail/dayLook.ts',
  'src/design/textGrid.ts',
  'app/+not-found.tsx',
  'src/screens/system/NotFoundScreen.tsx',
  'src/screens/system/DatabaseErrorScreen.tsx',
  // E23 – the launch curtain
  'src/components/ui/launchCurtain.tsx',
  'src/contexts/windowLayer.ts',
  'src/screens/system/useSingleTry.ts',
  // E26 – every screen file already clean (point 3). Still outside, each for a reason:
  // the onboarding (its own fixed night-sky palette, Tutorial.md "Vzhled úvodu"),
  // MultiplierActivationModal (old safety-net window), and small lab shapes whose
  // corners / sizes have no token yet (TrophyRoomPage, TrophyMedal, ChallengeDetail,
  // SettingsPage, settingsParts, GoalStep, HabitStep) — design-migration-plan.md, E26.
  'app/(tabs)/goals.tsx',
  'app/(tabs)/habits.tsx',
  'app/(tabs)/index.tsx',
  'app/(tabs)/journal.tsx',
  'app/(tabs)/settings.tsx',
  'app/_layout.tsx',
  'app/achievements.tsx',
  'app/levels-overview.tsx',
  'src/components/ads/AdBanner.tsx',
  'src/components/challenges/ChallengeCard.tsx',
  'src/components/challenges/ChallengeMoments.tsx',
  'src/components/challenges/ChallengeMomentsLayer.tsx',
  'src/components/challenges/MonthlyChallengeSection.tsx',
  'src/components/common/ReorderableList.tsx',
  'src/components/gamification/XpAnimationContainer.tsx',
  'src/components/onboarding/GratitudeStep.tsx',
  'src/components/onboarding/OnboardingAsk.tsx',
  'src/components/onboarding/OnboardingFlow.tsx',
  'src/components/settings/DevSettings.tsx',
  'src/components/settings/NotificationSettings.tsx',
  // E27 – words never break in the middle (the largest system text)
  'src/components/ui/wordFitLogic.ts',
  // The sunrise of a finished day
  'src/components/moments/DayDoneSunrise.tsx',
  'src/components/moments/dayDoneLogic.ts',
  // The hovering crystal (its own colours are data of the drawing: crystalData.ts)
  'src/components/crystal/ChapterCrystal.tsx',
  'src/components/crystal/FloatingCrystal.tsx',
  'src/components/crystal/crystalMotion.ts',
  'src/components/crystal/crystalPainter.ts',
  'src/components/crystal/crystalUniforms.ts',
  'src/components/crystal/crystalWarmUp.ts',
  'src/components/home/HeroCrystal.tsx',
  'src/components/ui/Crystal.tsx',
  'src/components/xp/XpTodayChip.tsx',
];

interface Violation {
  rule: string;
  line: number;
  text: string;
}

/** A numeric literal right after the colon or as a branch of a ternary (`a ? 18 : 14`). */
const literalAfter = (prop: string) =>
  new RegExp(`\\b${prop}\\s*:(?:[^,}\\n]*?[?:])?\\s*-?\\d`);

const NAMED_COLOURS =
  'white|black|red|green|blue|gray|grey|yellow|orange|purple|pink|silver|gold';

const RULES: { rule: string; pattern: RegExp }[] = [
  // Anywhere in code: in a string, a shadow ('0px 2px 4px #0004') or a border.
  // Not after a word or dot (`this.#cache`), not an HTML entity (`&#39;`).
  { rule: 'hex colour', pattern: /(?<![\w.&])#[0-9A-Fa-f]{3,8}\b/ },
  // `${c.habit.blue}33` – alpha glued to a colour (use withAlpha()).
  { rule: 'hex alpha suffix', pattern: /\$\{[^}]+\}[0-9A-Fa-f]{2}\b(?![\w-])/ },
  { rule: 'rgb/hsl colour', pattern: /\b(?:rgba?|hsla?)\(/ },
  // Only where a colour is set (`color: 'white'`, `tintColor="black"`) – a habit
  // colour NAME ('green') or a reward kind ('gold') is data, not a colour.
  {
    rule: 'named colour',
    pattern: new RegExp(
      `\\b\\w*colou?r\\s*[:=]\\s*\\{?\\s*['"\`](?:${NAMED_COLOURS})['"\`]`,
      'i'
    ),
  },
  { rule: 'literal fontSize', pattern: literalAfter('fontSize') },
  {
    rule: 'literal borderRadius',
    pattern: literalAfter(
      'border(?:Top|Bottom)?(?:Start|End|Left|Right)?Radius'
    ),
  },
  { rule: 'fontWeight', pattern: /\bfontWeight\s*:/ },
  // iOS skips redrawing a 0×0 view, so a recycled one keeps showing the outline of
  // the view it was before (the bracket flash, 2026-12-24). A pin is 1×1.
  { rule: 'zero-size view', pattern: /(?<!useState\(\{\s*)\bwidth:\s*0,\s*height:\s*0\b/ },
  { rule: 'measureLabPerf', pattern: /\bmeasureLabPerf\b/ },
  // Any other way to reach the react-native Modal.
  {
    rule: 'Modal from react-native',
    pattern: /\bRN\.Modal\b|require\(\s*['"]react-native['"]\s*\)\.Modal\b/,
  },
];

// `import { Modal }`, `import type { Modal }`, `import RN, { Modal }` – over lines.
const MODAL_IMPORT =
  /import\s+(?:type\s+)?(?:\w+\s*,\s*)?\{[^}]*\bModal\b[^}]*\}\s*from\s*['"]react-native['"]/g;

/** Comments may talk about colours; only code counts. Line numbers are kept. */
function stripComments(source: string): string {
  const blank = (m: string) => m.replace(/[^\n]/g, ' ');
  return source
    .replace(/(^|\s)\/\*[\s\S]*?\*\//g, blank)
    .replace(
      /(^|[^:'"`])\/\/.*$/gm,
      (m, lead: string) => lead + blank(m.slice(lead.length))
    );
}

function designViolations(source: string): Violation[] {
  const code = stripComments(source);
  const found: Violation[] = [];
  code.split('\n').forEach((text, i) => {
    for (const { rule, pattern } of RULES) {
      if (pattern.test(text))
        found.push({ rule, line: i + 1, text: text.trim() });
    }
  });
  for (const m of code.matchAll(MODAL_IMPORT)) {
    const line = code.slice(0, m.index).split('\n').length;
    found.push({
      rule: 'Modal from react-native',
      line,
      text: m[0].replace(/\s+/g, ' '),
    });
  }
  return found;
}

describe('the ratchet', () => {
  it.each(CONVERTED)('%s uses only tokens', file => {
    const full = path.join(ROOT, file);
    expect(fs.existsSync(full)).toBe(true);
    expect(designViolations(fs.readFileSync(full, 'utf8'))).toEqual([]);
  });
});

describe('designViolations()', () => {
  const rules = (src: string) => designViolations(src).map(v => v.rule);

  it('catches every forbidden thing', () => {
    expect(rules(`const s = { color: '#1A2233' };`)).toEqual(['hex colour']);
    expect(rules(`const s = { color: "#FFF" };`)).toEqual(['hex colour']);
    expect(rules('const s = { backgroundColor: `#000000` };')).toEqual([
      'hex colour',
    ]);
    expect(rules(`const s = { color: 'rgba(0, 0, 0, 0.3)' };`)).toEqual([
      'rgb/hsl colour',
    ]);
    expect(rules(`const s = { fontSize: 14 };`)).toEqual(['literal fontSize']);
    expect(rules(`const s = { borderRadius: 12 };`)).toEqual([
      'literal borderRadius',
    ]);
    expect(rules(`const s = { borderTopLeftRadius: 8 };`)).toEqual([
      'literal borderRadius',
    ]);
    expect(rules(`const s = { fontWeight: '600' };`)).toEqual(['fontWeight']);
    expect(rules(`measureLabPerf('habit check');`)).toEqual(['measureLabPerf']);
    expect(rules(`const s = { boxShadow: '0px 2px 4px #00000040' };`)).toEqual([
      'hex colour',
    ]);
    expect(rules(`const s = { borderColor: '1px solid #ccc' };`)).toEqual([
      'hex colour',
    ]);
    expect(
      rules('const s = { backgroundColor: `${c.habit.blue}33` };')
    ).toEqual(['hex alpha suffix']);
    expect(rules(`const s = { color: 'hsl(210, 50%, 40%)' };`)).toEqual([
      'rgb/hsl colour',
    ]);
    expect(rules(`const s = { color: 'white' };`)).toEqual(['named colour']);
    expect(rules(`<Ionicons name="star" color="black" />`)).toEqual([
      'named colour',
    ]);
    expect(rules(`const s = { fontSize: big ? 18 : 14 };`)).toEqual([
      'literal fontSize',
    ]);
    expect(rules(`const s = { borderRadius: on ? radius.lg : 8 };`)).toEqual([
      'literal borderRadius',
    ]);
    expect(rules(`const M = RN.Modal;`)).toEqual(['Modal from react-native']);
    expect(rules(`const M = require('react-native').Modal;`)).toEqual([
      'Modal from react-native',
    ]);
    expect(rules(`import RN, { Modal } from 'react-native';`)).toEqual([
      'Modal from react-native',
    ]);
    expect(rules(`import { View, Modal } from 'react-native';`)).toEqual([
      'Modal from react-native',
    ]);
    expect(
      rules(`import {\n  Modal,\n  Text,\n} from "react-native";`)
    ).toEqual(['Modal from react-native']);
  });

  it('sees a zero-size view, not a measured size waiting for its first layout', () => {
    expect(rules(`const s = { position: 'absolute', width: 0, height: 0 };`)).toEqual(['zero-size view']);
    expect(rules(`const [size, setSize] = useState({ width: 0, height: 0 });`)).toEqual([]);
    expect(rules(`const s = { width: 1, height: 1 };`)).toEqual([]);
  });

  it('lets tokens, helpers and comments through', () => {
    expect(
      rules(
        [
          `const s = { color: c.text, fontSize: t.fontSize, borderRadius: radius.lg };`,
          `const veil = withAlpha(fixed.black, 0.32);`,
          `// was '#2477C4' before E1`,
          `/* rgba(0, 0, 0, 0.5) in the lab */`,
          `const url = 'https://selfrise.app/#faq';`,
          `import { Modal } from './ui/Modal';`,
          `import { View } from 'react-native';`,
          `const s = { borderRadius: size / 2, fontSize: type.body.fontSize * scale };`,
          `const reward = { kind: 'gold' }; const isGreen = habit.color === 'green';`,
          `const glob = 'src/*'; const x = { color: c.text };`,
          `class Cache { #cache = 1; run() { return this.#cache; } }`,
          'const key = `${day}px`;',
        ].join('\n')
      )
    ).toEqual([]);
  });

  it('reports the line', () => {
    expect(
      designViolations(`const a = 1;\nconst b = { fontSize: 12 };`)
    ).toEqual([
      {
        rule: 'literal fontSize',
        line: 2,
        text: 'const b = { fontSize: 12 };',
      },
    ]);
  });
});
