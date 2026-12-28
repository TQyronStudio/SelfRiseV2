/**
 * One action, one chapter window (L-8). The same XP reaches the "new chapter"
 * moment twice: through its trophies (AchievementContext — the chapter window
 * then carries the trophies) and through the level-up event (XpAnimationContext —
 * the plain chapter window). Whoever comes FIRST claims the chapter; the other
 * steps back: late trophies show as ordinary trophies, a late level-up shows
 * nothing.
 *
 * A claim, not a one-way mark (release audit 7.1.0): the old mark was set by the
 * trophies and taken by the level-up. When the trophies came after the level-up's
 * wait, the chapter showed twice — and the mark stayed, so the NEXT real chapter
 * at that level was swallowed. A claim expires, so a later level-up to the same
 * level (after losing XP) shows its chapter again.
 */
import { tierOf } from '@/src/services/levels/levelsJourney';

export const CHAPTER_CLAIM_MS = 15_000;
/**
 * From the level-up to its window. The trophy batch collector (400 ms) decides first whether
 * it shows the chapter, and the sparks reach the badge first (1.3–1.6 s after the check,
 * XpDisplay): the window opens on its burst, instead of having it play unseen behind.
 */
export const CHAPTER_WAIT_MS = 1600;

const claims = new Map<number, number>();

/**
 * True when the caller may show the chapter that opens at `level` (the tier's
 * first level); false when the other path already showed it for this action.
 */
export function claimChapter(level: number, now: number = Date.now()): boolean {
  const at = claims.get(level);
  if (at !== undefined && now - at < CHAPTER_CLAIM_MS) return false;
  claims.set(level, now);
  return true;
}

/**
 * Has the window of the chapter this level belongs to been on its way or on the screen a
 * moment ago? Home's crystal then need not wait for it: with trophies the chapter's XP land
 * only after the window has closed.
 */
export function chapterShownLately(level: number, now: number = Date.now()): boolean {
  for (const [claimed, at] of claims) {
    if (now - at < CHAPTER_CLAIM_MS && tierOf(claimed) === tierOf(level)) return true;
  }
  return false;
}

/** Tests only. */
export function resetChapterClaims(): void {
  claims.clear();
}
