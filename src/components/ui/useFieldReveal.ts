/**
 * A page with text fields and a bar that rides on the keyboard (the two composers, the
 * intro's steps): the field being typed in comes up above the bar.
 *
 * Its place can be measured once BOTH have happened, and nobody knows which comes last: the
 * field has the focus, and the keyboard is there or on its way. From field to field it has been
 * up for long; the first one after a start takes a slow phone well over half a second. One look
 * a moment after the focus came too early for it, and the field stayed under the bar (iPhone
 * SE, 2026-12-28).
 *
 * Meanwhile the page is `covered` points longer at its end, or its last field has nowhere to go.
 * iOS could do that itself (`automaticallyAdjustKeyboardInsets`), but React Native takes a scroll
 * view for the next page again and leaves the room for the keys in it: a form closed with the
 * keyboard up gave the Trophy Room 900 empty points at its end, and there iOS scrolled the search
 * out of sight (2026-12-28). So nothing in the app has that prop (noKeyboardInsets.test.ts).
 */
import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Platform,
  type ScrollView,
  type TextInput,
  type View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { space } from '@/src/design/tokens';
import { followKeyboard, measureOnScreen } from './keyboardPlace';

/** A keyboard that has just set off stands by then, and a page that glides as well. */
const STANDS_MS = 320;
/** The page's new end is laid out by then. */
const LAID_OUT_MS = 60;

/** Where the keyboard's upper edge is, and how much longer the page is because of it. */
interface End {
  top: number | null;
  covered: number;
}
const AWAY: End = { top: null, covered: 0 };

/** All that scrolls, the page's end with it. */
function insideOf(page: ScrollView | null) {
  const it = page as { getInnerViewRef?: () => View | null } | null;
  return it?.getInnerViewRef?.() ?? null;
}

export function useFieldReveal({
  rootRef,
  scrollRef,
  scrollY,
  bar,
  air = 0,
  moves = false,
}: {
  /** A view that ends where the scroll view does. */
  rootRef: RefObject<View | null>;
  scrollRef: RefObject<ScrollView | null>;
  /** How far the page is scrolled just now. */
  scrollY: RefObject<number>;
  /** How much of the page the bar takes over the keyboard. */
  bar: () => number;
  /** So much more `covered` is: for a page whose own end has no room for the bar. */
  air?: number;
  /** The page's own things move as the keyboard comes and goes: it is measured once they stand. */
  moves?: boolean;
}) {
  // A new one each time the keyboard comes, however high: the page looks again.
  const [end, setEnd] = useState(AWAY);
  const now = useRef(end);
  now.current = end;
  const field = useRef<{ node: TextInput; under: number } | null>(null);
  const next = useRef<{
    at: number;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  // Android tells of the keyboard once it stands, iOS as it sets off. There a page that stands
  // still goes up together with it.
  const ios = Platform.OS === 'ios';
  const glides = !useReducedMotion();
  const afterFocus = ios && !moves ? LAID_OUT_MS : STANDS_MS;
  const afterKeyboard = ios && moves ? STANDS_MS : LAID_OUT_MS;

  const bringUp = () => {
    const asked = field.current;
    if (end.top === null || !asked?.node.isFocused()) return;
    const lowest = end.top - bar() - space.md - asked.under;
    measureOnScreen(asked.node, (y, height) => {
      const low = y + height - lowest;
      if (low <= 0) return;
      scrollRef.current?.scrollTo({
        y: scrollY.current + low,
        animated: glides,
      });
    });
  };
  const latest = useRef(bringUp);
  latest.current = bringUp;

  const forget = useCallback(() => {
    if (next.current) clearTimeout(next.current.timer);
    next.current = null;
  }, []);
  /** The last look counts: an earlier one would measure a page that is still on its way. */
  const lookIn = useCallback(
    (wait: number) => {
      const at = Date.now() + wait;
      if (next.current && next.current.at > at) return;
      forget();
      const timer = setTimeout(() => {
        next.current = null;
        latest.current();
      }, wait);
      next.current = { at, timer };
    },
    [forget]
  );

  useEffect(() => {
    let shorter: ReturnType<typeof setTimeout> | undefined;
    const unfollow = followKeyboard(
      top => {
        clearTimeout(shorter);
        measureOnScreen(rootRef.current, (y, height) => {
          const over = y + height - top;
          setEnd({ top, covered: over > 0 ? over + air : 0 });
        });
      },
      () => {
        clearTimeout(shorter);
        forget();
        const cut = () => setEnd(AWAY);
        const { covered } = now.current;
        const inside = moves ? null : insideOf(scrollRef.current);
        if (!inside || covered === 0 || scrollY.current <= 0) return cut();
        // Scrolled into the room for the keys, the page would jump out of it as that is cut
        // off: it glides out first.
        measureOnScreen(rootRef.current, (y, height) =>
          measureOnScreen(inside, (top, whole) => {
            const beyond = y + height - (top + whole - covered);
            if (beyond <= 0) return cut();
            const back = Math.max(0, scrollY.current - beyond);
            scrollRef.current?.scrollTo({ y: back, animated: glides });
            shorter = setTimeout(cut, STANDS_MS);
          })
        );
      }
    );
    return () => {
      unfollow();
      clearTimeout(shorter);
      forget();
    };
  }, [rootRef, scrollRef, scrollY, air, moves, glides, forget]);

  // Only now is there room under the last field.
  useEffect(() => {
    if (end.top !== null) lookIn(afterKeyboard);
  }, [end, lookIn, afterKeyboard]);

  /** For a field's `onFocus`. `under` = what follows it and has to be seen as well. */
  const reveal = useCallback(
    (node: TextInput | null, under = 0) => {
      if (!node) return;
      field.current = { node, under };
      lookIn(afterFocus);
    },
    [lookIn, afterFocus]
  );
  /** For the `onContentSizeChange` of a field of many lines: it goes up with every new one. */
  const grown = useCallback(
    (node: TextInput | null, under = 0) => {
      if (!node?.isFocused()) return;
      field.current = { node, under };
      lookIn(0);
    },
    [lookIn]
  );
  /** The page has been sent somewhere under the field: look once it is there. */
  const lookAgain = useCallback(() => lookIn(STANDS_MS), [lookIn]);

  return { reveal, grown, lookAgain, covered: end.covered };
}
