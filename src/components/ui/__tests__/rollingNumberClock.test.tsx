/**
 * A number that rolls on a light's clock (RollingNumber `on`): no timer of JavaScript in it,
 * and its last digit is there after clockRollMs. It goes on from the number that stood there.
 * And one that gains a digit, which cannot roll: the old one goes, then the new one comes.
 * Without motion the new number stands in the very render that brings it.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { Animated, StyleSheet, ViewStyle } from 'react-native';
import { clockRollMs, RollingNumber } from '../RollingNumber';

jest.unmock('react-native');
let mockStill = false;
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  useAnimatedStyle: () => ({}),
  useReducedMotion: () => mockStill,
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: { text: '#000' } }),
}));
jest.mock('../scrollChoreography', () => ({
  seenDelay: () => 0,
  useCardSeen: () => ({ seen: true, seenAfter: 0 }),
}));
jest.mock('../primitives', () => ({
  toneColor: () => '#000',
  typeStyle: () => ({ fontSize: 16, lineHeight: 20 }),
}));

const AT = 1340;
type Node = { type: unknown; props: { style?: unknown } };

/** How far every digit's column has rolled, in digits. */
function digitsOf(view: ReturnType<typeof render>): number[] {
  const strips = view.UNSAFE_root.findAll((n: Node) => n.type === 'View')
    .map((n: Node) => StyleSheet.flatten(n.props.style as ViewStyle))
    .filter(
      (style: ViewStyle) => style?.position === 'absolute' && style.transform
    );
  const line = view.UNSAFE_root.findAll(
    (n: Node) =>
      n.type === 'View' &&
      StyleSheet.flatten(n.props.style as ViewStyle)?.overflow === 'hidden'
  );
  const height = StyleSheet.flatten(line[0].props.style as ViewStyle)
    .height as number;
  return strips.map(
    (style: ViewStyle) =>
      -(style.transform as { translateY: number }[])[0]!.translateY / height + 0
  );
}
/** Without motion a column holds only its digit: no strip to roll. */
const stillDigits = (view: ReturnType<typeof render>) =>
  view.UNSAFE_root.findAll(
    (n: Node) =>
      n.type === 'View' &&
      StyleSheet.flatten(n.props.style as ViewStyle)?.position === 'absolute'
  )
    .map((strip: { findAll: (is: (n: Node) => boolean) => Node[] }) =>
      strip.findAll(n => n.type === 'Text')
    )
    .map((texts: Node[]) =>
      texts.length === 1
        ? (texts[0]!.props as { children?: unknown }).children
        : '?'
    )
    .join('');
const digitsAt = (text: string, ms: number) =>
  digitsOf(
    render(
      <RollingNumber
        text={text}
        on={{ clock: new Animated.Value(ms), at: AT }}
      />
    )
  );

afterEach(() => jest.restoreAllMocks());

it('stands at zero until its moment, and shows the number when it is over', () => {
  const start = jest.spyOn(Animated, 'spring');
  expect(digitsAt('+125 XP', AT)).toEqual([0, 0, 0]);
  const half = digitsAt('+125 XP', AT + 200);
  expect(half.every(digit => digit > 0)).toBe(true);
  expect(half[0]!).toBeLessThan(1);
  expect(digitsAt('+125 XP', AT + clockRollMs(3))).toEqual([1, 2, 5]);
  // No spring with a delay: that would wait for JavaScript.
  expect(start).not.toHaveBeenCalled();
});

it('rolls from the right, like a counter', () => {
  const [hundreds, , units] = digitsAt('+555 XP', AT + 60);
  expect(hundreds!).toBeLessThan(units!);
});

describe('a number that stood there before', () => {
  let spring: jest.SpyInstance;
  const shown = (clock: Animated.Value | null, text: string) => (
    <RollingNumber
      text={text}
      on={clock ? { clock, at: AT } : undefined}
      rollIn={false}
    />
  );
  beforeEach(() => {
    jest.useFakeTimers();
    spring = jest
      .spyOn(Animated, 'spring')
      .mockReturnValue({ start: () => {} } as never);
  });
  afterEach(() => jest.useRealTimers());

  it('goes on from it, and the next light from where this one brought it', () => {
    const view = render(shown(null, '1'));
    // The light sets off: nothing moves yet.
    view.rerender(shown(new Animated.Value(0), '2'));
    expect(digitsOf(view)).toEqual([1]);
    act(() => jest.advanceTimersByTime(AT));
    // Another light, another clock.
    view.rerender(shown(new Animated.Value(AT + 100), '3'));
    expect(digitsOf(view)[0]!).toBeGreaterThan(2);
    expect(digitsOf(view)[0]!).toBeLessThan(3);
    act(() => jest.advanceTimersByTime(AT));
    expect(spring).not.toHaveBeenCalled();
    // Taken back without a light: a spring, and it starts from the three.
    view.rerender(shown(null, '2'));
    expect(digitsOf(view)).toEqual([3]);
    expect(spring).toHaveBeenCalledTimes(1);
    expect(spring.mock.calls[0]![1]).toMatchObject({ toValue: 2 });
  });

  it('stays as it is when the light is called off on its way', () => {
    const view = render(shown(null, '1'));
    view.rerender(shown(new Animated.Value(0), '2'));
    act(() => jest.advanceTimersByTime(AT - 10));
    view.rerender(shown(null, '1'));
    // Not up to two and back.
    expect(digitsOf(view)).toEqual([1]);
    expect(spring).not.toHaveBeenCalled();
  });
});

