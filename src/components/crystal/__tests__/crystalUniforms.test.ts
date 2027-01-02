/**
 * The numbers the shaders read. A shader takes them as one long list, so one number too
 * many or in another place draws rubbish without an error: the count and the order are
 * read here from the shader's own declarations, and every name is checked for its value.
 */
import { CRYSTAL_CHAPTERS, CRYSTAL_FLASH, CRYSTAL_PALETTE, CRYSTAL_SKSL } from '../crystalData';
import { createMotion, CrystalPose, GROUND, STAGE_CX, step } from '../crystalMotion';
import {
  Bounds,
  COMPOSE_UNIFORMS,
  composeUniforms,
  dayColours,
  SHAPE_UNIFORMS,
  shapeUniforms,
  starsNow,
  sunAt,
  TILT,
  turned,
  UNIFORM_PX,
  unlitMatrix,
} from '../crystalUniforms';

const SIZE: Record<string, number> = { float: 1, vec2: 2, vec3: 3, vec4: 4, mat3: 9 };

/** Where every number starts, as the shader declares them; and how many there are. */
function declared(sksl: string): { at: Record<string, number>; count: number } {
  const at: Record<string, number> = {};
  let count = 0;
  for (const [, type, name, times] of sksl.matchAll(/uniform (\w+) (\w+)(?:\[(\d+)\])?;/g)) {
    if (type === 'shader') continue;
    at[name!] = count;
    count += SIZE[type!]! * Number(times ?? 1);
  }
  return { at, count };
}

/** What the shader finds under each name. */
function byName(sksl: string, u: number[]): Record<string, number[]> {
  const { at, count } = declared(sksl);
  const names = Object.keys(at);
  return Object.fromEntries(
    names.map((name, i) => [name, u.slice(at[name]!, at[names[i + 1] ?? ''] ?? count)])
  );
}

const pose = (over: Partial<CrystalPose> = {}): CrystalPose => ({
  ...step(createMotion({ stage: 0, size: 1, day: 0.5, gold: false, still: false, grown: 1 }), 1 / 60),
  ...over,
});
const THEMES = [
  { name: 'dark', light: false },
  { name: 'light', light: true },
] as const;
const look = (light: boolean) => (light ? CRYSTAL_PALETTE.light : CRYSTAL_PALETTE.dark);

function shape(chapter: number, p: CrystalPose, light: boolean, grow = 1) {
  const ch = CRYSTAL_CHAPTERS[chapter]!;
  const u: number[] = [];
  const bounds: Bounds = { left: 0, top: 0, right: 0, bottom: 0 };
  const palette = look(light);
  shapeUniforms(u, p, ch, grow, p.size, palette, dayColours(palette, p.day, light), light, 0.4, bounds);
  return { u, bounds, ch };
}

