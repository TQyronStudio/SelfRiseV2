/**
 * The moments of a monthly challenge (migration E18, R-37/R-38; 1:1 from the
 * Design Lab's challengeMoments.tsx). Up to five windows for one challenge
 * became three moments, each ONE thing:
 *
 * - A milestone (25/50/75 %) is a quiet note at the level badge; the milestones
 *   of one write are one note with their XP summed, and none when the same write
 *   completed the challenge (foldMilestones).
 * - Challenge complete: ONE window. The new star arrives inside it (before: a
 *   second window half a second later), the third warm-up's step-down too (never
 *   a window of its own), what was earned, and the 1.5× only when this completion
 *   really switched it on. Its XP waits and leaves from "Continue".
 * - The month ended unfinished: ONE calm window, "your month" — how far, what it
 *   means for the star level (kept, or one less after the second miss in a row),
 *   and straight away the new challenge. No XP is named: none is paid.
 *
 * Every star outcome is StarRatingService's own (event field `starOutcome`), so
 * `star_level_changed` never queues a window. technical-guides:Monthly-Challenges.md
 * → "Momenty výzvy".
 */
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { fixed, radius, space } from '@/src/design/tokens';
import { feel } from '@/src/services/feelService';
import { XP_MULTIPLIERS } from '@/src/constants/gamification';
import { MonthlyChallengeService } from '@/src/services/monthlyChallengeService';
import { monthReward } from '@/src/services/monthlyStreak';
import { clearMonthRecap } from '@/src/services/monthRecapStore';
import {
  doneWindowStars,
  formatRequirementValue,
  recapWindowStars,
  requirementProgress,
  StepDown,
} from '@/src/services/monthlyChallengeRules';
import { addAppEventListener, MonthlyChallengeCompletedPayload } from '@/src/utils/appEvents';
import { MonthlyChallenge, MonthlyChallengeFailureResult } from '@/src/types/gamification';
import { Emblem, Frame, PrimaryButton, useMomentWindow } from '@/src/components/moments/MomentWindows';
import { AppText, Divider, Ring } from '@/src/components/ui';
import { isWarmUp, monthName, useChallengeWords } from './challengeWords';

const [GOLD, GOLD_DEEP] = fixed.gold;
/** When the star changes inside a window (ms after it opened). */
const STAR_BEAT = 750;

type T = ReturnType<typeof useI18n>['t'];

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

/** Five stars where one changes in front of the user: it pops in, or lets go of its colour. */
function ChangingStars({ from, to }: { from: number; to: number }) {
  const { c } = useDesign();
  const { t } = useI18n();
  const beat = useSharedValue(0);
  useEffect(() => {
    if (from === to) return;
    beat.value = withDelay(
      STAR_BEAT,
      to > from
        ? withSequence(
            withTiming(1.45, { duration: 180, easing: Easing.out(Easing.quad) }),
            withTiming(0.9, { duration: 120 }),
            withTiming(1, { duration: 120 })
          )
        : withTiming(1, { duration: 520, easing: Easing.inOut(Easing.cubic) })
    );
  }, [from, to, beat]);
  const arriving = useAnimatedStyle(() => ({
    opacity: Math.min(1, beat.value * 2),
    transform: [{ scale: beat.value }],
  }));
  const leaving = useAnimatedStyle(() => ({
    opacity: 1 - beat.value,
    transform: [{ scale: 1 - 0.35 * beat.value }],
  }));
  const changing = to > from ? to : from;
  return (
    <View style={styles.stars} accessible accessibilityLabel={t('monthlyChallenge.starsLabel', { count: to })}>
      {[1, 2, 3, 4, 5].map(i => {
        const lit = i <= Math.min(from, to);
        const changes = from !== to && i === changing;
        return (
          <View key={i} style={styles.star}>
            <Ionicons name={lit ? 'star' : 'star-outline'} size={30} color={lit ? c.reward : c.textFaint} />
            {changes && (
              <Animated.View style={[StyleSheet.absoluteFill, styles.starOver, to > from ? arriving : leaving]}>
                <Ionicons name="star" size={30} color={c.reward} />
              </Animated.View>
            )}
          </View>
        );
      })}
    </View>
  );
}

