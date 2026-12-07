/**
 * Where the onboarding ask card starts on screen (step 4), so the Habits list can
 * keep the habit to tick ABOVE it.
 *
 * Why it is needed: the card stands over the real list. On a small phone, with
 * large text, or on a restart from Settings (the new habit is appended after the
 * old ones) the habit's row would sit under the card — the user could not see or
 * tap the one thing the step asks for (found on the simulator, E21c).
 *
 * The card reports its window top; the list scrolls the habit into the free space
 * once and gets room at its end to do so. Import-free apart from React, the
 * reveal arithmetic is tested directly.
 */
import { useSyncExternalStore } from 'react';

let askTop: number | null = null;
const listeners = new Set<() => void>();

/** The ask card's top edge in window coordinates; null when no card is shown. */
export function setOnboardingAskTop(top: number | null): void {
  if (top === askTop) return;
  askTop = top;
  listeners.forEach(fn => fn());
}

export function useOnboardingAskTop(): number | null {
  return useSyncExternalStore(
    fn => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    () => askTop
  );
}

/** Air kept between the habit's row and the card (or the top of the screen). */
export const ASK_REVEAL_GAP = 16;

/**
 * How far to scroll (positive = down the list) so the row `cardY … cardY+cardHeight`
 * (window coordinates) sits between `viewTop` and the card's top. 0 = it is in
 * view already. A row taller than the free space is aligned to the top.
 */
export function askRevealScroll(
  cardY: number,
  cardHeight: number,
  askTopY: number,
  viewTop: number
): number {
  const room = askTopY - viewTop - 2 * ASK_REVEAL_GAP;
  if (cardHeight > room || cardY < viewTop + ASK_REVEAL_GAP) {
    return cardY - (viewTop + ASK_REVEAL_GAP);
  }
  const overlap = cardY + cardHeight + ASK_REVEAL_GAP - askTopY;
  return overlap > 0 ? overlap : 0;
}
