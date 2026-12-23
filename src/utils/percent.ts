/**
 * A percent to read: English writes "75%", German and Spanish "75 %" (with a
 * space that never breaks the line). Sentences keep theirs in the locales.
 */
export function formatPercent(percent: number, locale: string): string {
  return locale.toLowerCase().startsWith('en') ? `${percent}%` : `${percent}\u00A0%`;
}
