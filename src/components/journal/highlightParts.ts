/**
 * Split a text into plain and matching parts for the search highlight
 * (case-insensitive). Pure, so Jest can test it without the card.
 *
 * Lower-casing must keep every character's length: `'İ'.toLowerCase()` is two
 * UTF-16 units ('i' + a combining dot), so indices found in a plain
 * `toLowerCase()` copy point past the real match in the original text — the
 * highlight slid one letter to the right (release audit 7.1.0). A character
 * whose lower case has a different length is compared as it is.
 */
export interface HighlightPart {
  s: string;
  hit: boolean;
}

function lowerSameLength(text: string): string {
  return text.replace(/[\s\S]/gu, ch => {
    const lower = ch.toLowerCase();
    return lower.length === ch.length ? lower : ch;
  });
}

export function highlightParts(text: string, term: string): HighlightPart[] {
  const needle = lowerSameLength(term.trim());
  if (!needle) return [{ s: text, hit: false }];
  const lower = lowerSameLength(text);
  const parts: HighlightPart[] = [];
  let i = 0;
  while (i < text.length) {
    const at = lower.indexOf(needle, i);
    if (at === -1) {
      parts.push({ s: text.slice(i), hit: false });
      break;
    }
    if (at > i) parts.push({ s: text.slice(i, at), hit: false });
    parts.push({ s: text.slice(at, at + needle.length), hit: true });
    i = at + needle.length;
  }
  return parts;
}