/** The third warm-up in a row stepped a category down: one calm line, in the window. */
function StepDownLine({ stepDown, starName }: { stepDown: StepDown; starName: (n: number) => string }) {
  const { c } = useDesign();
  const { t } = useI18n();
  return (
    <View style={styles.stepDown}>
      <Ionicons name="arrow-down-circle-outline" size={16} color={c.textMuted} style={styles.stepIcon} />
      <AppText variant="label" tone="muted" style={styles.stepText}>
        {t('monthlyChallenge.moments.warmUpStepDown', {
          category: categoryName(t, stepDown.category),
          count: stepDown.to,
          name: starName(stepDown.to),
        })}
      </AppText>
    </View>
  );
}

function categoryName(t: T, category: string): string {
  return t(`monthlyChallenge.detail.categoryName.${category}`);
}

/** A star change, said with a beat of its own once the stars move. */
function useStarBeat(kind: 'up' | 'down' | null) {
  useEffect(() => {
    if (!kind) return undefined;
    const id = setTimeout(() => feel(kind === 'up' ? 'starUp' : 'gentleWarning'), STAR_BEAT);
    return () => clearTimeout(id);
  }, [kind]);
}

// ---------------------------------------------------------------------------
// Challenge complete — one window, the new star inside it
// ---------------------------------------------------------------------------

