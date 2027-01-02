/**
 * The challenge of the month is finished: the birth of its stone over the whole screen, once a
 * month (technical-guides:Monthly-Challenges.md, "Zrod kamene").
 *
 * 1. It gets dark, whatever the mode. In the middle only a small glowing seed.
 * 2. The stars of the challenge fly into it one by one, and each pushes out the next shards.
 * 3. A breath: it sinks and the light draws in. Then the flash, a ring over the screen, sparks.
 * 4. Congratulations, and the name of the stone. Only now: before, it would give it away.
 * 5. The stone moves up, and under it comes what the month brought, with the button.
 *
 * One stone all the way, it only moves. Nobody has to wait: a tap lands all the lights at once,
 * the next one brings the reward. With reduced motion everything simply is there.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DarkScene, useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { fixed, radius, space, withAlpha } from '@/src/design/tokens';
import {
  CHALLENGE_MILESTONES,
  XP_MULTIPLIERS,
} from '@/src/constants/gamification';
import { monthBoost, monthReward } from '@/src/services/monthlyStreak';
import { doneWindowStars } from '@/src/services/monthlyChallengeRules';
import { windowXp } from '@/src/services/xpDisplay/windowXp';
import type { MonthlyChallengeCompletedPayload } from '@/src/utils/appEvents';
import type { MonthlyChallenge } from '@/src/types/gamification';
import {
  BUTTON_TAKES,
  PrimaryButton,
  useMomentWindow,
} from '@/src/components/moments/MomentWindows';
import { HabitLightLayer } from '@/src/components/home/HabitLightLayer';
import { AppText, Divider, RollingNumber } from '@/src/components/ui';
import { TOUCH_TRAVEL } from '@/src/components/ui/touchTravel';
import { monthStone, stoneColours } from '@/src/components/crystal/crystalHue';
import {
  ChangingStars,
  categoryName,
  StepDownLine,
  useStarBeat,
} from './ChallengeMoments';
import {
  inSentence,
  isWarmUp,
  milestoneWords,
  monthName,
  useChallengeWords,
} from './challengeWords';
import {
  MONTH_CRYSTAL_GROUND,
  MONTH_CRYSTAL_MIDDLE,
  MONTH_CRYSTAL_TALL,
  MonthCrystal,
  monthCrystalScale,
  starId,
  starSendsAt,
  useMonthBirth,
} from './MonthCrystal';
import { StoneLight } from './StoneLight';
import { BURST_MS } from './stoneBurst';

/** The stone alone on its stage, by the stars: a small one may not look lost there. A tablet has room for more. */
const SCENE_SCALE = [2.05, 1.85, 1.6, 1.6, 1.6] as const;
const WIDE = 1.25;
/** Where its middle is on the way down the screen. */
const SCENE_MIDDLE = 0.4;
/** After the flash the stone has a moment alone; the reward lets the congratulations stand for a while. */
const CONGRATS_AFTER = 720;
const NAME_AFTER = CONGRATS_AFTER + 450;
const REWARD_AFTER = 3400;
const SETTLE_MS = 760;
/** The new star: after the reward has come. */
const STAR_AFTER = 1250;
/** What the month brought comes one after another (ms): the challenge, its stars, the XP, the button. */
const BROUGHT_MS = 720;
const COMES_MS = 440;
const NEXT_MS = 90;
const COUNT_AT = 2 * NEXT_MS + 260;
const COLUMN = 440;
/** Alone on the stage the congratulations are larger. */
const SCENE_TITLE = 0.16;
const SCENE_NAME = 0.3;
/** The text fades away this far above the button when there is more of it. */
const FADE = 28;

type Props = {
  completion: MonthlyChallengeCompletedPayload & {
    challenge: MonthlyChallenge;
  };
  onClose: () => void;
};

export function ChallengeDoneWindow(props: Props) {
  return (
    <DarkScene>
      <Scene {...props} />
    </DarkScene>
  );
}

