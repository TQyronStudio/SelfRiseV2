/**
 * The row of today's habits on Home (technical-guides:Home.md, rule 8): nothing moves under
 * the finger, a finished tile leaves for the end, and what happened elsewhere is in place at
 * once. Where the tiles go and for how long is read from the animations it starts.
 */
import React, { Suspense } from 'react';
import { act, render } from '@testing-library/react-native';
import { AccessibilityInfo, Animated } from 'react-native';
import { emitAppEvent } from '@/src/utils/appEvents';
import { HabitStrip, type TodayHabit } from '../HabitStrip';
import {
  SETTLE_AFTER_MOVE_MS,
  SETTLE_AFTER_TAP_MS,
  SETTLE_AFTER_XP_MS,
  XP_PATIENCE_MS,
} from '../habitStripLogic';

// The global setup replaces react-native with a few stubs; this test renders.
jest.unmock('react-native');
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('@/src/contexts/ThemeContext', () => {
  const { designThemes } = jest.requireActual('@/src/design/tokens');
  return { useDesign: () => designThemes.light };
});
let mockStill = false;
jest.mock('react-native-reanimated', () => ({ useReducedMotion: () => mockStill }));
/** How many tiles were made anew so far (each holds one name). */
let mockMade = 0;
jest.mock('@/src/components/ui', () => {
  const { useEffect } = jest.requireActual('react');
  const AppText = () => {
    useEffect(() => {
      mockMade += 1;
    }, []);
    return null;
  };
  return { AppText, PressableScale: 'PressableScale' };
});
const mockFeel = jest.fn();
jest.mock('@/src/services/feelService', () => ({ feel: (moment: string) => mockFeel(moment) }));

/** Every move the row starts: which value goes where and for how long. */
type Move = { value: Animated.Value; to: number; duration: number };
let moves: Move[] = [];
const names = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const habits = (done: string, of = 8): TodayHabit[] =>
  names.slice(0, of).map(id => ({ id, name: id, icon: 'run', color: 'blue', done: done.includes(id) }) as never);

let reader = false;
/** How long after a tap its XP comes; null = the day's limit is reached. */
let paysAfter: number | null = 200;
beforeEach(() => {
  jest.useFakeTimers();
  mockStill = false;
  reader = false;
  paysAfter = 200;
  moves = [];
  mockFeel.mockClear();
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockImplementation(async () => reader);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: () => {} } as never);
  jest.spyOn(Animated, 'timing').mockImplementation((value, config) => {
    const move = { value: value as Animated.Value, to: config.toValue as number, duration: config.duration! };
    return {
      start: (done?: (r: { finished: boolean }) => void) => {
        moves.push(move);
        move.value.setValue(move.to);
        done?.({ finished: true });
      },
      stop: () => {},
      reset: () => {},
    } as never;
  });
  jest.spyOn(Animated, 'spring').mockReturnValue({ start: () => {}, stop: () => {}, reset: () => {} } as never);
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const never = new Promise<never>(() => {});
const Frozen = ({ on }: { on: boolean }) => {
  if (on) throw never;
  return null;
};

