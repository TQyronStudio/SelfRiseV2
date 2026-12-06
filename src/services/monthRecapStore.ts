/**
 * The month that ended unfinished, kept until its window is shown (E18).
 *
 * The month-end closure runs during app start (MonthlyChallengeLifecycleManager),
 * possibly before any screen listens — an event alone could be lost, and the
 * user would never hear how their month went. So the closure saves the recap
 * here and also emits `monthly_challenge_failed`; the moments layer shows it
 * from whichever comes first and takes it out. Replaces the old
 * `pending_star_demotion` (the lost star is told in the same window now).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MonthlyChallengeFailureResult } from '../types/gamification';

export const MONTH_RECAP_KEY = 'pending_month_recap';
/** Written by the old app (a demoted star shown on the next open) — retired in E18. */
export const OLD_PENDING_DEMOTION_KEY = 'pending_star_demotion';

export async function saveMonthRecap(recap: MonthlyChallengeFailureResult): Promise<void> {
  try {
    await AsyncStorage.setItem(MONTH_RECAP_KEY, JSON.stringify(recap));
  } catch (error) {
    // The event still goes out; only a missed listener would lose it.
    console.error('saveMonthRecap error:', error);
  }
}

/** The waiting recap (and it is taken out), or null. */
export async function takeMonthRecap(): Promise<MonthlyChallengeFailureResult | null> {
  try {
    const [stored] = await Promise.all([
      AsyncStorage.getItem(MONTH_RECAP_KEY),
      // The month's lost star now lives in the recap window — an old waiting
      // demotion would only repeat it.
      AsyncStorage.removeItem(OLD_PENDING_DEMOTION_KEY),
    ]);
    if (!stored) return null;
    await AsyncStorage.removeItem(MONTH_RECAP_KEY);
    return JSON.parse(stored) as MonthlyChallengeFailureResult;
  } catch (error) {
    console.error('takeMonthRecap error:', error);
    return null;
  }
}

/** The recap was shown from its event: nothing waits any more. */
export async function clearMonthRecap(): Promise<void> {
  try {
    await AsyncStorage.removeItem(MONTH_RECAP_KEY);
  } catch (error) {
    console.error('clearMonthRecap error:', error);
  }
}
