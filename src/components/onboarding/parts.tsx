/**
 * The pieces every onboarding step is built from (E21, Design Lab 1:1): "Your
 * first day" slots, tiles, inputs on the sky and the frame of a task step.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect, useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated as RNAnimated,
  NativeScrollEvent,
  ScrollView,
  type StyleProp,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PressableScale, typeStyle, useFieldReveal, useKeyboardLift } from '@/src/components/ui';
import { DOWN_SLOWER } from '@/src/components/ui/keyboardPlace';
import { TOUCH_TRAVEL } from '@/src/components/ui/touchTravel';
import { fonts, radius, space } from '@/src/design/tokens';
import type { IoniconName } from '@/src/constants/habitIcons';
import { useI18n } from '@/src/hooks/useI18n';
import { CARD_AIR, pageStop, SUN_CLEAR } from './pageStop';
import {
  COMPACT_DISPLAY,
  GLASS,
  GLASS_LINE,
  NIGHT_INK,
  ONB_MAX_CONTENT_WIDTH,
  SKY_BUTTON_HEIGHT,
  SkyButton,
  SkyEdge,
  StepIn,
  sunOver,
  topEdgeShown,
  useKeyboardTop,
  WHITE_MUTED,
  skyStyles,
} from './sky';

/** What this run made so far — the slots fill with the user's OWN things. */
export interface DayState {
  habit: { icon: IoniconName; color: string } | null;
  goal: { icon: IoniconName; color: string } | null;
  gratitude: boolean;
}

/** Index of the slot the user is on: 1 habit, 2 goal, 3 gratitude. */
export type DaySlot = 1 | 2 | 3;

/**
 * "Your first day": the start is already earned on "Let's go" (endowed progress),
 * the rest fill with the user's own habit, goal and gratitude; the last one is the first
 * tick, on the Habits tab. Honest about what is left, worth finishing.
 */
