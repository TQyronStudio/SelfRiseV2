/**
 * Android's player of the moment sounds: our own small native module
 * (modules/selfrise-sounds). expo-audio plays there as MEDIA — aloud in silent mode, and it
 * leaves a media session that may take the headset's buttons from the user's music
 * (found 2026-12-25). Here they play as the phone's own interface sounds.
 *
 * Shaped like the part of expo-audio feelService uses, so nothing else differs. Null on iOS
 * and in an Android build made before the module: expo-audio plays there.
 */
import type { AudioModule, Player } from './feelService';

interface NativeSounds {
  load: (name: string, uri: string) => void;
  play: (name: string, volume: number) => void;
  stop: (name: string) => void;
}

export function androidSounds(): AudioModule | null {
  /* eslint-disable @typescript-eslint/no-require-imports -- must not break a build without them */
  const { requireOptionalNativeModule } = require('expo-modules-core') as {
    requireOptionalNativeModule: <T>(name: string) => T | null;
  };
  const native = requireOptionalNativeModule<NativeSounds>('SelfriseSounds');
  if (!native) return null;
  const { Asset } = require('expo-asset') as typeof import('expo-asset');
  /* eslint-enable @typescript-eslint/no-require-imports */

  return {
    createAudioPlayer: source => {
      const name = String(source);
      const asset = Asset.fromModule(source);
      // A development build has its files on the computer; a release build in itself.
      const loading = /^https?:/.test(asset.uri)
        ? asset.downloadAsync().then(() => native.load(name, asset.localUri ?? asset.uri))
        : Promise.resolve(native.load(name, asset.localUri ?? asset.uri));
      const player: Player = {
        volume: 1,
        // Always from the start, and leaving the app stops it for good: nothing to seek.
        duration: 0,
        seekTo: () => loading,
        play: () => native.play(name, player.volume),
        pause: () => native.stop(name),
      };
      return player;
    },
    // Mixing and the silent mode are given by the kind of sound.
    setAudioModeAsync: () => Promise.resolve(),
  };
}
