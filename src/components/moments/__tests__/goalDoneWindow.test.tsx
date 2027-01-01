/**
 * The window "Goal reached" (GoalDoneWindow in MomentWindows.tsx): its sound and touch meet the
 * closing of the circle, its XP comes after it — and none of it over a window that is leaving.
 * And the star's window of the Journal, which lets the entry's light arrive first.
 */
import React from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { keepWindowXp } from '@/src/services/xpDisplay/windowXp';
import { takeMomentOrigin } from '@/src/services/xpDisplay/xpOriginRegistry';
import { GoalCategory, GoalStatus } from '@/src/types/goal';
import {
  BonusEntryWindow,
  GoalDoneWindow,
  StreakWindow,
} from '../MomentWindows';
import { RING_FEEL_MS, RING_REWARD_MS } from '../goalRingLogic';

jest.unmock('react-native');
let mockStill = false;
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  Easing: {
    out: () => (t: number) => t,
    back: () => undefined,
    cubic: undefined,
  },
  useReducedMotion: () => mockStill,
  useSharedValue: (value: unknown) => ({ value }),
  useAnimatedStyle: () => ({}),
  withSpring: (to: number) => to,
  withDelay: (_ms: number, to: number) => to,
  withTiming: (
    to: number,
    _how: unknown,
    done?: (finished: boolean) => void
  ) => {
    done?.(true);
    return to;
  },
}));
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (run: () => void) => run(),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 20, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('@/src/components/ui', () => {
  const { Pressable, Text } = jest.requireActual('react-native');
  return {
    along: jest.requireActual('@/src/components/ui/lightClock').along,
    AppText: Text,
    PressableScale: Pressable,
    RollingNumber: 'RollingNumber',
    SignatureIcon: 'SignatureIcon',
    StreakFlame: 'StreakFlame',
    typeStyle: () => ({}),
  };
});
jest.mock('@/src/components/crystal/ChapterCrystal', () => ({}));
jest.mock('@/src/components/crystal/RoadPart', () => ({}));
const mockClock = { ms: 0 };
jest.mock('../GoalRing', () => {
  const { Animated } = jest.requireActual('react-native');
  return {
    GoalRing: 'GoalRing',
    useRingClock: () => new Animated.Value(mockClock.ms),
  };
});
const mockFeel = jest.fn();
jest.mock('@/src/services/feelService', () => ({
  feel: (moment: string) => mockFeel(moment),
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (
      key: string,
      values?: { xp?: number; count?: number; date?: string }
    ) => {
      if (key === 'common.locale') return 'en-US';
      if (key === 'goals.completion.steps') {
        return `${values!.count} steps from ${values!.date}.`;
      }
      return values?.xp ? `+${values.xp} XP` : key;
    },
  }),
}));
const mockLog = (id: string, date: string) => ({
  id,
  goalId: 'g1',
  date,
  progressType: 'add',
});
const mockProgress = [
  mockLog('p1', '2026-11-02'),
  mockLog('p2', '2026-10-30'),
  // The one that finished it: it is stored before the window opens.
  mockLog('p3', '2026-12-29'),
];
jest.mock('@/src/hooks/useGoalsData', () => ({
  useGoalsData: () => ({ progress: mockProgress }),
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({
    c: { habit: { blue: '#2F7BF6' }, primaryGradient: ['#000', '#111'] },
  }),
}));

const goal = {
  id: 'g1',
  title: 'Read 12 books',
  category: GoalCategory.LEARNING,
  status: GoalStatus.COMPLETED,
  unit: 'books',
  targetValue: 12,
  startDate: '2026-10-30',
  completedDate: '2026-12-29',
  createdAt: new Date('2026-10-30T10:00:00'),
} as never;
const onClose = jest.fn();
const open = (xp = 125) =>
  render(<GoalDoneWindow goal={goal} xp={xp} onClose={onClose} />);
const felt = () => mockFeel.mock.calls.map(([moment]) => moment);

beforeEach(() => {
  mockStill = false;
  mockClock.ms = 0;
  jest.useFakeTimers();
  mockFeel.mockClear();
  onClose.mockClear();
});
afterEach(() => jest.useRealTimers());

it('sounds as the circle closes, not before', () => {
  open();
  act(() => jest.advanceTimersByTime(RING_FEEL_MS - 1));
  expect(felt()).toEqual([]);
  act(() => jest.advanceTimersByTime(1));
  expect(felt()).toEqual(['goalDone']);
});

it('the XP comes after it and rolls up, on the clock of the circle', () => {
  const chip = (view: ReturnType<typeof open>) => {
    const number = view.UNSAFE_getByType('RollingNumber' as never);
    expect(number.props).toMatchObject({
      text: '+125 XP',
      on: { at: RING_REWARD_MS },
    });
    let up = number.parent;
    while (up && up.type !== 'View') up = up.parent;
    return StyleSheet.flatten(up!.props.style as ViewStyle).opacity;
  };
  expect(chip(open())).toBe(0);
  mockClock.ms = RING_REWARD_MS + 300;
  expect(chip(open())).toBe(1);
});

