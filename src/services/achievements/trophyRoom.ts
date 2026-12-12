/**
 * The Trophy Room's rules (migration E19, from the Design Lab's TrophyRoomConcept).
 * Pure functions: the screen (TrophyRoomPage) only draws what these return, the
 * data comes from useTrophyRoom. Tested in __tests__/trophyRoom.test.ts.
 *
 * - A trophy's state = the catalog + what is unlocked + when (unlock events) +
 *   the batch progress (`calculateAllProgressRealTime`, 0–100). Never per card.
 * - A secret trophy stays a secret until it is unlocked — in every list, in the
 *   counts by name and in search (its real name and description must not match).
 * - The total is the catalog's length, never a number written down.
 */
import { CORE_ACHIEVEMENTS } from '@/src/constants/achievementCatalog';
import { TROPHY_COLLECTIONS, TrophyCollectionDefinition } from '@/src/constants/trophyCollections';
import { Achievement, AchievementCategory, AchievementRarity } from '@/src/types/gamification';

export type TrophyRarity = 'common' | 'rare' | 'epic' | 'legendary';
export const RARITIES: readonly TrophyRarity[] = ['common', 'rare', 'epic', 'legendary'];
const RARITY_ORDER: Record<TrophyRarity, number> = { legendary: 0, epic: 1, rare: 2, common: 3 };

export const TROPHY_CATEGORIES = [
  AchievementCategory.HABITS,
  AchievementCategory.JOURNAL,
  AchievementCategory.GOALS,
  AchievementCategory.CONSISTENCY,
  AchievementCategory.MASTERY,
  AchievementCategory.SPECIAL,
] as const;

export interface TrophyState {
  achievement: Achievement;
  id: string;
  rarity: TrophyRarity;
  unlocked: boolean;
  /** When it was unlocked — null if unknown (unlocked before the app kept dates) or locked. */
  unlockedOn: Date | null;
  /** 0..1; 1 when unlocked. */
  progress: number;
}

const toRarity = (r: AchievementRarity | string): TrophyRarity =>
  (RARITIES as readonly string[]).includes(r) ? (r as TrophyRarity) : 'common';

/** Every catalog trophy with its state. */
export function buildTrophyStates(input: {
  unlockedIds: readonly string[];
  unlockEvents: readonly { achievementId: string; unlockedAt: Date | string }[];
  /** 0–100 per id (batch). */
  progress: Readonly<Record<string, number>>;
  catalog?: readonly Achievement[];
}): TrophyState[] {
  const unlocked = new Set(input.unlockedIds);
  // The first unlock is the one that counts (an event may repeat after a re-check).
  const firstUnlock = new Map<string, number>();
  for (const e of input.unlockEvents) {
    const at = new Date(e.unlockedAt).getTime();
    if (!Number.isFinite(at)) continue;
    const known = firstUnlock.get(e.achievementId);
    if (known === undefined || at < known) firstUnlock.set(e.achievementId, at);
  }
  return (input.catalog ?? CORE_ACHIEVEMENTS).map(achievement => {
    const isUnlocked = unlocked.has(achievement.id);
    const at = isUnlocked ? firstUnlock.get(achievement.id) : undefined;
    const raw = input.progress[achievement.id] ?? 0;
    return {
      achievement,
      id: achievement.id,
      rarity: toRarity(achievement.rarity),
      unlocked: isUnlocked,
      unlockedOn: at === undefined ? null : new Date(at),
      progress: isUnlocked ? 1 : Math.max(0, Math.min(1, raw / 100)),
    };
  });
}

export const isHiddenTrophy = (x: TrophyState): boolean => x.achievement.isSecret && !x.unlocked;

/**
 * Locked trophies whose condition is already met (100 %). Trophies are checked
 * when the user acts, so a bar that dropped (E29: Balance Master 10 → 9), a goal
 * that turned a week old or loyalty days gained just by opening the app leave a
 * trophy at "100 %, locked" until the next action. The room unlocks these itself.
 */
export const dueForUnlock = (all: readonly TrophyState[]): string[] =>
  all.filter(x => !x.unlocked && x.progress >= 1).map(x => x.id);

/** The count at the top: unlocked of all, XP earned, and per rarity. */
export function roomCount(all: readonly TrophyState[]) {
  const unlocked = all.filter(x => x.unlocked);
  return {
    unlocked: unlocked.length,
    total: all.length,
    xp: unlocked.reduce((sum, x) => sum + x.achievement.xpReward, 0),
    byRarity: RARITIES.map(rarity => {
      const of = all.filter(x => x.rarity === rarity);
      return { rarity, have: of.filter(x => x.unlocked).length, total: of.length };
    }),
  };
}

/** Newest first; trophies unlocked before dates were kept come last (no date to show). */
export function recentTrophies(all: readonly TrophyState[], limit = 8): TrophyState[] {
  return all
    .filter(x => x.unlocked)
    .sort((a, b) => (b.unlockedOn?.getTime() ?? -1) - (a.unlockedOn?.getTime() ?? -1))
    .slice(0, limit);
}

/**
 * The closest locked trophies — what to do next. Only those already on their way
 * (progress > 0): "0 %" is not "coming up". Never a secret one.
 */
