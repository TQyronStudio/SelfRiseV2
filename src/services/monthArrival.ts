/**
 * The stone that arrives in the room "Your months": on the first visit after a finished month
 * its place is still dark, then it lights up. Once: the phone remembers the last one shown.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ShelfMonth } from './monthShelf';

const KEY = '@months_last_arrived';

/** The month whose stone arrives now, or null. `seen` = the last one that did. */
export function arrivingMonth(
  months: readonly ShelfMonth[],
  seen: string | null
): string | null {
  const newest = months.find(item => item.state === 'done')?.month;
  return newest && (seen === null || newest > seen) ? newest : null;
}

export async function lastArrived(): Promise<string | null> {
  return AsyncStorage.getItem(KEY);
}

export async function rememberArrived(month: string): Promise<void> {
  await AsyncStorage.setItem(KEY, month);
}
