/**
 * What the window of a finished month says it brought (ChallengeDoneWindow): the lines add up
 * to the XP really credited, the one that flies from "Continue" — with a running 2× too, which
 * the rule of the reward (monthReward) does not know.
 */
import React from 'react';
import { render } from '@testing-library/react-native';
import { keepWindowXp } from '@/src/services/xpDisplay/windowXp';
import { ChallengeDoneWindow } from '../ChallengeMoments';

jest.unmock('react-native');
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    Easing: { out: () => undefined, inOut: () => undefined },
    useAnimatedStyle: () => ({}),
    useReducedMotion: () => true,
    useSharedValue: (value: unknown) => useRef({ value }).current,
    withDelay: (_: number, to: unknown) => to,
    withSequence: (...to: unknown[]) => to[0],
    withTiming: (to: unknown) => to,
  };
});
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: {}, mode: 'light' }),
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (key: string, params?: { factor?: string; count?: number }) => {
      const texts: Record<string, string> = {
        'common.locale': 'en-US',
        'monthlyChallenge.detail.starChallenge': `${params?.count}-star challenge`,
        'monthlyChallenge.detail.streak': `${params?.count} months in a row`,
        'gamification.multiplier.factorTag': `${params?.factor}× XP`,
        'monthlyChallenge.moments.total': 'Total',
      };
      return texts[key] ?? '';
    },
  }),
}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('@/src/services/monthlyChallengeService', () => ({
  MonthlyChallengeService: {},
}));
jest.mock('@/src/services/monthRecapStore', () => ({}));
jest.mock('@/src/components/home/HabitLightLayer', () => ({
  HabitLightLayer: () => null,
}));
jest.mock('@/src/components/ui', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    AppText: Text,
    Divider: () => null,
    Ring: () => null,
    typeStyle: () => ({}),
  };
});
let mockSaid = '';
jest.mock('@/src/components/moments/MomentWindows', () => ({
  Frame: ({ children }: { children: unknown }) => children,
  FRAME_TAKES: 0,
  PrimaryButton: () => null,
  useFrameRoom: () => ({ room: 600 }),
  useMomentWindow: (_: unknown, said: string) => {
    mockSaid = said;
    return {};
  },
}));
jest.mock('../challengeWords', () => ({
  isWarmUp: () => false,
  milestoneWords: (_: unknown, percents: number[]) =>
    `${percents.join(' and ')}% of the way`,
  monthName: () => 'December',
  monthTitle: () => 'December',
  useChallengeWords: () => ({ title: 'Early bird', starName: () => '' }),
}));
jest.mock('../MonthCrystal', () => ({
  MonthCrystal: () => null,
  monthCrystalScale: () => 1,
  starId: (n: number) => `${n}`,
  starSendsAt: () => 0,
  useMonthBirth: () => ({ born: true, from: () => () => undefined }),
}));

/** What stands in the table, and what VoiceOver hears. */
function open(credited: number, months = 1, milestonesNow?: number[]) {
  const leave = keepWindowXp(kind => (kind === 'challenge' ? credited : 0));
  const view = render(
    <ChallengeDoneWindow
      onClose={jest.fn()}
      completion={
        {
          monthlyStreak: months,
          milestonesNow,
          challenge: {
            id: 'c1',
            category: 'habits',
            starLevel: 2,
            baseXPReward: 7500,
            startDate: '2026-12-01',
            requirements: [],
          },
        } as never
      }
    />
  );
  leave();
  const lines = view
    .UNSAFE_getAllByType('Text' as never)
    .map((line: { props: { children: unknown } }) => line.props.children)
    .filter((line: unknown) => typeof line === 'string' && line);
  return {
    lines: lines.slice(lines.indexOf('2-star challenge')),
    said: mockSaid,
  };
}

it('says the reward by the rules when nothing runs', () => {
  const { lines, said } = open(7875, 2);
  expect(lines).toEqual([
    '2-star challenge',
    '7,500 XP',
    '2 months in a row',
    '+375 XP',
    'Total',
    '7,875 XP',
  ]);
  expect(said).toContain('7,875 XP');
});

it('a running 2× has its own line and the total is what was credited', () => {
  const { lines, said } = open(15000);
  expect(lines).toEqual([
    '2-star challenge',
    '7,500 XP',
    '2× XP',
    '+7,500 XP',
    'Total',
    '15,000 XP',
  ]);
  expect(said).toContain('15,000 XP');
});

it('names the milestones the last step crossed: no note tells of them', () => {
  // A goal challenge with two goals: from 50 % right to the end.
  expect(open(7650, 1, [75]).lines).toEqual([
    '2-star challenge',
    '7,500 XP',
    '75% of the way',
    '+150 XP',
    'Total',
    '7,650 XP',
  ]);
  expect(open(15500, 1, [50, 75]).lines).toEqual([
    '2-star challenge',
    '7,500 XP',
    '50 and 75% of the way',
    '+250 XP',
    '2× XP',
    '+7,750 XP',
    'Total',
    '15,500 XP',
  ]);
});

it('falls back to the rules when nothing is held for the window', () => {
  expect(open(0).lines).toEqual([
    '2-star challenge',
    '7,500 XP',
    'Total',
    '7,500 XP',
  ]);
  expect(open(0, 1, [75]).lines).toEqual([
    '2-star challenge',
    '7,500 XP',
    '75% of the way',
    '+150 XP',
    'Total',
    '7,650 XP',
  ]);
});
