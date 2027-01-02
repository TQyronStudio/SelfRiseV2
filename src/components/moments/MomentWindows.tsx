/**
 * The remaining celebration windows in the new look (migration E10; from the
 * Design Lab's otherMoments.tsx, goalParts GoalDoneMoment, journalParts
 * MilestoneMoment, and challengeMoments' window parts).
 *
 * Views in the window layer (plan 6.0, layer 4) — no RN <Modal>. Each is still
 * ONE window of ModalQueueContext; the queue's order is unchanged.
 *
 * - NEW CHAPTER: the only level-up with a window, when a tier is entered
 *   (11/21/41/61/81). The trophies of the same action may ride inside (L-8).
 * - JOURNAL STREAK: a window for 7/30/100/365/1000 days (the others are a quiet
 *   note — journal screen), with the living flame; the app's own texts.
 * - MULTIPLIER (harmony): the factor and hours from XP_MULTIPLIERS; no bonus tile.
 * - GOAL DONE and ⭐🔥👑: one window each.
 * A window whose XP was held (goal, streak, bonus entry, trophies) registers its
 * button as the point the XP leaves from as it closes (registerMomentOrigin). Its
 * number is what leaves (windowXp), asked once: as it closes, the books move on.
 */
import React, { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated as RNAnimated,
  BackHandler,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useGoalsData } from '@/src/hooks/useGoalsData';
import { useI18n } from '@/src/hooks/useI18n';
import { fixed, fonts, radius, space, tier as tierTokens, TierId, withAlpha } from '@/src/design/tokens';
import { feel } from '@/src/services/feelService';
import { FeelMoment } from '@/src/constants/feel';
import { XP_MULTIPLIERS } from '@/src/constants/gamification';
import { getHabitIonicon } from '@/src/constants/habitIcons';
import { goalLook } from '@/src/constants/goalLook';
import { registerMomentOrigin } from '@/src/services/xpDisplay/xpOriginRegistry';
import { windowLevel, windowXp } from '@/src/services/xpDisplay/windowXp';
import { HoldKind, Payers } from '@/src/services/xpDisplay/xpLedger';
import { LEVEL_TIERS } from '@/src/services/levels/levelsJourney';
import { rankTitle } from '@/src/services/levels/rankTitle';
import { getJournalStreakMilestoneTexts, getJournalStreakReward } from '@/src/utils/journalStreakMilestones';
import { Achievement } from '@/src/types/gamification';
import { Goal } from '@/src/types/goal';
import { formatGoalAmount } from '@/src/screens/goals/goalsPageLogic';
import { daysBetween, formatDateToString } from '@/src/utils/date';
import { CHAPTER_FEEL_MS, CHAPTER_FLASH_MS, ChapterCrystal } from '@/src/components/crystal/ChapterCrystal';
import { RoadPart } from '@/src/components/crystal/RoadPart';
import { goalMessage } from './goalMessage';
import { GoalRing, useRingClock } from './GoalRing';
import { RING_FEEL_MS, RING_REWARD_MS } from './goalRingLogic';
import { type MomentOpening, useOpened } from './momentOpening';
import {
  along,
  AppText,
  PressableScale,
  RollingNumber,
  type RollMoment,
  SignatureIcon,
  StreakFlame,
  typeStyle,
} from '@/src/components/ui';
import { TOUCH_TRAVEL } from '@/src/components/ui/touchTravel';
import { goalCompletionBlock } from '@/src/services/gamification/goalCompletionGuard';

type AnimatedViewStyle = React.ComponentProps<typeof Animated.View>['style'];

const [GOLD, GOLD_DEEP] = fixed.gold;
const LEAVE_MS = 240;
/** The six small crystals of the road in the new chapter's window. */
const ROAD_GEM = 28;

// ---------------------------------------------------------------------------
// The shared frame
// ---------------------------------------------------------------------------

