/**
 * The crystal of a finished month, in the scene of its birth (ChallengeDoneWindow.tsx). At
 * first only a glowing seed; the stars of the challenge fly into it
 * one by one, with the last one it flares up and turns, and only then does the new star come.
 *
 * The month gives the stone, its stars how rich it is (crystalHue.ts): neither the ice of a level
 * nor the gold of a finished day. The clock of it all is useBirth; Home's own crystal rests meanwhile.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  type SharedValue,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { monthStage, monthStone } from '@/src/components/crystal/crystalHue';
import {
  CRYSTAL_MIDDLE,
  GROUND,
  STAGE_ARC_RADIUS,
  STAGE_ARC_Y,
} from '@/src/components/crystal/crystalMotion';
import { FloatingCrystal } from '@/src/components/crystal/FloatingCrystal';
import {
  type Birth,
  type BirthPace,
  useBirth,
} from '@/src/components/crystal/useBirth';

/** The part of the stage the crystal, its poles and the ground take: from here, this tall. */
const FROM = 98;
/** …and where its middle is in it. */
export const MONTH_CRYSTAL_MIDDLE = CRYSTAL_MIDDLE - FROM;
/** The ground it hovers over, from its middle down. */
export const MONTH_CRYSTAL_GROUND = GROUND - CRYSTAL_MIDDLE;
export const MONTH_CRYSTAL_TALL = 160;
/** Over its reward: smaller than this it would be an icon again; larger, it would push the rest down. */
const SMALLEST = 0.62;
const LARGEST = 1.35;
/** On its own sheet. */
const KEPT = 1.2;
/** It gets dark first. */
const GROW_AFTER_MS = 350;
/** From the start of its growth: the stars wait for the crystal, then follow one another. */
export const MONTH_PACE: BirthPace = { first: 950, next: 420, rest: 640 };
/**
 * What stands there before the first star: a small glowing seed. Every star pushes out its own
 * shards and the last one the rest: the shards come out faster than this number grows, so
 * with equal steps to 1 the last stars of a hard month would add nothing.
 */
const SEED = 0.05;
const STARS_GROW = 0.5;
/** Its light: the seed's, what the stars add, drawn in right before the flash, and after it. */
const SEED_LIGHT = 0.1;
const STARS_LIGHT = 0.42;
const BREATH_LIGHT = 0.2;
const SHINING = 0.9;

/** The size that leaves `rest` (everything else in the window) its place. */
export function monthCrystalScale(room: number, rest: number): number {
  const scale = (room - rest) / MONTH_CRYSTAL_TALL;
  return Math.min(LARGEST, Math.max(SMALLEST, scale));
}

/** The id under which the star `n` (1–5) sends its light, and when it does (ms after the window opened). */
export const starId = (n: number): string => `star-${n}`;
export const starSendsAt = (n: number): number =>
  GROW_AFTER_MS + MONTH_PACE.first + (n - 1) * MONTH_PACE.next;

export function useMonthBirth({
  stars,
  color,
  scale,
}: {
  /** The lit stars, each sends one light. */
  stars: number;
  color: string;
  scale: number;
}): Birth {
  const still = useReducedMotion();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), still ? 0 : GROW_AFTER_MS);
    return () => clearTimeout(id);
  }, [still]);
  return useBirth({
    things: Array.from({ length: stars }, (_, i) => ({
      id: starId(i + 1),
      color,
    })),
    middle: MONTH_CRYSTAL_MIDDLE * scale,
    pace: MONTH_PACE,
    ready,
    moment: 'challengeDone',
    touch: (landed, of) =>
      landed === of ? 'check' : landed * 2 > of ? 'press' : 'tap',
  });
}

/** The crystal on its stage: what the window and the month's sheet have in common. */
function Stage({
  stageRef,
  month,
  stars,
  scale,
  unlit,
  day,
  entrance,
  done = 0,
  flared = false,
  growTo,
}: {
  stageRef?: React.Ref<View>;
  month: string;
  stars: number;
  scale: number;
  unlit: boolean;
  day: number;
  entrance: SharedValue<number>;
  done?: number;
  flared?: boolean;
  growTo?: number;
}) {
  const [width, setWidth] = useState(0);
  const running = useSharedValue(1);
  return (
    <View
      ref={stageRef}
      collapsable={false}
      style={[styles.box, { height: MONTH_CRYSTAL_TALL * scale }]}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      pointerEvents="box-none"
    >
      {width > 0 && (
        <FloatingCrystal
          hue={monthStone(month).hue}
          arcRadius={STAGE_ARC_RADIUS * scale}
          cx={width / 2}
          cy={(STAGE_ARC_Y - FROM) * scale}
          stage={monthStage(stars)}
          size={1}
          unlit={unlit}
          day={day}
          done={done}
          level={flared ? 2 : 1}
          grand
          gold={false}
          running={running}
          entrance={entrance}
          growTo={growTo}
          within={width}
        />
      )}
    </View>
  );
}

/** In the window: born from the stars of the challenge. */
export function MonthCrystal({
  birth,
  month,
  stars,
  scale,
}: {
  birth: Birth;
  /** Any day of it, or 'YYYY-MM': the stone. */
  month: string;
  /** The stars of the challenge: the shape. */
  stars: number;
  scale: number;
}) {
  const still = useReducedMotion();
  const whole = still || birth.born;
  const grown =
    whole || birth.flared || birth.share === 1
      ? 1
      : SEED + STARS_GROW * birth.share;
  const light = whole
    ? SHINING
    : birth.flared
      ? BREATH_LIGHT
      : SEED_LIGHT + STARS_LIGHT * birth.share;
  return (
    <Stage
      stageRef={birth.stageRef}
      month={month}
      stars={stars}
      scale={scale}
      unlit={false}
      day={light}
      done={birth.landed}
      flared={birth.flared}
      entrance={birth.entrance}
      growTo={grown}
    />
  );
}

/** On its own sheet in the Trophy Room: it grows there again, and turns under the finger. */
export function KeptMonthCrystal({
  month,
  stars,
  unlit,
}: {
  month: string;
  stars: number;
  unlit: boolean;
}) {
  const entrance = useSharedValue(1);
  return (
    <Stage
      month={month}
      stars={stars}
      scale={KEPT}
      unlit={unlit}
      day={unlit ? 0 : SHINING}
      entrance={entrance}
    />
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'stretch' },
});
