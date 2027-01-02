/**
 * The top of a card screen (PageTopBar in sheets.tsx): the strip that keeps the clock
 * readable belongs to the page, under the page's own windows. Drawn by the route over the
 * whole page, it stayed bright above the scrim of the progress window (2026-12-28).
 */
import React from 'react';
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { StyleSheet, View } from 'react-native';
import { render } from '@testing-library/react-native';
import { EdgeMelt } from '../PageEdge';
import { PageTopBar } from '../sheets';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  Easing: {
    inOut: () => null,
    out: () => null,
    in: () => null,
    cubic: null,
    quad: null,
  },
  useReducedMotion: () => false,
  useSharedValue: (value: unknown) => ({ value }),
  useAnimatedStyle: () => ({}),
  withSpring: (value: unknown) => value,
  withTiming: (value: unknown) => value,
}));
jest.mock('react-native-worklets', () => ({ scheduleOnRN: () => undefined }));
jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: 'GestureDetector',
}));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: { canvas: '#F4F5F9', surface: '#FFFFFF' } }),
}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('../dragToClose', () => ({ useDragToClose: () => ({}) }));
jest.mock('../overlayRegistry', () => ({
  useOverlayBack: () => undefined,
  useOverlayCover: () => undefined,
}));
jest.mock('../primitives', () => ({
  AppText: 'AppText',
  PressableScale: 'PressableScale',
}));
jest.mock('../TopRow', () => ({ TOP_ROW_HEIGHT: 44, TOP_ROW_OFFSET: 8 }));
jest.mock('../../ads/bannerGate', () => ({
  insetWithoutBanner: (inset: number) => inset,
  useHoldBannerOff: () => undefined,
}));

const bar = (ground?: 'canvas' | 'surface') =>
  render(
    <PageTopBar
      onClose={() => undefined}
      label="Close"
      topInset={59}
      {...(ground ? { ground } : null)}
    />
  );

it('covers the clock in the colour of the page and melts what goes under', () => {
  for (const [ground, colour] of [
    [undefined, '#F4F5F9'],
    ['surface', '#FFFFFF'],
  ] as const) {
    const tree = bar(ground);
    const strip = tree.UNSAFE_getAllByType(View).find(view => {
      const style = StyleSheet.flatten(view.props.style);
      return style?.height === 59 && style.backgroundColor === colour;
    })!;
    expect(strip).toBeDefined();
    expect(tree.UNSAFE_getByType(EdgeMelt).props.ground).toBe(colour);
    // It lies over the page and must not take a touch from it.
    expect(
      strip.parent!.props.pointerEvents ??
        strip.parent!.parent!.props.pointerEvents
    ).toBe('none');
  }
});

it('stands under the button, not over it', () => {
  const order = JSON.stringify(bar().toJSON());
  expect(order.indexOf('LinearGradient')).toBeLessThan(
    order.indexOf('PressableScale')
  );
});

it('closes on the right, and on a page inside another leads back on the left', () => {
  const at = (back: boolean) => {
    const tree = render(
      <PageTopBar
        onClose={() => undefined}
        label="Close"
        topInset={59}
        back={back}
      />
    );
    const row = tree.UNSAFE_getAllByType(View).find(view => {
      const style = StyleSheet.flatten(view.props.style);
      return style?.top === 59 && style.justifyContent !== undefined;
    })!;
    return [
      StyleSheet.flatten(row.props.style).justifyContent,
      tree.UNSAFE_getByType('Ionicons' as never).props.name,
    ];
  };
  expect(at(false)).toEqual(['flex-end', 'close']);
  expect(at(true)).toEqual(['flex-start', 'chevron-back']);
});

it('is the only one: no route draws a strip over its page', () => {
  const routes = join(__dirname, '../../../../app');
  for (const file of readdirSync(routes).filter(name =>
    name.endsWith('.tsx')
  )) {
    expect(
      `${file}: ${readFileSync(join(routes, file), 'utf8').match(/height: insets\.top/)}`
    ).toBe(`${file}: null`);
  }
});
