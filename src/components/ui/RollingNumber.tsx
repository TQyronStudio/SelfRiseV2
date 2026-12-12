/**
 * RollingNumber — digits roll like an odometer instead of counting or jumping
 * (premium-design-plan.md, F1, kolo 6). The same idea as iOS's numeric content
 * transition: only the digits that change move, each one in its own column.
 *
 * - Each digit is a column 0–9 that slides (translateY) — transform only, UI thread.
 * - Columns are keyed from the right, so "145" → "170" rolls the tens and ones
 *   and leaves the hundreds still.
 * - Tabular figures (Figtree) keep every column the same width: nothing shifts.
 * - `source` (single digit only) drives the column continuously from another
 *   animation — the day count rolls exactly with the sun.
 * - Inside a ScrollCard the first roll waits until the card is on screen.
 * - Reduce motion: springs jump to the final digit (Reanimated default).
 *
 * Moved 1:1 from the Design Lab in migration E2.
 * Digits need tabular figures (Figtree); Fraunces has none — never roll a serif
 * number.
 *
 * Known debt (E2, consciously postponed): every digit column renders 11 Text
 * elements (ten digits + a width reserve), so a screen full of numbers carries
 * 150–200 of them. A single multi-line Text per column would do, but its line
 * placement must first be compared in the lab on both platforms.
 */
import React, { ReactNode, useEffect, useMemo, useRef } from 'react';
import {
  Animated as RNAnimated,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated';
import { useDesign } from '@/src/contexts/ThemeContext';
import { type, TypeVariant } from '@/src/design/tokens';
import { Tone, toneColor, typeStyle } from './primitives';
import { rollColumns, splitMargins } from './rollingNumberLogic';
import { seenDelay, useCardSeen } from './scrollChoreography';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const ROLL_SPRING = { damping: 17, stiffness: 150, mass: 0.9 };
/** Columns further left start a beat later — the roll reads right to left like a counter. */
const COLUMN_STAGGER = 45;

interface RollingNumberProps {
  /** The full text, e.g. "+145 XP today", "16,512 XP", "3/5". Only digits roll. */
  text: string;
  variant?: TypeVariant;
  tone?: Tone;
  /** Planned start of the first roll (ms after mount). */
  delay?: number;
  /** Continuous driver for a single-digit number (e.g. sun × habits). */
  source?: SharedValue<number>;
  /**
   * false = the first value just stands there; only later changes roll. For lists
   * of many numbers (goal cards): 30 springs at once on opening a tab stutter.
   */
  rollIn?: boolean;
  style?: StyleProp<TextStyle>;
}

export function RollingNumber({
  text,
  variant = 'numberSm',
  tone = 'text',
  delay = 0,
  source,
  rollIn = true,
  style,
}: RollingNumberProps) {
  const { c } = useDesign();
  const { fontScale } = useWindowDimensions();
  const t = type[variant];
  const { rowMargins, ownText } = splitMargins(
    StyleSheet.flatten([typeStyle(variant, toneColor(c, tone)), style])
  );
  const textStyle = ownText;
  // Two line heights, because the system scales a Text's lineHeight itself:
  // - `lineHeight` (the base) goes on every Text — iOS and Android multiply it by
  //   the system text size (capped by maxFontSizeMultiplier) together with the font;
  // - `height` (scaled here, capped the same way) is for the Views: the digit
  //   column's window and its strip's step. Scaling the Text's lineHeight here
  //   too scaled it twice — with larger system text every rolling digit sank
  //   under the line ("+185 XP" with the number as a subscript).
  const lineHeight = ownText.lineHeight ?? t.lineHeight;
  const height = lineHeight * Math.min(fontScale, t.maxScale);

  const columns = rollColumns(text);
  const chars = Array.from(text);

  return (
    <View style={[styles.row, rowMargins]} accessible accessibilityLabel={text}>
      {columns.map(col =>
        col.isDigit ? (
          <DigitColumn
            key={`d${col.keyFromRight}`}
            digit={Number(col.ch)}
            height={height}
            lineHeight={lineHeight}
            textStyle={textStyle}
            maxScale={t.maxScale}
            delay={delay + col.order * COLUMN_STAGGER}
            source={source && chars.length === 1 ? source : undefined}
            rollIn={rollIn}
          />
        ) : (
          <Text
            key={`c${col.keyFromRight}`}
            style={[textStyle, { lineHeight }]}
            maxFontSizeMultiplier={t.maxScale}
            importantForAccessibility="no"
          >
            {col.ch}
          </Text>
        )
      )}
    </View>
  );
}

function DigitColumn({
  digit,
  height,
  lineHeight,
  textStyle,
  maxScale,
  delay,
  source,
  rollIn,
}: {
  digit: number;
  /** The scaled line (Views: window and strip step). */
  height: number;
  /** The base line height (Text — the system scales it). */
  lineHeight: number;
  textStyle: StyleProp<TextStyle>;
  maxScale: number;
  delay: number;
  source: SharedValue<number> | undefined;
  rollIn: boolean;
}) {
  const digits = DIGITS.map(d => (
    <Text
      key={d}
      style={[textStyle, { height, lineHeight, textAlign: 'center' }]}
      maxFontSizeMultiplier={maxScale}
    >
      {d}
    </Text>
  ));

  return (
    <View
      style={{ height, overflow: 'hidden' }}
      importantForAccessibility="no-hide-descendants"
    >
      {/* Reserves one tabular digit's width. */}
      <Text
        style={[textStyle, { lineHeight, opacity: 0 }]}
        maxFontSizeMultiplier={maxScale}
      >
        8
      </Text>
      {source ? (
        <SourceStrip source={source} height={height}>
          {digits}
        </SourceStrip>
      ) : (
        <SpringStrip
          digit={digit}
          height={height}
          delay={delay}
          rollIn={rollIn}
        >
          {digits}
        </SpringStrip>
      )}
    </View>
  );
}

/** Driven frame by frame by another animation (the sun on Home) — Reanimated. */
function SourceStrip({
  source,
  height,
  children,
}: {
  source: SharedValue<number>;
  height: number;
  children: ReactNode;
}) {
  const stripStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -source.value * height }],
  }));
  return (
    <Animated.View style={[styles.strip, stripStyle]}>{children}</Animated.View>
  );
}

