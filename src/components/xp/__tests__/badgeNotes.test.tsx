/**
 * What is beside the level badge (LevelBadgeLayer): the LEVEL UP tag, a quiet note and the panel
 * that grows out of the badge take turns. None of them covers, shuts or silences another.
 */
import React from 'react';
import { View } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { feel } from '@/src/services/feelService';
import { GamificationService } from '@/src/services/gamificationService';
import { openPanel } from '@/src/components/ui/overlayRegistry';
import { getXPRequiredForLevel } from '@/src/services/levelCalculation';
import { postTrophyNote } from '@/src/services/moments/noteBus';
import { emitAppEvent } from '@/src/utils/appEvents';
import { LevelBadgeLayer, useXpDisplay, XpDisplayProvider } from '../XpDisplay';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  const same = (value: unknown) => value;
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    Easing: { inOut: same, out: same, cubic: null, quad: null, linear: null },
    ReduceMotion: { Never: 'never' },
    useReducedMotion: () => true,
    useSharedValue: (value: unknown) => useRef({ value }).current,
    useAnimatedStyle: () => ({}),
    useAnimatedReaction: () => undefined,
    useDerivedValue: () => ({ value: null }),
    withTiming: (
      v: unknown,
      c?: { duration?: number },
      done?: (f: boolean) => void
    ) => {
      if (done) setTimeout(() => done(true), c?.duration ?? 0);
      return v;
    },
    withSpring: same,
    withDelay: (_: number, value: unknown) => value,
    withSequence: (...values: unknown[]) => values[values.length - 1],
    ZoomIn: { duration: () => null },
    ZoomOut: { duration: () => null },
  };
});
jest.mock('@shopify/react-native-skia', () => {
  const anything: unknown = new Proxy(() => anything, { get: () => anything });
  return {
    Canvas: 'Canvas',
    Circle: 'Circle',
    Group: 'Group',
    LinearGradient: 'LinearGradient',
    Path: 'Path',
    Picture: 'Picture',
    RadialGradient: 'RadialGradient',
    createPicture: () => null,
    vec: () => null,
    TileMode: {},
    Skia: anything,
  };
});
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (run: (...given: unknown[]) => void, ...given: unknown[]) =>
    run(...given),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native/Libraries/Utilities/BackHandler', () => {
  const B = {
    addEventListener: () => ({ remove: () => undefined }),
    exitApp: () => undefined,
  };
  return { __esModule: true, default: B, ...B };
});
jest.mock('react-native/Libraries/Utilities/Platform', () => {
  const P = {
    OS: 'ios',
    Version: '18',
    isTesting: true,
    constants: { reactNativeVersion: { major: 0, minor: 83, patch: 6 } },
    select: (o: Record<string, unknown>) =>
      o['ios'] ?? o['native'] ?? o['default'],
  };
  return { __esModule: true, default: P, ...P };
});
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useSegments: () => ['(tabs)'],
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: {}, mode: 'light' }),
}));
const mockNoWindows = { queuedTypes: [], queueLength: 0 };
jest.mock('@/src/contexts/ModalQueueContext', () => ({
  ModalPriority: {},
  useModalQueue: () => mockNoWindows,
}));
jest.mock('@/src/contexts/TutorialContext', () => ({
  useTutorial: () => ({ state: { isActive: false } }),
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('@/src/services/gamificationService', () => ({
  GamificationService: { getTotalXP: jest.fn() },
}));
let mockCovered = false;
jest.mock('@/src/components/ui', () => {
  const Pressable = 'PRESS',
    Text = 'TXT';
  return {
    typeStyle: () => ({}),
    useOverlayCovered: () => mockCovered,
    Arrive: 'Arrive',
    HelpSheet: 'HelpSheet',
    PressableScale: Pressable,
    RollingNumber: Text,
    AppText: Text,
  };
});
jest.mock('@/src/components/ui/TabBar', () => ({ TAB_BAR_HEIGHT: 0 }));
jest.mock('@/src/components/ui/TopRow', () => ({
  TOP_ROW_HEIGHT: 0,
  TOP_ROW_OFFSET: 0,
}));
jest.mock('@/src/components/xp/LevelPanel', () => {
  const real = jest.requireActual('@/src/components/xp/LevelPanel');
  return { ...real, LevelPanel: 'PANEL' };
});
jest.mock('@/src/components/xp/useBadgeMark', () => ({
  useBadgeMark: () => null,
}));
jest.mock('@/src/components/xp/useMultiplierState', () => ({
  useMultiplierState: () => ({ status: null, streakStartDate: null }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/src/services/xpMultiplierService', () => ({
  XPMultiplierService: {
    getActiveMultiplier: async () => ({ isActive: false }),
  },
}));

let badge: ReturnType<typeof useXpDisplay>;
let redraw: () => void;
function Page() {
  badge = useXpDisplay();
  [, redraw] = React.useReducer((n: number) => n + 1, 0);
  return <LevelBadgeLayer />;
}
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
/** An ordinary level from a tap. */
const levelUp = () =>
  act(async () => {
    (GamificationService.getTotalXP as jest.Mock).mockResolvedValue(
      getXPRequiredForLevel(15) + 15
    );
    emitAppEvent('xpGained', {
      amount: 25,
      source: 'habit_completion',
      timestamp: 0,
    } as never);
  });
const note = () =>
  act(async () =>
    postTrophyNote({
      items: [{ id: 't', rarity: 'common', icon: 'x', nameKey: 'NOTE' }],
      xp: 0,
      payers: [],
    })
  );
const sheet = (up: boolean) => {
  mockCovered = up;
  act(() => redraw());
};
const levelSounds = () =>
  (feel as jest.Mock).mock.calls.filter(([moment]) => moment === 'levelUp')
    .length;

/** Views know where they are (all of them share this mock): the note ends once it is measured. */
function measured() {
  const { UNSAFE_getByType, unmount } = render(<View />);
  const { measureInWindow } = UNSAFE_getByType(View).instance;
  (measureInWindow as jest.Mock).mockImplementation(
    (done: (...box: number[]) => void) => done(0, 0, 390, 844)
  );
  unmount();
}

let clock = Date.now();
const open = async () => {
  measured();
  (GamificationService.getTotalXP as jest.Mock).mockResolvedValue(
    getXPRequiredForLevel(15) - 10
  );
  const view = render(
    <XpDisplayProvider>
      <Page />
    </XpDisplayProvider>
  );
  await pass(10);
  return {
    ...view,
    noteShows: () => view.queryAllByText('NOTE').length > 0,
    panelShows: () => view.UNSAFE_queryAllByType('PANEL' as never).length > 0,
    tapTag: () =>
      act(() =>
        fireEvent.press(
          view.getAllByLabelText('gamification.badge.levelUpLabel')[0]!
        )
      ),
  };
};
beforeEach(() => {
  jest.useFakeTimers({ now: (clock += 60_000) });
  mockCovered = false;
  (feel as jest.Mock).mockClear();
});
afterEach(() => jest.useRealTimers());

it('the note comes after the tag', async () => {
  const view = await open();
  await levelUp();
  await note();
  await pass(2900);
  expect(view.noteShows()).toBe(false);
  await pass(100);
  expect(view.noteShows()).toBe(true);
  view.unmount();
});

it('the panel opened from the tag stays as long as the user wants; then the note comes', async () => {
  const view = await open();
  await levelUp();
  await note();
  await pass(1000);
  view.tapTag();
  await pass(10_000);
  expect(view.panelShows()).toBe(true);
  expect(view.noteShows()).toBe(false);
  act(() => openPanel.close?.());
  await pass(300);
  expect(view.panelShows()).toBe(false);
  expect(view.noteShows()).toBe(true);
  view.unmount();
});

it('a level reached under a note has its tag after it', async () => {
  const view = await open();
  await note();
  await pass(50);
  await levelUp();
  await pass(2000);
  expect(view.noteShows()).toBe(true);
  expect(badge).toMatchObject({ level: 15, tagKey: 0 });
  await pass(2000);
  expect(view.noteShows()).toBe(false);
  expect(badge.tagKey).toBe(1);
  expect(levelSounds()).toBe(1);
  view.unmount();
});

it('a sheet that opens over the note: the tag waits until it is closed, and is silent before', async () => {
  const view = await open();
  await note();
  await pass(50);
  await levelUp();
  sheet(true);
  await pass(5000);
  expect(badge.tagKey).toBe(0);
  expect(levelSounds()).toBe(0);
  sheet(false);
  await pass(10);
  expect(badge.tagKey).toBe(1);
  expect(levelSounds()).toBe(1);
  view.unmount();
});
