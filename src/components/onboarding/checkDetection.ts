/**
 * Deciding when the ask over the Habits list has served its purpose (step 4).
 *
 * The onboarding knows WHICH habit it created (TutorialContext
 * `onboardingHabitId`, stored for a resume after a kill), so it asks about that
 * habit alone. Not "did anything get ticked today?" — a restart from Settings in
 * the evening may already have ticks, and the moment the step exists for would be
 * gone before the user did anything. Without a known habit there is no ask at all
 * (OnboardingFlow goes straight to the ending), so no count-based fallback exists.
 * Import-free, so it is tested directly.
 */

export interface CompletionLike {
  date: string;
  completed: boolean;
}

/** A completion that also says which habit it belongs to. */
export interface HabitCompletionLike extends CompletionLike {
  habitId: string;
}

/**
 * Has THIS habit been ticked on `today`? It needs no baseline: that habit
 * was created minutes ago in this very run, so any tick on it is the user's
 * first. It also survives a force-quit: a habit ticked before the kill is
 * still ticked on resume, so the flow continues to the ending.
 */
export function isHabitCheckedOn(
  completions: HabitCompletionLike[],
  habitId: string,
  today: string
): boolean {
  return completions.some(c => c.habitId === habitId && c.date === today && c.completed);
}
