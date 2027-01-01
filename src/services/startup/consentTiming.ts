/**
 * When the privacy windows (ATT → UMP) come — technical-guides:Startup-Orchestrator.md,
 * "První spuštění: nejdřív úvod, potom okna".
 *
 * A first launch greets before it asks: the intro runs first and the two windows wait for a
 * calm moment on Home (`ConsentAfterIntro`). Until they are answered no ad is requested
 * (adsAllowed.ts), so nothing happens behind the user's back meanwhile. Every other launch
 * keeps the old order: the windows, if any is needed, before the app's own UI.
 *
 * Free of React and of native modules, so the order is tested as it is.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TUTORIAL_STORAGE_KEYS } from '@/src/constants/tutorialStorageKeys';
import type { StartupOrchestrator } from './startupOrchestrator';

/**
 * Is this the very first meeting: the intro ahead and nothing of it done yet? Unknown = no: the
 * windows come first, as ever. So they do for somebody who left the app in the middle of it:
 * the last step ("check it off") may stay open for days, and they would never be asked.
 */
export async function introAhead(): Promise<boolean> {
  try {
    const values = Object.fromEntries(
      await AsyncStorage.multiGet([
        TUTORIAL_STORAGE_KEYS.COMPLETED,
        TUTORIAL_STORAGE_KEYS.SKIPPED,
        TUTORIAL_STORAGE_KEYS.CURRENT_STEP,
      ])
    );
    return (
      values[TUTORIAL_STORAGE_KEYS.COMPLETED] !== 'true' &&
      values[TUTORIAL_STORAGE_KEYS.SKIPPED] !== 'true' &&
      !(Number(values[TUTORIAL_STORAGE_KEYS.CURRENT_STEP]) > 1)
    );
  } catch (error) {
    console.warn('[startup] could not read the intro — windows first', error);
    return false;
  }
}

/** Opens once and stays open. */
function createLatch() {
  let open = false;
  let waiting: (() => void)[] = [];
  return {
    isOpen: () => open,
    open() {
      if (open) return;
      open = true;
      const go = waiting;
      waiting = [];
      go.forEach(run => run());
    },
    wait: (): Promise<void> =>
      open ? Promise.resolve() : new Promise(resolve => waiting.push(resolve)),
  };
}

export type ConsentState =
  /** Not known yet, or nothing stands in the way of the app. */
  | 'idle'
  /** The intro goes first; the windows wait for a calm moment. */
  | 'waiting'
  /** The late windows are being asked: the app opens none of its own. */
  | 'asking';

export interface StartupFlow {
  /** Resolves once the privacy windows are behind the user — the unconditional work follows. */
  run(): Promise<void>;
  /** The app's own UI (the intro, sounds, a tapped notification) may come. */
  awaitStartup(): Promise<void>;
  /** The privacy windows are answered: the consent is known. */
  awaitConsent(): Promise<void>;
  /** The calm moment after the intro is here. Does nothing unless the windows wait for it. */
  askNow(): void;
  state(): ConsentState;
  subscribe(listener: () => void): () => void;
}

export function createStartupFlow({
  windows,
  appReady,
  introFirst,
  onWaiting,
}: {
  /** The windows themselves, one at a time; waits for the app to be ready by itself. */
  windows: StartupOrchestrator;
  appReady: () => Promise<void>;
  introFirst: () => Promise<boolean>;
  /** The intro goes first: time to fetch what the windows will need. Shows nothing. */
  onWaiting?: () => void;
}): StartupFlow {
  const ui = createLatch();
  const calm = createLatch();
  const consent = createLatch();
  let state: ConsentState = 'idle';
  const listeners = new Set<() => void>();
  let running: Promise<void> | null = null;

  const set = (next: ConsentState) => {
    state = next;
    listeners.forEach(listener => listener());
  };

  const sequence = async () => {
    if (await introFirst().catch(() => false)) {
      await appReady().catch(error =>
        console.warn('[startup] app-ready gate failed — continuing', error)
      );
      set('waiting');
      ui.open();
      onWaiting?.();
      await calm.wait();
      set('asking');
    }
    // Fail-open by itself: a broken window never holds the app.
    await windows.runStartupSequence();
    set('idle');
    ui.open();
    consent.open();
  };

  return {
    run: () => (running ??= sequence()),
    awaitStartup: ui.wait,
    awaitConsent: consent.wait,
    askNow: () => {
      if (state === 'waiting') calm.open();
    },
    state: () => state,
    subscribe: listener => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
