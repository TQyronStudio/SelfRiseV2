/**
 * The goals that have just been finished: their cards stay where they are until the bar has
 * filled up and the window "Goal reached" stands over the page (technical-guides:Goals.md).
 * Without it the card jumped among the completed ones at the tap, and nobody saw the bar
 * reach its end.
 */
import { useEffect, useState } from 'react';
import { BAR_FIRST_MS } from '@/src/screens/goals/goalsPageLogic';
import { Goal, GoalStatus } from '@/src/types/goal';

const NONE: ReadonlySet<string> = new Set();
/** Until the window is there: the card moves behind it. */
export const FINISHING_MS = BAR_FIRST_MS + 350;

export function useFinishing(goals: readonly Goal[]): ReadonlySet<string> {
  const [seen, setSeen] = useState(goals);
  const [finishing, setFinishing] = useState(NONE);
  if (seen !== goals) {
    // While rendering, not in an effect: a single frame without the card would be a jump.
    setSeen(goals);
    const was = new Map(seen.map(goal => [goal.id, goal.status]));
    const now = goals
      .filter(
        goal =>
          goal.status === GoalStatus.COMPLETED &&
          (finishing.has(goal.id) || was.get(goal.id) === GoalStatus.ACTIVE)
      )
      .map(goal => goal.id);
    if (now.length !== finishing.size || now.some(id => !finishing.has(id)))
      setFinishing(now.length > 0 ? new Set(now) : NONE);
  }
  useEffect(() => {
    if (finishing.size === 0) return undefined;
    const id = setTimeout(() => setFinishing(NONE), FINISHING_MS);
    return () => clearTimeout(id);
  }, [finishing]);
  return finishing;
}