describe('the numbers for the shaders', () => {
  it('has as many of them as the shaders declare', () => {
    expect(declared(CRYSTAL_SKSL.main).count).toBe(SHAPE_UNIFORMS);
    expect(declared(CRYSTAL_SKSL.main).at.uPx).toBe(UNIFORM_PX);
    expect(declared(CRYSTAL_SKSL.compose).count).toBe(COMPOSE_UNIFORMS);
  });

  it.each(THEMES)('fills every one with a number ($name)', ({ light }) => {
    for (let chapter = 0; chapter < CRYSTAL_CHAPTERS.length; chapter++) {
      for (const grow of [0, 0.3, 1]) {
        for (const day of [0, 0.5, 1]) {
          const { u } = shape(chapter, pose({ day, angle: day * 5 }), light, grow);
          expect(u).toHaveLength(SHAPE_UNIFORMS);
          expect(u.filter(x => !Number.isFinite(x))).toEqual([]);
        }
      }
    }
    const u: number[] = [];
    composeUniforms(u, pose(), 40, look(light), dayColours(look(light), 0.5, light), light, true, 3, 2.4);
    expect(u).toHaveLength(COMPOSE_UNIFORMS);
    expect(u.filter(x => !Number.isFinite(x))).toEqual([]);
  });

  /** Every number different, at the end of the day (its colours are then the last of the palette). */
  const telling = pose({
    day: 1, phase: 0.5, time: 5.5, angle: 1.3, sway: 0.01, size: 0.93, gap: 21, close: 0.61, wave: 0.41,
    waveAmount: 0.51, goldY: 71, goldAmount: 0.81, glint: 0.91, boost: 0.07, hot: 0.21, shot: 0.31, blaze: 0.2,
    surge: 0.4,
  });
  const last = (stops: readonly (readonly number[])[]) => stops[stops.length - 1]!.slice(1);
  const flipped = (m: number[]) => [0, 3, 6, 1, 4, 7, 2, 5, 8].map(i => m[i]!);

  function wantedMain(chapter: number, light: boolean): Record<string, number[]> {
    const p = look(light);
    const ch = CRYSTAL_CHAPTERS[chapter]!;
    const count = ch.shards.length / 10;
    const s = ch.scale * telling.size;
    const whole = turned(telling.angle, TILT + telling.sway);
    const ring = turned(telling.angle * -0.55, TILT);
    const centre = [STAGE_CX, GROUND - telling.gap + ch.bot * s] as const;
    const box: number[] = [];
    const root: number[] = [];
    for (let i = 0; i < 31; i++) {
      if (i >= count) {
        box.push(0, 0, -1, 0);
        root.push(0, 0, 0, 1);
        continue;
      }
      const [x, y, z, r, walls, circles, ...from] = ch.shards.slice(i * 10, i * 10 + 9) as [
        number, number, number, number, number, number, ...number[],
      ];
      const m = circles > 0 ? ring : whole;
      const to = (row: number) => m[row]! * x + m[row + 3]! * y + m[row + 6]! * z;
      box.push(centre[0] + to(0) * s, centre[1] - to(1) * s, (r * s + 1.5) ** 2, walls + (circles > 0 ? 32 : 0));
      root.push(...from, 1);
    }
    return {
      uM: whole,
      uM2: ring,
      uT: flipped(whole),
      uT2: flipped(ring),
      uDay: [1],
      uLight: [light ? 1 : 0],
      uPhase: [telling.phase],
      uTop: [ch.top],
      uBot: [ch.bot],
      uWave: [telling.wave],
      uWaveA: [telling.waveAmount],
      uClose: [telling.close],
      uWarm: [0],
      uS: [s],
      uGoldY: [telling.goldY],
      uGoldA: [telling.goldAmount],
      uGlint: [telling.glint],
      uPx: [0.4 / s],
      uN: [count],
      uC: [...centre],
      uI: [p.pow[1]! + telling.boost, p.reach[1]! * ch.reach, p.amb[1]!],
      uJ: [p.gold.pow + telling.boost, p.gold.reach, p.gold.amb],
      uSun: sunAt(1),
      uFA: dayColours(p, 1, light).under,
      uB: [...p.body, ...p.gold.body],
      uG: [...last(p.g0), ...last(p.g1), ...last(p.g2), ...p.gold.glow],
      uBox: box,
      uRoot: root,
      uK: [...p.kinds],
      uX: [...p.effect],
    };
  }

  function wantedCompose(light: boolean): Record<string, number[]> {
    const p = look(light);
    return {
      uUn: [light ? 0 : 1],
      uTip: [GROUND - telling.gap],
      uGround: [GROUND],
      uHalf: [47],
      uClose: [telling.close],
      uTime: [telling.time],
      uLight: [light ? 1 : 0],
      uX: [STAGE_CX],
      uHaloK: [p.haloK * 1.1 * 1.16 * 1.11],
      uBloomK: [p.bloomK * 1.3],
      uFieldK: [p.fieldK * 1.1 * 1.14],
      uAir: [p.air * 1.2],
      uThread: [0.62],
      uHot: [telling.hot],
      uShot: [telling.shot],
      uGoldY: [telling.goldY],
      uGoldA: [telling.goldAmount],
      uDpr: [3],
      uSc: [2.4],
      uHalo: [...last(p.halo), ...p.gold.halo],
      uFA: [...last(p.fa), ...p.gold.fa],
      uFB: [...last(p.fb), ...p.gold.fb],
      uFH: [...last(p.fh), ...p.gold.fh],
    };
  }

  const near = (wanted: Record<string, number[]>) =>
    Object.fromEntries(
      Object.entries(wanted).map(([name, numbers]) => [name, numbers.map(x => expect.closeTo(x, 9))])
    );

  // The last chapter has the shards that circle around and no room left; the fourth has room left.
  it.each([
    { chapter: 3, ...THEMES[0] },
    { chapter: 3, ...THEMES[1] },
    { chapter: 5, ...THEMES[0] },
    { chapter: 5, ...THEMES[1] },
  ])('gives the crystal each one under its own name (chapter $chapter, $name)', ({ chapter, light }) => {
    const { u } = shape(chapter, telling, light);
    expect(byName(CRYSTAL_SKSL.main, u)).toEqual(near(wantedMain(chapter, light)));
  });

  it.each(THEMES)('gives the last step each one under its own name ($name)', ({ light }) => {
    const p = look(light);
    const u: number[] = [];
    composeUniforms(u, telling, 47, p, dayColours(p, 1, light), light, !light, 3, 2.4);
    expect(byName(CRYSTAL_SKSL.compose, u)).toEqual(near(wantedCompose(light)));
  });

  it('would notice any two that trade places', () => {
    // Two that are the same in every run above could trade places unseen.
    const twins = (runs: Record<string, number[]>[]) => {
      const names = Object.keys(runs[0]!);
      const same = (a: string, b: string) =>
        runs.every(run => JSON.stringify(run[a]) === JSON.stringify(run[b]));
      return names.flatMap((a, i) => names.slice(i + 1).filter(b => same(a, b)).map(b => `${a} = ${b}`));
    };
    expect(twins([wantedMain(3, false), wantedMain(3, true), wantedMain(5, false), wantedMain(5, true)])).toEqual([]);
    expect(twins([wantedCompose(false), wantedCompose(true)])).toEqual([]);
  });

  it('throws ice from below on the ice, gold on the gold', () => {
    for (const { light } of THEMES) {
      const [r, , b, goldR, , goldB] = dayColours(look(light), 0.5, light).under as [
        number, number, number, number, number, number,
      ];
      expect(b).toBeGreaterThan(r * 4);
      expect(goldR).toBeGreaterThan(goldB * 4);
    }
  });

  it('draws the whole crystal: every shard lies inside the drawn rectangle', () => {
    CRYSTAL_CHAPTERS.forEach((_, chapter) => {
      const { u, bounds, ch } = shape(chapter, pose({ angle: 1.3 }), false);
      const box = declared(CRYSTAL_SKSL.main).at.uBox!;
      for (let i = 0; i < ch.shards.length / 10; i++) {
        const radius = Math.sqrt(u[box + i * 4 + 2]!);
        expect(u[box + i * 4]! - radius).toBeGreaterThanOrEqual(bounds.left);
        expect(u[box + i * 4]! + radius).toBeLessThanOrEqual(bounds.right);
        expect(u[box + i * 4 + 1]! - radius).toBeGreaterThanOrEqual(bounds.top);
        expect(u[box + i * 4 + 1]! + radius).toBeLessThanOrEqual(bounds.bottom);
      }
    });
  });
});

