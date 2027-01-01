/**
 * The number in a moment's window is the XP that leaves from its button as it closes: all that
 * the one action brought, as it was really credited — a running 2×, the daily limits. The rules
 * alone know neither (the ⭐ window said "+25 XP" and 50 flew). The XP layer (XpDisplay) keeps
 * the books, the window asks once, as it opens. The same with the level of a new chapter.
 *
 * A module store without React; tested in __tests__/windowXp.test.ts.
 */
import { creditedXp, tierOf } from '@/src/services/levels/levelsJourney';
import type { HoldKind } from './xpLedger';

type Books = (kind: HoldKind, sourceId?: string) => number;

let books: Books | null = null;
let badge: (() => number) | null = null;

/** The XP layer is there, with its books and the level its badge shows; returns its leaving. */
export function keepWindowXp(read: Books, level?: () => number): () => void {
  books = read;
  badge = level ?? null;
  return () => {
    if (books !== read) return;
    books = null;
    badge = null;
  };
}

/** `byRules`: when nothing is held (the app was away meanwhile, the books start again). */
export function windowXp(
  kind: HoldKind,
  byRules: number,
  sourceId?: string
): number {
  return creditedXp(books?.(kind, sourceId), byRules);
}

/**
 * The level the window of a new chapter names: the badge's, which has just come to the chapter.
 * `given` when it has not: no badge on the page, the XP still wait for it.
 */
export function windowLevel(given: number): number {
  const shown = badge?.() ?? 0;
  return shown > 0 && tierOf(shown) === tierOf(given) ? shown : given;
}
