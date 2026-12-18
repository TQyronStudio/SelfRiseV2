/**
 * One action, one chapter window (L-8): the trophies and the level-up event of the
 * same XP both reach the chapter — the first claims it, the other steps back.
 */
import { CHAPTER_CLAIM_MS, claimChapter, resetChapterClaims } from '../chapterShown';

beforeEach(() => resetChapterClaims());

it('the first path claims the chapter, the second steps back — in either order', () => {
  expect(claimChapter(21, 1_000)).toBe(true); // trophies first…
  expect(claimChapter(21, 1_700)).toBe(false); // …the level-up shows nothing
  expect(claimChapter(41, 5_000)).toBe(true); // level-up first…
  expect(claimChapter(41, 5_900)).toBe(false); // …late trophies do not show it again
});

it('a later level-up to the same level (after losing XP) shows its chapter again', () => {
  expect(claimChapter(21, 0)).toBe(true);
  expect(claimChapter(21, CHAPTER_CLAIM_MS - 1)).toBe(false);
  expect(claimChapter(21, CHAPTER_CLAIM_MS)).toBe(true);
});

it('another chapter is not blocked', () => {
  expect(claimChapter(21, 0)).toBe(true);
  expect(claimChapter(41, 1)).toBe(true);
});
