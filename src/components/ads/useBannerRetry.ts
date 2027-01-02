import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Banner load retry policy (see technical-guides:AdMob.md → Banner retry).
 *
 * A failed banner load is retried 10 s after the first failure and 20 s after the
 * second. After the third the banner RESTS: it asks again when the user comes back to
 * the app or to the screen, and every five minutes while they stay. It used to give up
 * for good there, and a tab never unmounts: one minute without a signal in the morning
 * meant no ad on that tab until the app was killed.
 *
 * Only errors that can pass are retried — the others (invalid request, app id missing, …)
 * will not fix themselves. While waiting and resting the banner is hidden without empty space.
 */
export const BANNER_RETRY_DELAYS_MS = [10_000, 20_000] as const;
/** A resting banner on a screen the user stays on. */
export const BANNER_REST_MS = 5 * 60_000;
/** Coming back asks at once, but never sooner than this after the last failure of ANY banner. */
export const BANNER_REST_MIN_MS = 60_000;

export const AD_BANNER_FAILED_EVENT = 'ad_banner_failed';

// react-native-google-mobile-ads reports string codes ("googleMobileAds/no-fill"),
// not the SDK's numeric ones — and those differ per platform (no fill is 3 on
// Android, 1 on iOS), so the string is the only portable identity.
// A weak signal also comes as a timeout (iOS) or an internal error (Android).
const RETRYABLE_CODES = new Set([
  'no-fill',
  'mediation-no-fill',
  'network-error',
  'timeout',
  'internal-error',
  'server-error',
]);

/**
 * Short, Firebase-safe error code: "googleMobileAds/no-fill" → "no-fill". On Android the
 * library names the BANNER's codes "error-code-no-fill" (errorCodeToMap) and only the
 * full-screen ads' ones plainly; taken as they came, no Android banner was ever retried.
 */
export function getBannerErrorCode(error: unknown): string {
  const raw = (error as { code?: unknown } | null)?.code;
  if (typeof raw !== 'string') return 'unknown';
  const code = raw.replace(/^googleMobileAds\//, '').replace(/^error-code-/, '');
  return /^[a-z0-9-]{1,40}$/.test(code) ? code : 'unknown';
}

export function isRetryableBannerError(code: string): boolean {
  return RETRYABLE_CODES.has(code);
}

// Fire-and-forget; lazy bridge keeps the native Firebase module out of the Jest
// graph (technical-guides:Analytics.md, rule 5). logEvent never throws.
function logBannerFailure(code: string, attempt: number, willRetry: boolean): void {
  try {
    const { FirebaseAnalytics } =
      require('../../hooks/useFirebaseAnalytics') as typeof import('../../hooks/useFirebaseAnalytics');
    void FirebaseAnalytics.logEvent(AD_BANNER_FAILED_EVENT, {
      code,
      attempt,
      will_retry: willRetry ? 1 : 0,
    });
  } catch (error) {
    console.warn('[AdBanner] analytics failed (ignored):', error);
  }
}

// The last failure of any banner (ms); 0 after a load. Shared, so walking through five tabs
// without a signal does not send five requests in a row.
let lastFailureAt = 0;

/** Tests only: each one starts as a fresh app. */
export function forgetBannerFailures(): void {
  lastFailureAt = 0;
}

/** False only in the background: iOS is "inactive" also under the control centre. */
function useAppInFront(): boolean {
  const [inFront, setInFront] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', next => {
      if (next !== 'inactive') setInFront(next !== 'background');
    });
    return () => subscription.remove();
  }, []);
  return inFront;
}

type Phase = 'loading' | 'waiting' | 'resting' | 'gaveUp';

interface BannerRetryState {
  phase: Phase;
  /** Consecutive failed loads since the last successful one. */
  failures: number;
  /** Changes on every retry so the BannerAd remounts and requests a new ad. */
  adKey: number;
}

export interface BannerRetry {
  /** Render the BannerAd; false while waiting for a retry, resting and after giving up. */
  shouldRender: boolean;
  adKey: number;
  onLoaded: () => void;
  onFailed: (error: unknown) => void;
}

/**
 * @param isFocused the hosting screen is focused; tab screens stay mounted when
 *   the user switches tabs, so the pending retry is paused on blur (not just on
 *   unmount) and rescheduled with its full delay on return.
 */
export function useBannerRetry(isFocused: boolean): BannerRetry {
  const [state, setState] = useState<BannerRetryState>({ phase: 'loading', failures: 0, adKey: 0 });
  const inFront = useAppInFront();
  const present = isFocused && inFront;
  const wasPresent = useRef(present);
  // Mirror for the callbacks: logging must happen once per failure, outside a
  // state updater (StrictMode may run updaters twice).
  const stateRef = useRef(state);

  const update = useCallback((next: BannerRetryState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const onLoaded = useCallback(() => {
    lastFailureAt = 0;
    const prev = stateRef.current;
    if (prev.failures !== 0) update({ ...prev, failures: 0 });
  }, [update]);

  const onFailed = useCallback(
    (error: unknown) => {
      const prev = stateRef.current;
      // A late event from a BannerAd that is no longer shown must not count.
      if (prev.phase !== 'loading') return;
      const code = getBannerErrorCode(error);
      const failures = prev.failures + 1;
      const canPass = isRetryableBannerError(code);
      const soon = canPass && failures <= BANNER_RETRY_DELAYS_MS.length;
      lastFailureAt = Date.now();
      // The first round only: a day without a signal would queue an event every five minutes.
      if (failures <= BANNER_RETRY_DELAYS_MS.length + 1) logBannerFailure(code, failures, soon);
      update({ ...prev, failures, phase: soon ? 'waiting' : canPass ? 'resting' : 'gaveUp' });
    },
    [update]
  );

  useEffect(() => {
    const cameBack = present && !wasPresent.current;
    wasPresent.current = present;
    if (!present || (state.phase !== 'waiting' && state.phase !== 'resting')) return;
    let delay: number;
    if (state.phase === 'waiting') {
      delay = BANNER_RETRY_DELAYS_MS[state.failures - 1]!;
    } else if (cameBack) {
      // Kept between 0 and a minute, also when the phone's clock was moved meanwhile.
      const rest = lastFailureAt + BANNER_REST_MIN_MS - Date.now();
      delay = Math.min(BANNER_REST_MIN_MS, Math.max(0, rest));
    } else {
      delay = BANNER_REST_MS;
    }
    const timer = setTimeout(() => {
      const prev = stateRef.current;
      update({ ...prev, phase: 'loading', adKey: prev.adKey + 1 });
    }, delay);
    return () => clearTimeout(timer);
  }, [state.phase, state.failures, present, update]);

  return { shouldRender: state.phase === 'loading', adKey: state.adKey, onLoaded, onFailed };
}
