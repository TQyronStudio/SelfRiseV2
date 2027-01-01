/**
 * The level-up listener (XpAnimationContext, trimmed in E26) opens the "new
 * chapter" window only when a level-up starts a new tier — never for an ordinary
 * level, never during the first-day guide, and only once when the trophies of
 * the same action already showed that chapter.
 */
import React from 'react';
import { DeviceEventEmitter } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render } from '@testing-library/react-native';
import { XpAnimationProvider } from '../XpAnimationContext';
import { claimChapter, resetChapterClaims } from '../../services/moments/chapterShown';
import { TUTORIAL_STORAGE_KEYS } from '../../constants/tutorialStorageKeys';

const mockEnqueue = jest.fn();
jest.mock('../ModalQueueContext', () => ({
  useModalQueue: () => ({ enqueue: mockEnqueue }),
  ModalPriority: { LEVEL_UP: 42 },
}));

// The test setup mocks DeviceEventEmitter: take the listener the provider registered.
const addListener = DeviceEventEmitter.addListener as unknown as jest.Mock;
function listener(): (event: unknown) => Promise<void> {
  const call = [...addListener.mock.calls].reverse().find(([name]) => name === 'levelUp');
  if (!call) throw new Error('no levelUp listener registered');
  return call[1];
}

async function levelUp(previousLevel: number, newLevel: number) {
  const handle = listener();
  await act(async () => {
    await handle({ previousLevel, newLevel, levelTitle: 'Title' });
  });
  // The handler reads storage, then waits for the trophy batch and for the sparks.
  await act(async () => {
    await jest.advanceTimersByTimeAsync(2000);
  });
}

beforeEach(async () => {
  jest.useFakeTimers();
  resetChapterClaims();
  mockEnqueue.mockClear();
  addListener.mockClear();
  await AsyncStorage.setItem(TUTORIAL_STORAGE_KEYS.COMPLETED, 'true');
});

afterEach(async () => {
  jest.useRealTimers();
  await AsyncStorage.clear();
});

it('opens the chapter window when a level-up enters a new tier', async () => {
  const view = render(<XpAnimationProvider>{null}</XpAnimationProvider>);
  await levelUp(10, 11);
  expect(mockEnqueue).toHaveBeenCalledTimes(1);
  expect(mockEnqueue).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'level_up', priority: 42, props: expect.objectContaining({ level: 11 }) })
  );
  view.unmount();
});

it('names the level the badge comes to when one reward jumps over several', async () => {
  const view = render(<XpAnimationProvider>{null}</XpAnimationProvider>);
  const handle = listener();
  // One event for each level, in one go (GamificationService).
  await act(async () => {
    for (let level = 17; level <= 23; level++) {
      void handle({ previousLevel: level - 1, newLevel: level, levelTitle: 'Title' });
    }
    await jest.advanceTimersByTimeAsync(2000);
  });
  expect(mockEnqueue.mock.calls.map(([modal]) => modal.props)).toEqual([{ level: 23, tier: 'rare' }]);
  // Two chapters in one go: each names a level of its own.
  mockEnqueue.mockClear();
  resetChapterClaims();
  await act(async () => {
    for (let level = 20; level <= 42; level++) {
      void handle({ previousLevel: level - 1, newLevel: level, levelTitle: 'Title' });
    }
    await jest.advanceTimersByTimeAsync(2000);
  });
  expect(mockEnqueue.mock.calls.map(([modal]) => modal.props.level)).toEqual([21, 42]);
  view.unmount();
});

it('lets the sparks reach the badge first (they need 1.3 to 1.6 s)', async () => {
  const view = render(<XpAnimationProvider>{null}</XpAnimationProvider>);
  const handle = listener();
  await act(async () => {
    await handle({ previousLevel: 10, newLevel: 11, levelTitle: 'Title' });
    await jest.advanceTimersByTimeAsync(1500);
  });
  expect(mockEnqueue).not.toHaveBeenCalled();
  await act(async () => {
    await jest.advanceTimersByTimeAsync(200);
  });
  expect(mockEnqueue).toHaveBeenCalledTimes(1);
  view.unmount();
});

it('stays quiet for a level inside the same tier', async () => {
  const view = render(<XpAnimationProvider>{null}</XpAnimationProvider>);
  await levelUp(11, 12);
  expect(mockEnqueue).not.toHaveBeenCalled();
  view.unmount();
});

it('stays quiet while the first-day guide runs', async () => {
  await AsyncStorage.removeItem(TUTORIAL_STORAGE_KEYS.COMPLETED);
  const view = render(<XpAnimationProvider>{null}</XpAnimationProvider>);
  await levelUp(10, 11);
  expect(mockEnqueue).not.toHaveBeenCalled();
  view.unmount();
});

it('stays quiet when the trophies already showed this chapter', async () => {
  const view = render(<XpAnimationProvider>{null}</XpAnimationProvider>);
  expect(claimChapter(21)).toBe(true); // the trophies' chapter window
  await levelUp(20, 21);
  expect(mockEnqueue).not.toHaveBeenCalled();
  view.unmount();
});

it('claims the chapter when it comes first, so late trophies do not show it again', async () => {
  const view = render(<XpAnimationProvider>{null}</XpAnimationProvider>);
  await levelUp(20, 21);
  expect(mockEnqueue).toHaveBeenCalledTimes(1);
  expect(claimChapter(21)).toBe(false); // the trophies step back to their ordinary window
  view.unmount();
});

it('stops listening when it unmounts', () => {
  const view = render(<XpAnimationProvider>{null}</XpAnimationProvider>);
  const subscription = addListener.mock.results.find((_, i) => addListener.mock.calls[i]![0] === 'levelUp')!.value;
  expect(subscription.remove).not.toHaveBeenCalled();
  view.unmount();
  expect(subscription.remove).toHaveBeenCalledTimes(1);
});