/**
 * Entrance, exit and the button's point: `close()` registers the button as the
 * point the held XP of `hold` leaves from (`payers`: only what these brought), plays the
 * exit and reports closed — also if the animation is cut short (the queue must move on).
 * `moment` null = the window plays its sound and touch itself, when its picture gets there;
 * `onLeave` tells it to stop (also on Android back).
 */
export function useMomentWindow(
  onClose: () => void,
  announcement: string,
  moment: FeelMoment | null,
  hold?: HoldKind,
  feelAfterMs = 0,
  onLeave?: () => void,
  payers?: Payers
) {
  const p = useSharedValue(0);
  const leaving = useRef(false);
  const closed = useRef(false);
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);
  const landing = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buttonRef = useRef<View>(null);
  useEffect(() => {
    p.value = withSpring(1, { damping: 16, stiffness: 170, mass: 0.9 });
    // It may have let a light arrive first: the keys of a composer opened meanwhile go.
    Keyboard.dismiss();
    AccessibilityInfo.announceForAccessibility(announcement);
    // The feel lands with the picture: a window that grows something first says when.
    if (moment && feelAfterMs > 0) landing.current = setTimeout(() => feel(moment), feelAfterMs);
    else if (moment) feel(moment);
    return () => {
      if (landing.current) clearTimeout(landing.current);
      if (fallback.current) clearTimeout(fallback.current);
    };
    // Once, when the window opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const close = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    // Closed before it landed: no fanfare over a window that is leaving.
    if (landing.current) clearTimeout(landing.current);
    onLeave?.();
    feel('tap');
    const finish = () => {
      if (closed.current) return;
      closed.current = true;
      onClose();
    };
    const go = () => {
      p.value = withTiming(0, { duration: LEAVE_MS }, finished => {
        if (finished) scheduleOnRN(finish);
      });
      fallback.current = setTimeout(finish, LEAVE_MS + 200);
    };
    const node = buttonRef.current;
    if (hold && node) {
      node.measureInWindow((x, y, w, h) => {
        registerMomentOrigin(hold, { x: x + w / 2, y: y + h / 2 }, payers);
        go();
      });
    } else go();
  }, [p, onClose, hold, payers, onLeave]);
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);
  const scrimStyle = useAnimatedStyle(() => ({ opacity: 0.55 * Math.min(1, p.value) }));
  const cardStyle = useAnimatedStyle(() => ({
    ...TOUCH_TRAVEL,
    opacity: Math.min(1, p.value * 1.4),
    transform: [{ translateY: (1 - p.value) * 60 }, { scale: 0.9 + 0.1 * p.value }],
  }));
  return { close, buttonRef, scrimStyle, cardStyle, shown: p };
}

/** The room a window may take: the same air above and below, clear of the clock and the home bar. */
export function useFrameRoom(): { edge: number; room: number } {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const edge = Math.max(insets.top, insets.bottom, space.lg) + space.xs;
  return { edge, room: height - 2 * edge };
}
/** Of that room, what the frame itself takes: its padding, its border and the button. */
const BUTTON_HEIGHT = 52;
/** The button with its own air above. */
export const BUTTON_TAKES = BUTTON_HEIGHT + space.xl;
const FADE = 28;
export const FRAME_TAKES = 2 + space.xxxl + space.xl + BUTTON_HEIGHT + space.xxl;

/**
 * The card of a window. `button` stays in sight whatever the text: with the largest text on a
 * small phone the content is taller than the screen, and then it scrolls above the button
 * (before 2026-12-28 the button ended below the edge, and on iOS the window could not be
 * closed). `overlay` lies over the whole card.
 */
