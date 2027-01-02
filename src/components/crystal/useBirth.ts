/**
 * A crystal is born: it grows shard by shard, a light flies into it from each thing that made
 * it, and with the last one it flares up and turns; the sound's last note meets the flash.
 * Two places use it: the end of the intro (EndingCrystal.tsx) and the finished monthly
 * challenge (MonthCrystal.tsx). Here is only what happens when; each draws its own.
 *
 * Nobody has to wait for it: `hurry` lands everything at once, `calm` lets nothing new begin.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useWindowDimensions, type View } from 'react-native';
import {
  type SharedValue,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import {
  createHabitLights,
  type HabitLights,
} from '@/src/components/home/habitLights';
import { FEEL, type FeelMoment, lastNote } from '@/src/constants/feel';
import { feel } from '@/src/services/feelService';
import { CHARGE_S } from './crystalMotion';

/** Grown, before it may flare up. */
const GROWN_MS = 1150;
/** From the start of the flare to its flash: everything that has waited comes with it. */
const FLASH_MS = CHARGE_S * 1000;
/** A thing scrolled under the button sends its light from the lower edge of what is seen. */
const FOOT = 210;

/** Milliseconds: the first light leaves, the next one after it, and the rest between the last landing and the flare. */
export interface BirthPace {
  first: number;
  next: number;
  rest: number;
}

export interface Birth {
  rootRef: React.RefObject<View | null>;
  stageRef: React.RefObject<View | null>;
  lights: HabitLights;
  /** The ref of the view the light of this thing leaves from. */
  from: (id: string) => (view: View | null) => void;
  entrance: SharedValue<number>;
  /** 0–1: how much of what they made has reached the crystal. */
  share: number;
  landed: number;
  /** It heats up… */
  flared: boolean;
  /** …and flashes: the moment for whatever has waited for it. */
  born: boolean;
  /** The user goes on: what is still in the air arrives at once. */
  hurry: () => void;
  /** It leaves for Home: nothing new begins, a flare would be cut in half on the way. */
  calm: () => void;
  /** Its window closes: nothing new begins and nothing sounds. No render, the window is just leaving. */
  leave: () => void;
}

export function useBirth({
  things,
  middle,
  pace,
  ready,
  moment,
  touch,
}: {
  things: readonly { id: string; color: string }[];
  /** Where the lights go: the crystal's middle, from the top of its stage (stageRef). */
  middle: number;
  pace: BirthPace;
  /** The page is there: it begins to grow, and the clock of the lights runs. */
  ready: boolean;
  /** The sound and touch of the flash; null = none (the user has gone on meanwhile). */
  moment: FeelMoment | null;
  /** The touch of a light that lands: how many have, of all. */
  touch?: (landed: number, of: number) => FeelMoment;
}): Birth {
  const still = useReducedMotion();
  const { height } = useWindowDimensions();
  const [lights] = useState(createHabitLights);
  const waiting = useSyncExternalStore(lights.subscribe, lights.waiting);
  const [sent, setSent] = useState<readonly string[]>([]);
  const [flared, setFlared] = useState(false);
  const [born, setBorn] = useState(false);
  const rootRef = useRef<View>(null);
  const stageRef = useRef<View>(null);
  const views = useRef(new Map<string, View | null>());
  const refs = useRef(new Map<string, (view: View | null) => void>());
  const from = useCallback((id: string) => {
    let ref = refs.current.get(id);
    if (!ref) {
      ref = view => {
        views.current.set(id, view);
      };
      refs.current.set(id, ref);
    }
    return ref;
  }, []);
  const entrance = useSharedValue(0);
  const latest = useRef({ things, middle, moment, touch });
  latest.current = { things, middle, moment, touch };
  const calmed = useRef(false);
  const silent = useRef(false);
  /** The user did not wait: whatever would still leave, or is just being measured, is there already. */
  const hurried = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const began = useRef(0);

  useEffect(() => {
    if (!ready) return undefined;
    entrance.value = 1;
    began.current = Date.now();
    const all = latest.current.things;
    if (still) {
      setSent(all.map(thing => thing.id));
      return undefined;
    }
    const send = ({ id, color }: { id: string; color: string }) => {
      const go = (
        way: {
          from: { x: number; y: number };
          to: { x: number; y: number };
        } | null
      ) => {
        if (way && !hurried.current) lights.launch(id, { ...way, color });
        setSent(before => (before.includes(id) ? before : [...before, id]));
      };
      const view = views.current.get(id);
      if (!view || !rootRef.current || !stageRef.current) return go(null);
      rootRef.current.measureInWindow((rx, ry) =>
        stageRef.current?.measureInWindow((sx, sy, sw) =>
          view.measureInWindow((x, y, w, h) =>
            go({
              from: {
                x: x - rx + Math.min(w / 2, 160),
                y: Math.min(y - ry + h / 2, height - FOOT),
              },
              to: {
                x: sx - rx + sw / 2,
                y: sy - ry + latest.current.middle,
              },
            })
          )
        )
      );
    };
    timers.current = all.map((thing, i) =>
      setTimeout(() => send(thing), pace.first + i * pace.next)
    );
    return () => timers.current.forEach(clearTimeout);
    // Once: what this run made does not change any more.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  useEffect(() => () => lights.clear(), [lights]);

  const landed = sent.filter(id => !waiting.has(id)).length;
  useEffect(() => {
    const { touch: how, things: all } = latest.current;
    if (landed > 0 && !still && !silent.current)
      feel(how?.(landed, all.length) ?? 'tap');
  }, [landed, still]);
  const all = ready && landed >= things.length;
  useEffect(() => {
    if (!all) return undefined;
    // Without any lights, or when the user goes on at once, it still has to grow first.
    const grown = GROWN_MS - (Date.now() - began.current);
    const id = setTimeout(
      () => {
        if (!calmed.current) setFlared(true);
      },
      still ? 0 : pace.rest + Math.max(0, grown)
    );
    return () => clearTimeout(id);
  }, [all, still, pace]);
  useEffect(() => {
    if (!flared) return undefined;
    // The sound starts early, so its last note meets the flash.
    const { sound } = latest.current.moment
      ? FEEL[latest.current.moment]
      : { sound: null };
    const feelAt = setTimeout(
      () => {
        if (latest.current.moment && !silent.current)
          feel(latest.current.moment);
      },
      still ? 0 : FLASH_MS - (sound ? lastNote(sound) : 0)
    );
    const flash = setTimeout(() => setBorn(true), still ? 0 : FLASH_MS);
    return () => {
      clearTimeout(feelAt);
      clearTimeout(flash);
    };
  }, [flared, still]);

  const hurry = useCallback(() => {
    hurried.current = true;
    timers.current.forEach(clearTimeout);
    setSent(latest.current.things.map(thing => thing.id));
    lights.clear();
  }, [lights]);
  const calm = useCallback(() => {
    calmed.current = true;
    hurry();
  }, [hurry]);
  const leave = useCallback(() => {
    calmed.current = true;
    silent.current = true;
    timers.current.forEach(clearTimeout);
  }, []);

  return {
    rootRef,
    stageRef,
    lights,
    from,
    entrance,
    share: things.length > 0 ? landed / things.length : 0,
    landed,
    flared,
    born,
    hurry,
    calm,
    leave,
  };
}
