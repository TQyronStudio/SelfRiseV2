import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { ONBOARDING_CHECK_SCREEN, useTutorial } from '@/src/contexts/TutorialContext';
import { useHabits } from '@/src/contexts/HabitsContext';
import { useDesign } from '@/src/contexts/ThemeContext';
import { HABIT_ICON_MAP, IoniconName } from '@/src/constants/habitIcons';
import { FirstCheckCard } from './FirstCheckCard';
import { WelcomeStep } from './WelcomeStep';
import { HabitStep } from './HabitStep';
import { GoalStep } from './GoalStep';
import { GratitudeStep } from './GratitudeStep';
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
 * E21b IN PROGRESS (2026-12-07): the check step and its ending are still the
 * previous FirstCheckCard / DayOneCelebration; the new ending (trophies at once,
 * the reminders question last) replaces them next. Until then the reminders
 * question is not asked during onboarding.
 */
export function OnboardingFlow() {
  const { state, actions, showOnboardingWelcome, isFirstLaunch, onboardingHabitId } = useTutorial();
  const { state: habitsState } = useHabits();
  const { c } = useDesign();
  const screen = state.onboardingScreen;
  const [nudged, setNudged] = useState(false);
  // What this run made (the habit is read from the store via its id, it survives a kill).
  const [goal, setGoal] = useState<DayState['goal']>(null);
  const [gratitude, setGratitude] = useState(false);

  useEffect(() => setNudged(false), [screen, showOnboardingWelcome]);

  // The check happens on the real Habits tab.
  useEffect(() => {
    if (screen === ONBOARDING_CHECK_SCREEN) router.navigate('/(tabs)/habits' as never);
  }, [screen]);

  const habit = onboardingHabitId
    ? habitsState.habits.find(h => h.id === onboardingHabitId) ?? null
    : null;
  const day: DayState = {
    habit: habit
      ? { icon: (HABIT_ICON_MAP[habit.icon] ?? 'ellipse-outline') as IoniconName, color: c.habit[habit.color] }
      : null,
    goal,
    gratitude,
    checked: false,
  };

  if (showOnboardingWelcome) {
    return (
      <View style={skyStyles.takeover} accessibilityViewIsModal>
        <Sky stage={0} />
        <WelcomeStep isFirstLaunch={isFirstLaunch} onContinue={actions.completeOnboardingWelcome} />
      </View>
    );
  }

  if (screen === null) return null;

  if (screen === ONBOARDING_CHECK_SCREEN) {
    return (
      <FirstCheckCard
        onboardingHabitId={onboardingHabitId}
        onDone={() => void actions.finishOnboarding(null)}
      />
    );
  }

  return (
    <View style={skyStyles.takeover} accessibilityViewIsModal>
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
          onSaved={() => {
            setGratitude(true);
            void actions.nextOnboardingScreen();
          }}
          onUnavailable={() => void actions.nextOnboardingScreen()}
        />
      )}
    </View>
  );
}