async function open(done = '', count = 8) {
  const onToggle = jest.fn();
  let now = done;
  let of = count;
  let frozen = false;
  const busy = new Set<string>();
  const isBusy = (id: string) => busy.has(id);
  // As freezeOnBlur does it: the tree stays, React hides it and undoes its layout effects.
  const row = () => (
    <Suspense fallback={null}>
      <Frozen on={frozen} />
      <HabitStrip habits={habits(now, of)} onToggle={onToggle} isBusy={isBusy} />
    </Suspense>
  );
  const view = render(row());
  await act(async () => {}); // the screen reader's answer
  const show = (next: string, howMany = of) => {
    now = next;
    of = howMany;
    view.rerender(row());
  };
  onToggle.mockImplementation((habit: { id: string }, on: boolean) => {
    act(() => show(on ? now + habit.id : now.replace(habit.id, '')));
    if (paysAfter !== null) {
      setTimeout(
        () => emitAppEvent('xpGained', { amount: on ? 25 : -25, source: 'habit_completion', sourceId: habit.id } as never),
        paysAfter
      );
    }
  });
  const tiles = () => view.UNSAFE_queryAllByType('PressableScale' as never);
  const x = (node: { parent: unknown }) => {
    // The tile stands in an animated view: its place is that view's translateX.
    let up = node.parent as { props?: { style?: unknown }; parent: unknown } | null;
    for (; up; up = up.parent as typeof up) {
      const style = [up.props?.style].flat(3) as { transform?: { translateX?: unknown }[] }[];
      const at = style.find(s => s?.transform?.some(t => 'translateX' in t));
      const value = at?.transform?.find(t => 'translateX' in t)?.translateX as { __getValue?: () => number } | number;
      if (value !== undefined) return typeof value === 'number' ? value : value.__getValue!();
    }
    throw new Error('no place');
  };
  return {
    view,
    onToggle,
    show,
    busy,
    /** Another tab, and back. */
    leave: () => {
      frozen = true;
      return act(async () => view.rerender(row()));
    },
    comeBack: (done = now, howMany = of) => {
      frozen = false;
      return act(async () => show(done, howMany));
    },
    /** The tiles from left to right. */
    row: () =>
      tiles()
        .map(tile => ({ name: tile.props.accessibilityLabel as string, x: x(tile) }))
        .sort((p, q) => p.x - q.x)
        .map(tile => tile.name)
        .join(''),
    tap: (name: string) =>
      act(() => tiles().find(tile => tile.props.accessibilityLabel === name)!.props.onPress()),
    scroller: () => view.UNSAFE_getByType(jest.requireActual('react-native').ScrollView),
  };
}
/** A finger that changes, and all that are then on the screen. */
const finger = (id: string, onScreen: string[]) => ({
  nativeEvent: {
    changedTouches: [{ identifier: id }],
    touches: onScreen.map(identifier => ({ identifier })),
  },
});
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));

it('opens with what is left first', async () => {
  const { row } = await open('bd');
  expect(row()).toBe('acefghbd');
  expect(moves).toEqual([]);
});

it('says what it is: a check with the habit’s name', async () => {
  const { view, tap, onToggle } = await open('b');
  const states = view
    .UNSAFE_queryAllByType('PressableScale' as never)
    .map(tile => [tile.props.accessibilityRole, tile.props.accessibilityLabel, tile.props.accessibilityState.checked]);
  expect(states.slice(0, 2)).toEqual([
    ['checkbox', 'a', false],
    ['checkbox', 'b', true],
  ]);
  tap('a');
  expect(onToggle).toHaveBeenLastCalledWith({ id: 'a', color: 'blue' }, true, null);
  expect(mockFeel).toHaveBeenLastCalledWith('check');
  tap('b');
  expect(onToggle).toHaveBeenLastCalledWith({ id: 'b', color: 'blue' }, false, null);
  expect(mockFeel).toHaveBeenLastCalledWith('uncheck');
});

it('a ticked tile stays put until a moment after the last tap, then leaves for the end', async () => {
  const { row, tap } = await open();
  tap('b');
  wait(SETTLE_AFTER_TAP_MS - 100);
  expect(row()).toBe('abcdefgh');
  tap('d');
  wait(SETTLE_AFTER_TAP_MS - 1);
  expect(row()).toBe('abcdefgh');
  expect(moves).toEqual([]);
  wait(1);
  expect(row()).toBe('acefghbd');
  // Two tiles go out and come back; the ones behind them glide.
  const seen = moves.filter(m => m.duration > 0 && (m.to === 0 || m.to === 1));
  expect(seen.filter(m => m.to === 0)).toHaveLength(2);
  expect(seen.filter(m => m.to === 1)).toHaveLength(2);
  expect(moves.filter(m => m.duration > 0 && m.to > 1)).toHaveLength(5);
});

it('counts from the moment the tick can be seen, not from the touch', async () => {
  const { row, tap, onToggle } = await open();
  const toggle = onToggle.getMockImplementation()!;
  // A busy phone: between the touch and the picture there is most of a second.
  onToggle.mockImplementation((...args: unknown[]) => {
    jest.setSystemTime(Date.now() + 800);
    toggle(...args);
  });
  tap('b');
  wait(SETTLE_AFTER_TAP_MS - 1);
  expect(row()).toBe('abcdefgh');
  wait(1);
  expect(row()).toBe('acdefghb');
});

