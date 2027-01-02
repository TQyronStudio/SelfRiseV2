/**
 * The Journal's TODAY card (migration E12, from the Design Lab's JournalConcept):
 * the day's count against the daily three, three segments, the streak flame and
 * number, the bonus road after the third entry (⭐ 4, 🔥 8, 👑 13), the longest
 * streak and the milestone badges (they open the statistics).
 *
 * R-13: the third entry completes the day HERE — the segments turn green, the
 * card glows once, the sunrise with its haptic (DayDoneSunrise) — instead of a
 * "congratulations" window. What it brings, the streak and the road, comes after
 * the sunrise (useDayDone). The rules: src/screens/journal/journalDayLogic.ts.
 *
 * A new entry comes as a light from the writing sheet (useEntryLight): the card counts it when
 * the light is there (entryLights), and tells it where its places are (`spots`). In a segment
 * the light runs on ahead of the filling; a point of the road swells and sends one wave. Both
 * are wound up as the light sets off, on one clock with it (lightClock): JavaScript is busy
 * storing the entry just as it lands.
 *
 * 🚨 Nothing above the segments and the road may change its height as an entry comes: the light
 * flies to where its place stood when it set off (Sentence).
 */
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Animated as RNAnimated, Easing as RNEasing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { fixed, fonts, motion, radius, space, withAlpha } from '@/src/design/tokens';
import { journalMilestoneAt, JOURNAL_DAILY_GOAL } from '@/src/utils/journalXp';
import {
  dayCountWords,
  dayStatusKey,
  nextMilestone,
  bonusesOpen,
  ROAD_FIRST,
  ROAD_LAST,
  roadProgress,
} from '@/src/screens/journal/journalDayLogic';
import {
  along,
  AppText,
  Arrive,
  Bloom,
  Divider,
  FlameState,
  HelpLink,
  InlineIcon,
  PressableScale,
  ProgressBar,
  RestSignal,
  RollingNumber,
  runLightClock,
  SignatureIcon,
  StreakFlame,
  Surface,
  swell,
  Unfold,
} from '@/src/components/ui';
import { canRoll } from '@/src/components/ui/rollingNumberLogic';
import { FLIGHT_MS } from '@/src/components/home/habitLights';
import { type EntryLights, LOOK_MS } from './entryLights';
import { useDayDone, useHeld } from './useDayDone';
import type { DaySpots } from './useEntryLight';

const HEAD_HEIGHT = 20;
const SEGMENT_HEIGHT = 10;
const SEGMENT_GAP = 6;
/** The light in a segment: the spark that flew here (HabitLightLayer), and its shine behind it. */
const SPARK = 12;
const SHINE = 34;
/** The filling waits so far outside its segment: right at the edge a pixel of it shows. */
const OUTSIDE = 2;
/** The light has landed, and what it has lit has settled. */
const SCENE_MS = FLIGHT_MS + motion.fill;
/** The third light comes to the end of its segment, and the two before it turn green with it: by the dawn. */
const GREEN_BY_MS = FLIGHT_MS + LOOK_MS;
const TURNS_MS = 240;
const filling = RNEasing.out(RNEasing.cubic);

interface TodayCardProps {
  /** Today's entries, as stored. */
  count: number;
  /** A new entry on its way here: what the card counts meanwhile. */
  entryLights: EntryLights;
  /** Filled in here: where each place of the day is drawn. */
  spots: DaySpots;
  streak: number;
  longest: number;
  flame: FlameState;
  onWarmed: () => void;
  frozen: boolean;
  stars: number;
  flames: number;
  crowns: number;
  onOpenStats: () => void;
  rest: RestSignal;
  bottomInset: number;
}