export function ChallengeDoneWindow({
  completion,
  onClose,
}: {
  completion: MonthlyChallengeCompletedPayload & { challenge: MonthlyChallenge };
  onClose: () => void;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const challenge = completion.challenge;
  const words = useChallengeWords(challenge);
  const warmUp = isWarmUp(challenge);
  const stars = doneWindowStars(
    { category: challenge.category, starLevel: challenge.starLevel, warmUp },
    completion.starOutcome
  );
  const months = Math.max(1, Number(completion['monthlyStreak']) || 1);
  // The same rule the tracker paid with (monthlyStreak.ts).
  const reward = monthReward(challenge.baseXPReward, months);
  const xp = (value: number) => `${value.toLocaleString(locale)} XP`;
  const overline = t('monthlyChallenge.moments.completeOverline');
  const { close, buttonRef, scrimStyle, cardStyle } = useMomentWindow(
    onClose,
    `${overline}. ${words.title}. ${xp(reward.total)}`,
    'challengeDone',
    // Its XP waits for this window and leaves from "Continue".
    'challenge'
  );
  useStarBeat(stars.stepDown ? 'down' : stars.to > stars.from ? 'up' : null);

  const starLine =
    stars.line === 'warmUp'
      ? t('monthlyChallenge.detail.warmUp')
      : stars.line === 'starUp'
        ? t('monthlyChallenge.detail.starUp', {
            category: categoryName(t, challenge.category),
            stars: stars.to,
            name: words.starName(stars.to),
          })
        : t('monthlyChallenge.detail.topLevel');
  const factor = new Intl.NumberFormat(locale).format(XP_MULTIPLIERS.CHALLENGE_COMPLETION_MULTIPLIER);

  return (
    <Frame scrimStyle={scrimStyle} cardStyle={cardStyle}>
      <Emblem ringColor={GOLD_DEEP}>
        <LinearGradient colors={[GOLD, GOLD_DEEP]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.medal}>
          <Ionicons name="trophy" size={40} color={fixed.goldInk} />
        </LinearGradient>
      </Emblem>
      <AppText variant="overline" tone="reward" style={styles.centered}>
        {overline}
      </AppText>
      <AppText variant="title" style={[styles.centered, styles.gapXs]}>
        {words.title}
      </AppText>

      <ChangingStars from={stars.from} to={stars.to} />
      <AppText variant="label" tone="muted" style={[styles.centered, styles.gapSm]}>
        {starLine}
      </AppText>
      {stars.stepDown && <StepDownLine stepDown={stars.stepDown} starName={words.starName} />}

      <View style={[styles.earned, { backgroundColor: c.surfaceRaised }]}>
        <View style={styles.row}>
          <AppText variant="label" tone="muted" style={styles.flexText}>
            {t('monthlyChallenge.detail.starChallenge', { count: challenge.starLevel })}
          </AppText>
          <AppText variant="numberSm">{xp(reward.base)}</AppText>
        </View>
        {reward.streakBonus > 0 && (
          <View style={styles.row}>
            <AppText variant="label" tone="muted" style={styles.flexText}>
              {t('monthlyChallenge.detail.streak', {
                count: months,
                percent: Math.round(reward.streakShare * 100),
              })}
            </AppText>
            <AppText variant="numberSm">{`+${xp(reward.streakBonus)}`}</AppText>
          </View>
        )}
        <Divider style={styles.divider} />
        <View style={styles.row}>
          <AppText variant="bodyStrong" style={styles.flexText}>
            {t('monthlyChallenge.moments.total')}
          </AppText>
          <AppText variant="title" tone="reward">
            {xp(reward.total)}
          </AppText>
        </View>
      </View>
      {/* Only when this completion really switched it on (not during another
          multiplier or its cooldown) — never for a warm-up (O-16: no bonus XP). */}
      {completion.multiplierActivated && (
        <View style={styles.multiplier}>
          <Ionicons name="flash" size={14} color={c.rewardText} />
          <AppText variant="caption" tone="muted" style={styles.multiplierText}>
            {t('gamification.multiplier.boostTitle', {
              factor,
              count: XP_MULTIPLIERS.CHALLENGE_COMPLETION_DURATION,
            })}
          </AppText>
        </View>
      )}

      <PrimaryButton label={t('ui.continue')} onPress={close} buttonRef={buttonRef} />
    </Frame>
  );
}

// ---------------------------------------------------------------------------
// The month ended unfinished — one calm window, and the next challenge
// ---------------------------------------------------------------------------

/** This month's new challenge, once the lifecycle manager made it. */
function useNextChallenge(endedId: string): MonthlyChallenge | null {
  const [next, setNext] = useState<MonthlyChallenge | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      void MonthlyChallengeService.getCurrentChallenge().then(current => {
        if (alive && current && current.id !== endedId) setNext(current);
      });
    load();
    const sub = addAppEventListener('monthly_challenge_challenge_generated', load);
    return () => {
      alive = false;
      sub.remove();
    };
  }, [endedId]);
  return next;
}

