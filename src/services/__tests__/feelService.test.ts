/**
 * feelService: the switches decide what plays, one player per sound, and a
 * failing sound never breaks the moment (migration E2, R-35).
 */
const mockSelection = jest.fn();
const mockImpact = jest.fn();
const mockNotification = jest.fn();
let mockHapticsOn = true;

jest.mock('../hapticsService', () => ({
  selection: () => mockSelection(),
  impact: (style: string) => mockImpact(style),
  notification: (type: string) => mockNotification(type),
  isHapticsEnabled: () => mockHapticsOn,
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning' },
}));

// iOS: Android's own player is not in the build (androidSounds.test.ts).
jest.mock('../androidSounds', () => ({ androidSounds: () => null }));
const mockPlay = jest.fn();
const mockPause = jest.fn();
const mockSeek = jest.fn((_seconds: number) => Promise.resolve());
const mockCreatePlayer = jest.fn((_source?: unknown, _options?: unknown) => ({
  volume: 1,
  duration: 1.9,
  play: mockPlay,
  pause: mockPause,
  seekTo: mockSeek,
}));
jest.mock(
  'expo-audio',
  () => ({
    createAudioPlayer: mockCreatePlayer,
    setAudioModeAsync: () => Promise.resolve(),
  }),
  { virtual: true }
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  feel,
  initSounds,
  isCheckSoundEnabled,
  isSoundsEnabled,
  setCheckSoundEnabled,
  setSoundsEnabled,
} from '../feelService';

const flush = () => new Promise(resolve => setImmediate(resolve));

beforeEach(async () => {
  jest.clearAllMocks();
  mockHapticsOn = true;
  await setSoundsEnabled(true);
  await setCheckSoundEnabled(false);
});

describe('feel()', () => {
  it('plays the pattern: the first tap at once, the rest on time', () => {
    jest.useFakeTimers();
    try {
      feel('chapter'); // light, medium @110, heavy @220
      expect(mockImpact.mock.calls).toEqual([['light']]);
      jest.advanceTimersByTime(220);
      expect(mockImpact.mock.calls).toEqual([['light'], ['medium'], ['heavy']]);
    } finally {
      jest.useRealTimers();
    }
  });

  it('keeps an everyday moment silent', async () => {
    feel('saved');
    await flush();
    expect(mockNotification).toHaveBeenCalledWith('success');
    expect(mockPlay).not.toHaveBeenCalled();
  });

  it('plays the sound of a big moment with one player per sound', async () => {
    feel('trophyWindow');
    await flush();
    feel('trophyWindow');
    await flush();
    expect(mockCreatePlayer).toHaveBeenCalledTimes(1);
    expect(mockPlay).toHaveBeenCalledTimes(2);
  });

  it('follows the switches', async () => {
    mockHapticsOn = false;
    await setSoundsEnabled(false);
    feel('multiplierOn');
    await flush();
    expect(mockImpact).not.toHaveBeenCalled();
    expect(mockNotification).not.toHaveBeenCalled();
    expect(mockPlay).not.toHaveBeenCalled();
  });

  it('never lets a failing sound break the moment', async () => {
    mockCreatePlayer.mockImplementationOnce(() => {
      throw new Error('no audio session');
    });
    expect(() => feel('goalDone')).not.toThrow();
    await flush();
    expect(mockImpact).toHaveBeenCalledWith('medium');
  });
});

describe('leaving the app', () => {
  it('ends a sound still playing, so its rest does not play on return', async () => {
    const { AppState } = require('react-native');
    const listen = jest.spyOn(AppState, 'addEventListener');
    let service!: typeof import('../feelService');
    jest.isolateModules(() => {
      jest.doMock('react-native', () => ({ AppState, DeviceEventEmitter: { emit: () => {} } }));
      service = require('../feelService');
    });
    const now = jest.spyOn(Date, 'now').mockReturnValue(100_000);
    service.feel('dayDone');
    await flush();
    const goTo = listen.mock.calls.at(-1)![1] as (state: string) => void;
    mockSeek.mockClear();

    goTo('active');
    expect(mockPause).not.toHaveBeenCalled();
    goTo('background');
    expect(mockPause).toHaveBeenCalledTimes(1);
    expect(mockSeek.mock.calls).toEqual([[1.9]]);

    // A sound long over is left alone.
    service.feel('dayDone');
    await flush();
    now.mockReturnValue(200_000);
    goTo('background');
    expect(mockPause).toHaveBeenCalledTimes(1);
    now.mockRestore();
    listen.mockRestore();
    jest.dontMock('react-native');
  });
});

describe('the check sound', () => {
  it('is silent until switched on, then ticks on a check only', async () => {
    feel('check');
    await flush();
    expect(mockPlay).not.toHaveBeenCalled();

    await setCheckSoundEnabled(true);
    feel('uncheck');
    await flush();
    expect(mockPlay).not.toHaveBeenCalled();
    feel('check');
    await flush();
    expect(mockPlay).toHaveBeenCalledTimes(1);
  });

  it('is stored, loaded, and off for whoever never touched it', async () => {
    await setCheckSoundEnabled(true);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@check_sound_enabled',
      'true'
    );
    (AsyncStorage.getItem as jest.Mock)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    await initSounds();
    expect(isSoundsEnabled()).toBe(true);
    expect(isCheckSoundEnabled()).toBe(false);
  });
});

describe('preloadSounds()', () => {
  /** A fresh module: the players of the other tests do not count. */
  const fresh = () => {
    let service!: typeof import('../feelService');
    jest.isolateModules(() => {
      service = require('../feelService');
    });
    return service;
  };

  it('makes the players one by one, without playing or the unasked tick', () => {
    jest.useFakeTimers();
    try {
      fresh().preloadSounds();
      expect(mockCreatePlayer.mock.calls.length).toBeLessThanOrEqual(1);
      jest.runAllTimers();
      expect(mockCreatePlayer).toHaveBeenCalledTimes(6); // all but the tick
      expect(mockPlay).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('makes nothing with the sounds off', async () => {
    const service = fresh();
    await service.setSoundsEnabled(false);
    service.preloadSounds();
    expect(mockCreatePlayer).not.toHaveBeenCalled();
  });
});

describe('the sounds switch', () => {
  it('is stored and loaded like the haptics switch', async () => {
    await setSoundsEnabled(false);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@sounds_enabled',
      'false'
    );
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce('false');
    await setSoundsEnabled(true);
    await initSounds();
    expect(isSoundsEnabled()).toBe(false);
  });
});
