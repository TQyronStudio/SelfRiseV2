/**
 * The "entries today" line on the Home journal card.
 *
 * Up to the daily goal it counts toward it ("2 of 3 entries today"). Past the
 * goal the extra entries are bonuses, so they are named as such
 * ("3 of 3 + 10 bonus") — "13 of 3" read like a broken counter.
 */
type T = (key: string, options: { count: number; goal: number }) => string;

export function entriesTodayText(t: T, count: number, goal: number): string {
  if (count <= goal) {
    return t('home.journalCard.entriesToday', { count, goal });
  }
  return t('home.journalCard.entriesTodayBonus', { count: count - goal, goal });
}
