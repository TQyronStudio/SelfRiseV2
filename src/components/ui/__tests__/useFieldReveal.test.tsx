/**
 * The field being typed in comes up above the bar on the keyboard (the composers, the intro),
 * no matter what comes last: its focus, the keyboard, or the page's new end.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import React, { useRef } from 'react';
import {
  DeviceEventEmitter,
  Keyboard,
  Platform,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useFieldReveal } from '../useFieldReveal';

jest.unmock('react-native');
let mockStill = false;
jest.mock('react-native-reanimated', () => ({
  useReducedMotion: () => mockStill,
}));

const BAR = 70;
const AIR = 12;
/** What follows the field and has to be seen with it. */
const UNDER = 20;
/** How far the page is scrolled. */
const scrollY = { current: 30 };

function Page({ moves = false, air = 0 }: { moves?: boolean; air?: number }) {
  const rootRef = useRef<View>(null);
  const scrollRef = useRef<ScrollView>(null);
  const field = useRef<TextInput>(null);
  const other = useRef<TextInput>(null);
  const { reveal, grown, lookAgain, covered } = useFieldReveal({
    rootRef,
    scrollRef,
    scrollY,
    bar: () => BAR,
    air,
    moves,
  });
  return (
    <View ref={rootRef}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ paddingBottom: covered }}
      >
        <TextInput
          ref={field}
          onFocus={() => reveal(field.current, UNDER)}
          onContentSizeChange={() => grown(field.current, UNDER)}
          onSubmitEditing={lookAgain}
        />
        <TextInput
          ref={other}
          onContentSizeChange={() => grown(other.current)}
        />
      </ScrollView>
    </View>
  );
}

const field = () => screen.UNSAFE_getAllByType(TextInput)[0]!;
const other = () => screen.UNSAFE_getAllByType(TextInput)[1]!;
const page = () => screen.UNSAFE_getByType(ScrollView);
const wentTo = () => page().instance.scrollTo as jest.Mock;
const end = () => page().props.contentContainerStyle.paddingBottom as number;
const pass = (ms: number) => act(async () => jest.advanceTimersByTimeAsync(ms));
const focus = () => act(async () => fireEvent(field(), 'focus'));
const keyboard = (event: string, screenY = 500) =>
  act(async () => {
    DeviceEventEmitter.emit(event, { endCoordinates: { screenY } });
  });
/** The field's lower edge may be at most here. */
const LIMIT = 500 - BAR - AIR - UNDER;
/** It ends 50 points too low, and the page is scrolled by 30. */
const UP = { y: 30 + 50, animated: true };
/** Where the field's lower edge is. The page itself is 800 high; both ask the same mock. */
let ends = 0;
function measure(this: { props: object }, done: (...at: number[]) => void) {
  if ('onFocus' in this.props) done(0, 0, 390, 48, 0, ends - 48);
  else done(0, 0, 390, 800, 0, 0);
}

const system = Platform.OS;
const open = (
  os: typeof Platform.OS = 'ios',
  props: React.ComponentProps<typeof Page> = {}
) => {
  Platform.OS = os;
  render(<Page {...props} />);
  const { instance } = field();
  // All fields share these mocks: only the first one is typed in.
  (instance.isFocused as jest.Mock).mockImplementation(function (this: {
    props: object;
  }) {
    return 'onFocus' in this.props;
  });
  (instance.measure as jest.Mock).mockImplementation(measure);
  (page().instance.getInnerViewRef as jest.Mock).mockReset();
  ends = LIMIT + 50;
  wentTo().mockClear();
};
/** All that scrolls: so many points, the page's longer end among them. */
const holds = (whole: number) =>
  (page().instance.getInnerViewRef as jest.Mock).mockReturnValue({
    measure: (done: (...at: number[]) => void) =>
      done(0, 0, 390, whole + end(), 0, -scrollY.current),
  });

beforeEach(() => {
  jest.useFakeTimers();
  mockStill = false;
  scrollY.current = 30;
});
afterEach(() => {
  Platform.OS = system;
  jest.useRealTimers();
  jest.restoreAllMocks();
});

