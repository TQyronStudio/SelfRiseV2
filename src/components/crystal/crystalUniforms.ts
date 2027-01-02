/**
 * From a pose (crystalMotion.ts) to the numbers the shaders read, in the exact order they
 * are declared in crystalData.ts. Pure, runs on the UI thread; the order and the count are
 * guarded by __tests__/crystalUniforms.test.ts.
 */
import type { CrystalChapter, CrystalPalette } from './crystalData';
import { type CrystalPose, GROUND, STAGE_CX } from './crystalMotion';

/** Numbers of the main and the glow shader, and of the last one that puts it all together. */
export const SHAPE_UNIFORMS = 412;
export const COMPOSE_UNIFORMS = 43;
/** Where `uPx` sits: the only number that differs between the crystal and its glow. */
export const UNIFORM_PX = 49;
const MAX_SHARDS = 31;
/** How far the crystal leans towards the viewer, in radians. */
export const TILT = 0.13;

type Stops = readonly (readonly number[])[];

/** The colours of one moment of the day (linear light); worked out again only when the day moves. */
export interface DayColours {
  key: number;
  halo: number[];
  fa: number[];
  fb: number[];
  fh: number[];
  /** What the field throws on the faces that look down: ice, gold. */
  under: number[];
  /** The three steps of the inner light: ice, then gold. */
  glow: number[];
}

/** Reads a colour between its stops; `out` gets r, g, b appended. */
function pushStop(out: number[], stops: Stops, x: number): void {
  'worklet';
  let i = 0;
  while (i < stops.length - 2 && x > (stops[i + 1]?.[0] ?? 1)) i++;
  const a = stops[i]!;
  const b = stops[i + 1] ?? a;
  const span = b[0]! - a[0]!;
  const t = span <= 0 ? 0 : Math.max(0, Math.min(1, (x - a[0]!) / span));
  out.push(a[1]! + (b[1]! - a[1]!) * t, a[2]! + (b[2]! - a[2]!) * t, a[3]! + (b[3]! - a[3]!) * t);
}

export function dayColours(p: CrystalPalette, day: number, light: boolean): DayColours {
  'worklet';
  const halo: number[] = [];
  const fa: number[] = [];
  const fb: number[] = [];
  const fh: number[] = [];
  const glow: number[] = [];
  pushStop(halo, p.halo, day);
  pushStop(fa, p.fa, day);
  pushStop(fb, p.fb, day);
  pushStop(fh, p.fh, day);
  pushStop(glow, p.g0, day);
  pushStop(glow, p.g1, day);
  pushStop(glow, p.g2, day);
  glow.push(...p.gold.glow);
  const under: number[] = [];
  const dim = light ? 0.5 : 0.9;
  for (let i = 0; i < 3; i++) under.push((fa[i]! + (fb[i]! - fa[i]!) * 0.55) * dim);
  for (let i = 0; i < 3; i++) under.push((p.gold.fa[i]! + (p.gold.fb[i]! - p.gold.fa[i]!) * 0.35) * dim);
  halo.push(...p.gold.halo);
  fa.push(...p.gold.fa);
  fb.push(...p.gold.fb);
  fh.push(...p.gold.fh);
  return { key: day, halo, fa, fb, fh, under, glow };
}

/** Columns = where the crystal's x, y and z (up) point on the screen: right, up, towards the viewer. */
export function turned(angle: number, tilt: number): number[] {
  'worklet';
  const c = Math.cos(angle);
  const n = Math.sin(angle);
  const o = Math.cos(tilt);
  const i = Math.sin(tilt);
  return [c, n * i, -n * o, -n, c * i, -c * o, 0, o, i];
}

/** The light that makes the faces flash: it travels with the sun on the arc. */
export function sunAt(day: number): [number, number, number] {
  'worklet';
  const a = Math.PI * (1 - day);
  const x = Math.cos(a);
  const y = Math.sin(a) * 0.85 + 0.22;
  const l = Math.sqrt(x * x + y * y + 0.62 * 0.62);
  return [x / l, y / l, 0.62 / l];
}

