/**
 * The day finished by a check made on the Habits page (technical-guides:Habits.md): the last
 * piece closes today's ring, and the sunrise comes just as it is whole.
 *
 * Its dawn lies over the upper part of the screen, which is where the ring is: started together,
 * the ring closed behind it and nobody saw it. Scrolled away (or with reduced motion, where it
 * is closed at once) there is nothing to wait for.
 */
import { RefObject, useCallback, useEffect, useRef } from 'react';
import type { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import {
  celebrateDay,
  dayTakenBack,
} from '@/src/components/moments/DayDoneSunrise';
import { finishedHere } from '@/src/screens/home/homeHeroLogic';
import { RING_CLOSED_MS } from './weekStripLogic';

export function useDayClose(
  /** Today's planned habits. */
  done: number,
  planned: number,
  week: RefObject<View | null>,
  /** What is visible of the page. */
  page: RefObject<View | null>
): /** Call it with every check of a planned habit made here. */
() => void {
  const still = useReducedMotion();
  // Hidden tabs are frozen (Home.md rule 3): a day finished on Home arrives here only on coming
  // back, and is not ours to celebrate.
  const prev = useRef<{ done: number; planned: number } | null>(null);
  const actedAt = useRef<number | null>(null);
  const acted = useCallback(() => {
    actedAt.current = Date.now();
  }, []);

  useEffect(() => {
    const here = finishedHere(
      prev.current,
      done,
      planned,
      actedAt.current,
      Date.now()
    );
    prev.current = { done, planned };
    if (!here) {
      if (done < planned) dayTakenBack('habits');
      return;
    }
    const closed = Date.now() + RING_CLOSED_MS;
    const comes = (ringSeen: boolean) =>
      void celebrateDay('habits', ringSeen ? closed : 0);
    if (still || !page.current || !week.current) {
      comes(false);
      return;
    }
    page.current.measureInWindow((_px, top) =>
      week.current?.measureInWindow((_x, y, _w, height) =>
        comes(y + height / 2 > top)
      )
    );
    // The day is followed, nothing else.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, planned]);

  return acted;
}
