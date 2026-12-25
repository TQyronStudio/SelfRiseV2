/**
 * Monthly challenge — the detail as ONE page (migration E17, decision R-36; from
 * the Design Lab's ChallengeDetailConcept.tsx, kolo 36). It grows out of the
 * card on Home and returns into it (DetailFrame). Replaces the old window with
 * three tabs (MonthlyChallengeDetailModal + MonthlyProgressCalendar).
 *
 * Top to bottom: which challenge, its ring and the days left; ONE sentence about
 * the pace (it replaces the old "Tips" tab — the only tip that matters is what
 * is left); what it takes, with the 25/50/75 % milestones and the XP they pay;
 * the month as a calendar in four shades (no percent legend); what finishing
 * pays; the star level of every area, with a quiet "i" (help topic `stars`).
 *
 * Live (Dead Modal Syndrome, Monthly-Challenges.md): progress and the day
 * snapshots reload on `monthly_progress_updated`, the levels on
 * `star_level_changed`. Never shown: baselines, scaling, template "bonuses",
 * and never "next month N stars" — stars belong to an area, and the next
 * challenge is usually from another one.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { fonts, radius, space } from '@/src/design/tokens';
import { CHALLENGE_MILESTONES } from '@/src/constants/gamification';
import { addAppEventListener } from '@/src/utils/appEvents';
import { today as todayString } from '@/src/utils/date';
import {
  MonthlyChallenge,
  MonthlyChallengeProgress,
} from '@/src/types/gamification';
import {
  DailyProgressSnapshot,
  MonthlyProgressTracker,
} from '@/src/services/monthlyProgressTracker';
import { MonthlyChallengeService } from '@/src/services/monthlyChallengeService';
import { StarRatingService } from '@/src/services/starRatingService';
import { monthReward } from '@/src/services/monthlyStreak';
import {
  calendarDailyTarget,
  calendarDayLevel,
  challengeDay,
  challengePace,
  completionPercent,
  DayLevel,
  formatRequirementValue,
  Pace,
  requirementProgress,
  requirementShare,
} from '@/src/services/monthlyChallengeRules';
import {
  AppText,
  Chip,
  DetailFrame,
  DetailRect,
  DetailScroll,
  Divider,
  HelpHost,
  HelpLink,
  PageTopBar,
  PageTopSpace,
  ProgressBar,
  Ring,
  Stars,
  typeStyle,
} from '@/src/components/ui';
import {
  CHALLENGE_AREAS,
  ChallengeArea,
  isWarmUp,
  useBalanceMeasuring,
  useChallengeWords,
} from './challengeWords';
import { challengeFrom } from '@/src/services/challengeMetrics';

const MAX_WIDTH = 640;

interface ChallengeDetailProps {
  challenge: MonthlyChallenge;
  /** What the card knew when it was tapped; the detail keeps it live itself. */
  progress: MonthlyChallengeProgress;
  origin: DetailRect;
  size: { width: number; height: number };
  bottomInset: number;
  onClosed: () => void;
}

