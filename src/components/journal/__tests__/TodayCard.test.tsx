/**
 * The day's number comes with the light of a new entry (TodayCard.tsx): it rolls on the clock
 * of the light, just as the light lands, however long the phone is busy storing the entry. And
 * nothing on the card moves under the light: the sentence keeps its height, the streak and the
 * bonus road come after the sunrise (useDayDone).
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { Animated, StyleSheet, type ViewStyle } from 'react-native';
import { FLIGHT_MS } from '@/src/components/home/habitLights';
import { createEntryLights, EntryLights, LOOK_MS } from '../entryLights';
import { TodayCard } from '../TodayCard';
import { ROAD_COMES_MS, STREAK_COMES_MS } from '../useDayDone';

// The global setup replaces react-native with a few stubs; this test renders.
jest.unmock('react-native');
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({
    c: new Proxy(
      {},
      {
        get: (_, name) =>
          name === 'primaryGradient'
            ? ['#111', '#222']
            : name === 'success'
              ? 'green'
              : '#000',
      }
    ),
  }),
}));
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('@/src/components/moments/DayDoneSunrise', () => ({
  celebrateDay: () => Promise.resolve(true),
}));
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: { View },
    Easing: { out: () => 0, inOut: () => 0, cubic: 0 },
    FadeIn: { duration: () => undefined },
    useSharedValue: (value: unknown) => ({ value }),
    useAnimatedStyle: () => ({}),
    withSequence: (value: unknown) => value,
    withTiming: (value: unknown) => value,
  };
});
jest.mock('@/src/components/ui', () => {
  const { useState } = jest.requireActual('react');
  const { Text, View } = jest.requireActual('react-native');
  return {
    ...jest.requireActual('@/src/components/ui/lightClock'),
    AppText: ({ children }: { children?: React.ReactNode }) =>
      typeof children === 'string' ? (
        <Text>{children}</Text>
      ) : (
        <View>{children}</View>
      ),
    Arrive: View,
    Bloom: () => null,
    Divider: () => null,
    HelpLink: () => null,
    InlineIcon: () => null,
    PressableScale: View,
    ProgressBar: 'ProgressBar',
    RollingNumber: 'RollingNumber',
    SignatureIcon: () => null,
    StreakFlame: () => null,
    Surface: View,
    // Like the real one: read once, as it comes.
    Unfold: ({ still }: { still: boolean }) => {
      const [stands] = useState(still);
      return <Text>{stands ? 'the road' : 'the road opens'}</Text>;
    },
  };
});

const way = {
  from: { x: 300, y: 400 },
  to: { x: 40, y: 250 },
  color: '#1463D8',
};
const card = (
  entryLights: EntryLights,
  count: number,
  streak = 9,
  badges = 1
) => (
  <TodayCard
    count={count}
    entryLights={entryLights}
    spots={{ current: new Map() }}
    streak={streak}
    // The longest so far, as with most: every day more is a record too.
    longest={streak}
    flame="fire"
    onWarmed={() => {}}
    frozen={false}
    stars={badges}
    flames={badges}
    crowns={badges}
    onOpenStats={() => {}}
    rest={{} as never}
    bottomInset={0}
  />
);
type Rolled = {
  text: string;
  rollIn?: boolean;
  on?: { clock: unknown; at: number };
};
const numbers = (view: ReturnType<typeof render>): Rolled[] =>
  view
    .UNSAFE_getAllByType('RollingNumber' as never)
    .map((n: { props: Rolled }) => n.props);
const today = (view: ReturnType<typeof render>) => numbers(view)[0]!;
const over = (view: ReturnType<typeof render>) =>
  numbers(view).find(n => n.text.startsWith('+'));
/** The entry of this place leaves the sheet; its light is on screen. */
const send = (entryLights: EntryLights, place: number) =>
  act(() => {
    entryLights.launch(place, { ...way, clock: new Animated.Value(0) });
    entryLights.lights.drawn(entryLights.lights.flights()[0]!.key);
  });

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('rolls to the new count on the clock of the light, at the moment it lands', () => {
  const lights = createEntryLights();
  const view = render(card(lights, 1));
  expect(today(view)).toMatchObject({ text: '1' });
  expect(today(view).on).toBeUndefined();

  send(lights, 2);
  const sent = today(view);
  expect(sent.text).toBe('2');
  expect(sent.on?.at).toBe(FLIGHT_MS);

  // The same clock all the way: neither the landing nor the database moves the number again.
  act(() => jest.advanceTimersByTime(FLIGHT_MS));
  expect(today(view)).toMatchObject({ text: '2' });
  expect(today(view).on?.clock).toBe(sent.on?.clock);
  view.rerender(card(lights, 2));
  expect(today(view)).toMatchObject({ text: '2' });
  expect(today(view).on?.clock).toBe(sent.on?.clock);
});