it('one tap takes a finished habit back, and it returns to its place', async () => {
  const { row, tap, onToggle } = await open('b');
  expect(row()).toBe('acdefghb');
  tap('b');
  expect(onToggle).toHaveBeenLastCalledWith({ id: 'b', color: 'blue' }, false, null);
  expect(row()).toBe('acdefghb');
  wait(SETTLE_AFTER_TAP_MS);
  expect(row()).toBe('abcdefgh');
});

it('ticked and taken back in time has nowhere to go', async () => {
  const { row, tap } = await open();
  tap('b');
  wait(500);
  tap('b');
  wait(SETTLE_AFTER_TAP_MS * 2);
  expect(row()).toBe('abcdefgh');
  expect(moves).toEqual([]);
});

it('taken back in time it only makes room for the one that leaves', async () => {
  const { row, tap } = await open();
  tap('a');
  tap('c');
  tap('c');
  wait(SETTLE_AFTER_TAP_MS);
  expect(row()).toBe('bcdefgha');
  expect(moves.filter(m => m.duration > 0 && m.to === 1)).toHaveLength(1); // only "a" goes out and comes back
});

it('does not move under a finger or while the row runs', async () => {
  const { row, tap, scroller } = await open();
  tap('b');
  act(() => scroller().props.onTouchStart(finger('1', ['1'])));
  wait(SETTLE_AFTER_TAP_MS * 4);
  expect(row()).toBe('abcdefgh');
  act(() => {
    scroller().props.onScroll({ nativeEvent: { contentOffset: { x: 10, y: 0 } } });
    scroller().props.onTouchEnd(finger('1', []));
  });
  wait(SETTLE_AFTER_MOVE_MS - 1);
  expect(row()).toBe('abcdefgh');
  wait(SETTLE_AFTER_MOVE_MS);
  expect(row()).toBe('acdefghb');
});

it('nor while a finger holds the row it has dragged (Android has cancelled its touch by then)', async () => {
  const { row, tap, scroller } = await open();
  tap('b');
  act(() => {
    scroller().props.onTouchStart(finger('1', ['1']));
    scroller().props.onScrollBeginDrag();
    scroller().props.onTouchCancel(finger('1', []));
  });
  wait(SETTLE_AFTER_TAP_MS * 4);
  expect(row()).toBe('abcdefgh');
  act(() => scroller().props.onScrollEndDrag());
  wait(SETTLE_AFTER_MOVE_MS - 1);
  expect(row()).toBe('abcdefgh');
  wait(SETTLE_AFTER_MOVE_MS);
  expect(row()).toBe('acdefghb');
});

it('stays under its own XP until that has flown, however late it comes', async () => {
  paysAfter = SETTLE_AFTER_TAP_MS + 700;
  const { row, tap } = await open();
  tap('b');
  wait(paysAfter + SETTLE_AFTER_XP_MS - 1);
  expect(row()).toBe('abcdefgh');
  wait(300);
  expect(row()).toBe('acdefghb');
});

it('does not wait for ever for XP the day’s limit has refused', async () => {
  paysAfter = null;
  const { row, tap } = await open();
  tap('b');
  wait(XP_PATIENCE_MS - 1);
  expect(row()).toBe('abcdefgh');
  wait(300);
  expect(row()).toBe('acdefghb');
  // ... and that habit's XP is no longer waited for with the next one.
  paysAfter = 200;
  tap('c');
  wait(SETTLE_AFTER_TAP_MS);
  expect(row()).toBe('adefghbc');
});

it('what was done elsewhere is in its place at once, without a show', async () => {
  const { row, show } = await open();
  show('c');
  expect(row()).toBe('abdefghc');
  expect(moves.length).toBeGreaterThan(0);
  expect(moves.every(m => m.duration === 0)).toBe(true);
});

