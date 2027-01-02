/**
 * How many days in a row somebody used the app without any connection.
 *
 * The question behind it: active users, but no income from ads — do people use the app
 * offline? Somebody offline cannot report it, so the days are counted on the phone and ONE
 * number is sent once the connection is back (`offline_days { days }`). Who never connects
 * is never seen.
 *
 * Rules (technical-guides:Analytics.md): never throws, never blocks, nothing in
 * development sessions, no personal content — the event carries one number.
 *
 * A day = a day on which the app was opened. It counts as offline when no check that day got
 * through; a later one that does takes it back. Once a day is known to be online nothing more
 * is asked, so most people cost one empty request a day.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { isDevelopmentSession } from '../../config/diagnosticsMode';
import { DateString } from '../../types/common';
import { today } from '../../utils/date';

export const OFFLINE_DAYS_EVENT = 'offline_days';
export const OFFLINE_DAYS_KEY = 'analytics_offline_days';

/** Google's own "is there an internet" address: answers 204 with no content and no cookies. */
const PROBE_URL = 'https://www.gstatic.com/generate_204';
const PROBE_TIMEOUT_MS = 8_000;
/** Right after unlocking, the phone may still be finding its signal: ask twice. */
const SECOND_TRY_MS = 5_000;

export interface OfflineDays {
  /** Days in a row without a connection, `last` included when it was one of them. */
  days: number;
  /** The last day that was judged. */
  last: DateString | null;
}

export const NO_OFFLINE_DAYS: OfflineDays = { days: 0, last: null };

/** No check got through on `day`. A day already judged stays as it is. */
export function dayWithout(state: OfflineDays, day: DateString): OfflineDays {
  return state.last === day ? state : { days: state.days + 1, last: day };
}

/** A check got through on `day`: how many whole days before it had none, and a clean slate. */
export function dayWith(
  state: OfflineDays,
  day: DateString
): { state: OfflineDays; report: number } {
  const whole = state.last === day ? state.days - 1 : state.days;
  return { state: { days: 0, last: day }, report: Math.max(0, whole) };
}

function parse(raw: string | null): OfflineDays {
  if (!raw) return NO_OFFLINE_DAYS;
  try {
    const { days, last } = JSON.parse(raw) as Partial<OfflineDays>;
    if (typeof days === 'number' && typeof last === 'string')
      return { days, last: last as DateString };
  } catch {
    // corrupted → start over, never a crash
  }
  return NO_OFFLINE_DAYS;
}

async function isOnline(): Promise<boolean> {
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), PROBE_TIMEOUT_MS);
  try {
    const answer = await fetch(PROBE_URL, {
      cache: 'no-store',
      signal: giveUp.signal,
    });
    // A hotel's login page answers 200: that is not the internet yet.
    return answer.status === 204;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

const pause = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

// Two checks at once would read the same state and count one day twice.
let running: Promise<void> | null = null;

async function judgeToday(): Promise<void> {
  const day = today();
  let known = parse(await AsyncStorage.getItem(OFFLINE_DAYS_KEY));
  if (known.last === day && known.days === 0) return; // today is known to be online

  if (!(await isOnline())) {
    // Written down before the second try: the app may be gone by then. Online takes it back.
    known = dayWithout(known, day);
    await AsyncStorage.setItem(OFFLINE_DAYS_KEY, JSON.stringify(known));
    await pause(SECOND_TRY_MS);
    if (!(await isOnline())) return;
  }
  const { state, report } = dayWith(known, day);
  // Written first: a crash in between loses one report, better than sending it twice.
  await AsyncStorage.setItem(OFFLINE_DAYS_KEY, JSON.stringify(state));
  if (report === 0) return;
  const { FirebaseAnalytics } =
    require('../../hooks/useFirebaseAnalytics') as typeof import('../../hooks/useFirebaseAnalytics');
  await FirebaseAnalytics.logEvent(OFFLINE_DAYS_EVENT, {
    days: Math.min(report, 365),
  });
}

/** One check; a second call while it runs waits for the same one. Never throws. */
export function checkConnectionToday(): Promise<void> {
  if (isDevelopmentSession()) return Promise.resolve();
  running ??= judgeToday()
    .catch(error => console.warn('[offlineDays] failed (ignored):', error))
    .finally(() => {
      running = null;
    });
  return running;
}

/**
 * Now and at every return to the app. Called once, after the privacy windows
 * (`app/_layout.tsx`): before them the app asks the network for nothing it does not need.
 */
export function watchOfflineDays(): () => void {
  void checkConnectionToday();
  const subscription = AppState.addEventListener('change', next => {
    if (next === 'active') void checkConnectionToday();
  });
  return () => subscription.remove();
}
