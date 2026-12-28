/**
 * The Trophy Room's search (useSearchOnTop.ts): its row comes up under the close button as soon
 * as somebody searches, and stays there however little is found.
 */
import React, { useRef } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useSearchOnTop } from '../useSearchOnTop';

jest.unmock('react-native');
let mockStill = false;
jest.mock('react-native-reanimated', () => ({
  useReducedMotion: () => mockStill,
}));

/** The close button's row and the air under it. */
const ROOM = 64;
function Page() {
  const list = useRef<FlatList<number>>(null);
  const search = useSearchOnTop(list, ROOM);
  return (
    <FlatList
      ref={list}
      onLayout={search.onListLayout}
      data={[1]}
      renderItem={() => null}
      contentContainerStyle={{ minHeight: search.minHeight }}
      ListHeaderComponent={
        <View testID="row" onLayout={search.onRowLayout}>
          <TextInput onFocus={search.onFocus} />
        </View>
      }
    />
  );
}

const list = () => screen.UNSAFE_getByType(FlatList);
const layout = (y: number, height: number) => ({
  nativeEvent: { layout: { x: 0, y, width: 390, height } },
});
const least = () =>
  StyleSheet.flatten(list().props.contentContainerStyle).minHeight;
const open = (row: number) => {
  render(<Page />);
  const wentTo = jest
    .spyOn(FlatList.prototype, 'scrollToOffset')
    .mockImplementation(() => {});
  act(() => list().props.onLayout(layout(0, 900)));
  act(() => screen.getByTestId('row').props.onLayout(layout(row, 50)));
  return wentTo;
};
const focus = () =>
  act(async () => fireEvent(screen.UNSAFE_getByType(TextInput), 'focus'));

beforeEach(() => {
  mockStill = false;
});
afterEach(() => jest.restoreAllMocks());

it('brings the row under the close button each time somebody starts to search', async () => {
  const wentTo = open(1400);
  expect(wentTo).not.toHaveBeenCalled();
  await focus();
  expect(wentTo).toHaveBeenCalledTimes(1);
  expect(wentTo).toHaveBeenCalledWith({ offset: 1400 - ROOM, animated: true });
  // The row moves as the page above it changes: that alone sends the page nowhere.
  act(() => screen.getByTestId('row').props.onLayout(layout(1300, 50)));
  expect(wentTo).toHaveBeenCalledTimes(1);
  await focus();
  expect(wentTo).toHaveBeenLastCalledWith({
    offset: 1300 - ROOM,
    animated: true,
  });
});

it('keeps the page long enough for that, but only once it is needed', async () => {
  open(1400);
  expect(least()).toBeUndefined();
  await focus();
  expect(least()).toBe(1400 - ROOM + 900);
});

it('goes there at once with reduced motion', async () => {
  mockStill = true;
  const wentTo = open(1400);
  await focus();
  expect(wentTo).toHaveBeenCalledWith({ offset: 1400 - ROOM, animated: false });
});
