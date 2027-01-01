/**
 * The calm moment for the privacy windows of a first launch (consentTiming.ts). The intro is
 * over, the crystal has landed and the user has had a look around: only then does the phone ask
 * about tracking and ads. Never over a page they have just opened ("How it all works"), a
 * sheet, a window, the level panel or the keyboard, nor the moment the app comes back: each
 * of them starts the wait again. Draws nothing.
 *
 * Whoever closes the app sooner, in the middle of the intro too, is asked at the next start,
 * before anything else — as everybody was before.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { usePathname } from 'expo-router';
import { useTutorial } from '@/src/contexts/TutorialContext';
import {
  useLevelPanelOpen,
  useOverlayCovered,
} from '@/src/components/ui/overlayRegistry';
import { windowOpen } from '@/src/components/moments/stage';
import { useKeyboardTop } from '@/src/components/onboarding/sky';
import { askForConsentNow, useConsentState } from '@/src/services/startup';

/** Home turns gold and the level lights up first; then a moment to look at it. */
export const CALM_MS = 5000;
/**
 * The intro is ahead and yet it did not come (it could not start): ads and crash reports must
 * not wait for ever. Long enough for the slowest phone to open the welcome first.
 */
export const NO_INTRO_MS = 30000;
const TABS = new Set(['/', '/habits', '/journal', '/goals', '/settings']);

/** Somebody in another app, or the phone in a pocket: no time passes here meanwhile. */
function useAppAway(): boolean {
  const isAway = () =>
    AppState.currentState === 'background' ||
    AppState.currentState === 'inactive';
  const [away, setAway] = useState(isAway);
  useEffect(() => {
    const sub = AppState.addEventListener('change', next =>
      setAway(next !== 'active')
    );
    return () => sub.remove();
  }, []);
  return away;
}

export function ConsentAfterIntro() {
  const waiting = useConsentState() === 'waiting';
  const { state, showOnboardingWelcome } = useTutorial();
  const path = usePathname();
  const covered = useOverlayCovered();
  const window = useSyncExternalStore(windowOpen.subscribe, windowOpen.get);
  const typing = useKeyboardTop() !== null;
  const panel = useLevelPanelOpen();
  const away = useAppAway();
  const calm =
    waiting &&
    !state.isActive &&
    !showOnboardingWelcome &&
    TABS.has(path) &&
    !covered &&
    !window &&
    !panel &&
    !typing &&
    !away;
  const after = state.isCompleted ? CALM_MS : NO_INTRO_MS;

  useEffect(() => {
    if (!calm) return undefined;
    const id = setTimeout(askForConsentNow, after);
    return () => clearTimeout(id);
  }, [calm, after]);

  return null;
}
