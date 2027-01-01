/**
 * The monthly challenge card on Home (migration E17, from the Design Lab's
 * HomeConcept + ChallengeCardStates.tsx, kolo 36/45). Replaces the old card,
 * the summary card and the star grid with ONE card; the rest lives in the
 * detail that grows out of it.
 *
 * - Ready: the month, the stars, the title, WHAT COUNTS, the bar, how far
 *   ("46 of 62" / Done) and which day of the month it is. The card says the
 *   requirement, not the description: "0 of 11" under a general sentence left a
 *   newcomer asking eleven of what (2027-01-01). A warm-up shows no stars: it
 *   earns none, and one of five read as a poor rating.
 * - Before its challenge (L-7) the card keeps its shape — Home does not jump:
 *   LOADING is a still skeleton that waits SKELETON_DELAY_MS (a fast load never
 *   flashes it, no shimmer — nothing on Home moves by itself but the sun, R-4);
 *   PREPARING says what is happening and that the card fills itself (no button);
 *   ERROR says what did not happen, that the progress is safe, and offers ONE way
 *   out — never the raw error text.
 * - A challenge that arrives after a VISIBLE wait (skeleton, preparing, error)
 *   fades in; on a normal start it is simply there.
 */
import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { radius, space } from '@/src/design/tokens';
import { MonthlyChallenge, MonthlyChallengeProgress } from '@/src/types/gamification';
import { today as todayString } from '@/src/utils/date';
import {
  challengeDay,
  ChallengeCardState,
  challengeShare,
  formatRequirementValue,
  requirementProgress,
  SKELETON_DELAY_MS,
} from '@/src/services/monthlyChallengeRules';
import { AppText, PressableScale, ProgressBar, Stars, Surface } from '@/src/components/ui';
import { isWarmUp, monthName, useBalanceMeasuring, useChallengeWords } from './challengeWords';

/** Big surfaces press in less than small buttons (as the journal card). */
const CARD_PRESS = 0.985;

interface ChallengeCardProps {
  challenge: MonthlyChallenge;
  progress: MonthlyChallengeProgress;
  /** The card waited for its challenge: let it fade in. */
  waited: boolean;
  onOpen: () => void;
}

export function ChallengeCard({ challenge, progress, waited, onOpen }: ChallengeCardProps) {
  const { c } = useDesign();
  const { t } = useI18n();
  const words = useChallengeWords(challenge);
  const locale = t('common.locale');
  const requirements = challenge.requirements.map(r => requirementProgress(r, progress.progress));
  const share = challengeShare(requirements);
  const done = progress.isCompleted || share >= 1;
  const first = challenge.requirements[0];
  const firstDone = first ? Math.min(progress.progress[first.trackingKey] ?? 0, first.target) : 0;
  const { day, days } = challengeDay(challenge.startDate, challenge.endDate, todayString());
  const month = t('monthlyChallenge.card.overline', { month: monthName(challenge.startDate, locale) });
  // A balance score that is still measuring says so — never "0 of 70" (R3)
  const measuring = useBalanceMeasuring(challenge, progress);
  const countText = done
    ? t('monthlyChallenge.card.done')
    : measuring === undefined
      ? ''
      : measuring !== null
        ? t('monthlyChallenge.card.measuring')
        : first
          ? t('monthlyChallenge.card.count', {
              done: formatRequirementValue(first.trackingKey, firstDone, locale),
              target: formatRequirementValue(first.trackingKey, first.target, locale),
            })
          : '';
  const dayText = t('monthlyChallenge.card.day', { day, days });

  return (
    <Animated.View {...(waited ? { entering: FadeIn.duration(320) } : null)}>
      <PressableScale
        pressScale={CARD_PRESS}
        pressDelay={60}
        onPress={onOpen}
        // The whole card in one breath — a button read as its title alone hid
        // how far and which day (VoiceOver / TalkBack).
        accessibilityLabel={[month, words.title, countText, dayText].filter(Boolean).join('. ')}
      >
        <Surface>
          <View style={styles.spaceBetween}>
            <AppText variant="overline" tone="primary" wordFit style={styles.overline}>
              {month}
            </AppText>
            {!isWarmUp(challenge) && <Stars count={challenge.starLevel} />}
          </View>
          <AppText variant="title" wordFit style={{ marginTop: space.sm }}>
            {words.title}
          </AppText>
          <AppText variant="body" tone="muted" numberOfLines={2} style={{ marginTop: space.xs }}>
            {(first && words.requirement(0)) || words.description}
          </AppText>
          <ProgressBar
            progress={share}
            colors={done ? [c.success, c.success] : c.primaryGradient}
            delay={150}
            style={{ marginTop: space.lg }}
          />
          <View style={[styles.spaceBetween, { marginTop: space.sm }]}>
            <AppText variant="caption">{countText}</AppText>
            <AppText variant="caption" tone="muted">
              {dayText}
            </AppText>
          </View>
        </Surface>
      </PressableScale>
    </Animated.View>
  );
}

