/**
 * A light that lands owns the screen for a moment (technical-guides:Design-System.md): a new
 * entry's light in its place of the Journal's day, a goal's light at its notch. What it has lit
 * is seen first; only then "+N XP" comes out and its sparks fly. The page says until when, the
 * XP layer (XpDisplay) asks how long is left.
 *
 * One moment for all XP, not one for each gain: the sparks carry the ring's values from their
 * start, so they have to set off in the order in which the XP came.
 *
 * A module store without React; tested in __tests__/xpWait.test.ts.
 */

/** Nothing on a page takes longer. A clock set back meanwhile must not keep XP away. */
const AT_MOST_MS = 2000;

let until = 0;

/** `when` = the moment (Date.now()) by which what the light has lit was seen. */
export function holdXpUntil(when: number): void {
  until = Math.max(until, when);
}

/** How long XP still has to wait, in ms. 0 = it may fly. */
export function xpWait(now: number = Date.now()): number {
  const left = until - now;
  if (left > 0 && left <= AT_MOST_MS) return left;
  until = 0;
  return 0;
}
