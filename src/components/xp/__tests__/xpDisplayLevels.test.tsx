/**
 * What the level badge celebrates (XpDisplay.tsx): an ordinary level gets its LEVEL UP tag
 * and sound, a level that opens a new chapter leaves both to its window; and after the
 * intro, which has shown the first day's level itself, nothing plays again.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { feel } from '@/src/services/feelService';
import { GamificationService } from '@/src/services/gamificationService';
import { getXPRequiredForLevel } from '@/src/services/levelCalculation';
import { emitAppEvent } from '@/src/utils/appEvents';
import { useKnownXp, useXpDisplay, XpDisplayProvider } from '../XpDisplay';

jest.unmock('react-native');
let mockStill = true;
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  const same = (value: unknown) => value;
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    Easing: { inOut: same, out: same, cubic: null, quad: null, linear: null },
    ReduceMotion: { Never: 'never' },
    useReducedMotion: () => mockStill,
    useSharedValue: (value: unknown) => useRef({ value }).current,
    useAnimatedStyle: () => ({}),
    useAnimatedReaction: () => undefined,
    useDerivedValue: () => ({ value: null }),
    withTiming: same,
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
jest.mock('react-native-worklets', () => ({ scheduleOnRN: (run: () => void) => run() }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-router', () => ({ useRouter: () => ({}), useSegments: () => [] }));
jest.mock('@/src/contexts/ThemeContext', () => ({ useDesign: () => ({ c: {}, mode: 'light' }) }));
jest.mock('@/src/contexts/ModalQueueContext', () => ({
  ModalPriority: {},
  useModalQueue: () => ({ queuedTypes: [], queueLength: 0 }),
}));
jest.mock('@/src/contexts/TutorialContext', () => ({ useTutorial: () => ({ state: {} }) }));
jest.mock('@/src/hooks/useI18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('@/src/services/gamificationService', () => ({ GamificationService: { getTotalXP: jest.fn() } }));
jest.mock('@/src/components/moments/sunriseWait', () => ({ sunriseHoldsWindow: () => false }));
jest.mock('@/src/components/ui', () => ({ typeStyle: () => ({}), useOverlayCovered: () => false }));
jest.mock('@/src/components/ui/TabBar', () => ({ TAB_BAR_HEIGHT: 0 }));
jest.mock('@/src/components/ui/TopRow', () => ({ TOP_ROW_HEIGHT: 0, TOP_ROW_OFFSET: 0 }));
jest.mock('../LevelPanel', () => ({}));
jest.mock('../useBadgeMark', () => ({}));
jest.mock('../useMultiplierState', () => ({}));

const stored = (xp: number) => (GamificationService.getTotalXP as jest.Mock).mockResolvedValue(xp);
let badge: ReturnType<typeof useXpDisplay>;
let shown: number | null = null;
function Look() {
  badge = useXpDisplay();
  shown = useKnownXp();
  return null;
}
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const gain = (amount: number) =>
  act(async () => {
    emitAppEvent('xpGained', { amount, source: 'habit_completion', timestamp: 0 } as never);
  });

async function open(xp: number, seen = true) {
  stored(xp);
  const view = render(
    <XpDisplayProvider>
      <Look />
    </XpDisplayProvider>
  );
  await pass(10);
  if (seen) act(() => badge.setBadgeVisible(true));
  return view;
}

beforeEach(() => {
  jest.useFakeTimers();
  mockStill = true;
  (feel as jest.Mock).mockClear();
});
afterEach(() => jest.useRealTimers());

it('celebrates an ordinary level with the tag and the sound', async () => {
  const view = await open(getXPRequiredForLevel(5) - 10);
  expect(badge).toMatchObject({ level: 4, levelUpKey: 0, tagKey: 0 });
  await gain(25);
  expect(badge).toMatchObject({ level: 5, levelUpKey: 1, tagKey: 1 });
  expect(feel).toHaveBeenCalledTimes(1);
  expect(feel).toHaveBeenCalledWith('levelUp');
  view.unmount();
});

it('leaves a level that opens a new chapter to its window: only the badge bursts', async () => {
  const view = await open(getXPRequiredForLevel(11) - 10);
  await gain(25);
  expect(badge).toMatchObject({ level: 11, levelUpKey: 1, tagKey: 0 });
  expect(feel).not.toHaveBeenCalled();
  view.unmount();
});

it('takes what the intro brought at once, so no spark and no level plays over Home again', async () => {
  mockStill = false;
  // The intro lies over the app: the badge cannot be seen, what is earned waits for it.
  const view = await open(0, false);
  await gain(150);
  await gain(300);
  expect(shown).toBe(0);
  stored(450);
  await act(async () => emitAppEvent('introLeaving', undefined));
  expect(shown).toBe(450);
  expect(badge.level).toBeGreaterThan(1);
  const measured = jest.fn((done: (centre: { x: number; y: number }) => void) => done({ x: 30, y: 60 }));
  act(() => {
    badge.registerBadge(measured);
    badge.setBadgeVisible(true);
  });
  await pass(5000);
  expect(measured).not.toHaveBeenCalled(); // no flight looked for the badge
  expect(badge).toMatchObject({ levelUpKey: 0, tagKey: 0 });
  expect(feel).not.toHaveBeenCalled();
  view.unmount();
});
