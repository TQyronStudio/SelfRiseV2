// A trophy unlocks once, even when two checks reach it at the same moment.
//
// WHY (review of E29, 2026-12-13): when a trophy has no achievement_progress row
// yet, storeUnlockEvent inserts one with INSERT OR IGNORE — and returned true
// whether or not the row went in. Two overlapping checks (an action plus the
// Trophy Room's own check since E29d) both passed the pre-check, both got true,
// so the trophy paid its XP twice and celebrated twice.
// Runs against the real in-memory SQLite.

import { AchievementStorage } from '../achievementStorage';
import { CORE_ACHIEVEMENTS } from '../../constants/achievementCatalog';
import { XPSourceType } from '../../types/gamification';
import { getDatabase } from '../database/init';

const firstStar = CORE_ACHIEVEMENTS.find(a => a.id === 'first-star')!;

describe('storeUnlockEvent — one unlock per trophy', () => {
  beforeEach(async () => {
    const db = getDatabase();
    await db.runAsync('DELETE FROM achievement_progress');
    await db.runAsync('DELETE FROM achievement_unlock_events');
  });

  test('two simultaneous unlocks of a trophy with no row: exactly one wins', async () => {
    const results = await Promise.all([
      AchievementStorage.storeUnlockEvent(firstStar.id, firstStar, XPSourceType.JOURNAL_BONUS),
      AchievementStorage.storeUnlockEvent(firstStar.id, firstStar, XPSourceType.JOURNAL_BONUS),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);

    const db = getDatabase();
    const events = await db.getAllAsync('SELECT * FROM achievement_unlock_events WHERE achievement_id = ?', [firstStar.id]);
    expect(events).toHaveLength(1);
  });

  test('a second unlock later is refused too', async () => {
    expect(await AchievementStorage.storeUnlockEvent(firstStar.id, firstStar, XPSourceType.JOURNAL_BONUS)).toBe(true);
    expect(await AchievementStorage.storeUnlockEvent(firstStar.id, firstStar, XPSourceType.JOURNAL_BONUS)).toBe(false);
  });
});
