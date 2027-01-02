/**
 * Choosing a tile in the intro (HabitStep, GoalStep, TaskFrame): the page moves only when the
 * card it opened would not be seen, and never past the choice itself; "Something else" always
 * brings the keyboard, the field above it is found; while somebody works in the card, the tiles
 * are away; and a second tap on the chosen tile never erases what somebody has written.
 */
import React from 'react';
import {
  DeviceEventEmitter,
  Keyboard,
  Platform,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GoalStep } from '../GoalStep';
import { HabitStep } from '../HabitStep';
import { SkyInput } from '../parts';

jest.unmock('react-native');
let mockStill = false;
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  FadeIn: {
    duration: () => ({ delay: (ms: number) => `fade in after ${ms}` }),
  },
  FadeOut: { duration: () => 'fade out' },
  LayoutAnimationConfig: ({ children }: { children: unknown }) => children,
  Easing: { out: (curve: string) => `fast, ${curve}`, cubic: 'then slow' },
  LinearTransition: {
    duration: (ms: number) => ({
      easing: (curve: string) => `move ${ms} ms, ${curve}`,
    }),
  },
  useAnimatedStyle: () => ({}),
  useReducedMotion: () => mockStill,
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@/src/components/ui/touchTravel', () => ({ TOUCH_TRAVEL: {} }));
/** Where the keyboard's upper edge is (null = it is away), and who wants to know. */
const mockKeyboard = {
  current: null as number | null,
  heard: new Set<() => void>(),
};
jest.mock('@/src/components/ui', () => {
  const { Pressable } = jest.requireActual('react-native');
  return {
    PressableScale: Pressable,
    typeStyle: () => ({}),
    fieldType: () => ({}),
    useKeyboardLift: () => ({ lift: { value: 0 } }),
    ...jest.requireActual('@/src/components/ui/useFieldReveal'),
  };
});
jest.mock('../sky', () => ({
  COMPACT_DISPLAY: 820,
  SKY_BUTTON_HEIGHT: 56,
  SkyButton: () => null,
  SkyEdge: () => null,
  StepIn: 'StepIn',
  sunOver: () => 40,
  topEdgeShown: () => 0,
  useKeyboardTop: () =>
    jest.requireActual('react').useSyncExternalStore(
      (told: () => void) => {
        mockKeyboard.heard.add(told);
        return () => mockKeyboard.heard.delete(told);
      },
      () => mockKeyboard.current
    ),
  skyStyles: {},
}));
jest.mock('@/src/components/habits/composer/HabitComposer', () => ({
  COMPOSER_COLORS: [],
  DayToggle: () => null,
  Swatch: () => null,
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (key: string) => (key === 'common.locale' ? 'en-US' : key),
  }),
}));
jest.mock('@/src/contexts/HabitsContext', () => ({
  useHabits: () => ({ actions: { createHabit: jest.fn() } }),
}));
jest.mock('@/src/contexts/GoalsContext', () => ({
  useGoals: () => ({ actions: { createGoal: jest.fn() } }),
}));
jest.mock('@/src/contexts/TutorialContext', () => ({
  useTutorial: () => ({ actions: { setOnboardingHabit: jest.fn() } }),
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: { habit: {} }, mode: 'light' }),
}));
jest.mock('@/src/utils/tutorialAchievementGate', () => ({
  armOnboardingTrophy: jest.fn(),
}));
jest.mock('@/src/services/analytics', () => ({ FirstDayAnalytics: {} }));

