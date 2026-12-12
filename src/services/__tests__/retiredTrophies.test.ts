/**
 * E29b: trophies retired from the catalog leave the stored data, and nothing
 * the app counts ever includes an id the catalog doesn't know.
 *
 * Runs against the real in-memory SQLite with data shaped like an install of the
 * previous version: retired trophies unlocked, Trophy Collector earned at the old
 * bar of 10, Century Club stored as epic in the stats cache (it is rare now).
 */
import * as SQLite from 'expo-sqlite';
import { RETIRED_TROPHY_IDS } from '@/src/constants/achievementCatalog';
import { AchievementRarity, AchievementCategory } from '@/src/types/gamification';
import { AchievementIntegration } from '../achievementIntegration';
import { AchievementStorage } from '../achievementStorage';
import {
  closeDatabase,
  getDatabase,
  initializeDatabase,
  removeRetiredTrophies,
} from '../database/init';

const NOW = Date.now();
// 8 known trophies + 3 retired ones, all unlocked on the old version.
const KEPT = [
  'first-habit', 'first-journal', 'first-goal', 'habit-builder', 'deep-thinker',
  'weekly-warrior', 'century-club', 'trophy-collector-basic',
];
const RETIRED = ['five-stars', 'bonus-week', 'loyalty-ultimate-veteran'];

const seedOldVersion = async () => {
  const db = getDatabase();
  for (const id of [...KEPT, ...RETIRED]) {
    await db.runAsync(
      `INSERT OR REPLACE INTO achievement_progress
       (achievement_id, current_value, target_value, unlocked, unlocked_at, xp_awarded, updated_at)
       VALUES (?, 100, 100, 1, ?, 100, ?)`,
      [id, NOW, NOW]
    );
    await db.runAsync(
      `INSERT OR REPLACE INTO achievement_unlock_events (id, achievement_id, unlocked_at, xp_awarded, category)
       VALUES (?, ?, ?, 100, 'habits')`,
      [`${id}_unlock_${NOW}`, id, NOW]
    );
    await db.runAsync(
      `INSERT OR REPLACE INTO xp_transactions (id, amount, source, source_id, timestamp, description)
       VALUES (?, 100, 'ACHIEVEMENT_UNLOCK', ?, ?, 'trophy')`,
      [`xp_${id}`, id, NOW]
    );
  }
  // A collection bonus paid on the old version.
  await db.runAsync(
    `INSERT OR REPLACE INTO xp_transactions (id, amount, source, source_id, timestamp, description)
     VALUES ('xp_coll', 500, 'ACHIEVEMENT_UNLOCK', 'trophy_collection:time-master', ?, 'bonus')`,
    [NOW]
  );
  // The old stats cache: 11 unlocked, Century Club counted as epic.
  await db.runAsync(
    `INSERT OR REPLACE INTO achievement_stats_cache
     (id, total_unlocked, total_xp_earned, by_category, by_rarity, last_updated)
     VALUES (1, 11, 1100, ?, ?, ?)`,
    [
      JSON.stringify({ habits: 11 }),
      JSON.stringify({ common: 5, rare: 2, epic: 3, legendary: 1 }),
      NOW,
    ]
  );
};

const count = async (sql: string) =>
  (await getDatabase().getFirstAsync<{ n: number }>(sql))!.n;

const xpSnapshot = async () =>
  getDatabase().getAllAsync('SELECT id, amount, source_id FROM xp_transactions ORDER BY id');

beforeEach(async () => {
  const db = getDatabase();
  await db.execAsync(`
    DELETE FROM achievement_progress;
    DELETE FROM achievement_unlock_events;
    DELETE FROM achievement_stats_cache;
    DELETE FROM xp_transactions;
  `);
  await seedOldVersion();
});

