/** Times as the phone's own clock writes them (clockTime, useClock). */
import { renderHook } from '@testing-library/react-native';
import { useClock } from '@/src/hooks/useClock';
import { clockTime } from '../date';

let mock24: boolean | null = true;
jest.mock('expo-localization', () => ({
  useCalendars: () => [{ uses24hourClock: mock24 }],
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({ t: () => 'en-US' }),
}));
/** The system puts a narrow no-break space before AM and PM. */
const plain = (text: string) => text.replace(/\s/g, ' ');

it('writes both clocks', () => {
  const evening = new Date(2026, 11, 28, 20, 5);
  expect(clockTime(evening, true, 'en-US')).toBe('20:05');
  expect(plain(clockTime(evening, false, 'en-US'))).toBe('8:05 PM');
  const midnight = new Date(2026, 11, 28, 0, 0);
  expect(clockTime(midnight, true, 'en-US')).toBe('00:00');
  expect(plain(clockTime(midnight, false, 'en-US'))).toBe('12:00 AM');
});

it('reads a stored time, and leaves alone what is not one', () => {
  expect(clockTime('09:30', true, 'de-DE')).toBe('09:30');
  expect(plain(clockTime('16:00', false, 'en-US'))).toBe('4:00 PM');
  expect(clockTime('soon', false, 'en-US')).toBe('soon');
});

it("follows the phone's switch, not the language", () => {
  mock24 = true;
  const { result, rerender } = renderHook(useClock);
  expect(result.current.is24Hour).toBe(true);
  expect(result.current.clock('16:00')).toBe('16:00');
  mock24 = false;
  rerender({});
  expect(result.current.is24Hour).toBe(false);
  expect(plain(result.current.clock('16:00'))).toBe('4:00 PM');
  mock24 = null;
  rerender({});
  expect(result.current.clock('16:00')).toBe('16:00');
});
