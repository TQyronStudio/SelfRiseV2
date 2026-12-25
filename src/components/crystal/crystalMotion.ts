/**
 * How the hovering crystal moves: pure functions on plain numbers, run on the UI thread
 * once per drawn frame (tested in __tests__/crystalMotion.test.ts).
 *
 * The owner's rules (premium-design-plan.md 11.6):
 * - the turn is constant; a tick never changes it, only a finger can, then it eases back;
 * - it hovers between two poles that push each other away: the closer, the brighter;
 * - a tick first presses the crystal down to the same gap, then the field throws it up,
 *   so every tick is equally strong;
 * - gold means only "the day is done"; it climbs from the ground, never mixes with ice.
 *
 * Everything is in the design space of the stage: 400 × 300 points, y down.
 */

export const STAGE_WIDTH = 400;
export const STAGE_HEIGHT = 300;
export const STAGE_CX = 200;
/** The arc's centre and radius the stage was drawn for; the whole stage scales with the radius. */
export const STAGE_ARC_Y = 224;
export const STAGE_ARC_RADIUS = 146;
export const GROUND = 240;
/** The crystal's middle, whatever its chapter. */
export const CRYSTAL_MIDDLE = 163;
/** The part of the stage that is drawn: beyond it the glow, the field and the dust are gone. */
export const VIEW = { x: 40, y: 60, width: 320, height: 240 } as const;

/** The gap between the crystal and the ground: nearest and furthest at rest, and when pressed. */
export const GAP_NEAR = 15;
export const GAP_FAR = 27;
export const GAP_PRESSED = 10;
/** One breath: down, up. The sun on the arc breathes the same 4.4 s. */
export const BREATH_S = 4.4;
/** Radians a second (12 degrees). */
export const SPIN = (12 * Math.PI) / 180;
/** How far the crystal turns per point of a horizontal drag. */
export const DRAG_TURN = 0.012;
const MAX_SPIN = 7;
const PRESS_S = 0.085;
const GOLD_RISE_S = 0.72;
const GOLD_FALL_S = 0.38;
/** A new chapter: the old crystal heats up and sinks for this long, then the field throws the new one up. */
const CHARGE_S = 0.46;
const MORPH_S = 1.9;
const LIFT_MAX = 11;
/** The angle starts again here: 20 turns, because the shards that circle around turn 0.55 times as fast. */
const ANGLE_WRAP = 40 * Math.PI;
/** Where the edge between ice and gold rests, in points above the ground. */
export const GOLD_LOW = -14;
export const GOLD_HIGH = 330;

export interface Mote {
  t: number;
  x0: number;
  y0: number;
  dx: number;
  up: number;
  r: number;
  life: number;
  hue: number;
}

export interface CrystalMotion {
  time: number;
  phase: number;
  /** Height above the resting gap and its speed. */
  lift: number;
  liftSpeed: number;
  angle: number;
  spin: number;
  held: boolean;
  /** Reduce motion: no turn, no hovering, no flashes; the component dissolves the states. */
  still: boolean;
  /** Light inside: the day's share, eased towards its goal. */
  day: number;
  goal: number;
  gold: boolean;
  front: number;
  stage: number;
  /** Size inside the chapter (crystalGrowth), eased. */
  size: number;
  sizeGoal: number;
  /** The entrance: 0 = nothing, 1 = grown. */
  grown: number;
  press: { t: number; from: number; finish: boolean } | null;
  hits: { t: number; big: boolean }[];
  wave: number;
  morph: { t: number; from: number; to: number; lift: number; thrown: boolean } | null;
  dust: Mote[];
}

/** One crystal on the stage and how much of it has grown. Two while a chapter turns into the next. */
export interface CrystalOnStage {
  stage: number;
  grow: number;
}

/** What the painter needs to know about one moment. */
export interface CrystalPose {
  list: CrystalOnStage[];
  gap: number;
  /** 0 = the poles are apart, 1 = pressed together. */
  close: number;
  surge: number;
  hot: number;
  shot: number;
  wave: number;
  waveAmount: number;
  boost: number;
  blaze: number;
  goldY: number;
  goldAmount: number;
  sway: number;
  glint: number;
  phase: number;
  angle: number;
  day: number;
  size: number;
  time: number;
}

