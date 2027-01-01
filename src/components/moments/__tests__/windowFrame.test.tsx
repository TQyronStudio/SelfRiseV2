/**
 * The frame of a window (Frame in MomentWindows.tsx): everything fits as a rule and nothing
 * scrolls; a content that does not fit scrolls above the button, which stays outside of it.
 */
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { space } from '@/src/design/tokens';
import { Frame, FRAME_TAKES } from '../MomentWindows';

jest.unmock('react-native');
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  Easing: { out: () => undefined, cubic: undefined },
  createAnimatedComponent: (of: unknown) => of,
}));
jest.mock('react-native-worklets', () => ({ scheduleOnRN: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 20, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 375, height: 667, scale: 2, fontScale: 1 }),
}));
// What stands in the windows, not in their frame.
jest.mock('@/src/components/ui', () => ({ typeStyle: () => ({}) }));
jest.mock('@/src/components/crystal/ChapterCrystal', () => ({}));
jest.mock('@/src/components/crystal/RoadPart', () => ({}));
jest.mock('../GoalRing', () => ({}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('@/src/hooks/useI18n', () => ({ useI18n: jest.fn() }));
jest.mock('@/src/hooks/useGoalsData', () => ({ useGoalsData: jest.fn() }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: { surface: '#FFFFFF', border: '#EEEEEE' } }),
}));

type Node = ReturnType<typeof render>['UNSAFE_root'];
const ROOM = 667 - 2 * (20 + space.xs) - FRAME_TAKES;

function open() {
  const view = render(
    <Frame scrimStyle={{}} cardStyle={{}} button={<Text>Continue</Text>}>
      <Text>What happened</Text>
    </Frame>
  );
  const list = () => view.UNSAFE_getByType(ScrollView);
  /** The height of what the window says, without anything the frame adds to it. */
  const grow = (height: number) =>
    act(() =>
      list()
        .findAllByType(View)
        .find(
          (node: Node) => node.props.onLayout && node.findAllByType(Text).length
        )!
        .props.onLayout({ nativeEvent: { layout: { height } } })
    );
  const fades = () =>
    view.UNSAFE_queryAllByType('LinearGradient' as never).length;
  return { list, grow, fades };
}

it('stands still while everything fits', () => {
  const { list, grow, fades } = open();
  grow(ROOM);
  expect(list().props.scrollEnabled).toBe(false);
  expect(fades()).toBe(0);
});

it('scrolls what does not fit, and the button is not part of it', () => {
  const { list, grow, fades } = open();
  grow(ROOM + 40);
  expect(list().props.scrollEnabled).toBe(true);
  expect(fades()).toBe(1);
  const inside = list()
    .findAllByType(Text)
    .map((node: Node) => node.props.children as string);
  expect(inside).toContain('What happened');
  expect(inside).not.toContain('Continue');
});

it('stops scrolling once the crystal above has made way', () => {
  const { list, grow, fades } = open();
  grow(ROOM + 40);
  grow(ROOM - 2);
  expect(list().props.scrollEnabled).toBe(false);
  expect(fades()).toBe(0);
});
