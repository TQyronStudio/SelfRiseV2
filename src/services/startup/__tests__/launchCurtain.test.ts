/**
 * The launch curtain (E23) — the decision and the gate.
 *
 * WHY: the curtain is allowed in the startup only on two conditions
 * (technical-guides:Startup-Orchestrator.md, "Výjimka: opona"):
 *   1. it plays only on the first cold start of a day, and never before the
 *      onboarding is behind the user (it must never meet the first launch);
 *   2. the startup sequence (ATT → UMP, and behind it the onboarding) waits for
 *      it — a system window over the lifting night is the two-modals collision
 *      this whole system exists to prevent. And the wait is fail-open.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TUTORIAL_STORAGE_KEYS } from '@/src/constants/tutorialStorageKeys';
import {
  createLaunchGate,
  curtainThenAppReady,
  decideLaunchCurtain,
  LAUNCH_CURTAIN_DAY_KEY,
  readLaunchDecision,
} from '../launchCurtain';
import { createStartupOrchestrator } from '../startupOrchestrator';

const flush = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

describe('decideLaunchCurtain', () => {
  it('plays on the first start of a day once the onboarding is done', () => {
    expect(decideLaunchCurtain({ onboardingDone: true, lastDay: null, today: '2026-12-08' })).toBe(true);
    expect(decideLaunchCurtain({ onboardingDone: true, lastDay: '2026-12-07', today: '2026-12-08' })).toBe(true);
  });

  it('never twice a day', () => {
    expect(decideLaunchCurtain({ onboardingDone: true, lastDay: '2026-12-08', today: '2026-12-08' })).toBe(false);
  });

  it('never before the onboarding is behind the user', () => {
    expect(decideLaunchCurtain({ onboardingDone: false, lastDay: null, today: '2026-12-08' })).toBe(false);
  });
});

describe('readLaunchDecision', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('first launch: no curtain, but the day is marked (the curtain first plays tomorrow)', async () => {
    expect(await readLaunchDecision('2026-12-08')).toBe(false);
    await flush();
    expect(await AsyncStorage.getItem(LAUNCH_CURTAIN_DAY_KEY)).toBe('2026-12-08');
    // Onboarding finished the same day → a second cold start still has no curtain.
    await AsyncStorage.setItem(TUTORIAL_STORAGE_KEYS.COMPLETED, 'true');
    expect(await readLaunchDecision('2026-12-08')).toBe(false);
  });

  it('completed or skipped onboarding: the first start of the day plays, the second does not', async () => {
    await AsyncStorage.setItem(TUTORIAL_STORAGE_KEYS.SKIPPED, 'true');
    expect(await readLaunchDecision('2026-12-09')).toBe(true);
    await flush();
    expect(await readLaunchDecision('2026-12-09')).toBe(false);
    expect(await readLaunchDecision('2026-12-10')).toBe(true);
  });

  it('a storage failure means no curtain, never an error', async () => {
    (AsyncStorage.multiGet as jest.Mock).mockImplementationOnce(() => Promise.reject(new Error('disk')));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(readLaunchDecision('2026-12-08')).resolves.toBe(false);
    warn.mockRestore();
  });
});

describe('the launch gate', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('waits until settled; a late waiter passes at once (latching)', async () => {
    const gate = createLaunchGate(10_000);
    let passed = false;
    gate.wait().then(() => {
      passed = true;
    });
    await flush();
    expect(passed).toBe(false);
    gate.settle();
    gate.settle(); // idempotent
    await flush();
    expect(passed).toBe(true);
    let late = false;
    gate.wait().then(() => {
      late = true;
    });
    await flush();
    expect(late).toBe(true);
  });

  it('is fail-open: an unsettled curtain never holds the start for good', async () => {
    jest.useFakeTimers();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const gate = createLaunchGate(8000);
    let passed = false;
    gate.wait().then(() => {
      passed = true;
    });
    jest.advanceTimersByTime(7999);
    await flush();
    expect(passed).toBe(false);
    jest.advanceTimersByTime(1);
    await flush();
    expect(passed).toBe(true);
    warn.mockRestore();
  });
});

describe('the startup sequence waits for the curtain', () => {
  it('no step is even asked before the curtain is over; the frame wait comes after it', async () => {
    const gate = createLaunchGate(60_000);
    const events: string[] = [];
    const orchestrator = createStartupOrchestrator(
      [
        {
          id: 'att',
          prepTimeoutMs: 1000,
          shouldRun: async () => {
            events.push('att:shouldRun');
            return true;
          },
          present: async () => {
            events.push('att:present');
          },
        },
      ],
      {
        waitForAppReady: curtainThenAppReady(gate.wait, async () => {
          events.push('appReady');
        }),
      }
    );
    const done = orchestrator.runStartupSequence();
    await flush();
    expect(events).toEqual([]);
    gate.settle();
    await done;
    expect(events).toEqual(['appReady', 'att:shouldRun', 'att:present']);
  });
});

describe('the app wiring (src/services/startup/index.ts)', () => {
  it('the shared orchestrator is created with the curtain in its app-ready gate', async () => {
    jest.resetModules();
    let captured: { waitForAppReady?: () => Promise<void> } | undefined;
    jest.doMock('../startupOrchestrator', () => ({
      createStartupOrchestrator: (_pipeline: unknown, opts: typeof captured) => {
        captured = opts;
        return { runStartupSequence: jest.fn(), awaitStartupComplete: jest.fn() };
      },
      defaultWaitForAppReady: async () => {},
    }));
    jest.doMock('../steps/attStep', () => ({ attStep: {} }));
    jest.doMock('../steps/adConsentStep', () => ({ adConsentStep: {} }));
    require('../index');
    const { settleLaunchCurtain } = require('../launchCurtain');

    expect(captured?.waitForAppReady).toBeDefined();
    let ready = false;
    captured!.waitForAppReady!().then(() => {
      ready = true;
    });
    await flush();
    expect(ready).toBe(false);
    settleLaunchCurtain();
    await flush();
    expect(ready).toBe(true);
    jest.dontMock('../startupOrchestrator');
    jest.dontMock('../steps/attStep');
    jest.dontMock('../steps/adConsentStep');
  });
});
