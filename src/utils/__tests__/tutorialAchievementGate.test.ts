// Onboarding trophies wait for the ending — Regression Suite (E21, R-27)
//
// The ending shows the trophies THIS run earned. Two older bugs shaped the rules:
// guessing "is a trophy coming?" from the restart flag (a first run with a failed
// unlock looked frozen), and timing-based shortcuts (the trophy vanished). So the
// note asks the achievement store before the create, and the ending asks it again.
//
// These tests pin: a first run shows what it created, a restart does not show
// trophies again, a failed read never invents a trophy, and nothing ever waits.

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  armOnboardingTrophy,
  clearOnboardingTrophies,
  getOnboardingTrophies,
  settleOnboardingTrophies,
} from '../tutorialAchievementGate';
import { TUTORIAL_STORAGE_KEYS } from '@/src/constants/tutorialStorageKeys';

// The store, as the note and the ending see it.
const owned = new Set<string>();
const mockHasAchievement = jest.fn((id: string) => Promise.resolve(owned.has(id)));
jest.mock('@/src/contexts/TutorialContext', () => ({
  hasAchievement: (id: string) => mockHasAchievement(id),
}));

/** The create of the entity: the trophy unlocks in the store. */
const unlock = (id: string) => owned.add(id);

describe('onboarding trophies (ending)', () => {
  beforeEach(async () => {
    owned.clear();
    mockHasAchievement.mockClear();
    await AsyncStorage.clear();
  });

  it('FIRST RUN: every trophy this run unlocked is shown, in catalogue order', async () => {
    for (const id of ['first-goal', 'first-journal', 'first-habit']) {
      const note = armOnboardingTrophy(id);
      unlock(id);
      await note.wait();
    }
    expect(await getOnboardingTrophies()).toEqual(['first-habit', 'first-goal', 'first-journal']);
  });

  it('asks the store BEFORE the create — a trophy unlocking right after still counts as new', async () => {
    const note = armOnboardingTrophy('first-habit');
    unlock('first-habit'); // lands before wait() is even called
    await note.wait();
    expect(mockHasAchievement).toHaveBeenCalledWith('first-habit');
    expect(await getOnboardingTrophies()).toEqual(['first-habit']);
  });

  it('RESTART: trophies the user already owned are not shown again', async () => {
    owned.add('first-habit');
    owned.add('first-goal');
    for (const id of ['first-habit', 'first-goal']) {
      const note = armOnboardingTrophy(id);
      await note.wait();
    }
    expect(await getOnboardingTrophies()).toEqual([]);
  });

  it('RESTART: a trophy never earned before (first gratitude) is new', async () => {
    owned.add('first-habit');
    const habit = armOnboardingTrophy('first-habit');
    await habit.wait();
    const journal = armOnboardingTrophy('first-journal');
    unlock('first-journal');
    await journal.wait();
    expect(await getOnboardingTrophies()).toEqual(['first-journal']);
  });

  it('an unlock that never happened is not shown (no invented trophy)', async () => {
    const note = armOnboardingTrophy('first-goal');
    await note.wait(); // create done, but the store never unlocked it
    expect(await getOnboardingTrophies()).toEqual([]);
  });

  it('a failed store read counts as owned: never shown, wait() still resolves', async () => {
    mockHasAchievement.mockImplementationOnce(() => Promise.reject(new Error('disk')));
    const note = armOnboardingTrophy('first-habit');
    unlock('first-habit');
    await expect(note.wait()).resolves.toBeUndefined();
    expect(await getOnboardingTrophies()).toEqual([]);
  });

  it('survives an app kill: the remembered list lives in storage', async () => {
    const note = armOnboardingTrophy('first-habit');
    unlock('first-habit');
    await note.wait();
    expect(JSON.parse((await AsyncStorage.getItem(TUTORIAL_STORAGE_KEYS.NEW_TROPHIES))!)).toEqual([
      'first-habit',
    ]);
  });

  it('two notes in flight keep both ids', async () => {
    const a = armOnboardingTrophy('first-habit');
    const b = armOnboardingTrophy('first-goal');
    unlock('first-habit');
    unlock('first-goal');
    await Promise.all([a.wait(), b.wait()]);
    expect(await getOnboardingTrophies()).toEqual(['first-habit', 'first-goal']);
  });

  it('clear → the next run starts with nothing remembered', async () => {
    const note = armOnboardingTrophy('first-habit');
    unlock('first-habit');
    await note.wait();
    await clearOnboardingTrophies();
    expect(await getOnboardingTrophies()).toEqual([]);
  });

  it('a corrupted list is read as empty, never a crash', async () => {
    await AsyncStorage.setItem(TUTORIAL_STORAGE_KEYS.NEW_TROPHIES, '{nope');
    owned.add('first-habit');
    expect(await getOnboardingTrophies()).toEqual([]);
  });

  describe('the ending waits briefly for an unlock still on its way', () => {
    it('a trophy remembered but not unlocked yet is shown once it lands', async () => {
      const note = armOnboardingTrophy('first-journal');
      await note.wait(); // remembered as new; the store has not unlocked it yet
      setTimeout(() => unlock('first-journal'), 120);
      expect(await settleOnboardingTrophies(1000, 50)).toEqual(['first-journal']);
    });

    it('a failed unlock is not shown, and the wait has an end', async () => {
      const note = armOnboardingTrophy('first-goal');
      await note.wait(); // never unlocks
      const started = Date.now();
      expect(await settleOnboardingTrophies(200, 50)).toEqual([]);
      expect(Date.now() - started).toBeLessThan(1000);
    });

    it('nothing pending: answers at once, without a single pause', async () => {
      const note = armOnboardingTrophy('first-habit');
      unlock('first-habit');
      await note.wait();
      const started = Date.now();
      expect(await settleOnboardingTrophies(5000, 1000)).toEqual(['first-habit']);
      expect(Date.now() - started).toBeLessThan(500);
    });
  });
});