/** The rectangle the crystal can touch: nothing outside it has to be drawn. */
export interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function push9(u: number[], at: number, m: number[]): void {
  'worklet';
  for (let i = 0; i < 9; i++) u[at + i] = m[i]!;
}

function pushTransposed(u: number[], at: number, m: number[]): void {
  'worklet';
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) u[at + c * 3 + r] = m[r * 3 + c]!;
}

/**
 * Fills `u` (SHAPE_UNIFORMS numbers) for one crystal. `size` = points per model unit against
 * the chapter's full size; `px` = one pixel of the surface in stage points.
 */
export function shapeUniforms(
  u: number[],
  pose: CrystalPose,
  ch: CrystalChapter,
  grow: number,
  size: number,
  p: CrystalPalette,
  colours: DayColours,
  light: boolean,
  px: number,
  bounds: Bounds
): void {
  'worklet';
  const day = pose.day;
  const s = ch.scale * size;
  const m = turned(pose.angle, TILT + pose.sway);
  const ring = turned(-pose.angle * 0.55, TILT);
  const cy = GROUND - pose.gap + ch.bot * s;
  push9(u, 0, m);
  push9(u, 9, ring);
  pushTransposed(u, 18, m);
  pushTransposed(u, 27, ring);
  const shardCount = ch.shards.length / 10;
  const power = p.pow[0]! + (p.pow[1]! - p.pow[0]!) * Math.pow(day, light ? 0.62 : 0.95) + pose.boost;
  const reach = (p.reach[0]! + (p.reach[1]! - p.reach[0]!) * Math.pow(day, light ? 0.7 : 0.9)) * ch.reach;
  const sun = sunAt(day);
  let k = 36;
  u[k++] = day;
  u[k++] = light ? 1 : 0;
  u[k++] = pose.phase;
  u[k++] = ch.top;
  u[k++] = ch.bot;
  u[k++] = pose.wave;
  u[k++] = pose.waveAmount;
  u[k++] = pose.close;
  u[k++] = 0; // the warm heart: the style the owner did not choose
  u[k++] = s;
  u[k++] = pose.goldY;
  u[k++] = pose.goldAmount;
  u[k++] = pose.glint;
  u[k++] = px / s;
  u[k++] = shardCount;
  u[k++] = STAGE_CX;
  u[k++] = cy;
  u[k++] = power;
  u[k++] = reach;
  u[k++] = p.amb[0]! + (p.amb[1]! - p.amb[0]!) * day;
  u[k++] = p.gold.pow + pose.boost;
  u[k++] = p.gold.reach;
  u[k++] = p.gold.amb;
  u[k++] = sun[0];
  u[k++] = sun[1];
  u[k++] = sun[2];
  for (let i = 0; i < 6; i++) u[k++] = colours.under[i]!;
  for (let i = 0; i < 15; i++) u[k++] = p.body[i]!;
  for (let i = 0; i < 15; i++) u[k++] = p.gold.body[i]!;
  for (let i = 0; i < 18; i++) u[k++] = colours.glow[i]!;

  // Every shard: the circle it fits in, and its root with how much of it has grown (the largest first).
  const roots = k + MAX_SHARDS * 4;
  let left = 1e4;
  let top = 1e4;
  let right = -1e4;
  let bottom = -1e4;
  for (let i = 0; i < MAX_SHARDS; i++) {
    const b = k + i * 4;
    const r = roots + i * 4;
    if (i >= shardCount) {
      u[b] = 0;
      u[b + 1] = 0;
      u[b + 2] = -1;
      u[b + 3] = 0;
      u[r] = 0;
      u[r + 1] = 0;
      u[r + 2] = 0;
      u[r + 3] = 1;
      continue;
    }
    const q = i * 10;
    const sh = ch.shards;
    const isRing = sh[q + 5]! > 0;
    const a = Math.max(0, Math.min(1, grow * 1.9 - sh[q + 9]! * 0.9)) - 1;
    const g = grow >= 1 ? 1 : Math.max(0, 1 + 2.3 * a * a * a + 1.3 * a * a);
    const ox = sh[q + 6]!;
    const oy = sh[q + 7]!;
    const oz = sh[q + 8]!;
    const x = ox + (sh[q]! - ox) * g;
    const y = oy + (sh[q + 1]! - oy) * g;
    const z = oz + (sh[q + 2]! - oz) * g;
    const t = isRing ? ring : m;
    const sx = STAGE_CX + (t[0]! * x + t[3]! * y + t[6]! * z) * s;
    const sy = cy - (t[1]! * x + t[4]! * y + t[7]! * z) * s;
    const rad = sh[q + 3]! * g * s + 1.5;
    u[b] = sx;
    u[b + 1] = sy;
    u[b + 2] = g <= 0.001 ? -1 : rad * rad;
    u[b + 3] = sh[q + 4]! + (isRing ? 32 : 0);
    u[r] = ox;
    u[r + 1] = oy;
    u[r + 2] = oz;
    u[r + 3] = g || 1;
    if (g > 0.001) {
      left = Math.min(left, sx - rad);
      right = Math.max(right, sx + rad);
      top = Math.min(top, sy - rad);
      bottom = Math.max(bottom, sy + rad);
    }
  }
  k = roots + MAX_SHARDS * 4;
  for (let i = 0; i < 45; i++) u[k++] = p.kinds[i]!;
  for (let i = 0; i < 3; i++) u[k++] = p.effect[i]!;
  bounds.left = Math.max(0, Math.floor(left));
  bounds.top = Math.max(0, Math.floor(top));
  bounds.right = Math.min(400, Math.ceil(right));
  bounds.bottom = Math.min(300, Math.ceil(bottom));
}

