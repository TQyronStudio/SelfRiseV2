/**
 * The rules of Home's hero (migration E11b) — pure, so they are tested
 * (__tests__/homeHeroLogic.test.ts).
 *
 * Greeting: its own hours 5 / 12 / 18 (decision E11/1): morning 5–12, afternoon
 * 12–18, evening 18–5. There is no "good night" — at 1 a.m. the person is still
 * up, and "Good evening" is what people say then. The sky's colour keeps
 * following getDaypart() (four parts, design tokens); only the words differ.
 *
 * Encouragement: one sentence under the hero, always about TODAY'S PLAN only
 * (the same habits the "x/y" counts).
 */

export type GreetingKey = 'morning' | 'afternoon' | 'evening';

export function greetingKey(hour: number): GreetingKey {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'evening';
}

export type Encouragement =
  | { key: 'home.hero.nothingPlanned' }
  | { key: 'home.hero.encouragement.allDone' }
  | { key: 'home.hero.encouragement.freshStart' }
  | { key: 'home.hero.encouragement.remaining'; count: number };

/**
 * Is it already known what is planned for today? After a start the habits are read a
 * moment later than Home appears; "nothing planned" would be a lie until then, and it
 * stood there on every start (found 2026-12-28).
 */
export function planKnown(habits: number, isLoading: boolean): boolean {
  return habits > 0 || !isLoading;
}

/**
 * Nothing planned → the free-day sentence (no "all done" praise for nothing,
 * decision E11/2a); all done → praise; none yet → a fresh start; otherwise how
 * many are left.
 */
export function encouragementOf(planned: number, done: number): Encouragement {
  if (planned <= 0) return { key: 'home.hero.nothingPlanned' };
  const remaining = Math.max(0, planned - done);
  if (remaining === 0) return { key: 'home.hero.encouragement.allDone' };
  if (done <= 0) return { key: 'home.hero.encouragement.freshStart' };
  return { key: 'home.hero.encouragement.remaining', count: remaining };
}

/**
 * Everything the hero can come to say on this day, from nothing done to all of it: the
 * card keeps the room for the longest one, so a check never changes its height (P79).
 */
export function sentencesOf(planned: number): Encouragement[] {
  return Array.from({ length: Math.max(0, planned) + 1 }, (_, done) =>
    encouragementOf(planned, done)
  );
}

/**
 * The habits on the arc's markers: finished ones first, so the lit markers
 * (the sun has passed them) are exactly the done ones. Order inside each group
 * stays the user's.
 */
export function arcOrder<T>(habits: T[], isDone: (habit: T) => boolean): T[] {
  return [...habits.filter(isDone), ...habits.filter(h => !isDone(h))];
}

/**
 * Did this change finish the day? Only a step from "not all" to "all" within
 * the SAME plan — never on the first render, never when the habits arrive
 * (the plan jumps from 0/0 to 3/3 a moment after launch: someone who finished
 * earlier must not get a celebration for opening the app), never on an
 * uncheck, never on a day with nothing planned.
 */
export function finishedTheDay(
  prev: { done: number; planned: number } | null,
  done: number,
  planned: number
): boolean {
  return (
    prev !== null &&
    prev.planned === planned &&
    planned > 0 &&
    done >= planned &&
    prev.done < planned
  );
}

/**
 * How long after a check made ON Home a finished day still counts as Home's own (Z-1).
 * Covers the optimistic update (instant) with room for a slow phone, never a later
 * change made elsewhere.
 */
export const HOME_ACT_WINDOW_MS = 4000;

/**
 * Celebrate the finished day on Home only when a check made on Home finished it
 * (Z-1, Petr 2026-12-05). Hidden tabs are frozen (`freezeOnBlur`): a day finished
 * in the Habits tab reaches Home only when the user comes back — as a step from
 * "not all" to "all", like a finish — and must not be celebrated a second time.
 */
export function finishedHere(
  prev: { done: number; planned: number } | null,
  done: number,
  planned: number,
  actedAt: number | null,
  now: number
): boolean {
  return (
    finishedTheDay(prev, done, planned) &&
    actedAt !== null &&
    now >= actedAt &&
    now - actedAt <= HOME_ACT_WINDOW_MS
  );
}
