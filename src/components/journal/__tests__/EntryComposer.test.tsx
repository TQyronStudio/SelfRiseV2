/**
 * What was typed must survive a sheet closed by accident (2026-12-25: a tap beside the
 * writing sheet threw the text away). Only Cancel and a save end it. A new entry leaves the
 * sheet as a light, before it is stored (useEntryLight).
 */
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ComposerMode, EntryComposer } from '../EntryComposer';
import { draftOf, dropDraft } from '../entryDraft';

jest.unmock('react-native');
jest.mock('@/src/hooks/useI18n', () => ({ useI18n: () => ({
    t: (key: string, values?: { xp?: number }) =>
      values?.xp === undefined ? key : `${key} ${values.xp}`,
  }),
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: new Proxy({}, { get: () => '#000000' }), mode: 'light' }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: () => null }));
const mockFeel = jest.fn();
jest.mock('@/src/services/feelService', () => ({ feel: (moment: string) => mockFeel(moment) }));
const mockXpOrigin = jest.fn();
jest.mock('@/src/services/xpDisplay/xpOriginRegistry', () => ({
  registerXpOrigin: (...args: unknown[]) => mockXpOrigin(...args),
}));
jest.mock('../EntryCard', () => ({ typeLook: () => ({ icon: 'heart', fg: '#000', fill: '#000', soft: '#000' }) }));
jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  const chain = { duration: () => chain };
  return {
    __esModule: true,
    default: { View },
    FadeIn: chain,
    useSharedValue: (v: unknown) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    withSequence: (v: unknown) => v,
    withTiming: (v: unknown) => v,
  };
});
jest.mock('@/src/components/ui', () => {
  const { Pressable, Text, View } = require('react-native');
  return {
    AppText: ({ children }: { children?: React.ReactNode }) => <Text>{children}</Text>,
    InlineIcon: () => null,
    PressableScale: ({ children, onPress, accessibilityLabel }: any) => (
      <Pressable onPress={onPress} accessibilityLabel={accessibilityLabel}>
        {children}
      </Pressable>
    ),
    fieldColors: () => ({}),
    typeStyle: () => ({}),
    // The real sheet: closes, tells the host, then runs the action.
    BottomSheet: ({ children, onClosed }: any) => {
      const dismiss = (after?: () => void) => {
        onClosed();
        after?.();
      };
      return (
        <View>
          <Pressable testID="scrim" onPress={() => dismiss()} />
          {children(dismiss)}
        </View>
      );
    },
  };
});

const NEW: ComposerMode = { kind: 'new', type: 'gratitude' };
const EDIT: ComposerMode = { kind: 'edit', id: 'e1', type: 'gratitude', text: 'As it was' };
const onSave = jest.fn();
const onSend = jest.fn();
const onClosed = jest.fn();
const open = (mode: ComposerMode, factor?: number) => {
  const screen = render(
    <EntryComposer
      mode={mode}
      nextPosition={1}
      {...(factor === undefined ? null : { factor })}
      bottomInset={0}
      onClosed={onClosed}
      onSend={onSend}
      onSave={onSave}
    />
  );
  const field = screen.UNSAFE_getByType(require('react-native').TextInput);
  return { ...screen, field };
};

beforeEach(() => {
  jest.clearAllMocks();
  dropDraft(null);
  dropDraft('e1');
});

it('a tap beside the sheet keeps the words; the next sheet opens with them', () => {
  const first = open(NEW);
  fireEvent.changeText(first.field, 'A long thought');
  fireEvent.press(first.getByTestId('scrim'));
  expect(onClosed).toHaveBeenCalledTimes(1);
  first.unmount(); // the page takes the sheet away once it has closed

  expect(open(NEW).field.props.value).toBe('A long thought');
});

it('promises what a running multiplier pays, as the tile that opened it does', () => {
  const promise = 'achievements.card.xpReward';
  const plain = open(NEW);
  expect(plain.getByText(`${promise} 20`)).toBeTruthy();
  plain.unmount();
  expect(open(NEW, 2).getByText(`${promise} 40`)).toBeTruthy();
});