/**
 * A chapter still ahead, told by its colour and not by its light (light already means the
 * day): a colour matrix, `amount` 0–1. On a dark ground it is darker; on a white one a dark
 * crystal would be the heaviest thing there, heavier than those already reached, so there it
 * is clear ice. The small pictures are made with the same one (scripts/crystal-float/stills.mjs).
 */
export function unlitMatrix(light: boolean, amount: number): number[] {
  'worklet';
  const colour = light ? 0.5 : 0.55;
  const bright = light ? 0.42 : 0.85;
  const lift = light ? 0.54 : 0;
  const luma = [0.213, 0.715, 0.072];
  const out: number[] = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const own = i === j ? 1 : 0;
      out.push(own + (((own * colour + (1 - colour) * luma[j]!) * bright - own) * amount));
    }
    out.push(0, lift * amount);
  }
  out.push(0, 0, 0, 1, 0);
  return out;
}

/** Fills `u` (COMPOSE_UNIFORMS numbers) for the halo, the two poles and the ground. */
export function composeUniforms(
  u: number[],
  pose: CrystalPose,
  half: number,
  p: CrystalPalette,
  colours: DayColours,
  light: boolean,
  unpremultiplied: boolean,
  density: number,
  sceneScale: number
): void {
  'worklet';
  const day = pose.day;
  const breath = 1 + 0.16 * Math.cos(pose.phase - 0.5);
  // A chapter still ahead has no glow and only a hint of the field that will carry it. On a
  // dark ground light counts for more: a third of it would still look switched on.
  const lit = 1 - pose.unlit;
  const field = 1 - (light ? 0.7 : 0.95) * pose.unlit;
  let k = 0;
  u[k++] = unpremultiplied ? 1 : 0;
  u[k++] = GROUND - pose.gap;
  u[k++] = GROUND;
  u[k++] = half;
  u[k++] = pose.close;
  u[k++] = pose.time;
  u[k++] = light ? 1 : 0;
  u[k++] = STAGE_CX;
  u[k++] = p.haloK * (0.26 + 0.84 * day) * breath * (1 + 0.55 * pose.blaze) * lit;
  u[k++] = p.bloomK * (1 + 1.5 * pose.blaze) * lit;
  u[k++] = p.fieldK * (0.84 + 0.26 * day) * (1 + pose.surge * 0.35) * field;
  u[k++] = p.air * (0.45 + 0.75 * day) * lit;
  u[k++] = 0.62;
  u[k++] = pose.hot;
  u[k++] = pose.shot;
  u[k++] = pose.goldY;
  u[k++] = pose.goldAmount;
  u[k++] = density;
  u[k++] = sceneScale;
  for (let i = 0; i < 6; i++) u[k++] = colours.halo[i]!;
  for (let i = 0; i < 6; i++) u[k++] = colours.fa[i]!;
  for (let i = 0; i < 6; i++) u[k++] = colours.fb[i]!;
  for (let i = 0; i < 6; i++) u[k++] = colours.fh[i]!;
}

