/**
 * When the privacy windows of a first launch come (ConsentAfterIntro): in a calm moment on a
 * tab, never over something the user has just opened.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { openPanel, overlayStore } from '@/src/components/ui/overlayRegistry';
import { windowOpen } from '@/src/components/moments/stage';
import { CALM_MS, ConsentAfterIntro, NO_INTRO_MS } from '../ConsentAfterIntro';

jest.unmock('react-native');
let mockState = 'waiting';
const mockAsk = jest.fn();
jest.mock('@/src/services/startup', () => ({
  useConsentState: () => mockState,
  askForConsentNow: () => mockAsk(),
}));
let mockTutorial = { isCompleted: true, isActive: false };
let mockWelcome = false;
jest.mock('@/src/contexts/TutorialContext', () => ({
  useTutorial: () => ({
    state: mockTutorial,
    showOnboardingWelcome: mockWelcome,
  }),
}));
let mockPath = '/';
jest.mock('expo-router', () => ({
  usePathname: () => mockPath,
  useIsFocused: () => true,
}));
let mockKeyboard: number | null = null;
jest.mock('@/src/components/onboarding/sky', () => ({
  useKeyboardTop: () => mockKeyboard,
}));

/** The phone says that the app went away, or is back. */
let change: (state: string) => void = () => {};
const pass = (ms: number) =>
  act(async () => void (await jest.advanceTimersByTimeAsync(ms)));

beforeEach(() => {
  jest.useFakeTimers();
  mockAsk.mockClear();
  mockState = 'waiting';
  mockTutorial = { isCompleted: true, isActive: false };
  mockWelcome = false;
  mockPath = '/';
  mockKeyboard = null;
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((
    _event: string,
    heard: (state: string) => void
  ) => {
    change = heard;
    return { remove: () => {} };
  }) as never);
});
afterEach(() => {
  act(() => {
    windowOpen.set(false);
    openPanel.close = null;
    while (overlayStore.covered()) overlayStore.close();
  });
  jest.useRealTimers();
});

it('asks once Home has been calm for a while', async () => {
  render(<ConsentAfterIntro />);
  await pass(CALM_MS - 50);
  expect(mockAsk).not.toHaveBeenCalled();
  await pass(100);
  expect(mockAsk).toHaveBeenCalledTimes(1);
});

it.each([
  [
    'the intro is still on',
    () => (mockTutorial = { isCompleted: false, isActive: true }),
  ],
  [
    'the intro has not begun yet',
    () => (mockTutorial = { isCompleted: false, isActive: false }),
  ],
  ['the welcome is up', () => (mockWelcome = true)],
  ['"How it all works" is open', () => (mockPath = '/how-it-works')],
  ['somebody writes', () => (mockKeyboard = 500)],
  ['nothing waits for it', () => (mockState = 'idle')],
  ['a sheet is open', () => overlayStore.open()],
  ['a window is open', () => windowOpen.set(true)],
  ['the level panel is open', () => (openPanel.close = () => {})],
])('does not ask while %s', async (_what, busy) => {
  busy();
  render(<ConsentAfterIntro />);
  await pass(CALM_MS * 3);
  expect(mockAsk).not.toHaveBeenCalled();
});

it('gives somebody who comes back to the app the whole wait again', async () => {
  render(<ConsentAfterIntro />);
  await pass(CALM_MS - 500);
  act(() => change('background'));
  await pass(CALM_MS * 2);
  act(() => change('active'));
  await pass(CALM_MS - 500);
  expect(mockAsk).not.toHaveBeenCalled();
  await pass(600);
  expect(mockAsk).toHaveBeenCalledTimes(1);
});

it('asks in the end also where the intro never came', async () => {
  mockTutorial = { isCompleted: false, isActive: false };
  render(<ConsentAfterIntro />);
  await pass(NO_INTRO_MS + 100);
  expect(mockAsk).toHaveBeenCalledTimes(1);
});

it('starts the wait again after something was open', async () => {
  const view = render(<ConsentAfterIntro />);
  await pass(CALM_MS - 500);
  act(() => overlayStore.open());
  await pass(1000);
  act(() => overlayStore.close());
  view.rerender(<ConsentAfterIntro />);
  await pass(CALM_MS - 100);
  expect(mockAsk).not.toHaveBeenCalled();
  await pass(200);
  expect(mockAsk).toHaveBeenCalledTimes(1);
});
