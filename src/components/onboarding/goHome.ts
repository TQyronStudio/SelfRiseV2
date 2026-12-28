import { router } from 'expo-router';

/**
 * Out of the intro to Home, with nothing over it. A page left open under the intro (a restart
 * from Settings) would stay in front, and going to the tabs past it opens a second Home.
 */
export function goHome(): void {
  if (router.canDismiss()) router.dismissAll();
  router.navigate('/(tabs)' as never);
}
