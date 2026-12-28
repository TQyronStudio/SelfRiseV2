/**
 * The note that something could not be saved stands over the tab bar and the banner, for six
 * seconds. The room under it belongs to nobody: when it lay inside the note's own view, the
 * tabs under it took no taps (2026-12-28).
 */
import React from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';
import { act, render } from '@testing-library/react-native';
import {
  ProblemNoteLayer,
  ProblemNoteProvider,
  useProblemNote,
} from '../ProblemNote';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  FadeOutDown: { duration: () => undefined },
}));
jest.mock('../Arrive', () => ({ Arrive: 'Arrive' }));
jest.mock('../primitives', () => ({
  AppText: 'AppText',
  PressableScale: 'PressableScale',
}));
jest.mock('../TabBar', () => ({ TAB_BAR_HEIGHT: 60 }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-router', () => ({ useSegments: () => ['(tabs)'] }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 34, left: 0, right: 0 }),
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: {} }),
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

let show: ReturnType<typeof useProblemNote>['showProblem'];
function Page() {
  show = useProblemNote().showProblem;
  return null;
}

it('the room under the note is outside of everything that takes a tap', () => {
  const { toJSON } = render(
    <ProblemNoteProvider>
      <Page />
      <ProblemNoteLayer />
    </ProblemNoteProvider>
  );
  act(() => show({ message: 'It was not saved' }));

  const layer = toJSON() as any;
  expect(layer.props.pointerEvents).toBe('box-none');
  const style = (node: any) =>
    (StyleSheet.flatten(node.props.style) ?? {}) as ViewStyle;
  expect(layer.children).toHaveLength(1);
  const note = layer.children[0];
  expect(style(note).marginBottom).toBeGreaterThan(34 + 60);
  const inside = (node: any): any[] =>
    typeof node === 'string'
      ? []
      : [node, ...(node.children ?? []).flatMap(inside)];
  note.children.flatMap(inside).forEach((node: any) => {
    expect(style(node).marginBottom ?? 0).toBe(0);
    expect(style(node).paddingBottom ?? 0).toBeLessThan(20);
  });
});
