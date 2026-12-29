/**
 * The crystal of a finished month, in the window "Challenge complete" (Monthly-Challenges.md,
 * "Momenty výzvy"). It grows without its light; the stars of the challenge send theirs into it
 * one by one, with the last one it flares up and turns, and only then does the new star come.
 *
 * Its shape says how hard the month was (monthStage), its violet that this is neither a level
 * nor a finished day. The clock of it all is useBirth; Home's own crystal rests meanwhile.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  type SharedValue,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { monthStage } from '@/src/components/crystal/crystalHue';
import {
  CRYSTAL_MIDDLE,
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
export const MONTH_CRYSTAL_TALL = 160;
/** Smaller than this it would be an icon again; larger, its light would reach out of the card. */
const SMALLEST = 0.62;
const LARGEST = 1.35;
/** On its own sheet. */
const KEPT = 1.2;
/** The window springs in first. */
const GROW_AFTER_MS = 180;
/** From the start of its growth: the stars wait for the crystal, then follow one another. */
export const MONTH_PACE: BirthPace = { first: 850, next: 210, rest: 260 };
/** Its light after the first star, and after the last one. */
const FIRST_LIGHT = 0.25;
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
    middle: (CRYSTAL_MIDDLE - FROM) * scale,
    pace: MONTH_PACE,
    ready,
    moment: 'challengeDone',
  });
}

/** The crystal on its stage: what the window and the month's sheet have in common. */
function Stage({
  stageRef,
  stars,
  scale,
  unlit,
  day,
  entrance,
  done = 0,
  flared = false,
  measured = true,
}: {
  stageRef?: React.Ref<View>;
  stars: number;
  scale: number;
  unlit: boolean;
  day: number;
  entrance: SharedValue<number>;
  done?: number;
  flared?: boolean;
  measured?: boolean;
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
      {measured && width > 0 && (
        <FloatingCrystal
          hue="amethyst"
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
        />
      )}
    </View>
  );
}

/** In the window: born from the stars of the challenge. */
export function MonthCrystal({
  birth,
  stars,
  scale,
  measured,
}: {
  birth: Birth;
  /** The stars of the challenge: the shape. */
  stars: number;
  scale: number;
  /** The window knows its own height: only then the crystal's size is final. */
  measured: boolean;
}) {
  const still = useReducedMotion();
  const lit = still || birth.landed > 0 || birth.flared;
  const share = still || birth.flared ? 1 : birth.share;
  return (
    <Stage
      stageRef={birth.stageRef}
      stars={stars}
      scale={scale}
      measured={measured}
      unlit={!lit}
      day={lit ? FIRST_LIGHT + (SHINING - FIRST_LIGHT) * share : 0}
      done={birth.landed}
      flared={birth.flared}
      entrance={birth.entrance}
    />
  );
}

/** On its own sheet in the Trophy Room: it grows there again, and turns under the finger. */
export function KeptMonthCrystal({
  stars,
  unlit,
}: {
  stars: number;
  unlit: boolean;
}) {
  const entrance = useSharedValue(1);
  return (
    <Stage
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