it('a habit that was away comes back to where it belongs now, and moves nobody', async () => {
  const { row, show } = await open('abcdefg');
  expect(row()).toBe('habcdefg');
  show('abcdefg', 7);
  const before = moves.length;
  show('abcdefgh', 8);
  expect(row()).toBe('abcdefgh');
  expect(moves).toHaveLength(before);
});

it('with another number of habits the tiles are made anew in their places, never moved', async () => {
  const { view, row, show } = await open('a', 3);
  const lefts = () =>
    view.UNSAFE_queryAllByType('PressableScale' as never).map(tile => tile.props.style[2].width as number);
  expect(row()).toBe('bca');
  const before = lefts()[0]!;
  const made = mockMade;
  // iOS resets the place of a view whose size changes; a move started then is lost.
  show('a', 5);
  expect(row()).toBe('bcdea');
  expect(mockMade - made).toBe(5); // not only the two that are new
  expect(lefts()[0]).toBeLessThan(before);
  expect(moves).toEqual([]);
  show('ab', 5);
  expect(row()).toBe('cdeab');
});

it('stays as it is once the day is done', async () => {
  const { row, tap } = await open('abd', 4);
  expect(row()).toBe('cabd');
  tap('c');
  wait(SETTLE_AFTER_TAP_MS * 3);
  expect(row()).toBe('cabd');
  expect(moves).toEqual([]);
});

it('goes back to its start when nothing left to do is in view, even if no tile has to move', async () => {
  const { tap, scroller, row } = await open('');
  const scrollTo = jest.fn();
  scroller().instance.scrollTo = scrollTo;
  act(() => scroller().props.onScroll({ nativeEvent: { contentOffset: { x: 400, y: 0 } } }));
  tap('h');
  wait(SETTLE_AFTER_TAP_MS);
  expect(scrollTo).not.toHaveBeenCalled(); // seven are left, some of them right here
  for (const name of 'gfedc') tap(name);
  wait(SETTLE_AFTER_TAP_MS);
  expect(row()).toBe('abcdefgh');
  expect(scrollTo).toHaveBeenCalledWith({ x: 0, animated: true });
});

it('with reduced motion the tiles only fade over to their places', async () => {
  mockStill = true;
  const { row, tap } = await open();
  tap('g');
  wait(SETTLE_AFTER_TAP_MS);
  expect(row()).toBe('abcdefhg');
  // Only the two that change places, and no way is animated.
  expect(moves.filter(m => m.to === 0 && m.duration > 0)).toHaveLength(2);
  expect(moves.filter(m => m.to > 1 && m.duration > 0)).toEqual([]);
});

it('stands still for a screen reader', async () => {
  reader = true;
  const { row, tap } = await open();
  tap('a');
  wait(SETTLE_AFTER_TAP_MS * 5);
  expect(row()).toBe('abcdefgh');
});

it('is written for a screen reader in the order it stands in', async () => {
  reader = true;
  const { view, row } = await open('a', 3);
  const written = view
    .UNSAFE_queryAllByType('PressableScale' as never)
    .map(tile => tile.props.accessibilityLabel)
    .join('');
  expect(row()).toBe('bca');
  expect(written).toBe('bca');
});

it('leaves with another finger resting elsewhere on the screen', async () => {
  const { row, tap, scroller } = await open();
  act(() => scroller().props.onTouchStart(finger('2', ['1', '2'])));
  tap('b');
  act(() => scroller().props.onTouchEnd(finger('2', ['1'])));
  wait(SETTLE_AFTER_TAP_MS);
  expect(row()).toBe('acdefghb');
});

it('two fingers down at once: only the one on the row holds it (iOS)', async () => {
  const { row, tap, scroller } = await open();
  const both = [{ identifier: '1' }, { identifier: '2' }];
  act(() =>
    scroller().props.onTouchStart({
      nativeEvent: { changedTouches: both, touches: both, targetTouches: [{ identifier: '2' }] },
    })
  );
  tap('b');
  act(() => scroller().props.onTouchEnd(finger('2', ['1'])));
  wait(SETTLE_AFTER_TAP_MS);
  expect(row()).toBe('acdefghb');
});

