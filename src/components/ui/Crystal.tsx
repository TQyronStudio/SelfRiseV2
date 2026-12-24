/**
 * The crystal as a picture: the level crystal in small places and the ring around the
 * rarest trophies. The live one hovers in Home's arc and in the new-chapter window
 * (src/components/crystal/FloatingCrystal.tsx); the pictures here are stills of the same
 * crystal, drawn by the same code (scripts/crystal-float/stills.mjs), so a list scrolls
 * without a canvas each. Decorative: the text next to it says the level.
 */
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useDesign } from '@/src/contexts/ThemeContext';
import { radius, withAlpha } from '@/src/design/tokens';
import { crystalGrowth, CrystalStage, crystalStage } from '@/src/services/levels/crystalStage';

const STILLS = [
  require('../../../assets/crystal/stage-1.png'),
  require('../../../assets/crystal/stage-2.png'),
  require('../../../assets/crystal/stage-3.png'),
  require('../../../assets/crystal/stage-4.png'),
  require('../../../assets/crystal/stage-5.png'),
  require('../../../assets/crystal/stage-6.png'),
] as const;
/** One picture, and the crystal in the middle of it (stills.mjs prints the numbers). */
const PICTURE = { width: 512, height: 384 };
const CRYSTAL_HEIGHT = 377;
/** Of the last chapter without the small shards that circle around it. */
const CRYSTAL_WIDTH = [152, 210, 293, 196, 409, 340] as const;

const RINGS: Record<'epic' | 'legendary', number> = {
  epic: require('../../../assets/crystal/ring-epic.png'),
  legendary: require('../../../assets/crystal/ring-legendary.png'),
};
/** Of the ring's picture: its outer width, and where its middle stands. */
const RING_WIDTH = 0.77;
const RING_MIDDLE = 0.52;

/** One chapter's crystal in the middle of a square box, as large as fits. */
export function CrystalStill({ stage, size, grown = 1 }: { stage: CrystalStage; size: number; grown?: number }) {
  const { c, mode } = useDesign();
  const scale = Math.min(size / CRYSTAL_HEIGHT, size / CRYSTAL_WIDTH[stage]) * grown;
  const width = PICTURE.width * scale;
  const height = PICTURE.height * scale;
  return (
    <>
      <View
        style={[
          styles.glow,
          {
            left: size / 2 - 1,
            top: size / 2 - 1,
            boxShadow: `0px 0px ${size * 0.42}px ${size * 0.17}px ${withAlpha(c.primary, mode === 'dark' ? 0.34 : 0.2)}`,
          },
        ]}
      />
      <Image
        source={STILLS[stage]}
        fadeDuration={0}
        accessible={false}
        accessibilityIgnoresInvertColors
        style={{ position: 'absolute', width, height, left: (size - width) / 2, top: (size - height) / 2 }}
      />
    </>
  );
}

/** The crystal of a level: its chapter, and how far it has grown inside it. */
export function LevelCrystal({ level, size, dimmed = false }: { level: number; size: number; dimmed?: boolean }) {
  return (
    <View pointerEvents="none" accessible={false} style={[{ width: size, height: size }, dimmed && styles.dimmed]}>
      <CrystalStill stage={crystalStage(level)} size={size} grown={crystalGrowth(level)} />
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
  glow: { position: 'absolute', width: 2, height: 2, borderRadius: radius.pill },
});