export function ChallengeDetail({
  challenge,
  progress,
  origin,
  size,
  bottomInset,
  onClosed,
}: ChallengeDetailProps) {
  const { t } = useI18n();
  const { c } = useDesign();
  // The detail covers the whole page, the status bar too: its content starts below it.
  const insets = useSafeAreaInsets();
  return (
    <DetailFrame origin={origin} size={size} onClosed={onClosed}>
      {(close, p) => (
        <HelpHost bottomInset={bottomInset}>
          <DetailScroll
            p={p}
            close={close}
            contentContainerStyle={[
              styles.content,
              {
                paddingTop: insets.top, // PageTopSpace brings its own offset
                paddingBottom: bottomInset + space.xxl,
              },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <PageTopSpace />
            <ChallengeDetailBody
              challenge={challenge}
              initialProgress={progress}
              bottomInset={bottomInset}
            />
          </DetailScroll>
          {/* The content scrolls under the status bar: a strip keeps the clock readable. */}
          <View
            pointerEvents="none"
            style={[
              styles.statusStrip,
              { height: insets.top, backgroundColor: c.surface },
            ]}
          />
          <PageTopBar onClose={close} label={t('common.close')} topInset={insets.top} raised />
        </HelpHost>
      )}
    </DetailFrame>
  );
}

/** The detail's data, kept live while it is open. */
function useLiveChallenge(
  challenge: MonthlyChallenge,
  initialProgress: MonthlyChallengeProgress
) {
  const [progress, setProgress] = useState(initialProgress);
  const [snapshots, setSnapshots] = useState<Record<
    string,
    DailyProgressSnapshot
  > | null>(null);
  const [levels, setLevels] = useState<Record<ChallengeArea, number> | null>(
    null
  );
  const [monthsBefore, setMonthsBefore] = useState<number | null>(null);
  // Missed challenges of this area in a row so far: only from the second one
  // on can a month under 70 % cost a star (StarRatingService, E32).
  const [missesBefore, setMissesBefore] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    const loadSnapshots = () =>
      MonthlyProgressTracker.getChallengeSnapshots(challenge)
        .then(list => {
          if (!alive) return;
          const byDate: Record<string, DailyProgressSnapshot> = {};
          for (const s of list) byDate[s.date] = s;
          setSnapshots(byDate);
        })
        .catch(error =>
          console.error('ChallengeDetail: snapshots failed:', error)
        );
    const loadProgress = () =>
      MonthlyProgressTracker.getChallengeProgress(challenge.id)
        .then(fresh => {
          if (alive && fresh) setProgress(fresh);
        })
        .catch(error =>
          console.error('ChallengeDetail: progress failed:', error)
        );
    const loadLevels = () =>
      StarRatingService.getCurrentStarRatings()
        .then(r => {
          if (alive) {
            setLevels({
              habits: r.habits,
              journal: r.journal,
              goals: r.goals,
              consistency: r.consistency,
            });
          }
        })
        .catch(error =>
          console.error('ChallengeDetail: star levels failed:', error)
        );

    loadSnapshots();
    loadLevels();
    StarRatingService.getConsecutiveFailures(challenge.category)
      .then(n => {
        if (alive) setMissesBefore(n);
      })
      .catch(error =>
        console.error('ChallengeDetail: missed challenges failed:', error)
      );
    MonthlyChallengeService.getCompletedMonthsInRowBefore(
      challenge.startDate.substring(0, 7)
    )
      .then(n => {
        if (alive) setMonthsBefore(n);
      })
      .catch(error =>
        console.error('ChallengeDetail: month streak failed:', error)
      );

    const subs = [
      addAppEventListener('monthly_progress_updated', (event: any) => {
        if (event?.challengeId !== challenge.id) return;
        loadProgress();
        loadSnapshots();
      }),
      addAppEventListener('monthly_challenge_completed', (event: any) => {
        if (event?.challengeId === challenge.id) loadProgress();
      }),
      addAppEventListener('star_level_changed', () => {
        loadLevels();
      }),
    ];
    return () => {
      alive = false;
      subs.forEach(s => s.remove());
    };
  }, [challenge]);

  return { progress, snapshots, levels, monthsBefore, missesBefore };
}