/** Where the crystal's middle is, for an arc of this radius with its centre here. */
export function crystalMiddle(arc: { radius: number; cx: number; cy: number }): { x: number; y: number } {
  return { x: arc.cx, y: arc.cy + ((CRYSTAL_MIDDLE - STAGE_ARC_Y) * arc.radius) / STAGE_ARC_RADIUS };
}

function clamp01(x: number): number {
  'worklet';
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function smooth(a: number, b: number, x: number): number {
  'worklet';
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
}

/** Half of the crystal's width by chapter: the dust starts under it. */
const HALF_WIDTH = [25, 29, 34, 35, 47, 48];

export function createMotion(start: {
  stage: number;
  size: number;
  day: number;
  gold: boolean;
  still: boolean;
  grown: number;
}): CrystalMotion {
  'worklet';
  return {
    time: 0,
    phase: 2.6,
    lift: 0,
    liftSpeed: 0,
    angle: 0.5,
    spin: start.still ? 0 : SPIN,
    held: false,
    still: start.still,
    day: start.day,
    goal: start.day,
    gold: start.gold,
    front: start.gold ? 1 : 0,
    stage: start.stage,
    size: start.size,
    sizeGoal: start.size,
    grown: start.grown,
    press: null,
    hits: [],
    wave: -1,
    morph: null,
    dust: [],
  };
}

/** The resting gap at this point of the breath. */
export function restingGap(m: CrystalMotion): number {
  'worklet';
  const down = m.still ? 0.34 : Math.pow(0.5 + 0.5 * Math.cos(m.phase), 1.6);
  return GAP_FAR - (GAP_FAR - GAP_NEAR) * down;
}

function throwDust(m: CrystalMotion, count: number, big: boolean): void {
  'worklet';
  const y = GROUND - (restingGap(m) + m.lift) * 0.55;
  const half = HALF_WIDTH[m.stage] ?? 30;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    m.dust.push({
      t: -Math.random() * (big ? 0.35 : 0.1),
      x0: side * (3 + Math.random() * half * 0.45),
      y0: y + (Math.random() - 0.5) * 4,
      dx: side * (18 + Math.random() * (big ? 74 : 44)),
      up: (Math.random() < 0.62 ? -1 : 0.35) * (6 + Math.random() * (big ? 58 : 20)),
      r: 0.7 + Math.random() * (big ? 1.3 : 0.8),
      life: (big ? 1.5 : 1.0) + Math.random() * 0.7,
      hue: Math.random(),
    });
  }
}

/** The field throws the pressed crystal up. */
function release(m: CrystalMotion, big: boolean): void {
  'worklet';
  m.liftSpeed = big ? 66 : 50;
  m.lift = GAP_PRESSED - restingGap(m);
  m.hits.push({ t: 0, big });
  throwDust(m, big ? 30 : 10, big);
  if (!big) m.wave = 0;
}

/** The light the crystal should hold now: the share of the day that is done. */
export function setDay(m: CrystalMotion, day: number): void {
  'worklet';
  m.goal = clamp01(day);
}

/** A habit was finished; `finish` = and the day with it, so the ice turns to gold. */
export function tick(m: CrystalMotion, finish: boolean): void {
  'worklet';
  if (m.still) {
    if (finish) m.gold = true;
    return;
  }
  m.press = { t: 0, from: m.lift, finish: finish || (m.press !== null && m.press.finish) };
}

/** A finished day was opened again: the gold sinks back into the ground. */
export function unfinish(m: CrystalMotion): void {
  'worklet';
  if (m.press) m.press.finish = false;
  m.gold = false;
}

/** The user reached a new chapter: the old crystal grows into the next one. */
export function changeStage(m: CrystalMotion, to: number, size: number): void {
  'worklet';
  m.sizeGoal = size;
  const now = m.morph ? m.morph.to : m.stage;
  if (to === now) return;
  if (m.still || m.morph) {
    m.morph = null;
    m.stage = to;
    m.size = size;
    return;
  }
  m.morph = { t: 0, from: m.stage, to, lift: m.lift, thrown: false };
}

/**
 * The page is still being put together (the habits and the XP arrive a moment after the
 * screen): the crystal is simply so, nothing "happened". Once it has started to grow, the
 * light and the gold go there on their own, only without a tick.
 */
