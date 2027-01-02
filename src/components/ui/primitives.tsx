/**
 * The building blocks every screen of the new look is assembled from (moved 1:1
 * from the Design Lab's labPrimitives.tsx in migration E2).
 * They read only tokens, through useDesign().
 *
 * Motion rules they follow:
 * - only transform and opacity animate, on the UI thread (Reanimated / Skia);
 *   presses on the native driver (RN Animated);
 * - Reanimated's default ReduceMotion.System applies, so with "reduce motion"
 *   on, every animation jumps straight to its final state;
 * - touch goes through the feel vocabulary (feel('tap'), feel('press')…), which
 *   honours the user's haptics switch — never impact()/selection() by hand.
 *
 * Rules (premium-design-plan.md ch. 10):
 * - Never animate opacity on a card-sized view (P2); only transform.
 * - Anything pinned over a page needs pointerEvents="box-none" and a wrapper sized
 *   to its content — Rise has the prop for this (P9).
 * - Skia canvases with loops (DayArc) pause while scrolling / off screen; glow via
 *   RadialGradient, never BlurMask in a redrawn canvas (P4).
 * - Haptics only answer a touch (P7).
 */
import React, { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated as RNAnimated,
  PixelRatio,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  SharedValue,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  Canvas,
  Circle,
  Group,
  LinearGradient as SkiaLinearGradient,
  RadialGradient,
  Path,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { feel as playFeel } from '@/src/services/feelService';
import {
  fixed,
  fonts,
  motion,
  Palette,
  palettes,
  radius,
  space,
  type,
  TypeVariant,
  withAlpha,
} from '@/src/design/tokens';
import { gridSafeLineHeight } from '@/src/design/textGrid';
import {
  breakAfterHyphens,
  longestSegment,
  snappedFontSize,
  splitBoxStyle,
  wordFitFactor,
} from './wordFitLogic';
import { IntroWindow, useIntroWindow } from './introTimeline';
import { seenDelay, useCardSeen } from './scrollChoreography';
import { TOUCH_TRAVEL } from './touchTravel';

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

export type Tone =
  | 'text'
  | 'muted'
  | 'faint'
  | 'primary'
  | 'onPrimary'
  | 'reward'
  | 'flame'
  | 'success';

export function toneColor(c: Palette, tone: Tone): string {
  switch (tone) {
    case 'muted':
      return c.textMuted;
    case 'faint':
      return c.textFaint;
    case 'primary':
      return c.primary;
    case 'onPrimary':
      return c.onPrimary;
    case 'reward':
      return c.rewardText;
    case 'flame':
      return c.flame;
    case 'success':
      return c.successText;
    default:
      return c.text;
  }
}

/**
 * The colours of a text field, and of the keyboard under it: left to itself iOS follows the
 * phone, not the app, and a dark keyboard stood under the light form. Android has a keyboard
 * of its own, but would draw the caret and its handles in its teal; iOS ignores those two.
 */
export function fieldColors(c: Palette) {
  return {
    keyboardAppearance: c === palettes.dark ? ('dark' as const) : ('light' as const),
    placeholderTextColor: c.textFaint,
    cursorColor: c.primary,
    selectionHandleColor: c.primary,
  };
}

export function typeStyle(
  variant: TypeVariant,
  color: string,
  italic = false
): TextStyle {
  const t = type[variant];
  return {
    fontFamily: italic ? fonts.displayItalic : t.fontFamily,
    fontSize: t.fontSize,
    // iOS: a hair above the pixel grid, or wrapped text far down a long page can
    // draw one line short (RN #58970, fixed in 0.88.1) — see design/textGrid.ts.
    lineHeight:
      Platform.OS === 'ios' ? gridSafeLineHeight(t.lineHeight, PixelRatio.get()) : t.lineHeight,
    letterSpacing: t.letterSpacing,
    color,
    ...(t.uppercase ? { textTransform: 'uppercase' as const } : null),
    ...(t.tabular ? { fontVariant: ['tabular-nums' as const] } : null),
  };
}

/** The line height the font files carry themselves, per point of size (ascender + descender). */
const NATURAL_LINE = { figtree: 1.2, fraunces: 1.233 };

/**
 * The type of a text field with ONE line: with the line height of our text iOS sets the words 3
 * points too low in their box. Leaving it out is not enough there: iOS reuses the native fields,
 * and one that held many lines before (a journal entry) keeps its line height — the hint of the
 * search field stood low after every entry written. So iOS gets the font's own line height,
 * which moves nothing and overwrites what was left. A field of many lines takes typeStyle.
 */
export function fieldType(variant: TypeVariant, color: string): TextStyle {
  const { fontFamily, fontSize } = type[variant];
  const natural = fontFamily.startsWith('Fraunces') ? NATURAL_LINE.fraunces : NATURAL_LINE.figtree;
  return {
    ...typeStyle(variant, color),
    lineHeight: Platform.OS === 'ios' ? fontSize * natural : undefined,
  };
}

interface AppTextProps {
  variant?: TypeVariant;
  tone?: Tone;
  /** Fraunces italic — the guide's own voice (encouragement, the line under the greeting). */
  italic?: boolean;
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
  /** What a screen reader says instead — for text with an icon glyph inside. */
  accessibilityLabel?: string;
  /** A lower cap of the system text size, for tight chrome (the tab labels). */
  maxScale?: number;
  /** One line that shrinks a little instead of cutting off ("System Au…"). */
  fit?: boolean;
  /**
   * Never break a word between letters (a narrow column with the largest system
   * text): the label shrinks just enough for its widest word (wordFitLogic).
   * Only for plain string children. The label's box must have its full room — in
   * a row give it `flex: 1`, not just `flexShrink` (a box sized by its own text
   * narrows as the text shrinks).
   */
  wordFit?: boolean;
  children: ReactNode;
}

export function AppText({
  variant = 'body',
  tone = 'text',
  italic,
  numberOfLines,
  style,
  accessibilityLabel,
  maxScale,
  fit,
  wordFit,
  children,
}: AppTextProps) {
  const { c } = useDesign();
  const textStyle = [typeStyle(variant, toneColor(c, tone), italic), style];
  const cap = maxScale ?? type[variant].maxScale;
  if (wordFit && typeof children === 'string') {
    return (
      <WordFitText
        text={children}
        style={StyleSheet.flatten(textStyle)}
        maxScale={cap}
        numberOfLines={numberOfLines}
        accessibilityLabel={accessibilityLabel}
      />
    );
  }
  return (
    <Text
      maxFontSizeMultiplier={cap}
      numberOfLines={fit ? 1 : numberOfLines}
      {...(fit ? { adjustsFontSizeToFit: true, minimumFontScale: 0.75 } : null)}
      {...(accessibilityLabel ? { accessibilityLabel } : null)}
      style={textStyle}
    >
      {children}
    </Text>
  );
}

/**
 * A label that keeps its widest word whole: a hidden probe measures that word at
 * the current size, the wrapper measures the room, and the text shrinks by the
 * difference (never below MIN_WORD_FIT). The wrapper stretches to the full room,
 * so shrinking the text never narrows what is measured.
 */
function WordFitText({
  text,
  style,
  maxScale,
  numberOfLines,
  accessibilityLabel,
}: {
  text: string;
  style: TextStyle;
  maxScale: number;
  numberOfLines: number | undefined;
  accessibilityLabel: string | undefined;
}) {
  const [width, setWidth] = useState(0);
  const [wordWidth, setWordWidth] = useState(0);
  const word = useMemo(() => longestSegment(text), [text]);
  const { box, text: own } = splitBoxStyle(style);
  const factor = wordFitFactor(width, wordWidth);
  // Device pixels per font unit at the size in effect (the system scale, capped).
  // From useWindowDimensions, so a text-size change re-renders and re-fits.
  const { fontScale } = useWindowDimensions();
  const pxPerUnit = PixelRatio.get() * Math.min(fontScale, maxScale);
  const base = own.fontSize ?? 0;
  const fitted = base > 0 ? snappedFontSize(base, factor, pxPerUnit) : base;
  const ratio = base > 0 ? fitted / base : 1;
  // Line height and letter spacing shrink with the letters (an overline's wide
  // tracking would otherwise keep the word too wide).
  const shrunk: TextStyle | null =
    ratio < 1
      ? {
          fontSize: fitted,
          // iOS: back off the pixel grid again (P81, design/textGrid.ts).
          ...(own.lineHeight
            ? {
                lineHeight:
                  Platform.OS === 'ios'
                    ? gridSafeLineHeight(own.lineHeight * ratio, PixelRatio.get())
                    : own.lineHeight * ratio,
              }
            : null),
          ...(own.letterSpacing ? { letterSpacing: own.letterSpacing * ratio } : null),
        }
      : null;
  const shown = breakAfterHyphens(text);
  // A screen reader gets the words as written, without the invisible breaks.
  const spoken = accessibilityLabel ?? (shown === text ? undefined : text);
  return (
    <View
      style={[{ alignSelf: 'stretch' }, box as ViewStyle]}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
    >
      <Text
        maxFontSizeMultiplier={maxScale}
        numberOfLines={numberOfLines}
        {...(spoken ? { accessibilityLabel: spoken } : null)}
        style={[own, shrunk]}
      >
        {shown}
      </Text>
      <TextProbe text={word} style={own} maxScale={maxScale} onWidth={setWordWidth} />
    </View>
  );
}

/**
 * An invisible one-line copy of a text that reports how wide it draws at the
 * current system text size — for deciding a layout before a word would break
 * (E27). It sits absolutely in its parent, wide enough never to wrap, and screen
 * readers skip it. Give it the same look and size cap as the real text.
 */
export function TextProbe({
  text,
  style,
  maxScale,
  onWidth,
}: {
  text: string;
  style: StyleProp<TextStyle>;
  maxScale: number;
  onWidth: (width: number) => void;
}) {
  return (
    <Text
      maxFontSizeMultiplier={maxScale}
      numberOfLines={1}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      pointerEvents="none"
      style={[style, styles.textProbe]}
      onTextLayout={e => onWidth(Math.max(0, ...e.nativeEvent.lines.map(l => l.width)))}
    >
      {text}
    </Text>
  );
}

// ---------------------------------------------------------------------------
// Surface — the card every section sits on
// ---------------------------------------------------------------------------

interface SurfaceProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Optional soft vertical gradient (only the screen's hero gets one). */
  gradient?: readonly [string, string];
  /**
   * For a card whose height changes: the same transition as the wrapper that moves the cards
   * under it. Without it the card's edge jumps in one frame and the cards follow later.
   */
  layout?: React.ComponentProps<typeof Animated.View>['layout'];
}

export function Surface({ children, style, gradient, layout }: SurfaceProps) {
  const { c } = useDesign();
  const Card = layout ? Animated.View : View;
  return (
    <Card
      {...(layout ? { layout } : null)}
      style={[
        {
          backgroundColor: c.surface,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: c.border,
          // Cross-platform shadow (New Architecture; Android 9+). Not clipped by the
          // card itself, so no overflow:hidden here — the gradient clips on its own.
          boxShadow: c.shadow,
          padding: space.xl,
        },
        style,
      ]}
    >
      {gradient && (
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radius.lg - 1 }]}
        />
      )}
      {children}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// PressableScale — every tap gets a slight press-in and its touch moment
