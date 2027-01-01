/**
 * What the Today card counts while a new entry is on its way to it as a light
 * (technical-guides:My-Journal.md). The entry takes its place in the day exactly when the
 * light is there: not sooner, when the database is faster than the light, and not later, when
 * it is slower. If it cannot be stored, the place is given back.
 *
 * No React here: the light is sent by useEntryLight.ts, the tests are in
 * __tests__/entryLights.test.ts. The lights themselves are Home's (habitLights). There is
 * never more than one: the only writing sheet closes as its entry sets off.
 */
import type { Animated } from 'react-native';
import {
  createHabitLights,
  FLIGHT_MS,
  HabitLights,
  LightWay,
} from '@/src/components/home/habitLights';
import { holdXpUntil } from '@/src/services/xpDisplay/xpWait';

/**
 * What a light has lit gets this long a look before a window covers the card, "+N XP" comes out
 * or anything on the card moves. With the flight it makes the same 950 ms as a goal's window
 * waits for its bar (BAR_FIRST_MS).
 */
export const LOOK_MS = 490;

/** An entry sent to its place in the day (1 = the first). Every one is a new object. */
export interface SentEntry {
  place: number;
  /** Of its light. */
  color: string;
  /** Its light flies on it. The card winds up its answer on it, and runs it. */
  clock: Animated.Value;
}

export interface EntryLights {
  /** For the drawing (HabitLightLayer). */
  lights: HabitLights;
  subscribe: (listener: () => void) => () => void;
  /** The day's count to show for this many stored entries. */
  shown: (stored: number) => number;
  /** The entry of this place in the day (1 = the first) sets off. */
  launch: (place: number, way: LightWay & { clock: Animated.Value }) => void;
  flying: () => boolean;
  /**
   * When a window may cover the card (Date.now()): the last light is there and what it lit has
   * been seen. However fast or slow the database is, it is the same time. 0 = no light yet.
   */
  seenAt: () => number;
  /**
   * The last entry sent, from the moment it sets off: the card winds up its answer then and
   * does not wait for JavaScript. Null once the day has fewer entries again.
   */
  coming: (stored: number) => SentEntry | null;
  /** The card has the database's count: once the entry is in it, that count holds. */
  settle: (stored: number) => void;
  /** The entry could not be stored: its place is given back. */
  drop: () => void;
  /** The page is going away. */
  clear: () => void;
}

export function createEntryLights(): EntryLights {
  const lights = createHabitLights();
  let sent: SentEntry | null = null;
  /** The card counts it, the database not yet. */
  let ahead = false;
  /** When the last light landed; while it is in the air, when it should. */
  let landing = 0;
  let inAir = false;
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach(listener => listener());
  const flying = () => lights.waiting().size > 0;
  lights.subscribe(() => {
    if (inAir && !flying()) {
      inAir = false;
      landing = Date.now();
      holdXpUntil(landing + LOOK_MS);
    }
    tell();
  });
  const forget = () => {
    sent = null;
    ahead = false;
  };
  return {
    lights,
    subscribe: listener => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    shown: stored => {
      if (sent && flying()) return Math.min(stored, sent.place - 1);
      return sent && ahead ? Math.max(stored, sent.place) : stored;
    },
    launch: (place, way) => {
      sent = { place, color: way.color, clock: way.clock };
      ahead = true;
      landing = Date.now() + FLIGHT_MS;
      // The entry may be stored, and its XP come, sooner than its light.
      holdXpUntil(landing + LOOK_MS);
      lights.launch(String(place), way);
      inAir = true;
    },
    flying,
    // One a busy phone draws late is still in the air when it should be there.
    seenAt: () =>
      landing && Math.max(landing, inAir ? Date.now() : 0) + LOOK_MS,
    coming: stored => (sent && (ahead || stored >= sent.place) ? sent : null),
    settle: stored => {
      if (!sent) return;
      // Not a moment earlier: the card would count one less until the new count comes.
      if (stored >= sent.place) ahead = false;
      // Deleted since, or a new day: its place is empty again.
      else if (!ahead) sent = null;
    },
    drop: () => {
      forget();
      tell();
    },
    clear: () => {
      forget();
      landing = 0;
      inAir = false;
      lights.clear();
    },
  };
}
