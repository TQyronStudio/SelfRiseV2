import AsyncStorage from '@react-native-async-storage/async-storage';
import { hasAchievement } from '@/src/contexts/TutorialContext';
import { TUTORIAL_STORAGE_KEYS } from '@/src/constants/tutorialStorageKeys';
import { ONBOARDING_TROPHIES } from '@/src/services/moments/trophyBatch';

/**
 * Onboarding trophies wait for the ending (migration E21, plan R-27,
 * technical-guides:Tutorial.md rule 3).
 *
 * Creating the first habit / goal / gratitude unlocks `first-habit` /
 * `first-goal` / `first-journal`. During onboarding no trophy window or note opens
 * (AchievementContext → routeTrophyBatch is silent); the ending shows them all at
 * once, as the peak of the flow. This module answers the one question the ending
 * needs: **which of them did THIS run earn?**
 *
 *   - First run            → none owned before → each one created here is new
 *   - Restart from Settings → already owned    → nothing to show again
 *   - Restart, never wrote a gratitude → `first-journal` is new, the others not
 *
 * The lesson of the gate this replaces still holds — it took two shipped bugs:
 *   1. `isTutorialRestarted()` was once used as the proxy for "is a trophy coming?".
 *      It answers a different question, so a first run where the unlock silently
 *      failed waited out a 10 s fallback and looked frozen.
 *   2. Shortening that fallback to 1.5 s hid the trophy completely.
 * So: ask the achievement STORE, before the entity exists (the unlock lands
 * ~100 ms after the create). And the ending asks the store again — a trophy is
 * shown only when it really unlocked, never because the code expected it.
 *
 * Nothing here waits for a window any more: onboarding never waits on a trophy.
 */

const KEY = TUTORIAL_STORAGE_KEYS.NEW_TROPHIES;

export interface OnboardingTrophyNote {
  /** After the create: remembers the trophy if it was not owned before. Never throws. */
  wait: () => Promise<void>;
}

// One write at a time: two notes in flight must not drop each other's id.
let writes: Promise<void> = Promise.resolve();

async function readIds(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return []; // corrupted → nothing remembered, never a crash
  }
}

function remember(id: string): Promise<void> {
  writes = writes.then(async () => {
    try {
      const ids = await readIds();
      if (!ids.includes(id)) await AsyncStorage.setItem(KEY, JSON.stringify([...ids, id]));
    } catch (error) {
      console.warn('[ONBOARDING] Could not remember a new trophy:', error);
    }
  });
  return writes;
}

/**
 * Call BEFORE creating the entity: the store is asked now, while the trophy
 * cannot have unlocked yet. On a failed read the trophy counts as owned — the
 * ending would rather leave a real trophy out than show one twice.
 */
export function armOnboardingTrophy(achievementId: string): OnboardingTrophyNote {
  const wasLocked = hasAchievement(achievementId)
    .then(owned => !owned)
    .catch(() => false);
  return {
    async wait() {
      if (await wasLocked) await remember(achievementId);
    },
  };
}

/**
 * The trophies this run earned, in catalogue order: remembered as new AND
 * really unlocked in the store now.
 */
export async function getOnboardingTrophies(): Promise<string[]> {
  await writes;
  const ids = await readIds();
  const owned = await Promise.all(
    ONBOARDING_TROPHIES.map(async id => ids.includes(id) && (await hasAchievement(id)))
  );
  return ONBOARDING_TROPHIES.filter((_, i) => owned[i]);
}

/**
 * What the ending shows. The unlock lands ~100 ms after the create, and the ending
 * can come straight after the last create (the gratitude, no habit to tick): a
 * trophy remembered as new but not unlocked YET is waited for, briefly. Past
 * `maxWaitMs` the ending shows what really unlocked — a failed unlock never holds
 * it and is never shown (rule 3: only what the store confirms).
 */
export async function settleOnboardingTrophies(maxWaitMs = 1500, stepMs = 250): Promise<string[]> {
  let waited = 0;
  for (;;) {
    const shown = await getOnboardingTrophies();
    const remembered = await readIds();
    const pending = ONBOARDING_TROPHIES.some(id => remembered.includes(id) && !shown.includes(id));
    if (!pending || waited >= maxWaitMs) return shown;
    await new Promise(resolve => setTimeout(resolve, stepMs));
    waited += stepMs;
  }
}

/** Start of a run (restart) and its end: the next run starts with nothing remembered. */
export async function clearOnboardingTrophies(): Promise<void> {
  await writes;
  try {
    await AsyncStorage.removeItem(KEY);
  } catch (error) {
    console.warn('[ONBOARDING] Could not clear the remembered trophies:', error);
  }
}
