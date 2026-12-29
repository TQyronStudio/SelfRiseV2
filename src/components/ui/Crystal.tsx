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
import { amethyst, radius, withAlpha } from '@/src/design/tokens';
import { crystalGrowth, CrystalStage, crystalStage } from '@/src/services/levels/crystalStage';
import { CrystalHue, monthStage } from '@/src/components/crystal/crystalHue';

const STILLS = [
  require('../../../assets/crystal/stage-1.png'),
  require('../../../assets/crystal/stage-2.png'),
  require('../../../assets/crystal/stage-3.png'),
  require('../../../assets/crystal/stage-4.png'),
  require('../../../assets/crystal/stage-5.png'),
  require('../../../assets/crystal/stage-6.png'),
] as const;
/**
 * Still ahead: the same crystals without their light, dim on the dark ground, clear ice on the
 * light one (there a dark crystal would outweigh those already reached). The first chapter
 * never is.
 */
const UNLIT_STILLS = {
  dark: [
    STILLS[0],
    require('../../../assets/crystal/stage-2-unlit-dark.png'),
    require('../../../assets/crystal/stage-3-unlit-dark.png'),
    require('../../../assets/crystal/stage-4-unlit-dark.png'),
    require('../../../assets/crystal/stage-5-unlit-dark.png'),
    require('../../../assets/crystal/stage-6-unlit-dark.png'),
  ],
  light: [
    STILLS[0],
    require('../../../assets/crystal/stage-2-unlit-light.png'),
    require('../../../assets/crystal/stage-3-unlit-light.png'),
    require('../../../assets/crystal/stage-4-unlit-light.png'),
    require('../../../assets/crystal/stage-5-unlit-light.png'),
    require('../../../assets/crystal/stage-6-unlit-light.png'),
  ],
} as const;
/** The months' crystals, by the stars of the challenge (monthStage says which shape it is). */
const MONTHS = [
  require('../../../assets/crystal/month-1.png'),
  require('../../../assets/crystal/month-2.png'),
  require('../../../assets/crystal/month-3.png'),
  require('../../../assets/crystal/month-4.png'),
  require('../../../assets/crystal/month-5.png'),
] as const;
const UNLIT_MONTHS = {
  dark: [
    require('../../../assets/crystal/month-1-unlit-dark.png'),
    require('../../../assets/crystal/month-2-unlit-dark.png'),
    require('../../../assets/crystal/month-3-unlit-dark.png'),
    require('../../../assets/crystal/month-4-unlit-dark.png'),
    require('../../../assets/crystal/month-5-unlit-dark.png'),
  ],
  light: [
    require('../../../assets/crystal/month-1-unlit-light.png'),
    require('../../../assets/crystal/month-2-unlit-light.png'),
    require('../../../assets/crystal/month-3-unlit-light.png'),
    require('../../../assets/crystal/month-4-unlit-light.png'),
    require('../../../assets/crystal/month-5-unlit-light.png'),
  ],
} as const;
/** One picture (the unlit ones are half of it), and the crystal in the middle (stills.mjs prints the numbers). */
const PICTURE = { width: 512, height: 384 };
const CRYSTAL_HEIGHT = 377;
/** Of the last chapter without the small shards that circle around it. */
const CRYSTAL_WIDTH = [152, 210, 293, 196, 409, 340] as const;

/** Which month's picture has this shape. */
const MONTH_OF = [1, 2, 3, 4, 5].map(monthStage);

const RINGS: Record<'epic' | 'legendary', number> = {
  epic: require('../../../assets/crystal/ring-epic.png'),
  legendary: require('../../../assets/crystal/ring-legendary.png'),
};
/** Of the ring's picture: its outer width, and where its middle stands. */
export const RING_WIDTH = 0.77;
export const RING_MIDDLE = 0.52;

/** One chapter's crystal in the middle of a square box, as large as fits. */
export function CrystalStill({
  stage,
  size,
  grown = 1,
  unlit = false,
  hue = 'ice',
}: {
  stage: CrystalStage;
  size: number;
  grown?: number;
  /** Without its light: a chapter still ahead, a month that was not finished. */
  unlit?: boolean;
  hue?: CrystalHue;
}) {
  const { c, mode } = useDesign();
  const month = hue === 'ice' ? -1 : MONTH_OF.indexOf(stage);
  // Months stand in a row and are all as tall: fitted by its width, the richest looked the smallest.
  const fits = month < 0 ? size / CRYSTAL_WIDTH[stage] : Infinity;
  const scale = Math.min(size / CRYSTAL_HEIGHT, fits) * grown;
  const width = PICTURE.width * scale;
  const height = PICTURE.height * scale;
  const picture =
    month < 0
      ? (unlit ? UNLIT_STILLS[mode] : STILLS)[stage]
      : (unlit ? UNLIT_MONTHS[mode] : MONTHS)[month];
  return (
    <>
      {!unlit && (
        <View
          style={[
            styles.glow,
            {
              left: size / 2 - 1,
              top: size / 2 - 1,
              boxShadow: `0px 0px ${size * 0.42}px ${size * 0.17}px ${withAlpha(hue === 'ice' ? c.primary : amethyst.glow, mode === 'dark' ? 0.34 : 0.2)}`,
            },
          ]}
        />
      )}
      <Image
        source={picture}
        fadeDuration={0}
        accessible={false}
        accessibilityIgnoresInvertColors
        style={{ position: 'absolute', width, height, left: (size - width) / 2, top: (size - height) / 2 }}
      />
    </>
  );
}

/**
 * The crystal of a level: its chapter, and how far it has grown inside it. `unlit` = still
 * ahead: the whole crystal, only its light is missing.
 */
export function LevelCrystal({ level, size, unlit = false }: { level: number; size: number; unlit?: boolean }) {
  return (
    <View pointerEvents="none" accessible={false} style={{ width: size, height: size }}>
      <CrystalStill stage={crystalStage(level)} size={size} grown={crystalGrowth(level)} unlit={unlit} />
    </View>
  );
}

/** The crystal of a month, by the stars of its challenge; `unlit` = not finished (yet). */
export function MonthStill({ stars, size, unlit = false }: { stars: number; size: number; unlit?: boolean }) {
  return (
    <View pointerEvents="none" accessible={false} style={{ width: size, height: size }}>
      <CrystalStill stage={monthStage(stars)} size={size} unlit={unlit} hue="amethyst" />
    </View>
  );
}

/** Whether a trophy of this rarity stands in a crystal ring (epic and legendary only). */
export function hasCrystalRing(rarity: string): rarity is 'epic' | 'legendary' {
  return rarity === 'epic' || rarity === 'legendary';
}

/** The cut-gem ring over a round medal of `size`; its shards reach a little outside. */
export function CrystalRing({
  rarity,
  size,
  tint,
}: {
  rarity: 'epic' | 'legendary';
  size: number;
  /** Its shape in one colour: the edge of a leaning medal. */
  tint?: string;
}) {
  const side = size / RING_WIDTH;
  return (
    <Image
      source={RINGS[rarity]}
      fadeDuration={0}
      {...(tint ? { tintColor: tint } : null)}
      accessible={false}
      accessibilityIgnoresInvertColors
      style={{ position: 'absolute', width: side, height: side, left: (size - side) / 2, top: size / 2 - side * RING_MIDDLE }}
    />
  );
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', width: 2, height: 2, borderRadius: radius.pill },
});
