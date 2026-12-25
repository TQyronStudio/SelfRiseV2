/**
 * The pieces every onboarding step is built from (E21, Design Lab 1:1): "Your
 * first day" slots, tiles, inputs on the sky and the frame of a task step.
 */
import React, { createContext, useContext, useEffect, useRef } from 'react';
import {
  Animated as RNAnimated,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PressableScale, typeStyle, useKeyboardLift } from '@/src/components/ui';
import { TOUCH_TRAVEL } from '@/src/components/ui/touchTravel';
import { fonts, radius, space } from '@/src/design/tokens';
import type { IoniconName } from '@/src/constants/habitIcons';
import { useI18n } from '@/src/hooks/useI18n';
import {
  FOOTER_BAND,
  GLASS,
  GLASS_LINE,
  HILL_TOP,
  NIGHT_INK,
  ONB_MAX_CONTENT_WIDTH,
  SKY_BUTTON_HEIGHT,
  SkyButton,
  StepIn,
  WHITE_MUTED,
  skyStyles,
} from './sky';

/** What this run made so far — the slots fill with the user's OWN things. */
export interface DayState {
  habit: { icon: IoniconName; color: string } | null;
  goal: { icon: IoniconName; color: string } | null;
  gratitude: boolean;
  checked: boolean;
}

/** Index of the slot the user is on: 1 habit, 2 goal, 3 gratitude, 4 the tick / ending. */
export type DaySlot = 1 | 2 | 3 | 4;

/**
 * "Your first day": the start is already earned on "Let's go" (endowed progress),
 * the rest fill with the user's own habit, goal, gratitude and tick. Honest about
 * what is left, worth finishing.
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
      filled: day.checked ? { icon: 'checkmark', color: '#1E9E5A' } : null,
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
  return (
    <PressableScale
      feel="press"
      pressScale={0.95}
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.tile, selected && styles.tileOn]}
    >
      <View style={[styles.tileIcon, { backgroundColor: `${color}33` }]}>
        <Ionicons name={icon} size={20} color={color} />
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

const RevealContext = createContext<(node: TextInput | null) => void>(() => undefined);

/** A text field on the sky. Focused, it scrolls itself above the button on the keyboard. */
export function SkyInput(props: React.ComponentProps<typeof TextInput>) {
  const reveal = useContext(RevealContext);
  const ref = useRef<TextInput>(null);
  return (
    <TextInput
      ref={ref}
      onFocus={() => reveal(ref.current)}
      placeholderTextColor="rgba(255, 255, 255, 0.5)"
      selectionColor="#F6C350"
      maxFontSizeMultiplier={1.4}
      {...props}
      style={[typeStyle('bodyStrong', '#FFFFFF'), styles.input, props.style]}
    />
  );
}

export function SkyLabel({ text }: { text: string }) {
  return (
    <Text maxFontSizeMultiplier={1.3} style={[typeStyle('overline', WHITE_MUTED), styles.skyLabel]}>
      {text}
    </Text>
  );
}

/** The frame of a task step: slots + Skip, a scrollable body, the button on the hill. */
export function TaskFrame({
  title,
  subtitle,
  day,
  current,
  cta,
  ctaEnabled,
  onCta,
  onSkip,
  problem = null,
  children,
}: {
  title: string;
  subtitle: string;
  day: DayState;
  current: 1 | 2 | 3;
  cta: string;
  ctaEnabled: boolean;
  onCta: () => void;
  onSkip: () => void;
  /** A save failed: one quiet line above the button (what was typed stays). */
  problem?: string | null;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const rootRef = useRef<View>(null);
  const { lift, keyboardTop } = useKeyboardLift(rootRef, insets.bottom);
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(0);
  const footerHeight = useRef(0);
  // The field being typed in stays above the button riding on the keyboard.
  const reveal = (node: TextInput | null) => {
    setTimeout(() => {
      const top = keyboardTop.current;
      if (top === null || !node) return;
      node.measureInWindow((_x, y, _w, h) => {
        const limit = top - (footerHeight.current - insets.bottom) - space.md;
        if (y + h > limit) {
          scrollRef.current?.scrollTo({ y: scrollY.current + (y + h - limit), animated: true });
        }
      });
    }, 320);
  };
  return (
    <View ref={rootRef} style={{ flex: 1 }} collapsable={false}>
      <View style={[skyStyles.frameTop, { paddingTop: insets.top + space.sm }]}>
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
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={e => {
          scrollY.current = e.nativeEvent.contentOffset.y;
        }}
        contentContainerStyle={[skyStyles.column, { paddingBottom: space.xxl }]}
      >
        <RevealContext.Provider value={reveal}>
          <StepIn>
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={1.3}
              style={[typeStyle('display', '#FFFFFF'), skyStyles.heading]}
            >
              {title}
            </Text>
            <Text
              maxFontSizeMultiplier={1.3}
              style={[typeStyle('body', WHITE_MUTED), { marginTop: space.xs }]}
            >
              {subtitle}
            </Text>
            {children}
          </StepIn>
        </RevealContext.Provider>
      </ScrollView>
      <LiftedFooter
        lift={lift}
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
  bottom,
  onHeight,
  children,
}: {
  lift: ReturnType<typeof useKeyboardLift>['lift'];
  bottom: number;
  onHeight: (height: number) => void;
  children: React.ReactNode;
}) {
  // Rides on top of the keyboard, so the button never disappears (lesson 43).
  const style = useAnimatedStyle(() => ({ ...TOUCH_TRAVEL, transform: [{ translateY: -lift.value }] }));
  return (
    <Animated.View
      onLayout={e => onHeight(e.nativeEvent.layout.height)}
      style={[styles.footer, { paddingBottom: bottom + space.md }, style]}
    >
      <View style={styles.footerColumn}>{children}</View>
    </Animated.View>
  );
}

export const partStyles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    marginTop: space.lg,
  },
  preview: {
    marginTop: space.lg,
    padding: space.md,
    borderRadius: radius.md + 4,
    borderWidth: 1,
    backgroundColor: GLASS,
    borderColor: GLASS_LINE,
    gap: space.sm,
  },
  /** A quiet row with an icon: "Make it yours", "Another prompt". */
  quietAction: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: 40,
  },
});

const styles = StyleSheet.create({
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
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    padding: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    backgroundColor: GLASS,
    borderColor: GLASS_LINE,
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
    paddingTop: HILL_TOP + FOOTER_BAND - SKY_BUTTON_HEIGHT,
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
