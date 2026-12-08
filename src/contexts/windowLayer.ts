/**
 * The window layer's stacking (plan 6.0, layer 4): above every onboarding layer
 * (zIndex / elevation 9999). Guarded by __tests__/windowLayerAboveOnboarding.test.ts.
 */
export const WINDOW_LAYER_Z = 10000;

/**
 * The launch curtain (E23) — the topmost layer of all: it is the native splash
 * lifting off, so nothing of the app may be drawn over it (the layers are its
 * siblings under the root view, where zIndex / elevation decide).
 */
export const LAUNCH_CURTAIN_Z = WINDOW_LAYER_Z * 2;