/** The curve of the button on the keyboard (useKeyboardLift). */
const CURVE = 'move 250 ms, fast, then slow';
const DOWN = 'move 325 ms, fast, then slow';
const onPick = jest.fn();
const day = { habit: null, goal: null, gratitude: false };
const steps = [
  {
    step: 'habit',
    page: (
      <HabitStep
        day={day}
        onPick={onPick}
        onSkip={jest.fn()}
        onCreated={jest.fn()}
      />
    ),
    ready: 'onboarding.habitPresets.water',
    another: 'onboarding.habitPresets.read',
    own: 'onboarding.habit.customTile',
  },
  {
    step: 'goal',
    page: (
      <GoalStep
        day={day}
        onPick={onPick}
        onSkip={jest.fn()}
        onCreated={jest.fn()}
      />
    ),
    ready: 'goals.templates.loseWeight',
    another: 'goals.templates.readBooks',
    own: 'onboarding.goal.customTile',
  },
];
const pass = (ms: number) => act(async () => jest.advanceTimersByTimeAsync(ms));
const tap = (label: string) =>
  act(async () => fireEvent.press(screen.getByLabelText(label)));
const scroller = () => screen.UNSAFE_getAllByType(ScrollView)[0]!;
const wentTo = () => scroller().instance.scrollTo as jest.Mock;
const field = (i = 0) => screen.UNSAFE_getAllByType(TextInput)[i]!;
/** The keyboard comes up to here, or goes away (null). */
const keyboard = (screenY: number | null) =>
  act(async () => {
    mockKeyboard.current = screenY;
    mockKeyboard.heard.forEach(told => told());
    const ios = Platform.OS === 'ios';
    if (screenY === null) {
      if (ios) DeviceEventEmitter.emit('keyboardWillHide', {});
      // React Native remembers a keyboard that stands, for the next page as well.
      DeviceEventEmitter.emit('keyboardDidHide', {});
    } else {
      DeviceEventEmitter.emit(ios ? 'keyboardWillShow' : 'keyboardDidShow', {
        endCoordinates: { screenY },
      });
    }
  });
/**
 * What tells its size, from the top of the page down: the header, the page, its things, the
 * tiles together, every tile, the button's strip.
 */
const measured = () =>
  screen.UNSAFE_root.findAll(
    (node: { type: unknown; props: Record<string, unknown> }) =>
      typeof node.type === 'string' && typeof node.props.onLayout === 'function'
  );
const HEADER = 0;
const PAGE = 1;
const THINGS = 2;
const TILES = 3;
const FIRST_TILE = 4;
const laid = (which: number, layout: { y?: number; height?: number }) =>
  measured().at(which)!.props.onLayout({ nativeEvent: { layout } });
const laidTile = (label: string, y: number) =>
  screen
    .getByLabelText(label)
    .props.onLayout({ nativeEvent: { layout: { y } } });
/** The air over the question, and the page's own under the card. */
const HEAD = 16;
const AIR = 12;
/** 600 of the page are seen; its tiles begin 100 under the question's top, 64 apart. */
const SEEN = 600;
const lay = ({ ready, another }: { ready: string; another: string }) =>
  act(async () => {
    laid(PAGE, { height: SEEN });
    laid(TILES, { y: 100 });
    laidTile(ready, 0);
    laidTile(another, 64);
    laid(THINGS, { height: 400 });
  });
/** Everything together is now this high, and the page with it. */
const grown = (things: number) =>
  act(async () => {
    laid(THINGS, { height: things });
    scroller().props.onContentSizeChange(390, HEAD + things + bottomRoom());
  });
const bottomRoom = () =>
  Object.assign({}, ...[scroller().props.contentContainerStyle].flat())
    .paddingBottom as number;

