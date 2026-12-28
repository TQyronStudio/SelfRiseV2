/**
 * What rides on the keyboard stands right on it (useKeyboardLift). On Android the place of a
 * view "in the window" counts from under the status bar, the keyboard's from the top of the
 * screen: the bar stood that much too low, its button under the keys (2026-12-28).
 */
import React, { useRef } from 'react';
import { DeviceEventEmitter, Keyboard, Platform, View } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { BottomSheet, useKeyboardLift } from '../sheets';

jest.unmock('react-native');
const mockLift = { value: 0 };
/** How long each ride takes. */
const mockRides: number[] = [];
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView', createAnimatedComponent: (c: unknown) => c },
  Easing: { out: () => null, cubic: null },
  interpolate: () => 0,
  useAnimatedStyle: () => ({}),
  useReducedMotion: () => false,
  useSharedValue: () => mockLift,
  withSpring: (to: number) => to,
  withTiming: (to: number, { duration }: { duration: number }) => {
    mockRides.push(duration);
    return to;
  },
}));
jest.mock('react-native-worklets', () => ({ scheduleOnRN: jest.fn() }));
jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: () => null,
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: () => null }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: {} }),
}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('../dragToClose', () => ({ useDragToClose: jest.fn() }));
jest.mock('../overlayRegistry', () => ({
  useOverlayBack: jest.fn(),
  useOverlayCover: jest.fn(),
}));
jest.mock('../primitives', () => ({
  AppText: () => null,
  PressableScale: () => null,
}));
jest.mock('../TopRow', () => ({ TOP_ROW_HEIGHT: 44, TOP_ROW_OFFSET: 8 }));
jest.mock('../touchTravel', () => ({ TOUCH_TRAVEL: {} }));
jest.mock('../../ads/bannerGate', () => ({
  insetWithoutBanner: (x: number) => x,
  useHoldBannerOff: jest.fn(),
}));

const STATUS_BAR = 52;
const NAVIGATION = 24;

function Page() {
  const page = useRef<View>(null);
  useKeyboardLift(page, NAVIGATION);
  return <View ref={page} />;
}

/** The page fills the whole screen, 914 high. All views share these two, so before it opens. */
const wholeScreen = (statusBar: number) => {
  type Done = (...at: number[]) => void;
  const { unmount } = render(<View />);
  const { measure, measureInWindow } = screen.UNSAFE_getByType(View).instance;
  (measure as jest.Mock).mockImplementation((done: Done) =>
    done(0, 0, 411, 914, 0, 0)
  );
  (measureInWindow as jest.Mock).mockImplementation((done: Done) =>
    done(0, -statusBar, 411, 914)
  );
  unmount();
};
const KEYS = { screenX: 0, screenY: 578, width: 411, height: 312 };
const ON_IT = 914 - 578 - NAVIGATION;
const tell = (event: string, endCoordinates = KEYS, duration?: number) =>
  act(async () => {
    DeviceEventEmitter.emit(event, { endCoordinates, duration });
  });

const system = Platform.OS;
beforeEach(() => {
  mockLift.value = 0;
  mockRides.length = 0;
});
afterEach(() => {
  Platform.OS = system;
  jest.restoreAllMocks();
});

it.each([
  ['ios', 'keyboardWillShow', 'keyboardWillHide', 0],
  ['android', 'keyboardDidShow', 'keyboardDidHide', STATUS_BAR],
] as const)(
  'stands right on the keyboard on %s',
  async (os, shown, hidden, statusBar) => {
    Platform.OS = os;
    wholeScreen(statusBar);
    render(<Page />);
    await tell(shown);
    expect(mockLift.value).toBe(ON_IT);
    await tell(hidden);
    expect(mockLift.value).toBe(0);
  }
);

it('goes up with the keyboard, and down after it: faster, it sank under the keys', async () => {
  wholeScreen(0);
  render(<Page />);
  await tell('keyboardWillShow', KEYS, 250);
  await tell('keyboardWillHide', KEYS, 250);
  expect(mockRides).toEqual([250, 325]);
});

it('stays down for the empty keyboard an iPad tells of when it has a real one', async () => {
  wholeScreen(0);
  render(<Page />);
  const none = { screenX: 0, screenY: 0, width: 0, height: 0 };
  await tell('keyboardWillShow', none);
  expect(mockLift.value).toBe(0);
  await tell('keyboardWillShow');
  await tell('keyboardWillShow', none);
  expect(mockLift.value).toBe(0);
});

it('asks for a keyboard that has stayed up on Android, where nobody tells a new page', async () => {
  const up = jest.spyOn(Keyboard, 'metrics').mockReturnValue(KEYS);
  Platform.OS = 'android';
  wholeScreen(STATUS_BAR);
  render(<Page />);
  expect(mockLift.value).toBe(ON_IT);
  await tell('keyboardDidHide');
  expect(mockLift.value).toBe(0);
  // iOS tells every page; there it may be just leaving, and the bar would stay in the air.
  Platform.OS = 'ios';
  render(<Page />);
  expect(mockLift.value).toBe(0);
  up.mockReturnValue(undefined);
  Platform.OS = 'android';
  render(<Page />);
  expect(mockLift.value).toBe(0);
});

describe('a bottom sheet', () => {
  const opened = (props: { keyboardAware?: boolean }) => {
    const away = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
    render(
      <BottomSheet
        bottomInset={0}
        onClosed={() => undefined}
        label="Close"
        {...props}
      >
        {() => null}
      </BottomSheet>
    );
    return away.mock.calls.length;
  };

  it('does not come up behind the keyboard of a search', () => {
    expect(opened({})).toBe(1);
  });

  it('keeps the keyboard it rides on', () => {
    expect(opened({ keyboardAware: true })).toBe(0);
  });
});
