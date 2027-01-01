/**
 * The time of the circle in the window "Goal reached" (GoalRing.tsx,
 * technical-guides:Goals.md): a light runs once round, through the notches of 25, 50 and
 * 75 %, and closes it. All of it in ms of ONE clock that starts with the window. No React
 * here; the tests are in __tests__/goalRing.test.tsx.
 */
import { lastNote } from '@/src/constants/feel';
import { LIGHT_PULL } from '@/src/screens/goals/goalsPageLogic';

/** The window springs in first. */
export const RING_STARTS_MS = 260;
/** The light is back where it set off: the circle is whole. */
export const RING_CLOSES_MS = 1180;
/** Everything it has lit has settled, and the reward has rolled up. */
export const RING_SCENE_MS = RING_CLOSES_MS + 1000;
/** The window's sound starts so much earlier that its last note meets the closing. */
export const RING_FEEL_MS = RING_CLOSES_MS - lastNote('complete');
/** The reward comes once the circle has had its moment, and rolls up. */
export const RING_REWARD_MS = RING_CLOSES_MS + 160;

/** When the light passes this share of the circle. It gathers speed as on the goal's bar. */
export function ringPassesAt(share: number): number {
  return (
    RING_STARTS_MS +
    (RING_CLOSES_MS - RING_STARTS_MS) * Math.pow(share, 1 / LIGHT_PULL)
  );
}

const STEPS = 24;

/**
 * The turn that follows the light, for an interpolation: `of` says how far something is
 * turned when the light has gone so many degrees. Even in the way, not in time, so that the
 * bottom of the circle — where one half hands over to the other — is hit exactly.
 */
export function ringTurn(of: (degrees: number) => number): {
  inputRange: number[];
  outputRange: string[];
} {
  const shares = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);
  return {
    inputRange: shares.map(ringPassesAt),
    outputRange: shares.map(share => `${of(share * 360)}deg`),
  };
}
