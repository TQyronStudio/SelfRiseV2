/**
 * The crystal of a new chapter, growing shard by shard in its window (ChapterWindow): the
 * same live crystal as in Home's arc. Home's own waits behind the window and turns into
 * this one when it is gone (HeroCrystal).
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { space } from '@/src/design/tokens';
import { lastNote } from '@/src/constants/feel';
import { crystalGrowth, crystalStage } from '@/src/services/levels/crystalStage';
import { CHARGE_S, STAGE_ARC_RADIUS, STAGE_ARC_Y } from './crystalMotion';
import { FloatingCrystal } from './FloatingCrystal';

/** The part of the stage the crystal, its poles and the ground take: from here, this tall. */
const FROM = 98;
const HEIGHT = 160;
/** The window springs in first; the crystal is grown when the last shard is out, then flares up and turns once. */
const GROW_AFTER_MS = 180;
const PULSE_MS = 1450;
/** The flash itself; the window's sound and touch meet it with their last note. */
export const CHAPTER_FLASH_MS = PULSE_MS + CHARGE_S * 1000;
export const CHAPTER_FEEL_MS = CHAPTER_FLASH_MS - lastNote('chapter');

export function ChapterCrystal({ level }: { level: number }) {
  const [width, setWidth] = useState(0);
  const [pulse, setPulse] = useState(0);
  const running = useSharedValue(1);
  const entrance = useSharedValue(0);
  useEffect(() => {
    const grow = setTimeout(() => {
      entrance.value = 1;
    }, GROW_AFTER_MS);
    const beat = setTimeout(() => setPulse(1), PULSE_MS);
    return () => {
      clearTimeout(grow);
      clearTimeout(beat);
    };
  }, [entrance]);
  return (
    <View style={styles.box} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <FloatingCrystal
          arcRadius={STAGE_ARC_RADIUS}
          cx={width / 2}
          cy={STAGE_ARC_Y - FROM}
          stage={crystalStage(level)}
          size={crystalGrowth(level)}
          day={0.8}
          done={0}
          level={level + pulse}
          grand
          gold={false}
          running={running}
          entrance={entrance}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: HEIGHT,
    marginBottom: space.lg,
  },
});
