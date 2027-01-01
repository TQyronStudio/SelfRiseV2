/**
 * RollingNumber — digits roll like an odometer instead of counting or jumping
 * (premium-design-plan.md, F1, kolo 6). The same idea as iOS's numeric content
 * transition: only the digits that change move, each one in its own column.
 *
 * - Each digit is a column 0–9 that slides (translateY) — transform only, UI thread.
 * - Columns are keyed from the right, so "145" → "170" rolls the tens and ones
 *   and leaves the hundreds still.
 * - A number that gains or loses a digit ("91%" → "100%"), or whose words change ("1 entry"
 *   → "2 entries"), does not roll: the old one goes, then the new one comes (canRoll).
 * - Tabular figures (Figtree) keep every column the same width: nothing shifts.
 * - `source` (single digit only) drives the column continuously from another
 *   animation — the day count rolls exactly with the sun.
 * - Inside a ScrollCard the first roll waits until the card is on screen.
 * - Reduce motion: only the digit itself, no strip (rule "Without motion" in the guide).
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
import React, {
  ReactNode,
  RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated as RNAnimated,
  Easing,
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
import { along, runLightClock } from './lightClock';
import { Tone, toneColor, typeStyle } from './primitives';
import { canRoll, rollColumns, splitMargins } from './rollingNumberLogic';
import { seenDelay, useCardSeen } from './scrollChoreography';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const ROLL_SPRING = { damping: 17, stiffness: 150, mass: 0.9 };
/** Columns further left start a beat later — the roll reads right to left like a counter. */
const COLUMN_STAGGER = 45;
/** A number of another shape: the old one goes out, then the new one comes. */
const GOES_MS = 120;
const COMES_MS = 200;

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
  /** A lower cap of the system text size, for a number inside a ring. */
  maxScale?: number;
  /** Which side of it holds still as it gains a digit (left): there the old number goes out. */
  align?: 'left' | 'center' | 'right';
  /**
   * Rolls to `text` once, at this moment (ms) of a light's clock (lightClock): from the number
   * that stood there, the first time from zero. A spring would wait for JavaScript, and that is
   * busy just when a light lands. Keep the number of digits: a new one does not wait for it.
   */
  on?: RollMoment | undefined;
  style?: StyleProp<TextStyle>;
}

export interface RollMoment {
  clock: RNAnimated.Value;
  at: number;
}
/** So long each digit rolls on a clock; the clock has to run at least until the last is there. */
const CLOCK_ROLL_MS = 560;
export const clockRollMs = (digits: number) =>
  CLOCK_ROLL_MS + (digits - 1) * COLUMN_STAGGER;

/** The number changed its shape: what stood there, and the clock both fade on. */
interface Swap {
  key: number;
  /** Null once it is gone. */
  from: string | null;
  clock: RNAnimated.Value;
  goes: ReturnType<typeof along>;
  comes: ReturnType<typeof along>;
}

function swapAfter(last: Swap | null, from: string, still: boolean): Swap {
  const clock = new RNAnimated.Value(still ? GOES_MS + COMES_MS : 0);
  return {
    key: (last?.key ?? 0) + 1,
    from: still ? null : from,
    clock,
    goes: along(clock, [0, GOES_MS], [1, 0]),
    comes: along(clock, [GOES_MS, GOES_MS + COMES_MS], [0, 1]),
  };
}

