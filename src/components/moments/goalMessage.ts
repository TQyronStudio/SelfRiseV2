/**
 * Which of the five congratulations a finished goal gets: always the same one for the
 * same goal, spread evenly over goals. Counting the id's characters did not spread
 * them: ids are UUIDs, 36 long, so every goal ever got the second one.
 * Pure; tested in __tests__/goalMessage.test.ts.
 */
export const GOAL_MESSAGES = 5;

export function goalMessageNumber(goalId: string): number {
  let sum = 0;
  for (let i = 0; i < goalId.length; i++) sum = (sum * 31 + goalId.charCodeAt(i)) % 1_000_003;
  return 1 + (sum % GOAL_MESSAGES);
}
