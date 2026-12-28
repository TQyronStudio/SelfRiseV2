/**
 * The user's own words on the card of the ending (Quote.tsx): however long they are, both of
 * their marks stay, and what is left out ends between two words.
 */
import React from 'react';
import { Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { cutWords, Quote } from '../Quote';

jest.unmock('react-native');
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (_key: string, { text }: { text: string }) => `„${text}“`,
  }),
}));

const LONG = 'A slow morning with coffee, and a call from my sister today.';
/** What the phone tells about the text laid out without a limit. */
const laid = (...lines: string[]) =>
  act(async () => {
    const [, measured] = screen.UNSAFE_getAllByType(Text);
    fireEvent(measured!, 'textLayout', {
      nativeEvent: { lines: lines.map(text => ({ text })) },
    });
  });
const shown = () => screen.UNSAFE_getAllByType(Text)[0]!.props;

it('shows the whole of what fits', async () => {
  render(<Quote text="My family" lines={1} />);
  await laid('„My family“');
  expect(shown().children).toBe('„My family“');
  expect(shown().numberOfLines).toBe(1);
});

it('keeps the closing mark of longer words, and reads them out whole', async () => {
  render(<Quote text={LONG} lines={1} />);
  await laid(
    '„A slow morning with coffee, and ',
    'a call from my sister today.“'
  );
  // Room for "…" and the mark: the last word before the edge has to go as well.
  expect(shown().children).toBe('„A slow morning with coffee…“');
  expect(shown().accessibilityLabel).toBe(`„${LONG}“`);
});

it('cuts on the last of its lines', async () => {
  render(<Quote text={LONG} lines={2} />);
  await laid(
    '„A slow morning ',
    'with coffee, and a ',
    'call from my sister today.“'
  );
  expect(shown().children).toBe('„A slow morning with coffee…“');
  await laid(
    '„A slow morning with coffee, and a ',
    'call from my sister today.“'
  );
  expect(shown().children).toBe(`„${LONG}“`);
});

it('runs lines of their own together', () => {
  render(<Quote text={'Sun\n\n  Rain \n'} lines={2} />);
  expect(shown().children).toBe('„Sun Rain“');
});

it.each([
  ['one two three', 13, 'one two'], // nothing after the end, yet no room for the mark
  ['one two three', 12, 'one two'], // exactly between two words
  ['one two three', 11, 'one'],
  ['one, two', 9, 'one'], // no comma before the dots
  ['Donaudampfschifffahrt', 14, 'Donaudamp'], // one word: better a part of it than nothing
  ['wow 🌅🌅', 10, 'wow'],
  ['🌅🌅🌅', 8, '🌅'], // never half of it
])('cuts "%s" at %i to "%s"', (words, fits, kept) => {
  expect(cutWords(words, fits)).toBe(kept);
});