describe('removeRetiredTrophies (E29b)', () => {
  it('deletes the retired trophies and their unlock events, keeps the rest', async () => {
    expect(await removeRetiredTrophies(getDatabase())).toBe(3);

    const ids = (
      await getDatabase().getAllAsync<{ achievement_id: string }>(
        'SELECT achievement_id FROM achievement_progress ORDER BY achievement_id'
      )
    ).map(r => r.achievement_id);
    expect(ids).toEqual([...KEPT].sort());
    expect(await count('SELECT COUNT(*) AS n FROM achievement_unlock_events')).toBe(KEPT.length);
    expect(await count('SELECT COUNT(*) AS n FROM achievement_stats_cache')).toBe(0);
  });

  it('never touches XP — trophy XP and collection bonuses stay', async () => {
    const before = await xpSnapshot();
    await removeRetiredTrophies(getDatabase());
    expect(await xpSnapshot()).toEqual(before);
  });

  it('can run again without harm', async () => {
    await removeRetiredTrophies(getDatabase());
    const progress = await getDatabase().getAllAsync('SELECT * FROM achievement_progress ORDER BY achievement_id');
    const events = await getDatabase().getAllAsync('SELECT * FROM achievement_unlock_events ORDER BY id');

    expect(await removeRetiredTrophies(getDatabase())).toBe(0);
    expect(await getDatabase().getAllAsync('SELECT * FROM achievement_progress ORDER BY achievement_id')).toEqual(progress);
    expect(await getDatabase().getAllAsync('SELECT * FROM achievement_unlock_events ORDER BY id')).toEqual(events);
  });

  it('runs on app start (database init)', async () => {
    // Re-run the real startup on the already-filled database.
    const filled = getDatabase();
    jest.spyOn(filled, 'closeAsync').mockResolvedValue(undefined);
    await closeDatabase();
    jest.spyOn(SQLite, 'openDatabaseAsync').mockResolvedValue(filled);
    try {
      await initializeDatabase();
    } finally {
      jest.restoreAllMocks();
    }

    expect(getDatabase()).toBe(filled);
    expect(
      await count(
        `SELECT COUNT(*) AS n FROM achievement_progress WHERE achievement_id IN (${RETIRED_TROPHY_IDS.map(id => `'${id}'`).join(', ')})`
      )
    ).toBe(0);
  });
});

describe('only trophies the catalog knows are counted', () => {
  // No cleanup here: a retired id is still stored (failed cleanup, or data
  // restored from an old backup). Nothing the app counts may include it.

  it('the unlocked list and the count skip retired ids', async () => {
    const user = await AchievementStorage.getUserAchievements();
    expect([...user.unlockedAchievements].sort()).toEqual([...KEPT].sort());
    expect(Object.keys(user.achievementProgress).sort()).toEqual([...KEPT].sort());
    expect(user.totalXPFromAchievements).toBe(KEPT.length * 100);
    expect(await AchievementIntegration.getAchievementsUnlockedCount('all_time')).toBe(KEPT.length);
  });

  it('rarity and category totals come from the catalog, not the stale cache', async () => {
    const user = await AchievementStorage.getUserAchievements();
    // 6 common + century-club and trophy-collector-basic, both rare since E29.
    expect(user.rarityCount).toEqual({
      [AchievementRarity.COMMON]: 6,
      [AchievementRarity.RARE]: 2,
      [AchievementRarity.EPIC]: 0,
      [AchievementRarity.LEGENDARY]: 0,
    });
    const categories = Object.values(user.categoryProgress).reduce((a, b) => a + b, 0);
    expect(categories).toBe(KEPT.length);
    expect(user.categoryProgress[AchievementCategory.MASTERY]).toBe(1); // trophy-collector-basic
  });

  it('unlock history skips retired ids', async () => {
    const events = await AchievementStorage.getUnlockEvents();
    expect(events.map(e => e.achievementId).sort()).toEqual([...KEPT].sort());
  });

  it('a trophy whose bar was raised stays unlocked (Trophy Collector at 8 of 15)', async () => {
    await removeRetiredTrophies(getDatabase());
    const user = await AchievementStorage.getUserAchievements();
    expect(user.unlockedAchievements).toContain('trophy-collector-basic');
  });
});
