/**
 * Android plays the moment sounds with our own native module (modules/selfrise-sounds):
 * expo-audio does not know the silent mode there. What the module itself does was heard and
 * read out in the emulator (technical-guides:Design-System.md); here is its wiring.
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const mockNative = { load: jest.fn(), play: jest.fn(), stop: jest.fn() };
let mockInBuild = true;
jest.mock('expo-modules-core', () => ({
  requireOptionalNativeModule: (name: string) => (mockInBuild && name === 'SelfriseSounds' ? mockNative : null),
}));
let mockAsset: { uri: string; localUri: string | null; downloadAsync: () => Promise<void> };
jest.mock('expo-asset', () => ({ Asset: { fromModule: () => mockAsset } }));

import { androidSounds } from '../androidSounds';

const PACKED = 'file:///android_res/raw/assets_sounds_check.m4a';
beforeEach(() => {
  jest.clearAllMocks();
  mockInBuild = true;
  mockAsset = { uri: PACKED, localUri: null, downloadAsync: jest.fn(async () => {}) };
});

it('is left out where the build has no such module (iOS)', () => {
  mockInBuild = false;
  expect(androidSounds()).toBeNull();
});

it('reads a sound packed in the app at once and plays it at its volume', async () => {
  const player = androidSounds()!.createAudioPlayer(7);
  expect(mockNative.load.mock.calls).toEqual([['7', PACKED]]);
  player.volume = 0.5;
  await player.seekTo(0);
  player.play();
  player.pause();
  expect(mockNative.play.mock.calls).toEqual([['7', 0.5]]);
  expect(mockNative.stop.mock.calls).toEqual([['7']]);
});

it('fetches it first in a development build, and waits with the first play', async () => {
  mockAsset.uri = 'http://localhost:8081/assets/check.m4a';
  let arrive!: () => void;
  mockAsset.downloadAsync = () =>
    new Promise(resolve => {
      arrive = () => {
        mockAsset.localUri = 'file:///cache/check.m4a';
        resolve();
      };
    });
  const player = androidSounds()!.createAudioPlayer(7);
  const ready = player.seekTo(0);
  expect(mockNative.load).not.toHaveBeenCalled();
  arrive();
  await ready;
  expect(mockNative.load.mock.calls).toEqual([['7', 'file:///cache/check.m4a']]);
});

describe('the native module', () => {
  const root = path.resolve(__dirname, '../../..');
  const folder = path.join(root, 'modules/selfrise-sounds');

  it('reaches the EAS build: git ignores android/ folders, but not this one', () => {
    const file = 'modules/selfrise-sounds/android/build.gradle';
    expect(fs.existsSync(path.join(root, file))).toBe(true);
    // check-ignore answers with exit code 1 for a file that is not ignored.
    expect(() => execFileSync('git', ['check-ignore', '-q', file], { cwd: root })).toThrow();
  });

  it('names a class that exists', () => {
    const config = JSON.parse(fs.readFileSync(path.join(folder, 'expo-module.config.json'), 'utf8'));
    const [name] = config.android.modules as string[];
    const file = path.join(folder, 'android/src/main/java', `${name!.replace(/\./g, '/')}.kt`);
    expect(fs.readFileSync(file, 'utf8')).toContain('Name("SelfriseSounds")');
  });
});