let putAway: jest.SpyInstance;
const system = Platform.OS;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockStill = false;
  mockKeyboard.current = null;
  putAway = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
});
afterEach(() => {
  Platform.OS = system;
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe.each(steps)(
  'the $step step',
  ({ step, page, ready, another, own }) => {
    it('brings its tiles with the step itself, with no fade of their own', () => {
      render(page);
      // The question with its hint, and the tiles.
      const leaving = screen.UNSAFE_root.findAllByProps({
        exiting: 'fade out',
      });
      expect(leaving).toHaveLength(2);
      const fading = (thing: { props: { entering?: unknown } }) =>
        thing.props.entering !== undefined;
      expect(leaving.filter(fading)).toEqual([]);
    });

    it.each([
      { phone: 'a small phone', height: 667, takes: 'one line', lines: 1 },
      {
        phone: 'any other',
        height: 812,
        takes: 'all it needs',
        lines: undefined,
      },
    ])(
      'on $phone the question takes $takes once a card stands under it',
      async ({ height, lines }) => {
        jest
          .spyOn(jest.requireActual('react-native'), 'useWindowDimensions')
          .mockReturnValue({ width: 375, height, scale: 2, fontScale: 1 });
        render(page);
        const question = () =>
          screen.getByText(`onboarding.${step}.title`).props;
        const hint = () => screen.queryByText(`onboarding.${step}.subtitle`);
        // Nothing is chosen yet: the keyboard of the step before.
        await keyboard(500);
        expect(question().numberOfLines).toBeUndefined();
        expect(hint()).toBeTruthy();
        await keyboard(null);
        // Its two lines and the hint sent the page away for the card, and the question with it.
        await tap(ready);
        const same = () => {
          expect(question().numberOfLines).toBe(lines);
          expect(hint() === null).toBe(lines === 1);
        };
        same();
        // It must not come and go with the keyboard.
        await keyboard(500);
        same();
        await keyboard(null);
        same();
        // The tiles glide up under the shorter one.
        expect(measured().at(TILES)!.props.layout).toBe(
          lines === 1 ? CURVE : undefined
        );
      }
    );

    it('moves its card on the curve of the button, or the button drives over it', async () => {
      render(page);
      await tap(ready);
      const moving = () =>
        screen.UNSAFE_root.findAll(
          (node: { type: unknown; props: { layout?: unknown } }) =>
            node.type === 'AnimatedView' && node.props.layout !== undefined
        ).map((node: { props: { layout?: unknown } }) => node.props.layout);
      // The card with its place, and its frame.
      await keyboard(500);
      expect(moving()).toEqual([CURVE, CURVE]);
      // Down, the button goes slower, and the card over it as well.
      await keyboard(null);
      expect(moving()).toEqual([DOWN, DOWN]);
    });

    it('stands still as long as the card it opened is seen', async () => {
      render(page);
      await lay({ ready, another });
      await tap(ready);
      // Its last line ends right at the edge: only the air under it is hidden.
      await grown(SEEN - HEAD);
      await pass(700);
      expect(wentTo()).not.toHaveBeenCalled();
      expect(bottomRoom()).toBe(AIR);
    });

    it('takes a few missing points out of the air over the question', async () => {
      render(page);
      await lay({ ready, another });
      await tap(ready);
      await grown(SEEN - HEAD + 6);
      expect(wentTo()).toHaveBeenCalledWith({ y: AIR + 6, animated: true });
      await pass(700);
      expect(wentTo()).toHaveBeenCalledTimes(1);
    });

    it('looks again for another choice, though nothing has changed its size', async () => {
      render(page);
      await lay({ ready, another });
      await tap(ready);
      await grown(700);
      await pass(100);
      await tap(another);
      expect(wentTo()).toHaveBeenCalledTimes(1);
      await pass(100);
      expect(wentTo()).toHaveBeenCalledTimes(2);
      expect(wentTo()).toHaveBeenLastCalledWith({
        y: HEAD + 700 + AIR - SEEN,
        animated: true,
      });
    });

    it('otherwise brings the tiles to the top, but never past the chosen one', async () => {
      render(page);
      await lay({ ready, another });
      await tap(ready); // in the first row, 132 under the page's top
      await grown(700);
      await pass(100);
      expect(wentTo()).toHaveBeenLastCalledWith({
        y: 132 - 20,
        animated: true,
      });
    });

    it('makes the room for it first where the page is too short', async () => {
      render(page);
      await lay({ ready, another });
      await tap(another); // in the second row
      await grown(620);
      await pass(100);
      // 48 are hidden, the tiles need 112.
      expect(wentTo()).not.toHaveBeenCalled();
      expect(bottomRoom()).toBe(AIR + 64);
      await grown(620);
      expect(wentTo()).toHaveBeenCalledTimes(1);
      expect(wentTo()).toHaveBeenCalledWith({ y: 112, animated: true });
    });

    it('keeps only the room it needs once the tiles are in their place', async () => {
      render(page);
      await lay({ ready, another });
      await tap(another);
      // The question got shorter in the same moment. React Native tells of the whole first,
      // of the tiles in it only then: until that they seem to be 60 lower.
      await act(async () => {
        laid(THINGS, { height: 620 });
        laid(TILES, { y: 40 });
      });
      // 48 are hidden, the tiles need 52; from where they stood it was 112.
      expect(bottomRoom()).toBe(AIR + 4);
      await grown(620);
      expect(wentTo()).toHaveBeenCalledTimes(1);
      expect(wentTo()).toHaveBeenCalledWith({ y: 52, animated: true });
    });

    it('goes to a card that comes late on a slow phone, unless a finger has the page', async () => {
      render(page);
      await lay({ ready, another });
      await tap(ready);
      await pass(300);
      expect(wentTo()).not.toHaveBeenCalled();
      await grown(700);
      expect(wentTo()).toHaveBeenCalledTimes(1);

      await tap(another);
      await act(async () => scroller().props.onScrollBeginDrag());
      await pass(100);
      await grown(720);
      expect(wentTo()).toHaveBeenCalledTimes(1);
    });

    it('jumps there without gliding for somebody with reduced motion', async () => {
      mockStill = true;
      render(page);
      await lay({ ready, another });
      await tap(ready);
      await grown(700);
      await pass(100);
      expect(wentTo()).toHaveBeenCalledWith({ y: 112, animated: false });
    });

    it('lets a tap through the empty strip over the button', () => {
      render(page);
      // It rides on the keyboard over the row under the field.
      expect(measured().at(-1)!.props.pointerEvents).toBe('box-none');
    });

    it('brings the field being typed in above the button on the keyboard', async () => {
      render(page);
      await lay({ ready, another });
      await tap(own);
      laid(HEADER, { height: 150 });
      laid(-1, { height: 52 + 56 + 12 }); // the sun's strip, the button, the air under it
      const at = (y: number) =>
        (field().instance.measure as jest.Mock).mockImplementation(
          (done: (...box: number[]) => void) => done(0, 0, 300, 48, 20, y)
        );
      (field().instance.isFocused as jest.Mock).mockReturnValue(true);
      at(400);
      await act(async () => fireEvent(field(), 'focus'));
      await pass(900); // the first keyboard after a start takes its time
      await keyboard(500);
      await pass(300); // the tiles are leaving
      expect(wentTo()).not.toHaveBeenCalled();
      await pass(20);
      // The keyboard at 500, on it the button (68) and air (12); the card's rest (69) is seen, too.
      const limit = 500 - 68 - 12 - 69;
      expect(wentTo()).toHaveBeenCalledWith({ y: 448 - limit, animated: true });
      // Seen already: it stays where it is.
      wentTo().mockClear();
      at(limit - 48);
      await act(async () => fireEvent(field(), 'focus'));
      await pass(320);
      expect(wentTo()).not.toHaveBeenCalled();
    });

    it('gets longer by what the keyboard covers, on both systems: its tiles leave as it comes', async () => {
      // Left to iOS, the page would scroll to where the field stood before they left.
      const covers = async (os: typeof Platform.OS) => {
        Platform.OS = os;
        const { unmount } = render(page);
        // The page ends 150 above the end of the screen: under it is the strip of the button.
        let around = scroller().parent!;
        while (around.type !== View) around = around.parent!;
        const { instance } = around;
        (instance.measure as jest.Mock).mockImplementation(function (
          this: unknown,
          done: (...box: number[]) => void
        ) {
          done(0, 0, 390, this === instance ? 600 : 750, 0, 0);
        });
        const before = bottomRoom();
        await keyboard(500);
        const more = bottomRoom() - before;
        unmount();
        await keyboard(null);
        return more;
      };
      // The button on the keyboard needs its room, too.
      expect(await covers('ios')).toBe(56 + 12 + (600 - 500));
      expect(await covers('android')).toBe(56 + 12 + (600 - 500));
    });

    it('puts the tiles away while somebody types, with the question at the top', async () => {
      render(page);
      await lay({ ready, another });
      await tap(ready);
      await act(async () =>
        fireEvent.scroll(scroller(), {
          nativeEvent: { contentOffset: { x: 0, y: 80 } },
        })
      );
      await keyboard(500);
      expect(screen.queryByLabelText(another)).toBeNull();
      expect(field().props.value).toBe(ready); // the card stays
      expect(wentTo()).toHaveBeenCalledTimes(1);
      expect(wentTo()).toHaveBeenCalledWith({ y: 0, animated: true });
      // Only the field moves the page now.
      await grown(700);
      await pass(700);
      expect(wentTo()).toHaveBeenCalledTimes(1);

      // The keyboard goes: they are back, and the page goes to the card and its tile.
      await keyboard(null);
      expect(screen.queryByLabelText(another)).toBeTruthy();
      // They wait for the card to leave their place; the first time they came with the step.
      const waiting = { entering: 'fade in after 195' };
      expect(screen.UNSAFE_root.findAllByProps(waiting)).toHaveLength(1);
      await lay({ ready, another });
      await grown(700);
      await pass(100);
      expect(wentTo()).toHaveBeenLastCalledWith({ y: 112, animated: true });
    });

    it('finds a field that is too low even without the tiles only once the page stands', async () => {
      Platform.OS = 'android';
      render(page);
      await lay({ ready, another });
      await tap(ready);
      await act(async () => {
        laid(HEADER, { height: 150 });
        laid(-1, { height: 52 + 56 + 12 });
      });
      /** Its lower edge may be here: over the button (68), its air and the card's rest. */
      const limit = 500 - 68 - 12 - 69;
      let y = 0;
      const scrolled = (to: number) =>
        act(async () => {
          y = to;
          fireEvent.scroll(scroller(), {
            nativeEvent: { contentOffset: { x: 0, y } },
          });
        });
      await scrolled(80);
      (field().instance.isFocused as jest.Mock).mockReturnValue(true);
      (field().instance.measure as jest.Mock).mockImplementation(
        (done: (...box: number[]) => void) =>
          done(0, 0, 300, 48, 20, limit + 30 - 48 - y)
      );
      await act(async () => fireEvent(field(), 'focus'));
      await pass(200); // a slow phone: the keyboard comes long after the focus
      await keyboard(500);
      expect(wentTo()).toHaveBeenLastCalledWith({ y: 0, animated: true });
      wentTo().mockClear();
      await pass(240); // still gliding, 80 of the way to go: here it is high enough
      await scrolled(0);
      expect(wentTo()).not.toHaveBeenCalled();
      await pass(90);
      expect(wentTo()).toHaveBeenCalledTimes(1);
      expect(wentTo()).toHaveBeenCalledWith({ y: 30, animated: true });
      await keyboard(null);
    });

    it('goes back to an own thing as well once its keyboard has gone', async () => {
      render(page);
      await tap(own);
      await keyboard(500);
      expect(screen.queryByLabelText(ready)).toBeNull();
      expect(wentTo()).not.toHaveBeenCalled(); // it has not moved, there is nothing to take back
      await keyboard(null);
      await lay({ ready, another });
      await act(async () => laidTile(own, 192));
      await grown(700);
      await pass(100);
      expect(wentTo()).toHaveBeenLastCalledWith({ y: 128, animated: true });
    });

    it('keeps its tiles under a keyboard the step before has left behind', () => {
      mockKeyboard.current = 500;
      render(page);
      expect(screen.queryByLabelText(ready)).toBeTruthy();
    });

    it('brings the keyboard for an own choice even when the card already stands', async () => {
      render(page);
      await lay({ ready, another });
      await tap(ready);
      await pass(100);
      const readyField = field().instance;
      expect(field().props.autoFocus).toBe(false);
      wentTo().mockClear();
      await tap(own);
      // Only a field that has just come takes the keyboard.
      expect(field().instance).not.toBe(readyField);
      expect(field().props.autoFocus).toBe(true);
      expect(field().props.value).toBe('');
      // The field finds its place above the keyboard by itself.
      await pass(100);
      expect(wentTo()).not.toHaveBeenCalled();
      // Back to a ready one: the field with the keyboard leaves.
      const ownField = field().instance;
      await tap(another);
      expect(field().instance).not.toBe(ownField);
      expect(field().props.value).toBe(another);
    });

    it('puts the keyboard away for a ready choice: it would hide the card', async () => {
      render(page);
      await tap(own);
      expect(putAway).not.toHaveBeenCalled();
      await tap(ready);
      expect(putAway).toHaveBeenCalledTimes(1);
      // Somebody changing a ready one taps another: the page goes to the card, not under the keyboard.
      await tap(another);
      expect(putAway).toHaveBeenCalledTimes(2);
    });

    it('keeps what they wrote when the chosen tile is tapped again', async () => {
      render(page);
      await tap(own);
      await act(async () => fireEvent.changeText(field(), 'Go for a walk'));
      await tap(own);
      expect(field().props.value).toBe('Go for a walk');
      expect(onPick).toHaveBeenCalledTimes(1);
      await tap(ready);
      await act(async () => fireEvent.changeText(field(), 'My own words'));
      await tap(ready);
      expect(field().props.value).toBe('My own words');
    });
  }
);

it('shows the end of the colours and days it has opened, and shuts them with another choice', async () => {
  render(steps[0]!.page);
  await lay(steps[0]!);
  await tap('onboarding.habitPresets.water');
  await tap('onboarding.customize');
  expect(putAway).toHaveBeenCalledTimes(2); // the keyboard would lie over them
  // The tiles have made room for them.
  expect(screen.queryByLabelText('onboarding.habitPresets.read')).toBeNull();
  await grown(900);
  await pass(100);
  // On a small phone still not enough: it goes to their end.
  expect(wentTo()).toHaveBeenCalledWith({
    y: HEAD + 900 + AIR - SEEN,
    animated: true,
  });
  expect(screen.queryByText('onboarding.habit.daysLabel')).toBeTruthy();
  await tap('onboarding.customize');
  expect(screen.queryByText('onboarding.habit.daysLabel')).toBeNull();
  await tap('onboarding.habitPresets.read');
  expect(field().props.value).toBe('onboarding.habitPresets.read');
});

it('colours the caret of a field with many lines anew, or iOS leaves it blue', () => {
  const caret = (multiline: boolean) => {
    const { unmount } = render(<SkyInput multiline={multiline} />);
    const { selectionColor } = screen.UNSAFE_getByType(TextInput).props;
    unmount();
    return selectionColor;
  };
  expect(caret(true)).toMatch(/^#F6C35/);
  expect(caret(true)).not.toBe(caret(false));
});

describe("the goal's card", () => {
  const page = steps[1]!.page;

  it('writes the number as its tile does, and keeps only the digits of what is typed', async () => {
    render(page);
    await tap('goals.templates.saveMoney');
    expect(field(1).props.value).toBe('5,000');
    await act(async () => fireEvent.changeText(field(1), '12,5000 $'));
    expect(field(1).props.value).toBe('125,000');
    await act(async () => fireEvent.changeText(field(1), ''));
    expect(field(1).props.value).toBe('');
  });

  it('offers six of the templates, each of them a real one', () => {
    render(page);
    const tiles = measured().length - FIRST_TILE - 1;
    expect(tiles).toBe(6 + 1);
  });
});
