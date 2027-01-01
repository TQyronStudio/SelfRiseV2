/**
 * The light a finished habit sends from its tile to the crystal (technical-guides:Home.md,
 * rule 8): its way and the list of the ones in the air. No React here; the drawing is
 * HabitLightLayer.tsx, the tests are __tests__/habitLights.test.ts.
 *
 * The crystal must not answer before the light arrives. So a habit whose light is on its way
 * is "waiting": it is done everywhere, only the crystal does not know yet. A small store of
 * its own, so that neither the start nor the landing renders the whole page.
 */
import type { Animated } from 'react-native';

export interface Point {
  x: number;
  y: number;
}

/** From the tile to the crystal. */
export const FLIGHT_MS = 460;
/** The light sinks into the crystal; the tail arrives. */
export const FADE_MS = 160;
/**
 * Its views stay so much longer. On a busy phone the native driver starts later than the timers
 * here, and the light went out in the air (2026-12-29). At the end of its clock it is dark by itself.
 */
export const LINGERS_MS = 400;
/** A light nobody has drawn by now (the tab was left at that very moment) is taken for landed. */
export const PATIENCE_MS = 1500;
/** How far sideways the way bends. */
const BOW = 26;
/** Over 1: it speeds up, as if the crystal's field took it. */
const PULL = 1.45;
const STEPS = 16;

export interface LightWay {
  from: Point;
  to: Point;
  color: string;
  /** It swings in from here: a light that goes on along a bar comes in the bar's direction. */
  into?: Point | undefined;
  /** The colour of what it lights: it takes it on in its last moments. */
  turns?: string | undefined;
  /**
   * The clock (lightClock) it flies on together with what it lights, which also runs it. Two
   * clocks started at once drift apart on a busy phone: the point was lit before its light came.
   * None = one of its own.
   */
  clock?: Animated.Value | undefined;
}

export interface Flight extends LightWay {
  key: number;
  id: string;
}

/** The way in `STEPS` pieces, evenly in time: up from the tile, then drawn to the crystal. */
export function lightPath(
  from: Point,
  to: Point,
  key: number,
  into?: Point
): { at: number[]; x: number[]; y: number[] } {
  // Outwards, away from the crystal's side; right under it the lights take turns.
  const side = Math.abs(to.x - from.x) > BOW ? Math.sign(from.x - to.x) : key % 2 ? 1 : -1;
  const bend = { x: from.x + side * BOW, y: from.y + (to.y - from.y) * 0.5 };
  const way: { at: number[]; x: number[]; y: number[] } = { at: [], x: [], y: [] };
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const e = Math.pow(t, PULL);
    const u = 1 - e;
    const mix = (of: (p: Point) => number) =>
      into
        ? u * u * u * of(from) + 3 * u * u * e * of(bend) + 3 * u * e * e * of(into) + e * e * e * of(to)
        : u * u * of(from) + 2 * u * e * of(bend) + e * e * of(to);
    way.at.push(t);
    way.x.push(mix(p => p.x));
    way.y.push(mix(p => p.y));
  }
  return way;
}

export interface HabitLights {
  subscribe: (listener: () => void) => () => void;
  /** Done habits the crystal does not know about yet. The same set until it changes. */
  waiting: () => ReadonlySet<string>;
  /** What is in the air, for the drawing. The same list until it changes. */
  flights: () => readonly Flight[];
  /** Call it BEFORE the habit is marked done, so the crystal never sees it too early. */
  launch: (id: string, way: LightWay) => void;
  /**
   * It is on screen: only now its time runs. A busy phone draws it a good while after the
   * tap, and counted from there the light went out above its tile (2026-12-24).
   */
  drawn: (key: number) => void;
  /** The page is going away. */
  clear: () => void;
}

export function createHabitLights(): HabitLights {
  let waiting: ReadonlySet<string> = new Set();
  let flights: readonly Flight[] = [];
  let nextKey = 0;
  const listeners = new Set<() => void>();
  const timers = new Set<ReturnType<typeof setTimeout>>();
  /** Launched, not drawn yet: the timer that would give up on it. */
  const undrawn = new Map<number, ReturnType<typeof setTimeout>>();
  const tell = () => listeners.forEach(listener => listener());
  const later = (ms: number, run: () => void) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      run();
      tell();
    }, ms);
    timers.add(timer);
    return timer;
  };
  const land = (key: number) => {
    const flight = flights.find(f => f.key === key);
    // Ticked again meanwhile: the crystal waits for the newer light.
    if (!flight || flights.some(f => f.id === flight.id && f.key > key)) return;
    const left = new Set(waiting);
    left.delete(flight.id);
    waiting = left;
  };
  const forget = (key: number) => {
    flights = flights.filter(f => f.key !== key);
  };

  return {
    subscribe: listener => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    waiting: () => waiting,
    flights: () => flights,
    launch: (id, way) => {
      const key = nextKey++;
      waiting = new Set(waiting).add(id);
      flights = [...flights, { key, id, ...way }];
      undrawn.set(
        key,
        later(PATIENCE_MS, () => {
          undrawn.delete(key);
          land(key);
          forget(key);
        })
      );
      tell();
    },
    drawn: key => {
      const timer = undrawn.get(key);
      if (timer === undefined) return;
      undrawn.delete(key);
      clearTimeout(timer);
      timers.delete(timer);
      // Timers, not the end of the animation: whatever happens to the drawing, the crystal
      // always learns about the habit.
      later(FLIGHT_MS, () => land(key));
      later(FLIGHT_MS + FADE_MS + LINGERS_MS, () => forget(key));
    },
    clear: () => {
      timers.forEach(clearTimeout);
      timers.clear();
      undrawn.clear();
      waiting = new Set();
      flights = [];
      tell();
    },
  };
}
