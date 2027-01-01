/**
 * What comes into the middle of a page opens to its height (Unfold.tsx): what is under it gives
 * way evenly, not in one frame — and what was there from the start does not move at all.
 */
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { Unfold } from '../Unfold';

jest.unmock('react-native');
/** The height of what is inside, and how far it is open. */
const mockValues: { value: unknown }[] = [];
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    Easing: { inOut: () => undefined, cubic: undefined },
    useSharedValue: (first: number) => {
      const kept = useRef(null);
      if (!kept.current) mockValues.push((kept.current = { value: first }));
      return kept.current;
    },
    useAnimatedStyle: (style: () => object) => style(),
    withTiming: (to: number, how: object) => ({ to, ...how }),
  };
});
beforeEach(() => mockValues.splice(0));

const thing = (still = false) => (
  <Unfold still={still}>
    <Text>the bonus road</Text>
  </Unfold>
);
const box = (screen: ReturnType<typeof render>) =>
  StyleSheet.flatten(
    screen.UNSAFE_getByType('AnimatedView' as never).props.style
  );

it('takes no room until its height is known, then opens to it', () => {
  const screen = render(thing());
  expect(box(screen)).toMatchObject({ height: 0, overflow: 'hidden' });
  const inside = screen.UNSAFE_root.findAll(
    (n: { props: Record<string, unknown> }) =>
      typeof n.props['onLayout'] === 'function'
  )[0]!;
  // Out of the flow: in it, a box without a height gives its content none, and it never opens.
  expect(StyleSheet.flatten(inside.props['style'])).toMatchObject({
    position: 'absolute',
    left: 0,
    right: 0,
  });
  act(() =>
    inside.props['onLayout']({ nativeEvent: { layout: { height: 46 } } })
  );
  const [height, open] = mockValues;
  expect(height!.value).toBe(46);
  // Evenly, and soon over.
  expect(open!.value).toMatchObject({ to: 1 });
  expect((open!.value as { duration: number }).duration).toBeLessThan(400);
  open!.value = 0.5;
  screen.rerender(thing());
  expect(box(screen)).toMatchObject({ height: 23, overflow: 'hidden' });
  // Open, it cuts off nothing that glows over its edge.
  open!.value = 1;
  screen.rerender(thing());
  expect(box(screen)).toMatchObject({ height: 46, overflow: 'visible' });
});

it('what is there from the start stands, also when it is told otherwise later', () => {
  const screen = render(thing(true));
  expect(screen.UNSAFE_queryAllByType('AnimatedView' as never)).toHaveLength(0);
  screen.rerender(thing(false));
  expect(screen.UNSAFE_queryAllByType('AnimatedView' as never)).toHaveLength(0);
  expect(screen.getByText('the bonus road')).toBeTruthy();
});