export function comingUp(all: readonly TrophyState[], limit = 3): TrophyState[] {
  return all
    .filter(x => !x.unlocked && !isHiddenTrophy(x) && x.progress > 0)
    .sort((a, b) => b.progress - a.progress)
    .slice(0, limit);
}

export type WallSort = 'category' | 'rarity' | 'unlock_date' | 'alphabetical';
export interface WallFilter {
  query: string;
  category: AchievementCategory | 'all';
  rarity: TrophyRarity | 'all';
  unlockedOnly: boolean;
  sort: WallSort;
}
export const NO_FILTER: WallFilter = { query: '', category: 'all', rarity: 'all', unlockedOnly: false, sort: 'category' };

/** True when anything narrows the wall (the empty state then offers to clear it). */
export const isFiltered = (f: WallFilter): boolean =>
  f.query.trim() !== '' || f.category !== 'all' || f.rarity !== 'all' || f.unlockedOnly;

/**
 * The wall: filtered and sorted. `name`/`text` give the shown name and the real
 * description (translated); a hidden secret trophy is never found by a search.
 */
export function wallTrophies(
  all: readonly TrophyState[],
  filter: WallFilter,
  words: { name: (x: TrophyState) => string; text: (x: TrophyState) => string; locale: string }
): TrophyState[] {
  const needle = filter.query.trim().toLocaleLowerCase(words.locale);
  const list = all.filter(x => {
    if (filter.category !== 'all' && x.achievement.category !== filter.category) return false;
    if (filter.rarity !== 'all' && x.rarity !== filter.rarity) return false;
    if (filter.unlockedOnly && !x.unlocked) return false;
    if (needle) {
      if (isHiddenTrophy(x)) return false;
      const hay = `${words.name(x)} ${words.text(x)}`.toLocaleLowerCase(words.locale);
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
  const categoryIndex = (x: TrophyState) => {
    const i = (TROPHY_CATEGORIES as readonly string[]).indexOf(x.achievement.category);
    return i < 0 ? TROPHY_CATEGORIES.length : i;
  };
  const time = (x: TrophyState) => (x.unlocked ? (x.unlockedOn?.getTime() ?? 0) : -1);
  return [...list].sort((a, b) => {
    switch (filter.sort) {
      case 'rarity':
        return RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity] || Number(b.unlocked) - Number(a.unlocked);
      case 'unlock_date':
        return time(b) - time(a);
      case 'alphabetical':
        return words.name(a).localeCompare(words.name(b), words.locale);
      default:
        return categoryIndex(a) - categoryIndex(b) || Number(b.unlocked) - Number(a.unlocked);
    }
  });
}

/**
 * The loyalty road: its stops by active days, which are reached, and the next one.
 * A hidden secret stop (Loyalty Master) gives away neither its name nor its
 * target: `hidden` stops show "?", and when the next stop is hidden the road
 * only says a secret waits (`nextHidden`, no days count).
 */
export function loyaltyRoad(all: readonly TrophyState[], activeDays: number) {
  const stops = all
    .filter(x => x.id.startsWith('loyalty-'))
    .map(x => ({ trophy: x, target: x.achievement.condition.target }))
    .sort((a, b) => a.target - b.target)
    // Reached = its trophy is unlocked (the same truth as everywhere else).
    .map(s => ({ ...s, reached: s.trophy.unlocked, hidden: isHiddenTrophy(s.trophy) }));
  const next = stops.find(s => !s.reached) ?? null;
  const nextHidden = !!next?.hidden;
  return {
    stops,
    next: nextHidden ? null : next,
    nextHidden,
    daysToNext: next && !nextHidden ? Math.max(0, next.target - activeDays) : 0,
  };
}

export interface CollectionState {
  set: TrophyCollectionDefinition;
  rarity: TrophyRarity;
  parts: TrophyState[];
  have: number;
  done: boolean;
}

/** The themed sets with their parts (the bonus is paid by trophyCollectionService). */
export function collectionStates(
  all: readonly TrophyState[],
  collections: readonly TrophyCollectionDefinition[] = TROPHY_COLLECTIONS
): CollectionState[] {
  const byId = new Map(all.map(x => [x.id, x]));
  return collections.map(set => {
    const parts = set.requiredAchievements.map(id => byId.get(id)).filter((x): x is TrophyState => !!x);
    const have = parts.filter(x => x.unlocked).length;
    return { set, rarity: toRarity(set.rarity), parts, have, done: parts.length > 0 && have === parts.length };
  });
}

export type WhenText =
  | { key: 'today' | 'yesterday' | 'unknown' }
  | { key: 'days'; count: number }
  | { key: 'weeks'; count: number }
  | { key: 'date'; date: Date };

/**
 * When a trophy was unlocked, in words: today, yesterday, N days (2–6), N weeks
 * (7–34 days), else the date. Calendar days in local time.
 */
export function whenUnlocked(unlockedOn: Date | null, today: Date): WhenText {
  if (!unlockedOn) return { key: 'unknown' };
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((day(today) - day(unlockedOn)) / 86_400_000);
  if (days <= 0) return { key: 'today' };
  if (days === 1) return { key: 'yesterday' };
  if (days < 7) return { key: 'days', count: days };
  if (days < 35) return { key: 'weeks', count: Math.floor(days / 7) };
  return { key: 'date', date: unlockedOn };
}
