/**
 * The small crystals of the months (Trophy Room, "Your months"): they stand in one row, so all
 * are as tall, and each number of stars has a picture of its own, with its light and without.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { render } from '@testing-library/react-native';
import { MonthStill } from '../Crystal';

// The global setup replaces react-native with a few stubs; this test renders.
jest.unmock('react-native');
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: { primary: '#000000' }, mode: 'light' }),
}));

const pictureOf = (stars: number, unlit: boolean) => {
  const view = render(<MonthStill stars={stars} size={72} unlit={unlit} />);
  const { source, style } = view.UNSAFE_getByType('Image' as never).props as {
    source: unknown;
    style: object;
  };
  return { source: JSON.stringify(source), ...StyleSheet.flatten(style) } as {
    source: string;
    height: number;
  };
};

it.each([false, true])(
  'draws every month as tall as the others (unlit: %s)',
  unlit => {
    const pictures = [1, 2, 3, 4, 5].map(stars => pictureOf(stars, unlit));
    for (const { height } of pictures) expect(height).toBeCloseTo(73.3, 1);
    expect(new Set(pictures.map(p => p.source)).size).toBe(5);
  }
);
