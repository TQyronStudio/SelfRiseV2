/**
 * The crystal — the app's own motif (the S of the logo): it grows with the user's level
 * and frames the rarest trophies. Pictures from scripts/render-crystal.py, so a wall of
 * medals scrolls without a canvas each. Decorative: the text next to it says the level.
 */
import React, { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useDesign } from '@/src/contexts/ThemeContext';
import { tier as tierTokens, withAlpha } from '@/src/design/tokens';
import { crystalGrowth, CrystalStage, crystalStage } from '@/src/services/levels/crystalStage';
import { LEVEL_TIERS } from '@/src/services/levels/levelsJourney';

const STAGES = [
  require('../../../assets/crystal/stage-1.png'),
  require('../../../assets/crystal/stage-2.png'),
  require('../../../assets/crystal/stage-3.png'),
  require('../../../assets/crystal/stage-4.png'),
  require('../../../assets/crystal/stage-5.png'),
  require('../../../assets/crystal/stage-6.png'),
] as const;
/** How much of the picture's height the crystal takes (its foot stands at FOOT). */
const TALL = [0.48, 0.59, 0.72, 0.8, 0.86, 0.92] as const;
const FOOT = 0.935;

const RINGS: Record<'epic' | 'legendary', number> = {
  epic: require('../../../assets/crystal/ring-epic.png'),
  legendary: require('../../../assets/crystal/ring-legendary.png'),
};
/** Of the ring's picture: its outer width, and where its middle stands. */
const RING_WIDTH = 0.77;
const RING_MIDDLE = 0.52;

/** One stage, standing on the bottom edge of a square box. */
function StagePicture({ stage, size, fit, grown = 1 }: { stage: CrystalStage; size: number; fit: boolean; grown?: number }) {
  const side = (fit ? size / TALL[stage] : size / TALL[5]) * grown;
  return (
    <Image
      source={STAGES[stage]}
      fadeDuration={0}
      accessible={false}
      accessibilityIgnoresInvertColors
      style={{ position: 'absolute', width: side, height: side, left: (size - side) / 2, top: size - side * FOOT }}
    />
  );
}

/**
 * `fit`: the crystal fills the box whatever its stage (small places). Without it a young
 * crystal is small and a grown one tall — where the growth itself is the point.
 */
export function LevelCrystal({
  level,
  size,
  fit = false,
  glow = true,
  dimmed = false,
}: {
  level: number;
  size: number;
  fit?: boolean;
  glow?: boolean;
  dimmed?: boolean;
}) {
  const { c, mode } = useDesign();
  const stage = crystalStage(level);
  const light = tierTokens[LEVEL_TIERS[stage]!.id].fill[0];
  return (
    <View pointerEvents="none" accessible={false} style={[{ width: size, height: size }, dimmed && styles.dimmed]}>
      {glow && (
        <View
          style={[
            styles.glow,
            {
              left: size / 2 - 1,
              top: size * 0.62,
              boxShadow: `0px 0px ${size * 0.42}px ${size * 0.17}px ${withAlpha(mode === 'dark' ? c.primary : light, mode === 'dark' ? 0.3 : 0.24)}`,
            },
          ]}
        />
      )}
      <StagePicture stage={stage} size={size} fit={fit} grown={fit ? 1 : crystalGrowth(level)} />
    </View>
  );
}

/** A new chapter: the crystal of the last one flashes and the new shards stand there. */
export function GrowingCrystal({ level, size }: { level: number; size: number }) {
  const stage = crystalStage(level);
  const before = Math.max(0, stage - 1) as CrystalStage;
  const reducedMotion = useReducedMotion();
  const grow = useSharedValue(reducedMotion ? 1 : 0);
  const flash = useSharedValue(0);
  useEffect(() => {
    if (reducedMotion) return;
    grow.value = withDelay(420, withTiming(1, { duration: 760, easing: Easing.out(Easing.back(1.5)) }));
    flash.value = withDelay(
      300,
      withSequence(
        withTiming(1, { duration: 200, easing: Easing.out(Easing.quad) }),
        withTiming(0.35, { duration: 1100, easing: Easing.out(Easing.cubic) })
      )
    );
  }, [grow, flash, reducedMotion]);
  const color = tierTokens[LEVEL_TIERS[stage]!.id].fill[0];
  const oldStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - grow.value * 3) }));
  const newStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, grow.value * 4),
    transform: [{ scale: 0.62 + 0.38 * grow.value }],
  }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value, transform: [{ scale: 0.7 + 0.5 * flash.value }] }));
  return (
    <View pointerEvents="none" style={{ width: size, height: size }}>
      <Animated.View
        style={[
          styles.flash,
          { left: size / 2 - 1, top: size * 0.55, boxShadow: `0px 0px ${size * 0.5}px ${size * 0.28}px ${withAlpha(color, 0.6)}` },
          flashStyle,
        ]}
      />
      {!reducedMotion && (
        <Animated.View style={[StyleSheet.absoluteFill, oldStyle]}>
          <StagePicture stage={before} size={size} fit={false} />
        </Animated.View>
      )}
      <Animated.View style={[StyleSheet.absoluteFill, styles.fromFoot, newStyle]}>
        <StagePicture stage={stage} size={size} fit={false} />
      </Animated.View>
    </View>
  );
}

/** Whether a trophy of this rarity stands in a crystal ring (epic and legendary only). */
export function hasCrystalRing(rarity: string): rarity is 'epic' | 'legendary' {
  return rarity === 'epic' || rarity === 'legendary';
}

/** The cut-gem ring over a round medal of `size`; its shards reach a little outside. */
export function CrystalRing({ rarity, size }: { rarity: 'epic' | 'legendary'; size: number }) {
  const side = size / RING_WIDTH;
  return (
    <Image
      source={RINGS[rarity]}
      fadeDuration={0}
      accessible={false}
      accessibilityIgnoresInvertColors
      style={{ position: 'absolute', width: side, height: side, left: (size - side) / 2, top: size / 2 - side * RING_MIDDLE }}
    />
  );
}

const styles = StyleSheet.create({
  dimmed: { opacity: 0.4 },
  glow: { position: 'absolute', width: 2, height: 2, borderRadius: 1 },
  flash: { position: 'absolute', width: 2, height: 2, borderRadius: 1 },
  fromFoot: { transformOrigin: 'bottom' },
});
