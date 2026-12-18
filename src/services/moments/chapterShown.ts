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
export const CHAPTER_CLAIM_MS = 15_000;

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

/** Tests only. */
export function resetChapterClaims(): void {
  claims.clear();
}
