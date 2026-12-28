/**
 * The end of the intro: its crystal flies to the one in Home's arc and becomes it
 * (technical-guides:Tutorial.md, "Závěr"). Home's draws the same crystal at the same angle
 * and height, with the same turn and the same light, and never golden yet, so the change
 * from one to the other cannot be seen.
 *
 *  covered – the intro lies over Home: Home's crystal rests (nobody would see it);
 *  joining – the intro's crystal is on its way: Home's follows it, invisible; what the
 *            day really looks like plays after the landing;
 *  free    – everything else.
 *
 * No React here, so it can be tested (__tests__/crystalHandover.test.ts).
 */
import { makeMutable } from 'react-native-reanimated';
import type { Twin } from './crystalMotion';

export type HandoverPhase = 'free' | 'covered' | 'joining';
/** Home's crystal on the screen: the arc it hovers in, in window points. */
export interface CrystalSpot {
  cx: number;
  cy: number;
  radius: number;
}
type Measure = (done: (spot: CrystalSpot | null) => void) => void;

/** How the leading crystal is right now (crystalMotion.ts), written with every frame it draws. */
export const twinNow = makeMutable<Twin>({
  angle: 0.5,
  spin: 0,
  phase: 2.6,
  lift: 0,
  liftSpeed: 0,
  day: 0.5,
});
/** How much of Home's crystal is to be seen. */
export const homeShown = makeMutable(1);

let phase: HandoverPhase = 'free';
let measure: Measure | null = null;
let toTop: (() => void) | null = null;
const listeners = new Set<() => void>();

export const handover = {
  phase: (): HandoverPhase => phase,
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  set: (next: HandoverPhase): void => {
    if (phase === next) return;
    phase = next;
    // Whatever happened to the flight, Home is never left without its crystal.
    if (next === 'free') homeShown.value = 1;
    listeners.forEach(listener => listener());
  },
  /** Home's crystal says where it is; null when it is gone. */
  register: (next: Measure | null): void => {
    measure = next;
  },
  /** Home scrolls back to its crystal, without a movement. */
  registerPage: (next: (() => void) | null): void => {
    toTop = next;
  },
};

const LOOK_EVERY_MS = 60;

/**
 * Where Home's crystal stands, once it stands still. Home may only just be coming back from
 * behind another tab, and it may have been left scrolled (a restart from Settings): it is
 * brought to its top first, however little it was moved – the crystal would land behind the
 * page's top row. Null = it is not to be found in time: the intro then simply fades.
 *
 * Its patience is counted in looks, not on the clock: Home has to be drawn again first, and a
 * busy phone may stand still for a second over it. That is no reason to give up the flight.
 */
export function findHomeCrystal(
  patience: number,
  onScreen: (spot: CrystalSpot) => boolean
): Promise<CrystalSpot | null> {
  return new Promise(resolve => {
    let looks = Math.round(patience / LOOK_EVERY_MS);
    let last: CrystalSpot | null = null;
    let scrolled = false;
    let settled = false;
    let guard: ReturnType<typeof setTimeout> | undefined;
    const finish = (spot: CrystalSpot | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      resolve(spot);
    };
    const look = () => {
      if (settled) return;
      if (looks-- <= 0) return finish(null);
      // A measurement that never answers must not hold the end of the intro.
      clearTimeout(guard);
      guard = setTimeout(() => finish(null), patience);
      const again = () => setTimeout(look, LOOK_EVERY_MS);
      if (!measure) return void again();
      measure(spot => {
        const same =
          spot &&
          last &&
          Math.abs(spot.cx - last.cx) < 0.5 &&
          Math.abs(spot.cy - last.cy) < 0.5;
        if (spot && !scrolled) {
          // The page answers, so it is there: from now on it stands at its top.
          scrolled = true;
          toTop?.();
          return void again();
        }
        if (spot && same && onScreen(spot)) return finish(spot);
        last = spot;
        again();
      });
    };
    look();
  });
}
