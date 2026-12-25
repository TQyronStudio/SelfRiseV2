/**
 * The day finished on Home: its celebration and the gold of the crystal
 * (technical-guides:Home.md, rules 3 and 6).
 *
 * - Celebrated once, and only when a check made ON Home finished the day (finishedHere).
 * - Gold means "the day is done" and nothing else. The sunrise takes the eye, so the gold
 *   comes as it melts away; at once when no sunrise plays (it played today already, a window
 *   is open) or the day was finished elsewhere. A habit taken back meanwhile calls it off,
 *   the sunrise too.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { celebrateDay, dayTakenBack } from '@/src/components/moments/DayDoneSunrise';
import { SUNRISE_TIMELINE } from '@/src/components/moments/dayDoneLogic';
import { finishedHere } from '@/src/screens/home/homeHeroLogic';

export interface DayFinish {
  gold: boolean;
  /** Goes up with every day finished here: the arc's own flare. */
  celebrateKey: number;
  /** Call it with every check made on Home. */
  acted: () => void;
}

export function useDayFinish(done: number, planned: number, focused: boolean): DayFinish {
  const dayDone = planned > 0 && done >= planned;
  const [gold, setGold] = useState(dayDone);
  const [celebrateKey, setCelebrateKey] = useState(0);
  const prev = useRef<{ done: number; planned: number } | null>(null);
  // When the last check on Home was made: hidden tabs are frozen (Z-1), so a day
  // finished elsewhere arrives here only on coming back — not Home's to celebrate.
  const actedAt = useRef<number | null>(null);
  const acted = useCallback(() => {
    actedAt.current = Date.now();
  }, []);

  useEffect(() => {
    const here = finishedHere(prev.current, done, planned, actedAt.current, Date.now()) && focused;
    prev.current = { done, planned };
    if (!here) {
      if (!dayDone) dayTakenBack('habits');
      setGold(dayDone);
      return undefined;
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    let stillDone = true;
    // The haptic and the sunrise, once a day; the arc's flare is Home's own.
    void celebrateDay('habits').then(sunrise => {
      if (!stillDone) return;
      if (sunrise) timer = setTimeout(() => setGold(true), SUNRISE_TIMELINE.melt[0]);
      else setGold(true);
    });
    setCelebrateKey(k => k + 1);
    return () => {
      stillDone = false;
      if (timer) clearTimeout(timer);
    };
    // `focused` is read, not followed: coming back to Home is not a new finish.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, planned]);

  return { gold, celebrateKey, acted };
}
