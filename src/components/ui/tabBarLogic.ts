/**
 * The pure rules of the tab bar (tested in __tests__/tabBarLogic.test.ts).
 */
import type { SignatureName } from '@/src/design/tokens';
import { AD_BANNER_ROOM } from '../ads/bannerGate';

/** The bar's own height, without the bottom safe area. */
export const TAB_BAR_HEIGHT = 60;

/** What the bar covers at the bottom of the window — the ad banner stands on it. */
export function tabBarSpace(safeBottom: number): number {
  return TAB_BAR_HEIGHT + safeBottom;
}

/** The room every page inside the tabs keeps at its bottom: the bar + the ad banner. */
export function tabPageInset(safeBottom: number): number {
  return tabBarSpace(safeBottom) + AD_BANNER_ROOM;
}

/**
 * How much of the bar's own colour lies over the glass. With `c.text` ink every
 * label keeps 4.5:1 even over pure black (light) or white (dark) content (test).
 */
export const GLASS_VEIL = 0.64;

/** The icon of each tab route (app/(tabs)/*). Every tab route must be here. */
export const TAB_ICON: Record<string, SignatureName> = {
  index: 'today',
  habits: 'habits',
  journal: 'journal',
  goals: 'goals',
  settings: 'settings',
};

export function tabIcon(routeName: string): SignatureName {
  return TAB_ICON[routeName] ?? 'today';
}

interface TabNavigation {
  emit: (event: {
    type: 'tabPress';
    target: string;
    canPreventDefault: true;
  }) => { defaultPrevented: boolean };
  navigate: (name: string, params?: object | undefined) => void;
}

/**
 * React Navigation's contract for a tab press: `tabPress` is always emitted (a
 * screen may scroll to the top on a second press), and only an unfocused tab
 * navigates — unless a listener prevented it.
 */
export function pressTab(
  navigation: TabNavigation,
  route: { key: string; name: string; params?: object | undefined },
  focused: boolean
): void {
  const event = navigation.emit({
    type: 'tabPress',
    target: route.key,
    canPreventDefault: true,
  });
  if (!focused && !event.defaultPrevented) {
    navigation.navigate(route.name, route.params);
  }
}
