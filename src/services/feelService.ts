/**
 * Plays a moment of the feel vocabulary (src/constants/feel.ts): its taps through
 * hapticsService (which honours the "Haptic feedback" switch) and, at the rare big
 * moments, its sound. Moved from the Design Lab (feelPlayer.ts) in migration E2.
 *
 *   feel('saved');        // never impact()/notification() by hand in a converted screen
 *
 * SOUND: expo-audio (native module in the build since E0). One player per sound,
 * made shortly after the start (preloadSounds) or on first use, mixed with other
 * audio, the phone's silent switch wins. A sound never breaks the moment it belongs to: any failure is swallowed.
 * On a build without the native module the app stays silent instead of crashing.
 *
 * The sounds switch is stored like the haptics switch (same pattern as
 * setHapticsEnabled); so is the opt-in "Check sound" (default OFF).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import {
  impact,
  ImpactFeedbackStyle,
  isHapticsEnabled,
  notification,
  NotificationFeedbackType,
  selection,
} from './hapticsService';
import { FeelMoment, feelFor, SoundId, Tap } from '../constants/feel';

// --- The sounds switch ------------------------------------------------------------

const STORAGE_KEY = '@sounds_enabled';
export const SOUNDS_CHANGED_EVENT = 'soundsEnabledChanged';

const CHECK_SOUND_KEY = '@check_sound_enabled';
export const CHECK_SOUND_CHANGED_EVENT = 'checkSoundEnabledChanged';

let soundsOn = true; // default ON
let checkSoundOn = false; // default OFF: daily actions are silent unless asked for

/** Load the persisted preferences. Call once at app startup (next to initHaptics). */
export async function initSounds(): Promise<void> {
  try {
    const value = await AsyncStorage.getItem(STORAGE_KEY);
    if (value !== null) soundsOn = value === 'true';
    checkSoundOn = (await AsyncStorage.getItem(CHECK_SOUND_KEY)) === 'true';
  } catch (error) {
    console.error('[feelService] Failed to load the sounds preference:', error);
  }
}

export function isSoundsEnabled(): boolean {
  return soundsOn;
}

export async function setSoundsEnabled(value: boolean): Promise<void> {
  soundsOn = value;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, value ? 'true' : 'false');
  } catch (error) {
    console.error(
      '[feelService] Failed to persist the sounds preference:',
      error
    );
  }
  DeviceEventEmitter.emit(SOUNDS_CHANGED_EVENT, value);
}

/** The tick when a habit is checked. Plays only while the sounds are on, too. */
export function isCheckSoundEnabled(): boolean {
  return checkSoundOn;
}

export async function setCheckSoundEnabled(value: boolean): Promise<void> {
  checkSoundOn = value;
  try {
    await AsyncStorage.setItem(CHECK_SOUND_KEY, value ? 'true' : 'false');
  } catch (error) {
    console.error(
      '[feelService] Failed to persist the check sound preference:',
      error
    );
  }
  DeviceEventEmitter.emit(CHECK_SOUND_CHANGED_EVENT, value);
}

// --- Touch ------------------------------------------------------------------------

function playTap(tap: Tap): void {
  switch (tap) {
    case 'selection':
      return selection();
    case 'light':
      return impact(ImpactFeedbackStyle.Light);
    case 'medium':
      return impact(ImpactFeedbackStyle.Medium);
    case 'heavy':
      return impact(ImpactFeedbackStyle.Heavy);
    case 'success':
      return notification(NotificationFeedbackType.Success);
    case 'warning':
      return notification(NotificationFeedbackType.Warning);
  }
}

// --- Sound ------------------------------------------------------------------------

const SOURCES: Record<SoundId, number> = {
  celebrate: require('../../assets/sounds/celebrate.m4a'),
  chapter: require('../../assets/sounds/chapter.m4a'),
  complete: require('../../assets/sounds/complete.m4a'),
  boost: require('../../assets/sounds/boost.m4a'),
  dayDone: require('../../assets/sounds/dayDone.m4a'),
  levelUp: require('../../assets/sounds/levelUp.m4a'),
  check: require('../../assets/sounds/check.m4a'),
};
/**
 * Quiet: a sound under the moment, never over the user's music. The files are
 * levelled against each other already (assets/sounds/README.md), so one volume.
 */