// ---------------------------------------------------------------------------

/**
 * RN Animated with the native driver, not Reanimated (kolo 27). Every button of
 * the lab uses this; a Reanimated spring here meant a ShadowTree commit per frame
 * on every touch — also on the finger that only starts a scroll.
 */
const AnimatedPressable = RNAnimated.createAnimatedComponent(Pressable);

interface PressableScaleProps {
  children: ReactNode;
  onPress?: () => void;
  /**
   * The touch moment of the press (feel vocabulary). 'tap' — the lab's
   * selection tick — for every ordinary press (the default, as approved in the
   * lab); 'press' for a firmer answer; `null` when the caller plays its own (e.g.
   * the check button).
   */
  feel?: 'press' | 'tap' | null;
  /** Big surfaces press in less than small buttons, or they look like they collapse. */
  pressScale?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'checkbox' | 'tab' | 'link';
  accessibilityState?: { checked?: boolean; selected?: boolean };
  /**
   * Extra actions for a screen reader on a pressable that holds other buttons
   * (on iOS an accessible parent hides its children): e.g. a card's check.
   */
  accessibilityActions?: React.ComponentProps<
    typeof Pressable
  >['accessibilityActions'];
  onAccessibilityAction?: React.ComponentProps<
    typeof Pressable
  >['onAccessibilityAction'];
  onLayout?: React.ComponentProps<typeof Pressable>['onLayout'];
  /**
   * Ms before the press-in shrink starts. A big card in a scroll list uses it, so
   * a finger that starts a scroll does not start a spring (kolo 23).
   */
  pressDelay?: number;
  /**
   * Extra touch area around a small visual (an icon button, a pill), so every tap target
   * reaches 44 pt (Apple HIG) without growing the drawing. Between neighbours give at most
   * half the gap, or one chip steals the other's taps.
   */
  hitSlop?: React.ComponentProps<typeof Pressable>['hitSlop'];
}