describe('the flashes', () => {
  it('has a line of what is covered for every tip', () => {
    for (const ch of CRYSTAL_CHAPTERS) {
      expect(ch.seen).toHaveLength(ch.stars.length / 10);
      expect(ch.seen.every(bits => /^[0-9a-f]{30}$/.test(bits))).toBe(true);
    }
  });

  it.each(CRYSTAL_CHAPTERS.map((ch, chapter) => ({ ch, chapter })))(
    'come during a turn, two at most, on the crystal (chapter $chapter)',
    ({ ch, chapter }) => {
      let seen = 0;
      for (let degree = 0; degree < 360; degree += 1) {
        const p = pose({ angle: (degree * Math.PI) / 180, day: 0.5 });
        const stars = starsNow(ch, p, 1, CRYSTAL_FLASH);
        expect(stars.length).toBeLessThanOrEqual(2);
        const { bounds } = shape(chapter, p, false);
        for (const s of stars) {
          seen++;
          expect(s.k).toBeGreaterThan(0);
          expect(s.x).toBeGreaterThanOrEqual(bounds.left);
          expect(s.x).toBeLessThanOrEqual(bounds.right);
          expect(s.y).toBeGreaterThanOrEqual(bounds.top);
          expect(s.y).toBeLessThanOrEqual(bounds.bottom);
        }
      }
      expect(seen).toBeGreaterThan(5);
    }
  );
});

