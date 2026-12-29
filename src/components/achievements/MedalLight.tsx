/**
 * The light of a tilted medal, one thin picture over it (medalShine.ts says how it is made).
 * The medal below stays the same plain drawing as on the wall; without this layer (a phone
 * that cannot run the shader) it only leans.
 */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';
import {
  Canvas,
  Fill,
  FilterMode,
  ImageShader,
  Shader,
  Skia,
  type SkRuntimeEffect,
  useImage,
} from '@shopify/react-native-skia';
import { useDesign } from '@/src/contexts/ThemeContext';
import { type Rarity, rarity as rarityLook, rgbOf } from '@/src/design/tokens';
import {
  hasCrystalRing,
  RING_MIDDLE,
  RING_WIDTH,
} from '@/src/components/ui/Crystal';
import { RING_FACETS } from './medalFacets';
import { facetsAtRest, GEM_SKSL, METAL_SKSL, ON, sparksOf } from './medalShine';

const CUTS = {
  epic: require('../../../assets/crystal/ring-epic-cuts.png'),
  legendary: require('../../../assets/crystal/ring-legendary-cuts.png'),
} as const;
const FACETS = {
  epic: facetsAtRest(RING_FACETS.epic),
  legendary: facetsAtRest(RING_FACETS.legendary),
};
/** The opening of the cut ring, of its picture. */
const OPENING = 0.285;

/** Which way the medal leans, in radians: its right edge away, its upper edge away. */
export interface Tilt {
  x: number;
  y: number;
}

/** Made when the first medal opens, then kept; null where the phone cannot run it. */
const effects = new Map<string, SkRuntimeEffect | null>();
function effectOf(code: string): SkRuntimeEffect | null {
  let effect = effects.get(code);
  if (effect === undefined) {
    try {
      effect = Skia.RuntimeEffect.Make(code);
    } catch (error) {
      // On a phone it throws, it does not return null.
      console.warn('The light on the medal cannot be drawn:', error);
      effect = null;
    }
    effects.set(code, effect);
  }
  return effect;
}

const colour = (hex: string) => rgbOf(hex).map(part => part / 255);

interface LightProps {
  tilt: SharedValue<Tilt>;
  rarity: Rarity;
  /** The medal's diameter, with the cut ring where it has one. */
  size: number;
  /** The width of a smooth ring. */
  rim: number;
}

export function MedalLight(props: LightProps) {
  return hasCrystalRing(props.rarity) ? (
    <GemLight {...props} rarity={props.rarity} />
  ) : (
    <MetalLight {...props} />
  );
}

function useLook(rarity: Rarity) {
  const { mode } = useDesign();
  return useMemo(() => {
    const { light, deep } = rarityLook[rarity].cut;
    return { light: colour(light), deep: colour(deep), ...ON[mode] };
  }, [rarity, mode]);
}

function GemLight({
  tilt,
  rarity,
  size,
}: LightProps & { rarity: 'epic' | 'legendary' }) {
  const look = useLook(rarity);
  const cuts = useImage(CUTS[rarity]);
  const effect = effectOf(GEM_SKSL);
  const side = size / RING_WIDTH;
  const facets = FACETS[rarity];
  const uniforms = useDerivedValue(() => {
    const { x, y } = tilt.value;
    const sparks = sparksOf(facets, x, y);
    return {
      ...look,
      sparkA: sparks.slice(0, 3),
      sparkB: sparks.slice(3, 6),
      sparkC: sparks.slice(6, 9),
      tilt: [x, y],
      side,
      middle: [0.5, RING_MIDDLE],
      glass: OPENING,
    };
  }, [look, facets, side]);
  if (!cuts || !effect) return null;
  return (
    <Layer
      side={side}
      left={(size - side) / 2}
      top={size / 2 - side * RING_MIDDLE}
    >
      <Shader source={effect} uniforms={uniforms}>
        <ImageShader
          image={cuts}
          fit="fill"
          rect={{ x: 0, y: 0, width: side, height: side }}
          // Between two facets there is no direction in the middle.
          sampling={{ filter: FilterMode.Nearest }}
        />
      </Shader>
    </Layer>
  );
}

function MetalLight({ tilt, rarity, size, rim }: LightProps) {
  const look = useLook(rarity);
  const effect = effectOf(METAL_SKSL);
  const uniforms = useDerivedValue(() => {
    const { x, y } = tilt.value;
    return {
      ...look,
      tilt: [x, y],
      side: size,
      middle: [0.5, 0.5],
      glass: 0.5 - rim / size,
      rim: [0.5 - rim / size, 0.5],
    };
  }, [look, size, rim]);
  if (!effect) return null;
  return (
    <Layer side={size} left={0} top={0}>
      <Shader source={effect} uniforms={uniforms} />
    </Layer>
  );
}

function Layer({
  side,
  left,
  top,
  children,
}: {
  side: number;
  left: number;
  top: number;
  children: React.ReactNode;
}) {
  return (
    <View
      pointerEvents="none"
      style={[styles.layer, { left, top, width: side, height: side }]}
    >
      {/* sRGB: the directions in the picture are numbers, not colours to be converted. */}
      <Canvas style={styles.canvas} colorSpace="srgb">
        <Fill>{children}</Fill>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute' },
  canvas: { flex: 1 },
});
