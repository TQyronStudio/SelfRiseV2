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
 *
 * On a first launch the intro comes before the windows (consentTiming.ts).
 */
import { useSyncExternalStore } from 'react';
import { createStartupOrchestrator, defaultWaitForAppReady } from './startupOrchestrator';
import { attStep } from './steps/attStep';
import { adConsentStep, fetchConsentInfoEarly } from './steps/adConsentStep';
import { awaitLaunchCurtain, curtainThenAppReady } from './launchCurtain';
import { ConsentState, createStartupFlow, introAhead } from './consentTiming';

const appReady = curtainThenAppReady(awaitLaunchCurtain, defaultWaitForAppReady);

const flow = createStartupFlow({
  windows: createStartupOrchestrator([attStep, adConsentStep], { waitForAppReady: appReady }),
  appReady,
  introFirst: introAhead,
  onWaiting: fetchConsentInfoEarly,
});

/**
 * Run the privacy windows (ATT → UMP). Resolves once they are answered; on a first launch
 * that is after the intro. Safe to call more than once.
 */
export const runStartupSequence = (): Promise<void> => flow.run();

/** Resolves once the app's own UI may come. Gate app UI behind this. */
export const awaitStartupComplete = (): Promise<void> => flow.awaitStartup();

/** Resolves once the privacy windows are answered — for what needs the consent itself. */
export const awaitConsentComplete = (): Promise<void> => flow.awaitConsent();

/** After the intro, in a calm moment: now the privacy windows may ask. */
export const askForConsentNow = (): void => flow.askNow();

/** Are the privacy windows still waiting for the end of the intro, or being asked right now? */
export const useConsentState = (): ConsentState =>
  useSyncExternalStore(flow.subscribe, flow.state, flow.state);