it('says what it took, also to those who do not see it', () => {
  const announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockReturnValue(undefined);
  announce.mockClear();
  const view = open();
  expect(view.getByText('3 steps from October 30.')).toBeTruthy();
  expect(announce.mock.calls).toEqual([
    [
      'goals.completion.title Read 12 books. 12 books · goals.completion.doneIn. 3 steps from October 30. +125 XP',
    ],
  ]);
  announce.mockRestore();
});

it('closed before, it leaves without the fanfare', () => {
  const view = open();
  // The window asks where its button lies: the XP leaves from there.
  view
    .UNSAFE_getAllByType(View)
    .forEach((node: { instance: object | null }) => {
      if (node.instance)
        Object.assign(node.instance, {
          measureInWindow: (done: (...box: number[]) => void) =>
            done(60, 600, 280, 52),
        });
    });
  act(() => jest.advanceTimersByTime(300));
  fireEvent.press(view.getByLabelText('goals.completion.continue'));
  act(() => jest.advanceTimersByTime(3000));
  expect(felt()).toEqual(['tap']);
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('with reduced motion nothing waits', () => {
  mockStill = true;
  open();
  expect(felt()).toEqual(['goalDone']);
});

describe('its number is all the XP that leaves from its button', () => {
  let held = 0;
  let leave: () => void;
  const asked = jest.fn();
  beforeEach(() => {
    asked.mockClear();
    leave = keepWindowXp((...what) => {
      asked(...what);
      return held;
    });
  });
  afterEach(() => leave());

  it('with what the finishing log brought, and it stays as the XP leaves', () => {
    held = 570;
    const view = open(500);
    const number = () =>
      view.UNSAFE_getByType('RollingNumber' as never).props.text;
    expect(number()).toBe('+570 XP');
    expect(asked.mock.calls).toEqual([['goal', 'g1']]);
    held = 0;
    view.rerender(<GoalDoneWindow goal={goal} xp={500} onClose={onClose} />);
    expect(number()).toBe('+570 XP');
  });

  it('in the window of a ⭐ entry too: as credited, not as the rules say', () => {
    held = 66;
    const view = render(
      <BonusEntryWindow bonusCount={1} xp={33} onClose={onClose} />
    );
    expect(view.getByText('+66 XP')).toBeTruthy();
    expect(asked.mock.calls).toEqual([['bonusEntry']]);
  });

  it('in the window of a long streak too', () => {
    held = 150;
    const view = render(<StreakWindow days={7} onClose={onClose} />);
    expect(view.getByText('+150 XP')).toBeTruthy();
    expect(asked.mock.calls).toEqual([['streak']]);
  });

  it('without a bonus it is what the log brought, and the window says why no more', () => {
    held = 35;
    const view = open(0);
    expect(view.UNSAFE_getByType('RollingNumber' as never).props.text).toBe(
      '+35 XP'
    );
    expect(view.getByText('goals.completion.noBonusLimit')).toBeTruthy();
  });

  it('with the bonus it explains nothing', () => {
    held = 285;
    expect(open(250).queryByText(/noBonus/)).toBeNull();
  });

  it("and only this goal's XP leave from it, not those of one finished right after it", () => {
    const view = open();
    view
      .UNSAFE_getAllByType(View)
      .forEach((node: { instance: object | null }) => {
        if (node.instance)
          Object.assign(node.instance, {
            measureInWindow: (done: (...box: number[]) => void) =>
              done(60, 600, 280, 52),
          });
      });
    act(() => jest.advanceTimersByTime(300));
    fireEvent.press(view.getByLabelText('goals.completion.continue'));
    expect(takeMomentOrigin('goal')).toEqual({
      point: { x: 200, y: 626 },
      sourceId: 'g1',
    });
  });
});

it('without a bonus it says why and promises no XP', () => {
  const view = open(0);
  expect(view.UNSAFE_queryAllByType('RollingNumber' as never)).toHaveLength(0);
  expect(view.getByText('goals.completion.noBonusLimit')).toBeTruthy();
});

it('the star of a fourth entry is lit on the page first, only then its window opens', () => {
  const window = (opening?: { at: number; off: null }) =>
    render(
      <BonusEntryWindow
        bonusCount={1}
        xp={10}
        onClose={onClose}
        {...(opening ? { opening } : null)}
      />
    );
  const keys = jest.spyOn(Keyboard, 'dismiss');
  const waits = window({ at: Date.now() + 460, off: null });
  act(() => jest.advanceTimersByTime(459));
  expect(waits.toJSON()).toBeNull();
  expect(keys).not.toHaveBeenCalled();
  // Its sound belongs to the window, not to the light.
  expect(felt()).toEqual([]);
  act(() => jest.advanceTimersByTime(1));
  expect(waits.getByText('journal.bonusMilestone1_title')).toBeTruthy();
  expect(felt()).toEqual(['bonusEntry']);
  // Somebody may have begun to write meanwhile: no keys over its button.
  expect(keys).toHaveBeenCalledTimes(1);
  // Nothing flies (the card is scrolled away): nothing to wait for.
  expect(window().getByText('journal.bonusMilestone1_title')).toBeTruthy();
});
