/**
 * The intro's sky (sky.tsx): the sun sets while somebody types, for the keyboard lets it
 * shine through its keys, and what stands above the button is counted from it.
 * Without motion everything stands in its place in the render that brings it.
 */
import React from 'react';
import { Animated, Dimensions, Keyboard, StyleSheet, Text } from 'react-native';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import { DaySlots } from '../parts';
import { Sky, StepIn, sunOver, useKeyboardTop } from '../sky';

jest.unmock('react-native');
let mockStill = false;
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  Easing: {},
  useReducedMotion: () => mockStill,
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('@/src/components/ui', () => ({
  PressableScale: 'PressableScale',
  typeStyle: () => ({}),
}));
jest.mock('@/src/components/ui/touchTravel', () => ({ TOUCH_TRAVEL: {} }));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

let heard: Record<string, (e: unknown) => void> = {};
const keyboard = (event: string, screenY = 0) =>
  act(() => heard[event]!({ endCoordinates: { screenY } }));

beforeEach(() => {
  heard = {};
  jest.spyOn(Keyboard, 'metrics').mockReturnValue(undefined);
  jest.spyOn(Keyboard, 'addListener').mockImplementation(((
    event: string,
    listen: (e: unknown) => void
  ) => {
    heard[event] = listen;
    return { remove: () => delete heard[event] };
  }) as never);
});
afterEach(() => jest.restoreAllMocks());

describe('useKeyboardTop', () => {
  it('follows the keyboard with its first move', () => {
    const { result, unmount } = renderHook(useKeyboardTop);
    expect(result.current).toBeNull();
    keyboard('keyboardWillShow', 520);
    expect(result.current).toBe(520);
    keyboard('keyboardWillHide');
    expect(result.current).toBeNull();
    unmount();
    expect(heard).toEqual({});
  });

  it('knows about one that is already there, even when it is already leaving', () => {
    jest.spyOn(Keyboard, 'metrics').mockReturnValue({ screenY: 520 } as never);
    const { result } = renderHook(useKeyboardTop);
    expect(result.current).toBe(520);
    keyboard('keyboardDidHide');
    expect(result.current).toBeNull();
  });
});

it('takes the empty keyboard an iPad shows with a real one for none', () => {
  const empty = { screenY: 0, height: 0 };
  jest.spyOn(Keyboard, 'metrics').mockReturnValue(empty as never);
  const { result } = renderHook(useKeyboardTop);
  expect(result.current).toBeNull();
  act(() => heard.keyboardWillShow!({ endCoordinates: empty }));
  expect(result.current).toBeNull();
});

describe('the sun', () => {
  const moves = () => {
    const to: [string, unknown][] = [];
    const note =
      (how: string) =>
      (
        _value: unknown,
        { toValue, duration }: { toValue: unknown; duration?: number }
      ) => {
        // The stars and the layers of the sky take 900.
        if (duration !== 900) to.push([how, toValue]);
        return { start: () => {}, stop: () => {} };
      };
    jest.spyOn(Animated, 'timing').mockImplementation(note('timing') as never);
    jest.spyOn(Animated, 'spring').mockImplementation(note('spring') as never);
    return to;
  };

  it('sets while somebody types and comes back afterwards', () => {
    const to = moves();
    const { rerender } = render(<Sky stage={1} />);
    rerender(<Sky stage={1} nudged />);
    expect(to).toEqual([
      ['spring', 20],
      ['spring', 28],
    ]);
    keyboard('keyboardWillShow', 520);
    expect(to.at(-1)).toEqual(['timing', -60]);
    keyboard('keyboardWillHide');
    expect(to.at(-1)).toEqual(['spring', 28]);
  });

  it('stays up at the ending: nobody types there', () => {
    const to = moves();
    render(<Sky stage={4} ending={{ sun: 40 }} />);
    keyboard('keyboardWillShow', 520);
    expect(to).toEqual([['spring', 50]]);
  });

  it('comes softly where the first page of the ending had none', () => {
    const to = moves();
    const { rerender } = render(<Sky stage={4} ending={{ sun: null }} />);
    expect(to).toEqual([['spring', 10]]); // under the edge of the button, and not lit
    const lit = () =>
      screen.UNSAFE_getAllByType(Animated.View).map(view => {
        const { opacity, borderRadius } = StyleSheet.flatten(view.props.style);
        return borderRadius === 95 ? Number(JSON.stringify(opacity)) : null;
      });
    expect(lit()).toContain(0);
    rerender(<Sky stage={4} ending={{ sun: 44 }} />);
    expect(to.slice(1)).toEqual([
      ['timing', 1],
      ['spring', 54],
    ]);
  });

  it('is lower where the card of the goal needs the room', () => {
    expect(sunOver(2, 812)).toBeLessThan(sunOver(2, 844));
    expect(sunOver(1, 812)).toBe(sunOver(1, 844));
    const to = moves();
    jest
      .spyOn(Dimensions, 'get')
      .mockReturnValue({ width: 375, height: 812, scale: 3, fontScale: 1 });
    render(<Sky stage={2} nudged />);
    // What is kept free above the button is what really looks out above it: 10 stand under it.
    expect(to[0]).toEqual(['spring', sunOver(2, 812) + 10]);
  });
});

describe('without motion', () => {
  beforeEach(() => {
    mockStill = true;
  });
  afterEach(() => {
    mockStill = false;
  });
  /** What moves of all that is on screen: its size, how much it is seen and where it stands. */
  const standing = () =>
    screen
      .UNSAFE_getAllByType(Animated.View)
      .map(view => StyleSheet.flatten(view.props.style));

  it('the sun and each step stand in their places at once', () => {
    const steps = jest.spyOn(Animated.Value.prototype, 'setValue');
    const spring = jest.spyOn(Animated, 'spring');
    const timing = jest.spyOn(Animated, 'timing');
    const page = (nudged: boolean) => (
      <>
        <Sky stage={1} nudged={nudged} />
        <StepIn when={nudged}>
          <Text>card</Text>
        </StepIn>
      </>
    );
    const sun = () =>
      standing().find(style => style.borderRadius === 95)!.transform;
    const step = () => standing().at(-1)!.opacity;
    const { rerender } = render(page(false));
    const before = steps.mock.calls.length;
    expect(sun()).toEqual([{ translateY: -20 }]);
    expect(step()).toBe(0);
    rerender(page(true));
    expect(sun()).toEqual([{ translateY: -28 }]);
    expect(step()).toBe(1);
    expect(steps.mock.calls.length).toBe(before);
    expect(spring).not.toHaveBeenCalled();
    // Only the stars and the colours of the sky dissolve.
    expect(new Set(timing.mock.calls.map(([, to]) => to.duration))).toEqual(
      new Set([900])
    );
  });

  it('a slot just filled has its size from the start', () => {
    const steps = jest.spyOn(Animated.Value.prototype, 'setValue');
    const spring = jest.spyOn(Animated, 'spring');
    render(
      <DaySlots
        current={2}
        day={{
          habit: { icon: 'repeat', color: '#2F6FED' },
          goal: null,
          gratitude: false,
        }}
      />
    );
    const sizes = standing().map(style =>
      Number(JSON.stringify(style.transform[0].scale))
    );
    expect(sizes).toEqual([1, 1, 1, 1, 1]);
    expect(steps).not.toHaveBeenCalled();
    expect(spring).not.toHaveBeenCalled();
  });
});