export function Frame({
  scrimStyle,
  cardStyle,
  button,
  overlay,
  children,
}: {
  scrimStyle: AnimatedViewStyle;
  cardStyle: AnimatedViewStyle;
  button: ReactNode;
  overlay?: ReactNode;
  children: ReactNode;
}) {
  const { c } = useDesign();
  const { edge, room } = useFrameRoom();
  // Without the room the fade asks for below: with it, a text that had once been too long
  // would go on scrolling after the crystal above it made way.
  const [content, setContent] = useState(0);
  const scrolls = content > room - FRAME_TAKES + 1;
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: fixed.black }, scrimStyle]} />
      <View style={[styles.center, { paddingVertical: edge }]} pointerEvents="box-none">
        <Animated.View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }, cardStyle]}>
          <ScrollView
            // Everything fits as a rule: then nothing scrolls and no glow is cut off.
            scrollEnabled={scrolls}
            style={[styles.cardScroll, { overflow: scrolls ? 'hidden' : 'visible' }]}
            contentContainerStyle={[styles.cardContent, scrolls && styles.cardContentLong]}
            scrollsToTop={false}
          >
            <View onLayout={e => setContent(e.nativeEvent.layout.height)}>{children}</View>
          </ScrollView>
          <View style={styles.cardButton}>
            {/* There is more: the text fades away under the button instead of being cut. */}
            {scrolls && (
              <LinearGradient
                pointerEvents="none"
                colors={[withAlpha(c.surface, 0), c.surface]}
                style={styles.cardFade}
              />
            )}
            {button}
          </View>
          {overlay}
        </Animated.View>
      </View>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  buttonRef,
}: {
  label: string;
  onPress: () => void;
  buttonRef: React.RefObject<View | null>;
}) {
  const { c } = useDesign();
  return (
    <View ref={buttonRef} collapsable={false}>
      <PressableScale onPress={onPress} feel={null} accessibilityLabel={label} style={styles.button}>
        <LinearGradient
          colors={c.primaryGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[StyleSheet.absoluteFill, styles.pill]}
        />
        <AppText variant="bodyStrong" tone="onPrimary">
          {label}
        </AppText>
      </PressableScale>
    </View>
  );
}

/** The disc at the top of a window, with a ring that spreads once. */
export function Emblem({ ringColor, children }: { ringColor: string; children: ReactNode }) {
  const ring = useSharedValue(0);
  useEffect(() => {
    ring.value = withDelay(200, withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }));
  }, [ring]);
  const ringStyle = useAnimatedStyle(() => ({ opacity: 1 - ring.value, transform: [{ scale: 0.9 + 1.2 * ring.value }] }));
  const discStyle = useAnimatedStyle(() => ({ transform: [{ scale: 0.4 + 0.6 * Math.min(1, ring.value * 1.6) }] }));
  return (
    <View style={styles.medalBox}>
      <Animated.View style={[styles.medalRing, { borderColor: ringColor }, ringStyle]} />
      <Animated.View style={discStyle}>{children}</Animated.View>
    </View>
  );
}

function Reward({ xp, on }: { xp: number; /** When it comes and rolls up; without it, it is there. */ on?: RollMoment }) {
  const { c } = useDesign();
  const { t } = useI18n();
  const text = t('achievements.card.xpReward', { xp });
  const comes = useMemo(
    () =>
      on && {
        opacity: along(on.clock, [on.at, on.at + 120], [0, 1]),
        transform: [{ scale: along(on.clock, [on.at, on.at + 280], [0.6, 1], Easing.out(Easing.back(2))) }],
      },
    [on]
  );
  return (
    <RNAnimated.View style={[styles.reward, { backgroundColor: c.rewardSoft }, comes]}>
      <Ionicons name="sparkles" size={14} color={c.rewardText} />
      {on ? (
        <RollingNumber text={text} variant="bodyStrong" tone="reward" on={on} style={styles.rewardText} />
      ) : (
        <AppText variant="bodyStrong" tone="reward" style={styles.rewardText}>
          {text}
        </AppText>
      )}
    </RNAnimated.View>
  );
}

// ---------------------------------------------------------------------------
// New chapter
// ---------------------------------------------------------------------------

