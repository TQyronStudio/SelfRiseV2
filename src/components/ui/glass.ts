/**
 * Liquid Glass (iOS 26+) behind a guard — premium design 11.8.
 *
 * `expo-glass-effect` comes with expo-router, so it is loaded like expo-audio in
 * feelService: a build without the native module (or iOS 26 beta without the API,
 * expo/expo#40911) gets `null` and the caller draws its opaque look instead.
 */
import { ComponentType, useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, ViewProps } from 'react-native';

type GlassViewComponent = ComponentType<
  ViewProps & {
    glassEffectStyle?: 'clear' | 'regular';
    colorScheme?: 'auto' | 'light' | 'dark';
  }
>;
interface GlassModule {
  GlassView: GlassViewComponent;
  isLiquidGlassAvailable: () => boolean;
  isGlassEffectAPIAvailable?: () => boolean;
}

let glass: GlassViewComponent | null | undefined;

function glassView(): GlassViewComponent | null {
  if (glass !== undefined) return glass;
  glass = null;
  if (Platform.OS !== 'ios' || parseInt(String(Platform.Version), 10) < 26)
    return glass;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const loaded = require('expo-glass-effect') as GlassModule;
    if (
      loaded.isLiquidGlassAvailable() &&
      (loaded.isGlassEffectAPIAvailable?.() ?? true)
    )
      glass = loaded.GlassView;
  } catch (error) {
    console.warn('Liquid Glass is not in this build:', error);
  }
  return glass;
}

/** The glass view, or null where the surface must stay opaque (also Reduce Transparency). */
export function useGlassView(): GlassViewComponent | null {
  const view = glassView();
  // Opaque until the setting is known: never a flash of glass for who turned it off.
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    if (!view) return undefined;
    let alive = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then(reduced => {
        if (alive) setAllowed(!reduced);
      })
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      reduced => setAllowed(!reduced)
    );
    return () => {
      alive = false;
      sub.remove();
    };
  }, [view]);
  return allowed ? view : null;
}