export function ChallengeCardPlaceholder({
  state,
  retrying,
  onRetry,
  onShown,
}: {
  state: Exclude<ChallengeCardState, 'ready'>;
  retrying: boolean;
  onRetry: () => void;
  /** Something the user can see is on screen (skeleton, preparing, error). */
  onShown: () => void;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const errorTitle = t('monthlyChallenge.card.errorTitle');

  // The skeleton only after a beat: a quick load shows nothing but the card.
  const [skeleton, setSkeleton] = useState(false);
  useEffect(() => {
    if (state !== 'loading') {
      setSkeleton(false);
      onShown();
      return undefined;
    }
    const id = setTimeout(() => {
      setSkeleton(true);
      onShown();
    }, SKELETON_DELAY_MS);
    return () => clearTimeout(id);
    // onShown only flips a ref in the parent; a new function each render must
    // not restart the skeleton timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  useEffect(() => {
    if (state === 'error') AccessibilityInfo.announceForAccessibility(errorTitle);
  }, [state, errorTitle]);

  const preparingTitle = t('monthlyChallenge.card.preparingTitle');
  const preparingText = t('monthlyChallenge.card.preparingText');

  return (
    <View
      // Read as one: the skeleton has no words, the preparing card one message.
      accessible={state !== 'error'}
      {...(state === 'loading'
        ? { accessibilityLabel: t('monthlyChallenge.card.loadingLabel') }
        : state === 'preparing'
          ? { accessibilityLabel: `${preparingTitle}. ${preparingText}` }
          : null)}
    >
      <Surface>
        <AppText variant="overline" tone="primary" wordFit>
          {t('monthlyChallenge.card.overline', {
            month: new Date().toLocaleDateString(locale, { month: 'long' }),
          })}
        </AppText>

        {state === 'loading' && (
          <View style={{ opacity: skeleton ? 1 : 0 }}>
            <Bone width="62%" height={22} top={space.sm} color={c.track} />
            <Bone width="94%" height={12} top={space.md} color={c.track} />
            <Bone width="70%" height={12} top={space.sm} color={c.track} />
            <Bone width="100%" height={10} top={space.lg} color={c.track} />
          </View>
        )}

        {state === 'preparing' && (
          <>
            <View style={styles.titleRow}>
              <Ionicons name="calendar-outline" size={20} color={c.primary} />
              <AppText variant="title" style={styles.titleText}>
                {preparingTitle}
              </AppText>
            </View>
            <AppText variant="body" tone="muted" style={{ marginTop: space.xs }}>
              {preparingText}
            </AppText>
            {/* Where the bar will be: an outline, nothing filled yet. */}
            <View style={[styles.dashed, { borderColor: c.border }]} />
          </>
        )}

        {state === 'error' && (
          <>
            <AppText variant="title" style={{ marginTop: space.sm }}>
              {errorTitle}
            </AppText>
            <AppText variant="body" tone="muted" style={{ marginTop: space.xs }}>
              {t('monthlyChallenge.card.errorText')}
            </AppText>
            <PressableScale
              {...(retrying ? null : { onPress: onRetry })}
              accessibilityLabel={
                retrying ? t('monthlyChallenge.card.retrying') : t('monthlyChallenge.card.retry')
              }
              style={[styles.retry, { backgroundColor: c.primarySoft }]}
            >
              <Ionicons name="refresh" size={17} color={c.primary} style={{ marginRight: space.sm }} />
              <AppText variant="bodyStrong" tone="primary">
                {retrying ? t('monthlyChallenge.card.retrying') : t('monthlyChallenge.card.retry')}
              </AppText>
            </PressableScale>
          </>
        )}
      </Surface>
    </View>
  );
}

function Bone({
  width,
  height,
  top,
  color,
}: {
  width: `${number}%`;
  height: number;
  top: number;
  color: string;
}) {
  return (
    <View
      style={{ width, height, marginTop: top, borderRadius: height / 2, backgroundColor: color }}
    />
  );
}

const styles = StyleSheet.create({
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  /** Takes the room beside the stars, so a long month line can fit its words. */
  overline: {
    flex: 1,
    marginRight: space.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.sm,
  },
  titleText: {
    flexShrink: 1,
    marginLeft: space.sm,
  },
  dashed: {
    height: 10,
    marginTop: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  retry: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.lg,
    borderRadius: radius.pill,
  },
});