it('does not glide for somebody with reduced motion', async () => {
  mockStill = true;
  open();
  await focus();
  await keyboard('keyboardWillShow');
  await pass(700);
  expect(wentTo()).toHaveBeenCalledWith({ ...UP, animated: false });
});

it('waits for a keyboard that comes long after the focus', async () => {
  open();
  await focus();
  await pass(900);
  expect(wentTo()).not.toHaveBeenCalled();
  await keyboard('keyboardWillShow');
  await pass(60);
  expect(wentTo()).toHaveBeenCalledTimes(1);
  expect(wentTo()).toHaveBeenCalledWith(UP);
});

it('goes up once, together with a keyboard that follows at once', async () => {
  open();
  await focus();
  await pass(40);
  await keyboard('keyboardWillShow');
  await pass(40); // not to the old end of the page: the new one is only being laid out
  expect(wentTo()).not.toHaveBeenCalled();
  await pass(20);
  expect(wentTo()).toHaveBeenCalledTimes(1);
  await pass(600);
  expect(wentTo()).toHaveBeenCalledTimes(1);
});

it('needs no other keyboard from field to field, but looks again for a taller one', async () => {
  open();
  await keyboard('keyboardWillShow');
  await pass(400);
  expect(wentTo()).not.toHaveBeenCalled(); // nobody types yet
  await focus();
  await pass(60);
  expect(wentTo()).toHaveBeenCalledTimes(1);
  await keyboard('keyboardWillShow', 460);
  await pass(60);
  expect(wentTo()).toHaveBeenLastCalledWith({ y: 30 + 90, animated: true });
});

it('looks again for the same keyboard as well', async () => {
  open();
  await focus();
  await keyboard('keyboardWillShow');
  await pass(60);
  await keyboard('keyboardWillShow');
  await pass(60);
  expect(wentTo()).toHaveBeenCalledTimes(2);
});

it('follows a field that grows, but not in the middle of the way up', async () => {
  open();
  await focus();
  await keyboard('keyboardWillShow');
  await act(async () => fireEvent(field(), 'contentSizeChange'));
  await pass(30);
  expect(wentTo()).not.toHaveBeenCalled();
  await pass(30);
  expect(wentTo()).toHaveBeenCalledTimes(1);
  await act(async () => fireEvent(field(), 'contentSizeChange'));
  await pass(0);
  expect(wentTo()).toHaveBeenCalledTimes(2);
});

it('does not lose the field for another one that has just got its text', async () => {
  open();
  await focus();
  await act(async () => fireEvent(other(), 'contentSizeChange'));
  await keyboard('keyboardWillShow');
  await pass(320);
  expect(wentTo()).toHaveBeenCalledTimes(1);
  expect(wentTo()).toHaveBeenCalledWith(UP);
});

it('looks again where the page has been sent somewhere under the field', async () => {
  open('android');
  ends = LIMIT;
  await focus();
  await keyboard('keyboardDidShow');
  await pass(400);
  await act(async () => fireEvent(field(), 'submitEditing'));
  await pass(300); // on its way the page shows it high enough…
  expect(wentTo()).not.toHaveBeenCalled();
  ends = LIMIT + 50; // …and where it stops, it is too low
  await pass(20);
  expect(wentTo()).toHaveBeenCalledTimes(1);
  expect(wentTo()).toHaveBeenCalledWith(UP);
  await keyboard('keyboardDidHide');
});

it('leaves the page alone when the field is seen, left, or its keyboard has gone', async () => {
  open();
  ends = LIMIT;
  await focus();
  await keyboard('keyboardWillShow');
  await pass(400);
  ends = LIMIT + 50;
  const focused = field().instance.isFocused as jest.Mock;
  focused.mockReturnValue(false);
  await focus();
  await pass(400);
  focused.mockReturnValue(true);
  await focus();
  await keyboard('keyboardWillHide');
  await pass(400);
  expect(wentTo()).not.toHaveBeenCalled();
});

