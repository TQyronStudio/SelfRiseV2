/**
 * What the level badge celebrates (XpDisplay.tsx): an ordinary level gets its LEVEL UP tag
 * and sound, a level that opens a new chapter leaves both to its window; and after the
 * intro, which has shown the first day's level itself, nothing plays again.
 * And when its XP sets off: not while a light is landing on the page (xpWait).
 */
import React from 'react';
import { View } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { badgeLeft, windowOpen } from '@/src/components/moments/stage';
import { feel } from '@/src/services/feelService';
import { GamificationService } from '@/src/services/gamificationService';
import { getXPRequiredForLevel } from '@/src/services/levelCalculation';
import { windowLevel, windowXp } from '@/src/services/xpDisplay/windowXp';
import { registerMomentOrigin } from '@/src/services/xpDisplay/xpOriginRegistry';
import { holdXpUntil } from '@/src/services/xpDisplay/xpWait';
import { emitAppEvent } from '@/src/utils/appEvents';
import { useKnownXp, useXpDisplay, XpDisplayProvider } from '../XpDisplay';

jest.unmock('react-native');
let mockStill = true;
/** The sparks of the wave in the air reach the badge (the mocked clocks stand at their end). */
let mockSparksLand: () => void = () => undefined;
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
    useAnimatedReaction: (landed: () => number, hit: (now: number, before: null) => void) => {
      mockSparksLand = () => hit(landed(), null);
    },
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
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (run: (...given: unknown[]) => void, ...given: unknown[]) => run(...given),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-router', () => ({ useRouter: () => ({}), useSegments: () => [] }));
jest.mock('@/src/contexts/ThemeContext', () => ({ useDesign: () => ({ c: {}, mode: 'light' }) }));
let mockQueue: string[] = [];
let mockQueueChanged: () => void = () => undefined;
jest.mock('@/src/contexts/ModalQueueContext', () => {
  const { useReducer } = jest.requireActual('react');
  return {
    ModalPriority: {},
    useModalQueue: () => {
      [, mockQueueChanged] = useReducer((n: number) => n + 1, 0);
      return { queuedTypes: mockQueue, queueLength: mockQueue.length };
    },
  };
});
jest.mock('@/src/contexts/TutorialContext', () => ({ useTutorial: () => ({ state: {} }) }));
jest.mock('@/src/hooks/useI18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('@/src/services/gamificationService', () => ({ GamificationService: { getTotalXP: jest.fn() } }));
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

/** The layer of the sparks fills the screen (all views share this mock). */
function wholeScreen() {
  const { UNSAFE_getByType, unmount } = render(<View />);
  const { measureInWindow } = UNSAFE_getByType(View).instance;
  (measureInWindow as jest.Mock).mockImplementation((done: (...box: number[]) => void) => done(0, 0, 390, 844));
  unmount();
}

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

let clock = Date.now();
beforeEach(() => {
  // A minute after the test before: nothing of it is still on its way.
  jest.useFakeTimers({ now: (clock += 60_000) });
  mockQueue = [];
  mockStill = true;
  (feel as jest.Mock).mockClear();
});
afterEach(() => jest.useRealTimers());

it('celebrates an ordinary level with the tag and the sound', async () => {
  const view = await open(getXPRequiredForLevel(25) - 10);
  expect(badge).toMatchObject({ level: 24, levelUpKey: 0, tagKey: 0 });
  await gain(25);
  expect(badge).toMatchObject({ level: 25, levelUpKey: 1, tagKey: 1 });
  expect(feel).toHaveBeenCalledTimes(1);
  expect(feel).toHaveBeenCalledWith('levelUp');
  view.unmount();
});

it('leaves a level that opens a new chapter to its window: only the badge bursts', async () => {
  const view = await open(getXPRequiredForLevel(11) - 10);
  await gain(25);
  expect(badge).toMatchObject({ level: 11, levelUpKey: 1, tagKey: 0 });
  expect(feel).not.toHaveBeenCalled();
  // The one after it is an ordinary level again.
  await gain(getXPRequiredForLevel(12) - getXPRequiredForLevel(11));
  expect(badge).toMatchObject({ level: 12, levelUpKey: 2, tagKey: 1 });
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

describe('while a light is landing on the page', () => {
  const measured = jest.fn();
  const WAIT = 950;
  const log = (amount: number) =>
    act(async () => {
      emitAppEvent('xpGained', { amount, source: 'goal_progress', sourceId: 'g1', timestamp: 0 } as never);
    });
  beforeEach(() => {
    mockStill = false;
    measured.mockClear();
  });
  const openWithLight = async () => {
    const view = await open(1000);
    act(() => badge.registerBadge(measured));
    holdXpUntil(Date.now() + WAIT);
    return view;
  };

  it('XP waits for it, and then sets off', async () => {
    const view = await openWithLight();
    await log(35);
    await pass(WAIT - 1);
    expect(measured).not.toHaveBeenCalled(); // no flight looked for the badge
    await pass(1);
    expect(measured).toHaveBeenCalledTimes(1);
    view.unmount();
  });

  it('XP undone before it could set off never shows', async () => {
    const view = await openWithLight();
    await log(35);
    await pass(300);
    await log(-35);
    await pass(5000);
    expect(measured).not.toHaveBeenCalled();
    expect(shown).toBe(1000);
    view.unmount();
  });
});

it('tells a window what waits for it: all its action brought, as credited', async () => {
  const view = await open(1000);
  const finishes = (amount: number, source: string) =>
    act(async () => {
      const metadata = { finishesGoal: true };
      emitAppEvent('xpGained', { amount, source, sourceId: 'g1', metadata, timestamp: 0 } as never);
    });
  await finishes(70, 'goal_progress');
  await finishes(500, 'goal_completion');
  expect(shown).toBe(1000);
  expect(windowXp('goal', 250, 'g1')).toBe(570);
  expect(windowXp('goal', 250, 'g2')).toBe(250);
  view.unmount();
  expect(windowXp('goal', 250, 'g1')).toBe(250);
});

describe('one reward that brings several levels, spark by spark', () => {
  const from = async (level: number) => {
    mockStill = false;
    wholeScreen();
    const view = await open(getXPRequiredForLevel(level + 1) - 10);
    act(() => badge.registerBadge(at => at({ x: 30, y: 60 })));
    return view;
  };
  const upTo = async (level: number) => {
    const xp = getXPRequiredForLevel(level + 1) - 10;
    await gain(xp - (shown ?? 0));
    stored(xp);
    act(() => mockSparksLand());
  };

  it('has one word for them: the last one', async () => {
    const view = await from(5);
    await upTo(9); // 6, 7, 8, 9
    expect(badge).toMatchObject({ level: 9, levelUpKey: 4, tagKey: 1 });
    expect(feel).toHaveBeenCalledTimes(1);
    await pass(5000);
    view.unmount();
  });

  it('and none when a new chapter is on the way: its window names the last level', async () => {
    const view = await from(8);
    await upTo(13); // 9, 10, the chapter at 11, 12, 13
    expect(badge).toMatchObject({ level: 13, levelUpKey: 5, tagKey: 0 });
    expect(feel).not.toHaveBeenCalled();
    await pass(5000);
    // An ordinary level later has its own again.
    await upTo(14);
    expect(badge).toMatchObject({ level: 14, levelUpKey: 6, tagKey: 1 });
    expect(feel).toHaveBeenCalledTimes(1);
    await pass(5000);
    view.unmount();
  });
});

const queue = (...types: string[]) =>
  act(async () => {
    mockQueue = types;
    mockQueueChanged();
  });

describe('a window is closed and its XP leave from its button', () => {
  const finishes = (amount: number) =>
    act(async () => {
      const metadata = { finishesGoal: true };
      emitAppEvent('xpGained', { amount, source: 'goal_progress', sourceId: 'g1', metadata, timestamp: 0 } as never);
    });
  /** The flight of the last of twelve sparks, 70 ms apart. */
  const FLIGHT = 11 * 70 + 860;
  const close = async ({ from = 5000, still = false, seen = true }) => {
    mockStill = still;
    wholeScreen();
    const view = await open(from, seen);
    act(() => badge.registerBadge(at => at({ x: 30, y: 60 })));
    await finishes(570);
    await queue('goal_completion', 'achievement');
    await pass(500);
    expect(badgeLeft()).toBe(0);
    registerMomentOrigin('goal', { x: 200, y: 600 }, 'g1');
    await queue('achievement');
    return view;
  };

  it('the next window waits until they are in the badge and it was seen', async () => {
    const view = await close({});
    const { level } = badge;
    expect(badgeLeft()).toBe(FLIGHT + 300);
    await pass(FLIGHT);
    act(() => mockSparksLand());
    expect(badge.level).toBe(level); // no level: nothing more to read
    expect(badgeLeft()).toBe(300);
    view.unmount();
  });

  it('a level they bring has its tag read first', async () => {
    const view = await close({ from: getXPRequiredForLevel(15) - 300 });
    await pass(FLIGHT);
    act(() => mockSparksLand());
    expect(badge).toMatchObject({ level: 15, tagKey: 1 });
    expect(badgeLeft()).toBe(300 + 1200);
    view.unmount();
  });

  it('with reduced motion the badge has them at once: only a level is waited for', async () => {
    const plain = await close({ still: true });
    expect(badgeLeft()).toBe(0);
    plain.unmount();
    const view = await close({ from: getXPRequiredForLevel(15) - 300, still: true });
    expect(badge).toMatchObject({ level: 15, tagKey: 1 });
    expect(badgeLeft()).toBe(300 + 1200);
    view.unmount();
  });

  it('nobody sees the badge: no window waits', async () => {
    const from = getXPRequiredForLevel(15) - 300;
    const waits = await close({ from, seen: false }); // the XP wait for the badge
    expect(badgeLeft()).toBe(0);
    waits.unmount();
    const still = await close({ from, seen: false, still: true }); // it has them, and nobody reads its tag
    expect(badge.level).toBe(15);
    expect(badgeLeft()).toBe(0);
    still.unmount();
  });
});

describe('the window of a new chapter', () => {
  const trophy = (amount: number) =>
    act(async () => {
      emitAppEvent('xpGained', { amount, source: 'achievement_unlock', sourceId: 't1', timestamp: 0 } as never);
    });

  it('names the level the badge shows, once the badge is in the chapter', async () => {
    const view = await open(getXPRequiredForLevel(23));
    expect(windowLevel(21)).toBe(23);
    // Not there yet: the XP still wait for the badge.
    expect(windowLevel(41)).toBe(41);
    view.unmount();
    expect(windowLevel(21)).toBe(21);
  });

  it('that still waits will name the next level as well: no tag before it', async () => {
    const view = await open(getXPRequiredForLevel(22) - 10);
    await queue('level_up');
    await gain(25);
    expect(badge).toMatchObject({ level: 22, levelUpKey: 1, tagKey: 0 });
    expect(feel).not.toHaveBeenCalled();
    // Once it is open, what comes later has its own word.
    windowOpen.set(true);
    await gain(getXPRequiredForLevel(23) - getXPRequiredForLevel(22));
    windowOpen.set(false);
    expect(badge).toMatchObject({ level: 23, tagKey: 1 });
    view.unmount();
  });

  it('without trophies lets no XP go: those of a trophy wait for its own window', async () => {
    mockStill = false;
    const view = await open(1000);
    const leaves = jest.fn();
    act(() => badge.registerBadge(leaves));
    await trophy(100);
    await queue('level_up', 'achievement');
    await queue('achievement');
    await pass(3000);
    expect(leaves).not.toHaveBeenCalled();
    expect(windowXp('trophy', 0)).toBe(100);
    registerMomentOrigin('trophy', { x: 200, y: 600 });
    await queue();
    expect(leaves).toHaveBeenCalledTimes(1);
    view.unmount();
  });

  it('with trophies lets theirs go from its button', async () => {
    mockStill = false;
    const view = await open(1000);
    const leaves = jest.fn();
    act(() => badge.registerBadge(leaves));
    await trophy(100);
    await queue('level_up');
    registerMomentOrigin('trophy', { x: 200, y: 600 });
    await queue();
    expect(leaves).toHaveBeenCalledTimes(1);
    view.unmount();
  });
});

it('two goals finished right after one another: each window lets go only of what its own goal brought', async () => {
  mockStill = false;
  const view = await open(1000);
  const leaves = jest.fn();
  act(() => badge.registerBadge(leaves));
  const finishes = async (sourceId: string, amount: number) => {
    for (const [part, source] of [[amount, 'goal_progress'], [500, 'goal_completion']] as const)
      await act(async () => {
        const metadata = { finishesGoal: true };
        emitAppEvent('xpGained', { amount: part, source, sourceId, metadata, timestamp: 0 } as never);
      });
  };
  await finishes('g1', 70);
  await queue('goal_completion');
  await pass(300);
  await finishes('g2', 35);
  await queue('goal_completion', 'goal_completion');
  await pass(3000);
  expect(leaves).not.toHaveBeenCalled();

  // The first window is closed: what the second goal brought still waits for its own.
  registerMomentOrigin('goal', { x: 200, y: 600 }, 'g1');
  await queue('goal_completion');
  expect(leaves).toHaveBeenCalledTimes(1);
  expect(windowXp('goal', 0, 'g1')).toBe(0);
  expect(windowXp('goal', 0, 'g2')).toBe(535);

  registerMomentOrigin('goal', { x: 200, y: 600 }, 'g2');
  await queue();
  expect(windowXp('goal', 0, 'g2')).toBe(0);
  view.unmount();
});