describe('a number that gains a digit', () => {
  let clocks: { set: (ms: number) => void; over: () => void }[];
  let spring: jest.SpyInstance;
  beforeEach(() => {
    mockStill = false;
    clocks = [];
    spring = jest.spyOn(Animated, 'spring');
    jest.spyOn(Animated, 'timing').mockImplementation(
      (clock: unknown) =>
        ({
          start: (over: (end: { finished: boolean }) => void) =>
            clocks.push({
              set: ms => (clock as Animated.Value).setValue(ms),
              over: () => over({ finished: true }),
            }),
          stop: () => {},
        }) as never
    );
  });

  const percent = (text: string) => (
    <RollingNumber text={text} rollIn={false} align="right" />
  );
  /** The old number (null = gone) and the new one: their text, and how much of them is seen. */
  const seen = (view: ReturnType<typeof render>) => {
    const fading = view.UNSAFE_root.findAll(
      (n: Node) =>
        n.type === 'View' &&
        StyleSheet.flatten(n.props.style as ViewStyle)?.opacity !== undefined
    ).map((n: Node) => StyleSheet.flatten(n.props.style as ViewStyle));
    const old = fading.find(
      (style: ViewStyle) => style.position === 'absolute'
    );
    return {
      old: view.queryByText('91%') ? old?.opacity : null,
      now: fading.find((style: ViewStyle) => style.position !== 'absolute')
        ?.opacity,
    };
  };

  it('is swapped whole: no number between the two, never both at once', () => {
    const view = render(percent('91%'));
    expect(seen(view)).toEqual({ old: null, now: undefined });
    view.rerender(percent('100%'));
    // The new number stands there from the start; nothing rolls.
    expect(digitsOf(view)).toEqual([1, 0, 0]);
    expect(spring).not.toHaveBeenCalled();
    expect(clocks).toHaveLength(1);
    const at = (ms: number) => {
      act(() => clocks[0]!.set(ms));
      view.rerender(percent('100%'));
      return seen(view);
    };
    expect(at(0)).toEqual({ old: 1, now: 0 });
    expect(at(120)).toEqual({ old: 0, now: 0 });
    expect(at(320)).toEqual({ old: 0, now: 1 });
    act(() => clocks[0]!.over());
    expect(seen(view)).toEqual({ old: null, now: 1 });
    // From here it rolls like any other.
    view.rerender(percent('103%'));
    expect(clocks).toHaveLength(1);
    expect(spring).toHaveBeenCalledTimes(1);
    expect(spring.mock.calls[0]![1]).toMatchObject({ toValue: 3 });
    // A reader hears the number that holds.
    expect(view.getByLabelText('103%')).toBeTruthy();
  });

  it('its digits stand, also where the first number rolled in', () => {
    const view = render(<RollingNumber text="9" />);
    expect(spring).toHaveBeenCalledTimes(1);
    view.rerender(<RollingNumber text="10" />);
    expect(digitsOf(view)).toEqual([1, 0]);
    expect(spring).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['left', { left: 0 }],
    ['center', { left: '50%', transform: [{ translateX: '-50%' }] }],
    ['right', { right: 0 }],
  ] as const)(
    'the old one goes out at the %s, where it stood',
    (align, place) => {
      const number = (text: string) => (
        <RollingNumber text={text} align={align} />
      );
      const view = render(number('9'));
      view.rerender(number('10'));
      const leaving = view.UNSAFE_root.findAll((n: Node) => n.type === 'View')
        .map((n: Node) => StyleSheet.flatten(n.props.style as ViewStyle))
        .find(
          (style: ViewStyle) =>
            style?.position === 'absolute' && style.bottom === 0
        );
      expect(leaving).toMatchObject(place);
    }
  );

  it('with reduced motion the new one is there at once', () => {
    mockStill = true;
    const view = render(percent('91%'));
    view.rerender(percent('100%'));
    expect(seen(view)).toEqual({ old: null, now: 1 });
    expect(stillDigits(view)).toBe('100');
    expect(clocks).toHaveLength(0);
  });
});

describe('without motion', () => {
  beforeEach(() => {
    mockStill = true;
  });
  afterEach(() => {
    mockStill = false;
  });

  it('a digit changes in the render itself, never in a step after it', () => {
    // Set in an effect it was seen at once, and the next render brought the old one back
    // for 48 ms: a goal's "5" went to 6, 5 and 6 again (2026-12-29).
    const steps = jest.spyOn(Animated.Value.prototype, 'setValue');
    const spring = jest.spyOn(Animated, 'spring');
    const view = render(<RollingNumber text="+145 XP" />);
    expect(stillDigits(view)).toBe('145');
    view.rerender(<RollingNumber text="+170 XP" />);
    expect(stillDigits(view)).toBe('170');
    expect(steps).not.toHaveBeenCalled();
    expect(spring).not.toHaveBeenCalled();
  });
});
