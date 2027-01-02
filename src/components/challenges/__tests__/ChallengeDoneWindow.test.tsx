/**
 * What the scene of a finished month says it brought (ChallengeDoneWindow): the lines add up
 * to the XP really credited, the one that flies from "Continue" — with a running 2× too, which
 * the rule of the reward (monthReward) does not know.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { keepWindowXp } from '@/src/services/xpDisplay/windowXp';
import { ChallengeDoneWindow } from '../ChallengeDoneWindow';

jest.unmock('react-native');
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
let mockStill = true;
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  return {
    __esModule: true,
    default: {
      View: 'AnimatedView',
      ScrollView: jest.requireActual('react-native').ScrollView,
    },
    Easing: {
      out: () => undefined,
      inOut: () => undefined,
      back: () => undefined,
    },
    useAnimatedScrollHandler: () => undefined,
    useAnimatedStyle: () => ({}),
    useDerivedValue: () => ({ value: 0 }),
    useReducedMotion: () => mockStill,
    useSharedValue: (value: unknown) => useRef({ value }).current,
    withDelay: (_: number, to: unknown) => to,
    withSequence: (...to: unknown[]) => to[0],
    withTiming: (to: unknown) => to,
  };
});
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: {}, mode: 'light' }),
  DarkScene: ({ children }: { children: unknown }) => children,
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (
      key: string,
      params?: {
        factor?: string;
        count?: number;
        stone?: string;
        month?: string;
      }
    ) => {
      const texts: Record<string, string> = {
        'common.locale': 'en-US',
        'monthlyChallenge.detail.starChallenge': `${params?.count}-star challenge`,
        'monthlyChallenge.detail.streak': `${params?.count} months in a row`,
        'gamification.multiplier.factorTag': `${params?.factor}× XP`,
        'monthlyChallenge.moments.total': 'Total',
        'monthlyChallenge.moments.congratulations': 'Congratulations!',
        'monthlyChallenge.moments.yourStone': `Your ${params?.stone} for ${params?.month}`,
        'achievements.room.stones.turquoise': 'Turquoise',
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
    RollingNumber: ({ text }: { text: string }) =>
      jest.requireActual('react').createElement(Text, null, text),
    Divider: () => null,
    Ring: () => null,
    typeStyle: () => ({}),
  };
});
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'Gradient' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 }),
}));
jest.mock('../StoneLight', () => ({ StoneLight: () => null }));
let mockSaid = '';
jest.mock('@/src/components/moments/MomentWindows', () => ({
  Frame: ({ children }: { children: unknown }) => children,
  FRAME_TAKES: 0,
  PrimaryButton: 'PrimaryButton',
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
  inSentence: (name: string) => name.toLowerCase(),
  useChallengeWords: () => ({ title: 'Early bird', starName: () => '' }),
}));
const mockBirth = {
  born: true,
  flared: true,
  share: 1,
  from: () => () => undefined,
  hurry: jest.fn(),
  leave: jest.fn(),
};
jest.mock('../MonthCrystal', () => ({
  MonthCrystal: () => null,
  monthCrystalScale: () => 1,
  starId: (n: number) => `${n}`,
  starSendsAt: () => 0,
  MONTH_CRYSTAL_MIDDLE: 65,
  MONTH_CRYSTAL_TALL: 160,
  useMonthBirth: () => mockBirth,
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
    view,
    all: lines,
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

it('congratulates and names the stone, aloud too', () => {
  const { all, said } = open(7500);
  expect(all.slice(0, 2)).toEqual([
    'Congratulations!',
    'Your turquoise for December',
  ]);
  expect(said).toContain('Congratulations! Your turquoise for December.');
});

describe('nobody has to wait for the scene', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockStill = false;
  });
  afterEach(() => {
    jest.useRealTimers();
    mockStill = true;
    Object.assign(mockBirth, { born: true, flared: true });
    mockBirth.hurry.mockClear();
  });
  const over = (view: ReturnType<typeof render>) => view.queryByTestId('skip');
  const tap = (view: ReturnType<typeof render>) =>
    act(() => over(view)!.props.onClick());

  it('a tap before the flash lands every light, and the button is covered till the reward', () => {
    Object.assign(mockBirth, { born: false, flared: false });
    const { view } = open(7500);
    tap(view);
    expect(mockBirth.hurry).toHaveBeenCalledTimes(1);
    expect(over(view)).not.toBeNull();
  });

  it('a tap after it brings the reward', () => {
    const { view } = open(7500);
    tap(view);
    expect(mockBirth.hurry).not.toHaveBeenCalled();
    expect(over(view)).toBeNull();
  });

  it('the button cannot be pressed before it is seen', () => {
    const { view } = open(7500);
    const pressable = () => {
      let at = view.UNSAFE_getByType('PrimaryButton' as never).parent;
      while (at && at.props.pointerEvents === undefined) at = at.parent;
      return at?.props.pointerEvents;
    };
    tap(view);
    expect(pressable()).toBe('none');
    act(() => jest.advanceTimersByTime(1100));
    expect(pressable()).toBe('auto');
  });

  it('without a tap the reward comes by itself', () => {
    const { view } = open(7500);
    // The congratulations have the stage for a while first.
    act(() => jest.advanceTimersByTime(3000));
    expect(over(view)).not.toBeNull();
    act(() => jest.advanceTimersByTime(600));
    expect(over(view)).toBeNull();
  });
});