export function DaySlots({ day, current }: { day: DayState; current: DaySlot }) {
  const { t } = useI18n();
  const slots: { label: string; filled: { icon: IoniconName; color: string } | null; fallback: IoniconName }[] = [
    { label: t('onboarding.slots.start'), filled: { icon: 'sunny', color: '#E8A020' }, fallback: 'sunny' },
    { label: t('onboarding.slots.habit'), filled: day.habit, fallback: 'repeat' },
    { label: t('onboarding.slots.goal'), filled: day.goal, fallback: 'flag' },
    {
      label: t('onboarding.slots.gratitude'),
      filled: day.gratitude ? { icon: 'heart', color: '#E0558E' } : null,
      fallback: 'heart',
    },
    {
      label: t('onboarding.slots.check'),
      filled: null,
      fallback: 'checkmark',
    },
  ];
  return (
    <View
      style={styles.slots}
      accessibilityRole="progressbar"
      accessibilityLabel={t('onboarding.progressA11y', { current: current + 1, total: slots.length })}
    >
      {slots.map((slot, i) => (
        <View key={i} style={styles.slot}>
          <SlotMark
            icon={slot.filled?.icon ?? slot.fallback}
            color={slot.filled?.color ?? null}
            active={i === current}
            arrive={i === current - 1}
          />
          <Text
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
            style={[
              typeStyle('caption', slot.filled || i === current ? '#FFFFFF' : WHITE_MUTED),
              { fontSize: 10, marginTop: 4 },
            ]}
          >
            {slot.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

function SlotMark({
  icon,
  color,
  active,
  arrive,
}: {
  icon: IoniconName;
  color: string | null;
  active: boolean;
  /** Filled by the step just finished: it lands as this screen appears. */
  arrive: boolean;
}) {
  const landing = arrive && color !== null;
  const reducedMotion = useReducedMotion();
  const pop = useRef(new RNAnimated.Value(landing ? 0.4 : 1)).current;
  useEffect(() => {
    if (!landing) return;
    if (reducedMotion) {
      pop.setValue(1);
      return;
    }
    RNAnimated.spring(pop, { toValue: 1, damping: 9, stiffness: 220, useNativeDriver: true }).start();
  }, [landing, pop, reducedMotion]);
  return (
    <RNAnimated.View
      style={[
        styles.slotMark,
        color
          ? { backgroundColor: color, borderColor: color }
          : active
            ? { borderColor: '#FFFFFF' }
            : { borderColor: GLASS_LINE, borderStyle: 'dashed' },
        { transform: [{ scale: pop }] },
      ]}
    >
      <Ionicons name={icon} size={16} color={color || active ? '#FFFFFF' : WHITE_MUTED} />
    </RNAnimated.View>
  );
}

/** A preset tile: one tap fills the step, everything stays editable below. */
export function Tile({
  label,
  detail,
  icon,
  color,
  selected,
  onPress,
}: {
  label: string;
  detail?: string;
  icon: IoniconName;
  color: string;
  selected: boolean;
  onPress: () => void;
}) {
  // "Something else" has a white icon: on the chosen, white tile it turns dark.
  const tint = selected && color === '#FFFFFF' ? NIGHT_INK : color;
  const compact = useWindowDimensions().height < COMPACT_DISPLAY;
  // The page may move for the chosen tile's card, but never past the tile.
  const hold = useContext(HoldContext);
  const top = useRef(0);
  useEffect(() => {
    if (selected) hold(top.current);
  }, [selected, hold]);
  return (
    <PressableScale
      feel="press"
      pressScale={0.95}
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      onLayout={e => {
        top.current = e.nativeEvent.layout.y;
        if (selected) hold(top.current);
      }}
      style={[styles.tile, compact && styles.tileCompact, selected && styles.tileOn]}
    >
      <View style={[styles.tileIcon, { backgroundColor: `${tint}33` }]}>
        <Ionicons name={icon} size={20} color={tint} />
      </View>
      <View style={{ flex: 1, marginLeft: space.sm }}>
        <Text
          maxFontSizeMultiplier={1.3}
          numberOfLines={2}
          style={[typeStyle('label', selected ? NIGHT_INK : '#FFFFFF'), { fontFamily: fonts.semibold }]}
        >
          {label}
        </Text>
        {detail ? (
          <Text
            maxFontSizeMultiplier={1.3}
            numberOfLines={1}
            style={[typeStyle('caption', selected ? NIGHT_INK : WHITE_MUTED), { fontSize: 11 }]}
          >
            {detail}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

/** While somebody works in the card, the tiles over it are put away. */
const FoldContext = createContext(false);
/**
 * The card moves up as fast as the keyboard, and on the very curve of the button on it
 * (useKeyboardLift): a card that set off slowly was run over by the button on its way.
 */
const FOLD_MS = 250;
/** Back down it is as slow as that button, or it runs into it from above. */
const UNFOLD_MS = FOLD_MS * DOWN_SLOWER;
const glide = (ms = FOLD_MS) => LinearTransition.duration(ms).easing(Easing.out(Easing.cubic));
const TILES_OUT_MS = 120;
/** They come back once the card has moved off their place: its glass would show them through. */
const TILES_WAIT_MS = 150 * DOWN_SLOWER;
const TILES_IN_MS = 200;

/** Something of a step that leaves while somebody works in the card. */
function Leaves({
  away,
  style,
  children,
}: {
  away: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  // With the step it comes by itself (StepIn); back from a fold it fades in.
  const wasAway = useRef(false);
  useEffect(() => {
    if (away) wasAway.current = true;
  }, [away]);
  if (away) return null;
  return (
    <Animated.View
      {...(wasAway.current
        ? { entering: FadeIn.duration(TILES_IN_MS).delay(TILES_WAIT_MS) }
        : null)}
      exiting={FadeOut.duration(TILES_OUT_MS)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

/**
 * The tiles of a step. Once somebody types in the card or makes it their own, they leave and
 * the card stands right under the question; with them the page had to scroll, and the chosen
 * white tile was smeared grey under the edge.
 */
export function TileGrid({ children }: { children: React.ReactNode }) {
  return (
    <Leaves away={useContext(FoldContext)} style={styles.grid}>
      {children}
    </Leaves>
  );
}

/** The card of the chosen tile: it moves when the tiles leave, and its frame grows with it. */
export function ChoiceCard({ children }: { children: React.ReactNode }) {
  const ms = useContext(FoldContext) ? FOLD_MS : UNFOLD_MS;
  return (
    <Animated.View layout={glide(ms)}>
      <StepIn>
        <Animated.View layout={glide(ms)} style={styles.card}>
          {children}
        </Animated.View>
      </StepIn>
    </Animated.View>
  );
}

/** More of the card: its frame opens over it, and closes over it as it fades. */
export function CardMore({ children }: { children: React.ReactNode }) {
  return (
    <Animated.View exiting={FadeOut.duration(TILES_OUT_MS)}>
      <StepIn>{children}</StepIn>
    </Animated.View>
  );
}

/** The card of a chosen tile is laid out by then… */
const CARD_OPENS_MS = 80;
/** …and on a slow phone by then. Later the page belongs to the finger. */
const CARD_LATE_MS = 600;
/** Under a field in the card: its last row ends with the card's padding and line… */
const END_OF_CARD = space.md + 1;
/** …and under a row there is one more. */
const REST_OF_CARD = space.sm + 48 + END_OF_CARD;
/**
 * The sun's gold. A hair apart on purpose: iOS uses the native field of the step before again.
 * For many lines React Native builds it anew, but colours it only if the colour has changed:
 * with the same one the caret of the gratitude stayed blue.
 */
const CARET = { line: '#F6C350', lines: '#F6C351' } as const;
type Reveal = Pick<ReturnType<typeof useFieldReveal>, 'reveal' | 'grown'>;
const RevealContext = createContext<Reveal>({ reveal: () => undefined, grown: () => undefined });
/** The chosen tile tells the page where it stands among the others. */
const HoldContext = createContext<(top: number) => void>(() => undefined);

/**
 * A text field on the sky. Focused, it scrolls itself above the button on the keyboard;
 * a field that grows with its words does so with every new line.
 */
export function SkyInput({
  last = false,
  ...props
}: React.ComponentProps<typeof TextInput> & {
  /** In the card's last row: nothing follows that would have to come up with it. */
  last?: boolean;
}) {
  const { reveal, grown } = useContext(RevealContext);
  const ref = useRef<TextInput>(null);
  // A one-line field stands in a card: what follows in the card comes up with it.
  const under = props.multiline ? 0 : last ? END_OF_CARD : REST_OF_CARD;
  return (
    <TextInput
      ref={ref}
      onFocus={() => reveal(ref.current, under)}
      onContentSizeChange={() => {
        if (props.multiline) grown(ref.current, under);
      }}
      placeholderTextColor="rgba(255, 255, 255, 0.5)"
      // The sky is a night one in both modes of the app.
      keyboardAppearance="dark"
      selectionColor={props.multiline ? CARET.lines : CARET.line}
      maxFontSizeMultiplier={1.4}
      {...props}
      style={[
        typeStyle('bodyStrong', '#FFFFFF'),
        // With a line height of its own iOS sets a single line too low in its field.
        !props.multiline && styles.oneLine,
        styles.input,
        props.style,
      ]}
    />
  );
}

export function SkyLabel({ text, first = false }: { text: string; first?: boolean }) {
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      style={[typeStyle('overline', WHITE_MUTED), styles.skyLabel, first && styles.skyLabelFirst]}
    >
      {text}
    </Text>
  );
}

/** A display this low (iPhone SE) has no room to spare once a card has opened. */
const LOW_DISPLAY = 700;
/** Text this much larger than usual: then not even the hint fits there. */
const LARGE_TEXT = 1.1;
/** The first line's letters begin this far under the top of its line. */
const OVER_LETTERS = 8;

/** The frame of a task step: slots + Skip, a scrollable body, the button on the hill. */
export function TaskFrame({
  title,
  subtitle,
  aside,
  day,
  current,
  cta,
  ctaEnabled,
  onCta,
  onSkip,
  picked = null,
  card = false,
  more = false,
  problem = null,
  children,
}: {
  title: string;
  subtitle: string;
  /** A quiet action that belongs to the heading: it stands at the end of the subtitle's row. */
  aside?: React.ReactNode;
  day: DayState;
  current: 1 | 2 | 3;
  cta: string;
  ctaEnabled: boolean;
  onCta: () => void;
  onSkip: () => void;
  /** The chosen tile: its card opens under the tiles and the page makes sure it is seen. */
  picked?: string | null;
  /** Any tile is chosen, an own thing too: a card stands under them. */
  card?: boolean;
  /** More has opened in the card (its colours and days): the page goes on to its end. */
  more?: boolean;
  /** A save failed: one quiet line above the button (what was typed stays). */
  problem?: string | null;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const rootRef = useRef<View>(null);
  const pageRef = useRef<View>(null);
  const { lift } = useKeyboardLift(rootRef, insets.bottom);
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(0);
  const y = useRef(new RNAnimated.Value(0)).current;
  const onScroll = useRef(
    RNAnimated.event<NativeScrollEvent>([{ nativeEvent: { contentOffset: { y } } }], {
      useNativeDriver: true,
      listener: e => {
        scrollY.current = e.nativeEvent.contentOffset.y;
      },
    })
  ).current;
  const { height, fontScale } = useWindowDimensions();
  const headRoom = height < COMPACT_DISPLAY ? space.sm : space.lg;
  const sunRoom = sunOver(current, height) + SUN_CLEAR;
  const [headerHeight, setHeaderHeight] = useState(0);
  const footerHeight = useRef(0);
  const still = useReducedMotion();
  const typing = useKeyboardTop() !== null;
  // Without a card nothing folds: the keyboard of the step before may still be leaving.
  const folded = more || (card && typing);

  // --- The field being typed in stays above the button riding on the keyboard -----------
  const { reveal, grown, lookAgain, covered } = useFieldReveal({
    rootRef: pageRef,
    scrollRef,
    scrollY,
    bar: () => footerHeight.current - sunRoom - insets.bottom,
    air: SKY_BUTTON_HEIGHT + space.md,
    // The tiles leave as the keyboard comes, and are back as it goes.
    moves: current !== 3,
  });
  const fields = useMemo(() => ({ reveal, grown }), [reveal, grown]);

  // --- What a choice has opened is seen, and the choice with it (pageStop.ts) -----------
  /** Measured: the part seen, the page with its padding, its things, where the tiles begin. */
  const seen = useRef(0);
  const whole = useRef(0);
  const things = useRef(0);
  const tiles = useRef(0);
  const chosen = useRef(0);
  const hold = useCallback((top: number) => {
    chosen.current = top;
  }, []);
  /** More room under the card, where the tiles could not get to the top without it. */
  const [room, setRoom] = useState(0);
  const lookUntil = useRef(0);
  const wentTo = useRef<number | null>(null);
  const goTo = (to: number) => {
    if (to === wentTo.current) return;
    wentTo.current = to;
    scrollRef.current?.scrollTo({ y: to, animated: !still });
  };
  const showOpened = () => {
    if (Date.now() > lookUntil.current) return;
    const hidden = headRoom + things.current + CARD_AIR - seen.current;
    const first = headRoom + tiles.current + TILES_GAP;
    const to = pageStop({
      hidden,
      headAir: headRoom + OVER_LETTERS,
      tiles: first,
      chosen: more ? Infinity : first + chosen.current,
    });
    if (to === null) {
      // It stands still; only a page that has got shorter must not stay beyond its end.
      if (scrollY.current > Math.max(0, hidden) + 1) goTo(Math.max(0, hidden));
    } else {
      // The room first. Its size comes back here, then the page goes. It is what this look
      // needs, also when that is less: the first may come before the tiles are in their place.
      setRoom(Math.max(0, Math.ceil(to - hidden)));
      if (to <= whole.current - seen.current + 1) goTo(to);
    }
  };
  const opened = useRef(showOpened);
  opened.current = showOpened;
  const wasFolded = useRef(false);
  useEffect(() => {
    const unfolded = wasFolded.current && !folded;
    wasFolded.current = folded;
    if (folded && !more) {
      // Somebody types: the card goes right under the question. Where even that is too low,
      // its field finds the rest, but only once the page stands: on the way there it seems
      // high enough.
      lookUntil.current = 0;
      if (scrollY.current > 0) {
        scrollRef.current?.scrollTo({ y: 0, animated: !still });
        lookAgain();
      }
      return undefined;
    }
    // An own thing brings the keyboard; before that there is nothing to look for.
    if (picked === null && !more && !unfolded) return undefined;
    lookUntil.current = Date.now() + CARD_LATE_MS;
    wentTo.current = null;
    const id = setTimeout(() => opened.current(), CARD_OPENS_MS);
    return () => clearTimeout(id);
  }, [picked, more, folded, still, lookAgain]);

  const low = height < LOW_DISPLAY;
  // With a card there is room for one line of the question, and with that one the page need not
  // move at all: it had left for the card, come back for the keyboard and left again.
  const tight = low && card;
  // With large text the question itself needs the hint's room. Only where the field comes with
  // its keyboard: over the goal's tiles the keyboard of the habit may still be leaving.
  const hint = current === 3 && low && typing && fontScale > LARGE_TEXT ? null : (
    <Text
      maxFontSizeMultiplier={1.3}
      style={[typeStyle('body', WHITE_MUTED), { marginTop: space.xs }]}
    >
      {subtitle}
    </Text>
  );
  return (
    <View ref={rootRef} style={{ flex: 1 }} collapsable={false}>
      <View
        onLayout={e => setHeaderHeight(e.nativeEvent.layout.height)}
        style={[skyStyles.frameTop, { paddingTop: insets.top + space.sm }]}
      >
        <View style={styles.skipRow}>
          <Text maxFontSizeMultiplier={1.2} style={[typeStyle('overline', WHITE_MUTED), { flex: 1 }]}>
            {t('onboarding.day')}
          </Text>
          <PressableScale onPress={onSkip} accessibilityLabel={t('onboarding.skip')} style={styles.skip}>
            <Text maxFontSizeMultiplier={1.3} style={typeStyle('label', WHITE_MUTED)}>
              {t('onboarding.skip')}
            </Text>
          </PressableScale>
        </View>
        <DaySlots day={day} current={current} />
      </View>
      <View ref={pageRef} style={{ flex: 1 }} collapsable={false}>
        <RNAnimated.ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          onScrollBeginDrag={() => {
            // From now on the page belongs to the finger.
            lookUntil.current = 0;
          }}
          onLayout={e => {
            seen.current = e.nativeEvent.layout.height;
          }}
          onContentSizeChange={(_w, h) => {
            whole.current = h;
            opened.current();
          }}
          contentContainerStyle={[
            skyStyles.column,
            {
              paddingTop: headRoom,
              paddingBottom: CARD_AIR + room + covered,
            },
          ]}
        >
          <RevealContext.Provider value={fields}>
            <HoldContext.Provider value={hold}>
              <StepIn>
                <View
                  onLayout={e => {
                    things.current = e.nativeEvent.layout.height;
                    opened.current();
                  }}
                >
                  <LayoutAnimationConfig skipExiting>
                    <Leaves away={tight}>
                      <Text
                        accessibilityRole="header"
                        maxFontSizeMultiplier={1.3}
                        style={[typeStyle('display', '#FFFFFF'), skyStyles.heading]}
                      >
                        {title}
                      </Text>
                      {aside ? (
                        <View style={styles.hintRow}>
                          {hint}
                          {aside}
                        </View>
                      ) : (
                        hint
                      )}
                    </Leaves>
                    <Leaves away={!tight}>
                      <Text
                        accessibilityRole="header"
                        maxFontSizeMultiplier={1.1}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.75}
                        style={typeStyle('title', '#FFFFFF')}
                      >
                        {title}
                      </Text>
                    </Leaves>
                  </LayoutAnimationConfig>
                  <Animated.View
                    onLayout={e => {
                      tiles.current = e.nativeEvent.layout.y;
                      opened.current();
                    }}
                    // The question gets shorter over them: they glide up, not jump.
                    {...(low ? { layout: glide() } : null)}
                  >
                    <FoldContext.Provider value={folded}>
                      {/* The next step is there at once: nothing of this one fades over it. */}
                      <LayoutAnimationConfig skipExiting>{children}</LayoutAnimationConfig>
                    </FoldContext.Provider>
                  </Animated.View>
                </View>
              </StepIn>
            </HoldContext.Provider>
          </RevealContext.Provider>
        </RNAnimated.ScrollView>
        {/* It melts only once letters pass the edge: the air over them needs no veil. */}
        <SkyEdge
          stage={current}
          side="top"
          at={headerHeight}
          shown={topEdgeShown(y, headRoom + OVER_LETTERS)}
        />
      </View>
      <LiftedFooter
        lift={lift}
        sunRoom={sunRoom}
        bottom={insets.bottom}
        onHeight={height => {
          footerHeight.current = height;
        }}
      >
        {problem ? (
          <Text
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={1.3}
            style={[typeStyle('caption', '#FFFFFF'), styles.problem]}
          >
            {problem}
          </Text>
        ) : null}
        <SkyButton label={cta} enabled={ctaEnabled} onPress={onCta} />
      </LiftedFooter>
    </View>
  );
}

function LiftedFooter({
  lift,
  sunRoom,
  bottom,
  onHeight,
  children,
}: {
  lift: ReturnType<typeof useKeyboardLift>['lift'];
  /** Kept free above the button: the sun comes up in it. */
  sunRoom: number;
  bottom: number;
  onHeight: (height: number) => void;
  children: React.ReactNode;
}) {
  // Rides on top of the keyboard, so the button never disappears (lesson 43).
  const style = useAnimatedStyle(() => ({ ...TOUCH_TRAVEL, transform: [{ translateY: -lift.value }] }));
  return (
    <Animated.View
      // On the keyboard its empty room lies over the row under the field: a tap goes through.
      pointerEvents="box-none"
      onLayout={e => onHeight(e.nativeEvent.layout.height)}
      style={[styles.footer, { paddingTop: sunRoom, paddingBottom: bottom + space.md }, style]}
    >
      <View style={styles.footerColumn}>{children}</View>
    </Animated.View>
  );
}

/** Between the words and the first tiles. */
const TILES_GAP = space.lg;
/** Around everything in the card; a row that scrolls runs over it to the card's edge. */
export const CARD_PADDING = space.md;

export const partStyles = StyleSheet.create({
  /** What they have chosen, first of all by its picture. */
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewInput: {
    flex: 1,
    marginLeft: space.md,
  },
  /** A quiet row with an icon: "Make it yours". */
  quietAction: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: 40,
  },
});

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    marginTop: TILES_GAP,
  },
  /** Without the tiles it stands where they began. */
  card: {
    marginTop: TILES_GAP,
    padding: CARD_PADDING,
    borderRadius: radius.md + 4,
    borderWidth: 1,
    backgroundColor: GLASS,
    borderColor: GLASS_LINE,
    gap: space.sm,
    // Its frame grows and shrinks (ChoiceCard): nothing hangs out of it meanwhile.
    overflow: 'hidden',
  },
  slots: {
    flexDirection: 'row',
    marginTop: space.xs,
  },
  slot: {
    flex: 1,
    alignItems: 'center',
  },
  slotMark: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    flexGrow: 1,
    flexBasis: '47%',
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    padding: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    backgroundColor: GLASS,
    borderColor: GLASS_LINE,
  },
  tileCompact: {
    minHeight: 52,
    paddingVertical: 6,
  },
  tileOn: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  tileIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Larger text: the action goes under the hint instead of squeezing it. */
  hintRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: space.md,
  },
  oneLine: {
    lineHeight: undefined,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: space.md,
    paddingVertical: 0,
    borderRadius: radius.sm,
    backgroundColor: GLASS,
  },
  skyLabel: {
    marginTop: space.md,
    marginBottom: space.sm,
  },
  /** The row over it has room of its own under its words. */
  skyLabelFirst: {
    marginTop: -space.sm,
  },
  skipRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  skip: {
    minHeight: 44,
    paddingLeft: space.lg,
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: space.xl,
  },
  problem: {
    textAlign: 'center',
    marginBottom: space.sm,
  },
  footerColumn: {
    width: '100%',
    maxWidth: ONB_MAX_CONTENT_WIDTH,
    alignSelf: 'center',
  },
});
