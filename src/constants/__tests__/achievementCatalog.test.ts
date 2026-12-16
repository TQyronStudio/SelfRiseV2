/**
 * The trophy catalog after E29 (achievements-rework-plan.md, Petr 2026-10-31):
 * 51 trophies, rarity decides the XP, the 24 retired ones never come back,
 * and everything that reads the catalog (collections, loyalty, texts) agrees with it.
 */
import { CORE_ACHIEVEMENTS, RETIRED_TROPHY_IDS } from '../achievementCatalog';
import { ACHIEVEMENT_XP_REWARDS } from '../achievements';
import { TROPHY_COLLECTIONS } from '../trophyCollections';
import { AchievementRarity } from '../../types/gamification';
import { LoyaltyService } from '../../services/loyaltyService';
import en from '../../locales/en';
import de from '../../locales/de';
import es from '../../locales/es';

const lookup = (dict: unknown, key: string): unknown =>
  key.split('.').reduce<unknown>(
    (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
    dict
  );

describe('trophy catalog', () => {
  it('has 51 unique trophies: 8 common, 15 rare, 14 epic, 14 legendary', () => {
    expect(CORE_ACHIEVEMENTS).toHaveLength(51);
    expect(new Set(CORE_ACHIEVEMENTS.map(a => a.id)).size).toBe(51);
    const count = (r: AchievementRarity) => CORE_ACHIEVEMENTS.filter(a => a.rarity === r).length;
    expect(count(AchievementRarity.COMMON)).toBe(8);
    expect(count(AchievementRarity.RARE)).toBe(15);
    expect(count(AchievementRarity.EPIC)).toBe(14);
    expect(count(AchievementRarity.LEGENDARY)).toBe(14);
  });

  // E31a (Petr 2026-12-13): the emoji-in-a-ring style stays, but no two trophies share a picture —
  // 13 of them used to be just 🏆 / 👑 / 🌟 and looked the same on the wall. The reward symbols
  // ⭐ 🔥 👑 🏆 are the app's own icons (noRewardEmoji.test.ts), so no trophy wears them.
  it('gives every trophy its own picture, never a reward symbol', () => {
    const icons = CORE_ACHIEVEMENTS.map(a => a.icon);
    expect(new Set(icons).size).toBe(icons.length);
    expect(icons.filter(icon => /⭐|🔥|👑|🏆/u.test(icon))).toEqual([]);
  });

  it('pays the XP of its rarity, nothing else', () => {
    const off = CORE_ACHIEVEMENTS.filter(a => a.xpReward !== ACHIEVEMENT_XP_REWARDS[a.rarity]);
    expect(off.map(a => a.id)).toEqual([]);
  });

  it('never brings a retired trophy back', () => {
    const ids = new Set(CORE_ACHIEVEMENTS.map(a => a.id));
    expect(RETIRED_TROPHY_IDS.filter(id => ids.has(id))).toEqual([]);
  });

  it('collections only need trophies from the catalog', () => {
    const ids = new Set(CORE_ACHIEVEMENTS.map(a => a.id));
    const missing = TROPHY_COLLECTIONS.flatMap(c => c.requiredAchievements.filter(id => !ids.has(id)));
    expect(missing).toEqual([]);
  });

  it('loyalty milestones are exactly the loyalty trophies, in day order', () => {
    const loyalty = CORE_ACHIEVEMENTS.filter(a => a.condition.source === 'loyalty_total_active_days');
    const milestones = LoyaltyService.LOYALTY_MILESTONES;
    expect(milestones.map(m => m.name).sort()).toEqual(loyalty.map(a => a.id).sort());
    expect(milestones.map(m => m.days)).toEqual([...milestones.map(m => m.days)].sort((a, b) => a - b));
  });

  it.each([
    ['en', en],
    ['de', de],
    ['es', es],
  ] as const)('every trophy has a name and description in %s', (_lang, dict) => {
    const missing = CORE_ACHIEVEMENTS.flatMap(a =>
      [a.nameKey, a.descriptionKey].filter(key => {
        const text = lookup(dict, key);
        return typeof text !== 'string' || text.trim() === '';
      })
    );
    expect(missing).toEqual([]);
  });

  it.each([
    ['en', en],
    ['de', de],
    ['es', es],
  ] as const)('%s carries no text for a retired trophy', (_lang, dict) => {
    const snake = RETIRED_TROPHY_IDS.map(id => id.replace(/-/g, '_'));
    const achievements = lookup(dict, 'achievements') as Record<string, unknown>;
    expect(snake.filter(key => key in achievements)).toEqual([]);
  });
});
