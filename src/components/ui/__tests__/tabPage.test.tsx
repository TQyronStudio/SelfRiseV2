/**
 * A tap on the tab that is already open (tabPage.ts): the page scrolls to its top only with
 * nothing open over it; an open level panel takes the tap and closes.
 */
import { renderHook } from '@testing-library/react-native';
import { openPanel, overlayStore } from '../overlayRegistry';
import { useTabReselect } from '../tabPage';

let mockPress = () => {};
let mockFocused = true;
jest.mock('@react-navigation/native', () => {
  const navigation = {
    isFocused: () => mockFocused,
    addListener: (_type: string, listener: () => void) => {
      mockPress = listener;
      return () => {};
    },
  };
  return { useNavigation: () => navigation, useIsFocused: () => true };
});
jest.mock('react-native-reanimated', () => ({ useReducedMotion: () => false }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));

const toTop = jest.fn();
beforeEach(() => {
  mockFocused = true;
  toTop.mockClear();
  renderHook(() => useTabReselect(toTop, 0));
});
afterEach(() => {
  openPanel.close = null;
  while (overlayStore.covered()) overlayStore.close();
});

it('scrolls the open page to its top', () => {
  mockPress();
  expect(toTop).toHaveBeenCalledTimes(1);
});

it('does nothing under a sheet, nor for a tab just being opened', () => {
  overlayStore.open();
  mockPress();
  overlayStore.close();
  mockFocused = false;
  mockPress();
  expect(toTop).not.toHaveBeenCalled();
});

it('closes an open level panel and leaves the page where it is', () => {
  openPanel.close = jest.fn();
  mockPress();
  expect(openPanel.close).toHaveBeenCalledTimes(1);
  expect(toTop).not.toHaveBeenCalled();
});
