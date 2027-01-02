/**
 * What the shelf "Your months" reads (getMonths): every month with its challenge and how it
 * ended. The share and the XP count only from a history row written at the month's end; the
 * one from the day the challenge was made says 0 %. Runs against the real in-memory SQLite.
 */
import { sqliteChallengeStorage } from '../SQLiteChallengeStorage';
import { getDatabase } from '../../database/init';
import {
  AchievementCategory,
  MonthlyChallenge,
} from '../../../types/gamification';

/** A stored challenge of one month, and the row its month-end leaves in the history. */
async function stored(
  month: string,
  end?: { status: string; progress: number; xpAwarded: number }
) {
  const challenge = {
    id: month,
    title: 'Consistency Master',
    description: '',
    startDate: `${month}-01`,
    endDate: `${month}-28`,
    baseXPReward: 1125,
    starLevel: 3,
    category: AchievementCategory.HABITS,
    requirements: [],
    userBaselineSnapshot: { month, dataQuality: 'minimal', totalActiveDays: 0 },
    isActive: true,
    generationReason: 'scheduled',
    templateId: 'habits_consistency_master',
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as MonthlyChallenge;
  await sqliteChallengeStorage.saveActiveChallenge(challenge);
  // The row written when the challenge is made: 'active', 0 %.
  await sqliteChallengeStorage.archiveChallenge(challenge);
  if (!end) return;
  await sqliteChallengeStorage.updateChallengeStatus(month, end.status);
  await sqliteChallengeStorage.archiveChallenge({
    ...challenge,
    ...end,
  } as MonthlyChallenge);
}

beforeEach(async () => {
  const db = getDatabase();
  await db.runAsync('DELETE FROM challenge_history');
  await db.runAsync('DELETE FROM challenge_requirements');
  await db.runAsync('DELETE FROM monthly_challenges');
});

test('tells how each month ended, the newest first', async () => {
  await stored('2026-10', {
    status: 'completed',
    progress: 100,
    xpAwarded: 1181,
  });
  await stored('2026-12');
  await stored('2026-11', { status: 'failed', progress: 74, xpAwarded: 0 });

  const months = await sqliteChallengeStorage.getMonths();
  expect(
    months.map(({ month, status, reached, xp }) => ({
      month,
      status,
      reached,
      xp,
    }))
  ).toEqual([
    { month: '2026-12', status: 'active', reached: null, xp: null },
    { month: '2026-11', status: 'failed', reached: 74, xp: null },
    { month: '2026-10', status: 'completed', reached: 100, xp: 1181 },
  ]);
  expect(months[2]!.challenge).toMatchObject({
    starLevel: 3,
    startDate: '2026-10-01',
    templateId: 'habits_consistency_master',
  });
});

test('a month closed by an old version says nothing it does not know', async () => {
  await stored('2026-05');
  await sqliteChallengeStorage.updateChallengeStatus('2026-05', 'failed');
  await stored('2026-04');
  await sqliteChallengeStorage.updateChallengeStatus('2026-04', 'completed');
  await getDatabase().runAsync(
    "DELETE FROM challenge_history WHERE month = '2026-04'"
  );

  const months = await sqliteChallengeStorage.getMonths();
  expect(
    months.map(({ status, reached, xp }) => ({ status, reached, xp }))
  ).toEqual([
    { status: 'failed', reached: null, xp: null },
    { status: 'completed', reached: null, xp: null },
  ]);
});

test('keeps every month there ever was: the room shows all the years', async () => {
  const all = Array.from(
    { length: 72 },
    (_, i) =>
      `${2021 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`
  );
  for (const month of all) await stored(month);
  const months = await sqliteChallengeStorage.getMonths();
  expect(months.map(({ month }) => month)).toEqual(all.reverse());
});