it('a drag the system broke off holds the row only until the next touch', async () => {
  const { row, tap, scroller } = await open();
  act(() => scroller().props.onScrollBeginDrag());
  act(() => scroller().props.onTouchStart(finger('1', ['1'])));
  tap('b');
  act(() => scroller().props.onTouchEnd(finger('1', [])));
  wait(SETTLE_AFTER_TAP_MS);
  expect(row()).toBe('acdefghb');
});

it('takes no tap while the last one is still being written', async () => {
  const { tap, busy, onToggle } = await open();
  busy.add('b');
  tap('b');
  expect(onToggle).not.toHaveBeenCalled();
  expect(mockFeel).not.toHaveBeenCalled();
  busy.clear();
  tap('b');
  expect(onToggle).toHaveBeenCalledTimes(1);
});

it('a tab left on the way: on return every tile is put in its place once more', async () => {
  const { row, tap, leave, comeBack } = await open();
  tap('b');
  wait(SETTLE_AFTER_TAP_MS);
  await leave(); // the end of the move is written nowhere now
  moves = [];
  await comeBack();
  expect(row()).toBe('acdefghb');
  expect(moves).toHaveLength(8 * 2);
  expect(moves.every(m => m.duration === 0)).toBe(true);
});

it('a tab left right after a tick: on return it is all in place, without a show', async () => {
  const { row, tap, leave, comeBack, scroller } = await open();
  const scrollTo = jest.fn();
  scroller().instance.scrollTo = scrollTo;
  act(() => scroller().props.onScroll({ nativeEvent: { contentOffset: { x: 400, y: 0 } } }));
  for (const name of 'cdefgh') tap(name);
  await leave();
  wait(SETTLE_AFTER_TAP_MS * 5);
  expect(moves).toEqual([]); // nobody is there to see it
  await comeBack('acdefgh'); // "a" was ticked in Habits
  expect(row()).toBe('bacdefgh');
  wait(SETTLE_AFTER_TAP_MS * 5);
  expect(moves.every(m => m.duration === 0)).toBe(true);
  expect(scrollTo.mock.calls).toEqual([[{ x: 0, animated: false }]]);
});

it('with the rest ticked elsewhere the row is back at its start, where the open one stands', async () => {
  const { leave, comeBack, scroller } = await open();
  const scrollTo = jest.fn();
  scroller().instance.scrollTo = scrollTo;
  act(() => scroller().props.onScroll({ nativeEvent: { contentOffset: { x: 400, y: 0 } } }));
  await leave();
  await comeBack('bcdefgh');
  expect(scrollTo.mock.calls).toEqual([[{ x: 0, animated: false }]]);
});

it('after the return it no longer waits for XP that never came', async () => {
  paysAfter = null;
  const { row, tap, leave, comeBack } = await open();
  tap('b');
  await leave();
  await comeBack();
  paysAfter = 200;
  tap('c');
  wait(SETTLE_AFTER_TAP_MS);
  expect(row()).toBe('adefghbc');
});

it('a day finished here and reopened elsewhere is simply in place', async () => {
  const { row, tap, leave, comeBack } = await open('abd', 4);
  tap('c');
  wait(SETTLE_AFTER_TAP_MS * 3);
  await leave();
  await comeBack('bcd');
  wait(SETTLE_AFTER_TAP_MS * 3);
  expect(row()).toBe('abcd');
  expect(moves.every(m => m.duration === 0)).toBe(true);
});

it('a row that got shorter does not stay scrolled past its end', async () => {
  const { show, scroller } = await open('', 8);
  const scrollTo = jest.fn();
  scroller().instance.scrollTo = scrollTo;
  act(() => scroller().props.onScroll({ nativeEvent: { contentOffset: { x: 400, y: 0 } } }));
  act(() => show('', 7));
  expect(scrollTo).toHaveBeenCalledTimes(1);
  const { x, animated } = scrollTo.mock.calls[0]![0];
  expect(animated).toBe(false);
  expect(x).toBeGreaterThan(0);
  expect(x).toBeLessThan(400);
  act(() => show('', 2));
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, animated: false });
  expect(scroller().props.scrollEnabled).toBe(false);
});

it('leaves the tap on the status bar to the page', async () => {
  const { scroller } = await open();
  expect(scroller().props.scrollsToTop).toBe(false);
});
