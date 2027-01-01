import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ONBOARDING_CHECK_SCREEN, useTutorial } from '@/src/contexts/TutorialContext';
import { useHabits } from '@/src/contexts/HabitsContext';
import { useDesign } from '@/src/contexts/ThemeContext';
import { HABIT_ICON_MAP, IoniconName } from '@/src/constants/habitIcons';
import { FirstDayAnalytics } from '@/src/services/analytics';
import { handover } from '@/src/components/crystal/crystalHandover';
import { emitAppEvent } from '@/src/utils/appEvents';
import { OnboardingAsk } from './OnboardingAsk';
import { EndingMade, OnboardingEnding } from './OnboardingEnding';
import type { ScreenThreeEnding } from './firstCheckCopy';
import { WelcomeStep } from './WelcomeStep';
import { HabitStep } from './HabitStep';
import { GoalStep } from './GoalStep';
import { GratitudeStep } from './GratitudeStep';
import { goHome } from './goHome';
import { DayState } from './parts';
import { Sky, SkyStage, skyStyles } from './sky';

/**
 * The onboarding (E21, technical-guides:Tutorial.md): welcome → habit → goal →
 * gratitude on the sky, then the check over the real Habits list.
 *
 * NOT A <Modal>, on purpose (rule 1): a plain full-screen view over the navigator;
 * windows (layer 4) stay above it. The check step must NOT cover the app — the
 * user taps the real check of the habit they just made.
 *
 * Step 4: the ask card over the list → the ending (trophies at once, what the
 * user made) → the reminders question, last. Without a habit there is nothing to
 * tick: straight to the ending. "Finished" is written only by the reminders answer
 * (or "How it all works"), so a kill anywhere before it resumes on step 4.
 */
export function OnboardingFlow() {
  const {
    state,
    actions,
    showOnboardingWelcome,
    isFirstLaunch,
    onboardingHabitId,
    onboardingHabitResolved,
  } = useTutorial();
  const { state: habitsState } = useHabits();
  const { c } = useDesign();
  const screen = state.onboardingScreen;
  const [nudged, setNudged] = useState(false);
  // What this run made (the habit is read from the store via its id, it survives a kill).
  // Goal and words live only in this run's memory: after a kill the ending shows
  // the habit (stored) and the trophies (remembered), not these two.
  const [goal, setGoal] = useState<EndingMade['goal']>(null);
  const [gratitude, setGratitude] = useState<string | null>(null);
  const [ending, setEnding] = useState<ScreenThreeEnding | null>(null);
  const completedSent = useRef(false);
  // While the intro lies over Home, its crystal rests. Step 4 leaves the app open: whoever
  // goes to look at Home meanwhile has to find the crystal alive.
  const onHome = usePathname() === '/';
  const asking = screen === ONBOARDING_CHECK_SCREEN && ending === null;
  const covers = showOnboardingWelcome || (screen !== null && !(asking && onHome));
  useEffect(() => {
    handover.set(covers ? 'covered' : 'free');
    return () => handover.set('free');
  }, [covers]);

  useEffect(() => setNudged(false), [screen, showOnboardingWelcome]);

  // The check happens on the real Habits tab.
  useEffect(() => {
    if (screen === ONBOARDING_CHECK_SCREEN) router.navigate('/(tabs)/habits' as never);
  }, [screen]);

  const habit = onboardingHabitId
    ? habitsState.habits.find(h => h.id === onboardingHabitId) ?? null
    : null;
  const habitLook = habit
    ? { icon: (HABIT_ICON_MAP[habit.icon] ?? 'ellipse-outline') as IoniconName, color: c.habit[habit.color] }
    : null;
  const day: DayState = {
    habit: habitLook,
    goal: goal ? { icon: goal.icon, color: goal.color } : null,
    gratitude: gratitude !== null,
  };

  // Step 4 knows whether there is a habit to tick only once the remembered id is
  // read (after a kill) and the habits are loaded — never "no habit" by a race.
  const habitKnown =
    screen === ONBOARDING_CHECK_SCREEN && onboardingHabitResolved && !habitsState.isLoading;
  const noHabit = habitKnown && habit === null;

  const reachEnding = (reached: ScreenThreeEnding, method: 'check' | 'later' | 'no_habit') => {
    setEnding(current => current ?? reached);
    if (completedSent.current) return;
    completedSent.current = true;
    void FirstDayAnalytics.onboardingCompleted(method);
  };

  // No habit (skipped, or deleted meanwhile): nothing to tick — the ending at once.
  useEffect(() => {
    if (noHabit && ending === null) reachEnding('later', 'no_habit');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noHabit, ending]);

  // A new run (a restart from Settings) starts with nothing made.
  useEffect(() => {
    if (screen !== null) return;
    setGoal(null);
    setGratitude(null);
    setEnding(null);
    completedSent.current = false;
  }, [screen]);

  if (showOnboardingWelcome) {
    return (
      <View style={skyStyles.takeover} accessibilityViewIsModal>
        {/* The sky is dark in both themes: the clock and battery go white on it. */}
        <StatusBar style="light" />
        <Sky stage={0} />
        <WelcomeStep isFirstLaunch={isFirstLaunch} onContinue={actions.completeOnboardingWelcome} />
      </View>
    );
  }

  if (screen === null) return null;

  if (screen === ONBOARDING_CHECK_SCREEN) {
    if (ending !== null) {
      return (
        <OnboardingEnding
          ending={ending}
          made={{
            habit: habit && habitLook ? { name: habit.name, ...habitLook } : null,
            goal,
            gratitude,
          }}
          onFinish={actions.finishOnboarding}
          onLearnMore={wantsReminders =>
            // Reading the overview comes after onboarding: once the reminders are answered
            // it ends here and the page opens, with Home behind it.
            actions.finishOnboarding(wantsReminders, async () => {
              void FirstDayAnalytics.learnMoreOpened();
              // What the ending has shown does not fly into the badge again (useFarewell).
              emitAppEvent('introLeaving', undefined);
              goHome();
              router.push('/how-it-works' as never);
            })
          }
        />
      );
    }
    if (!habitKnown || habit === null) return null;
    return (
      <OnboardingAsk
        habitId={habit.id}
        habitName={habit.name}
        onEnding={reached => reachEnding(reached, reached === 'done' ? 'check' : 'later')}
      />
    );
  }

  return (
    <View style={skyStyles.takeover} accessibilityViewIsModal>
      <StatusBar style="light" />
      <Sky stage={screen as SkyStage} nudged={nudged} />
      {screen === 1 && (
        <HabitStep
          day={day}
          onPick={() => setNudged(true)}
          onSkip={() => void actions.skipOnboardingStep()}
          onCreated={() => void actions.nextOnboardingScreen()}
        />
      )}
      {screen === 2 && (
        <GoalStep
          day={day}
          onPick={() => setNudged(true)}
          onSkip={() => void actions.skipOnboardingStep()}
          onCreated={created => {
            setGoal(created);
            void actions.nextOnboardingScreen();
          }}
        />
      )}
      {screen === 3 && (
        <GratitudeStep
          day={day}
          onSkip={() => void actions.skipOnboardingStep()}
          onSaved={text => {
            setGratitude(text);
            void actions.nextOnboardingScreen();
          }}
          onUnavailable={() => void actions.nextOnboardingScreen()}
        />
      )}
    </View>
  );
}
