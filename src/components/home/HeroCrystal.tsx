/**
 * The level crystal hovering in Home's arc, and the line under it that says which level it
 * is (premium-design-plan.md 11.6; rules in technical-guides:Home.md).
 *
 * Both read the XP themselves on purpose: it moves with every spark that lands, and a page
 * that held it would be rendered whole each time (the lesson of XpTodayChip).
 *
 * The crystal IS the level (its chapter and size) and its light IS the day. A tap on it, or
 * on the line, opens the same panel as the level badge.
 */
import React, { memo, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { fonts, space } from '@/src/design/tokens';
import { useI18n } from '@/src/hooks/useI18n';
import { feel } from '@/src/services/feelService';
import { getXPProgress } from '@/src/services/levelCalculation';
import { crystalGrowth, crystalStage } from '@/src/services/levels/crystalStage';
import { MAX_LEVEL, wholeXp } from '@/src/services/levels/levelsJourney';
import { rankTitle } from '@/src/services/levels/rankTitle';
import { emitAppEvent } from '@/src/utils/appEvents';
import { FloatingCrystal } from '@/src/components/crystal/FloatingCrystal';
import { AppText, PressableScale } from '@/src/components/ui';
import { useKnownXp, useMomentNotes } from '@/src/components/xp/XpDisplay';
import type { HabitLights } from './habitLights';

/** A window that covered Home needs this long to be gone. */
const AFTER_WINDOW_MS = 420;
/** Its light on a day with nothing planned: calm, neither low nor finished. */
const FREE_DAY_LIGHT = 0.5;
/** From this system text size the level line stands on two lines. */
const STACK_FROM = 1.25;

const openPanel = () => emitAppEvent('openLevelPanel', undefined);

/** False while a window of the moment queue covers Home, and until it has closed. */
function useInView(): boolean {
  const { windowUp } = useMomentNotes();
  const [clear, setClear] = useState(!windowUp);
  useEffect(() => {
    if (windowUp) {
      setClear(false);
      return undefined;
    }
    const id = setTimeout(() => setClear(true), AFTER_WINDOW_MS);
    return () => clearTimeout(id);
  }, [windowUp]);
  return clear && !windowUp;
}

interface HeroCrystalProps {
  /** The arc it hovers in (dayArcGeometry). */
  radius: number;
  cx: number;
  cy: number;
  /** Today's finished habits; their share of the plan is the light inside. */
  doneIds: readonly string[];
  planned: number;
  gold: boolean;
  /** The lights on their way here (rule 8): until one arrives, its habit is not done for the crystal. */
  lights: HabitLights;
  running: SharedValue<number>;
  entrance: SharedValue<number>;
}

export const HeroCrystal = memo(function HeroCrystal({
  radius,
  cx,
  cy,
  doneIds,
  planned,
  gold,
  lights,
  running,
  entrance,
}: HeroCrystalProps) {
  const xp = useKnownXp();
  const inView = useInView();
  const level = xp === null ? null : getXPProgress(Math.max(0, xp)).currentLevel;
  // Behind a window the crystal keeps its look; what changed meanwhile (a new chapter, the
  // gold) plays when the user can see it.
  const waiting = useSyncExternalStore(lights.subscribe, lights.waiting);
  const done = doneIds.filter(id => !waiting.has(id)).length;
  const now = {
    level,
    day: planned > 0 ? done / planned : FREE_DAY_LIGHT,
    done,
    gold: gold && done === doneIds.length,
  };
  const seen = useRef(now);
  if (inView || seen.current.level === null) seen.current = now;
  const shown = seen.current;
  const press = useCallback(() => {
    feel('tap');
    openPanel();
  }, []);

  // Unknown for a moment after the app starts: nothing yet, instead of level 1.
  if (shown.level === null) return null;
  return (
    <FloatingCrystal
      arcRadius={radius}
      cx={cx}
      cy={cy}
      stage={crystalStage(shown.level)}
      size={crystalGrowth(shown.level)}
      day={shown.day}
      done={shown.done}
      gold={shown.gold}
      running={running}
      entrance={entrance}
      paused={!inView}
      onPress={press}
    />
  );
});

/** "Novice V · 213 XP to Level 6": what the crystal stands for, and the way to more. */
export const LevelLine = memo(function LevelLine() {
  const { c } = useDesign();
  const { t } = useI18n();
  const { fontScale } = useWindowDimensions();
  const xp = useKnownXp();
  const total = Math.max(0, xp ?? 0);
  const { currentLevel: level, xpToNextLevel } = getXPProgress(total);
  const rank = rankTitle(level, t);
  const levelText = t('onboarding.done.statLevel', { level });
  // At the top there is no next level: the line says where the user stands.
  const top = level >= MAX_LEVEL;
  const next = top
    ? levelText
    : t('home.hero.toLevel', {
        xp: new Intl.NumberFormat(t('common.locale')).format(wholeXp(total, xpToNextLevel).missing),
        level: level + 1,
      });
  const stacked = fontScale > STACK_FROM;
  const chevron = <Ionicons name="chevron-forward" size={13} color={c.textFaint} style={styles.chevron} />;

  return (
    <PressableScale
      onPress={openPanel}
      accessibilityLabel={top ? `${levelText}. ${rank}` : `${levelText}. ${rank}. ${next}`}
      hitSlop={LINE_SLOP}
      // Its room is there from the start, so nothing moves when the XP is known.
      style={[styles.line, xp === null && styles.unknown]}
    >
      {stacked ? (
        <View style={styles.stack}>
          <AppText variant="label" style={styles.rank}>
            {rank}
          </AppText>
          <AppText variant="label" tone="muted" style={styles.center}>
            {next}
          </AppText>
        </View>
      ) : (
        <AppText variant="label" tone="muted" fit style={styles.oneLine}>
          <Text style={{ color: c.text, fontFamily: fonts.semibold }}>{rank}</Text>
          {`  ·  ${next}`}
        </AppText>
      )}
      {chevron}
    </PressableScale>
  );
});

/** 18 pt of text + this = a 44 pt target; most of it upwards, to the crystal, which does the same. */
const LINE_SLOP = { top: 16, bottom: 10, left: space.lg, right: space.lg } as const;

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    maxWidth: '100%',
  },
  unknown: {
    opacity: 0,
  },
  oneLine: {
    flexShrink: 1,
  },
  stack: {
    flexShrink: 1,
    alignItems: 'center',
  },
  rank: {
    fontFamily: fonts.semibold,
    textAlign: 'center',
  },
  center: {
    textAlign: 'center',
  },
  chevron: {
    marginLeft: space.xs,
  },
});
