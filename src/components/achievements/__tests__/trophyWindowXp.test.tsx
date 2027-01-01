/**
 * The big trophy window lets go of the XP of its own trophies only (TrophyWindow): the quiet
 * note of another trophy of the same tap has its own to give.
 */
import React from 'react';
import { View } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { takeMomentOrigin } from '@/src/services/xpDisplay/xpOriginRegistry';
import { TrophyWindow } from '../TrophyWindow';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => {
  const same = (value: unknown) => value;
  // A real one: the button is measured through it.
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: { View },
    Easing: { inOut: same, out: same, cubic: null, sin: null, linear: null },
    cancelAnimation: jest.fn(),
    interpolate: () => 0,
    useReducedMotion: () => true,
    useSharedValue: (value: unknown) => ({ value }),
    useAnimatedStyle: () => ({}),
    useDerivedValue: () => ({ value: 0 }),
    withTiming: same,
  };
});
jest.mock('react-native-worklets', () => ({ scheduleOnRN: jest.fn() }));
jest.mock('@shopify/react-native-skia', () => {
  const anything: unknown = new Proxy(() => anything, { get: () => anything });
  return {
    Canvas: 'Canvas',
    Circle: 'Circle',
    Group: 'Group',
    LinearGradient: 'LinearGradient',
    Path: 'Path',
    RadialGradient: 'RadialGradient',
    vec: () => null,
    Skia: anything,
  };
});
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 20, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-router', () => ({ usePathname: () => '/' }));
jest.mock('@/src/components/ui', () => {
  const { Pressable, Text } = jest.requireActual('react-native');
  return {
    AppText: Text,
    CrystalRing: 'CrystalRing',
    hasCrystalRing: () => false,
    PressableScale: Pressable,
    RollingNumber: 'RollingNumber',
    typeStyle: () => ({}),
  };
});
jest.mock('@/src/components/ui/TopRow', () => ({
  TOP_ROW_HEIGHT: 0,
  TOP_ROW_OFFSET: 0,
}));
jest.mock('../TiltMedal', () => ({ TiltMedal: 'TiltMedal' }));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({
    c: { surface: '#ffffff', primaryGradient: ['#000000', '#111111'] },
    mode: 'light',
  }),
}));

it('lets go of what its own trophies were paid, from its button', () => {
  const trophy = { id: 't1', rarity: 'epic', nameKey: 'name', icon: '🏆' };
  const view = render(
    <TrophyWindow
      achievement={trophy as never}
      xpAwarded={275}
      payers={['trophy_collection:c1', 't1']}
      onClose={jest.fn()}
    />
  );
  const { measureInWindow } = view.UNSAFE_getAllByType(View)[0]!.instance;
  (measureInWindow as jest.Mock).mockImplementation(
    (done: (...box: number[]) => void) => done(20, 600, 350, 52)
  );
  fireEvent.press(
    view.getByLabelText('achievements.celebration.continue_button')
  );
  expect(takeMomentOrigin('trophy')).toEqual({
    point: { x: 195, y: 626 },
    payers: ['trophy_collection:c1', 't1'],
  });
  view.unmount();
});
