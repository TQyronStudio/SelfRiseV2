/**
 * The light on a tilted trophy (medalShine.ts), drawn for real with the engine the library uses
 * on the web: at rest it adds nothing (the medal is the one from the wall), tilted it does, and
 * no spark ever jumps from one facet to another while it is seen.
 */
import fs from 'fs';
import path from 'path';
import { rarity, rgbOf } from '@/src/design/tokens';
import { RING_FACETS } from '../medalFacets';
import {
  facetsAtRest,
  GEM_SKSL,
  METAL_SKSL,
  MOST_TILT,
  ON,
  sparksOf,
} from '../medalShine';

const SIDE = 96;
const MOST_WHITE = 12;
const ROOT = path.join(__dirname, '../../../..');
const KIT = path.join(ROOT, 'node_modules/canvaskit-wasm/bin/full');

/* eslint-disable @typescript-eslint/no-explicit-any -- the engine has no types here */
let kit: any;
beforeAll(async () => {
  const open = jest.requireActual(path.join(KIT, 'canvaskit.js'));
  kit = await open({ locateFile: (file: string) => path.join(KIT, file) });
});

const effectOf = (code: string) => {
  const effect = kit.RuntimeEffect.Make(code, (problem: string) => {
    throw new Error(problem);
  });
  return effect;
};

function pixelsOf(
  code: string,
  uniforms: Record<string, number[]>,
  cuts?: 'epic' | 'legendary',
  onMedal = false
): Uint8Array {
  const effect = effectOf(code);
  const values: number[] = [];
  for (let i = 0; i < effect.getUniformCount(); i++)
    values.push(...uniforms[effect.getUniformName(i)]!);
  const surface = kit.MakeSurface(SIDE, SIDE);
  const paint = new kit.Paint();
  if (cuts) {
    const file = fs.readFileSync(
      path.join(ROOT, `assets/crystal/ring-${cuts}-cuts.png`)
    );
    const image = kit.MakeImageFromEncoded(file);
    const k = SIDE / image.width();
    const map = image.makeShaderOptions(
      kit.TileMode.Decal,
      kit.TileMode.Decal,
      kit.FilterMode.Nearest,
      kit.MipmapMode.None,
      [k, 0, 0, 0, k, 0, 0, 0, 1]
    );
    paint.setShader(effect.makeShaderWithChildren(values, [map]));
  } else {
    paint.setShader(effect.makeShader(values));
  }
  if (onMedal) {
    const medal = kit.MakeImageFromEncoded(
      fs.readFileSync(path.join(ROOT, `assets/crystal/ring-${cuts}.png`))
    );
    surface
      .getCanvas()
      .drawImageRect(
        medal,
        kit.XYWHRect(0, 0, medal.width(), medal.height()),
        kit.XYWHRect(0, 0, SIDE, SIDE),
        new kit.Paint()
      );
  }
  surface.getCanvas().drawPaint(paint);
  return surface.getCanvas().readPixels(0, 0, {
    width: SIDE,
    height: SIDE,
    colorType: kit.ColorType.RGBA_8888,
    alphaType: kit.AlphaType.Premul,
    colorSpace: kit.ColorSpace.SRGB,
  });
}

/** How much light and shade lies on the medal altogether. */
function painted(...drawing: Parameters<typeof pixelsOf>): number {
  const pixels = pixelsOf(...drawing);
  let sum = 0;
  for (let i = 3; i < pixels.length; i += 4) sum += pixels[i]!;
  return sum;
}

const common = (x: number, y: number) => ({
  tilt: [x, y],
  side: [SIDE],
  glare: [0.5],
  shade: [0.1],
  white: [1],
  light: [1, 1, 1],
  deep: [0, 0, 0],
});
const gemOf = (
  kind: 'epic' | 'legendary',
  x: number,
  y: number,
  look: Record<string, number[]> = {}
): [string, Record<string, number[]>, 'epic' | 'legendary'] => {
  const sparks = sparksOf(facetsAtRest(RING_FACETS[kind]), x, y);
  return [
    GEM_SKSL,
    {
      ...common(x, y),
      ...look,
      middle: [0.5, 0.52],
      glass: [0.285],
      sparkA: sparks.slice(0, 3),
      sparkB: sparks.slice(3, 6),
      sparkC: sparks.slice(6, 9),
    },
    kind,
  ];
};
const gem = (kind: 'epic' | 'legendary', x: number, y: number) =>
  painted(...gemOf(kind, x, y));