export function PressableScale({
  children,
  onPress,
  feel = 'tap',
  pressScale = motion.pressScale,
  style,
  accessibilityLabel,
  accessibilityRole = 'button',
  accessibilityState,
  accessibilityActions,
  onAccessibilityAction,
  onLayout,
  pressDelay,
  hitSlop,
}: PressableScaleProps) {
  const scale = useRef(new RNAnimated.Value(1)).current;
  const reducedMotion = useReducedMotion();
  const springTo = (toValue: number) => {
    if (reducedMotion) return;
    RNAnimated.spring(scale, {
      toValue,
      ...motion.pressSpring,
      useNativeDriver: true,
    }).start();
  };

  return (
    <AnimatedPressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState}
      {...(accessibilityActions
        ? { accessibilityActions, onAccessibilityAction }
        : null)}
      onLayout={onLayout}
      hitSlop={hitSlop}
      {...(pressDelay ? { unstable_pressDelay: pressDelay } : null)}
      onPressIn={() => springTo(pressScale)}
      onPressOut={() => springTo(1)}
      onPress={() => {
        if (feel) playFeel(feel);
        onPress?.();
      }}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

// ---------------------------------------------------------------------------
// Rise — enters inside its window of the shared intro timeline
// ---------------------------------------------------------------------------

interface RiseProps {
  /** 'box-none' for overlays that must not swallow taps around their content. */
  pointerEvents?: 'auto' | 'box-none' | 'none';
  window: IntroWindow;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  distance?: number;
  /** Optional settle from a slightly smaller size (the hero, the chips). */
  scaleFrom?: number;
}

export function Rise({
  window,
  children,
  style,
  distance = motion.riseDistance,
  scaleFrom = 1,
  pointerEvents = 'auto',
}: RiseProps) {
  const p = useIntroWindow(window);
  const riseStyle = useAnimatedStyle(() => ({
    ...TOUCH_TRAVEL,
    opacity: p.value,
    transform: [
      { translateY: (1 - p.value) * distance },
      { scale: scaleFrom + (1 - scaleFrom) * p.value },
    ],
  }));
  return (
    <Animated.View style={[style, riseStyle]} pointerEvents={pointerEvents}>
      {children}
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// AnimatedNumber — fills up instead of jumping; never shifts the layout
// ---------------------------------------------------------------------------

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

interface AnimatedNumberProps {
  value: number;
  /** Must be a worklet: it runs on the UI thread every frame. */
  format: (value: number) => string;
  /** Drive the number from another animation (the day count follows the sun). */
  source?: SharedValue<number>;
  variant?: TypeVariant;
  tone?: Tone;
  /** Planned start (ms after mount). Inside a ScrollCard it waits until the card is seen. */
  delay?: number;
  align?: 'left' | 'right' | 'center';
  style?: StyleProp<TextStyle>;
}

/**
 * The text updates on the UI thread through the TextInput `text` prop (the same
 * technique Reanimated's own PerformanceMonitor uses), so counting costs no React
 * renders. An invisible copy of the final value reserves the width, and tabular
 * figures keep every intermediate value inside it — nothing next to the number
 * shifts while it counts.
 */
export function AnimatedNumber({
  value,
  format,
  source,
  variant = 'numberSm',
  tone = 'text',
  delay = 0,
  align = 'left',
  style,
}: AnimatedNumberProps) {
  const { c } = useDesign();
  const { seen, seenAfter } = useCardSeen();
  const own = useSharedValue(0);
  const startIn = seenDelay(seenAfter, delay);

  useEffect(() => {
    if (source || !seen) return;
    own.value = withDelay(
      startIn,
      withTiming(value, {
        duration: motion.fill,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [value, startIn, own, source, seen]);

  const animatedProps = useAnimatedProps(() => {
    const text = format(source ? source.value : own.value);
    return { text, defaultValue: text } as Partial<
      React.ComponentProps<typeof TextInput>
    >;
  });

  const base = typeStyle(variant, toneColor(c, tone));
  // A TextInput with lineHeight renders unevenly across platforms; it is centred in
  // the box the invisible Text measured instead.
  const { lineHeight: _lineHeight, ...inputBase } = base;
  const finalText = format(value);

  return (
    <View accessible accessibilityLabel={finalText}>
      <Text
        style={[base, style, { opacity: 0 }]}
        maxFontSizeMultiplier={type[variant].maxScale}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        {finalText}
      </Text>
      <AnimatedTextInput
        editable={false}
        pointerEvents="none"
        underlineColorAndroid="transparent"
        maxFontSizeMultiplier={type[variant].maxScale}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[
          StyleSheet.absoluteFill,
          inputBase,
          style,
          {
            padding: 0,
            margin: 0,
            textAlign: align,
            textAlignVertical: 'center',
            includeFontPadding: false,
          },
        ]}
        animatedProps={animatedProps}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// ProgressBar — the fill slides in (translateX), so rounded ends never squash
// ---------------------------------------------------------------------------

interface ProgressBarProps {
  progress: number;
  colors: readonly [string, string];
  height?: number;
  /** Planned start (ms after mount). Inside a ScrollCard it waits until the card is seen. */
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

export function ProgressBar({
  progress,
  colors,
  height = 10,
  delay = 0,
  style,
}: ProgressBarProps) {
  const { c } = useDesign();
  const { seen, seenAfter } = useCardSeen();
  const width = useSharedValue(0);
  const fill = useSharedValue(0);
  const startIn = seenDelay(seenAfter, delay);

  useEffect(() => {
    if (!seen) return;
    fill.value = withDelay(
      startIn,
      withTiming(progress, {
        duration: motion.fill,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [progress, startIn, fill, seen]);

  const fillStyle = useAnimatedStyle(() => ({
    // Hidden until measured: with width 0 the bar would flash full for a frame.
    opacity: width.value > 0 ? 1 : 0,
    transform: [{ translateX: (fill.value - 1) * width.value }],
  }));

  return (
    <View
      onLayout={e => {
        width.value = e.nativeEvent.layout.width;
      }}
      style={[
        {
          height,
          borderRadius: height / 2,
          backgroundColor: c.track,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, fillStyle]}>
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ flex: 1, borderRadius: height / 2 }}
        />
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// DayArc — the signature: today's progress as the sun's path over a horizon.
// "SelfRise": each finished habit moves the sun further along its day.
// ---------------------------------------------------------------------------

const SIN_IN_OUT = Easing.inOut(Easing.sin);
const ARC_STROKE = 12;
const SUN_GLOW = 16;
/** One turn of the sun's rays, and how many pictures it is drawn in (30 a second). */
const SPIN_MS = 30000;
const SPIN_FRAMES = 900;
/** Room around the arc so the sun's glow and rays are never clipped at the horizon ends. */
const ARC_PAD = 34;
const BURST_SIZE = 180;
const BURST_PARTICLES = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const reach = i % 2 === 0 ? 62 : 48;
  return {
    x: BURST_SIZE / 2 + Math.cos(angle) * reach,
    y: BURST_SIZE / 2 + Math.sin(angle) * reach,
    r: i % 2 === 0 ? 3.2 : 2.2,
  };
});

/** Eight soft rays around the sun's centre (origin 0,0); the group moves with the sun. */
function buildRays() {
  const path = Skia.Path.Make();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const inner = 13;
    const outer = k % 2 === 0 ? 34 : 25;
    const half = 0.11;
    path.moveTo(Math.cos(a - half) * inner, Math.sin(a - half) * inner);
    path.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
    path.lineTo(Math.cos(a + half) * inner, Math.sin(a + half) * inner);
    path.close();
  }
  return path;
}

/** Where the arc stands in its box of this width: whatever hovers in it needs the same numbers. */
export function dayArcGeometry(width: number): {
  radius: number;
  cx: number;
  cy: number;
  height: number;
} {
  const arcRadius = (width - ARC_PAD * 2) / 2;
  const cy = arcRadius + ARC_PAD;
  return { radius: arcRadius, cx: width / 2, cy, height: cy + ARC_PAD };
}

interface DayArcProps {
  /** Where the sun is: 0 = sunrise (nothing done) … 1 = the whole day done. */
  sun: SharedValue<number>;
  /** How much of the track is drawn (the intro draws it before the sun appears). */
  draw: SharedValue<number>;
  width: number;
  sunColor: string;
  /** One marker per habit; it lights up when the sun passes it. */
  markers: number;
  /** Slowly turning rays around the sun (crown layer; never for the moon). */
  rays: boolean;
  /**
   * 1 = the ambient loops (breathing, turning rays) run; 0 = they stop. They stop
   * while the user scrolls and when the hero is off screen — an endlessly redrawn
   * canvas nobody is looking at only steals frames from the scroll.
   */
  ambient: SharedValue<number>;
  /** Increment to play the "day complete" flare at the end of the arc. */
  celebrateKey: number;
  /**
   * What each marker stands for (finished habits first, so lit markers are the
   * done ones). Tap a marker, or slide a finger along the arc, to see its habit.
   */
  markerLabels?: { name: string; done: boolean; status: string }[];
  /**
   * What hovers inside the arc (the level crystal). It places itself by dayArcGeometry()
   * and lies above the markers' touch layer, but under their callout.
   */
  children?: ReactNode;
}

export function DayArc({
  sun,
  draw,
  width,
  sunColor,
  markers,
  rays,
  ambient,
  celebrateKey,
  markerLabels,
  children,
}: DayArcProps) {
  const { c } = useDesign();
  const { radius: arcRadius, cx, cy, height } = dayArcGeometry(width);

  const arc = useMemo(() => {
    const path = Skia.Path.Make();
    path.addArc(
      Skia.XYWHRect(
        cx - arcRadius,
        cy - arcRadius,
        arcRadius * 2,
        arcRadius * 2
      ),
      180,
      180
    );
    return path;
  }, [cx, cy, arcRadius]);
  const rayPath = useMemo(buildRays, []);
  const markerPoints = useMemo(
    () =>
      Array.from({ length: markers }, (_, i) => {
        const frac = (i + 1) / markers;
        const angle = Math.PI + Math.PI * frac;
        return {
          frac,
          x: cx + arcRadius * Math.cos(angle),
          y: cy + arcRadius * Math.sin(angle),
        };
      }),
    [markers, cx, cy, arcRadius]
  );

  // Ambient life: the sun breathes (4.4 s) and its rays make one turn every 30 s —
  // felt more than seen. Started and stopped on the UI thread by `ambient`.
  const breath = useSharedValue(0);
  const spin = useSharedValue(0);
  useAnimatedReaction(
    () => ambient.value > 0.5,
    (on, wasOn) => {
      if (on === wasOn) return;
      if (on) {
        breath.value = withRepeat(
          withSequence(
            withTiming(1, { duration: 2200, easing: SIN_IN_OUT }),
            withTiming(0, { duration: 2200, easing: SIN_IN_OUT })
          ),
          -1
        );
        // +1 turn from wherever it stopped; the restart jump is a whole turn, invisible.
        // It turns without rays, too: it is also the beat the sun is drawn in (below).
        spin.value = withRepeat(
          withTiming(spin.value + 1, {
            duration: SPIN_MS,
            easing: Easing.linear,
          }),
          -1
        );
      } else {
        cancelAnimation(breath);
        cancelAnimation(spin);
      }
    }
  );
  // At rest the sun is drawn 30 times a second, like the crystal beside it: read straight
  // from the clocks, a 120 Hz phone redrew the whole arc four times as often for nothing.
  const breathShown = useSharedValue(0);
  const spinShown = useSharedValue(0);
  useAnimatedReaction(
    () => Math.floor(spin.value * SPIN_FRAMES),
    (beat, before) => {
      // The reaction runs on every frame; only a new beat is drawn.
      if (beat === before) return;
      breathShown.value = breath.value;
      spinShown.value = spin.value;
    }
  );

  const sunX = useDerivedValue(
    () => cx + arcRadius * Math.cos(Math.PI + Math.PI * sun.value)
  );
  const sunY = useDerivedValue(
    () => cy + arcRadius * Math.sin(Math.PI + Math.PI * sun.value)
  );
  const sunOpacity = useDerivedValue(() =>
    Math.min(1, Math.max(0, (draw.value - 0.55) / 0.45))
  );
  // A radial gradient (not a blur) — so the arcRadius is larger than the old blurred disc.
  const glowR = useDerivedValue(() => SUN_GLOW + 8 + 6 * breathShown.value);
  const sunCenter = useDerivedValue(() => ({ x: sunX.value, y: sunY.value }));
  const glowOpacity = useDerivedValue(
    () => sunOpacity.value * (0.55 + 0.2 * breathShown.value)
  );
  const raysTransform = useDerivedValue(() => [
    { translateX: sunX.value },
    { translateY: sunY.value },
    { rotate: spinShown.value * Math.PI * 2 },
    { scale: 0.92 + 0.12 * breathShown.value },
  ]);
  const raysOpacity = useDerivedValue(() => sunOpacity.value * 0.45);

  // "Day complete": a flare and a ring of light at the end of the arc.
  const burst = useSharedValue(0);
  useEffect(() => {
    if (celebrateKey === 0) return;
    burst.value = 0;
    burst.value = withTiming(1, {
      duration: 1100,
      easing: Easing.out(Easing.cubic),
    });
  }, [celebrateKey, burst]);
  const flareR = useDerivedValue(() => 12 + 58 * burst.value);
  const flareOpacity = useDerivedValue(() =>
    burst.value === 0 ? 0 : 0.6 * (1 - burst.value)
  );
  const ringTransform = useDerivedValue(() => [
    { scale: 0.25 + 1.05 * burst.value },
  ]);
  const ringOpacity = useDerivedValue(() =>
    burst.value === 0 ? 0 : 1 - burst.value
  );

  return (
    <View style={{ width, height, overflow: 'visible' }}>
      <Canvas style={{ width, height }} pointerEvents="none">
        <Path
          path={arc}
          style="stroke"
          strokeWidth={ARC_STROKE}
          strokeCap="round"
          color={c.track}
          start={0}
          end={draw}
        />
        <Path
          path={arc}
          style="stroke"
          strokeWidth={ARC_STROKE}
          strokeCap="round"
          start={0}
          end={sun}
        >
          <SkiaLinearGradient
            start={vec(cx - arcRadius, 0)}
            end={vec(cx + arcRadius, 0)}
            colors={[...c.arcGradient]}
          />
        </Path>
        {markerPoints.map(m => (
          <ArcMarker
            key={m.frac}
            x={m.x}
            y={m.y}
            frac={m.frac}
            count={markers}
            sun={sun}
            draw={draw}
            faint={c.textFaint}
          />
        ))}
        {rays && (
          <Group transform={raysTransform} opacity={raysOpacity}>
            {/* Soft ends from a radial gradient — no blur filter, which would cost every frame. */}
            <Path path={rayPath}>
              <RadialGradient
                c={vec(0, 0)}
                r={34}
                colors={[sunColor, withAlpha(sunColor, 0)]}
              />
            </Path>
          </Group>
        )}
        <Circle cx={sunX} cy={sunY} r={glowR} opacity={glowOpacity}>
          <RadialGradient
            c={sunCenter}
            r={glowR}
            colors={[sunColor, withAlpha(sunColor, 0)]}
          />
        </Circle>
        <Circle
          cx={sunX}
          cy={sunY}
          r={9}
          color={sunColor}
          opacity={sunOpacity}
        />
        <Circle
          cx={sunX}
          cy={sunY}
          r={3.5}
          color={fixed.white}
          opacity={sunOpacity}
        />
      </Canvas>

      {/* Sits over the end of the arc and may spill past the card edge; idle = transparent. */}
      <Canvas
        style={[
          styles.burst,
          { left: cx + arcRadius - BURST_SIZE / 2, top: cy - BURST_SIZE / 2 },
        ]}
        pointerEvents="none"
      >
        <Circle
          cx={BURST_SIZE / 2}
          cy={BURST_SIZE / 2}
          r={flareR}
          opacity={flareOpacity}
        >
          <RadialGradient
            c={vec(BURST_SIZE / 2, BURST_SIZE / 2)}
            r={flareR}
            colors={[sunColor, withAlpha(sunColor, 0)]}
          />
        </Circle>
        <Group
          transform={ringTransform}
          origin={vec(BURST_SIZE / 2, BURST_SIZE / 2)}
          opacity={ringOpacity}
        >
          {BURST_PARTICLES.map((p, i) => (
            <Circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={p.r}
              color={i % 2 === 0 ? sunColor : c.arcGradient[1]}
            />
          ))}
        </Group>
      </Canvas>

      {markerLabels ? (
        <ArcTouchLayer
          points={markerPoints}
          labels={markerLabels}
          width={width}
          height={height}
        >
          {children}
        </ArcTouchLayer>
      ) : (
        children
      )}
    </View>
  );
}

const CALLOUT_WIDTH = 168;
const CALLOUT_HIDE_MS = 2200;

/**
 * Makes the arc something to play with: tap a marker, or slide a finger along the
 * arc (a horizontal drag — a vertical one still scrolls the screen). Each habit the
 * finger reaches gives a selection tick, like a detent.
 */
function ArcTouchLayer({
  points,
  labels,
  width,
  height,
  children,
}: {
  points: { frac: number; x: number; y: number }[];
  labels: { name: string; done: boolean; status: string }[];
  width: number;
  height: number;
  /** Between the markers and the callout. The same element from the arc, so showing a callout never renders it. */
  children?: ReactNode;
}) {
  const [focus, setFocus] = useState<number | null>(null);
  const focusRef = useRef<number | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = (index: number, autoHide: boolean) => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    // One tick per habit reached — the ref, not a state updater, so it never doubles.
    if (focusRef.current !== index) playFeel('tap');
    focusRef.current = index;
    setFocus(index);
    if (autoHide) hideTimer.current = setTimeout(hide, CALLOUT_HIDE_MS);
  };
  function hide() {
    focusRef.current = null;
    setFocus(null);
  }
  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    []
  );

  const nearest = (x: number) => {
    let best = 0;
    points.forEach((p, i) => {
      const bestPoint = points[best];
      if (bestPoint && Math.abs(p.x - x) < Math.abs(bestPoint.x - x)) best = i;
    });
    return best;
  };

  const scrub = Gesture.Pan()
    .runOnJS(true)
    // A day without a plan has no markers: nothing to reach, nothing to tick.
    .enabled(points.length > 0)
    .activeOffsetX([-8, 8])
    .failOffsetY([-12, 12])
    .onBegin(e => show(nearest(e.x), false))
    .onUpdate(e => show(nearest(e.x), false))
    .onFinalize(() => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(hide, CALLOUT_HIDE_MS);
    });

  const focused = focus !== null ? points[focus] : undefined;
  const label = focus !== null ? labels[focus] : undefined;

  return (
    <>
      <GestureDetector gesture={scrub}>
        <View style={[StyleSheet.absoluteFill, { width, height }]}>
          {points.map((p, i) => (
            <Pressable
              key={p.frac}
              onPress={() => show(i, true)}
              accessibilityRole="button"
              accessibilityLabel={
                labels[i] ? `${labels[i]?.name}, ${labels[i]?.status}` : undefined
              }
              hitSlop={6}
              style={[styles.markerHit, { left: p.x - 20, top: p.y - 20 }]}
            />
          ))}
        </View>
      </GestureDetector>
      {children}
      {focused && label && (
        <ArcCallout
          key={focus}
          x={focused.x}
          y={focused.y}
          width={width}
          label={label}
        />
      )}
    </>
  );
}

function ArcCallout({
  x,
  y,
  width,
  label,
}: {
  x: number;
  y: number;
  width: number;
  label: { name: string; done: boolean; status: string };
}) {
  const { c } = useDesign();
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withSpring(1, { damping: 15, stiffness: 320, mass: 0.6 });
  }, [p]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, p.value),
    transform: [
      { translateY: (1 - p.value) * 6 },
      { scale: 0.88 + 0.12 * p.value },
    ],
  }));
  // Kept inside the arc's width so it never runs off the card.
  const left = Math.min(
    Math.max(x - CALLOUT_WIDTH / 2, -8),
    width - CALLOUT_WIDTH + 8
  );
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.callout,
        { left, top: y - 62, backgroundColor: c.text, boxShadow: c.shadow },
        style,
      ]}
    >
      <Ionicons
        name={label.done ? 'checkmark-circle' : 'ellipse-outline'}
        size={15}
        color={label.done ? c.success : c.canvas}
        style={{ marginRight: 6 }}
      />
      <View style={{ flexShrink: 1 }}>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
          style={[
            typeStyle('caption', c.canvas),
            { fontFamily: fonts.semibold },
          ]}
        >
          {label.name}
        </Text>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
          style={[typeStyle('caption', c.canvas), { opacity: 0.75 }]}
        >
          {label.status}
        </Text>
      </View>
    </Animated.View>
  );
}