function ChallengeDetailBody({
  challenge,
  initialProgress,
  bottomInset,
}: {
  challenge: MonthlyChallenge;
  initialProgress: MonthlyChallengeProgress;
  bottomInset: number;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const words = useChallengeWords(challenge);
  const { progress, snapshots, levels, monthsBefore, missesBefore } = useLiveChallenge(
    challenge,
    initialProgress
  );

  const requirements = challenge.requirements.map(r =>
    requirementProgress(r, progress.progress)
  );
  // Whole percent rounded DOWN, like the tracker: the ring never says 100
  // before the challenge is done (E32).
  const share = completionPercent(requirements) / 100;
  const { day, days } = challengeDay(
    challenge.startDate,
    challenge.endDate,
    todayString()
  );
  // The pace measures the challenge's OWN days (E32): one made on day 10 is
  // not a third behind on its first day. The calendar keeps the whole month.
  const ownDays = challengeDay(
    challengeFrom(challenge.startDate, challenge.createdAt),
    challenge.endDate,
    todayString()
  );
  const pace = challengePace(requirements, ownDays.day, ownDays.days);
  const finished = progress.isCompleted || pace.state === 'done';
  const warmUp = isWarmUp(challenge);
  const area = challenge.category as ChallengeArea;
  const areaName = t(`monthlyChallenge.detail.categoryName.${area}`);
  // The area's level as the app keeps it (already raised once a challenge is finished).
  const level = levels?.[area] ?? challenge.starLevel;
  const reward = monthReward(challenge.baseXPReward, (monthsBefore ?? 0) + 1);
  const xp = (value: number) => `${value.toLocaleString(locale)} XP`;
  const measuring = useBalanceMeasuring(challenge, progress);
  // Can this month cost a star? Never for a warm-up or at 1 star, and only
  // when this area already missed its last challenge (the first miss keeps
  // the level). Until that is known, no promise either way.
  const levelAtRisk =
    !warmUp && level > 1 && missesBefore !== null && missesBefore >= 1;
  const paceLine = finished
    ? t('monthlyChallenge.detail.pace.done')
    : measuring === undefined
      ? ''
      : measuring !== null
      ? t('monthlyChallenge.detail.pace.measuring', { count: measuring })
      : paceSentence(t, pace, challenge, progress, locale, levelAtRisk);

  return (
    <>
      <AppText
        variant="overline"
        tone="primary"
        style={{ marginTop: space.md }}
      >
        {`${t('monthlyChallenge.title')} · ${words.area}`}
      </AppText>
      {/* wordFit: a long German word shrinks to fit instead of breaking
          mid-word on Android ("Beständigkeits-Meiste|r", E32). */}
      <AppText variant="display" wordFit style={{ marginTop: space.xs }}>
        {words.title}
      </AppText>
      <AppText variant="body" tone="muted" style={{ marginTop: space.xs }}>
        {words.description}
      </AppText>

      {/* How far, and how long there is */}
      <View style={styles.hero}>
        <Ring fraction={share} color={finished ? c.success : c.primary} />
        <View style={styles.heroSide}>
          <Stars count={challenge.starLevel} size={16} />
          <AppText variant="label" tone="muted" style={{ marginTop: 2 }}>
            {words.starName(challenge.starLevel)}
          </AppText>
          <View style={{ marginTop: space.md }}>
            {finished ? (
              <Chip
                icon="checkmark-circle"
                label={t('monthlyChallenge.detail.done')}
                tone="success"
              />
            ) : (
              <Chip
                icon="time-outline"
                label={t('monthlyChallenge.detail.daysLeft', {
                  count: pace.daysLeft,
                })}
                tone="primary"
              />
            )}
          </View>
        </View>
      </View>

      {/* The one sentence that matters: the pace */}
      <AppText variant="titleSm" italic style={{ marginTop: space.lg }}>
        {paceLine}
      </AppText>

      {/* What it takes */}
      <SectionTitle>{t('monthlyChallenge.detail.requirements')}</SectionTitle>
      <View
        style={[
          styles.card,
          { backgroundColor: c.surfaceRaised, borderColor: c.border },
        ]}
      >
        {challenge.requirements.map((requirement, i) => {
          const value = requirements[i]!;
          return (
            <View
              key={requirement.trackingKey + i}
              style={i > 0 && { marginTop: space.lg }}
            >
              <View style={styles.spaceBetween}>
                <AppText variant="label" style={styles.flexText}>
                  {words.requirement(i)}
                </AppText>
                <AppText variant="numberSm">
                  {measuring !== null &&
                  requirement.trackingKey === 'balance_score'
                    ? measuring === undefined
                      ? ''
                      : t('monthlyChallenge.detail.measuring')
                    : t('monthlyChallenge.card.count', {
                        done: formatRequirementValue(
                          requirement.trackingKey,
                          Math.min(value.done, requirement.target),
                          locale
                        ),
                        target: formatRequirementValue(
                          requirement.trackingKey,
                          requirement.target,
                          locale
                        ),
                      })}
                </AppText>
              </View>
              <ProgressBar
                progress={requirementShare(value)}
                colors={finished ? [c.success, c.success] : c.primaryGradient}
                delay={250}
                style={{ marginTop: space.sm }}
              />
            </View>
          );
        })}
        <Milestones share={share} progress={progress} />
      </View>

      {/* The month */}
      <SectionTitle>{t('monthlyChallenge.detail.calendar')}</SectionTitle>
      <MonthCalendar
        challenge={challenge}
        day={day}
        days={days}
        ownDays={ownDays.days}
        snapshots={snapshots}
      />

      {/* What finishing pays */}
      <SectionTitle>
        {finished
          ? t('monthlyChallenge.detail.earned')
          : t('monthlyChallenge.detail.reward')}
      </SectionTitle>
      <View
        style={[
          styles.card,
          { backgroundColor: c.surfaceRaised, borderColor: c.border },
        ]}
      >
        <View style={styles.spaceBetween}>
          <View style={styles.flexText}>
            <AppText variant="number" tone="reward">
              {xp(reward.total)}
            </AppText>
          </View>
          <Stars count={challenge.starLevel} />
        </View>
        <Divider style={{ marginTop: space.md }} />
        {/* The sum is broken down only when it has parts: alone, the base is the number above. */}
        {monthsBefore !== null && reward.streakBonus > 0 && (
          <View style={styles.row}>
            <AppText variant="label" tone="muted" style={styles.flexText}>
              {t('monthlyChallenge.detail.starChallenge', {
                count: challenge.starLevel,
              })}
            </AppText>
            <AppText variant="numberSm">{xp(reward.base)}</AppText>
          </View>
        )}
        {/* The streak and the level wait for their numbers: never a wrong line
            that flips a moment later (no bonus shown, then a bonus). */}
        {monthsBefore !== null && reward.streakBonus > 0 && <Divider />}
        {monthsBefore === null ? null : reward.streakBonus > 0 ? (
          <View style={styles.row}>
            <AppText variant="label" tone="muted" style={styles.flexText}>
              {t('monthlyChallenge.detail.streak', {
                count: (monthsBefore ?? 0) + 1,
                percent: Math.round(reward.streakShare * 100),
              })}
            </AppText>
            <AppText variant="numberSm" tone="reward">
              {`+${xp(reward.streakBonus)}`}
            </AppText>
          </View>
        ) : (
          !finished && (
            <View style={styles.row}>
              <AppText variant="label" tone="muted" style={styles.flexText}>
                {t('monthlyChallenge.detail.streakHint')}
              </AppText>
            </View>
          )
        )}
        {(warmUp || levels) && (
          <AppText
            variant="caption"
            tone="muted"
            style={{ marginTop: space.sm }}
          >
            {warmUp
              ? t('monthlyChallenge.detail.warmUp')
              : finished
                ? t('monthlyChallenge.detail.starUp', {
                    category: areaName,
                    stars: level,
                    name: words.starName(level),
                  })
                : level >= 5
                  ? t('monthlyChallenge.detail.topLevel')
                  : t('monthlyChallenge.detail.levelRises', {
                      category: areaName,
                      count: level + 1,
                    })}
          </AppText>
        )}
      </View>

      {/* Star levels by area */}
      <View style={styles.levelsHead}>
        <AppText variant="title" style={{ flexShrink: 1 }}>
          {t('monthlyChallenge.detail.levels')}
        </AppText>
        <View style={{ marginLeft: space.md }}>
          <HelpLink topic="stars" bottomInset={bottomInset} />
        </View>
      </View>
      {levels && (
        <View
          style={[
            styles.card,
            { backgroundColor: c.surfaceRaised, borderColor: c.border },
          ]}
        >
          {CHALLENGE_AREAS.map((key, i) => (
            <View key={key}>
              {i > 0 && <Divider />}
              <View style={styles.row}>
                <AppText
                  variant="overline"
                  tone={key === area ? 'primary' : 'muted'}
                  style={styles.flexText}
                >
                  {t(`monthlyChallenge.categories.${key}`)}
                </AppText>
                <Stars count={levels[key]} />
              </View>
            </View>
          ))}
        </View>
      )}
    </>
  );
}

type T = ReturnType<typeof useI18n>['t'];

/** The pace in words — about the requirement that decides the month. */
function paceSentence(
  t: T,
  pace: Pace,
  challenge: MonthlyChallenge,
  progress: MonthlyChallengeProgress,
  locale: string,
  levelAtRisk: boolean
): string {
  const key = 'monthlyChallenge.detail.pace';
  const n = (value: number) => value.toLocaleString(locale);
  switch (pace.state) {
    case 'done':
      return t(`${key}.done`);
    case 'onTrack':
      return t(`${key}.onTrack`, { left: n(pace.left), count: pace.daysLeft });
    case 'behind':
      return t(`${key}.behind`, {
        left: n(pace.left),
        count: pace.daysLeft,
        perDay: n(pace.perDay),
      });
    case 'inARow':
      return t(`${key}.inARow`, { count: pace.left });
    case 'level': {
      // An average or a score: where it is and where it has to be.
      const r =
        challenge.requirements.find(
          q => (progress.progress[q.trackingKey] ?? 0) < q.target
        ) ?? challenge.requirements[0];
      if (!r) return '';
      return t(`${key}.level`, {
        now: formatRequirementValue(
          r.trackingKey,
          progress.progress[r.trackingKey] ?? 0,
          locale
        ),
        target: formatRequirementValue(r.trackingKey, r.target, locale),
      });
    }
    case 'outOfReach':
      // The star level is spoken of only when this month can really cost one
      // (E32): a warm-up, 1 star or a first miss keep it anyway — "X more
      // keeps your level" promised something that was never at stake.
      if (!levelAtRisk || pace.toKeepLevel === null) return t(`${key}.outFar`);
      if (pace.toKeepLevel === 0) return t(`${key}.outSafe`);
      return t(`${key}.out`, {
        toKeep: n(pace.toKeepLevel),
        count: pace.daysLeft,
      });
  }
}

function SectionTitle({ children }: { children: string }) {
  return (
    <AppText variant="title" style={{ marginTop: space.xxl }}>
      {children}
    </AppText>
  );
}

// ---------------------------------------------------------------------------
// Milestones — marks on the way, with what they pay
// ---------------------------------------------------------------------------

function Milestones({
  share,
  progress,
}: {
  share: number;
  progress: MonthlyChallengeProgress;
}) {
  const { c, mode } = useDesign();
  const { t } = useI18n();
  const gold = mode === 'light' ? c.rewardText : c.reward;
  return (
    <View style={styles.milestones}>
      {CHALLENGE_MILESTONES.map(milestone => {
        // Paid milestones are kept by the tracker (a latch); it checks the
        // percentage rounded DOWN — the chip never shows a mark not yet paid.
        const reached =
          progress.milestonesReached?.[milestone.at]?.reached === true ||
          Math.floor(share * 100 + 1e-9) >= milestone.at;
        const label = t('monthlyChallenge.detail.milestone', {
          percent: milestone.at,
          xp: milestone.xp,
        });
        return (
          <View
            key={milestone.at}
            accessible
            accessibilityLabel={
              reached
                ? `${label}, ${t('monthlyChallenge.detail.reached')}`
                : label
            }
            style={[
              styles.milestone,
              {
                backgroundColor: reached ? c.rewardSoft : 'transparent',
                borderColor: reached ? 'transparent' : c.border,
              },
            ]}
          >
            <Ionicons
              name={reached ? 'checkmark-circle' : 'ellipse-outline'}
              size={14}
              color={reached ? gold : c.textFaint}
              style={{ marginRight: space.xs }}
            />
            <Text
              maxFontSizeMultiplier={1.3}
              numberOfLines={1}
              style={[
                typeStyle('caption', reached ? gold : c.textMuted),
                { fontFamily: fonts.semibold },
              ]}
            >
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// The month — four shades, no legend of percentages
// ---------------------------------------------------------------------------

const SHADE: Record<DayLevel, number> = {
  none: 0,
  some: 0.22,
  good: 0.5,
  full: 1,
};

function MonthCalendar({
  challenge,
  day,
  days,
  ownDays,
  snapshots,
}: {
  challenge: MonthlyChallenge;
  day: number;
  days: number;
  /** The challenge's own days (made mid-month: fewer) — its daily share. */
  ownDays: number;
  snapshots: Record<string, DailyProgressSnapshot> | null;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const start = new Date(`${challenge.startDate}T00:00:00`);
  const primaryKey = challenge.requirements[0]?.trackingKey ?? '';
  // The even daily share of the challenge's OWN days (E32): a target fitted to
  // 21 days spread over 31 painted every day lighter than it was
  const dailyTarget = calendarDailyTarget(challenge.requirements, ownDays);
  const fill = c.primaryGradient[1];

  const { weeks, weekLetters } = useMemo(() => {
    // Monday first, like the app's other calendars.
    const offset = (start.getDay() + 6) % 7;
    const cells: (number | null)[] = [
      ...Array.from({ length: offset }, () => null),
      ...Array.from({ length: days }, (_, i) => i + 1),
    ];
    while (cells.length % 7 !== 0) cells.push(null);
    const monday = new Date(start);
    monday.setDate(start.getDate() - offset);
    return {
      weeks: Array.from({ length: cells.length / 7 }, (_, w) =>
        cells.slice(w * 7, w * 7 + 7)
      ),
      weekLetters: Array.from({ length: 7 }, (_, i) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        return d.toLocaleDateString(locale, { weekday: 'narrow' });
      }),
    };
    // `start` is derived from startDate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challenge.startDate, days, locale]);

  const dateOf = (n: number) => {
    const d = new Date(start);
    d.setDate(n);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: c.surfaceRaised, borderColor: c.border },
      ]}
    >
      <View style={styles.week}>
        {weekLetters.map((letter, i) => (
          <View key={i} style={styles.weekdayCell}>
            <AppText variant="caption" tone="faint">
              {letter}
            </AppText>
          </View>
        ))}
      </View>
      {weeks.map((week, w) => (
        <View key={w} style={styles.week}>
          {week.map((n, i) => {
            if (n === null) return <View key={i} style={styles.dayCell} />;
            const past = n <= day;
            const level: DayLevel =
              past && snapshots
                ? calendarDayLevel(
                    primaryKey,
                    snapshots[dateOf(n)],
                    dailyTarget
                  )
                : 'none';
            const today = n === day;
            return (
              <View key={i} style={styles.dayCell}>
                <View
                  style={[
                    styles.day,
                    past && level === 'none' && { backgroundColor: c.track },
                    today && { borderWidth: 1.5, borderColor: c.primary },
                  ]}
                >
                  {level !== 'none' && (
                    <View
                      style={[
                        StyleSheet.absoluteFill,
                        styles.dayShade,
                        { backgroundColor: fill, opacity: SHADE[level] },
                      ]}
                    />
                  )}
                  <Text
                    maxFontSizeMultiplier={1.2}
                    style={[
                      typeStyle(
                        'caption',
                        level === 'full'
                          ? c.onPrimary
                          : past
                            ? c.text
                            : c.textFaint
                      ),
                      level === 'full' && { fontFamily: fonts.semibold },
                    ]}
                  >
                    {n}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ))}
      <View style={styles.legend}>
        <AppText variant="caption" tone="muted">
          {t('monthlyChallenge.detail.less')}
        </AppText>
        {(['none', 'some', 'good', 'full'] as const).map(level => (
          <View
            key={level}
            style={[styles.swatch, { backgroundColor: c.track }]}
          >
            {level !== 'none' && (
              <View
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: fill, opacity: SHADE[level] },
                ]}
              />
            )}
          </View>
        ))}
        <AppText variant="caption" tone="muted">
          {t('monthlyChallenge.detail.more')}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: space.xl,
  },
  statusStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  levelsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.xxl,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.xl,
  },
  heroSide: {
    flex: 1,
    marginLeft: space.xl,
    alignItems: 'flex-start',
  },
  card: {
    marginTop: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  flexText: {
    flex: 1,
    marginRight: space.md,
  },
  row: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  milestones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    marginTop: space.lg,
  },
  milestone: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  week: {
    flexDirection: 'row',
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
    paddingBottom: space.xs,
  },
  dayCell: {
    flex: 1,
    aspectRatio: 1,
    padding: 2,
  },
  day: {
    flex: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  dayShade: {
    borderRadius: 10,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: space.xs,
    marginTop: space.md,
  },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: 4,
    overflow: 'hidden',
  },
});
