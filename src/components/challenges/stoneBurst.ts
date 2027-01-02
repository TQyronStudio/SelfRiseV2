/**
 * The light a month's stone gives off when it is born (StoneLight.tsx): where its ring and its
 * sparks are at a moment. Plain numbers, run on the UI thread. Everything is counted from the
 * flash, so nothing is kept between two frames and nothing can drift.
 */

/** The ring has left the screen; the last spark has gone out. */
export const RING_MS = 1150;
export const BURST_MS = 3400;
const SPARKS = 110;
/** The air slows a spark down (per second), its weight pulls it back (points per second²). */
const AIR = 2.6;
const WEIGHT = 46;

export interface Spark {
  /** Radians, and points per second at the start. */
  angle: number;
  speed: number;
  /** Half of its length, in points. */
  size: number;
  /** It leaves this long after the flash, and lives this long. */
  late: number;
  life: number;
  /** Radians a second. */
  turn: number;
  /** 0–2: the deep, the bright and the white one. */
  shade: number;
}

/** `reach` = half of the shorter side of the screen: the fast ones get a little beyond it. */
export function makeSparks(
  reach: number,
  random: () => number = Math.random
): Spark[] {
  return Array.from({ length: SPARKS }, (_, i) => {
    // All the way around, a little untidy; every third one is slow and stays near the stone.
    const slow = i % 3 === 0;
    return {
      angle: ((i + random() * 0.9) / SPARKS) * 2 * Math.PI,
      speed:
        reach * AIR * (slow ? 0.35 + 0.4 * random() : 0.8 + 0.6 * random()),
      size: 3.2 + 6.5 * random() * random(),
      late: 60 * random(),
      life: (slow ? 1900 : 1300) + 1300 * random(),
      turn: (random() - 0.5) * 9,
      shade: i % 3,
    };
  });
}

export interface SparkNow {
  x: number;
  y: number;
  turn: number;
  /** How wide the flake looks as it turns over, 0–1. */
  face: number;
  light: number;
}

/** From the middle of the stone; null = not out yet, or gone out. */
export function sparkAt(spark: Spark, ms: number): SparkNow | null {
  'worklet';
  const own = ms - spark.late;
  if (own <= 0 || own >= spark.life) return null;
  const s = own / 1000;
  const way = (spark.speed / AIR) * (1 - Math.exp(-AIR * s));
  const age = own / spark.life;
  return {
    x: Math.cos(spark.angle) * way,
    y: Math.sin(spark.angle) * way + WEIGHT * s * s * 0.5,
    turn: spark.angle + spark.turn * s,
    face: 0.3 + 0.7 * Math.abs(Math.cos(spark.turn * s * 1.4)),
    light: Math.min(1, own / 70) * Math.pow(1 - age, 0.8),
  };
}

/** The ring comes out of the flash, not with it. */
const RING_COMES = 160;

/** The ring of light: how far it is (0–1 of its reach) and how strong. */
export function ringAt(ms: number): { way: number; light: number } | null {
  'worklet';
  const t = ms / RING_MS;
  if (t <= 0 || t >= 1) return null;
  return {
    way: 1 - Math.pow(1 - t, 2.2),
    light: Math.min(1, ms / RING_COMES) * Math.pow(1 - t, 1.3),
  };
}

/** The flash itself: up in a blink, then it dies away. */
export function flashAt(ms: number): number {
  'worklet';
  if (ms <= 0 || ms >= 700) return 0;
  return ms < 70 ? ms / 70 : Math.pow(1 - (ms - 70) / 630, 2);
}
