/**
 * How the intro leaves (technical-guides:Tutorial.md, "Závěr"): the words go, the night melts
 * into the plain colour of Home, Home comes out of it and the crystal flies to its place in
 * the arc, where Home's own takes over at the same angle (crystalHandover.ts). Onboarding
 * still runs meanwhile, so the badge, the sparks and the windows wait.
 *
 * The ending has shown the level and what it was for, so Home must not tell it again: the
 * badge takes the stored XP before anybody sees it (`introLeaving`), and all that happens
 * after the landing is the gold of the finished day.
 *
 * Reduced motion, or Home's crystal not found in time: everything dissolves in place.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import {
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {
  type CrystalSpot,
  findHomeCrystal,
  handover,
  homeShown,
} from '@/src/components/crystal/crystalHandover';
import { emitAppEvent } from '@/src/utils/appEvents';
import { endingArc } from './EndingCrystal';
import { goHome } from './goHome';

const FLIGHT_MS = 1400;
const DISSOLVE_MS = 600;
/** Home comes back from behind the Habits tab first. */
const FIND_MS = 900;
/**
 * The words go at once, on a clock of their own: Home has to be drawn again before the flight
 * can begin, and meanwhile nothing would answer the finger. They are gone before the crystal
 * comes down over them; the button leaves first (a part of their time), it has done its work.
 */
const WORDS_MS = 340;
const BUTTON_GOES = [0, 0.4] as const;
/**
 * The parts of the way (0–1). The night goes; Home's plain colour stays a moment; Home comes;
 * the crystal lands; and only when it stands does Home's own take over: sooner there would be
 * two of them side by side.
 */
const NIGHT_GOES = [0.2, 0.44] as const;
const HOME_COMES = [0.54, 0.76] as const;
const LANDS = 0.88;
const TAKES_OVER = [LANDS, 0.94] as const;
const LETS_GO = [0.94, 1] as const;
/**
 * The night is half gone: from here a glow drawn for it would be a white patch on Home's
 * light ground, and a white clock could not be read.
 */
const DAWN = 0.32;

/** Slow, fast, slow. */
function eased(x: number): number {
  'worklet';
  return x < 0.5 ? 4 * x * x * x : 1 - 4 * (1 - x) * (1 - x) * (1 - x);
}

/** @param size the scale of the ending's crystal (endingRoom.ts) */
export function useFarewell(
  stageRef: React.RefObject<View | null>,
  size: number
) {
  const still = useReducedMotion();
  const { height } = useWindowDimensions();
  const [leaving, setLeaving] = useState(false);
  const [arriving, setArriving] = useState(false);
  /** The time of the way: 0 = the ending, 1 = Home. */
  const p = useSharedValue(0);
  const way = useSharedValue<{ x: number; y: number; scale: number } | null>(
    null
  );
  /** 0–1: how far the words have gone. */
  const gone = useSharedValue(0);
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);

  const play = useCallback(async () => {
    if (!here.current) return;
    emitAppEvent('introLeaving', undefined);
    gone.value = withTiming(1, {
      duration: WORDS_MS,
      easing: Easing.linear,
      reduceMotion: ReduceMotion.Never,
    });
    goHome();
    const onScreen = (spot: CrystalSpot) =>
      spot.cy - spot.radius > 0 && spot.cy < height;
    // It cannot be seen until this one arrives; in a dissolve it is there from the start.
    if (!still) homeShown.value = 0;
    handover.set('joining');
    const spot = still ? null : await findHomeCrystal(FIND_MS, onScreen);
    const own = spot && (await measured(stageRef.current));
    if (!here.current) return;
    if (spot && own) {
      const arc = endingArc(size);
      const scale = spot.radius / arc.radius;
      // The box is scaled around its middle; the arc's centre in it has to land on Home's.
      const middle = { x: own.x + own.width / 2, y: own.y + own.height / 2 };
      const centre = middle.y + (own.y + arc.cy - middle.y) * scale;
      way.value = { x: spot.cx - middle.x, y: spot.cy - centre, scale };
    } else {
      homeShown.value = 1;
    }
    setLeaving(true);
    const ms = spot && own ? FLIGHT_MS : DISSOLVE_MS;
    p.value = withTiming(1, {
      duration: ms,
      easing: Easing.linear,
      // A dissolve moves nothing; in one step it would only be a blink.
      reduceMotion: ReduceMotion.Never,
    });
    await wait(ms * DAWN);
    if (here.current) setArriving(true);
    await wait(ms * (1 - DAWN) + 60);
  }, [still, height, stageRef, size, p, way, gone]);

  /** The end was not written: the ending is back as it was. */
  const undo = useCallback(() => {
    if (!here.current) return;
    p.value = 0;
    gone.value = 0;
    way.value = null;
    setLeaving(false);
    setArriving(false);
    handover.set('covered');
  }, [p, way, gone]);

  // Home's crystal is there first, then this one goes: together they never get weaker.
  useAnimatedReaction(
    () => (way.value ? interpolate(p.value, TAKES_OVER, [0, 1], 'clamp') : -1),
    (shown, was) => {
      if (shown >= 0 && shown !== was) homeShown.value = shown;
    }
  );

  const skyStyle = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, NIGHT_GOES, [1, 0], 'clamp'),
  }));
  /** Under the night, over Home. */
  const veilStyle = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, HOME_COMES, [1, 0], 'clamp'),
  }));
  const wordsStyle = useAnimatedStyle(() => ({
    opacity: 1 - gone.value,
  }));
  const buttonStyle = useAnimatedStyle(() => ({
    opacity: interpolate(gone.value, BUTTON_GOES, [1, 0], 'clamp'),
  }));
  const crystalStyle = useAnimatedStyle(() => {
    const to = way.value;
    if (!to)
      return {
        opacity: interpolate(p.value, HOME_COMES, [1, 0], 'clamp'),
        transform: [],
      };
    const at = eased(Math.min(1, p.value / LANDS));
    return {
      opacity: interpolate(p.value, LETS_GO, [1, 0], 'clamp'),
      transform: [
        { translateX: to.x * at },
        { translateY: to.y * at },
        { scale: 1 + (to.scale - 1) * at },
      ],
    };
  });

  return useMemo(
    () => ({
      play,
      undo,
      leaving,
      arriving,
      skyStyle,
      veilStyle,
      wordsStyle,
      buttonStyle,
      crystalStyle,
    }),
    [
      play,
      undo,
      leaving,
      arriving,
      skyStyle,
      veilStyle,
      wordsStyle,
      buttonStyle,
      crystalStyle,
    ]
  );
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function measured(
  view: View | null
): Promise<{ x: number; y: number; width: number; height: number } | null> {
  return new Promise(resolve => {
    if (!view) return resolve(null);
    const guard = setTimeout(() => resolve(null), 300);
    view.measureInWindow((x, y, width, height) => {
      clearTimeout(guard);
      resolve(width > 0 ? { x, y, width, height } : null);
    });
  });
}
