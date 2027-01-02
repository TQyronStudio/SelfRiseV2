// Banner retry (2026-10-29, resting since 2027-01-02)
//
// A banner that fails to load is retried 10 s and then 20 s later, and after the
// third failure it rests: it asks again when the user comes back and every five
// minutes while they stay. Only for errors that can pass. Meanwhile it is hidden.
// The failures of the first round go to Firebase as ad_banner_failed { code,
// attempt, will_retry }, so we can see how often no ad arrives at all.

import { act, renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';
import {
  AD_BANNER_FAILED_EVENT,
  BANNER_REST_MIN_MS,
  BANNER_REST_MS,
  BannerRetry,
  forgetBannerFailures,
  getBannerErrorCode,
  useBannerRetry,
} from '../useBannerRetry';

const mockLogEvent = jest.fn((..._args: unknown[]) => Promise.resolve());

jest.mock('../../../hooks/useFirebaseAnalytics', () => ({
  FirebaseAnalytics: { logEvent: (...args: unknown[]) => mockLogEvent(...args) },
}));

// The library's NativeError shape: code "googleMobileAds/<code>"
const adError = (code: string) => Object.assign(new Error(`[googleMobileAds/${code}] x`), {
  code: `googleMobileAds/${code}`,
});
const NO_FILL = adError('no-fill');
const NETWORK = adError('network-error');

function setup(isFocused = true) {
  return renderHook<BannerRetry, { focused: boolean }>(({ focused }) => useBannerRetry(focused), {
    initialProps: { focused: isFocused },
  });
}

// Every mounted banner listens to the app going away and coming back.
const appListeners = new Set<(next: string) => void>();
const appState = (next: string) => act(() => appListeners.forEach(listener => listener(next)));

/** Three failures: the first round is over and the banner rests. */
function failRound(result: { current: BannerRetry }, error: Error = NETWORK) {
  act(() => result.current.onFailed(error));
  act(() => jest.advanceTimersByTime(10_000));
  act(() => result.current.onFailed(error));
  act(() => jest.advanceTimersByTime(20_000));
  act(() => result.current.onFailed(error));
  expect(result.current.shouldRender).toBe(false);
}

beforeEach(() => {
  jest.useFakeTimers();
  mockLogEvent.mockClear();
  forgetBannerFailures();
  appListeners.clear();
  (AppState.addEventListener as jest.Mock).mockImplementation(
    (_event: string, listener: (next: string) => void) => {
      appListeners.add(listener);
      return { remove: () => appListeners.delete(listener) };
    }
  );
});

afterEach(() => {
  jest.useRealTimers();
});

describe('getBannerErrorCode', () => {
  it('strips the library namespace', () => {
    expect(getBannerErrorCode(NO_FILL)).toBe('no-fill');
    expect(getBannerErrorCode(adError('invalid-request'))).toBe('invalid-request');
  });

  // ReactNativeGoogleMobileAdsCommon.errorCodeToMap: the banner's codes on Android.
  it("knows Android's names of the banner's errors", () => {
    expect(getBannerErrorCode(adError('error-code-no-fill'))).toBe('no-fill');
    expect(getBannerErrorCode(adError('error-code-network-error'))).toBe('network-error');
    expect(getBannerErrorCode(adError('error-code-internal-error'))).toBe('internal-error');
    expect(getBannerErrorCode(adError('error-code-invalid-request'))).toBe('invalid-request');
  });

  it('falls back to "unknown" for anything that is not a short code', () => {
    expect(getBannerErrorCode(new Error('plain'))).toBe('unknown');
    expect(getBannerErrorCode(null)).toBe('unknown');
    expect(getBannerErrorCode({ code: 'googleMobileAds/Some Message With Spaces' })).toBe('unknown');
  });
});

describe('useBannerRetry', () => {
  it('retries no-fill twice (10 s, then 20 s) and then rests', () => {
    const { result } = setup();
    expect(result.current.shouldRender).toBe(true);
    const firstKey = result.current.adKey;

    act(() => result.current.onFailed(NO_FILL));
    expect(result.current.shouldRender).toBe(false);

    act(() => jest.advanceTimersByTime(9_999));
    expect(result.current.shouldRender).toBe(false);
    act(() => jest.advanceTimersByTime(1));
    expect(result.current.shouldRender).toBe(true);
    expect(result.current.adKey).not.toBe(firstKey);

    act(() => result.current.onFailed(NO_FILL));
    act(() => jest.advanceTimersByTime(19_999));
    expect(result.current.shouldRender).toBe(false);
    act(() => jest.advanceTimersByTime(1));
    expect(result.current.shouldRender).toBe(true);

    act(() => result.current.onFailed(NO_FILL));
    act(() => jest.advanceTimersByTime(BANNER_REST_MS - 1));
    expect(result.current.shouldRender).toBe(false);

    expect(mockLogEvent.mock.calls).toEqual([
      [AD_BANNER_FAILED_EVENT, { code: 'no-fill', attempt: 1, will_retry: 1 }],
      [AD_BANNER_FAILED_EVENT, { code: 'no-fill', attempt: 2, will_retry: 1 }],
      [AD_BANNER_FAILED_EVENT, { code: 'no-fill', attempt: 3, will_retry: 0 }],
    ]);
  });

  it.each([
    'network-error',
    'timeout',
    'error-code-network-error',
    'error-code-internal-error',
    'error-code-no-fill',
  ])('retries %s too', code => {
    const { result } = setup();
    act(() => result.current.onFailed(adError(code)));
    act(() => jest.advanceTimersByTime(10_000));
    expect(result.current.shouldRender).toBe(true);
  });

  it.each(['invalid-request', 'app-id-missing', 'os-version-too-low'])(
    'never retries %s, not even when the user comes back',
    code => {
      const { result } = setup();
      act(() => result.current.onFailed(adError(code)));
      act(() => jest.advanceTimersByTime(10 * 60_000));
      appState('background');
      appState('active');
      act(() => jest.advanceTimersByTime(10 * 60_000));
      expect(result.current.shouldRender).toBe(false);
      expect(mockLogEvent).toHaveBeenCalledWith(AD_BANNER_FAILED_EVENT, {
        code,
        attempt: 1,
        will_retry: 0,
      });
    }
  );

  it('a successful load starts the retry budget over', () => {
    const { result } = setup();
    act(() => result.current.onFailed(NO_FILL));
    act(() => jest.advanceTimersByTime(10_000));
    act(() => result.current.onLoaded());

    // A later failure (e.g. a refresh) gets both retries again
    act(() => result.current.onFailed(NO_FILL));
    expect(mockLogEvent).toHaveBeenLastCalledWith(AD_BANNER_FAILED_EVENT, {
      code: 'no-fill',
      attempt: 1,
      will_retry: 1,
    });
    act(() => jest.advanceTimersByTime(10_000));
    expect(result.current.shouldRender).toBe(true);
  });

  it('pauses the pending retry while the screen is not focused', () => {
    const { result, rerender } = setup();
    act(() => result.current.onFailed(NO_FILL));
    act(() => jest.advanceTimersByTime(5_000));

    rerender({ focused: false });
    act(() => jest.advanceTimersByTime(60_000));
    expect(result.current.shouldRender).toBe(false);

    // Back on the screen: the retry is scheduled again with its full delay
    rerender({ focused: true });
    act(() => jest.advanceTimersByTime(9_999));
    expect(result.current.shouldRender).toBe(false);
    act(() => jest.advanceTimersByTime(1));
    expect(result.current.shouldRender).toBe(true);
  });

  it('cancels the pending retry on unmount', () => {
    const { result, unmount } = setup();
    act(() => result.current.onFailed(NO_FILL));
    unmount();
    expect(jest.getTimerCount()).toBe(0);
  });

  it('ignores a failure event while already waiting', () => {
    const { result } = setup();
    act(() => result.current.onFailed(NO_FILL));
    act(() => result.current.onFailed(NO_FILL));
    expect(mockLogEvent).toHaveBeenCalledTimes(1);
  });
});

describe('a resting banner', () => {
  it('asks again every five minutes while the user stays, and no longer writes it down', () => {
    const { result } = setup();
    failRound(result);
    for (let round = 0; round < 3; round++) {
      act(() => jest.advanceTimersByTime(BANNER_REST_MS - 1));
      expect(result.current.shouldRender).toBe(false);
      act(() => jest.advanceTimersByTime(1));
      expect(result.current.shouldRender).toBe(true);
      act(() => result.current.onFailed(NETWORK));
      expect(result.current.shouldRender).toBe(false);
    }
    expect(mockLogEvent).toHaveBeenCalledTimes(3);
  });

  it('asks at once when the user comes back to the app', () => {
    const { result } = setup();
    failRound(result);
    appState('inactive');
    appState('background');
    act(() => jest.advanceTimersByTime(20 * 60_000));
    expect(result.current.shouldRender).toBe(false); // nobody is looking
    appState('active');
    act(() => jest.advanceTimersByTime(0));
    expect(result.current.shouldRender).toBe(true);
  });

  it('asks at once when the user comes back to the tab', () => {
    const { result, rerender } = setup();
    failRound(result);
    rerender({ focused: false });
    act(() => jest.advanceTimersByTime(20 * 60_000));
    expect(result.current.shouldRender).toBe(false);
    rerender({ focused: true });
    act(() => jest.advanceTimersByTime(0));
    expect(result.current.shouldRender).toBe(true);
  });

  it('keeps a minute after the last failure of any banner', () => {
    const home = setup();
    const journal = setup();
    failRound(home.result);
    home.rerender({ focused: false });
    act(() => jest.advanceTimersByTime(10 * 60_000));
    act(() => journal.result.current.onFailed(NETWORK)); // another tab, just now

    home.rerender({ focused: true });
    act(() => jest.advanceTimersByTime(BANNER_REST_MIN_MS - 1));
    expect(home.result.current.shouldRender).toBe(false);
    act(() => jest.advanceTimersByTime(1));
    expect(home.result.current.shouldRender).toBe(true);
  });

  it('does not wait once another banner has loaded', () => {
    const home = setup();
    const journal = setup();
    failRound(home.result);
    home.rerender({ focused: false });
    act(() => journal.result.current.onLoaded());
    home.rerender({ focused: true });
    act(() => jest.advanceTimersByTime(0));
    expect(home.result.current.shouldRender).toBe(true);
  });

  it('starts over with both quick retries after an ad has come', () => {
    const { result } = setup();
    failRound(result);
    act(() => jest.advanceTimersByTime(BANNER_REST_MS));
    act(() => result.current.onLoaded());
    act(() => result.current.onFailed(NETWORK));
    act(() => jest.advanceTimersByTime(10_000));
    expect(result.current.shouldRender).toBe(true);
  });
});
