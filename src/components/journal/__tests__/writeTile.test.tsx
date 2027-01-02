/**
 * The tile promises what the entry really pays (JournalBlocks.tsx): "+20" with a 2.5×
 * multiplier running paid 50 (2027-01-01). And in the first days it names nothing over
 * the daily three.
 */
import React from 'react';
import { render } from '@testing-library/react-native';
import { WriteTile } from '../JournalBlocks';

jest.unmock('react-native');
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (key: string, params?: { xp?: number }) =>
      params?.xp === undefined ? key : `${key} ${params.xp}`,
  }),
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: { habit: {} } }),
}));
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'View' },
  FadeIn: { duration: () => undefined },
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('../EntryCard', () => ({ typeLook: () => ({}) }));
jest.mock('@/src/components/ui', () => {
  const { Text, View } = jest.requireActual('react-native');
  return {
    AppText: Text,
    IconBadge: () => null,
    InlineIcon: () => null,
    PressableScale: View,
    Surface: View,
  };
});

const promise = (nextPosition: number, factor: number, bonuses = true) => {
  const { queryByLabelText } = render(
    <WriteTile
      type="gratitude"
      nextPosition={nextPosition}
      factor={factor}
      bonuses={bonuses}
      locked={false}
      onPress={() => {}}
    />
  );
  return (
    queryByLabelText(/achievements\.card\.xpReward/)?.props
      .accessibilityLabel ?? null
  );
};

it('counts the running multiplier in, half a point cut off', () => {
  expect(promise(2, 1)).toBe('achievements.card.xpReward 20');
  expect(promise(2, 2.5)).toBe('achievements.card.xpReward 50');
  expect(promise(4, 2.5)).toBe(
    'achievements.card.xpReward 82 journal.iconNames.star'
  );
});

it('says nothing of a fourth entry while the bonuses keep quiet', () => {
  expect(promise(4, 1, false)).toBeNull();
  expect(promise(3, 1, false)).toBe('achievements.card.xpReward 20');
});