const VOLUME = 0.5;
/** Nobody reads the players' status; the default 500 ms would wake JS for it. */
const STATUS_INTERVAL_MS = 10_000;

type Player = {
  volume: number;
  play: () => void;
  seekTo: (seconds: number) => Promise<void>;
};
type AudioModule = {
  createAudioPlayer: (
    source: number,
    options?: { updateInterval?: number }
  ) => Player;
  setAudioModeAsync: (mode: object) => Promise<void>;
};

let audio: AudioModule | null | undefined;
const players: Partial<Record<SoundId, Player>> = {};

/**
 * Loaded on first use, inside a try: a build without expo-audio stays silent
 * instead of crashing at import time.
 */
function audioModule(): AudioModule | null {
  if (audio !== undefined) return audio;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const loaded = require('expo-audio') as AudioModule;
    audio = loaded;
    // Mix with whatever plays (no ducking, no pause); the silent switch wins.
    void loaded
      .setAudioModeAsync({
        playsInSilentMode: false,
        interruptionMode: 'mixWithOthers',
        shouldPlayInBackground: false,
        allowsRecording: false,
      })
      .catch(() => undefined);
  } catch {
    audio = null;
  }
  return audio;
}

/** The sound's one player, made when missing. May throw (no audio session). */
function playerFor(sound: SoundId): Player | null {
  const ready = players[sound];
  if (ready) return ready;
  const module = audioModule();
  if (!module) return null;
  const player = module.createAudioPlayer(SOURCES[sound], {
    updateInterval: STATUS_INTERVAL_MS,
  });
  player.volume = VOLUME;
  players[sound] = player;
  return player;
}

/** The likeliest first sound comes first. */
const PRELOAD_ORDER: readonly SoundId[] = [
  'check',
  'levelUp',
  'dayDone',
  'celebrate',
  'boost',
  'complete',
  'chapter',
];
const PRELOAD_GAP_MS = 150;

/**
 * Make the players ahead, so the first sound does not lag behind its moment.
 * Call once the start is over; one player at a time, never two in one frame.
 * Only what the switches allow; the rest is still made on first use.
 */
export function preloadSounds(): void {
  const next = (i: number) => {
    const sound = PRELOAD_ORDER[i];
    if (!sound || !soundsOn) return;
    try {
      if (sound !== 'check' || checkSoundOn) playerFor(sound);
    } catch (error) {
      if (__DEV__) console.warn('[feelService] preload failed', sound, error);
    }
    setTimeout(() => next(i + 1), PRELOAD_GAP_MS);
  };
  next(0);
}

function playSound(sound: SoundId): void {
  try {
    const p = playerFor(sound);
    if (!p) return;
    // From the start every time (the same sound may come twice in a row).
    p.seekTo(0)
      .catch(() => undefined)
      .then(() => p.play())
      // A sound that fails to start must not surface as an unhandled rejection.
      .catch(error => {
        if (__DEV__) console.warn('[feelService] sound failed', sound, error);
      });
  } catch (error) {
    // A sound must never break the moment it belongs to.
    if (__DEV__) console.warn('[feelService] sound failed', sound, error);
  }
}

// --- The one entry point ------------------------------------------------------------

/** Feel a moment: its pattern of taps and, at the big moments, its sound. */
export function feel(moment: FeelMoment): void {
  const { pattern, sound } = feelFor(moment, {
    haptics: isHapticsEnabled(),
    sounds: soundsOn,
    checkSound: checkSoundOn,
  });
  for (const step of pattern) {
    if (step.at === 0) playTap(step.tap);
    else setTimeout(() => playTap(step.tap), step.at);
  }
  if (sound) playSound(sound);
}
