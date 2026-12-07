/**
 * D-13 (2026-12-07): a warm-up challenge stays a warm-up after it is read back.
 *
 * The row mapping hard-coded generationReason: 'scheduled', so every challenge
 * read from SQLite lost its warm-up mark: the card had no warm-up title, a
 * finished warm-up was rated like a full challenge, and the month-end closure
 * would have applied the full star rules to it. The reason now rides in the
 * stored context; rows saved before that are known by the warm-up's fixed reward.
 * Runs against the real in-memory SQLite.
 */
import { sqliteChallengeStorage, storedGenerationReason } from '../SQLiteChallengeStorage';
import { getDatabase } from '../../database/init';
import { AchievementCategory, MonthlyChallenge } from '../../../types/gamification';
import { WARM_UP_BASE_XP } from '../../../constants/gamification';

function challenge(
  id: string,
  generationReason: MonthlyChallenge['generationReason'],
  baseXPReward: number,
  starLevel: 1 | 2 | 3 | 4 | 5
): MonthlyChallenge {
  return {
    id,
    title: 'Consistency Master',
    description: '',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    baseXPReward,
    starLevel,
    category: AchievementCategory.HABITS,
    requirements: [
      {
        type: 'habits',
        description: '',
        trackingKey: 'scheduled_habit_completions',
        target: 20,
        baselineValue: 0,
        scalingMultiplier: 1,
        progressMilestones: [0.25, 0.5, 0.75],
      },
    ],
    userBaselineSnapshot: {
      month: '2026-12',
      analysisStartDate: '2026-12-01',
      analysisEndDate: '2026-12-31',
      dataQuality: 'minimal',
      totalActiveDays: 0,
    },
    scalingFormula: 'test',
    isActive: true,
    generationReason,
    categoryRotation: [],
    templateId: 'habits_consistency_master',
    createdAt: new Date(),
    updatedAt: new Date(),
  } as MonthlyChallenge;
}

beforeEach(async () => {
  const db = getDatabase();
  await db.runAsync('DELETE FROM challenge_requirements');
  await db.runAsync('DELETE FROM monthly_challenges');
});

test('a warm-up challenge is read back as a warm-up', async () => {
  await sqliteChallengeStorage.saveActiveChallenge(challenge('warm', 'warm_up', WARM_UP_BASE_XP, 1));
  const read = await sqliteChallengeStorage.getChallengeById('warm');
  expect(read?.generationReason).toBe('warm_up');
});

test('a full challenge is read back as scheduled', async () => {
  await sqliteChallengeStorage.saveActiveChallenge(challenge('full', 'scheduled', 5000, 1));
  const read = await sqliteChallengeStorage.getChallengeById('full');
  expect(read?.generationReason).toBe('scheduled');
});

test('the reason itself is stored, not only guessed from the reward', async () => {
  await sqliteChallengeStorage.saveActiveChallenge(challenge('retry', 'retry', 5000, 2));
  const read = await sqliteChallengeStorage.getChallengeById('retry');
  expect(read?.generationReason).toBe('retry');
});

test('the active list keeps the mark too (what the month-end closure reads)', async () => {
  await sqliteChallengeStorage.saveActiveChallenge(challenge('warm', 'warm_up', WARM_UP_BASE_XP, 1));
  const [read] = await sqliteChallengeStorage.getActiveChallenges();
  expect(read?.generationReason).toBe('warm_up');
});

describe('rows stored before the reason was kept', () => {
  test('an old warm-up row (no reason in its context) reads back as a warm-up', async () => {
    await sqliteChallengeStorage.saveActiveChallenge(challenge('old_warm', 'warm_up', WARM_UP_BASE_XP, 1));
    await sqliteChallengeStorage.saveActiveChallenge(challenge('old_full', 'warm_up', 5000, 1));
    const db = getDatabase();
    await db.runAsync(`UPDATE monthly_challenges SET generation_context = '{"dataQuality":"minimal"}' WHERE id = 'old_warm'`);
    await db.runAsync(`UPDATE monthly_challenges SET generation_context = NULL WHERE id = 'old_full'`);

    expect((await sqliteChallengeStorage.getChallengeById('old_warm'))?.generationReason).toBe('warm_up');
    expect((await sqliteChallengeStorage.getChallengeById('old_full'))?.generationReason).toBe('scheduled');
  });

  test("a warm-up is known by its fixed reward and 1 star", () => {
    expect(storedGenerationReason({}, { base_xp_reward: WARM_UP_BASE_XP, star_level: 1 })).toBe('warm_up');
  });

  test('a full challenge (5000 XP and up) stays scheduled', () => {
    expect(storedGenerationReason({}, { base_xp_reward: 5000, star_level: 1 })).toBe('scheduled');
    expect(storedGenerationReason({}, { base_xp_reward: WARM_UP_BASE_XP, star_level: 2 })).toBe('scheduled');
  });

  test('a stored reason always wins', () => {
    expect(
      storedGenerationReason({ generationReason: 'scheduled' }, { base_xp_reward: WARM_UP_BASE_XP, star_level: 1 })
    ).toBe('scheduled');
  });
});