export function ChapterWindow({
  level: given,
  tierId,
  also = [],
  xp = 0,
  payers,
  onClose,
}: {
  level: number;
  tierId: TierId;
  /** Trophies of the same action (L-8); their XP flies from the button. */
  also?: Achievement[];
  xp?: number;
  /** Whose payments `xp` is (xpLedger). */
  payers?: readonly string[];
  onClose: () => void;
}) {
  const { c, mode } = useDesign();
  const { t } = useI18n();
  // With trophies inside, the badge gets to it only once their XP have left the button: unless a
  // finished month before it has already taken the badge further.
  const [level] = useState(() => {
    const shown = windowLevel(given);
    return also.length > 0 ? Math.max(given, shown) : shown;
  });
  const look = tierTokens[tierId];
  const name = t(`gamification.levels.overview.rarity.${tierId}`);
  const levelLine = `${t('onboarding.done.statLevel', { level })} · ${rankTitle(level, t)}`;
  const reducedMotion = useReducedMotion();
  // On the road the new chapter lights up with the flash of the large crystal.
  const [flashed, setFlashed] = useState(reducedMotion);
  useEffect(() => {
    if (reducedMotion) return undefined;
    const id = setTimeout(() => setFlashed(true), CHAPTER_FLASH_MS);
    return () => clearTimeout(id);
  }, [reducedMotion]);
  const { close, buttonRef, scrimStyle, cardStyle } = useMomentWindow(
    onClose,
    `${t('gamification.chapter.overline')}. ${name}. ${levelLine}. ${t('gamification.chapter.line')}${
      also.length
        ? `. ${t('achievements.celebration.alsoUnlocked')}: ${also.map(a => t(a.nameKey)).join(', ')}. ${t('achievements.card.xpReward', { xp })}`
        : ''
    }`,
    'chapter',
    also.length ? 'trophy' : undefined,
    reducedMotion ? 0 : CHAPTER_FEEL_MS,
    undefined,
    payers
  );
  return (
    <Frame
      scrimStyle={scrimStyle}
      cardStyle={cardStyle}
      button={<PrimaryButton label={t('ui.continue')} onPress={close} buttonRef={buttonRef} />}
    >
      {/* The new chapter's crystal grows here, alive; Home's own turns into it once this is closed. */}
      <ChapterCrystal level={level} />
      <Text maxFontSizeMultiplier={1.4} style={[typeStyle('overline', look.text[mode]), styles.centered]}>
        {t('gamification.chapter.overline')}
      </Text>
      <AppText variant="display" style={[styles.centered, styles.gapXs]}>
        {name}
      </AppText>
      <AppText variant="body" tone="muted" style={[styles.centered, styles.gapXs]}>
        {levelLine}
      </AppText>
      <AppText variant="body" style={[styles.centered, styles.gapMd]}>
        {t('gamification.chapter.line')}
      </AppText>
      {/* The levels page's own road; with trophies inside, the way alone (a small phone). */}
      <View style={styles.road}>
        {LEVEL_TIERS.map(part => (
          <View key={part.id} style={styles.roadPart}>
            <RoadPart
              part={part}
              level={level}
              size={also.length > 0 ? 0 : ROAD_GEM}
              asleep={part.id === tierId && !flashed}
            />
          </View>
        ))}
      </View>
      {also.length > 0 && (
        <View style={[styles.also, { borderColor: c.border }]}>
          <AppText variant="caption" tone="muted">
            {t('achievements.celebration.alsoUnlocked')}
          </AppText>
          <View style={styles.alsoRow}>
            {also.map(item => (
              <View key={item.id} style={styles.alsoItem}>
                <Text maxFontSizeMultiplier={1} style={styles.alsoIcon}>
                  {item.icon}
                </Text>
                <AppText variant="label" numberOfLines={1} style={styles.alsoName}>
                  {t(item.nameKey)}
                </AppText>
              </View>
            ))}
          </View>
          {xp > 0 && <Reward xp={xp} />}
        </View>
      )}
    </Frame>
  );
}

