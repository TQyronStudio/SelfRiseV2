/**
 * Banner gate — while any bottom sheet or composer is open, the ad banner is not drawn.
 *
 * WHY (release audit 7.1.0, 2026-12-17): sheets and composers open above the banner, so
 * their main button (Create, Save, Edit, Delete) sat a few points over the ad. AdMob names
 * "banner ads placed immediately next to interactive elements" an accidental-click
 * placement (https://support.google.com/admob/answer/6275345) and may limit ad serving.
 * The banner is UNMOUNTED, never hidden by opacity — a hidden ad is against the policy
 * too; it loads a fresh ad when the sheet closes.
 *
 * Every sheet host passes a `bottomInset` that already reserves `AD_BANNER_ROOM` for the
 * banner (tabs: 60 + tab bar + safe area — useTabPageInsets, stack screens: 60 + safe area). With the banner gone the sheet gives
 * that room back (`insetWithoutBanner`), so it reaches the bottom instead of floating.
 *
 * Plain module state (no React Native import) so Jest can test it.
 */
import { useEffect, useSyncExternalStore } from 'react';

/** The room every screen reserves for the banner (50 pt ad + padding). */
export const AD_BANNER_ROOM = 60;

let openSheets = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach(listener => listener());
}

/** A sheet opened (returns its release). Counted, so two sheets at once stay correct. */
export function holdBannerOff(): () => void {
  openSheets += 1;
  emit();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    openSheets = Math.max(0, openSheets - 1);
    emit();
  };
}

export function isBannerHeldOff(): boolean {
  return openSheets > 0;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** For the banner: true while any sheet or composer is open. */
export function useBannerHeldOff(): boolean {
  return useSyncExternalStore(subscribe, isBannerHeldOff, isBannerHeldOff);
}

/** For a sheet / composer: keeps the banner off for as long as it is mounted. */
export function useHoldBannerOff(): void {
  useEffect(() => holdBannerOff(), []);
}

/** The sheet's bottom room once the banner is gone (never below 0). */
export function insetWithoutBanner(bottomInset: number): number {
  return Math.max(0, bottomInset - AD_BANNER_ROOM);
}
