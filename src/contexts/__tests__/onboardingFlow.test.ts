/**
 * The onboarding's wiring, not its looks (E21: welcome → habit → goal →
 * gratitude → check → ending → reminders).
 *
 * What breaks silently here is state, not pixels:
 *   - `isActive` is what makes AdBanner hide ads and the Habits list pulse the
 *     onboarding habit's check on the check step. Forget to set it and both
 *     regress at once, with nothing visibly failing. (The trophy filter reads
 *     the storage flags, not this — Tutorial.md "Dvě různé pravdy".)
 *   - `CURRENT_STEP` is shared with the retired 25-step tutorial, so a saved
 *     value can be far out of range for the new flow.
 *
 * The assertions about `currentStepData` and `userInteractionBlocked` went with
 * the overlay they protected: they existed to prove the old coach-mark layer
 * stayed hidden, and that layer no longer exists.
 */
// The reducer is pure, but importing the context module pulls in the router and
// the i18n/achievement stack. Mock only what module-load needs — nothing here is
// used by the transitions under test.
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn() } }));

import {
  tutorialReducer,
  initialState,
  resolveOnboardingStartScreen,
  ONBOARDING_TOTAL_SCREENS,
  ONBOARDING_CHECK_SCREEN,
  nextOnboardingScreenOf,
  skippedStepOf,
  TutorialState,
} from '../TutorialContext';

const onboardingAt = (screen: 1 | 2 | 3 | 4): TutorialState =>
  tutorialReducer(initialState, { type: 'START_ONBOARDING', payload: { screen } });

describe('resolveOnboardingStartScreen', () => {
  it('keeps a saved screen that is in range', () => {
    expect(resolveOnboardingStartScreen(1)).toBe(1);
    expect(resolveOnboardingStartScreen(2)).toBe(2);
    expect(resolveOnboardingStartScreen(3)).toBe(3);
    expect(resolveOnboardingStartScreen(4)).toBe(4);
  });

  it("a '3' from the previous 3-screen version (the check) opens the gratitude — nothing lost", () => {
    expect(resolveOnboardingStartScreen(3)).toBe(3);
    expect(skippedStepOf(3)).toBe('gratitude');
    expect(nextOnboardingScreenOf(3)).toBe(ONBOARDING_CHECK_SCREEN);
  });

  it('restarts from screen 1 for a step left over from the 25-step tutorial', () => {
    // Upgrading mid-tutorial must not drop the user on the finish line having
    // created neither a habit nor a goal.
    expect(resolveOnboardingStartScreen(17)).toBe(1);
    expect(resolveOnboardingStartScreen(25)).toBe(1);
    expect(resolveOnboardingStartScreen(5)).toBe(1);
  });

  it('falls back to screen 1 for junk values', () => {
    expect(resolveOnboardingStartScreen(0)).toBe(1);
    expect(resolveOnboardingStartScreen(-3)).toBe(1);
    expect(resolveOnboardingStartScreen(NaN)).toBe(1);
    expect(resolveOnboardingStartScreen(2.7)).toBe(2);
  });
});

describe('START_ONBOARDING', () => {
  it('sets isActive so ads, achievement filtering and form relaxation keep working', () => {
    expect(onboardingAt(1).isActive).toBe(true);
  });

  it('opens on the screen it was asked for', () => {
    expect(onboardingAt(2).onboardingScreen).toBe(2);
    expect(ONBOARDING_TOTAL_SCREENS).toBe(4);
    expect(ONBOARDING_CHECK_SCREEN).toBe(4);
  });

  it('clears a previous completed/skipped verdict when restarted from Settings', () => {
    const finished = tutorialReducer(onboardingAt(4), { type: 'COMPLETE_TUTORIAL' });
    const restarted = tutorialReducer(finished, {
      type: 'START_ONBOARDING',
      payload: { screen: 1 },
    });
    expect(restarted.isCompleted).toBe(false);
    expect(restarted.isSkipped).toBe(false);
    expect(restarted.isActive).toBe(true);
  });
});

describe('advancing and leaving', () => {
  it('moves between screens', () => {
    const state = tutorialReducer(onboardingAt(1), {
      type: 'SET_ONBOARDING_SCREEN',
      payload: { screen: 2 },
    });
    expect(state.onboardingScreen).toBe(2);
  });

  it('steps go habit → goal → gratitude → check, and the check stays the last', () => {
    expect([1, 2, 3, 4].map(s => nextOnboardingScreenOf(s as 1 | 2 | 3 | 4))).toEqual([2, 3, 4, 4]);
  });

  it('"Skip" leaves one step: habit, goal, gratitude — the check step has none', () => {
    expect([1, 2, 3, 4].map(s => skippedStepOf(s as 1 | 2 | 3 | 4))).toEqual([
      'habit',
      'goal',
      'gratitude',
      null,
    ]);
  });

  it('completing tears down onboarding state', () => {
    const state = tutorialReducer(onboardingAt(4), { type: 'COMPLETE_TUTORIAL' });
    expect(state.isActive).toBe(false);
    expect(state.onboardingScreen).toBeNull();
    expect(state.isCompleted).toBe(true);
  });

  it('resetting clears the screen so no stale onboarding reappears', () => {
    const state = tutorialReducer(onboardingAt(2), { type: 'RESET_TUTORIAL' });
    expect(state.onboardingScreen).toBeNull();
    expect(state.isActive).toBe(false);
  });
});
