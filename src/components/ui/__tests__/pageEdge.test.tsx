/**
 * The upper edge of a tab's page (PageEdge.tsx): what scrolls away melts into the ground right
 * under the top row. Nothing is there before the page moves, and it never takes a touch.
 */
import React from 'react';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Animated, StyleSheet, type ViewStyle } from 'react-native';
import { render } from '@testing-library/react-native';
import { EdgeMelt, PageEdge } from '../PageEdge';
import { ScrollFrameProvider, type ScrollFrame } from '../scrollChoreography';

jest.unmock('react-native');
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native-reanimated', () => ({ useReducedMotion: () => false }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: { canvas: '#F6F2EA' } }),
}));

function open(ground?: string) {
  const scrollY = new Animated.Value(0);
  const frame: ScrollFrame = {
    scrollY,
    getScrollY: () => 0,
    subscribe: () => () => undefined,
    viewportHeight: 700,
    bottomInset: 0,
    enabled: true,
  };
  const tree = render(
    <ScrollFrameProvider value={frame}>
      <PageEdge {...(ground ? { ground } : null)} />
    </ScrollFrameProvider>
  );
  const edge = tree.UNSAFE_getByType(Animated.View);
  const at = (y: number) => {
    scrollY.setValue(y);
    return (
      StyleSheet.flatten(edge.props.style).opacity as unknown as {
        __getValue: () => number;
      }
    ).__getValue();
  };
  return { tree, edge, at };
}

it('comes with the first points of a scroll and goes again at the top', () => {
  const { at } = open();
  expect(at(0)).toBe(0);
  expect(at(6)).toBe(0.5);
  expect(at(12)).toBe(1);
  expect(at(900)).toBe(1);
  // Pulled past the top the page brings its first line down: nothing covers it.
  expect(at(-80)).toBe(0);
});

it('ends clear, in the colour of the ground, and lets touches through', () => {
  const { tree, edge } = open();
  expect(edge.props.pointerEvents).toBe('none');
  const { colors } = tree.UNSAFE_getByType('LinearGradient' as never).props as {
    colors: string[];
  };
  expect(colors[0]).toBe('#F6F2EA');
  expect(colors[1]).toMatch(/^rgba\(246,\s?242,\s?234,\s?0\)$/);
});

it('takes the colour it is given where the ground is not plain', () => {
  const { tree } = open('#0F1826');
  const { colors } = tree.UNSAFE_getByType('LinearGradient' as never).props as {
    colors: string[];
  };
  expect(colors[0]).toBe('#0F1826');
  expect(colors[1]).toMatch(/^rgba\(15,\s?24,\s?38,\s?0\)$/);
});

it('stands upside down on a bar at the bottom, and grows out of it', () => {
  const { UNSAFE_getByType } = render(<EdgeMelt ground="#F6F2EA" up />);
  const { colors, style, pointerEvents } = UNSAFE_getByType(
    'LinearGradient' as never
  ).props as { colors: string[]; style: object; pointerEvents: string };
  expect(colors[0]).toMatch(/^rgba\(246,\s?242,\s?234,\s?0\)$/);
  expect(colors[1]).toBe('#F6F2EA');
  const { top, height, position } = StyleSheet.flatten(style) as ViewStyle;
  expect(position).toBe('absolute');
  expect(top).toBe(-(height as number));
  expect(pointerEvents).toBe('none');
});

it('melts the form into its button in both composers, with no line between them', () => {
  for (const composer of [
    'goals/composer/GoalComposer',
    'habits/composer/HabitComposer',
  ]) {
    const source = readFileSync(
      join(__dirname, '../..', `${composer}.tsx`),
      'utf8'
    );
    expect(source).toMatch(
      /barStyle,\s*\]\}\s*>\s*<EdgeMelt ground=\{c\.canvas\} up \/>/
    );
    expect(source).not.toMatch(/createBar: \{[^}]*border/);
  }
});

it('lies over the end of Home too, in the colour its sky has there', () => {
  const source = readFileSync(
    join(__dirname, '../../home/HomePage.tsx'),
    'utf8'
  );
  expect(source).toMatch(
    /<\/RNAnimated\.ScrollView>\s*<PageEdge ground=\{skyAt\(c, insets\.top \+ TOP_ROW_OFFSET \+ TOP_ROW_HEIGHT\)\} \/>/
  );
  expect(source).toMatch(/colors=\{skyColours\(c\)\}/);
});

it('lies over the end of every page that scrolls under the plain top row', () => {
  for (const page of [
    'habits/list/HabitsListView',
    'journal/JournalPage',
    'goals/page/GoalsPage',
    'settings/SettingsPage',
  ]) {
    const source = readFileSync(
      join(__dirname, '../..', `${page}.tsx`),
      'utf8'
    );
    expect([
      page,
      source.match(/<\/RNAnimated\.ScrollView>\s*<PageEdge \/>/g)?.length,
    ]).toEqual([page, 1]);
  }
});
