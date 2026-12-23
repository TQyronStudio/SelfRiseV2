import en from '@/src/locales/en';
import { formatPercent } from '../percent';

describe('percent texts', () => {
  it('has no space in English and an unbreakable one in German and Spanish', () => {
    expect(formatPercent(75, 'en-US')).toBe('75%');
    expect(formatPercent(75, 'de-DE')).toBe('75\u00A0%');
    expect(formatPercent(0, 'es-ES')).toBe('0\u00A0%');
  });

  it('no English sentence writes a space before the sign', () => {
    expect(JSON.stringify(en).match(/.{0,30}[\d}]\s%/g)).toBeNull();
  });
});
