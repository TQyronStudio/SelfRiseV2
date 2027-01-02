/**
 * The hovering crystal of the app's logo, alive: it floats over a magnetic field, turns
 * slowly, takes the light of every finished habit and turns to gold with the finished day
 * (premium-design-plan.md 11.6; rules in technical-guides:Home.md).
 *
 * It draws itself on the UI thread (crystalPainter.ts); this file only starts and stops the
 * loop, passes on what happened (a tick, an undo, a new chapter) and takes the finger.
 *
 * - The loop stops while the page scrolls, is off screen or another tab is in front
 *   (`running`): what happened meanwhile plays when the user is back.
 * - At rest every second frame of 60 is enough (an edge moves less than a pixel).
 * - Too slow a phone gets a smaller surface for the crystal (QUALITY), never a stutter.
 * - Reduce motion: no turn, no hovering, no flashes; a change dissolves.
 * - Anything goes wrong while drawing: the still picture of the same crystal takes its place.
 */
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PixelRatio, Platform, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FrameInfo,
  ReduceMotion,
  SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Canvas, createPicture, LinearGradient, Picture, Rect, SkPicture, vec } from '@shopify/react-native-skia';
import { useDesign } from '@/src/contexts/ThemeContext';
import type { CrystalStage } from '@/src/services/levels/crystalStage';
import { CrystalStill } from '@/src/components/ui/Crystal';
import {
  arrange,
  changeStage,
  createMotion,
  crystalMiddle,
  CrystalMotion,
  drag,
  follow,
  gild,
  grab,
  isLively,
  letGo,
  levelUp,
  light as lighten,
  push,
  setDay,
  setStill,
  settle,
  setUnlit,
  STAGE_ARC_RADIUS,
  STAGE_ARC_Y,
  STAGE_CX,
  step,
  tick,
  twinOf,
  unfinish,
  VIEW,
} from './crystalMotion';
import { fallsBehind, newPaceWatch, type PaceWatch } from './crystalPace';
import type { CrystalHue } from './crystalHue';
import { createPainter, CrystalPainter, makeKit, paintCrystal } from './crystalPainter';
import { twinNow } from './crystalHandover';
import { warmUpCrystal } from './crystalWarmUp';

/** Pixels of the crystal's own surface per point of the stage: the sharpest first. */
const QUALITY = [2.4, 1.8, 1.3];
/** This close to the display's own pixels it is drawn exactly in them. */
const EXACT = 2.6;
/** The height of the still that stands there when the crystal cannot be drawn. */
const STILL_SIZE = 112;
/** The light fades away over this much (points) before the edge of what is seen. */
const EDGE = 48;
/** Seconds the entrance takes: the crystal grows out of its root, shard by shard. */
const GROW_S = 1.15;
/** The dissolve of reduced motion: the old picture leaves first (blue over amber is grey). */
const FADE_OUT = 110;
const FADE_IN = 150;
/** The check that finished the day also brought a new level: the gold climbs first. */
const AFTER_GOLD_S = 1.1;

interface Runtime {
  motion: CrystalMotion;
  painter: CrystalPainter | null;
  quality: number;
  /** Seconds since the last drawn frame. */
  waited: number;
  /** Something changed while nothing moves: draw once. */
  dirty: boolean;
  /** Does the phone keep up? */
  pace: PaceWatch;
  /** Drawing failed: never again, trying it every frame would only heat the phone. */
  broken: boolean;
}