/**
 * An ordinary roll: RN Animated with the native driver (kolo 27). No ShadowTree
 * commits, and a React commit cannot pause it — with Reanimated, every digit also
 * stayed in the props map that each React commit has to re-apply.
 * The target lives in a JS ref: never read a shared value from JS (lesson 45).
 */
function SpringStrip({
  digit,
  height,
  delay,
  rollIn,
  children,
}: {
  digit: number;
  height: number;
  delay: number;
  rollIn: boolean;
  children: ReactNode;
}) {
  const { seen, seenAfter } = useCardSeen();
  const reducedMotion = useReducedMotion();
  const position = useRef(new RNAnimated.Value(rollIn ? 0 : digit)).current;
  const target = useRef(rollIn ? 0 : digit);
  const startIn = seenDelay(seenAfter, delay);

  useEffect(() => {
    if (!seen || target.current === digit) return;
    target.current = digit;
    if (reducedMotion) {
      position.setValue(digit);
      return;
    }
    RNAnimated.spring(position, {
      toValue: digit,
      ...ROLL_SPRING,
      delay: startIn,
      useNativeDriver: true,
    }).start();
  }, [digit, seen, startIn, position, reducedMotion]);

  const translateY = useMemo(
    () => RNAnimated.multiply(position, -height),
    [position, height]
  );
  return (
    <RNAnimated.View style={[styles.strip, { transform: [{ translateY }] }]}>
      {children}
    </RNAnimated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  strip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
