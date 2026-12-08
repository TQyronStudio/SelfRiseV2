/**
 * Startup Orchestrator — app wiring (the shared singleton).
 *
 * This is the ONE instance both `app/_layout.tsx` (runs the sequence) and
 * `TutorialContext` (waits on it) must import, so they coordinate on the same
 * barrier. The pipeline order IS the modal order: ATT first, then UMP consent.
 *
 * Adding a future startup modal (an EU consent, etc.) = one more entry here.
 *
 * The launch curtain (E23) goes first: the sequence's app-ready gate waits for
 * it, so no system window ever opens over the night lifting off the splash
 * (technical-guides:Startup-Orchestrator.md, "Výjimka: opona").
 */
import { createStartupOrchestrator, defaultWaitForAppReady } from './startupOrchestrator';
import { attStep } from './steps/attStep';
import { adConsentStep } from './steps/adConsentStep';
import { awaitLaunchCurtain, curtainThenAppReady } from './launchCurtain';

const orchestrator = createStartupOrchestrator([attStep, adConsentStep], {
  waitForAppReady: curtainThenAppReady(awaitLaunchCurtain, defaultWaitForAppReady),
});

/** Run the first-launch modal sequence (ATT → UMP). Safe to call once on startup. */
export const runStartupSequence = (): Promise<void> => orchestrator.runStartupSequence();

/** Resolves once every startup modal has been dismissed. Gate app UI behind this. */
export const awaitStartupComplete = (): Promise<void> => orchestrator.awaitStartupComplete();