function Scene({ completion, onClose }: Props) {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const still = useReducedMotion();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const { challenge } = completion;
  const words = useChallengeWords(challenge);
  const stars = doneWindowStars(
    {
      category: challenge.category,
      starLevel: challenge.starLevel,
      warmUp: isWarmUp(challenge),
    },
    completion.starOutcome
  );
  const stone = monthStone(challenge.startDate).name;
  const colours = stoneColours(stone);
  const yourStone = t('monthlyChallenge.moments.yourStone', {
    stone: inSentence(t(`achievements.room.stones.${stone}`), locale),
    month: monthName(challenge.startDate, locale),
  });
  const congratulations = t('monthlyChallenge.moments.congratulations');
  const reward = useReward(completion);

  // --- Where things stand --------------------------------------------------------------
  const [headTall, setHeadTall] = useState(0);
  const [restTall, setRestTall] = useState(0);
  const foot = BUTTON_TAKES + Math.max(insets.bottom, space.lg);
  const head = insets.top + space.md;
  const room = height - head - foot;
  const own = headTall + restTall;
  const big =
    (SCENE_SCALE[challenge.starLevel - 1] ?? 1.6) * (width >= 600 ? WIDE : 1);
  const small = monthCrystalScale(room, own);
  const needs = MONTH_CRYSTAL_TALL * small + own;
  const scrolls = needs > room + 1;
  const slotTop = head + Math.max(0, (room - needs) / 2);
  const slotTall = MONTH_CRYSTAL_TALL * small;
  /** The stone's box in the scene, and how far it goes to its slot over the reward. */
  const sceneTop = height * SCENE_MIDDLE - MONTH_CRYSTAL_MIDDLE * big;
  const sceneTall = MONTH_CRYSTAL_TALL * big;
  const moves = slotTop + slotTall / 2 - (sceneTop + sceneTall / 2);
  const shrinks = small / big;
  const headDown = Math.max(
    0,
    sceneTop + sceneTall + space.sm - (slotTop + slotTall)
  );

  // --- What happens when ----------------------------------------------------------------
  const birth = useMonthBirth({
    stars: challenge.starLevel,
    color: c.reward,
    scale: big,
  });
  /** 0 = the scene, 1 = the reward. */
  const settled = useSharedValue(still ? 1 : 0);
  /** What the month brought: when the congratulations have passed the place it stands in. */
  const brought = useSharedValue(still ? BROUGHT_MS : 0);
  /** The total rolls up once it is there. */
  const [counted, setCounted] = useState(still);
  const [rewarded, setRewarded] = useState(still);
  const settle = useCallback(() => setRewarded(true), []);
  const { born, flared, share } = birth;
  useEffect(() => {
    if (!born || rewarded) return undefined;
    const id = setTimeout(settle, REWARD_AFTER);
    return () => clearTimeout(id);
  }, [born, rewarded, settle]);
  useEffect(() => {
    if (!rewarded || still) return undefined;
    settled.value = withTiming(1, {
      duration: SETTLE_MS,
      easing: Easing.inOut(Easing.cubic),
    });
    brought.value = withDelay(
      SETTLE_MS * 0.7,
      withTiming(BROUGHT_MS, { duration: BROUGHT_MS, easing: Easing.linear })
    );
    const id = setTimeout(() => setCounted(true), SETTLE_MS * 0.7 + COUNT_AT);
    return () => clearTimeout(id);
  }, [rewarded, still, settled, brought]);

  const hush = useStarBeat(
    stars.stepDown ? 'down' : stars.to > stars.from ? 'up' : null,
    rewarded && born,
    STAR_AFTER
  );
  const { close, buttonRef, shown } = useMomentWindow(
    onClose,
    `${congratulations} ${yourStone}. ${words.title}. ${reward.xp(reward.credited)}`,
    // The stone plays 'challengeDone' with its flash.
    null,
    // Its XP waits for this window and leaves from "Continue".
    'challenge',
    0,
    () => {
      birth.leave();
      hush();
    }
  );

  // The cloud of its colour: with every star more, drawn in before the flash, calm after it.
  const light = useSharedValue(still ? 0.5 : 0);
  const clock = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    if (born) {
      light.value = withSequence(
        withTiming(1, { duration: 90 }),
        withTiming(0.62, { duration: 1400, easing: Easing.out(Easing.quad) })
      );
      clock.value = withTiming(BURST_MS, {
        duration: BURST_MS,
        easing: Easing.linear,
      });
    } else if (flared)
      light.value = withTiming(0.05, {
        duration: 400,
        easing: Easing.inOut(Easing.quad),
      });
    else light.value = withTiming(0.1 + 0.35 * share, { duration: 420 });
  }, [born, flared, share, still, light, clock]);
  // It stays behind the stone when a long reward is scrolled.
  const scrolled = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(e => {
    scrolled.value = e.contentOffset.y;
  });
  const middle = useDerivedValue(
    () =>
      height * SCENE_MIDDLE -
      scrolled.value +
      settled.value *
        (slotTop + MONTH_CRYSTAL_MIDDLE * small - height * SCENE_MIDDLE),
    [height, slotTop, small]
  );

  // --- How it looks ---------------------------------------------------------------------
  const stageStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, shown.value),
  }));
  const stoneStyle = useAnimatedStyle(
    () => ({
      ...TOUCH_TRAVEL,
      transform: [
        { translateY: settled.value * moves },
        { scale: 1 + (shrinks - 1) * settled.value },
      ],
    }),
    [moves, shrinks]
  );
  const congrats = useSharedValue(still ? 1 : 0);
  const named = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!born || still) return;
    congrats.value = withDelay(
      CONGRATS_AFTER,
      withTiming(1, { duration: 620, easing: Easing.out(Easing.back(1.6)) })
    );
    named.value = withDelay(
      NAME_AFTER,
      withTiming(1, { duration: 560, easing: Easing.out(Easing.cubic) })
    );
  }, [born, still, congrats, named]);
  // Large system text: no wider than the screen, however much it grows for the scene.
  const inner = Math.min(width, COLUMN) - 2 * space.xl;
  const titleGrows =
    fontScale > 1
      ? Math.min(SCENE_TITLE, (width - 2 * space.sm) / inner - 1)
      : SCENE_TITLE;
  const [nameWide, setNameWide] = useState(0);
  const nameGrows =
    nameWide > 0
      ? Math.max(0, Math.min(SCENE_NAME, (width - 2 * space.lg) / nameWide - 1))
      : 0;
  const headStyle = useAnimatedStyle(
    () => ({ transform: [{ translateY: (1 - settled.value) * headDown }] }),
    [headDown]
  );
  const congratsStyle = useAnimatedStyle(
    () => ({
      opacity: Math.min(1, Math.max(0, congrats.value * 1.4)),
      transform: [
        {
          scale:
            (0.8 + 0.2 * congrats.value) *
            (1 + titleGrows * (1 - settled.value)),
        },
      ],
    }),
    [titleGrows]
  );
  const nameStyle = useAnimatedStyle(
    () => ({
      opacity: named.value,
      transform: [
        {
          translateY:
            (1 - named.value) * 8 + nameGrows * 14 * (1 - settled.value),
        },
        { scale: 1 + nameGrows * (1 - settled.value) },
      ],
    }),
    [nameGrows]
  );
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: fixed.stage },
        stageStyle,
      ]}
      accessibilityViewIsModal
    >
      <StatusBar style="light" />
      <View
        ref={birth.rootRef}
        collapsable={false}
        style={StyleSheet.absoluteFill}
      >
        <StoneLight
          width={width}
          height={height}
          cx={width / 2}
          cy={middle}
          glow={colours.glow.dark}
          bright={colours.text.dark}
          light={light}
          clock={clock}
          quiet={sceneTop + sceneTall}
          ground={MONTH_CRYSTAL_GROUND * big}
        />
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          // Everything fits as a rule: then nothing scrolls and no glow is cut off.
          scrollEnabled={scrolls && rewarded}
          style={{ overflow: scrolls && rewarded ? 'hidden' : 'visible' }}
          contentContainerStyle={{
            paddingTop: slotTop + slotTall,
            // Its last line can be scrolled out of the fade above the button.
            paddingBottom: scrolls ? FADE : 0,
          }}
          scrollsToTop={false}
        >
          <Animated.View
            style={[
              styles.stone,
              { top: sceneTop, height: sceneTall },
              stoneStyle,
            ]}
            pointerEvents="box-none"
          >
            <MonthCrystal
              birth={birth}
              month={challenge.startDate}
              stars={challenge.starLevel}
              scale={big}
            />
          </Animated.View>
          <Animated.View
            onLayout={e => setHeadTall(e.nativeEvent.layout.height)}
            style={[styles.column, styles.head, headStyle]}
          >
            <Animated.View style={congratsStyle}>
              <AppText variant="display" wordFit style={styles.centered}>
                {congratulations}
              </AppText>
            </Animated.View>
            <Animated.View
              onLayout={e => setNameWide(e.nativeEvent.layout.width)}
              style={[styles.name, nameStyle]}
            >
              <AppText
                variant="titleSm"
                italic
                style={[styles.centered, { color: colours.text.dark }]}
              >
                {yourStone}
              </AppText>
            </Animated.View>
          </Animated.View>
          <View
            onLayout={e => setRestTall(e.nativeEvent.layout.height)}
            style={[styles.column, styles.rest]}
          >
            <Comes clock={brought} n={0}>
              <AppText variant="bodyStrong" style={styles.centered}>
                {words.title}
              </AppText>
            </Comes>
            <Comes clock={brought} n={1}>
              <ChangingStars
                from={stars.from}
                to={stars.to}
                ready={rewarded && born}
                after={STAR_AFTER}
              />
              <AppText
                variant="label"
                tone="muted"
                style={[styles.centered, styles.line]}
              >
                {stars.line === 'warmUp'
                  ? t('monthlyChallenge.moments.warmUpDone')
                  : stars.line === 'starUp'
                    ? t('monthlyChallenge.detail.starUp', {
                        category: categoryName(t, challenge.category),
                        stars: stars.to,
                        name: words.starName(stars.to),
                      })
                    : t('monthlyChallenge.detail.topLevel')}
              </AppText>
              {stars.stepDown && (
                <StepDownLine
                  stepDown={stars.stepDown}
                  starName={words.starName}
                />
              )}
            </Comes>
            <Comes clock={brought} n={2}>
              <Reward
                reward={reward}
                stars={challenge.starLevel}
                multiplier={completion.multiplierActivated === true}
                counted={counted}
              />
            </Comes>
          </View>
        </Animated.ScrollView>
        <View style={{ height: foot }}>
          {/* There is more: the text fades away above the button instead of being cut. */}
          {scrolls && rewarded && (
            <LinearGradient
              pointerEvents="none"
              colors={[withAlpha(fixed.stage, 0), fixed.stage]}
              style={styles.fade}
            />
          )}
          {/* Android presses what cannot be seen yet. */}
          <View style={styles.column} pointerEvents={counted ? 'auto' : 'none'}>
            <Comes clock={brought} n={3}>
              <PrimaryButton
                label={t('ui.continue')}
                onPress={close}
                buttonRef={buttonRef}
              />
            </Comes>
          </View>
        </View>
        {!still && (
          <View
            pointerEvents="none"
            style={[styles.sending, { top: sceneTop + sceneTall + space.xl }]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {Array.from({ length: challenge.starLevel }, (_, i) => (
              <SendingStar
                key={i}
                n={i + 1}
                of={challenge.starLevel}
                color={c.reward}
                over={birth.share === 1}
                from={birth.from(starId(i + 1))}
              />
            ))}
          </View>
        )}
        {/* The light of the stars, over everything. */}
        <HabitLightLayer lights={birth.lights} star />
        {!rewarded && (
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={born ? settle : birth.hurry}
            testID="skip"
            accessibilityRole="button"
            accessibilityLabel={t('ui.continue')}
          />
        )}
      </View>
    </Animated.View>
  );
}