/**
 * One habit's place on the day. Pure derivation from the sun's position — no
 * state: it lights up once the sun reaches it and swells briefly while the sun
 * passes, in both directions (unchecking dims it again).
 */
function ArcMarker({
  x,
  y,
  frac,
  count,
  sun,
  draw,
  faint,
}: {
  x: number;
  y: number;
  frac: number;
  count: number;
  sun: SharedValue<number>;
  draw: SharedValue<number>;
  faint: string;
}) {
  const shown = useDerivedValue(() =>
    Math.min(1, Math.max(0, (draw.value - frac + 0.05) * 6))
  );
  const idleOpacity = useDerivedValue(() => 0.55 * shown.value);
  const lit = useDerivedValue(() =>
    Math.min(1, Math.max(0, (sun.value - frac) * count * 6 + 1))
  );
  const r = useDerivedValue(
    () => 2.6 + 2.6 * Math.max(0, 1 - Math.abs(sun.value - frac) * count * 3)
  );
  return (
    <Group>
      <Circle cx={x} cy={y} r={2.6} color={faint} opacity={idleOpacity} />
      <Circle cx={x} cy={y} r={r} color={fixed.white} opacity={lit} />
    </Group>
  );
}

/** The day arc in miniature, for the compact header — driven by the same sun value. */
export function MiniArc({
  sun,
  sunColor,
}: {
  sun: SharedValue<number>;
  sunColor: string;
}) {
  const { c } = useDesign();
  const width = 46;
  const arcRadius = 17;
  const sunRadius = 4.5;
  const cx = width / 2;
  const cy = arcRadius + 6;
  // Down to the lower edge of a sun that stands on the horizon, or it is cut off there.
  const height = Math.ceil(cy + sunRadius);

  const arc = useMemo(() => {
    const path = Skia.Path.Make();
    path.addArc(
      Skia.XYWHRect(
        cx - arcRadius,
        cy - arcRadius,
        arcRadius * 2,
        arcRadius * 2
      ),
      180,
      180
    );
    return path;
  }, [cx, cy]);
  const sunX = useDerivedValue(
    () => cx + arcRadius * Math.cos(Math.PI + Math.PI * sun.value)
  );
  const sunY = useDerivedValue(
    () => cy + arcRadius * Math.sin(Math.PI + Math.PI * sun.value)
  );

  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Path
        path={arc}
        style="stroke"
        strokeWidth={4}
        strokeCap="round"
        color={c.track}
      />
      <Path
        path={arc}
        style="stroke"
        strokeWidth={4}
        strokeCap="round"
        start={0}
        end={sun}
      >
        <SkiaLinearGradient
          start={vec(cx - arcRadius, 0)}
          end={vec(cx + arcRadius, 0)}
          colors={[...c.arcGradient]}
        />
      </Path>
      <Circle cx={sunX} cy={sunY} r={sunRadius} color={sunColor} />
    </Canvas>
  );
}