export function MonthRecapWindow({
  recap,
  onClose,
}: {
  recap: MonthlyChallengeFailureResult & { challenge: MonthlyChallenge };
  onClose: () => void;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const challenge = recap.challenge;
  const words = useChallengeWords(challenge);
  const next = useNextChallenge(challenge.id);
  const nextWords = useChallengeWords(next ?? challenge);
  const percent = Math.max(0, Math.round(recap.completionPercentage));
  const stars = recapWindowStars(
    { category: challenge.category, starLevel: challenge.starLevel },
    recap.starOutcome
  );
  const first = challenge.requirements[0];
  const firstProgress = first ? requirementProgress(first, recap.progressValues ?? {}) : null;
  const title = t('monthlyChallenge.moments.recapTitle', { percent });
  // The kept recap goes only once it was seen: an app killed while this window
  // waits (or shows) brings it back on the next start.
  const closeRecap = useCallback(() => {
    void clearMonthRecap(recap.challengeId);
    onClose();
  }, [recap.challengeId, onClose]);
  const { close, buttonRef, scrimStyle, cardStyle } = useMomentWindow(closeRecap, `${title} ${words.title}`, 'press');
  useStarBeat(stars.line === 'lost' || stars.stepDown ? 'down' : null);

  const area = categoryName(t, challenge.category);
  const starLine = t(stars.line === 'lost' ? 'monthlyChallenge.moments.starLost' : 'monthlyChallenge.moments.starKept', {
    category: area,
    count: stars.to,
    name: words.starName(stars.to),
  });
  const nextMonth = next ? monthName(next.startDate, locale) : null;

  return (
    <Frame scrimStyle={scrimStyle} cardStyle={cardStyle}>
      <AppText variant="overline" tone="muted" wordFit style={styles.centered}>
        {t('monthlyChallenge.card.overline', { month: monthName(challenge.startDate, locale) })}
      </AppText>
      <View style={styles.recapRing}>
        <Ring fraction={percent / 100} color={c.primary} />
      </View>
      <AppText variant="title" style={styles.centered}>
        {title}
      </AppText>
      <AppText variant="body" tone="muted" style={[styles.centered, styles.gapXs]}>
        {first && firstProgress
          ? `${words.title} · ${t('monthlyChallenge.card.count', {
              done: formatRequirementValue(first.trackingKey, Math.min(firstProgress.done, first.target), locale),
              target: formatRequirementValue(first.trackingKey, first.target, locale),
            })}`
          : words.title}
      </AppText>

      <ChangingStars from={stars.from} to={stars.to} />
      <AppText variant="label" tone="muted" style={[styles.centered, styles.gapSm]}>
        {recap.previousStreak > 0 ? `${starLine} ${t('monthlyChallenge.moments.streakReset')}` : starLine}
      </AppText>
      {stars.stepDown && <StepDownLine stepDown={stars.stepDown} starName={words.starName} />}

      {/* Straight to what is next: the miss is the start of a month, not its end. */}
      {next && nextMonth && (
        <View style={[styles.next, { backgroundColor: c.primarySoft }]}>
          <AppText variant="overline" tone="primary">
            {t('monthlyChallenge.moments.newChallenge', { month: nextMonth })}
          </AppText>
          <AppText variant="titleSm" style={styles.gapXs}>
            {nextWords.title}
          </AppText>
          <AppText variant="caption" tone="muted" style={styles.gapTiny}>
            {`${t('monthlyChallenge.detail.starChallenge', { count: next.starLevel })} · ${next.baseXPReward.toLocaleString(locale)} XP`}
          </AppText>
        </View>
      )}

      <PrimaryButton
        label={nextMonth ? t('monthlyChallenge.moments.recapButton', { month: nextMonth }) : t('ui.continue')}
        onPress={close}
        buttonRef={buttonRef}
      />
    </Frame>
  );
}

const styles = StyleSheet.create({
  centered: { textAlign: 'center' },
  gapXs: { marginTop: space.xs },
  gapSm: { marginTop: space.sm },
  gapTiny: { marginTop: 2 },
  medal: { width: 96, height: 96, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  stars: { flexDirection: 'row', justifyContent: 'center', gap: space.xs, marginTop: space.lg },
  star: { width: 30, height: 30 },
  starOver: { alignItems: 'center', justifyContent: 'center' },
  stepDown: { flexDirection: 'row', alignItems: 'flex-start', marginTop: space.md },
  stepIcon: { marginTop: 2 },
  stepText: { marginLeft: space.sm, flexShrink: 1 },
  earned: { marginTop: space.lg, paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: radius.md },
  row: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  flexText: { flex: 1, marginRight: space.md },
  divider: { marginVertical: space.xs },
  multiplier: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: space.md },
  multiplierText: { marginLeft: space.xs, flexShrink: 1 },
  recapRing: { alignItems: 'center', marginTop: space.lg, marginBottom: space.lg },
  next: { marginTop: space.xl, padding: space.lg, borderRadius: radius.md },
});