/** One of the things the month brought: they come from below, one after another. */
function Comes({
  clock,
  n,
  children,
}: {
  clock: SharedValue<number>;
  n: number;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (clock.value - n * NEXT_MS) / COMES_MS));
    const left = Math.pow(1 - t, 3);
    return {
      ...TOUCH_TRAVEL,
      opacity: 1 - left,
      transform: [{ translateY: left * 24 }],
    };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** A star of the challenge: it comes, gives its light to the stone and goes out. */
function SendingStar({
  n,
  of,
  color,
  over,
  from,
}: {
  n: number;
  of: number;
  color: string;
  /** Every light has landed, also because the user did not wait. */
  over: boolean;
  from: (view: View | null) => void;
}) {
  const here = useSharedValue(0);
  const beat = useSharedValue(1);
  useEffect(() => {
    const sends = starSendsAt(n);
    here.value = withDelay(
      500 + n * 70,
      withSequence(
        withTiming(1, { duration: 320, easing: Easing.out(Easing.quad) }),
        withDelay(
          Math.max(0, sends - 820 - n * 70),
          withTiming(0, { duration: 420 })
        )
      )
    );
    beat.value = withDelay(
      sends - 90,
      withSequence(
        withTiming(1.35, { duration: 90, easing: Easing.out(Easing.quad) }),
        withTiming(0.7, { duration: 420, easing: Easing.inOut(Easing.quad) })
      )
    );
  }, [n, here, beat]);
  useEffect(() => {
    if (over) here.value = withTiming(0, { duration: 180 });
  }, [over, here]);
  const style = useAnimatedStyle(() => ({
    opacity: here.value,
    transform: [{ scale: beat.value }],
  }));
  // A shallow bowl under the stone: the outer ones stand higher.
  const side = n - (of + 1) / 2;
  return (
    <View
      ref={from}
      collapsable={false}
      style={{ transform: [{ translateY: -5 * side * side }] }}
    >
      <Animated.View style={style}>
        <Ionicons name="star" size={30} color={color} />
      </Animated.View>
    </View>
  );
}