export function RollingNumber({
  text,
  variant = 'numberSm',
  tone = 'text',
  delay = 0,
  source,
  rollIn = true,
  maxScale,
  align = 'left',
  on,
  style,
}: RollingNumberProps) {
  const reducedMotion = useReducedMotion();
  const [shown, setShown] = useState<{ text: string; swap: Swap | null }>({
    text,
    swap: null,
  });
  if (shown.text !== text) {
    // While rendering, not in an effect: the new columns must not be drawn once before.
    setShown({
      text,
      swap: canRoll(shown.text, text)
        ? shown.swap
        : swapAfter(shown.swap, shown.text, reducedMotion),
    });
  }
  const { swap } = shown;
  const clock = swap?.clock;
  useEffect(() => {
    if (!clock || reducedMotion) return undefined;
    return runLightClock(clock, GOES_MS + COMES_MS, () =>
      setShown(prev =>
        prev.swap?.clock === clock
          ? { ...prev, swap: { ...prev.swap, from: null } }
          : prev
      )
    );
    // The system's setting is read, not followed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clock]);
  const { c } = useDesign();
  const { fontScale } = useWindowDimensions();
  const t = type[variant];
  const cap = maxScale ?? t.maxScale;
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
  const height = lineHeight * Math.min(fontScale, cap);

  const digits = Array.from(text).length;
  const columns = rollColumns(text).map(col =>
    col.isDigit ? (
      <DigitColumn
        key={`d${col.keyFromRight}`}
        digit={Number(col.ch)}
        height={height}
        lineHeight={lineHeight}
        textStyle={textStyle}
        maxScale={cap}
        delay={delay + col.order * COLUMN_STAGGER}
        source={source && digits === 1 ? source : undefined}
        rollIn={rollIn && !swap}
        on={on && { clock: on.clock, at: on.at + col.order * COLUMN_STAGGER }}
      />
    ) : (
      <Text
        key={`c${col.keyFromRight}`}
        style={[textStyle, { lineHeight }]}
        maxFontSizeMultiplier={cap}
        importantForAccessibility="no"
      >
        {col.ch}
      </Text>
    )
  );

  return (
    <View style={[styles.row, rowMargins]} accessible accessibilityLabel={text}>
      {swap ? (
        <RNAnimated.View
          key={swap.key}
          style={[styles.row, { opacity: swap.comes }]}
        >
          {columns}
        </RNAnimated.View>
      ) : (
        columns
      )}
      {swap?.from && (
        <RNAnimated.View
          key={`from${swap.key}`}
          style={[styles.leaving, LEAVES[align], { opacity: swap.goes }]}
        >
          <Text
            style={[textStyle, { lineHeight }]}
            maxFontSizeMultiplier={cap}
            numberOfLines={1}
            importantForAccessibility="no"
          >
            {swap.from}
          </Text>
        </RNAnimated.View>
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
  on,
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
  on: RollMoment | undefined;
}) {
  // What stands there: a strip of the other kind, or on another clock, goes on from it.
  const stands = useRef(rollIn || on ? 0 : digit);
  const clock = on?.clock;
  const rollsAt = on?.at;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- as the clock comes, not later
  const from = useMemo(() => stands.current, [clock]);
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (rollsAt === undefined) {
      stands.current = digit;
      return undefined;
    }
    // Until the light is there the old digit stands: a light called off leaves it alone.
    const id = setTimeout(() => {
      stands.current = digit;
    }, rollsAt);
    return () => clearTimeout(id);
  }, [digit, clock, rollsAt]);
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
      ) : on ? (
        <ClockStrip
          from={from}
          digit={digit}
          height={height}
          clock={on.clock}
          at={on.at}
        >
          {digits}
        </ClockStrip>
      ) : reducedMotion ? (
        // Never a jump in an effect: a render just after it brought the old digit back (6 → 5 → 6).
        <View style={styles.strip}>{digits[digit]}</View>
      ) : (
        <SpringStrip digit={digit} height={height} delay={delay} start={stands}>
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

/** Rolls once with a light's clock. */
function ClockStrip({
  from,
  digit,
  height,
  clock,
  at,
  children,
}: RollMoment & {
  from: number;
  digit: number;
  height: number;
  children: ReactNode;
}) {
  const translateY = useMemo(
    () =>
      along(
        clock,
        [at, at + CLOCK_ROLL_MS],
        [-from * height, -digit * height],
        Easing.out(Easing.cubic)
      ),
    [clock, at, from, digit, height]
  );
  return (
    <RNAnimated.View style={[styles.strip, { transform: [{ translateY }] }]}>
      {children}
    </RNAnimated.View>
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
  start,
  children,
}: {
  digit: number;
  height: number;
  delay: number;
  /** The digit it stands at as it is mounted. */
  start: RefObject<number>;
  children: ReactNode;
}) {
  const { seen, seenAfter } = useCardSeen();
  const target = useRef(start.current);
  const position = useRef(new RNAnimated.Value(target.current)).current;
  const startIn = seenDelay(seenAfter, delay);

  useEffect(() => {
    if (!seen || target.current === digit) return;
    target.current = digit;
    RNAnimated.spring(position, {
      toValue: digit,
      ...ROLL_SPRING,
      delay: startIn,
      useNativeDriver: true,
    }).start();
  }, [digit, seen, startIn, position]);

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

/** In a row an absolute child without a width is as wide as its text, also a wider one. */
const LEAVES = {
  left: { left: 0 },
  center: { left: '50%', transform: [{ translateX: '-50%' }] },
  right: { right: 0 },
} as const;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  leaving: {
    position: 'absolute',
    bottom: 0,
  },
  strip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