it('Cancel throws them away', () => {
  const sheet = open(NEW);
  fireEvent.changeText(sheet.field, 'Not this');
  fireEvent.press(sheet.getByLabelText('common.cancel'));
  sheet.unmount();
  expect(draftOf(null)).toBeNull();
});

it('a saved entry leaves nothing behind', () => {
  const sheet = open(NEW);
  fireEvent.changeText(sheet.field, 'Done well');
  fireEvent.press(sheet.getByLabelText('common.add'));
  expect(onSave).toHaveBeenCalledWith('gratitude', 'Done well');
  sheet.unmount();
  expect(draftOf(null)).toBeNull();
});

it('an edit keeps a changed text, not an untouched one', () => {
  const sheet = open(EDIT);
  fireEvent.press(sheet.getByTestId('scrim'));
  sheet.unmount();
  expect(draftOf('e1')).toBeNull();

  const again = open(EDIT);
  fireEvent.changeText(again.field, 'As it should be');
  // The whole page goes (a swipe from the edge): nothing was pressed in the sheet.
  again.unmount();
  expect(draftOf('e1')?.text).toBe('As it should be');
  // Never into a new entry.
  expect(draftOf(null)).toBeNull();
});

it('an edit that could not be saved is not taken for an untouched one', () => {
  const sheet = open({ ...EDIT, text: 'Not stored yet', stored: 'As it was' });
  fireEvent.press(sheet.getByTestId('scrim'));
  sheet.unmount();
  expect(draftOf('e1')?.text).toBe('Not stored yet');
});

it('words of self-praise come back as self-praise, whichever tile was tapped', () => {
  const first = open({ kind: 'new', type: 'self-praise' });
  fireEvent.changeText(first.field, 'I did not give up');
  first.unmount();
  const again = open(NEW);
  fireEvent.press(again.getByLabelText('common.add'));
  expect(onSave).toHaveBeenCalledWith('self-praise', 'I did not give up');
});

describe('the light of a new entry', () => {
  const { View } = jest.requireActual('react-native');
  const measure = jest.fn((done: (...box: number[]) => void) => done(280, 400, 90, 46));
  /** Every view of the sheet lies there: only the Add button is ever measured. */
  const lying = (screen: ReturnType<typeof open>) =>
    screen.UNSAFE_getAllByType(View).forEach((view: { instance: object | null }) => {
      if (view.instance) Object.assign(view.instance, { measureInWindow: measure });
    });

  it('leaves from the middle of Add, before the entry is stored', () => {
    const sheet = open(NEW);
    fireEvent.changeText(sheet.field, 'Done well');
    lying(sheet);
    fireEvent.press(sheet.getByLabelText('common.add'));
    expect(onSend).toHaveBeenCalledWith('gratitude', { x: 325, y: 423 });
    expect(mockXpOrigin).toHaveBeenCalledWith({ source: 'journal' }, { x: 325, y: 423 });
    expect(onSend.mock.invocationCallOrder[0]!).toBeLessThan(onSave.mock.invocationCallOrder[0]!);
    // Felt lightly now: the firm answer comes with the light.
    expect(mockFeel.mock.calls).toEqual([['press']]);
  });

  it('does not leave with an edit, nor with words that are too short', () => {
    const edit = open(EDIT);
    fireEvent.changeText(edit.field, 'As it should be');
    lying(edit);
    fireEvent.press(edit.getByLabelText('common.save'));
    expect(onSave).toHaveBeenCalledTimes(1);
    const short = open(NEW);
    fireEvent.changeText(short.field, 'ab');
    lying(short);
    fireEvent.press(short.getByLabelText('common.add'));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSend).not.toHaveBeenCalled();
    expect(mockFeel.mock.calls).toEqual([['press'], ['invalid']]);
  });
});
