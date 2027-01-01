/**
 * May ads be requested yet? Not before the ads SDK runs and the user's answer about the data
 * is known (Google: check `canRequestAds` before the first request). The banner used to load
 * under the consent window itself. Set by adConsentService, read by AdBanner.
 *
 * Plain module state (no React Native import) so Jest can test it.
 */
import { useSyncExternalStore } from 'react';

let allowed = false;
const listeners = new Set<() => void>();

export const areAdsAllowed = (): boolean => allowed;

export function setAdsAllowed(next: boolean): void {
  if (allowed === next) return;
  allowed = next;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useAdsAllowed = (): boolean =>
  useSyncExternalStore(subscribe, areAdsAllowed, areAdsAllowed);