// ---------------------------------------------------------------------------
// Journal streak — the big lengths
// ---------------------------------------------------------------------------

export function StreakWindow({ days, onClose }: { days: number; onClose: () => void }) {
  const { t } = useI18n();
  const words = useMemo(() => getJournalStreakMilestoneTexts(days), [days]);
  const [xp] = useState(() => windowXp('streak', getJournalStreakReward(days)));
  const daysText = t('journal.streakMoment.days', { count: days });
  const { close, buttonRef, scrimStyle, cardStyle } = useMomentWindow(
    onClose,
    `${daysText}. ${words.title}`,
    'streakWindow',
    xp > 0 ? 'streak' : undefined
  );
  return (
    <Frame
      scrimStyle={scrimStyle}
      cardStyle={cardStyle}
      button={<PrimaryButton label={t('ui.continue')} onPress={close} buttonRef={buttonRef} />}
    >
      <View style={styles.flame}>
        <StreakFlame state="fire" size={104} label={daysText} />
      </View>
      <AppText variant="overline" tone="flame" style={styles.centered}>
        {t('journal.streakMoment.overline')}
      </AppText>
      <AppText variant="display" style={[styles.centered, styles.gapXs]}>
        {`${days}`}
      </AppText>
      <AppText variant="title" style={[styles.centered, styles.gapXs]}>
        {words.title}
      </AppText>
      <AppText variant="body" tone="muted" style={[styles.centered, styles.gapSm]}>
        {words.message}
      </AppText>
      {xp > 0 && <Reward xp={xp} />}
    </Frame>
  );
}

// ---------------------------------------------------------------------------
// The harmony multiplier switched on
// ---------------------------------------------------------------------------

