/**
 * What a page inside the five tabs needs to know about the tab bar (premium
 * design 11.8): the bar floats OVER the page, so the page keeps its room.
 * One place for the numbers and for the tap on the tab that is already open.
 */
import { RefObject, useEffect, useRef } from 'react';
import type { ScrollView } from 'react-native';
import {
  NavigationProp,
  ParamListBase,
  useNavigation,
} from '@react-navigation/native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { openPanel, overlayStore } from './overlayRegistry';
import { tabBarSpace, tabPageInset } from './tabBarLogic';

/**
 * `bar` = where the ad banner's strip stands (its `bottom`); `bottomInset` = the
 * room every scroll view and sheet of the page keeps (bar + banner).
 */
export function useTabPageInsets(): { bar: number; bottomInset: number } {
  const { bottom } = useSafeAreaInsets();
  return { bar: tabBarSpace(bottom), bottomInset: tabPageInset(bottom) };
}

/**
 * Runs `onReselect` when the user taps the tab that is already open, but only with
 * exactly `overlays` things open over the page: a page scrolls with 0, a detail
 * closes with 1 (itself). A sheet on top keeps the tap without effect; an open level
 * panel closes and that is all.
 */
export function useTabReselect(onReselect: () => void, overlays: number) {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const latest = useRef(onReselect);
  latest.current = onReselect;
  useEffect(
    () =>
      // Only a tab navigator emits it; in a pushed page this never fires.
      navigation.addListener('tabPress' as never, () => {
        // Emitted before the switch: a tab being opened is not focused yet.
        if (!navigation.isFocused()) return;
        if (openPanel.close) openPanel.close();
        else if (overlayStore.count() === overlays) latest.current();
      }),
    [navigation, overlays]
  );
}

/** The iOS convention: a tap on the open tab brings its page back to the top. */
export function useScrollToTopOnReselect(
  scrollRef: RefObject<ScrollView | null>
) {
  const reducedMotion = useReducedMotion();
  useTabReselect(
    () => scrollRef.current?.scrollTo({ y: 0, animated: !reducedMotion }),
    0
  );
}
