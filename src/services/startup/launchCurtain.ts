/**
 * The launch curtain (R-9, migration E23) — the decision and the gate.
 *
 * The first cold start of a day opens with the night lifting off the splash
 * (src/components/ui/launchCurtain.tsx). This module holds the two pieces that
 * are not drawing:
 *
 * 1. THE DECISION — `decideLaunchCurtain()` (pure) and `readLaunchDecision()`
 *    (storage). The curtain plays only when:
 *      - it is the first cold start of the local day (any cold start marks the
 *        day — the install day's first open is the onboarding, so the curtain
 *        first plays the next day);
 *      - the onboarding is behind the user (completed or skipped): the first
 *        launch has its own night sky, and the curtain must never meet it.
 *    Returning from the background never asks: the decision is made once, when
 *    the root layout mounts (a cold start).
 *
 * 2. THE GATE — `awaitLaunchCurtain()`: the startup sequence (ATT → UMP) waits
 *    for it in its app-ready gate (src/services/startup/index.ts), so a system
 *    window never opens over the curtain, and the onboarding/tutorial (behind
 *    `awaitStartupComplete()`) waits too. Latching like the startup barrier, and
 *    fail-open: if nobody ever settles it, a safety cap opens it anyway — the
 *    curtain may never hold the app's start hostage.
 *
 * Rules: technical-guides:Startup-Orchestrator.md, "Výjimka: opona".
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TUTORIAL_STORAGE_KEYS } from '@/src/constants/tutorialStorageKeys';
import { today } from '@/src/utils/date';

/** The local day (YYYY-MM-DD) of the last cold start that decided about the curtain. */
export const LAUNCH_CURTAIN_DAY_KEY = 'launch_curtain_last_day';

/**
 * Longest the startup sequence waits for the curtain. The full curtain runs
 * 2.2 s once started; the rest is room for a slow start (fonts, database) before
 * the clock starts. Past this the gate opens anyway — fail-open.
 */
export const LAUNCH_GATE_SAFETY_MS = 8000;

export function decideLaunchCurtain(input: {
  onboardingDone: boolean;
  lastDay: string | null;
  today: string;
}): boolean {
  return input.onboardingDone && input.lastDay !== input.today;
}

/**
 * Reads the decision for this cold start and marks the day as decided. Any
 * storage failure means no curtain (the app simply opens) — never an error.
 */
export async function readLaunchDecision(now: string = today()): Promise<boolean> {
  try {
    const values = await AsyncStorage.multiGet([
      LAUNCH_CURTAIN_DAY_KEY,
      TUTORIAL_STORAGE_KEYS.COMPLETED,
      TUTORIAL_STORAGE_KEYS.SKIPPED,
    ]);
    const read = (key: string) => values.find(([k]) => k === key)?.[1] ?? null;
    const onboardingDone =
      read(TUTORIAL_STORAGE_KEYS.COMPLETED) === 'true' ||
      read(TUTORIAL_STORAGE_KEYS.SKIPPED) === 'true';
    const lastDay = read(LAUNCH_CURTAIN_DAY_KEY);
    if (lastDay !== now) {
      // Fire-and-forget: the day is decided even if the curtain is skipped or
      // cut short. A failed write only means the curtain may play once more.
      AsyncStorage.setItem(LAUNCH_CURTAIN_DAY_KEY, now).catch(() => {});
    }
    return decideLaunchCurtain({ onboardingDone, lastDay, today: now });
  } catch (error) {
    console.warn('[launch] curtain decision failed — opening without it', error);
    return false;
  }
}

// ---------------------------------------------------------------------------
// The gate
// ---------------------------------------------------------------------------

export interface LaunchGate {
  /** The curtain is over (finished, skipped, or not playing at all). Idempotent. */
  settle(): void;
  /** Resolves once settled — or after the safety cap. Latching. */
  wait(): Promise<void>;
}

export function createLaunchGate(safetyMs: number = LAUNCH_GATE_SAFETY_MS): LaunchGate {
  let settled = false;
  const waiters: (() => void)[] = [];

  function settle(): void {
    if (settled) return;
    settled = true;
    while (waiters.length) waiters.shift()?.();
  }

  function wait(): Promise<void> {
    if (settled) return Promise.resolve();
    return new Promise<void>(resolve => {
      const timer = setTimeout(() => {
        console.warn('[launch] curtain gate safety fired — continuing the start');
        resolve();
      }, safetyMs);
      waiters.push(() => {
        clearTimeout(timer);
        resolve();
      });
    });
  }

  return { settle, wait };
}

/** The app's one gate (shared by the curtain and the startup sequence). */
const launchGate = createLaunchGate();

/** The curtain is over, or will not play. Safe to call more than once. */
export const settleLaunchCurtain = (): void => launchGate.settle();

/** Resolves when the curtain is over (fail-open after the safety cap). */
export const awaitLaunchCurtain = (): Promise<void> => launchGate.wait();

/**
 * The startup sequence's app-ready gate with the curtain in front: the curtain
 * first, then the usual "active + one frame" (iOS drops an ATT prompt asked for
 * too early — the frame wait must come last, right before the first step).
 */
export function curtainThenAppReady(
  curtain: () => Promise<void>,
  appReady: () => Promise<void>
): () => Promise<void> {
  return async () => {
    await curtain();
    await appReady();
  };
}
