/**
 * The turn of a window of the queue (ModalQueueOutlet): it opens when nothing else of its tap
 * has the screen. The light lands and what it has lit is seen (xpWait), the finished day's
 * sunrise melts away, the XP of the window before it reach the badge (stage) — then the window.
 * The queue keeps its order, and the window's XP stay held, since it is in the queue all the time.
 *
 * Every window is asked about once. One that is open stays, whatever comes meanwhile.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import { xpWait } from '@/src/services/xpDisplay/xpWait';
import { SUNRISE_OVER_BY_MS } from './dayDoneLogic';
import { afterSunrise, badgeLeft, sunriseHolds, windowOpen } from './stage';

/** `opensItself`: it knows when its light has landed (momentOpening). */
const landing = (opensItself: boolean) =>
  Math.max(opensItself ? 0 : xpWait(), badgeLeft());

async function turnOf(opensItself: boolean): Promise<void> {
  // The window before it has closed in this very pass; the XP layer lets go of its XP at the end.
  await Promise.resolve();
  // Whatever got stuck: a window always comes.
  let left = SUNRISE_OVER_BY_MS;
  while (left > 0) {
    const since = Date.now();
    const light = landing(opensItself);
    if (light > 0) await new Promise(resolve => setTimeout(resolve, light));
    else if (sunriseHolds()) await afterSunrise(left);
    else return;
    // At least 1 ms, or a clock set back would keep it here.
    left -= Math.max(1, Date.now() - since);
  }
}

export function useWindowTurn(
  /** The head of the queue; null = nothing to open now. */
  id: string | null,
  opensItself: boolean
): boolean {
  const passed = useRef<string | null>(null);
  const [, comes] = useState(0);
  // One right after another is asked about below, once it is known whether XP fly.
  if (
    id !== null &&
    passed.current === null &&
    !sunriseHolds() &&
    landing(opensItself) === 0
  ) {
    passed.current = id;
  }
  const opens = id !== null && passed.current === id;

  useEffect(() => {
    if (id === null) passed.current = null;
    if (id === null || opens) return undefined;
    let here = true;
    void turnOf(opensItself).then(() => {
      if (!here) return;
      passed.current = id;
      comes(n => n + 1);
    });
    return () => {
      here = false;
    };
  }, [id, opens, opensItself]);

  useLayoutEffect(() => {
    // While it waited the user may have begun to write: the keys would stand over its button.
    if (opens) Keyboard.dismiss();
    windowOpen.set(opens);
    return () => windowOpen.set(false);
  }, [opens]);

  return opens;
}
