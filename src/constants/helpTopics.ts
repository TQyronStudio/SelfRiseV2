/**
 * The rules the app explains, once (E22, from the Design Lab's HowItWorksConcept /
 * labHelp, kola 47–48): which rules the "How SelfRise works" page shows in which
 * section, and which of them a quiet "i" opens where the rule acts.
 *
 * ONE TEXT, TWO PLACES. A rule's words live in `help.rules.<id>.{title,text}`;
 * the page shows every rule, a help sheet the one or two that belong where the
 * user is. Nothing here holds text — only ids — so the two can never drift.
 *
 * ADMISSION TEST — "if the user does not know this, does it cost them
 * something?" Only what happens out of sight gets in (XP, make-up days, the
 * frozen streak, the multiplier, challenge stars…); what a screen already shows
 * is not repeated. Pages like this grow until nobody reads them.
 *
 * Import-free, so the locale guard test (helpRuleKeys.test.ts) can check every
 * key in all three languages without the theme or navigation.
 */

/** The page's sections, in the order a user meets them. */
export type RuleSectionId =
  | 'habits'
  | 'journal'
  | 'goals'
  | 'levels'
  | 'multiplier'
  | 'challenge'
  | 'trophies';

export type RuleId =
  | 'makeUp'
  | 'habitXp'
  | 'three'
  | 'bonus'
  | 'frozen'
  | 'long'
  | 'goalXp'
  | 'goalMilestones'
  | 'pace'
  | 'crystal'
  | 'badge'
  | 'harmony'
  | 'combo'
  | 'made'
  | 'stars'
  | 'warmUp'
  | 'challengeXp'
  | 'rarity';

export interface RuleSection {
  /** Stable id — React key, `?section=` value and `help.page.sections.<id>`. */
  id: RuleSectionId;
  /** Rule ids under `help.rules`, in reading order. */
  rules: RuleId[];
}

export const RULE_SECTIONS: readonly RuleSection[] = [
  // First what one comes to ask about from the end of the intro: the crystal.
  { id: 'levels', rules: ['crystal', 'badge'] },
  { id: 'habits', rules: ['makeUp', 'habitXp'] },
  { id: 'journal', rules: ['three', 'bonus', 'frozen', 'long'] },
  { id: 'goals', rules: ['goalXp', 'goalMilestones', 'pace'] },
  { id: 'multiplier', rules: ['harmony', 'combo'] },
  { id: 'challenge', rules: ['made', 'stars', 'warmUp', 'challengeXp'] },
  { id: 'trophies', rules: ['rarity'] },
];

/** The topics a quiet "i" opens (plan 7.10) — each with its hosts in the app. */
export type HelpTopic = 'makeUp' | 'multiplier' | 'journalDay' | 'frozen' | 'pace' | 'stars';

/** Which rules a topic's sheet shows, and the page section "All the rules" opens at. */
export const HELP_TOPICS: Record<HelpTopic, { rules: RuleId[]; section: RuleSectionId }> = {
  // E6: the habit detail's legend
  makeUp: { rules: ['makeUp'], section: 'habits' },
  // E9: the harmony row in the level panel (new host for the old home.xpSystem tooltip)
  multiplier: { rules: ['harmony', 'combo'], section: 'multiplier' },
  // E12: the journal day and the frozen streak
  journalDay: { rules: ['three', 'bonus'], section: 'journal' },
  frozen: { rules: ['frozen'], section: 'journal' },
  // E15: a goal's pace
  pace: { rules: ['pace'], section: 'goals' },
  // E17: challenge stars per area + warm-ups
  stars: { rules: ['stars', 'warmUp'], section: 'challenge' },
};

/** Every rule on the page, in order. */
export function allRuleIds(): RuleId[] {
  return RULE_SECTIONS.flatMap(section => section.rules);
}

/** `?section=` from a link → a known section, anything else → none (the page opens at the top). */
export function parseRuleSection(value: unknown): RuleSectionId | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return RULE_SECTIONS.some(section => section.id === raw) ? (raw as RuleSectionId) : null;
}