export function arrange(
  m: CrystalMotion,
  now: { stage: number; size: number; day: number; gold: boolean }
): void {
  'worklet';
  m.goal = clamp01(now.day);
  m.gold = now.gold;
  m.sizeGoal = now.size;
  m.press = null;
  m.morph = null;
  m.stage = now.stage;
  if (m.grown <= 0 || m.still) {
    m.day = m.goal;
    m.front = now.gold ? 1 : 0;
    m.size = now.size;
  }
}

/** No motion: everything jumps to where it was going (the component dissolves over it). */
export function settle(m: CrystalMotion): void {
  'worklet';
  if (m.morph) m.stage = m.morph.to;
  if (m.press && m.press.finish) m.gold = true;
  m.morph = null;
  m.press = null;
  m.hits = [];
  m.dust = [];
  m.wave = -1;
  m.lift = 0;
  m.liftSpeed = 0;
  m.day = m.goal;
  m.size = m.sizeGoal;
  m.front = m.gold ? 1 : 0;
  m.grown = 1;
}

export function setStill(m: CrystalMotion, still: boolean): void {
  'worklet';
  if (m.still === still) return;
  m.still = still;
  m.held = false;
  m.spin = still ? 0 : SPIN;
  if (still) settle(m);
}

export function grab(m: CrystalMotion): void {
  'worklet';
  if (!m.still) m.held = true;
}

/** The finger moved by `dx` points of the stage. */
export function drag(m: CrystalMotion, dx: number): void {
  'worklet';
  if (m.held) m.angle += dx * DRAG_TURN;
}

/** Let go: it keeps the finger's speed (points of the stage a second) and eases back. */
export function letGo(m: CrystalMotion, speed: number): void {
  'worklet';
  if (!m.held) return;
  m.held = false;
  m.spin = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, speed * DRAG_TURN));
}

/** Does this moment need every frame, or is half of them enough (an edge moves less than a pixel)? */
export function isLively(m: CrystalMotion): boolean {
  'worklet';
  return (
    m.press !== null ||
    m.morph !== null ||
    m.hits.length > 0 ||
    m.dust.length > 0 ||
    m.wave >= 0 ||
    m.held ||
    m.grown < 1 ||
    Math.abs(m.spin - (m.still ? 0 : SPIN)) > 0.25 ||
    Math.abs(m.liftSpeed) > 1.5 ||
    Math.abs(m.goal - m.day) > 0.01 ||
    (m.front > 0 && m.front < 1)
  );
}