export function TodayCard({
  count: stored,
  entryLights,
  spots,
  streak,
  longest,
  flame,
  onWarmed,
  frozen,
  stars,
  flames,
  crowns,
  onOpenStats,
  rest,
  bottomInset,
}: TodayCardProps) {
  const { c } = useDesign();
  const { t } = useI18n();
  const focused = useIsFocused();
  const count = useSyncExternalStore(entryLights.subscribe, () => entryLights.shown(stored));
  useEffect(() => entryLights.settle(stored), [entryLights, stored]);
  const coming = useSyncExternalStore(entryLights.subscribe, () => entryLights.coming(stored));
  const clock = coming?.clock ?? null;
  // Never stopped, whatever the card shows meanwhile: the light is flying on it too.
  useEffect(() => {
    if (clock) runLightClock(clock, SCENE_MS);
  }, [clock]);
  const [segmentWidth, setSegmentWidth] = useState(0);
  const complete = count >= JOURNAL_DAILY_GOAL;

  const { glow, streakWaits, roadWaits } = useDayDone(count, stored, focused, entryLights.seenAt);
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));
  const days = useHeld(streak, streakWaits);
  const best = useHeld(longest, streakWaits);
  // They come with the road, after the sunrise, never in the frame the light lands in.
  const bonuses = useHeld(
    bonusesOpen({ longest, badges: stars + flames + crowns, count }),
    streakWaits || roadWaits
  );
  // What comes while the card is on screen opens; what was there before it just stands.
  const [here, setHere] = useState(false);
  useEffect(() => setHere(true), []);

  /**
   * A number of the card, and the moment it rolls: as the light that brings it lands. `first`:
   * the entry that brings the number itself; there is none to roll from.
   */
  const rolling = (text: (entries: number) => string, first = 0) => {
    if (clock && coming && count <= coming.place && coming.place > first) {
      const next = text(coming.place);
      // With a digit more it waits for JavaScript, and is swapped then (RollingNumber).
      if (canRoll(text(coming.place - 1), next)) {
        return { text: next, on: { clock, at: FLIGHT_MS } };
      }
    }
    return { text: text(count) };
  };

  const says = (entries: number) => {
    const status = dayStatusKey(entries);
    return 'count' in status ? t(status.key, { count: status.count }) : t(status.key);
  };
  const over = Math.max(0, count - JOURNAL_DAILY_GOAL);
  // Under the cover that turns them green (below), the first two keep their colour until then.
  const turning = coming?.place === JOURNAL_DAILY_GOAL ? clock : null;

  return (
    <Surface style={styles.card}>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: c.successSoft }, glowStyle]}
      />
      <View style={styles.row}>
        <View style={styles.flex}>
          <View style={styles.head}>
            <AppText variant="overline" tone="primary">
              {t('journal.today')}
            </AppText>
            {/* Three a day, ⭐ 🔥 👑 at 4 / 8 / 13. */}
            <View style={styles.help}>
              <HelpLink topic="journalDay" bottomInset={bottomInset} />
            </View>
          </View>
          <View
            accessible
            accessibilityLabel={dayCountWords(t, count)}
            style={styles.countRow}
          >
            {/* The day stays three of three, what is over it has the chip: "4/3" is no count. */}
            <RollingNumber
              {...rolling(entries => `${Math.min(entries, JOURNAL_DAILY_GOAL)}`)}
              variant="number"
            />
            <AppText variant="title" tone="faint" style={styles.of}>
              {`/${JOURNAL_DAILY_GOAL}`}
            </AppText>
            {over > 0 && (
              <Arrive from="nothing" duration={220} still={!here}>
                <View style={[styles.plusChip, { backgroundColor: c.rewardSoft }]}>
                  <RollingNumber
                    {...rolling(entries => `+${entries - JOURNAL_DAILY_GOAL}`, ROAD_FIRST)}
                    variant="caption"
                    tone="reward"
                    rollIn={false}
                    style={styles.bold}
                  />
                </View>
              </Arrive>
            )}
          </View>
          <Sentence
            // Writing is locked: "3 to go today" would ask for the impossible.
            text={frozen ? t('journal.progress.waitsForFlame') : says(count)}
            tone={complete ? 'success' : 'muted'}
            others={[0, JOURNAL_DAILY_GOAL, ROAD_FIRST].map(says)}
          />
        </View>
        <View style={styles.streakBox}>
          <StreakFlame
            state={flame}
            onWarmed={onWarmed}
            size={60}
            rest={rest}
            label={frozen ? t('journal.frozenStreak') : t('journal.currentStreak')}
          />
          <View style={styles.streakText}>
            <RollingNumber
              text={`${days}`}
              variant="number"
              align="right"
              style={frozen ? { color: c.ice } : undefined}
            />
            <AppText variant="caption" style={{ color: frozen ? c.ice : c.textMuted }}>
              {frozen ? t('journal.frozenStreak') : t('journal.currentStreak')}
            </AppText>
          </View>
        </View>
      </View>

      <View
        style={styles.segments}
        onLayout={e =>
          setSegmentWidth(
            (e.nativeEvent.layout.width - (JOURNAL_DAILY_GOAL - 1) * SEGMENT_GAP) / JOURNAL_DAILY_GOAL
          )
        }
      >
        {Array.from({ length: JOURNAL_DAILY_GOAL }, (_, i) => (
          <View
            key={i}
            ref={node => {
              spots.current.set(i + 1, node);
            }}
            collapsable={false}
            style={styles.flex}
          >
            <ProgressBar
              progress={count > i ? 1 : 0}
              colors={
                complete && !(turning && streakWaits && i < JOURNAL_DAILY_GOAL - 1)
                  ? [c.success, c.success]
                  : c.primaryGradient
              }
              height={SEGMENT_HEIGHT}
            />
            {turning && i < JOURNAL_DAILY_GOAL - 1 && (
              <RNAnimated.View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  styles.arriving,
                  {
                    backgroundColor: c.success,
                    opacity: along(turning, [GREEN_BY_MS - TURNS_MS, GREEN_BY_MS], [0, 1]),
                  },
                ]}
              />
            )}
            {clock && coming?.place === i + 1 && (
              <ArrivingFill
                clock={clock}
                width={segmentWidth}
                light={coming.color}
                colors={
                  complete || coming.place === JOURNAL_DAILY_GOAL
                    ? [c.success, c.success]
                    : c.primaryGradient
                }
              />
            )}
          </View>
        ))}
      </View>

      {complete && bonuses && !roadWaits && (
        <Unfold still={!here}>
          <BonusRoad count={count} spots={spots} clock={clock} coming={coming?.place ?? null} />
        </Unfold>
      )}

      <AppText variant="caption" tone="faint" style={styles.longest}>
        {`${t('journal.longestStreak')} · ${best}`}
      </AppText>

      {bonuses && (
        <>
          <Divider style={styles.divider} />
          <PressableScale
            onPress={onOpenStats}
            pressScale={0.98}
            accessibilityLabel={`${t('journal.stats.milestoneBadges')}: ${t('journal.iconNames.star')} ${stars}, ${t('journal.iconNames.flame')} ${flames}, ${t('journal.iconNames.crown')} ${crowns}`}
            style={styles.badges}
          >
            <AppText variant="caption" tone="muted" style={styles.flex}>
              {t('journal.stats.milestoneBadges')}
            </AppText>
            {(
              [
                ['star', stars],
                ['flame', flames],
                ['crown', crowns],
              ] as const
            ).map(([kind, n]) => (
              <View key={kind} style={styles.badge}>
                <SignatureIcon name={kind} size={18} />
                <RollingNumber text={`${n}`} variant="caption" style={styles.badgeCount} />
              </View>
            ))}
            <Ionicons name="chevron-forward" size={16} color={c.textFaint} />
          </PressableScale>
        </>
      )}
    </Surface>
  );
}