/** What the month brought, in lines that add up to what was really credited. */
function useReward(completion: Props['completion']) {
  const { t } = useI18n();
  const locale = t('common.locale');
  const months = Math.max(1, Number(completion['monthlyStreak']) || 1);
  // The same rules the tracker paid with (monthlyStreak.ts): the end of the month, and what the
  // last step crossed on its way there (a small target goes from 50 % right to the end).
  const rules = monthReward(completion.challenge.baseXPReward, months);
  const crossed = CHALLENGE_MILESTONES.filter(m =>
    completion.milestonesNow?.includes(m.at)
  );
  const crossedXp = crossed.reduce((sum, m) => sum + m.xp, 0);
  // What was really credited and leaves from the button: a running 2× is not in the rules.
  const [credited] = useState(() =>
    windowXp('challenge', rules.total + crossedXp)
  );
  const xp = (value: number) => `${value.toLocaleString(locale)} XP`;
  return {
    months,
    rules,
    crossed,
    crossedXp,
    credited,
    boost: monthBoost(rules.total + crossedXp, credited),
    xp,
  };
}

function Reward({
  reward: { months, rules, crossed, crossedXp, credited, boost, xp },
  stars,
  multiplier,
  counted,
}: {
  reward: ReturnType<typeof useReward>;
  stars: number;
  /** This completion really switched it on. */
  multiplier: boolean;
  /** The total has rolled up to its number. */
  counted: boolean;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const number = new Intl.NumberFormat(t('common.locale'));
  // Nothing but zeros would look like a fault: it is seen only once it rolls.
  const seen = useSharedValue(counted ? 1 : 0);
  useEffect(() => {
    if (counted) seen.value = withTiming(1, { duration: 120 });
  }, [counted, seen]);
  const totalStyle = useAnimatedStyle(() => ({ opacity: seen.value }));
  return (
    <>
      <View style={[styles.earned, { backgroundColor: c.surface }]}>
        <Line
          label={t('monthlyChallenge.detail.starChallenge', { count: stars })}
          value={xp(rules.base)}
        />
        {rules.streakBonus > 0 && (
          <Line
            label={t('monthlyChallenge.detail.streak', {
              count: months,
              percent: Math.round(rules.streakShare * 100),
            })}
            value={`+${xp(rules.streakBonus)}`}
          />
        )}
        {crossedXp > 0 && (
          <Line
            label={milestoneWords(
              t,
              crossed.map(m => m.at)
            )}
            value={`+${xp(crossedXp)}`}
          />
        )}
        {boost && (
          <Line
            label={t('gamification.multiplier.factorTag', {
              factor: number.format(boost.factor),
            })}
            value={`+${xp(boost.extra)}`}
          />
        )}
        <Divider style={styles.divider} />
        <View style={styles.row}>
          <AppText variant="bodyStrong" style={styles.flexText}>
            {t('monthlyChallenge.moments.total')}
          </AppText>
          <Animated.View style={totalStyle}>
            <RollingNumber
              text={counted ? xp(credited) : xp(credited).replace(/\d/g, '0')}
              variant="numberMd"
              tone="reward"
              rollIn={false}
              style={styles.total}
            />
          </Animated.View>
        </View>
      </View>
      {/* Not during another multiplier or its cooldown, never for a warm-up (O-16: no bonus XP). */}
      {multiplier && (
        <View style={styles.multiplier}>
          <Ionicons name="flash" size={14} color={c.rewardText} />
          <AppText variant="caption" tone="muted" style={styles.multiplierText}>
            {t('gamification.multiplier.boostTitle', {
              factor: number.format(
                XP_MULTIPLIERS.CHALLENGE_COMPLETION_MULTIPLIER
              ),
              count: XP_MULTIPLIERS.CHALLENGE_COMPLETION_DURATION,
            })}
          </AppText>
        </View>
      )}
    </>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <AppText variant="label" tone="muted" style={styles.flexText}>
        {label}
      </AppText>
      <AppText variant="numberSm">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  stone: { position: 'absolute', left: 0, right: 0 },
  column: {
    width: '100%',
    maxWidth: COLUMN,
    alignSelf: 'center',
    paddingHorizontal: space.xl,
  },
  // Padding, not margins: their height counts into the place of the stone.
  head: { paddingTop: space.sm },
  rest: { paddingTop: space.xl, paddingBottom: space.sm },
  name: { alignSelf: 'center' },
  centered: { textAlign: 'center' },
  line: { marginTop: space.sm },
  sending: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: space.lg,
  },
  fade: { position: 'absolute', top: -FADE, left: 0, right: 0, height: FADE },
  earned: {
    marginTop: space.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.md,
  },
  row: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  flexText: { flex: 1, marginRight: space.md },
  divider: { marginVertical: space.xs },
  total: { fontSize: 24, lineHeight: 30 },
  multiplier: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.md,
  },
  multiplierText: { marginLeft: space.xs, flexShrink: 1 },
});
