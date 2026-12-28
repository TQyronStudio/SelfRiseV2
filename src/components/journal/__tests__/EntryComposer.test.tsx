/**
 * What was typed must survive a sheet closed by accident (2026-12-25: a tap beside the
 * writing sheet threw the text away). Only Cancel and a save end it.
 */
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ComposerMode, EntryComposer } from '../EntryComposer';
import { draftOf, dropDraft } from '../entryDraft';

jest.unmock('react-native');
jest.mock('@/src/hooks/useI18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: new Proxy({}, { get: () => '#000000' }), mode: 'light' }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: () => null }));
jest.mock('@/src/services/feelService', () => ({ feel: () => undefined }));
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
const onClosed = jest.fn();
const open = (mode: ComposerMode) => {
  const screen = render(
    <EntryComposer mode={mode} nextPosition={1} bottomInset={0} onClosed={onClosed} onSave={onSave} />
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
