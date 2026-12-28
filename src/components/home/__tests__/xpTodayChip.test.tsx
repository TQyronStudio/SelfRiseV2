/**
 * The chip with today's XP (XpTodayChip.tsx): with the page its number waits for its turn;
 * the first XP of the day, which brings the chip itself, rolls at once.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { GamificationService } from '@/src/services/gamificationService';
import { emitAppEvent } from '@/src/utils/appEvents';
import { XpTodayChip } from '@/src/components/xp/XpTodayChip';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  FadeIn: { duration: () => null },
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: {} }),
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));
jest.mock('@/src/hooks/useToday', () => ({ useToday: () => '2026-12-27' }));
jest.mock('@/src/services/gamificationService', () => ({
  GamificationService: { getTodayXP: jest.fn(), getTodayHabitXP: jest.fn() },
}));
jest.mock('@/src/components/ui', () => ({
  Chip: 'Chip',
  RollingNumber: 'RollingNumber',
  chipColors: () => ({ fg: '#000000' }),
}));

const earned = (xp: number) =>
  (GamificationService.getTodayXP as jest.Mock).mockResolvedValue(xp);
const settle = () => act(async () => {});

it('waits for its turn when it comes with the page', async () => {
  earned(75);
  const { UNSAFE_getByType } = render(
    <XpTodayChip of="day" short delay={900} />
  );
  await settle();
  expect(UNSAFE_getByType('RollingNumber' as never).props).toMatchObject({
    text: '+75 XP',
    delay: 900,
  });
});

it('rolls at once with the first XP of the day', async () => {
  earned(0);
  const { UNSAFE_queryByType, UNSAFE_getByType } = render(
    <XpTodayChip of="day" short delay={900} />
  );
  await settle();
  expect(UNSAFE_queryByType('RollingNumber' as never)).toBeNull();
  earned(25);
  await act(async () => {
    emitAppEvent('xpGained', { amount: 25 } as never);
  });
  expect(UNSAFE_getByType('RollingNumber' as never).props).toMatchObject({
    text: '+25 XP',
    delay: 0,
  });
});
