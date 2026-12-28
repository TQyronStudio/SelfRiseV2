import { useCallback } from 'react';
import { useCalendars } from 'expo-localization';
import { useI18n } from '@/src/hooks/useI18n';
import { clockTime } from '@/src/utils/date';

/**
 * Times of the day as this phone's clock writes them: 16:00, or 4:00 PM. The system's
 * 24-hour switch decides, not the app's language: English is read with both.
 */
export function useClock(): {
  is24Hour: boolean;
  /** Of a moment, or of a stored "HH:MM". */
  clock: (at: Date | string) => string;
} {
  const { t } = useI18n();
  const locale = t('common.locale');
  const is24Hour = useCalendars()[0]?.uses24hourClock ?? true;
  const clock = useCallback(
    (at: Date | string) => clockTime(at, is24Hour, locale),
    [is24Hour, locale]
  );
  return { is24Hour, clock };
}