describe.each([
  ['ios', 'keyboardWillShow', 'keyboardWillHide'],
  ['android', 'keyboardDidShow', 'keyboardDidHide'],
] as const)('the end of the page on %s', (os, shows, hides) => {
  it('gets longer by what the keyboard covers, and only then the page goes there', async () => {
    open(os);
    await focus();
    await pass(400);
    await keyboard(shows);
    expect(end()).toBe(300);
    expect(wentTo()).not.toHaveBeenCalled();
    await pass(60);
    expect(wentTo()).toHaveBeenCalledTimes(1);
    expect(wentTo()).toHaveBeenCalledWith(UP);
    await keyboard(hides);
    expect(end()).toBe(0);
  });

  it('has room for the bar as well where the page itself has none', async () => {
    open(os, { air: 60 });
    await keyboard(shows);
    expect(end()).toBe(360);
    await keyboard(shows, 800); // it ends above the keyboard: nothing is covered
    expect(end()).toBe(0);
    await keyboard(hides);
  });

  it('is cut off once the page has glided back from it', async () => {
    open(os);
    await keyboard(shows);
    scrollY.current = 450;
    holds(1000); // within its own end it can be scrolled by 200
    await keyboard(hides);
    expect(wentTo()).toHaveBeenCalledTimes(1);
    expect(wentTo()).toHaveBeenCalledWith({ y: 200, animated: true });
    await pass(300);
    expect(end()).toBe(300);
    await pass(20);
    expect(end()).toBe(0);
  });

  it('goes at once where nobody sees it', async () => {
    open(os);
    await keyboard(shows);
    scrollY.current = 200;
    holds(1000);
    await keyboard(hides);
    expect(end()).toBe(0);
    await keyboard(shows);
    scrollY.current = 0;
    holds(500); // shorter than the display
    await keyboard(hides);
    expect(end()).toBe(0);
    expect(wentTo()).not.toHaveBeenCalled();
  });

  it('is not gone up to any more on the way back', async () => {
    open(os);
    await keyboard(shows);
    await pass(60);
    scrollY.current = 450;
    holds(1000);
    await focus();
    await keyboard(hides);
    await pass(400);
    expect(wentTo()).toHaveBeenCalledTimes(1);
    expect(wentTo()).toHaveBeenCalledWith({ y: 200, animated: true });
  });

  it('stays for a keyboard that comes back meanwhile', async () => {
    open(os);
    await keyboard(shows);
    scrollY.current = 450;
    holds(1000);
    await keyboard(hides);
    await pass(100);
    await keyboard(shows);
    await pass(600);
    expect(end()).toBe(300);
  });
});

describe('a page whose own things move with the keyboard', () => {
  it('is looked at once they stand', async () => {
    open('ios', { moves: true });
    await focus();
    await pass(900);
    await keyboard('keyboardWillShow');
    expect(end()).toBe(300);
    await pass(300);
    expect(wentTo()).not.toHaveBeenCalled();
    await pass(20);
    expect(wentTo()).toHaveBeenCalledTimes(1);
    expect(wentTo()).toHaveBeenCalledWith(UP);
  });

  it('sees to its way back by itself', async () => {
    open('ios', { moves: true });
    await keyboard('keyboardWillShow');
    scrollY.current = 450;
    holds(1000);
    await keyboard('keyboardWillHide');
    expect(end()).toBe(0);
    expect(wentTo()).not.toHaveBeenCalled();
  });
});

it('finds a field that opens under a keyboard that has stayed up on Android', async () => {
  const up = { screenX: 0, screenY: 500, width: 390, height: 300 };
  jest.spyOn(Keyboard, 'metrics').mockReturnValue(up);
  open('android');
  await focus();
  await pass(320);
  expect(wentTo()).toHaveBeenCalledTimes(1);
  expect(wentTo()).toHaveBeenCalledWith(UP);
});

it('hears of every new line of the description in both composers', () => {
  for (const composer of [
    'goals/composer/GoalComposer',
    'habits/composer/HabitComposer',
  ]) {
    const source = readFileSync(
      join(__dirname, '../..', `${composer}.tsx`),
      'utf8'
    );
    expect(source).toMatch(
      /onContentSizeChange=\{\(\) => grown\(descriptionRef\.current\)\}/
    );
  }
});
