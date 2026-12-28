/**
 * The level badge over the pages (LevelBadgeLayer in XpDisplay.tsx): it leaves whole when a
 * page without it opens. Through Reanimated it stopped half faded over the levels page: the
 * page was still being built when the fade ended, and React's write brought an older value
 * back. The native driver keeps an opacity it runs to itself (technical-guides:Design-System.md,
 * rule 2).
 */
import React from 'react';
import { Animated } from 'react-native';
import { render } from '@testing-library/react-native';
import { LevelBadgeLayer, XpDisplayProvider } from '../XpDisplay';

jest.unmock('react-native');
let mockSegments: string[] = ['(tabs)'];
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  const same = (value: unknown) => value;
  const way: unknown = new Proxy(() => way, { get: () => way });
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    Easing: { inOut: same, out: same, cubic: null, quad: null, linear: null },
    useReducedMotion: () => true,
    useSharedValue: (value: unknown) => useRef({ value }).current,
    useAnimatedStyle: () => ({}),
    useAnimatedReaction: () => undefined,
    useDerivedValue: () => ({ value: null }),
    withTiming: same,
    withSpring: same,
    withDelay: (_: number, value: unknown) => value,
    withSequence: (...values: unknown[]) => values[values.length - 1],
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
jest.mock('@/src/components/moments/sunriseWait', () => ({
  sunriseHoldsWindow: () => false,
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