/** A point of the stage where a face has just turned into the light, and how strongly. */
export interface Star {
  x: number;
  y: number;
  k: number;
}

/**
 * Which faces flash right now: the same sum as in the shader. At most two, the strongest, and
 * only at a tip nothing covers (looked up: worked out for every third degree beforehand).
 */
export function starsNow(
  ch: CrystalChapter,
  pose: CrystalPose,
  size: number,
  flash: { azimuth: number; height: number }
): Star[] {
  'worklet';
  const s = ch.scale * size;
  const m = turned(pose.angle, TILT + pose.sway);
  const cy = GROUND - pose.gap + ch.bot * s;
  const sun = sunAt(pose.day);
  const lights: number[] = [];
  for (let i = 0; i < 2; i++) {
    const x = i === 0 ? sun[0] : -0.35 - 0.45 * sun[0];
    const y = i === 0 ? sun[1] : 0.26;
    const z = sun[2] + 1;
    const l = Math.sqrt(x * x + y * y + z * z);
    lights.push(Math.atan2(x, z), Math.asin(y / l));
  }
  const degrees = ((((pose.angle * 180) / Math.PI) % 360) + 360) % 360;
  const step = Math.floor(degrees / 3) % 120;
  let first: Star | null = null;
  let second: Star | null = null;
  const st = ch.stars;
  for (let i = 0; i < st.length; i += 10) {
    const nz = m[2]! * st[i]! + m[5]! * st[i + 1]! + m[8]! * st[i + 2]!;
    if (nz < 0.2) continue;
    const ny = m[1]! * st[i]! + m[4]! * st[i + 1]! + m[7]! * st[i + 2]!;
    const he = Math.asin(Math.max(-1, Math.min(1, ny)));
    // Most faces are nowhere near a light in height: out before the expensive part.
    if (Math.abs(he - lights[1]!) > 0.2 && Math.abs(he - lights[3]!) > 0.2) continue;
    const nx = m[0]! * st[i]! + m[3]! * st[i + 1]! + m[6]! * st[i + 2]!;
    const tx = m[0]! * st[i + 3]! + m[3]! * st[i + 4]! + m[6]! * st[i + 5]!;
    const ty = m[1]! * st[i + 3]! + m[4]! * st[i + 4]! + m[7]! * st[i + 5]!;
    const fx = m[0]! * st[i + 6]! + m[3]! * st[i + 7]! + m[6]! * st[i + 8]!;
    const fy = m[1]! * st[i + 6]! + m[4]! * st[i + 7]! + m[7]! * st[i + 8]!;
    const az = Math.atan2(nx, nz) + ((tx - fx) * 0.8 + (ty - fy) * 0.6) * s * 0.0042;
    let k = 0;
    for (let l = 0; l < 4; l += 2) {
      const a = (az - lights[l]!) / flash.azimuth;
      const e = (he - lights[l + 1]!) / flash.height;
      k = Math.max(k, Math.exp(-a * a - e * e));
    }
    if (k < 0.12) continue;
    const bits = ch.seen[i / 10] ?? '';
    const nibble = parseInt(bits[Math.floor(step / 4)] ?? '0', 16);
    if (((nibble >> (3 - (step % 4))) & 1) === 0) continue;
    const star = { x: STAGE_CX + tx * s, y: cy - ty * s, k: k * Math.min(1, (st[i + 9]! * s) / 6) };
    if (!first || star.k > first.k) {
      second = first;
      first = star;
    } else if (!second || star.k > second.k) {
      second = star;
    }
  }
  return first ? (second ? [first, second] : [first]) : [];
}