/**
 * The sentence under the day's count. Its place is as high as the highest of the day's sentences:
 * with large text one has a line more than another, and as the entry came, the segment its light
 * was landing on moved by that line.
 */
function Sentence({
  text,
  tone,
  others,
}: {
  text: string;
  tone: 'success' | 'muted';
  others: string[];
}) {
  return (
    <View style={styles.sentence}>
      {others.map((other, i) => (
        <View
          key={i}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.reserved}
        >
          <AppText variant="label">{other}</AppText>
        </View>
      ))}
      <AppText variant="label" tone={tone} style={styles.flex}>
        {text}
      </AppText>
    </View>
  );
}

/** The light runs on through its segment, which fills up behind it. This covers the ProgressBar,
 *  which does the same once JavaScript knows of the entry. */
function ArrivingFill({
  clock,
  width,
  light,
  colors,
}: {
  clock: RNAnimated.Value;
  width: number;
  light: string;
  colors: readonly [string, string];
}) {
  const runs = [FLIGHT_MS, SCENE_MS] as const;
  const goesOut = along(clock, [FLIGHT_MS + motion.fill * 0.35, SCENE_MS], [1, 0]);
  return (
    <>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.arriving]}>
        <RNAnimated.View
          style={[
            StyleSheet.absoluteFill,
            { transform: [{ translateX: along(clock, runs, [-width - OUTSIDE, 0], filling) }] },
          ]}
        >
          <LinearGradient
            colors={colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.flex, styles.arriving]}
          />
          <RNAnimated.View style={[styles.shine, { opacity: goesOut }]}>
            <LinearGradient
              colors={[withAlpha(fixed.white, 0), withAlpha(fixed.white, 0.8)]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.flex}
            />
          </RNAnimated.View>
        </RNAnimated.View>
      </View>
      <RNAnimated.View
        pointerEvents="none"
        style={[
          styles.spark,
          {
            boxShadow: `0px 0px 14px 4px ${withAlpha(light, 0.75)}`,
            opacity: RNAnimated.multiply(goesOut, along(clock, [FLIGHT_MS - 1, FLIGHT_MS], [0, 1])),
            transform: [
              {
                translateX: along(
                  clock,
                  runs,
                  [(SEGMENT_HEIGHT - SPARK) / 2, width - (SEGMENT_HEIGHT + SPARK) / 2],
                  filling
                ),
              },
            ],
          },
        ]}
      />
    </>
  );
}

