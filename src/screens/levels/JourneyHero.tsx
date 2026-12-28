/**
 * The top of the levels page: the user's crystal, alive and large, and the six it grows
 * through (premium-design-plan.md 11.11, B1).
 *
 * - The page opens on the crystal; it grows shard by shard once the page has slid in.
 * - Under it stands the whole road: six crystals, each over its part of the way. A tap turns
 *   the large one into that chapter's, quickly and without a celebration (`browse`). What is
 *   reached shines; what is ahead is whole, too, only not lit yet – a promise, not a fog.
 *   On Home a faint light means "nothing done today", so "not reached" is told by the
 *   colour that is missing (`unlit`), never by less light.
 * - The words belong to the crystal: they go as it heats up and are back as it is thrown.
 *   The next milestone is the user's own: while another chapter is shown, the way back to
 *   theirs stands in its place.
 * - The user's own has the light of their day, gold when it is done, as on Home.
 * - A new level reached while the page is open plays here as on Home.
 * - The loop rests while the page scrolls, once the crystal is off the screen, behind another
 *   page and behind a window (`running`, `paused`).
 */
import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Animated as RNAnimated, StyleSheet, Text, View } from 'react-native';
import { type SharedValue, useSharedValue } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { radius, space, tier as tierTokens, TierId } from '@/src/design/tokens';
import { FloatingCrystal } from '@/src/components/crystal/FloatingCrystal';
import {
  BROWSE_THROW_S,
  STAGE_ARC_RADIUS,
  STAGE_ARC_Y,
} from '@/src/components/crystal/crystalMotion';
import { RoadPart } from '@/src/components/crystal/RoadPart';
import { useMomentNotes } from '@/src/components/xp/XpDisplay';
import {
  AppText,
  Divider,
  PressableScale,
  Surface,
  typeStyle,
} from '@/src/components/ui';
import {
  crystalGrowth,
  crystalStage,
} from '@/src/services/levels/crystalStage';
import {
  chapterState,
  LEVEL_TIERS,
  LevelTier,
  MAX_LEVEL,
  tierOf,
} from '@/src/services/levels/levelsJourney';
import { rankTitle } from '@/src/services/levels/rankTitle';

/** The part of the crystal's stage the card shows (points of the stage). */
const STAGE_FROM = 92;
const STAGE_TALL = 170;
/** The stage at this card width is as large as drawn; larger and smaller cards scale it. */
const STAGE_FOR = 310;
const SCALE = { min: 0.9, max: 1.35 } as const;
/** The light inside a finished chapter, and the shape of one still ahead (as in its small picture). */
const LIT = 0.8;
const AHEAD = 0.62;
/** The user's own never looks weaker than this here, however little is done today. */
const OWN_LEAST = 0.55;
const GEM = 34;
/** The page slides in first. */
const GROW_AFTER_MS = 380;
const WORDS_OUT_MS = 120;
const WORDS_IN_MS = 180;