it('runs the clock the light flies on, once, and never stops it on the way', () => {
  const stop = jest.fn();
  const timing = jest.spyOn(Animated, 'timing').mockImplementation(
    () =>
      ({
        start: () => undefined,
        stop,
      }) as unknown as Animated.CompositeAnimation
  );
  timing.mockClear();
  const lights = createEntryLights();
  const view = render(card(lights, 1));
  expect(timing).not.toHaveBeenCalled();
  send(lights, 2);
  const [flight] = lights.lights.flights();
  expect(timing.mock.calls.map(([clock]) => clock)).toEqual([flight!.clock]);
  expect(today(view).on?.clock).toBe(flight!.clock);
  // It lands, the entry is stored; then one that cannot be stored: its light flies on.
  act(() => jest.advanceTimersByTime(FLIGHT_MS));
  view.rerender(card(lights, 2));
  send(lights, 3);
  act(() => lights.drop());
  expect(timing).toHaveBeenCalledTimes(2);
  expect(stop).not.toHaveBeenCalled();
  timing.mockRestore();
});

it('without a light the number is the one of the database, with its own roll', () => {
  const lights = createEntryLights();
  const view = render(card(lights, 1));
  send(lights, 2);
  act(() => jest.advanceTimersByTime(FLIGHT_MS));
  view.rerender(card(lights, 2));
  // The card was scrolled away: no light for the third.
  view.rerender(card(lights, 3));
  expect(today(view)).toMatchObject({ text: '3' });
  expect(today(view).on).toBeUndefined();
  // Deleted down to one.
  view.rerender(card(lights, 1));
  expect(today(view)).toMatchObject({ text: '1' });
  expect(today(view).on).toBeUndefined();
});

it('the day stays three of three: what is over it has the chip', () => {
  const lights = createEntryLights();
  const view = render(card(lights, 3));
  expect(over(view)).toBeUndefined();
  send(lights, 4);
  act(() => jest.advanceTimersByTime(FLIGHT_MS));
  expect(today(view)).toMatchObject({ text: '3' });
  // The first one over it has no number to roll from: it stands there, not "+0".
  expect(over(view)).toMatchObject({ text: '+1', rollIn: false });
  expect(over(view)!.on).toBeUndefined();
  view.rerender(card(lights, 4));
  send(lights, 5);
  expect(over(view)).toMatchObject({ text: '+2', on: { at: FLIGHT_MS } });
  expect(view.getByLabelText('journal.progress.ofDay, +1')).toBeTruthy();
});

it('a number that gets one digit more waits until the entry is counted', () => {
  const lights = createEntryLights();
  const view = render(card(lights, 12));
  send(lights, 13);
  // It cannot roll there: it is swapped as the entry comes.
  expect(over(view)).toMatchObject({ text: '+9' });
  expect(over(view)!.on).toBeUndefined();
  act(() => jest.advanceTimersByTime(FLIGHT_MS));
  expect(over(view)).toMatchObject({ text: '+10' });
});

describe('the third entry', () => {
  const road = (view: ReturnType<typeof render>) =>
    view.queryByText(/^the road/)?.props.children ?? null;
  const streak = (view: ReturnType<typeof render>) =>
    numbers(view).find(n => /^1\d$|^9$/.test(n.text))!.text;
  const pass = (ms: number) =>
    act(async () => {
      await jest.advanceTimersByTimeAsync(ms);
    });

  it('brings the streak and the bonus road only after the sunrise', async () => {
    const lights = createEntryLights();
    const view = render(card(lights, 2));
    send(lights, 3);
    // Stored, and the streak counted again, before the light is there.
    view.rerender(card(lights, 3, 10));
    await pass(FLIGHT_MS);
    expect(today(view)).toMatchObject({ text: '3' });
    expect([streak(view), road(view)]).toEqual(['9', null]);
    // The record under the card does not tell it sooner.
    expect(view.getByText('journal.longestStreak · 9')).toBeTruthy();
    await pass(STREAK_COMES_MS);
    expect([streak(view), road(view)]).toEqual(['10', null]);
    expect(view.getByText('journal.longestStreak · 10')).toBeTruthy();
    await pass(ROAD_COMES_MS - STREAK_COMES_MS);
    // It opens; it does not push the page down in one frame.
    expect(road(view)).toBe('the road opens');
  });

  it('on the first evening done is done: no road, no badges', async () => {
    const lights = createEntryLights();
    const view = render(card(lights, 2, 0, 0));
    send(lights, 3);
    view.rerender(card(lights, 3, 1, 0));
    await pass(FLIGHT_MS + ROAD_COMES_MS);
    expect(today(view)).toMatchObject({ text: '3' });
    expect(road(view)).toBeNull();
    expect(view.queryByText('journal.stats.milestoneBadges')).toBeNull();
    // Somebody writes on by themselves: now it is there, with its star.
    view.rerender(card(lights, 4, 1, 1));
    await pass(ROAD_COMES_MS);
    expect(road(view)).toBe('the road opens');
    expect(view.getByText('journal.stats.milestoneBadges')).toBeTruthy();
  });

  it('the third day in a row brings the badges with the road, not under the sun', async () => {
    const lights = createEntryLights();
    const view = render(card(lights, 2, 2, 0));
    send(lights, 3);
    view.rerender(card(lights, 3, 3, 0));
    await pass(FLIGHT_MS);
    expect(view.queryByText('journal.stats.milestoneBadges')).toBeNull();
    await pass(ROAD_COMES_MS);
    expect(road(view)).toBe('the road opens');
    expect(view.getByText('journal.stats.milestoneBadges')).toBeTruthy();
  });

  it('a day finished before the page came has it all from the start', () => {
    const view = render(card(createEntryLights(), 5, 10));
    expect([streak(view), road(view)]).toEqual(['10', 'the road']);
  });
});

