/**
 * Creates the user's first habit / goal / gratitude and remembers whether that
 * earned an onboarding trophy, so the ending can show it (Tutorial.md rule 3:
 * trophies wait for the ending — no window opens during onboarding).
 *
 * The ordering is the whole point, and it is not obvious:
 *
 *   1. ARM  — before anything exists: asks the achievement store whether the
 *             trophy is already owned. The unlock lands ~100 ms after the create,
 *             so asking afterwards would see it owned and drop it.
 *   2. CREATE
 *   3. WAIT — remembers the trophy as new if it was not owned. Never waits for a
 *             window (there is none during onboarding).
 *
 * Getting the old version of this wrong bit the project twice (history in
 * src/utils/tutorialAchievementGate.ts). Keeping the sequence in one tested
 * function means the three steps cannot each rediscover it.
 */
export interface TrophyGate {
  wait: () => Promise<void>;
}

export interface CreateWithTrophyGateOptions<T> {
  /** Must start its store query synchronously — called before `create`. */
  arm: () => TrophyGate;
  create: () => Promise<T>;
}

export async function createWithTrophyGate<T>({
  arm,
  create,
}: CreateWithTrophyGateOptions<T>): Promise<T> {
  const gate = arm();
  const result = await create();
  await gate.wait();
  return result;
}