const metal = (x: number, y: number) =>
  painted(METAL_SKSL, {
    ...common(x, y),
    middle: [0.5, 0.5],
    glass: [0.46],
    rim: [0.46, 0.5],
  });

it.each(['epic', 'legendary'] as const)(
  'leaves a medal at rest as it is (%s)',
  kind => {
    expect(gem(kind, 0, 0)).toBe(0);
    expect(gem(kind, 0.2, -0.1)).toBeGreaterThan(20000);
  }
);

it('leaves a smooth ring at rest as it is', () => {
  expect(metal(0, 0)).toBe(0);
  expect(metal(0.2, -0.1)).toBeGreaterThan(20000);
});

it.each(['epic', 'legendary'] as const)(
  'on a white sheet no facet turns white: it would look like a hole in the ring (%s)',
  kind => {
    const part = (hex: string) => rgbOf(hex).map(value => value / 255);
    const look = {
      glare: [ON.light.glare],
      shade: [ON.light.shade],
      white: [ON.light.white],
      light: part(rarity[kind].cut.light),
      deep: part(rarity[kind].cut.deep),
    };
    let most = 0;
    for (let i = 0; i < 48; i++) {
      const turn = (i / 48) * Math.PI * 2;
      const x = 0.3 * Math.sin(turn);
      const y = 0.3 * Math.cos(turn);
      const pixels = pixelsOf(...gemOf(kind, x, y, look), true);
      let white = 0;
      for (let p = 0; p < pixels.length; p += 4)
        if (Math.min(pixels[p]!, pixels[p + 1]!, pixels[p + 2]!) > 247) white++;
      most = Math.max(most, white);
    }
    // The hearts of three stars, not a facet (some 60 points here).
    expect(most).toBeLessThan(MOST_WHITE);
  }
);

it('gives the shaders no lists: on a phone the library takes one for a single item and throws', () => {
  for (const code of [GEM_SKSL, METAL_SKSL])
    expect(code).not.toMatch(/uniform [^;]*\[/);
});

it.each(['epic', 'legendary'] as const)(
  'never lets a spark jump while it is seen (%s)',
  kind => {
    const facets = facetsAtRest(RING_FACETS[kind]);
    expect(sparksOf(facets, 0, 0).filter((_, i) => i % 3 === 2)).toEqual([
      0, 0, 0,
    ]);
    // Brightness at every facet, a tiny step of the medal after another: a real jump stays large.
    const at = (x: number, y: number) => {
      const seen = new Map<string, number>();
      const s = sparksOf(facets, x, y);
      for (let i = 0; i < 9; i += 3) seen.set(`${s[i]},${s[i + 1]}`, s[i + 2]!);
      return seen;
    };
    let before = at(0, 0);
    let brightest = 0;
    let largestStep = 0;
    for (let i = 1; i <= 8000; i++) {
      const turn = (i / 8000) * Math.PI * 2;
      const far = MOST_TILT * Math.min(1, i / 800);
      const now = at(far * Math.sin(turn), far * Math.sin(turn * 3 + 1));
      for (const [place, bright] of [...now, ...before]) {
        const step = Math.abs((now.get(place) ?? 0) - (before.get(place) ?? 0));
        largestStep = Math.max(largestStep, step);
        brightest = Math.max(brightest, bright);
      }
      before = now;
    }
    expect(largestStep).toBeLessThan(0.04);
    expect(brightest).toBeGreaterThan(0.6);
  }
);

it('has a light and a deep colour for every rarity', () => {
  for (const { cut } of Object.values(rarity)) {
    expect(cut.light).toMatch(/^#[0-9A-F]{6}$/);
    expect(cut.deep).toMatch(/^#[0-9A-F]{6}$/);
    expect(cut.edge).toMatch(/^#[0-9A-F]{6}$/);
  }
});
