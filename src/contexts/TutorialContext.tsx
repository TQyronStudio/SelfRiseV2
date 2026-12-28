import React, { createContext, useContext, useReducer, useEffect, useState, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AchievementStorage } from '@/src/services/achievementStorage';
import { router } from 'expo-router';
import { TUTORIAL_STORAGE_KEYS } from '../constants/tutorialStorageKeys';
import { awaitStartupComplete } from '@/src/services/startup';
import { FirstDayAnalytics } from '@/src/services/analytics';
import { clearOnboardingTrophies } from '@/src/utils/tutorialAchievementGate';

/**
 * Onboarding state (E21, technical-guides:Tutorial.md): a welcome with the
 * language and look preselected, then four steps — habit, goal, gratitude, the
 * first check — an ending that shows everything made and earned, and the
 * reminders question last. "Skip" leaves only the current step.
 *
 * This file used to be 1988 lines because it also drove a 25-step coach-mark
 * tour — step definitions, spotlight targets, per-field validation prompts, and
 * crash recovery for a state machine that could strand the user mid-tour. All of
 * that went with the tour (see technical-guides:Tutorial.md).
 *
 * The name "tutorial" survives in the storage keys and the exported helpers
 * because renaming them would be a silent, cross-module breakage: several files
 * read those exact key strings and nothing would fail loudly.
 */

// ---------------------------------------------------------------------------
// Onboarding screens
// ---------------------------------------------------------------------------

/** 1 = first habit, 2 = first goal, 3 = gratitude, 4 = first check → ending → reminders. */
export type OnboardingScreen = 1 | 2 | 3 | 4;
export const ONBOARDING_TOTAL_SCREENS = 4;
/** The step over the real Habits list: the onboarding habit's check pulses. */
export const ONBOARDING_CHECK_SCREEN: OnboardingScreen = 4;

/**
 * The step after `current`. The last step stays the last: onboarding ends only
 * through the reminders answer (finishOnboarding), so neither "next" nor "Skip"
 * can write COMPLETED by accident.
 */
export function nextOnboardingScreenOf(current: OnboardingScreen): OnboardingScreen {
  return current >= ONBOARDING_TOTAL_SCREENS ? current : ((current + 1) as OnboardingScreen);
}

/** What "Skip" leaves on `screen` (the funnel's `onb_step_skip`), or null where nothing can be skipped. */
export function skippedStepOf(screen: OnboardingScreen): 'habit' | 'goal' | 'gratitude' | null {
  return screen === 1 ? 'habit' : screen === 2 ? 'goal' : screen === 3 ? 'gratitude' : null;
}

/** What the welcome confirmed on "Let's go" — sent to the funnel, nothing else. */
export interface WelcomeChoice {
  language: 'en' | 'de' | 'es';
  theme: 'light' | 'dark' | 'system';
  languageChanged: boolean;
  themeChanged: boolean;
}

/**
 * Which screen to open when onboarding (re)starts.
 *
 * `CURRENT_STEP` is shared with the retired 25-step tutorial, where it counted
 * up to 25. A user who upgrades mid-tour therefore has a saved number that means
 * nothing here — treat anything out of range as "start from the beginning"
 * rather than clamping to the last step, which would drop them on the finish
 * line having created neither a habit nor a goal. (A '3' saved by the previous
 * 3-screen version meant the check; it now opens the gratitude, then the check —
 * nothing is lost.)
 */
