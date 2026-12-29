/**
 * The crystal born at the end of the intro (technical-guides:Tutorial.md, "Závěr"): it grows
 * out of the night shard by shard, alone on the stage; then the words come, a light flies
 * into it from what the user has just made, the habit they ticked last, and with that one it
 * flares up and turns. From here on it is theirs; useFarewell takes it to its place on Home.
 *
 * Every light is something that really happened: whoever skipped everything gets a crystal,
 * too, only without the lights. And it teaches Home's rule: a TICKED habit is what makes it
 * shine, so without the tick it stays at half.
 */
import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useSharedValue } from 'react-native-reanimated';
import { FloatingCrystal } from '@/src/components/crystal/FloatingCrystal';
import {
  CRYSTAL_MIDDLE,
  STAGE_ARC_RADIUS,
  STAGE_ARC_Y,
} from '@/src/components/crystal/crystalMotion';
import type { Birth, BirthPace } from '@/src/components/crystal/useBirth';
import {
  crystalGrowth,
  crystalStage,
} from '@/src/services/levels/crystalStage';
import { CRYSTAL_TALL } from './endingRoom';

/** Where the shown part of the crystal's stage begins, in its points. */
const FROM = 96;
/** The crystal alone; then the title comes, and then what they made. */
export const TITLE_AFTER_MS = 700;
export const CARD_AFTER_MS = 1000;
/** The words are there: the first light leaves. */
export const ENDING_PACE: BirthPace = { first: 1400, next: 430, rest: 420 };
/** Its light before anything has reached it, after a ticked habit, and without one. */
const FAINT = 0.12;
const SHINING = 0.9;
const HALF = 0.5;

/** The arc's centre in the crystal's box, and its radius: what Home's place is compared with. */
export function endingArc(scale: number): { cy: number; radius: number } {
  return { cy: (STAGE_ARC_Y - FROM) * scale, radius: STAGE_ARC_RADIUS * scale };
}

/** The crystal's middle in its box: where the lights fly. */
export const endingMiddle = (scale: number): number =>
  (CRYSTAL_MIDDLE - FROM) * scale;

export function EndingCrystal({
  birth,
  scale,
  level,
  ticked,
  arriving,
  style,
}: {
  birth: Birth;
  scale: number;
  level: number;
  /** Their habit is done today: only then it shines in full, as on Home. */
  ticked: boolean;
  /** Over Home already: its light is drawn for Home's ground, not for the night. */
  arriving: boolean;
  /** The way to Home (useFarewell). */
  style: React.ComponentProps<typeof Animated.View>['style'];
}) {
  const { width } = useWindowDimensions();
  const running = useSharedValue(1);
  const arc = endingArc(scale);
  const reached = Math.max(1, level);
  return (
    <Animated.View
      style={[styles.stage, { height: CRYSTAL_TALL * scale }, style]}
      pointerEvents="box-none"
    >
      <View
        ref={birth.stageRef}
        collapsable={false}
        style={StyleSheet.absoluteFill}
        pointerEvents="box-none"
      >
        <FloatingCrystal
          arcRadius={arc.radius}
          cx={width / 2}
          cy={arc.cy}
          stage={crystalStage(reached)}
          size={crystalGrowth(reached)}
          day={FAINT + ((ticked ? SHINING : HALF) - FAINT) * birth.share}
          done={birth.landed}
          level={birth.flared ? 2 : 1}
          grand
          gold={false}
          ground={arriving ? undefined : 'dark'}
          twin="leads"
          running={running}
          entrance={birth.entrance}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Over the words: the crystal's glow and its flight.
  stage: { alignSelf: 'stretch', zIndex: 1 },
});
