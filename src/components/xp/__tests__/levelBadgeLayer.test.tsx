/**
 * The level badge over the pages (LevelBadgeLayer in XpDisplay.tsx): it leaves whole when a
 * page without it opens. Through Reanimated it stopped half faded over the levels page: the
 * page was still being built when the fade ended, and React's write brought an older value
 * back. The native driver keeps an opacity it runs to itself (technical-guides:Design-System.md,
 * rule 2).
 */
import React from 'react';
import { Animated, View } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { getXPRequiredForLevel } from '@/src/services/levelCalculation';
import { GamificationService } from '@/src/services/gamificationService';
import { registerXpOrigin } from '@/src/services/xpDisplay/xpOriginRegistry';
import { emitAppEvent } from '@/src/utils/appEvents';
import { LevelBadgeLayer, XpDisplayProvider } from '../XpDisplay';

jest.unmock('react-native');
let mockSegments: string[] = ['(tabs)'];
/** Every sequence that was started, step by step. */
const mockSequences: unknown[][] = [];
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  const same = (value: unknown) => value;
  const way: unknown = new Proxy(() => way, { get: () => way });
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    Easing: { inOut: same, out: same, cubic: null, quad: null, linear: null },
    ReduceMotion: { Never: 'kept' },
    useReducedMotion: () => true,
    useSharedValue: (value: unknown) => useRef({ value }).current,
    useAnimatedStyle: () => ({}),
    useAnimatedReaction: () => undefined,
    useDerivedValue: () => ({ value: null }),
    withTiming: (to: number, how?: { reduceMotion?: string }) => ({
      to,
      how: how?.reduceMotion,
    }),
    withSpring: same,
    withDelay: (after: number, step: object, how?: string) => ({
      after,
      step,
      how,
    }),
    withSequence: (...steps: unknown[]) => {
      mockSequences.push(steps);
      return 0;
    },
    ZoomIn: way,
    ZoomOut: way,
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
  scheduleOnRN: (run: () => void) => run(),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 59, bottom: 34, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({}),
  useSegments: () => mockSegments,
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: {}, mode: 'light' }),
}));
jest.mock('@/src/contexts/ModalQueueContext', () => ({
  ModalPriority: {},
  useModalQueue: () => ({ queuedTypes: [], queueLength: 0 }),
}));
jest.mock('@/src/contexts/TutorialContext', () => ({
  useTutorial: () => ({ state: {} }),
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('@/src/services/gamificationService', () => ({
  GamificationService: { getTotalXP: jest.fn().mockResolvedValue(410) },
}));
jest.mock('@/src/components/ui', () => ({
  typeStyle: () => ({}),
  useOverlayCovered: () => false,
  PressableScale: 'PressableScale',
  RollingNumber: 'RollingNumber',
  HelpSheet: 'HelpSheet',
}));
jest.mock('@/src/components/ui/TabBar', () => ({ TAB_BAR_HEIGHT: 0 }));
jest.mock('@/src/components/ui/TopRow', () => ({
  TOP_ROW_HEIGHT: 44,
  TOP_ROW_OFFSET: 8,
}));
jest.mock('../LevelPanel', () => ({
  LevelPanel: 'LevelPanel',
  LEVEL_BADGE_OPEN_DROP: 0,
  LEVEL_BADGE_OPEN_SCALE: 1,
  useLevelPanel: () => ({
    shown: false,
    onBadgePress: jest.fn(),
    openFromPage: jest.fn(),
  }),
}));
jest.mock('../useBadgeMark', () => ({ useBadgeMark: () => null }));
jest.mock('../useMultiplierState', () => ({
  useMultiplierState: () => ({ status: null, streakStartDate: null }),
}));

const page = () => (
  <XpDisplayProvider>
    <LevelBadgeLayer />
  </XpDisplayProvider>
);

it('leaves with a page that has no badge and comes back, on the native driver', () => {
  const timing = jest.spyOn(Animated, 'timing');
  const tree = render(page());
  timing.mockClear();

  mockSegments = ['levels-overview'];
  tree.rerender(page());
  expect(timing).toHaveBeenCalledTimes(1);
  expect(timing.mock.calls[0]![1]).toMatchObject({
    toValue: 0,
    useNativeDriver: true,
  });
  const fade = timing.mock.calls[0]![0];
  // It is the layer's own opacity, and nothing takes a touch meanwhile.
  const layer = tree
    .UNSAFE_getAllByType(Animated.View)
    .find(view => [view.props.style].flat(3).some(s => s?.opacity === fade))!;
  expect(layer).toBeDefined();
  expect(layer.props.pointerEvents).toBe('none');

  timing.mockClear();
  mockSegments = ['(tabs)'];
  tree.rerender(page());
  expect(timing).toHaveBeenCalledTimes(1);
  expect(timing.mock.calls[0]![0]).toBe(fade);
  expect(timing.mock.calls[0]![1]).toMatchObject({
    toValue: 1,
    useNativeDriver: true,
  });
});

it('with reduced motion a level and a loss are still told: they dissolve in and out', async () => {
  // Reanimated ends a sequence at once then, and both of them end as gone.
  const calm = (after: number, to: number) => ({
    after,
    step: { to, how: 'kept' },
    how: 'kept',
  });
  const xp = getXPRequiredForLevel(15) - 10;
  (GamificationService.getTotalXP as jest.Mock).mockResolvedValue(xp);
  const { UNSAFE_getByType, unmount } = render(<View />);
  const { measureInWindow } = UNSAFE_getByType(View).instance;
  measureInWindow.mockImplementation((done: (...box: number[]) => void) =>
    done(0, 0, 390, 844)
  );
  unmount();
  const tree = render(page());
  await act(async () => undefined);
  const gain = (amount: number) =>
    act(async () => {
      const source = 'habit_completion';
      registerXpOrigin({ source, sourceId: 'h1' }, { x: 300, y: 400 });
      emitAppEvent('xpGained', {
        amount,
        source,
        sourceId: 'h1',
        timestamp: 0,
      } as never);
    });
  mockSequences.length = 0;
  await gain(25);
  expect(mockSequences).toContainEqual(['kept', calm(300, 1), calm(1700, 0)]);
  await gain(-25);
  expect(mockSequences).toContainEqual(['kept', calm(0, 1), calm(700, 2)]);
  tree.unmount();
});