export function resolveOnboardingStartScreen(savedStep: number): OnboardingScreen {
  if (!Number.isFinite(savedStep)) return 1;
  const step = Math.trunc(savedStep);
  if (step < 1 || step > ONBOARDING_TOTAL_SCREENS) return 1;
  return step as OnboardingScreen;
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

export interface TutorialState {
  /**
   * True while onboarding is on screen (React state): AdBanner hides ads, the
   * Habits list pulses the onboarding habit's check on the check step. The trophy
   * filter reads the STORAGE flags instead (isTutorialActive) — see Tutorial.md.
   */
  isActive: boolean;
  onboardingScreen: OnboardingScreen | null;
  isCompleted: boolean;
  isSkipped: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface TutorialContextType {
  state: TutorialState;
  /**
   * The welcome before step 1: language and look preselected, two quiet chips to
   * change them. Its own flag rather than a numbered step, so the day slots keep
   * telling the truth about the four tasks.
   */
  showOnboardingWelcome: boolean;
  /**
   * This welcome is the very first launch (not a Settings restart): it enters the
   * funnel and preselects the look from the phone when none was ever chosen.
   */
  isFirstLaunch: boolean;
  /**
   * The habit created on step 1 of THIS run (first launch or a Settings
   * restart). The check step names it, pulses only its check and waits for it.
   * `null` when the habit step was skipped — then there is no check step.
   */
  onboardingHabitId: string | null;
  /**
   * True once `onboardingHabitId` is known for this run (set on step 1, or read
   * back from storage after a kill — found or not). Until then the check step
   * must not decide "no habit" and jump to the ending.
   */
  onboardingHabitResolved: boolean;
  actions: {
    /** "Let's go" on the welcome: remembers the preferences and opens step 1. */
    completeOnboardingWelcome: (choice: WelcomeChoice) => Promise<void>;
    /** A step was done: on to the next one (stays on the last step). */
    nextOnboardingScreen: () => Promise<void>;
    /** "Skip" on steps 1–3: leaves only this step, the flow goes on. */
    skipOnboardingStep: () => Promise<void>;
    /** Step 1 → remember which habit this run created (persisted for resume). */
    setOnboardingHabit: (habitId: string) => Promise<void>;
    /**
     * The reminders answer — the very last step. Asks the OS (only now, over the
     * onboarding alone; rule 6), then writes COMPLETED. Never strands the user.
     */
    finishOnboarding: (wantsReminders: boolean | null, farewell?: () => Promise<void>) => Promise<void>;
    /** Settings → run onboarding again from the top. */
    restartTutorial: () => Promise<void>;
    /** Settings → clear leftover diagnostics from the retired tour. */
    clearCrashData: () => Promise<void>;
  };
}

type TutorialAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'START_ONBOARDING'; payload: { screen: OnboardingScreen } }
  | { type: 'SET_ONBOARDING_SCREEN'; payload: { screen: OnboardingScreen } }
  | { type: 'COMPLETE_TUTORIAL' }
  | { type: 'RESET_TUTORIAL' };

export const initialState: TutorialState = {
  isActive: false,
  onboardingScreen: null,
  isCompleted: false,
  isSkipped: false,
  isLoading: false,
  error: null,
};

// Exported so the transitions can be tested without mounting the provider, which
// needs AsyncStorage, the router and the startup gate.
export function tutorialReducer(state: TutorialState, action: TutorialAction): TutorialState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };

    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };

    case 'START_ONBOARDING':
      return {
        ...state,
        isActive: true,
        onboardingScreen: action.payload.screen,
        isCompleted: false,
        isSkipped: false,
        isLoading: false,
        error: null,
      };

    case 'SET_ONBOARDING_SCREEN':
      return { ...state, onboardingScreen: action.payload.screen };

    case 'COMPLETE_TUTORIAL':
      return { ...state, isActive: false, onboardingScreen: null, isCompleted: true };

    case 'RESET_TUTORIAL':
      return { ...initialState };

    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------

const COMPLETED_KEY = TUTORIAL_STORAGE_KEYS.COMPLETED;
const CURRENT_STEP_KEY = TUTORIAL_STORAGE_KEYS.CURRENT_STEP;
const SKIPPED_KEY = TUTORIAL_STORAGE_KEYS.SKIPPED;
const RESTARTED_KEY = TUTORIAL_STORAGE_KEYS.RESTARTED;
const PREFS_KEY = TUTORIAL_STORAGE_KEYS.PREFS_COMPLETED;
const HABIT_ID_KEY = TUTORIAL_STORAGE_KEYS.HABIT_ID;

/** Diagnostics written by the retired tour: cleared on request, never written. */
const LEGACY_DIAGNOSTIC_KEYS = [
  TUTORIAL_STORAGE_KEYS.SESSION,
  TUTORIAL_STORAGE_KEYS.SESSION_TIMESTAMP,
  TUTORIAL_STORAGE_KEYS.CRASH_LOG,
  TUTORIAL_STORAGE_KEYS.ERROR_COUNT,
  TUTORIAL_STORAGE_KEYS.RECOVERY_STATE,
];

