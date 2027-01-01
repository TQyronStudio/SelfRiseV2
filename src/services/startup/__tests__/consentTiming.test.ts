/**
 * A first launch greets before it asks (consentTiming.ts): the intro first, the two privacy
 * windows in a calm moment after it, and the work that needs their answer only then. Every
 * other launch keeps the old order. Broken, this shows as two windows at once (iOS freezes)
 * or as ads requested before the answer.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TUTORIAL_STORAGE_KEYS } from '@/src/constants/tutorialStorageKeys';
import { createStartupFlow, introAhead } from '../consentTiming';
import { createStartupOrchestrator } from '../startupOrchestrator';

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

function start(introFirst: () => Promise<boolean>) {
  const log: string[] = [];
  let answer: () => void = () => {};
  const windows = createStartupOrchestrator(
    [
      {
        id: 'att',
        prepTimeoutMs: 1000,
        shouldRun: async () => true,
        present: () => {
          log.push('windows');
          return new Promise<void>(done => (answer = done));
        },
      },
    ],
    { waitForAppReady: async () => {} }
  );
  const flow = createStartupFlow({
    windows,
    appReady: async () => void log.push('ready'),
    introFirst,
    onWaiting: () => void log.push('fetch'),
  });
  void flow.awaitStartup().then(() => log.push('app'));
  void flow.awaitConsent().then(() => log.push('consent'));
  void flow.run().then(() => log.push('after'));
  return { flow, log, answer: () => answer() };
}

describe('a first launch', () => {
  it('opens the app at once and asks only when told that it is calm', async () => {
    const { flow, log, answer } = start(async () => true);
    await flush();
    expect([...log].sort()).toEqual(['app', 'fetch', 'ready']);
    expect(flow.state()).toBe('waiting');

    flow.askNow();
    await flush();
    expect(log.slice(3)).toEqual(['windows']);
    expect(flow.state()).toBe('asking');

    answer();
    await flush();
    expect(log).toHaveLength(6);
    expect(log.slice(4).sort()).toEqual(['after', 'consent']);
    expect(flow.state()).toBe('idle');
  });

  it('tells who listens when the windows come and go', async () => {
    const { flow, answer } = start(async () => true);
    const heard: string[] = [];
    flow.subscribe(() => heard.push(flow.state()));
    await flush();
    flow.askNow();
    await flush();
    answer();
    await flush();
    expect(heard).toEqual(['waiting', 'asking', 'idle']);
  });

  it('runs once, however often it is started', async () => {
    const { flow, log } = start(async () => true);
    void flow.run();
    await flush();
    flow.askNow();
    flow.askNow();
    await flush();
    expect(log.filter(entry => entry === 'windows')).toHaveLength(1);
  });
});

describe('every other launch', () => {
  it('asks before the app shows anything of its own', async () => {
    const { flow, log, answer } = start(async () => false);
    await flush();
    expect(log).toEqual(['windows']);
    expect(flow.state()).toBe('idle'); // nothing for the calm moment to do
    flow.askNow();
    answer();
    await flush();
    expect([...log].sort()).toEqual(['after', 'app', 'consent', 'windows']);
  });

  it('is what happens when nobody can tell whether the intro is ahead', async () => {
    const { log } = start(async () => {
      throw new Error('storage');
    });
    await flush();
    expect(log).toEqual(['windows']);
  });
});

describe('introAhead', () => {
  beforeEach(() => AsyncStorage.clear());

  it('is true until the intro was finished or skipped', async () => {
    expect(await introAhead()).toBe(true);
    await AsyncStorage.setItem(TUTORIAL_STORAGE_KEYS.COMPLETED, 'true');
    expect(await introAhead()).toBe(false);
    await AsyncStorage.clear();
    await AsyncStorage.setItem(TUTORIAL_STORAGE_KEYS.SKIPPED, 'true');
    expect(await introAhead()).toBe(false);
  });

  it('is false for somebody who left in the middle: that step may stay open for days', async () => {
    await AsyncStorage.setItem(TUTORIAL_STORAGE_KEYS.CURRENT_STEP, '1');
    expect(await introAhead()).toBe(true);
    await AsyncStorage.setItem(TUTORIAL_STORAGE_KEYS.CURRENT_STEP, '4');
    expect(await introAhead()).toBe(false);
  });

  it('is false where the storage cannot be read', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest
      .spyOn(AsyncStorage, 'multiGet')
      .mockRejectedValueOnce(new Error('disk'));
    expect(await introAhead()).toBe(false);
  });
});
