/**
 * The Trophy Room's rules (E19a): state from the real catalog, secrets kept,
 * the wall's filters and sorting, the loyalty road, collections, "when".
 */
import { CORE_ACHIEVEMENTS } from '@/src/constants/achievementCatalog';
import { TROPHY_COLLECTIONS } from '@/src/constants/trophyCollections';
import { AchievementCategory } from '@/src/types/gamification';
import {
  buildTrophyStates,
  collectionStates,
  comingUp,
  dueForUnlock,
  isFiltered,
  isHiddenTrophy,
  loyaltyRoad,
  NO_FILTER,
  recentTrophies,
  roomCount,
  TrophyState,
  wallTrophies,
  whenUnlocked,
} from '../trophyRoom';

const secret = CORE_ACHIEVEMENTS.find(a => a.isSecret)!;
const plain = CORE_ACHIEVEMENTS.filter(a => !a.isSecret);
const words = {
  // Test "translation": the key itself is the shown text.
  name: (x: TrophyState) => (isHiddenTrophy(x) ? 'Secret trophy' : x.achievement.nameKey),
  text: (x: TrophyState) => x.achievement.descriptionKey,
  locale: 'en-US',
};
const day = (iso: string) => new Date(`${iso}T12:00:00`);

describe('trophy room rules (E19)', () => {
  it('has a secret trophy in the catalog to guard (else the secret tests guard nothing)', () => {
    expect(secret).toBeDefined();
  });

  it('builds every catalog trophy: unlocked with its FIRST unlock date, locked with its batch progress', () => {
    const [a, b, c] = plain;
    const all = buildTrophyStates({
      unlockedIds: [a!.id, b!.id],
      unlockEvents: [
        { achievementId: a!.id, unlockedAt: day('2026-11-20') },
        { achievementId: a!.id, unlockedAt: day('2026-11-02') },
      ],
      progress: { [c!.id]: 40, [a!.id]: 100 },
    });
    expect(all).toHaveLength(CORE_ACHIEVEMENTS.length);
    const byId = new Map(all.map(x => [x.id, x]));
    expect(byId.get(a!.id)).toMatchObject({ unlocked: true, progress: 1, unlockedOn: day('2026-11-02') });
    // Unlocked before the app kept dates: still unlocked, no date.
    expect(byId.get(b!.id)).toMatchObject({ unlocked: true, unlockedOn: null });
    expect(byId.get(c!.id)).toMatchObject({ unlocked: false, progress: 0.4, unlockedOn: null });
  });

  it('counts from the catalog, never a written number', () => {
    const all = buildTrophyStates({ unlockedIds: [plain[0]!.id], unlockEvents: [], progress: {} });
    const count = roomCount(all);
    expect(count.total).toBe(CORE_ACHIEVEMENTS.length);
    expect(count.unlocked).toBe(1);
    expect(count.xp).toBe(plain[0]!.xpReward);
    expect(count.byRarity.reduce((s, r) => s + r.total, 0)).toBe(CORE_ACHIEVEMENTS.length);
  });

  it('recent: newest first, undated ones last', () => {
    const [a, b, c] = plain;
    const all = buildTrophyStates({
      unlockedIds: [a!.id, b!.id, c!.id],
      unlockEvents: [
        { achievementId: a!.id, unlockedAt: day('2026-10-01') },
        { achievementId: c!.id, unlockedAt: day('2026-12-01') },
      ],
      progress: {},
    });
    expect(recentTrophies(all).map(x => x.id)).toEqual([c!.id, a!.id, b!.id]);
  });

  it('coming up: closest first, only trophies on their way, never a secret one', () => {
    const [a, b, c] = plain;
    const all = buildTrophyStates({
      unlockedIds: [],
      unlockEvents: [],
      progress: { [a!.id]: 20, [b!.id]: 90, [c!.id]: 0, [secret.id]: 99 },
    });
    expect(comingUp(all).map(x => x.id)).toEqual([b!.id, a!.id]);
  });

  describe('the wall', () => {
    const all = buildTrophyStates({ unlockedIds: [plain[0]!.id], unlockEvents: [], progress: {} });

    it('a hidden secret trophy is not found by its real name or description', () => {
      const byName = wallTrophies(all, { ...NO_FILTER, query: secret.nameKey }, words);
      const byText = wallTrophies(all, { ...NO_FILTER, query: secret.descriptionKey }, words);
      expect(byName.some(x => x.id === secret.id)).toBe(false);
      expect(byText.some(x => x.id === secret.id)).toBe(false);
      // Without a search it is on the wall — as a secret.
      expect(wallTrophies(all, NO_FILTER, words).some(x => x.id === secret.id)).toBe(true);
    });

    it('an unlocked secret trophy is found like any other', () => {
      const open = buildTrophyStates({ unlockedIds: [secret.id], unlockEvents: [], progress: {} });
      expect(wallTrophies(open, { ...NO_FILTER, query: secret.nameKey }, words).map(x => x.id)).toContain(secret.id);
    });

    it('filters by category, rarity and unlocked only', () => {
      const habits = wallTrophies(all, { ...NO_FILTER, category: AchievementCategory.HABITS }, words);
      expect(habits.length).toBeGreaterThan(0);
      expect(habits.every(x => x.achievement.category === AchievementCategory.HABITS)).toBe(true);
      const legendary = wallTrophies(all, { ...NO_FILTER, rarity: 'legendary' }, words);
      expect(legendary.every(x => x.rarity === 'legendary')).toBe(true);
      expect(wallTrophies(all, { ...NO_FILTER, unlockedOnly: true }, words).map(x => x.id)).toEqual([plain[0]!.id]);
    });

    it('sorts by category with unlocked first, by rarity, by date and by name', () => {
      const first = wallTrophies(all, NO_FILTER, words)[0]!;
      expect(first.achievement.category).toBe(AchievementCategory.HABITS);
      const byRarity = wallTrophies(all, { ...NO_FILTER, sort: 'rarity' }, words);
      expect(byRarity[0]!.rarity).toBe('legendary');
      expect(byRarity[byRarity.length - 1]!.rarity).toBe('common');
      const byDate = wallTrophies(all, { ...NO_FILTER, sort: 'unlock_date' }, words);
      expect(byDate[0]!.id).toBe(plain[0]!.id);
      const names = wallTrophies(all, { ...NO_FILTER, sort: 'alphabetical' }, words).map(words.name);
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en-US')));
    });

    it('knows when it is filtered', () => {
      expect(isFiltered(NO_FILTER)).toBe(false);
      expect(isFiltered({ ...NO_FILTER, sort: 'rarity' })).toBe(false);
      expect(isFiltered({ ...NO_FILTER, query: ' x ' })).toBe(true);
      expect(isFiltered({ ...NO_FILTER, unlockedOnly: true })).toBe(true);
    });
  });

  it('loyalty road: stops by days, reached = trophy unlocked, the next one and the days to it', () => {
    const loyalty = CORE_ACHIEVEMENTS.filter(a => a.id.startsWith('loyalty-')).sort(
      (a, b) => a.condition.target - b.condition.target
    );
    expect(loyalty.length).toBeGreaterThan(2);
    const all = buildTrophyStates({ unlockedIds: [loyalty[0]!.id], unlockEvents: [], progress: {} });
    const road = loyaltyRoad(all, loyalty[0]!.condition.target + 2);
    expect(road.stops.map(s => s.target)).toEqual(loyalty.map(a => a.condition.target));
    expect(road.stops[0]!.reached).toBe(true);
    expect(road.next!.trophy.id).toBe(loyalty[1]!.id);
    expect(road.daysToNext).toBe(loyalty[1]!.condition.target - loyalty[0]!.condition.target - 2);
  });

  it('loyalty road: a hidden secret stop gives away neither its name nor its target', () => {
    const loyalty = CORE_ACHIEVEMENTS.filter(a => a.id.startsWith('loyalty-'));
    const secretStop = loyalty.find(a => a.isSecret);
    expect(secretStop).toBeDefined(); // else this test guards nothing
    // Every other loyalty trophy unlocked: the next stop is the secret one.
    const all = buildTrophyStates({
      unlockedIds: loyalty.filter(a => !a.isSecret).map(a => a.id),
      unlockEvents: [],
      progress: {},
    });
    const road = loyaltyRoad(all, 400);
    expect(road.stops.find(s => s.trophy.id === secretStop!.id)!.hidden).toBe(true);
    expect(road.nextHidden).toBe(true);
    expect(road.next).toBeNull();
    expect(road.daysToNext).toBe(0);
    // Unlocked, it is an ordinary stop.
    const open = loyaltyRoad(buildTrophyStates({ unlockedIds: [secretStop!.id], unlockEvents: [], progress: {} }), 0);
    expect(open.stops.find(s => s.trophy.id === secretStop!.id)!.hidden).toBe(false);
  });

  it('collections: parts from the catalog, done only when all are unlocked', () => {
    const set = TROPHY_COLLECTIONS[0]!;
    const some = buildTrophyStates({ unlockedIds: set.requiredAchievements.slice(1), unlockEvents: [], progress: {} });
    const every = buildTrophyStates({ unlockedIds: set.requiredAchievements, unlockEvents: [], progress: {} });
    const a = collectionStates(some)[0]!;
    expect(a.parts).toHaveLength(set.requiredAchievements.length);
    expect(a.have).toBe(set.requiredAchievements.length - 1);
    expect(a.done).toBe(false);
    expect(collectionStates(every)[0]!.done).toBe(true);
  });

  it('when: today, yesterday, days, weeks, then the date', () => {
    const today = day('2026-12-06');
    expect(whenUnlocked(null, today)).toEqual({ key: 'unknown' });
    expect(whenUnlocked(new Date('2026-12-06T00:05:00'), today)).toEqual({ key: 'today' });
    expect(whenUnlocked(new Date('2026-12-05T23:55:00'), today)).toEqual({ key: 'yesterday' });
    expect(whenUnlocked(day('2026-12-02'), today)).toEqual({ key: 'days', count: 4 });
    expect(whenUnlocked(day('2026-11-29'), today)).toEqual({ key: 'weeks', count: 1 });
    expect(whenUnlocked(day('2026-11-02'), today)).toEqual({ key: 'weeks', count: 4 });
    // 35 days and more: the date ("5 weeks ago" reads vaguer than the day itself).
    expect(whenUnlocked(day('2026-11-01'), today)).toEqual({ key: 'date', date: day('2026-11-01') });
    expect(whenUnlocked(day('2026-10-01'), today)).toEqual({ key: 'date', date: day('2026-10-01') });
  });
});

describe('met but locked (E29d)', () => {
  it('lists locked trophies at 100 % — not unlocked ones, not ones on their way', () => {
    const [met, almost, done, metSecret] = [plain[0]!, plain[1]!, plain[2]!, secret];
    const all = buildTrophyStates({
      unlockedIds: [done.id],
      unlockEvents: [],
      progress: { [met.id]: 100, [almost.id]: 99, [done.id]: 100, [metSecret.id]: 120 },
    });
    expect(dueForUnlock(all).sort()).toEqual([met.id, metSecret.id].sort());
  });
});