// ---------------------------------------------------------------------------
// CheckButton — springs in, with a haptic; the fill and tick only scale/fade
// ---------------------------------------------------------------------------

export function CheckButton({
  done,
  onToggle,
  isBusy,
  label,
  tone = 'success',
}: {
  done: boolean;
  onToggle: () => void;
  /** The last check is still being written: a tap would be refused, so it must not feel taken. */
  isBusy?: () => boolean;
  label: string;
  /** Gold for a bonus check (a day that is not on the plan). */
  tone?: 'success' | 'reward';
}) {
  const { c } = useDesign();
  // React Native's own driver, not Reanimated: on iOS a React render landing in the
  // middle of a Reanimated animation puts the older value back for one frame, and a
  // tick always brings renders with it — the filling circle blinked (2026-12-24).
  const p = useRef(new RNAnimated.Value(done ? 1 : 0)).current;
  const reducedMotion = useReducedMotion();
  // Fading out it keeps the colour it had: an un-ticked make-up is a plain bonus
  // again, and its green check flashed gold on the way out (Petr 2026-12-24).
  const [litTone, setLitTone] = useState(tone);
  if (done && litTone !== tone) setLitTone(tone);

  useEffect(() => {
    if (reducedMotion) return;
    // In with a bounce, out without one: the rebound below zero lit the empty ring
    // once more, faintly, after every un-tick.
    RNAnimated.spring(p, {
      toValue: done ? 1 : 0,
      ...motion.checkSpring,
      overshootClamping: !done,
      useNativeDriver: true,
    }).start();
  }, [done, p, reducedMotion]);

  const moving = useMemo(() => {
    const opacity = p.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' });
    return {
      fillStyle: {
        opacity,
        transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }],
      },
      tickStyle: { opacity, transform: [{ scale: p }] },
    };
  }, [p]);
  // Without motion the check stands in the render that brings it, not in an effect after it.
  const still = { opacity: done ? 1 : 0 };
  const { fillStyle, tickStyle } = reducedMotion ? { fillStyle: still, tickStyle: still } : moving;

  return (
    <PressableScale
      feel={null}
      pressScale={0.9}
      onPress={() => {
        if (isBusy?.()) return;
        playFeel(done ? 'uncheck' : 'check');
        onToggle();
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={label}
      style={styles.checkHit}
    >
      <View style={[styles.checkRing, { borderColor: c.textFaint }]}>
        <RNAnimated.View
          style={[
            styles.checkFill,
            { backgroundColor: litTone === 'reward' ? c.reward : c.success },
            fillStyle,
          ]}
        />
        <RNAnimated.View style={tickStyle}>
          <Ionicons name="checkmark" size={19} color={fixed.white} />
        </RNAnimated.View>
      </View>
    </PressableScale>
  );
}

// ---------------------------------------------------------------------------
// Small pieces
// ---------------------------------------------------------------------------

export type ChipTone = 'primary' | 'reward' | 'flame' | 'success';

export function chipColors(c: Palette, tone: ChipTone) {
  return {
    bg: {
      primary: c.primarySoft,
      reward: c.rewardSoft,
      flame: c.flameSoft,
      success: c.successSoft,
    }[tone],
    fg: {
      primary: c.primary,
      reward: c.rewardText,
      flame: c.flame,
      success: c.successText,
    }[tone],
  };
}

export function Chip({
  icon,
  label,
  tone,
  fit,
  children,
}: {
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  label?: string;
  tone: ChipTone;
  /** Beside something else in a narrow row: the label shrinks a little, its neighbour stays in. */
  fit?: boolean;
  /** Custom content instead of `label` (e.g. a counting number). */
  children?: ReactNode;
}) {
  const { c } = useDesign();
  const { bg, fg } = chipColors(c, tone);
  return (
    <View style={[styles.chip, { backgroundColor: bg }, fit && styles.chipFit]}>
      {icon && (
        <Ionicons name={icon} size={14} color={fg} style={{ marginRight: 6 }} />
      )}
      {children ?? (
        <Text
          maxFontSizeMultiplier={1.4}
          {...(fit ? { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.75 } : null)}
          style={[typeStyle('caption', fg), { fontFamily: fonts.semibold }, fit && styles.chipFit]}
        >
          {label}
        </Text>
      )}
    </View>
  );
}

export function IconBadge({
  icon,
  color,
  size = 40,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.sm,
        // The habit colour at ~13 % behind its own icon.
        backgroundColor: withAlpha(color, 0.13),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={icon} size={size * 0.5} color={color} />
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const { c } = useDesign();
  return (
    <View
      style={[
        {
          height: StyleSheet.hairlineWidth,
          backgroundColor: c.border,
          alignSelf: 'stretch',
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  /** TextProbe: out of the way, wide enough never to wrap. */
  textProbe: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 4000,
    opacity: 0,
  },
  markerHit: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: radius.pill,
  },
  callout: {
    position: 'absolute',
    width: CALLOUT_WIDTH,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.sm,
  },
  burst: {
    position: 'absolute',
    width: BURST_SIZE,
    height: BURST_SIZE,
  },
  checkHit: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkRing: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkFill: {
    position: 'absolute',
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    borderRadius: radius.pill,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  chipFit: { flexShrink: 1 },
});
