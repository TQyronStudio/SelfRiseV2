/**
 * Onboarding step 4 on the Habits list: the ask card stands over it (askArea.ts), and the
 * habit to tick is scrolled above the card once. A restart appends the new habit after the
 * old ones, and a small phone has little room.
 */
import { type RefObject, useEffect, useRef } from 'react';
import { type ScrollView, useWindowDimensions, type View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { askRevealScroll, useOnboardingAskTop } from './askArea';

/** The tab's entrance and the room under the list have been laid out by then. */
const LAID_OUT_MS = 450;
/** A row not measured yet is looked for again, never given up on at once. */
const LOOKS = 4;

/** @returns the room the list needs at its end, or the habit could not get above the card */
export function useAskReveal({
  asking,
  habitId,
  cards,
  list,
  frame,
}: {
  asking: boolean;
  /** The habit to tick; null = it is not on the list. */
  habitId: string | null;
  cards: RefObject<Map<string, View | null>>;
  list: RefObject<ScrollView | null>;
  frame: { getScrollY: () => number };
}): number {
  const askTop = useOnboardingAskTop();
  const { height: windowHeight } = useWindowDimensions();
  const { top: viewTop } = useSafeAreaInsets();
  const revealedFor = useRef<string | null>(null);
  useEffect(() => {
    // Without the card its room goes too and the list slides back: when the card returns
    // (the habits were read again), the habit has to be brought above it once more.
    if (!asking || askTop === null) revealedFor.current = null;
    if (!asking || askTop === null || habitId === null) return undefined;
    if (revealedFor.current === habitId) return undefined;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;
    const attempt = (left: number) => {
      timer = setTimeout(() => {
        const card = cards.current.get(habitId);
        const retry = () => {
          if (!cancelled && left > 1) attempt(left - 1);
        };
        if (!card) return retry();
        card.measureInWindow((_x, y, _w, height) => {
          if (cancelled) return;
          if (height <= 0) return retry();
          revealedFor.current = habitId;
          const delta = askRevealScroll(y, height, askTop, viewTop);
          if (delta !== 0) {
            list.current?.scrollTo({
              y: Math.max(0, frame.getScrollY() + delta),
              animated: true,
            });
          }
        });
      }, LAID_OUT_MS);
    };
    attempt(LOOKS);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [asking, askTop, habitId, viewTop, cards, list, frame]);
  return asking && askTop !== null ? Math.max(0, windowHeight - askTop) : 0;
}
