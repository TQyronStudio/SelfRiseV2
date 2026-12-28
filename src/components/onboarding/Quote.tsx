/**
 * The user's own words in the marks of their language (the card of the ending). Too long for
 * their lines, they end between two words with "…" and the closing mark stays: the system
 * would cut it off together with the end.
 */
import React, { useState } from 'react';
import {
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  View,
} from 'react-native';
import { useI18n } from '@/src/hooks/useI18n';

/** The room "…" and the closing mark take, in letters: in the narrowest ones ("still"). */
const END = 5;

/** The start of `words`, of which `fits` letters have a place; it always leaves the end's room. */
export function cutWords(words: string, fits: number): string {
  const part = words.slice(0, Math.max(0, fits - END));
  const between = /^\s|^$/.test(words.slice(part.length)) || !/\s/.test(part);
  return (between ? part : part.replace(/\S+$/, ''))
    .replace(/[\uD800-\uDBFF]$/, '') // half of an emoji
    .replace(/[\s,;:.–—-]+$/, '');
}

export function Quote({
  text,
  lines,
  style,
}: {
  text: string;
  lines: number;
  style?: StyleProp<TextStyle>;
}) {
  const { t } = useI18n();
  // Lines of their own would take the room of the words.
  const words = text.replace(/\s+/g, ' ').trim();
  const whole = t('common.quoted', { text: words });
  const [fits, setFits] = useState<number | null>(null);
  return (
    <View>
      <Text
        maxFontSizeMultiplier={1.3}
        numberOfLines={lines}
        accessibilityLabel={whole}
        style={style}
      >
        {fits === null
          ? whole
          : t('common.quoted', { text: `${cutWords(words, fits)}…` })}
      </Text>
      {/* Laid out without a limit it tells how much of them the lines hold. */}
      <Text
        maxFontSizeMultiplier={1.3}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[style, styles.measure]}
        onTextLayout={e => {
          const laid = e.nativeEvent.lines.map(line => line.text);
          const held = laid.slice(0, lines).join('').length;
          setFits(laid.length > lines ? held - whole.indexOf(words) : null);
        }}
      >
        {whole}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  measure: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    opacity: 0,
  },
});