describe('a chapter still ahead has another colour', () => {
  /** A colour (0–1) through the filter, as Skia does it. */
  const through = (matrix: number[], [r, g, b, a]: [number, number, number, number]) =>
    [0, 1, 2, 3].map(row => {
      const [x, y, z, w, add] = matrix.slice(row * 5, row * 5 + 5) as [number, number, number, number, number];
      return Math.min(1, Math.max(0, r * x + g * y + b * z + a * w + add));
    });
  const luma = ([r, g, b]: number[]) => 0.213 * r! + 0.715 * g! + 0.072 * b!;
  const vivid = ([r, g, b]: number[]) => Math.max(r!, g!, b!) - Math.min(r!, g!, b!);
  const ICE: [number, number, number, number] = [0.16, 0.62, 0.95, 1];
  const SHADOW: [number, number, number, number] = [0.03, 0.16, 0.42, 1];

  it.each(THEMES)('lit, it is the crystal itself ($name)', ({ light }) => {
    const same = through(unlitMatrix(light, 0), ICE);
    same.forEach((x, i) => expect(x).toBeCloseTo(ICE[i]!, 9));
  });

  it('by night it is duller and darker', () => {
    const out = through(unlitMatrix(false, 1), ICE);
    expect(vivid(out)).toBeLessThan(vivid(ICE) * 0.6);
    expect(luma(out)).toBeLessThan(luma(ICE));
    expect(luma(out)).toBeGreaterThan(luma(ICE) * 0.7);
  });

  it('by day it is clear ice: even its shadows are lighter than the crystals already reached', () => {
    const matrix = unlitMatrix(true, 1);
    expect(luma(through(matrix, SHADOW))).toBeGreaterThan(luma(ICE));
    expect(vivid(through(matrix, ICE))).toBeLessThan(vivid(ICE) * 0.4);
  });

  it.each([
    { ...THEMES[0], hint: 0.05 },
    { ...THEMES[1], hint: 0.3 },
  ])('has no glow, and only a hint of its field ($name)', ({ light, hint }) => {
    const drawn = (unlit: number) => {
      const u: number[] = [];
      composeUniforms(u, pose({ unlit }), 40, look(light), dayColours(look(light), 0.5, light), light, true, 3, 2.4);
      return byName(CRYSTAL_SKSL.compose, u);
    };
    const [lit, half, dark] = [drawn(0), drawn(0.5), drawn(1)];
    for (const glow of ['uHaloK', 'uBloomK', 'uAir']) {
      expect(half![glow]![0]).toBeCloseTo(lit![glow]![0]! / 2, 9);
      expect(dark![glow]![0]).toBeCloseTo(0, 9);
    }
    expect(dark!.uFieldK![0]! / lit!.uFieldK![0]!).toBeCloseTo(hint, 9);
  });

  it.each(THEMES)('what is transparent stays transparent ($name)', ({ light }) => {
    expect(through(unlitMatrix(light, 1), [0.5, 0.5, 0.5, 0.3])[3]).toBeCloseTo(0.3, 9);
  });
});