/** Positions 4–13 after the daily three: ⭐ at 4, 🔥 at 8, 👑 at 13. */
function BonusRoad({
  count,
  spots,
  clock,
  coming,
}: {
  count: number;
  spots: DaySpots;
  /** Of the light on its way, and the place it goes to. */
  clock: RNAnimated.Value | null;
  coming: number | null;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const positions = Array.from(
    { length: ROAD_LAST - ROAD_FIRST + 1 },
    (_, i) => i + ROAD_FIRST
  );
  const next = nextMilestone(count);

  return (
    <Animated.View entering={FadeIn.duration(400)} style={styles.road}>
      <View style={styles.roadHead}>
        <AppText variant="overline" tone="reward" style={styles.flex}>
          {t('journal.bonusRoad.title')}
        </AppText>
        <AppText
          variant="caption"
          tone="muted"
          {...(next
            ? {
                accessibilityLabel: `${t('journal.bonusRoad.toNext', { count: next.left })} ${t(`journal.iconNames.${next.kind}`)}`,
              }
            : null)}
        >
          {next ? (
            <>
              {t('journal.bonusRoad.toNext', { count: next.left })}{' '}
              <InlineIcon name={next.kind} />
            </>
          ) : (
            t('journal.bonusRoad.allCollected')
          )}
        </AppText>
      </View>
      <View style={styles.roadTrackBox}>
        <View style={[styles.roadTrack, { backgroundColor: c.track }]} />
        <RoadFill progress={roadProgress(count)} color={c.reward} />
        <View style={styles.roadNodes}>
          {positions.map(pos => (
            <RoadSpot
              key={pos}
              kind={journalMilestoneAt(pos)}
              reached={count >= pos}
              // Past the last point every further light comes to it.
              clock={coming !== null && Math.min(coming, ROAD_LAST) === pos ? clock : null}
              spot={node => {
                spots.current.set(pos, node);
              }}
            />
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

/** A point of the road. As its light comes in (`clock`), it lights up, swells and sends one wave. */
function RoadSpot({
  kind,
  reached,
  clock,
  spot,
}: {
  kind: ReturnType<typeof journalMilestoneAt>;
  reached: boolean;
  clock: RNAnimated.Value | null;
  spot: (node: View | null) => void;
}) {
  const { c } = useDesign();
  const face = (lit: boolean) =>
    kind ? (
      <View
        style={[
          styles.roadMilestone,
          { backgroundColor: lit ? c.rewardSoft : c.surface, borderColor: lit ? c.reward : c.track },
        ]}
      >
        <View style={{ opacity: lit ? 1 : 0.45 }}>
          <SignatureIcon name={kind} size={15} />
        </View>
      </View>
    ) : (
      <View
        style={[
          styles.roadDot,
          { backgroundColor: lit ? c.reward : c.surface, borderColor: lit ? c.reward : c.track },
        ]}
      />
    );
  return (
    <View ref={spot} collapsable={false} style={styles.roadSpot}>
      {clock && <Bloom clock={clock} at={FLIGHT_MS} color={c.reward} />}
      <RNAnimated.View style={clock && { transform: [{ scale: swell(clock, FLIGHT_MS, 1.6) }] }}>
        {face(reached)}
        {clock && (
          <RNAnimated.View
            style={[StyleSheet.absoluteFill, { opacity: along(clock, [FLIGHT_MS, FLIGHT_MS + 50], [0, 1]) }]}
          >
            {face(true)}
          </RNAnimated.View>
        )}
      </RNAnimated.View>
    </View>
  );
}

function RoadFill({ progress, color }: { progress: number; color: string }) {
  const width = useSharedValue(0);
  const fill = useSharedValue(0);
  useEffect(() => {
    fill.value = withTiming(progress, { duration: 600, easing: Easing.out(Easing.cubic) });
  }, [progress, fill]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: (fill.value - 1) * width.value }],
  }));
  return (
    <View
      style={styles.roadFillClip}
      onLayout={e => {
        width.value = e.nativeEvent.layout.width;
      }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color }, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: space.xxl,
    overflow: 'hidden',
  },
  flex: {
    flex: 1,
  },
  bold: {
    fontFamily: fonts.bold,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    height: HEAD_HEIGHT,
  },
  help: {
    marginLeft: space.md,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 2,
  },
  of: {
    // One number, one typeface.
    fontFamily: fonts.semibold,
    marginLeft: 2,
    marginBottom: 4,
  },
  plusChip: {
    marginLeft: space.sm,
    marginBottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  sentence: {
    flexDirection: 'row',
    marginTop: 2,
  },
  // As wide as the sentence, and beside it takes no room.
  reserved: {
    width: '100%',
    marginRight: '-100%',
    opacity: 0,
  },
  // One line with today's count: both numbers start right under the headline.
  streakBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: HEAD_HEIGHT + 2,
  },
  streakText: {
    alignItems: 'flex-end',
  },
  segments: {
    flexDirection: 'row',
    gap: SEGMENT_GAP,
    marginTop: space.lg,
  },
  arriving: {
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  shine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: SHINE,
  },
  spark: {
    position: 'absolute',
    top: (SEGMENT_HEIGHT - SPARK) / 2,
    width: SPARK,
    height: SPARK,
    borderRadius: radius.pill,
    backgroundColor: fixed.white,
  },
  longest: {
    marginTop: space.md,
  },
  divider: {
    marginTop: space.lg,
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: space.md,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: space.md,
  },
  badgeCount: {
    fontFamily: fonts.semibold,
    marginLeft: 3,
  },
  road: {
    marginTop: space.lg,
  },
  roadHead: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roadTrackBox: {
    height: 26,
    marginTop: space.sm,
    justifyContent: 'center',
  },
  roadTrack: {
    position: 'absolute',
    left: 11,
    right: 11,
    height: 3,
    borderRadius: radius.xs,
  },
  roadFillClip: {
    position: 'absolute',
    left: 11,
    right: 11,
    height: 3,
    borderRadius: radius.xs,
    overflow: 'hidden',
  },
  roadNodes: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roadSpot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  roadDot: {
    width: 10,
    height: 10,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  roadMilestone: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