/** Moves everything by `dt` seconds and says how the crystal looks now. */
export function step(m: CrystalMotion, dt: number): CrystalPose {
  'worklet';
  m.time += dt;
  m.phase = m.still ? 2.2 : (m.phase + (dt * 2 * Math.PI) / BREATH_S) % (2 * Math.PI);
  m.day += (m.goal - m.day) * Math.min(1, dt * 3.2);
  if (Math.abs(m.goal - m.day) < 0.0005) m.day = m.goal;
  m.size += (m.sizeGoal - m.size) * Math.min(1, dt * 2.4);

  const morph = m.morph;
  if (morph && !morph.thrown) {
    const e = smooth(0, CHARGE_S, morph.t);
    m.lift = morph.lift * (1 - e) + (GAP_PRESSED - restingGap(m)) * e;
    m.liftSpeed = 0;
  } else if (m.press) {
    m.press.t += dt;
    const x = clamp01(m.press.t / PRESS_S);
    m.lift = m.press.from + (GAP_PRESSED - restingGap(m) - m.press.from) * (1 - (1 - x) * (1 - x));
    if (x >= 1) {
      const finish = m.press.finish;
      m.press = null;
      release(m, finish);
      if (finish) m.gold = true;
    }
  } else if (!m.still) {
    m.liftSpeed += (-m.lift * 22 - m.liftSpeed * 4.4) * dt;
    m.lift += m.liftSpeed * dt;
    if (m.lift > LIFT_MAX) {
      m.lift = LIFT_MAX;
      m.liftSpeed *= 0.5;
    }
  }

  // The turn: only a finger can change it, then it eases back.
  if (!m.held) {
    const target = m.still ? 0 : SPIN;
    m.spin += (target - m.spin) * Math.min(1, dt * 1.1);
    m.angle = (m.angle + m.spin * dt) % ANGLE_WRAP;
  }

  let surge = 0;
  let hot = 0;
  let boost = 0;
  for (const h of m.hits) {
    h.t += dt;
    const up = 1 - Math.exp(-(h.t + 0.03) / 0.03);
    surge += Math.exp(-h.t / (h.big ? 0.55 : 0.36)) * up;
    hot += Math.exp(-h.t / (h.big ? 0.42 : 0.22)) * up * (h.big ? 1.3 : 1);
    boost += Math.exp(-h.t / (h.big ? 0.7 : 0.4)) * up * (h.big ? 0.35 : 0.16);
  }
  const lastHit = m.hits[m.hits.length - 1];
  const shot = lastHit ? 1 - Math.exp(-lastHit.t / 0.16) : 0;
  if (m.hits.length > 0 && (m.hits[0]?.t ?? 0) > 3) m.hits = m.hits.filter(h => h.t < 3);
  surge = Math.min(1.2, surge);
  hot = Math.min(1.5, hot);

  // A band of light runs up through the crystal.
  let wave = 0;
  let waveAmount = 0;
  if (m.wave >= 0) {
    m.wave += dt;
    const x = m.wave / 0.7;
    wave = -0.15 + 1.4 * x;
    waveAmount = Math.sin(Math.PI * clamp01(x)) * 0.6;
    if (x >= 1) m.wave = -1;
  }

  // The edge between ice and gold climbs from the ground: below it all is gold, above it all is ice.
  if (!m.still) m.front = clamp01(m.front + (m.gold ? dt / GOLD_RISE_S : -dt / GOLD_FALL_S));
  const goldY =
    m.front >= 1
      ? GOLD_HIGH
      : m.front <= 0
        ? GOLD_LOW
        : GOLD_LOW + 150 * m.front + (GOLD_HIGH - GOLD_LOW - 150) * Math.pow(m.front, 6);
  const goldAmount =
    m.front > 0 && m.front < 1 ? Math.min(1, m.front * 8) * (1 - smooth(0.84, 1, m.front)) * (m.gold ? 1 : 0.4) : 0;

  let list: CrystalOnStage[] = [{ stage: m.stage, grow: m.grown }];
  let blaze = 0;
  if (morph) {
    morph.t += dt;
    const t = morph.t;
    const oldOne = { stage: morph.from, grow: 1 - smooth(0.14, 0.66, t) };
    const newOne = { stage: morph.to, grow: clamp01((t - 0.36) / 1.15) };
    // The larger of the two stands in front.
    list = newOne.grow > oldOne.grow ? [oldOne, newOne] : [newOne, oldOne];
    blaze = t < CHARGE_S ? Math.pow(t / CHARGE_S, 2) : Math.exp(-(t - CHARGE_S) / 0.42);
    if (t > CHARGE_S && !morph.thrown) {
      morph.thrown = true;
      m.stage = morph.to;
      m.size = m.sizeGoal;
      const finish = m.press !== null && m.press.finish;
      m.press = null;
      release(m, true);
      if (finish) m.gold = true;
    }
    if (t > MORPH_S) m.morph = null;
  }

  if (m.dust.length > 0) {
    for (const p of m.dust) p.t += dt;
    m.dust = m.dust.filter(p => p.t < p.life);
  }

  const gap = restingGap(m) + m.lift;
  const near = clamp01(1 - (gap - GAP_NEAR) / (GAP_FAR - GAP_NEAR));
  return {
    list,
    gap,
    close: Math.min(1, near + surge * 0.85 * (1 - near)),
    surge,
    hot,
    shot,
    wave,
    waveAmount,
    boost: boost + blaze * 1.15,
    blaze,
    goldY,
    goldAmount,
    sway: m.still ? 0 : Math.sin((m.time * 2 * Math.PI) / 8.3) * 0.016,
    glint: m.still ? 0 : 1,
    phase: m.phase,
    angle: m.angle,
    day: clamp01(m.day),
    size: m.size,
    time: m.still ? 0 : m.time,
  };
}

/** Where a speck of dust is now and how bright; null = not on its way yet. */
export function moteAt(p: Mote): { x: number; y: number; r: number; alpha: number } | null {
  'worklet';
  const x = p.t / p.life;
  if (x < 0 || x > 1) return null;
  const e = 1 - Math.pow(1 - x, 2.6);
  return {
    x: STAGE_CX + p.x0 + p.dx * e,
    y: p.y0 + p.up * e * e * (1.15 - 0.15 * e),
    r: p.r * (1 - 0.35 * x),
    alpha: Math.pow(1 - x, 1.3) * Math.min(1, x * 12),
  };
}
