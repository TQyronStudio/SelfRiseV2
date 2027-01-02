/**
 * The light around a stone that is being born (ChallengeDoneWindow.tsx), behind it over the
 * whole screen: a cloud in its colour that grows with every star, and at the flash a ring and
 * sparks. What is where: stoneBurst.ts.
 *
 * One canvas and one picture. The paints are made once and only moved and dimmed: what is made
 * in every frame would stay in memory (crystalPainter.ts).
 */
import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';
import {
  BlendMode,
  Canvas,
  createPicture,
  Picture,
  Skia,
  TileMode,
} from '@shopify/react-native-skia';
import { fixed, withAlpha } from '@/src/design/tokens';
import { flashAt, makeSparks, ringAt, sparkAt } from './stoneBurst';

/** The cloud when the stone shines, in points from its middle. */
const CLOUD = 330;

function kitOf(glow: string, bright: string, reach: number) {
  // Circles of the radius 1, stretched to their size when they are drawn.
  const round = (
    stops: readonly [at: number, color: string, alpha: number][]
  ) => {
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    paint.setDither(true);
    paint.setBlendMode(BlendMode.Plus);
    paint.setShader(
      Skia.Shader.MakeRadialGradient(
        { x: 0, y: 0 },
        1,
        stops.map(([, color, alpha]) => Skia.Color(withAlpha(color, alpha))),
        stops.map(([at]) => at),
        TileMode.Clamp
      )
    );
    return paint;
  };
  const flake = Skia.Path.MakeFromSVGString('M0 -1L0.42 0L0 1L-0.42 0Z')!;
  return {
    sparks: makeSparks(reach),
    flake,
    cloud: round([
      [0, glow, 0.5],
      [0.35, glow, 0.22],
      [0.7, glow, 0.05],
      [1, glow, 0],
    ]),
    ring: round([
      // Soft on both sides: with a hard edge it was a plate, not a ring.
      [0, glow, 0],
      [0.45, glow, 0],
      [0.7, glow, 0.05],
      [0.84, glow, 0.2],
      [0.92, bright, 0.34],
      [0.97, glow, 0.12],
      [1, glow, 0],
    ]),
    flash: round([
      [0, fixed.white, 0.95],
      [0.25, bright, 0.55],
      [1, glow, 0],
    ]),
    /** The shine around a spark. */
    shine: round([
      [0, bright, 0.55],
      [0.4, glow, 0.2],
      [1, glow, 0],
    ]),
    shades: [glow, bright, fixed.white].map(color => {
      const paint = Skia.Paint();
      paint.setAntiAlias(true);
      paint.setColor(Skia.Color(color));
      paint.setBlendMode(BlendMode.Plus);
      return paint;
    }),
  };
}

export function StoneLight({
  width,
  height,
  cx,
  cy,
  glow,
  bright,
  light,
  clock,
  quiet,
  ground,
}: {
  width: number;
  height: number;
  /** The middle of the stone. */
  cx: number;
  cy: SharedValue<number>;
  /** Its colours on the dark: the deep one and the bright one. */
  glow: string;
  bright: string;
  /** 0–1: how much of its light it has. */
  light: SharedValue<number>;
  /** Milliseconds since the flash; 0 = not yet. */
  clock: SharedValue<number>;
  /** From here down stands the text: the sparks are only a hint there. */
  quiet: number;
  /** The ground under the stone, from its middle. */
  ground: number;
}) {
  const kit = useMemo(
    () => kitOf(glow, bright, Math.min(width, height) / 2),
    [glow, bright, width, height]
  );
  /** The ring leaves over the corner that is the farthest. */
  const beyond = Math.hypot(width / 2, height * 0.62) * 1.08;
  const picture = useDerivedValue(() => {
    const ms = clock.value;
    const y = cy.value;
    const strength = light.value;
    return createPicture(canvas => {
      'worklet';
      const disc = (
        paint: typeof kit.cloud,
        radius: number,
        alpha: number,
        down = 0,
        flat = 1
      ) => {
        'worklet';
        if (alpha <= 0.002 || radius <= 0) return;
        paint.setAlphaf(alpha);
        canvas.save();
        canvas.translate(cx, y + down);
        canvas.scale(radius, radius * flat);
        canvas.drawCircle(0, 0, 1, paint);
        canvas.restore();
      };
      disc(kit.cloud, CLOUD * (0.55 + 0.45 * strength), strength);
      if (ms <= 0) return;
      disc(kit.flash, 120 + ms * 0.5, flashAt(ms));
      const ring = ringAt(ms);
      if (ring) disc(kit.ring, 30 + (beyond - 30) * ring.way, ring.light);
      // And its echo over the ground the stone hovers over.
      const wave = ringAt(ms - 80);
      if (wave)
        disc(
          kit.ring,
          20 + width * 0.8 * wave.way,
          wave.light * 0.8,
          ground,
          0.17
        );
      for (const spark of kit.sparks) {
        const now = sparkAt(spark, ms);
        if (!now) continue;
        const shown = now.light * (y + now.y > quiet ? 0.25 : 1);
        const paint = kit.shades[spark.shade]!;
        paint.setAlphaf(shown);
        canvas.save();
        canvas.translate(cx + now.x, y + now.y);
        canvas.scale(spark.size * 2.6, spark.size * 2.6);
        kit.shine.setAlphaf(shown);
        canvas.drawCircle(0, 0, 1, kit.shine);
        canvas.restore();
        canvas.save();
        canvas.translate(cx + now.x, y + now.y);
        canvas.rotate((now.turn * 180) / Math.PI, 0, 0);
        canvas.scale(spark.size * now.face, spark.size);
        canvas.drawPath(kit.flake, paint);
        canvas.restore();
      }
    });
  }, [kit, cx, beyond, quiet, ground, width]);
  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  );
}