const TutorialContext = createContext<TutorialContextType | undefined>(undefined);

interface TutorialProviderProps {
  children: ReactNode;
}

export function TutorialProvider({ children }: TutorialProviderProps) {
  const [state, dispatch] = useReducer(tutorialReducer, initialState);
  const [showOnboardingWelcome, setShowOnboardingWelcome] = useState(false);
  const [isFirstLaunch, setIsFirstLaunch] = useState(false);
  const [onboardingHabitId, setOnboardingHabitId] = useState<string | null>(null);
  const [onboardingHabitResolved, setOnboardingHabitResolved] = useState(false);

  const saveProgress = async (screen: number) => {
    try {
      await AsyncStorage.setItem(CURRENT_STEP_KEY, screen.toString());
    } catch (error) {
      console.warn('Failed to save onboarding progress:', error);
    }
  };

  // SKIPPED is no longer written (E21): every "Skip" leaves one step and the
  // flow always reaches the ending. A SKIPPED saved by an older version keeps
  // its meaning — shouldShowOnboarding / isTutorialActive still read it.
  const markCompleted = async () => {
    try {
      await AsyncStorage.setItem(COMPLETED_KEY, 'true');
      await AsyncStorage.removeItem(CURRENT_STEP_KEY);
      await AsyncStorage.removeItem(HABIT_ID_KEY);
    } catch (error) {
      console.warn('Failed to mark onboarding as completed:', error);
    }
    await clearOnboardingTrophies();
  };

  const shouldShowOnboarding = async (): Promise<boolean> => {
    try {
      const completed = await AsyncStorage.getItem(COMPLETED_KEY);
      const skipped = await AsyncStorage.getItem(SKIPPED_KEY);
      return completed !== 'true' && skipped !== 'true';
    } catch (error) {
      console.warn('Failed to check onboarding status:', error);
      return true; // show it rather than silently skipping a first run
    }
  };

  const getResumeStep = async (): Promise<number> => {
    try {
      const step = await AsyncStorage.getItem(CURRENT_STEP_KEY);
      return step ? parseInt(step, 10) : 1;
    } catch (error) {
      console.warn('Failed to read onboarding progress:', error);
      return 1;
    }
  };

  // -------------------------------------------------------------------------
  // Actions
  // -------------------------------------------------------------------------

  const startOnboardingAt = async (screen: OnboardingScreen): Promise<void> => {
    dispatch({ type: 'START_ONBOARDING', payload: { screen } });
    await saveProgress(screen);
  };

  const completeTutorial = async (): Promise<void> => {
    try {
      await AsyncStorage.removeItem(RESTARTED_KEY);
      dispatch({ type: 'COMPLETE_TUTORIAL' });
      setOnboardingHabitId(null);
      setOnboardingHabitResolved(false);
      await markCompleted();
    } catch (error) {
      console.warn('Failed to complete onboarding:', error);
    }
  };

  const skipOnboardingStep = async (): Promise<void> => {
    const step = skippedStepOf(state.onboardingScreen ?? 1);
    if (step === null) return;
    // Fire-and-forget: analytics must never delay or break the flow.
    void FirstDayAnalytics.stepSkipped(step);
    await nextOnboardingScreen();
  };

  const setOnboardingHabit = async (habitId: string): Promise<void> => {
    setOnboardingHabitId(habitId);
    setOnboardingHabitResolved(true);
    try {
      await AsyncStorage.setItem(HABIT_ID_KEY, habitId);
    } catch (error) {
      console.warn('Failed to remember the onboarding habit:', error);
    }
  };

  const nextOnboardingScreen = async (): Promise<void> => {
    const current = state.onboardingScreen ?? 1;
    const next = nextOnboardingScreenOf(current);
    if (next === current) return;
    dispatch({ type: 'SET_ONBOARDING_SCREEN', payload: { screen: next } });
    await saveProgress(next);
  };

  const completeOnboardingWelcome = async (choice: WelcomeChoice): Promise<void> => {
    // The welcome IS the preferences step now: language and look are applied the
    // moment a chip is tapped, so "Let's go" only remembers that it happened.
    try {
      await AsyncStorage.setItem(PREFS_KEY, 'true');
    } catch (error) {
      console.warn('Failed to remember the onboarding preferences:', error);
    }
    void FirstDayAnalytics.languageChosen(choice.language, choice.languageChanged);
    void FirstDayAnalytics.themeChosen(choice.theme, choice.themeChanged);
    void FirstDayAnalytics.welcomeDone();
    setShowOnboardingWelcome(false);
    setIsFirstLaunch(false);
    await startOnboardingAt(1);
  };

  /**
   * `null` = the question was not asked (e.g. "How it all works"): nothing sent. `farewell` =
   * the ending leaves the screen (its crystal flies to Home) while onboarding still runs: the
   * badge, the sparks and every window wait for it.
   */
  const finishOnboarding = async (
    wantsReminders: boolean | null,
    farewell?: () => Promise<void>
  ): Promise<void> => {
    let remindersOn = false;
    if (wantsReminders) {
      try {
        // Awaited: the OS prompt opens over the last onboarding step alone —
        // COMPLETED is not written yet, so no trophy or level window can open
        // meanwhile, and any other window would cover this step (rule 6).
        const { enableAllRemindersAfterOptIn } =
          require('@/src/services/notifications') as typeof import('@/src/services/notifications');
        remindersOn = await enableAllRemindersAfterOptIn();
      } catch (error) {
        console.warn('Failed to turn the reminders on:', error);
      }
    }
    if (wantsReminders !== null) {
      void FirstDayAnalytics.notificationsChosen(wantsReminders, remindersOn);
    }
    await farewell?.().catch(() => undefined);
    // Whatever the OS said, onboarding ends — never strand the user on a question.
    await completeTutorial();
  };

  const restartTutorial = async (): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });

      await AsyncStorage.removeItem(COMPLETED_KEY);
      await AsyncStorage.removeItem(CURRENT_STEP_KEY);
      await AsyncStorage.removeItem(SKIPPED_KEY);
      // A restart creates a new habit on step 1; forget the previous run's one,
      // and the trophies it remembered for its ending.
      await AsyncStorage.removeItem(HABIT_ID_KEY);
      setOnboardingHabitId(null);
      setOnboardingHabitResolved(false);
      await clearOnboardingTrophies();

      // Lets the Habit/Goal contexts know the first-habit/first-goal
      // achievements are already owned, so they do not re-celebrate.
      await AsyncStorage.setItem(RESTARTED_KEY, 'true');

      dispatch({ type: 'RESET_TUTORIAL' });

      router.push('/(tabs)' as any);
      await new Promise(resolve => setTimeout(resolve, 300));

      // Welcome included — a restart should feel like the real thing.
      setIsFirstLaunch(false);
      setShowOnboardingWelcome(true);
    } catch (error) {
      console.warn('Failed to restart onboarding:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to restart onboarding' });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const clearCrashData = async (): Promise<void> => {
    try {
      await Promise.all(LEGACY_DIAGNOSTIC_KEYS.map(key => AsyncStorage.removeItem(key)));
    } catch (error) {
      console.warn('Failed to clear onboarding diagnostics:', error);
    }
  };

  // Resuming after the app was killed: the habit was remembered in storage on
  // step 1, React state starts empty. Read on every later step (the slots show it).
  useEffect(() => {
    if (state.onboardingScreen === null || state.onboardingScreen < 2) return;
    if (onboardingHabitResolved) return;
    let cancelled = false;
    AsyncStorage.getItem(HABIT_ID_KEY)
      .then(id => {
        if (cancelled) return;
        if (id) setOnboardingHabitId(id);
        setOnboardingHabitResolved(true);
      })
      .catch(error => {
        console.warn('Failed to read the onboarding habit:', error);
        // Unknown = no habit: the ending without one is honest, a dead wait is not.
        if (!cancelled) setOnboardingHabitResolved(true);
      });
    return () => {
      cancelled = true;
    };
  }, [state.onboardingScreen, onboardingHabitResolved]);

  // -------------------------------------------------------------------------
  // Auto-start on first launch
  // -------------------------------------------------------------------------

  useEffect(() => {
    const autoStart = async () => {
      try {
        if (!(await shouldShowOnboarding())) return;

        // Make sure we are on the home screen before anything appears.
        router.push('/(tabs)' as any);
        await new Promise(resolve => setTimeout(resolve, 300));

        const resumeStep = await getResumeStep();
        if (resumeStep > 1) {
          // Interrupted onboarding — resume where the user left off, and do NOT
          // show the welcome again; they have already read it.
          const screen = resolveOnboardingStartScreen(resumeStep);
          console.log(`🎓 [ONBOARDING] Resuming from screen ${screen} (saved step ${resumeStep})`);
          dispatch({ type: 'RESET_TUTORIAL' });
          await startOnboardingAt(screen);
          return;
        }

        const prefsCompleted = await AsyncStorage.getItem(PREFS_KEY);
        if (prefsCompleted !== 'true') {
          console.log('🎓 [ONBOARDING] First launch — showing the welcome');
          // The single entry point into the first-day funnel: only a first
          // launch gets here, so updating users never enter it.
          void FirstDayAnalytics.onboardingStarted();
          dispatch({ type: 'RESET_TUTORIAL' });
          setIsFirstLaunch(true);
          setShowOnboardingWelcome(true);
          return;
        }

        console.log('🎓 [ONBOARDING] Showing welcome');
        dispatch({ type: 'RESET_TUTORIAL' });
        setShowOnboardingWelcome(true);
      } catch (error) {
        console.warn('Failed to auto-start onboarding:', error);
      }
    };

    // Gate behind the first-launch native modals (ATT + ad consent). Presenting
    // an RN modal while a native one is still up freezes iOS — that was the
    // fresh-install freeze. awaitStartupComplete resolves once the whole startup
    // sequence is done (near-instant on later launches, where nothing shows).
    let cancelled = false;
    const run = async () => {
      await awaitStartupComplete();
      if (cancelled) return;
      await autoStart();
    };
    // Small delay so contexts and navigation finish initializing first.
    const timer = setTimeout(run, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <TutorialContext.Provider
      value={{
        state,
        showOnboardingWelcome,
        isFirstLaunch,
        onboardingHabitId,
        onboardingHabitResolved,
        actions: {
          completeOnboardingWelcome,
          nextOnboardingScreen,
          skipOnboardingStep,
          setOnboardingHabit,
          finishOnboarding,
          restartTutorial,
          clearCrashData,
        },
      }}
    >
      {children}
    </TutorialContext.Provider>
  );
}

export function useTutorial(): TutorialContextType {
  const context = useContext(TutorialContext);
  if (context === undefined) {
    throw new Error('useTutorial must be used within a TutorialProvider');
  }
  return context;
}

// ---------------------------------------------------------------------------
// Helpers read from OUTSIDE React (other contexts, the trophy gate)
// ---------------------------------------------------------------------------

/**
 * Reads the STORAGE FLAGS, not React state — AchievementContext calls this from
 * outside the tree to decide whether to suppress a celebration. It therefore
 * survives on the same flags onboarding writes; change how those are written and
 * the trophy filter breaks without anyone having touched it.
 */
export async function isTutorialActive(): Promise<boolean> {
  try {
    const completed = await AsyncStorage.getItem(COMPLETED_KEY);
    const skipped = await AsyncStorage.getItem(SKIPPED_KEY);
    return completed !== 'true' && skipped !== 'true';
  } catch (error) {
    console.error('Error checking onboarding active status:', error);
    return false;
  }
}

/** True when onboarding was restarted from Settings (achievements already owned). */
export async function isTutorialRestarted(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(RESTARTED_KEY)) === 'true';
  } catch (error) {
    console.error('Error checking onboarding restart status:', error);
    return false;
  }
}

/** Used by the trophy gate to tell "will a celebration appear?" before creating. */
export async function hasAchievement(achievementId: string): Promise<boolean> {
  try {
    const userAchievements = await AchievementStorage.getUserAchievements();
    return userAchievements.unlockedAchievements.includes(achievementId);
  } catch (error) {
    console.error(`Error checking achievement ${achievementId}:`, error);
    return false;
  }
}
