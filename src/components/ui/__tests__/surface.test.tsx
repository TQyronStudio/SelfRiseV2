/**
 * A card (Surface in primitives.tsx). One whose height changes takes the transition of the
 * wrapper that moves the cards under it: without it its edge jumped in one frame and the gap
 * under it was caught up only then (the goal card's note, 2026-12-29).
 */
import React from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';
import { Surface } from '../primitives';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {
    View: 'AnimatedView',
    createAnimatedComponent: () => 'AnimatedInput',
  },
  Easing: { inOut: () => undefined, out: () => undefined },
}));
jest.mock('react-native-worklets', () => ({}));
jest.mock('@shopify/react-native-skia', () => ({}));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native-gesture-handler', () => ({}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: {}, mode: 'light' }),
}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('../scrollChoreography', () => ({}));

it('moves its edge with the transition it is given', () => {
  const glide = { duration: 220 } as never;
  const card = render(
    <Surface layout={glide}>
      <Text>Read 12 books</Text>
    </Surface>
  );
  const frame = card.UNSAFE_getByType('AnimatedView' as never);
  expect(frame.props.layout).toBe(glide);
  expect(card.getByText('Read 12 books')).toBeTruthy();
});

it('any other card is a plain view', () => {
  const card = render(<Surface>{null}</Surface>);
  expect(card.UNSAFE_queryAllByType('AnimatedView' as never)).toEqual([]);
});