export const JourneyHero = memo(function JourneyHero({
  level,
  day,
  dayDone,
  toNext,
  milestone,
  running,
  onPeek,
}: {
  level: number;
  /** Today's share of finished habits, and whether the day is done (Home's gold). */
  day: number;
  dayDone: boolean;
  toNext: string;
  /** The next one and how far it is; `toGo` is null at the top. */
  milestone: { line: string; toGo: string | null };
  /** 1 = the page stands still with the crystal on the screen. */
  running: SharedValue<number>;
  /** The chapter looked at, null = back at the user's own: the list opens it, too. */
  onPeek: (id: TierId | null) => void;
}) {
  const { c, mode } = useDesign();
  const { t } = useI18n();
  const { windowUp } = useMomentNotes();
  const here = tierOf(level);
  const [peek, setPeek] = useState<TierId | null>(null);
  const shown = LEVEL_TIERS.find(part => part.id === peek) ?? here;
  const own = shown.id === here.id;
  const look = (id: TierId) => {
    const next = id === here.id ? null : id;
    setPeek(next);
    onPeek(next);
  };
  const tierName = useCallback(
    (id: TierId) => t(`gamification.levels.overview.rarity.${id}`),
    [t]
  );

  const [width, setWidth] = useState(0);
  const k = Math.min(SCALE.max, Math.max(SCALE.min, width / STAGE_FOR));
  const entrance = useSharedValue(0);
  useEffect(() => {
    const id = setTimeout(() => {
      entrance.value = 1;
    }, GROW_AFTER_MS);
    return () => clearTimeout(id);
  }, [entrance]);

  const ahead = chapterState(shown, level) === 'ahead';
  // Another chapter because of a tap is only looked at; because of the XP it is a new one.
  const levelBefore = useRef(level);
  const browse = levelBefore.current === level;
  useEffect(() => {
    levelBefore.current = level;
  }, [level]);

  // What the words speak about: a moment behind the crystal, so they change as it does.
  const [told, setTold] = useState(shown);
  const words = useRef(new RNAnimated.Value(1)).current;
  useEffect(() => {
    const fade = (toValue: number, duration: number) =>
      RNAnimated.timing(words, {
        toValue,
        duration,
        useNativeDriver: true,
      }).start();
    if (told === shown) {
      fade(1, WORDS_IN_MS);
      return undefined;
    }
    fade(0, WORDS_OUT_MS);
    const id = setTimeout(() => setTold(shown), BROWSE_THROW_S * 1000);
    return () => clearTimeout(id);
  }, [shown, told, words]);
  const ofUser = told.id === here.id;
  const toldState = chapterState(told, level);
  const tierLook = tierTokens[told.id];
  const chip = ofUser
    ? tierName(told.id)
    : t(
        `gamification.levels.journey.${toldState === 'done' ? 'allReached' : 'ahead'}`
      );
  const below = ofUser
    ? level < MAX_LEVEL
      ? toNext
      : t('gamification.levels.journey.top')
    : toldState === 'ahead'
      ? t('gamification.levels.journey.toGo', { count: told.from - level })
      : null;

  const back = t('gamification.levels.journey.back', {
    rank: rankTitle(level, t),
  });

  /** Name, levels and, for a reader that does not see the light, whether it is reached. */
  const gemLabel = (part: LevelTier) => {
    const words = [
      tierName(part.id),
      t('gamification.levels.journey.range', { from: part.from, to: part.to }),
    ];
    const its = chapterState(part, level);
    if (its !== 'current')
      words.push(
        t(
          `gamification.levels.journey.${its === 'done' ? 'allReached' : 'ahead'}`
        )
      );
    return words.join('. ');
  };

  return (
    <Surface style={styles.card}>
      <View
        style={[styles.stage, { height: STAGE_TALL * k }]}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
      >
        {width > 0 && (
          <FloatingCrystal
            arcRadius={STAGE_ARC_RADIUS * k}
            cx={width / 2}
            cy={(STAGE_ARC_Y - STAGE_FROM) * k}
            stage={crystalStage(own ? level : shown.to)}
            size={own ? crystalGrowth(level) : 1}
            day={own ? Math.max(OWN_LEAST, day) : ahead ? AHEAD : LIT}
            done={0}
            level={own ? level : null}
            gold={own && dayDone}
            unlit={ahead}
            browse={browse}
            running={running}
            entrance={entrance}
            paused={windowUp}
          />
        )}
      </View>

      <RNAnimated.View style={[styles.words, { opacity: words }]}>
        <View
          style={[
            styles.tierChip,
            {
              backgroundColor:
                toldState === 'ahead' ? c.track : tierLook.soft[mode],
            },
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={typeStyle(
              'overline',
              toldState === 'ahead' ? c.textMuted : tierLook.text[mode]
            )}
          >
            {chip}
          </Text>
        </View>
        <AppText variant="display" style={styles.rank}>
          {ofUser ? rankTitle(level, t) : tierName(told.id)}
        </AppText>
        <AppText variant="bodyStrong" style={[styles.centered, styles.which]}>
          {ofUser
            ? `${t('onboarding.done.statLevel', { level })} ${t('gamification.levels.journey.ofTotal', { total: MAX_LEVEL })}`
            : t('gamification.levels.journey.range', {
                from: told.from,
                to: told.to,
              })}
        </AppText>
        {/* A finished chapter has nothing to add; its room stays, so nothing jumps. */}
        <AppText
          variant="label"
          tone="muted"
          style={[styles.centered, styles.below]}
        >
          {below ?? ' '}
        </AppText>
      </RNAnimated.View>

      <View style={styles.road}>
        {LEVEL_TIERS.map(part => (
          <Gem
            key={part.id}
            part={part}
            level={level}
            selected={part.id === shown.id}
            mine={!own && part.id === here.id}
            label={gemLabel(part)}
            onPress={() => look(part.id)}
          />
        ))}
      </View>

      <Divider style={styles.divider} />
      <View>
        {/* Its room stays, so the list under the card does not move. */}
        <View
          testID="milestone"
          style={!ofUser && styles.away}
          accessibilityElementsHidden={!ofUser}
          importantForAccessibility={ofUser ? 'auto' : 'no-hide-descendants'}
        >
          <RNAnimated.View
            style={[styles.milestone, { opacity: words }]}
            accessible
          >
            <Ionicons
              name="star"
              size={16}
              color={c.reward}
              style={styles.star}
            />
            {/* Side by side; with large text the distance stands on a line of its own. */}
            <View style={styles.milestoneText}>
              <AppText variant="label">{milestone.line}</AppText>
              {milestone.toGo && (
                <AppText variant="label" tone="muted">
                  {milestone.toGo}
                </AppText>
              )}
            </View>
          </RNAnimated.View>
        </View>
        {!ofUser && (
          <RNAnimated.View style={[styles.back, { opacity: words }]}>
            <PressableScale
              onPress={() => look(here.id)}
              accessibilityLabel={back}
              style={styles.backRow}
            >
              <Ionicons
                name="arrow-back"
                size={16}
                color={c.primary}
                style={styles.star}
              />
              <AppText variant="label" tone="primary" numberOfLines={1}>
                {back}
              </AppText>
            </PressableScale>
          </RNAnimated.View>
        )}
      </View>
    </Surface>
  );
});

/** One chapter on the road: its crystal over its part of the way. */
const Gem = memo(function Gem({
  part,
  level,
  selected,
  mine,
  label,
  onPress,
}: {
  part: LevelTier;
  level: number;
  selected: boolean;
  /** The user stands here while they look at another one. */
  mine: boolean;
  label: string;
  onPress: () => void;
}) {
  const { c } = useDesign();
  return (
    <PressableScale
      onPress={onPress}
      pressScale={0.92}
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={[styles.gem, selected && { backgroundColor: c.primarySoft }]}
    >
      <RoadPart part={part} level={level} size={GEM} />
      {mine && <View style={[styles.mine, { backgroundColor: c.primary }]} />}
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  card: { marginTop: space.lg },
  stage: { marginHorizontal: -space.xl },
  words: { alignItems: 'center' },
  tierChip: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
  },
  rank: { marginTop: space.sm, textAlign: 'center' },
  which: { marginTop: space.xs },
  centered: { textAlign: 'center' },
  below: { marginTop: space.xs },
  road: {
    flexDirection: 'row',
    marginTop: space.lg,
    marginHorizontal: -space.sm,
  },
  gem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.sm,
    paddingHorizontal: 3,
    borderRadius: radius.md,
  },
  mine: {
    position: 'absolute',
    top: 2,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  away: { opacity: 0 },
  divider: { marginTop: space.md },
  milestone: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.md,
  },
  star: { marginRight: space.sm },
  /** Down to the card's edge: enough room for a finger. */
  back: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: -space.lg,
  },
  backRow: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: space.md,
    paddingBottom: space.lg,
  },
  milestoneText: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: space.md,
  },
});