export interface FloatingCrystalProps {
  /** The arc it hovers in: its radius (the whole stage scales with it) and its centre in the parent, in points. */
  arcRadius: number;
  cx: number;
  cy: number;
  /** The level chapter and the size inside it (crystalGrowth). */
  stage: CrystalStage;
  size: number;
  /** The share of the day that is done, 0–1: the light inside. */
  day: number;
  /** Counts what was done: a higher number sends a wave of light through the crystal. */
  done: number;
  /** What it is made of: ice for the level, a stone for a month. Does not change while it is here. */
  hue?: CrystalHue;
  /** The user's level: a higher number (in the same chapter) flares the crystal up and turns it once. null = not known (yet). */
  level?: number | null;
  /** That flare is for a crystal just born (a new chapter's window, the end of the intro). */
  grand?: boolean;
  /** The day is finished: the ice turns to gold from the ground up. */
  gold: boolean;
  /** A chapter still ahead: whole, only without its light. */
  unlit?: boolean;
  /** Another chapter is only looked at (the levels page): a quick change, no celebration. */
  browse?: boolean;
  /** 1 = alive, 0 = the page moves or nobody is looking. */
  running: SharedValue<number>;
  /** 0 = wait, above 0 = grow out of the ground (the page's entrance). */
  entrance: SharedValue<number>;
  /** The ground it hovers over, when it is not the mode's own (the intro's night sky). */
  ground?: 'light' | 'dark' | undefined;
  /** It grows by what arrives in it, up to this share (0–1); without it, it grows by itself. Set once and for all. */
  growTo?: number | undefined;
  /** The width it is seen in, when its stage is wider: its light fades before the edges instead of being cut off. */
  within?: number | undefined;
  /** Two crystals that are one (crystalHandover.ts): this one leads the turn, or follows it. */
  twin?: 'leads' | 'follows' | undefined;
  /** Something covers it: hold still (a window has a crystal of its own). */
  paused?: boolean;
  /** A tap on the crystal. */
  onPress?: (() => void) | undefined;
}

