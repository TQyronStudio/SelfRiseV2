/**
 * The small crystals of the months (Trophy Room, "Your months"): they stand in one row, so all
 * are as tall, and each number of stars has a picture of its own, with its light and without. The
 * year turns the picture over; the light that passes over a stone is its shape in one colour.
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

const pictureOf = (
  stars: number,
  unlit: boolean,
  month = '2026-02',
  flash?: string
) => {
  const view = render(
    <MonthStill
      month={month}
      stars={stars}
      size={72}
      unlit={unlit}
      {...(flash ? { flash } : null)}
    />
  );
  const { source, style, tintColor } = view.UNSAFE_getByType('Image' as never)
    .props as {
    source: unknown;
    style: object;
    tintColor?: string;
  };
  return {
    source: JSON.stringify(source),
    tintColor,
    ...StyleSheet.flatten(style),
  } as {
    source: string;
    height: number;
    tintColor?: string;
    transform?: object[];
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

it('shows another side in the odd years and turns it over every other two', () => {
  const years = ['2026-02', '2027-02', '2028-02', '2029-02'].map(month =>
    pictureOf(3, false, month)
  );
  const turned = years.map(({ transform }) => transform !== undefined);
  expect(turned).toEqual([true, true, false, false]);
  expect(years[0]!.source).toBe(years[2]!.source);
  expect(years[1]!.source).toBe(years[3]!.source);
  expect(years[0]!.source).not.toBe(years[1]!.source);
});

it('takes one colour for the light that passes over it', () => {
  expect(pictureOf(3, false).tintColor).toBeUndefined();
  expect(pictureOf(3, false, '2026-02', '#FFFFFF').tintColor).toBe('#FFFFFF');
});