describe('the colour of the three segments', () => {
  const pass = (ms: number) =>
    act(async () => {
      await jest.advanceTimersByTimeAsync(ms);
    });
  const bars = (view: ReturnType<typeof render>) =>
    view
      .UNSAFE_getAllByType('ProgressBar' as never)
      .map((n: { props: { colors: string[] } }) => n.props.colors[0]);
  /** How far the green over the first two has come. */
  const cover = (view: ReturnType<typeof render>) =>
    view.UNSAFE_root.findAll((n: { type: unknown }) => n.type === 'View')
      .map((n: { props: { style?: ViewStyle } }) =>
        StyleSheet.flatten(n.props.style)
      )
      .filter(
        (style: ViewStyle) =>
          style?.backgroundColor === 'green' && style.opacity !== undefined
      )
      .map((style: ViewStyle) => style.opacity);

  it('the first two turn green as the third light comes to its end, not in one frame', async () => {
    const lights = createEntryLights();
    const view = render(card(lights, 2));
    send(lights, 3);
    const clock = lights.coming(2)!.clock;
    const at = async (ms: number) => {
      act(() => clock.setValue(ms));
      view.rerender(card(lights, 3, 10));
    };
    await pass(FLIGHT_MS);
    await at(FLIGHT_MS + 200);
    // The third one fills up in green from the start.
    expect(bars(view)).toEqual(['#111', '#111', 'green']);
    expect(cover(view)).toEqual([0, 0]);
    await at(FLIGHT_MS + LOOK_MS - 120);
    for (const share of cover(view)) {
      expect(share).toBeGreaterThan(0.3);
      expect(share).toBeLessThan(0.7);
    }
    // All three before the dawn.
    await at(FLIGHT_MS + LOOK_MS);
    expect(cover(view)).toEqual([1, 1]);
    // Later the segments themselves are green under it.
    await pass(ROAD_COMES_MS);
    expect(bars(view)).toEqual(['green', 'green', 'green']);
  });

  it('without a light they are what the day is', () => {
    const view = render(card(createEntryLights(), 3));
    expect(bars(view)).toEqual(['green', 'green', 'green']);
    expect(cover(view)).toEqual([]);
    view.rerender(card(createEntryLights(), 2));
    expect(bars(view)).toEqual(['#111', '#111', '#111']);
  });
});

it('the sentence has the room of the highest one of the day, whichever it says', () => {
  const sentences = [
    'journal.progress.entriesNeeded',
    'journal.progress.dailyComplete',
    'journal.progress.bonusAmazing',
  ];
  for (const count of [0, 2, 3, 5]) {
    const view = render(card(createEntryLights(), count));
    const hidden = view.UNSAFE_root.findAll(
      (n: {
        type: unknown;
        props: { accessibilityElementsHidden?: boolean };
      }) => n.type === 'View' && n.props.accessibilityElementsHidden === true
    );
    expect(
      hidden.map(
        (n: {
          findByType: (type: string) => { props: { children: string } };
        }) => n.findByType('Text').props.children
      )
    ).toEqual(sentences);
    view.unmount();
  }
});

it('the filling waits a little outside its segment: at the very edge a pixel of it shows', () => {
  const lights = createEntryLights();
  const view = render(card(lights, 1));
  const segments = view.UNSAFE_root.findAll(
    (n: { props: { onLayout?: unknown } }) => n.props.onLayout !== undefined
  )[0];
  act(() =>
    segments.props.onLayout({ nativeEvent: { layout: { width: 312 } } })
  );
  send(lights, 2);
  const places = view.UNSAFE_root.findAll(
    (n: { type: unknown }) => n.type === 'View'
  )
    .map((n: { props: { style?: ViewStyle } }) =>
      StyleSheet.flatten(n.props.style)
    )
    .filter((style: ViewStyle) => Array.isArray(style?.transform))
    .map(
      (style: ViewStyle) =>
        (style.transform as unknown as { translateX: number }[])[0]!.translateX
    );
  // A segment is 100 wide.
  expect(Math.min(...places)).toBeLessThan(-100);
});