export const FloatingCrystal = memo(function FloatingCrystal({
  arcRadius,
  cx,
  cy,
  stage,
  size,
  day,
  done,
  hue = 'ice',
  level = null,
  grand = false,
  gold,
  unlit = false,
  browse = false,
  ground,
  twin,
  running,
  entrance,
  growTo,
  within,
  paused = false,
  onPress,
}: FloatingCrystalProps) {
  const { mode } = useDesign();
  const still = useReducedMotion();
  const light = (ground ?? mode) === 'light';
  const k = arcRadius / STAGE_ARC_RADIUS;
  const density = PixelRatio.get();
  const kit = useMemo(() => makeKit(Platform.OS === 'android', hue), [hue]);
  const [failed, setFailed] = useState(false);

  const rt = useSharedValue<Runtime | null>(null);
  const picture = useSharedValue<SkPicture>(useMemo(() => createPicture(() => {}), []));
  const lightNow = useSharedValue(light ? 1 : 0);
  const fade = useSharedValue(1);
  const fed = growTo !== undefined;
  const grows = useSharedValue(growTo ?? 1);
  useEffect(() => {
    grows.value = growTo ?? 1;
  }, [growTo, grows]);
  const first = useRef({ stage, size, day, gold, unlit, still }).current;

  const runtime = useCallback((): Runtime => {
    'worklet';
    if (!rt.value) {
      rt.value = {
        motion: createMotion({ ...first, grown: first.still ? 1 : 0 }),
        painter: null,
        quality: 0,
        waited: 1,
        dirty: true,
        pace: newPaceWatch(),
        broken: false,
      };
    }
    return rt.value;
  }, [rt, first]);

  // --- One frame ---------------------------------------------------------------------
  const onFrame = useCallback(
    (info: FrameInfo) => {
      'worklet';
      if (!kit) return;
      const r = runtime();
      const m = r.motion;
      if (r.broken || entrance.value <= 0) return;
      const dt = Math.min(0.1, (info.timeSincePreviousFrame ?? 16.7) / 1000);
      r.waited += dt;
      // A phone that cannot keep up gets a smaller surface.
      if (r.painter && fallsBehind(r.pace, dt) && r.quality < QUALITY.length - 1) {
        r.quality += 1;
        r.painter = null;
      }
      const lively = isLively(m);
      if (m.still) {
        if (!r.dirty) return;
      } else if (r.waited + 0.003 < (lively ? 1 / 60 : 1 / 30)) {
        return;
      }
      try {
        if (!r.painter) {
          const sharpest = k * density;
          const wanted = QUALITY[r.quality]! * Math.max(1, k);
          const scale = r.quality === 0 && sharpest <= EXACT ? sharpest : Math.min(sharpest, wanted);
          r.painter = createPainter(kit, k, density, scale);
          if (!r.painter) throw new Error('no surface');
        }
        const passed = Math.min(0.05, r.waited);
        r.waited = 0;
        r.dirty = false;
        if (fed) push(m, grows.value, passed);
        else if (m.grown < 1) m.grown = Math.min(1, m.grown + passed / GROW_S);
        if (twin === 'follows') {
          // Standing still there is nothing to take over: it is simply what it should be. A
          // light borrowed from the other one would stay in it, no motion would change it.
          if (m.still) settle(m);
          else follow(m, twinNow.value);
        }
        const pose = step(m, m.still ? 0 : passed);
        if (twin === 'leads') twinNow.value = twinOf(m);
        picture.value = paintCrystal(r.painter, kit, pose, m.dust, lightNow.value > 0.5);
      } catch {
        r.broken = true;
        scheduleOnRN(setFailed, true);
      }
    },
    [kit, runtime, entrance, k, density, picture, lightNow, twin, fed, grows]
  );
  const loop = useFrameCallback(onFrame, false);
  // Drawn once beforehand on another thread, so the first frame does not stop the screen.
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    if (!kit) return undefined;
    let here = true;
    void warmUpCrystal(kit, light).then(() => {
      if (here) setWarm(true);
    });
    return () => {
      here = false;
    };
    // The look it is rehearsed in does not matter: both use the same programs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kit]);
  const setLoop = useCallback((on: boolean) => loop.setActive(on), [loop]);
  useAnimatedReaction(
    () => warm && !failed && !paused && running.value > 0.5,
    (on, was) => {
      if (on !== was) scheduleOnRN(setLoop, on);
    },
    [warm, failed, paused, setLoop]
  );

  // A new size of the screen (rotation, split view): new surfaces.
  useEffect(() => {
    scheduleOnUI(() => {
      'worklet';
      const r = runtime();
      r.painter = null;
      r.dirty = true;
      r.waited = 1;
    });
  }, [k, density, runtime]);

  // Leaving: let the surfaces go.
  useEffect(
    () => () => {
      scheduleOnUI(() => {
        'worklet';
        rt.value = null;
      });
    },
    [rt]
  );

  // --- What happened -----------------------------------------------------------------
  /** Reduced motion: out, the new state, in. Otherwise the change is simply drawn. */
  const show = useCallback(
    (change: (m: CrystalMotion) => void) => {
      'worklet';
      const r = runtime();
      if (!r.motion.still) {
        change(r.motion);
        return;
      }
      const redraw = () => {
        'worklet';
        change(r.motion);
        settle(r.motion);
        r.dirty = true;
      };
      cancelAnimation(fade);
      fade.value = withTiming(
        0,
        { duration: FADE_OUT, easing: Easing.linear, reduceMotion: ReduceMotion.Never },
        finished => {
          redraw();
          fade.value = finished
            ? withTiming(1, { duration: FADE_IN, easing: Easing.linear, reduceMotion: ReduceMotion.Never })
            : 1;
        }
      );
    },
    [runtime, fade]
  );

  useEffect(() => {
    lightNow.value = light ? 1 : 0;
    scheduleOnUI(() => {
      'worklet';
      runtime().dirty = true;
    });
  }, [light, lightNow, runtime]);

  useEffect(() => {
    scheduleOnUI(() => {
      'worklet';
      const r = runtime();
      setStill(r.motion, still);
      r.dirty = true;
    });
  }, [still, runtime]);

  const last = useRef({ day, done, gold, unlit, stage, size, level });
  useEffect(() => {
    const was = last.current;
    last.current = { day, done, gold, unlit, stage, size, level };
    const same =
      was.day === day &&
      was.gold === gold &&
      was.unlit === unlit &&
      was.stage === stage &&
      was.size === size;
    // `done` alone sends a wave of light. With reduced motion there is none, and dissolving
    // into the very same picture would only blink.
    // The same goes for the flare of a new level.
    // From 0, too: a new user's first level is the one they notice most.
    const raised = level !== null && was.level !== null && level > was.level && was.stage === stage;
    if (same && (still || (was.done === done && !raised))) return;
    const finished = gold && !was.gold;
    const opened = !gold && was.gold;
    const more = done > was.done;
    const looking = browse && was.stage !== stage;
    scheduleOnUI(() => {
      'worklet';
      const { motion } = runtime();
      const flare = (m: CrystalMotion) => {
        'worklet';
        if (raised) levelUp(m, finished ? AFTER_GOLD_S : 0, grand);
      };
      // What arrives in a growing crystal is an event of its own: it answers.
      if (motion.grown < 1 && !fed) {
        arrange(motion, { stage, size, day, gold, unlit });
        flare(motion);
        return;
      }
      show(m => {
        'worklet';
        if (fed) lighten(m, day);
        else setDay(m, day);
        if (opened) unfinish(m);
        setUnlit(m, unlit);
        if (looking && finished) gild(m);
        else if (more || finished) tick(m, finished);
        changeStage(m, stage, size, browse);
        flare(m);
      });
    });
  }, [day, done, gold, unlit, stage, size, level, grand, browse, still, show, runtime, fed]);

  // --- The finger --------------------------------------------------------------------
  const gesture = useMemo(() => {
    const spin = Gesture.Pan()
      .activeOffsetX([-6, 6])
      .failOffsetY([-10, 10])
      .onStart(() => {
        'worklet';
        grab(runtime().motion);
      })
      .onChange(e => {
        'worklet';
        drag(runtime().motion, e.changeX / k);
      })
      .onFinalize(e => {
        'worklet';
        letGo(runtime().motion, e.velocityX / k);
      });
    const press = Gesture.Tap().onEnd((_, ok) => {
      'worklet';
      if (ok && onPress) scheduleOnRN(onPress);
    });
    return Gesture.Exclusive(spin, press);
  }, [runtime, k, onPress]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value }));

  if (!kit || failed) {
    const tall = STILL_SIZE * k * size;
    const middle = crystalMiddle({ radius: arcRadius, cx, cy });
    return (
      <View
        pointerEvents="none"
        style={[
          styles.stage,
          { width: tall, height: tall, left: middle.x - tall / 2, top: middle.y - tall / 2 },
        ]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <CrystalStill stage={stage} size={tall} hue={hue} unlit={unlit} />
      </View>
    );
  }
  const width = VIEW.width * k;
  const height = VIEW.height * k;
  const beyond = within === undefined ? 0 : (width - within) / 2;
  // The touch area stays clear of the arc's markers (their inner corner is 28 pt off the arc).
  const reach = Math.max(40, arcRadius * 0.42);
  const touchTop = (STAGE_ARC_Y - STAGE_ARC_RADIUS * 0.69 - VIEW.y) * k;
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.stage,
        {
          width,
          height,
          left: cx + (VIEW.x - STAGE_CX) * k,
          top: cy + (VIEW.y - STAGE_ARC_Y) * k,
        },
      ]}
      // The level line under the arc says the same and is the button for a screen reader.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[StyleSheet.absoluteFill, fadeStyle]} pointerEvents="none">
        <Canvas style={{ width, height }} colorSpace="srgb" pointerEvents="none">
          <Picture picture={picture} />
          {beyond > 0 && (
            <Rect x={0} y={0} width={width} height={height} blendMode="dstIn">
              <LinearGradient
                start={vec(beyond, 0)}
                end={vec(width - beyond, 0)}
                colors={['transparent', 'black', 'black', 'transparent']}
                positions={[0, EDGE / within!, 1 - EDGE / within!, 1]}
              />
            </Rect>
          )}
        </Canvas>
      </Animated.View>
      <GestureDetector gesture={gesture}>
        <View
          collapsable={false}
          style={[
            styles.touch,
            {
              left: width / 2 - reach,
              width: reach * 2,
              top: touchTop,
              height: (STAGE_ARC_Y + 24 - VIEW.y) * k - touchTop,
            },
          ]}
        />
      </GestureDetector>
    </View>
  );
});

const styles = StyleSheet.create({
  stage: {
    position: 'absolute',
  },
  touch: {
    position: 'absolute',
  },
});
