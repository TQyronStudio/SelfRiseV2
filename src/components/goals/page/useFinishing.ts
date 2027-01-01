/**
 * The goals that have just been finished, each as it was before the log that finished it:
 * nothing but the bar and its number moves until the bar is full and the window "Goal reached"
 * stands over the page (technical-guides:Goals.md). Without it the card jumped among the
 * completed ones at the tap, the deadlines above it folded up, and nobody saw the bar reach
 * its end.
 */
import { useEffect, useState } from 'react';
import { BAR_FIRST_MS } from '@/src/screens/goals/goalsPageLogic';
import { Goal, GoalStatus } from '@/src/types/goal';
import { fractionOf } from '@/src/utils/goalCalculations';

const NONE: ReadonlyMap<string, Goal> = new Map();
/** Until the window is there: the card moves behind it. */
export const FINISHING_MS = BAR_FIRST_MS + 350;

/** At the end of its bar: stored as completed, or logged that far a moment ago (shown ahead). */
const isReached = (goal: Goal) =>
  goal.status === GoalStatus.COMPLETED || fractionOf(goal) >= 1;

export function useFinishing(
  goals: readonly Goal[]
): ReadonlyMap<string, Goal> {
  const [seen, setSeen] = useState(goals);
  const [finishing, setFinishing] = useState(NONE);
  if (seen !== goals) {
    // While rendering, not in an effect: a single frame without the card would be a jump.
    setSeen(goals);
    const was = new Map(seen.map(goal => [goal.id, goal]));
    const now = new Map<string, Goal>();
    for (const goal of goals) {
      const before = finishing.get(goal.id) ?? was.get(goal.id);
      if (isReached(goal) && before && !isReached(before))
        now.set(goal.id, before);
    }
    const same =
      now.size === finishing.size &&
      [...now.keys()].every(id => finishing.has(id));
    if (!same) setFinishing(now.size > 0 ? now : NONE);
  }
  // Its window comes once the goal is stored as completed, however long that takes.
  const waiting = goals.some(
    goal => finishing.has(goal.id) && goal.status !== GoalStatus.COMPLETED
  );
  useEffect(() => {
    if (finishing.size === 0 || waiting) return undefined;
    const id = setTimeout(() => setFinishing(NONE), FINISHING_MS);
    return () => clearTimeout(id);
  }, [finishing, waiting]);
  return finishing;
}
