/**
 * The crystal born at the end of the intro (technical-guides:Tutorial.md, "Závěr"): it grows
 * out of the night shard by shard, alone on the stage; then the words come, a light flies
 * into it from what the user has just made, the habit they ticked last, and with that one it
 * flares up and turns. From here on it is theirs; useFarewell takes it to its place on Home.
 *
 * Every light is something that really happened: whoever skipped everything gets a crystal,
 * too, only without the lights. And it teaches Home's rule: a TICKED habit is what makes it
 * shine, so without the tick it stays at half.
 */
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  type SharedValue,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { FloatingCrystal } from '@/src/components/crystal/FloatingCrystal';
import {
  CHARGE_S,
  CRYSTAL_MIDDLE,
  STAGE_ARC_RADIUS,
  STAGE_ARC_Y,
} from '@/src/components/crystal/crystalMotion';
import {
  createHabitLights,
  type HabitLights,
} from '@/src/components/home/habitLights';
import { FEEL, type FeelMoment, lastNote } from '@/src/constants/feel';
import { feel } from '@/src/services/feelService';
import {
  crystalGrowth,
  crystalStage,
} from '@/src/services/levels/crystalStage';
import { CRYSTAL_TALL } from './endingRoom';

/** Where the shown part of the crystal's stage begins, in its points. */
const FROM = 96;
/** The crystal alone; then the title comes, and then what they made. */
export const TITLE_AFTER_MS = 700;
export const CARD_AFTER_MS = 1000;
/** Grown, before it may flare up. */
const GROWN_MS = 1150;
/** The words are there: the first light leaves. */
const FIRST_LIGHT_MS = 1400;
const NEXT_LIGHT_MS = 430;
/** After the last light has landed. */
const FLARE_AFTER_MS = 420;
/** From the start of the flare to its flash: everything that has waited comes with it. */
const FLASH_MS = CHARGE_S * 1000;
/** Its light before anything has reached it, after a ticked habit, and without one. */
const FAINT = 0.12;
const SHINING = 0.9;
const HALF = 0.5;
/** A thing scrolled under the button sends its light from the lower edge of what is seen. */
const FOOT = 210;

/** The arc's centre in the crystal's box, and its radius: what Home's place is compared with. */
export function endingArc(scale: number): { cy: number; radius: number } {
  return { cy: (STAGE_ARC_Y - FROM) * scale, radius: STAGE_ARC_RADIUS * scale };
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
}

export function useBirth({
  things,
  scale,
  ready,
  moment,
}: {
  things: readonly { id: string; color: string }[];
  /** The crystal's (endingRoom.ts). */
  scale: number;
  /** The facts are read, the page is there. */
  ready: boolean;
  /** The sound and touch of the flash; null = none (the user has gone on meanwhile). */
  moment: FeelMoment | null;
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
  const latest = useRef({ things, moment });
  latest.current = { things, moment };
  const calmed = useRef(false);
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
        if (way) lights.launch(id, { ...way, color });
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
                y: sy - ry + (CRYSTAL_MIDDLE - FROM) * scale,
              },
            })
          )
        )
      );
    };
    timers.current = all.map((thing, i) =>
      setTimeout(() => send(thing), FIRST_LIGHT_MS + i * NEXT_LIGHT_MS)
    );
    return () => timers.current.forEach(clearTimeout);
    // Once: what this run made does not change any more.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  useEffect(() => () => lights.clear(), [lights]);

  const landed = sent.filter(id => !waiting.has(id)).length;
  useEffect(() => {
    if (landed > 0 && !still) feel('tap');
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
      still ? 0 : FLARE_AFTER_MS + Math.max(0, grown)
    );
    return () => clearTimeout(id);
  }, [all, still]);
  useEffect(() => {
    if (!flared) return undefined;
    // The sound starts early, so its last note meets the flash.
    const { sound } = latest.current.moment
      ? FEEL[latest.current.moment]
      : { sound: null };
    const feelAt = setTimeout(
      () => {
        if (latest.current.moment) feel(latest.current.moment);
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
    timers.current.forEach(clearTimeout);
    setSent(latest.current.things.map(thing => thing.id));
    lights.clear();
  }, [lights]);
  const calm = useCallback(() => {
    calmed.current = true;
    hurry();
  }, [hurry]);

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
  };
}

export function EndingCrystal({
  birth,
  scale,
  level,
  ticked,
  arriving,
  style,
}: {
  birth: Birth;
  scale: number;
  level: number;
  /** Their habit is done today: only then it shines in full, as on Home. */
  ticked: boolean;
  /** Over Home already: its light is drawn for Home's ground, not for the night. */
  arriving: boolean;
  /** The way to Home (useFarewell). */
  style: React.ComponentProps<typeof Animated.View>['style'];
}) {
  const { width } = useWindowDimensions();
  const running = useSharedValue(1);
  const arc = endingArc(scale);
  const reached = Math.max(1, level);
  return (
    <Animated.View
      style={[styles.stage, { height: CRYSTAL_TALL * scale }, style]}
      pointerEvents="box-none"
    >
      <View
        ref={birth.stageRef}
        collapsable={false}
        style={StyleSheet.absoluteFill}
        pointerEvents="box-none"
      >
        <FloatingCrystal
          arcRadius={arc.radius}
          cx={width / 2}
          cy={arc.cy}
          stage={crystalStage(reached)}
          size={crystalGrowth(reached)}
          day={FAINT + ((ticked ? SHINING : HALF) - FAINT) * birth.share}
          done={birth.landed}
          level={birth.flared ? 2 : 1}
          grand
          gold={false}
          ground={arriving ? undefined : 'dark'}
          twin="leads"
          running={running}
          entrance={birth.entrance}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Over the words: the crystal's glow and its flight.
  stage: { alignSelf: 'stretch', zIndex: 1 },
});