export function MultiplierWindow({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const locale = t('common.locale');
  const factor = new Intl.NumberFormat(locale).format(XP_MULTIPLIERS.HARMONY_STREAK_MULTIPLIER);
  const title = t('gamification.multiplier.boostTitle', { factor, count: XP_MULTIPLIERS.HARMONY_STREAK_DURATION });
  const { close, buttonRef, scrimStyle, cardStyle } = useMomentWindow(onClose, title, 'multiplierOn');
  return (
    <Frame
      scrimStyle={scrimStyle}
      cardStyle={cardStyle}
      button={<PrimaryButton label={t('onboarding.welcome.cta')} onPress={close} buttonRef={buttonRef} />}
    >
      <Emblem ringColor={GOLD_DEEP}>
        <LinearGradient colors={[GOLD, GOLD_DEEP]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.medal}>
          <Text maxFontSizeMultiplier={1.2} style={[typeStyle('number', fixed.goldInk), styles.bold]}>
            {`${factor}×`}
          </Text>
        </LinearGradient>
      </Emblem>
      <AppText variant="overline" tone="reward" style={styles.centered}>
        {t('gamification.multiplier.harmonyOverline', { count: XP_MULTIPLIERS.HARMONY_STREAK_DAYS_REQUIRED })}
      </AppText>
      <AppText variant="title" style={[styles.centered, styles.gapXs]}>
        {title}
      </AppText>
      <AppText variant="body" tone="muted" style={[styles.centered, styles.gapSm]}>
        {t('gamification.multiplier.activatedLine', { factor: `${factor}×` })}
      </AppText>
    </Frame>
  );
}

// ---------------------------------------------------------------------------
// A goal reached
// ---------------------------------------------------------------------------

/** Opens over the page once the goal's bar has filled up (`opening`). */
export function GoalDoneWindow({
  opening,
  ...window
}: {
  goal: Goal;
  xp: number;
  opening?: MomentOpening;
  onClose: () => void;
}) {
  return useOpened(opening, window.onClose) ? <GoalDone {...window} /> : null;
}

function GoalDone({ goal, xp, onClose }: { goal: Goal; xp: number; onClose: () => void }) {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  // The goal's own icon and colour (its category, E14) — the same as on its card.
  const look = goalLook(goal.category);
  const color = c.habit[look.color];
  const done = goal.completedDate ?? formatDateToString(new Date());
  const days = Math.max(1, daysBetween(goal.startDate, done));
  // What it took: more than any praise under it. The log that finished it is among the entries.
  const { progress } = useGoalsData();
  const facts = `${formatGoalAmount(goal.targetValue, goal.unit, locale)} · ${t('goals.completion.doneIn', { count: days })}`;
  const message = goalMessage(goal, done, progress, t);
  // With what the finishing log itself brought, and that alone when there is no bonus.
  const [earned] = useState(() => windowXp('goal', xp, goal.id));
  const reducedMotion = useReducedMotion();
  const clock = useRingClock();
  const reward = useMemo(() => ({ clock, at: RING_REWARD_MS }), [clock]);
  const { close, buttonRef, scrimStyle, cardStyle } = useMomentWindow(
    onClose,
    `${t('goals.completion.title')} ${goal.title}. ${facts}. ${message}${
      earned > 0 ? ` ${t('achievements.card.xpReward', { xp: earned })}` : ''
    }`,
    'goalDone',
    'goal',
    reducedMotion ? 0 : RING_FEEL_MS,
    undefined,
    goal.id
  );
  return (
    <Frame
      scrimStyle={scrimStyle}
      cardStyle={cardStyle}
      button={<PrimaryButton label={t('goals.completion.continue')} onPress={close} buttonRef={buttonRef} />}
    >
      <GoalRing icon={look.icon} color={color} clock={clock} />
      <AppText variant="overline" tone="reward" style={styles.centered}>
        {t('goals.completion.title')}
      </AppText>
      <AppText variant="title" style={[styles.centered, styles.gapXs]}>
        {goal.title}
      </AppText>
      <AppText variant="label" style={[styles.centered, styles.gapXs]}>
        {facts}
      </AppText>
      <AppText variant="body" tone="muted" style={[styles.centered, styles.gapSm]}>
        {message}
      </AppText>
      {earned > 0 && <Reward xp={earned} on={reward} />}
      {xp === 0 && (
        // No bonus (goalCompletionGuard): say why, calmly — the goal is still a win.
        <AppText variant="caption" tone="muted" style={[styles.centered, styles.gapSm]}>
          {t(
            goalCompletionBlock(goal.createdAt, done, 0) === 'too_young'
              ? 'goals.completion.noBonusYoung'
              : 'goals.completion.noBonusLimit'
          )}
        </AppText>
      )}
    </Frame>
  );
}

// ---------------------------------------------------------------------------
// ⭐ 🔥 👑 — a bonus milestone of the day (4th, 8th, 13th entry)
// ---------------------------------------------------------------------------

const RAYS = 12;

interface BonusEntryProps {
  /** 1 = ⭐, 5 = 🔥, 10 = 👑 */
  bonusCount: number;
  xp: number;
  onClose: () => void;
}

/** Opens over the page once the entry's light has lit its star there (`opening`). */
export function BonusEntryWindow({
  opening,
  ...window
}: BonusEntryProps & { opening?: MomentOpening }) {
  return useOpened(opening, window.onClose) ? <BonusEntry {...window} /> : null;
}

function BonusEntry({ bonusCount, xp: byRules, onClose }: BonusEntryProps) {
  const { c } = useDesign();
  const { t } = useI18n();
  const [xp] = useState(() => windowXp('bonusEntry', byRules));
  const icon = bonusCount >= 10 ? 'crown' : bonusCount >= 5 ? 'flame' : 'star';
  const burst = useSharedValue(0);
  useEffect(() => {
    burst.value = withDelay(180, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [burst]);
  const medalStyle = useAnimatedStyle(() => ({ transform: [{ scale: 0.3 + 0.7 * Math.min(1.08, burst.value * 1.15) }] }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: 1 - burst.value, transform: [{ scale: 0.8 + 1.1 * burst.value }] }));
  const { close, buttonRef, scrimStyle, cardStyle } = useMomentWindow(
    onClose,
    t(`journal.bonusMilestone${bonusCount}_title`),
    'bonusEntry',
    'bonusEntry'
  );
  return (
    <Frame
      scrimStyle={scrimStyle}
      cardStyle={cardStyle}
      button={<PrimaryButton label={t('achievements.celebration.continue_button')} onPress={close} buttonRef={buttonRef} />}
    >
      <View style={styles.medalBox}>
        {Array.from({ length: RAYS }, (_, i) => (
          <Ray key={i} angle={(360 / RAYS) * i} progress={burst} color={c.reward} />
        ))}
        <Animated.View style={[styles.medalRing, { borderColor: c.reward }, ringStyle]} />
        <Animated.View style={medalStyle}>
          <LinearGradient colors={[c.rewardSoft, c.reward]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.medal}>
            <SignatureIcon name={icon} size={48} tones={[fixed.white, fixed.goldWhite]} />
          </LinearGradient>
        </Animated.View>
      </View>
      <AppText variant="title" style={[styles.centered, styles.gapLg]}>
        {t(`journal.bonusMilestone${bonusCount}_title`)}
      </AppText>
      <AppText variant="body" tone="muted" style={[styles.centered, styles.gapSm]}>
        {t(`journal.bonusMilestone${bonusCount}_text`)}
      </AppText>
      {xp > 0 && <Reward xp={xp} />}
    </Frame>
  );
}

function Ray({ angle, progress, color }: { angle: number; progress: SharedValue<number>; color: string }) {
  const style = useAnimatedStyle(() => ({
    opacity: progress.value > 0 && progress.value < 1 ? 1 - progress.value : 0,
    transform: [{ rotate: `${angle}deg` }, { translateY: -(40 + 34 * progress.value) }],
  }));
  return <Animated.View style={[styles.ray, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  card: { width: '100%', maxWidth: 380, maxHeight: '100%', borderRadius: radius.xl, borderWidth: 1 },
  // As tall as its content, less when that does not fit.
  cardScroll: { flexGrow: 0, flexShrink: 1 },
  cardContent: { paddingTop: space.xxxl, paddingHorizontal: space.xxl },
  cardContentLong: { paddingBottom: FADE - space.sm },
  cardFade: { position: 'absolute', left: 0, right: 0, top: -FADE, height: FADE },
  cardButton: { paddingHorizontal: space.xxl, paddingBottom: space.xxl },
  centered: { textAlign: 'center' },
  bold: { fontFamily: fonts.bold },
  gapXs: { marginTop: space.xs },
  gapSm: { marginTop: space.sm },
  gapMd: { marginTop: space.md },
  gapLg: { marginTop: space.lg },
  medalBox: { height: 116, alignItems: 'center', justifyContent: 'center', marginBottom: space.lg },
  medal: { width: 96, height: 96, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  medalRing: { position: 'absolute', width: 96, height: 96, borderRadius: radius.pill, borderWidth: 3 },
  ray: { position: 'absolute', width: 4, height: 14, borderRadius: radius.pill },
  button: {
    height: BUTTON_HEIGHT,
    marginTop: space.xl,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pill: { borderRadius: radius.pill },
  road: { flexDirection: 'row', gap: 6, marginTop: space.lg },
  roadPart: { flex: 1 },
  flame: { alignItems: 'center', marginBottom: space.md },
  reward: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    marginTop: space.lg,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
  },
  rewardText: { marginLeft: 6 },
  also: {
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: space.lg,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  alsoRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.md, marginTop: space.sm },
  alsoItem: { flexDirection: 'row', alignItems: 'center', maxWidth: '100%' },
  alsoIcon: { ...typeStyle('label', fixed.ink) },
  alsoName: { marginLeft: space.sm, flexShrink: 1 },
});
