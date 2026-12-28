/**
 * The search of a long page stands deep in it. Once somebody searches, its row comes up under
 * the page's top row: over the keyboard they see what it finds. Android had left it under the
 * keyboard, and iOS brought it right above the keys, with nothing of what was found.
 *
 * The page stays long enough for that, however little is found (`minHeight`): a page that got
 * shorter with every letter would pull the row back down under the keyboard.
 */
import { type RefObject, useCallback, useEffect, useState } from 'react';
import type { FlatList, LayoutChangeEvent } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export function useSearchOnTop<Item>(
  listRef: RefObject<FlatList<Item> | null>,
  /** The page's top row and the air under it: so far under the list's padding it stops. */
  room: number
) {
  const still = useReducedMotion();
  /** Where the row is in the page, and how much of the page is seen. */
  const [row, setRow] = useState(0);
  const [seen, setSeen] = useState(0);
  const [times, setTimes] = useState(0);
  const to = Math.max(0, row - room);
  useEffect(() => {
    if (times === 0) return;
    listRef.current?.scrollToOffset({ offset: to, animated: !still });
    // Each time somebody starts to type; afterwards the page belongs to the finger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [times]);
  return {
    onRowLayout: useCallback(
      (e: LayoutChangeEvent) => setRow(e.nativeEvent.layout.y),
      []
    ),
    onListLayout: useCallback(
      (e: LayoutChangeEvent) => setSeen(e.nativeEvent.layout.height),
      []
    ),
    onFocus: useCallback(() => setTimes(n => n + 1), []),
    minHeight: times > 0 ? to + seen : undefined,
  };
}
