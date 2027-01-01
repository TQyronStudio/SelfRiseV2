/**
 * XP you can see arrive (migration E7 part 2, R-10; from the Design Lab's
 * xpFlight.tsx). Replaces the XP summary bar and the old popups.
 *
 * The app credits XP AT ONCE in storage (GamificationService — untouched). This
 * layer only SHOWS it: the level badge top-left draws a DISPLAYED amount that
 * catches up as golden sparks land in its ring. The books are xpLedger.ts:
 *     shown + in flight + held = the real total.
 *
 * - A gain (`xpGained`) flies from where it was earned (xpOriginRegistry — the
 *   screen registered its control) or from the centre; a "+N XP" pops there first.
 * - The XP of a moment (trophy, finished goal / challenge, journal streak, a
 *   ⭐🔥👑 entry) is HELD and flies when its window closes (heldMoments.ts; the
 *   window asks how much, windowXp.ts) — or after 2 s if no such window is
 *   queued (xpLedger.expireHeld).
 * - Taken-back XP flies nothing: the ring just drains.
 * - Reduced motion, a hidden badge (not a tab, onboarding, an open sheet or
 *   detail): nothing flies; flights wait for the badge, reduced motion lands at once.
 * - HONEST ALWAYS: when nothing is in the air or held, the shown amount is
 *   compared with the stored total and snapped to it (XP credited without an
 *   event, e.g. trophies of the batch check, never leaves the badge behind).
 * - At start, back from the background and after the intro's ending (it has shown
 *   the first day's level itself): shown = real, nothing in the air.
 * - A level that opens a new chapter has a window of its own: the badge only bursts,
 *   the LEVEL UP tag and its sound stay out of it (R-29: one action, one moment).
 * - One Skia canvas for all sparks, mounted only while something flies; the ring
 *   reacts on the UI thread in the frame of the hit (P14).
 */
import React, {
  createContext,
  memo,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated as RNAnimated,
  AccessibilityInfo,
  AppState,
  DeviceEventEmitter,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  ZoomOut,
} from 'react-native-reanimated';
import {
  Canvas,
  Circle,
  createPicture,
  Group,
  LinearGradient as SkiaLinearGradient,
  Path,
  Picture,
  RadialGradient,
  Skia,
  TileMode,
  vec,
} from '@shopify/react-native-skia';
import { scheduleOnRN } from 'react-native-worklets';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useSegments } from 'expo-router';
import { useDesign } from '@/src/contexts/ThemeContext';
import { ModalPriority, useModalQueue } from '@/src/contexts/ModalQueueContext';
import { useTutorial } from '@/src/contexts/TutorialContext';
import { useI18n } from '@/src/hooks/useI18n';
import { fixed, fonts, radius, rarity, shadows, space, withAlpha } from '@/src/design/tokens';
import { feel } from '@/src/services/feelService';
import { GamificationService } from '@/src/services/gamificationService';
import { getXPProgress } from '@/src/services/levelCalculation';
import { wholeXp } from '@/src/services/levels/levelsJourney';
import { tierEntered } from '@/src/services/moments/momentRules';
import { badgeLeft, badgePlays, windowOpen } from '@/src/components/moments/stage';
import { addAppEventListener } from '@/src/utils/appEvents';
import { contentColumn } from '@/src/utils/layout';
import {
  displayedXP,
  expireHeld,
  Flight,
  heldFor,
  HOLD_FALLBACK_MS,
  landFlight,
  LedgerState,
  ledgerTotal,
  receiveGain,
  releaseHeld,
  syncLedger,
} from '@/src/services/xpDisplay/xpLedger';
import { takeMomentOrigin, takeXpOrigin, XpOriginPoint } from '@/src/services/xpDisplay/xpOriginRegistry';
import { pendingHoldKinds, releasedKind } from '@/src/services/xpDisplay/heldMoments';
import { keepWindowXp } from '@/src/services/xpDisplay/windowXp';
import { popPlacement } from '@/src/services/xpDisplay/popPlacement';
import { xpWait } from '@/src/services/xpDisplay/xpWait';
import { listenTrophyNotes } from '@/src/services/moments/noteBus';
import { Arrive, HelpSheet, PressableScale, typeStyle, useOverlayCovered, RollingNumber } from '@/src/components/ui';
import { TAB_BAR_HEIGHT } from '@/src/components/ui/TabBar';
import { LEVEL_BADGE_OPEN_DROP, LEVEL_BADGE_OPEN_SCALE, LevelPanel, useLevelPanel } from './LevelPanel';

/** The ad banner above the tab bar (every tab keeps this room). */
const AD_BANNER_ROOM = 60;
import { TOP_ROW_HEIGHT, TOP_ROW_OFFSET } from '@/src/components/ui/TopRow';
import { useBadgeMark } from './useBadgeMark';
import { useMultiplierState } from './useMultiplierState';
import { useNoteTurn } from './useNoteTurn';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { XP_MULTIPLIERS, XP_REWARDS } from '@/src/constants/gamification';
import { XPMultiplierService } from '@/src/services/xpMultiplierService';
import { shouldAnnounceReady } from '@/src/services/xpDisplay/multiplierDisplay';

/** The harmony readiness last announced (its streak start) — D-9. */
const READY_ANNOUNCED_KEY = 'xp_multiplier_ready_announced';
/**
 * Multiplier sources told elsewhere: the harmony one is switched on from the
 * panel / ready note (its window is queued there), a trophy combo rides in its
 * trophy moment (E8), the comeback is a quiet note (above).
 */
// 'weekly_challenge' = the monthly challenge's 1.5×: a line in its "challenge complete" window (E18).
const ANNOUNCED_ELSEWHERE: ReadonlySet<string> = new Set([
  'harmony_streak',
  'achievement',
  'inactive_user_return',
  'weekly_challenge',
]);
/** The comeback boost last announced (its start). */
const COMEBACK_ANNOUNCED_KEY = 'xp_multiplier_comeback_announced';

// ---------------------------------------------------------------------------
// Tunables (the lab's, kolo 9–27)
// ---------------------------------------------------------------------------

/** Long enough apart that every hit on the ring reads as its own beat (kolo 11). */
const SPARK_STAGGER = 70;
const SPARK_DURATION = 860;
const SCATTER_SHARE = 0.24;
/** Radius of the badge's ring — sparks land on it, not in the middle. */
const BADGE_RING_R = 21;
const [GOLD, GOLD_DEEP] = fixed.gold;
/** "+N XP" holds a beat at its place before it cracks into sparks. */
const POP_MS = 420;
/** Losses this close together show as one "−N XP" under the badge. */
const LOSS_MERGE_MS = 1200;
/** How far right of the badge's edge the "−N XP" note sits (its centre). */
const LOSS_NOTE_GAP = 44;
/** Quiet time after the last gain before the shown amount is checked against storage. */
const RECONCILE_MS = 2500;

function sparkCount(amount: number) {
  if (amount >= 500) return 12;
  if (amount >= 200) return 10;
  if (amount >= 100) return 8;
  if (amount >= 50) return 6;
  return 5;
}
/** From the first spark's start to the last one's hit. */
const waveMs = (amount: number) => (sparkCount(amount) - 1) * SPARK_STAGGER + SPARK_DURATION;
/** The badge's answer to the last hit: its number rolls, the ring runs on. */
const BADGE_SEEN_MS = 300;

function ringOf(xp: number) {
  return getXPProgress(Math.max(0, xp)).xpProgress / 100;
}
function levelOf(xp: number) {
  return getXPProgress(Math.max(0, xp)).currentLevel;
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface Point {
  x: number;
  y: number;
}
interface SparkHit {
  value: number;
  ringTo: number;
  /** The level this spark brings; null = it stays inside one. */
  newLevel: number | null;
}
interface Wave {
  id: number;
  flightId: number;
  from: Point;
  to: Point;
  hits: SparkHit[];
  seed: number;
  /** ms before the first spark leaves (the "+N XP" shows first) — waited out on the UI thread. */
  delay: number;
}
interface Pop {
  id: number;
  at: Point;
  amount: number;
}

interface XpDisplay {
  level: number;
  ring: SharedValue<number>;
  pulse: SharedValue<number>;
  /**
   * The badge's knock and bounce. Shared values, so a hit moves the badge on the UI
   * thread in the same frame as the spark — never late when JS is busy (Petr
   * 2026-11-29: animations stuttered while checking many habits in a row).
   */
  bodyX: SharedValue<number>;
  bodyY: SharedValue<number>;
  bodyScale: SharedValue<number>;
  impactAngle: SharedValue<number>;
  impactFlash: SharedValue<number>;
  /**
   * XP taken back (E7 follow-up, Petr 2026-11-29): the lost piece of the ring
   * stays a moment in a quiet grey — from `ring` to `ghost` — then drains away.
   */
  ghost: SharedValue<number>;
  ghostOpacity: SharedValue<number>;
  levelUpKey: number;
  /** The LEVEL UP tag; not for a level that opens a new chapter (its window tells). */
  tagKey: number;
  /** The badge hands over a way to measure itself (null = it is gone). */
  registerBadge: (measure: ((done: (center: Point) => void) => void) | null) => void;
  /** The badge layer says whether the badge can be seen. */
  setBadgeVisible: (visible: boolean) => void;
}

const XpDisplayContext = createContext<XpDisplay | null>(null);
/**
 * The XP the badge shows (sparks landed), apart from the rest: it changes with
 * every gain, and only the level panel and the levels page print it. In the shared
 * value it re-rendered the badge and rebuilt its canvas two or three times a tick.
 */
const ShownXpContext = createContext<number | null>(null);
export function useShownXp(): number {
  return useContext(ShownXpContext) ?? 0;
}
/**
 * The same, but null until the stored total has been read at the start of the app: who
 * draws the level must not start from level 1 (Home's crystal would grow through chapters).
 */
export function useKnownXp(): number | null {
  return useContext(ShownXpContext);
}

/** A quiet trophy note (E8): what one action unlocked, common / rare only. */
export interface TrophyNoteData {
  id: number;
  kind?: 'trophy';
  items: { id: string; rarity: string; icon: string; nameKey: string }[];
  /** XP the note stands for (what was credited). */
  xp: number;
  /** Whose payments it is: what leaves as the note goes (xpLedger). */
  payers: readonly string[];
  boost?: { factor: string; hours: number } | undefined;
}
/**
 * A quiet note that is not a trophy (E9): "multiplier ready", "welcome back".
 * With an `action` it offers ONE thing to do: a tap on the note does it, a tap on
 * the badge only lets it go; it holds longer. The offer itself stays where the
 * note came from (the level panel) — a missed note loses nothing.
 */
export interface PlainNoteData {
  id: number;
  kind: 'plain';
  icon: React.ComponentProps<typeof Ionicons>['name'];
  overline: string;
  title: string;
  /** 0 = no XP shown. */
  xp: number;
  action?: { label: string; run: () => void } | undefined;
}
export type NoteData = TrophyNoteData | PlainNoteData;
interface MomentNotes {
  showTrophyNote: (note: Omit<TrophyNoteData, 'id'>) => void;
  showPlainNote: (note: Omit<PlainNoteData, 'id' | 'kind'>) => void;
  noteDone: (point: XpOriginPoint | null) => void;
  current: NoteData | null;
  /** A window of the queue is up, or waits for its turn (useWindowTurn): notes wait. */
  windowUp: boolean;
  /** The note on screen's own tap (a tap on the badge while a note is out is the note's). */
  noteTap: React.MutableRefObject<(() => void) | null>;
  /** For useNoteTurn: a note is out, and how long it must not come yet. */
  noteOut: React.MutableRefObject<boolean>;
  badgeBusy: () => number;
}
const MomentNotesContext = createContext<MomentNotes | null>(null);

/** Queue a quiet trophy note (AchievementContext's batch collector). */
export function useMomentNotes(): MomentNotes {
  const ctx = useContext(MomentNotesContext);
  if (!ctx) throw new Error('useMomentNotes must be used inside XpDisplayProvider');
  return ctx;
}

export function useXpDisplay(): XpDisplay {
  const ctx = useContext(XpDisplayContext);
  if (!ctx) throw new Error('useXpDisplay must be used inside XpDisplayProvider');
  return ctx;
}

export function XpDisplayProvider({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const { queuedTypes } = useModalQueue();
  const queued = useRef(queuedTypes);
  queued.current = queuedTypes;

  const ledger = useRef<LedgerState>(syncLedger(0));
  const ready = useRef(false);
  /** Flights already sent into the air (by ledger flight id). */
  const launched = useRef(new Set<number>());
  /** Where each flight starts (window coordinates); absent = the centre. */
  const origins = useRef(new Map<number, XpOriginPoint>());
  /** Origins that need no "+N XP" pop (a moment already shows its number). */
  const quietOrigins = useRef(new Set<number>());
  /** XP the ring will show once every launched spark has landed. */
  const ringXp = useRef(0);
  const [level, setLevel] = useState(1);
  /** The same, readable at once: two sparks may each bring a level before React renders. */
  const levelNow = useRef(1);
  /** The XP the badge shows (for the level panel): moves when sparks land. */
  const [shownXp, setShownXp] = useState<number | null>(null);
  const [levelUpKey, setLevelUpKey] = useState(0);
  const [tagKey, setTagKey] = useState(0);
  const [waves, setWaves] = useState<Wave[]>([]);
  const [pops, setPops] = useState<Pop[]>([]);
  const ring = useSharedValue(0);
  const pulse = useSharedValue(0);
  const impactAngle = useSharedValue(0);
  const impactFlash = useSharedValue(0);
  const ghost = useSharedValue(0);
  const ghostOpacity = useSharedValue(0);
  const badge = useRef<((done: (center: Point) => void) => void) | null>(null);
  const badgeVisible = useRef(false);
  const frameRef = useRef<View>(null);
  const nextId = useRef(1);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  /** Bumped by every sync: a timer from before it must not touch the fresh books. */
  const generation = useRef(0);
  const later = useCallback((fn: () => void, ms: number) => {
    const born = generation.current;
    const id = setTimeout(() => {
      timers.current.delete(id);
      if (born === generation.current) fn();
    }, ms);
    timers.current.add(id);
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const bodyX = useSharedValue(0);
  const bodyY = useSharedValue(0);
  const bodyScale = useSharedValue(1);

  /** The last level that had its word. */
  const toldLevel = useRef(1);
  /** A quiet note is on the screen: it lies where the tag slides out. */
  const noteOut = useRef(false);
  const tagUntil = useRef(0);
  /** The word for a new level, its tag and sound. `coming` = the XP once every spark has landed. */
  const tellLevel = useCallback((coming: number) => {
    const from = toldLevel.current;
    const next = levelNow.current;
    // Sparks still in the air may bring more (a month's reward, 16 → 23). One word for all of
    // them: the last level's tag, or the window of the chapter they open.
    if (next <= from || next < levelOf(coming)) return;
    // Nobody would see it: under a window, a note, a sheet, the first day's screens. It is owed
    // until they are gone (tellOwed).
    if (windowOpen.get() || noteOut.current || !badgeVisible.current) return;
    toldLevel.current = next;
    if (tierEntered(from, next)) return;
    // The window of a chapter still to come will name this level.
    if (queued.current.includes('level_up')) return;
    setTagKey(k => k + 1);
    tagUntil.current = Date.now() + TAG_GONE_MS;
    feel('levelUp');
    badgePlays(TAG_IN_MS + TAG_READ_MS);
  }, []);
  /** What covered the badge is gone: a level reached meanwhile has its word, or with the higher one on its way. */
  const tellOwed = useCallback(() => tellLevel(ledgerTotal({ ...ledger.current, held: [] })), [tellLevel]);
  /**
   * After a note. It may be going because a sheet or another page opens, and the badge hides only
   * a moment later: then the word stays owed until it is back.
   */
  const tellAfterNote = useCallback(() => {
    if (levelNow.current <= toldLevel.current) return;
    tagUntil.current = Date.now() + AFTER_NOTE_MS; // the next note lets it go first
    later(tellOwed, AFTER_NOTE_MS);
  }, [later, tellOwed]);
  /** For how long no note may come: XP of a closed window fly, the tag is out (useNoteTurn). */
  const badgeBusy = useCallback(() => {
    const tag = tagUntil.current - Date.now();
    // A clock set back meanwhile must not keep a note away.
    return Math.max(badgeLeft(), tag <= TAG_GONE_MS ? tag : 0);
  }, []);
  /** The badge shows another level; a higher one is celebrated. */
  const reachLevel = useCallback((next: number, celebrate: boolean) => {
    const before = levelNow.current;
    levelNow.current = next;
    setLevel(next);
    if (!celebrate || next < before) {
      toldLevel.current = next;
      return;
    }
    if (next > before) setLevelUpKey(k => k + 1);
    // The same level again (the last spark is home): its word may still be owed.
    tellLevel(ringXp.current);
  }, [tellLevel]);

  /** Shows the ledger's displayed amount at once (no flight). */
  const showDirect = useCallback(
    (bump: boolean, duration = 320) => {
      const shown = displayedXP(ledger.current);
      ringXp.current = shown;
      // Before the first sync the books start from zero: not a number to show yet.
      setShownXp(prev => (prev === null ? null : shown));
      ring.value = withTiming(ringOf(shown), { duration, easing: Easing.inOut(Easing.cubic) });
      reachLevel(levelOf(shown), ready.current);
      if (bump) pulse.value = withSequence(withTiming(1, { duration: 60 }), withSpring(0));
    },
    [ring, pulse, reachLevel]
  );

  // --- Losses: XP taken back (an undone check, an Undo, a deleted entry) ---------------
  // Petr 2026-11-29: you must SEE that XP went — or checking on and off looks free —
  // yet without punishing a correction: no red, no sparks flying back. The ring
  // drains (its lost piece lingers in grey, then follows), the badge dips, and a
  // quiet "−N XP" drifts off where it was taken and under the badge.
  const showLoss = useCallback(() => {
    const fromXp = ringXp.current;
    const toXp = displayedXP(ledger.current);
    const sameLevel = levelOf(fromXp) === levelOf(toXp);
    if (!reducedMotion && sameLevel && ready.current) {
      ghost.value = ringOf(fromXp);
      ghostOpacity.value = 1;
      ghost.value = withDelay(260, withTiming(ringOf(toXp), { duration: 700, easing: Easing.inOut(Easing.cubic) }));
      ghostOpacity.value = withDelay(520, withTiming(0, { duration: 520 }));
      bodyScale.value = withSequence(
        withTiming(0.92, { duration: 140, easing: Easing.out(Easing.quad) }),
        withSpring(1, { damping: 12, stiffness: 220, mass: 1 })
      );
    }
    showDirect(false, reducedMotion ? 0 : 600);
  }, [reducedMotion, ghost, ghostOpacity, bodyScale, showDirect]);

  /**
   * "−N XP", shown ONCE (Petr 2026-11-29, same as a gain): above the control it was
   * taken back at; only a loss with no such place (nothing tapped) gets its note
   * beside the badge — losses within a moment add up there in one note.
   */
  const badgeLoss = useRef<{ id: number; amount: number; at: number } | null>(null);
  const notifyLoss = useCallback(
    (amount: number, origin: XpOriginPoint | null) => {
      if (!ready.current) return;
      const frame = frameRef.current;
      const place = (ox: number, oy: number) => {
        if (origin) {
          const popId = nextId.current++;
          const at = popPlacement({ x: origin.x - ox, y: origin.y - oy }, width);
          setPops(prev => [...prev, { id: popId, at, amount }]);
          later(() => setPops(prev => prev.filter(p => p.id !== popId)), POP_MS + 900);
          return; // the ring drains and the badge dips — no second number
        }
        const measure = badge.current;
        if (!badgeVisible.current || !measure) return;
        measure(center => {
          const now = Date.now();
          const last = badgeLoss.current;
          const total = last && now - last.at < LOSS_MERGE_MS ? last.amount + amount : amount;
          if (last) setPops(prev => prev.filter(p => p.id !== last.id));
          const popId = nextId.current++;
          badgeLoss.current = { id: popId, amount: total, at: now };
          setPops(prev => [
            ...prev,
            // Beside the badge, in the top row's free room (where its notes slide out) —
            // under it the note would run over the page's date line.
            { id: popId, at: { x: center.x - ox + BADGE / 2 + LOSS_NOTE_GAP, y: center.y - oy }, amount: total },
          ]);
          later(() => setPops(prev => prev.filter(p => p.id !== popId)), POP_MS + 900);
        });
      };
      if (frame) frame.measureInWindow((ox, oy) => place(ox, oy));
      else place(0, 0);
    },
    [later, width]
  );

  // --- Sync with storage (start, foreground, idle) --------------------------------
  const sync = useCallback(async () => {
    const real = await GamificationService.getTotalXP();
    generation.current++;
    ledger.current = syncLedger(real);
    launched.current.clear();
    origins.current.clear();
    setWaves([]);
    setPops([]);
    ringXp.current = real;
    ring.value = ringOf(real);
    reachLevel(levelOf(real), false);
    setShownXp(real);
    ready.current = true;
  }, [ring, reachLevel]);
  useEffect(() => {
    void sync();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void sync();
    });
    // The whole XP store was replaced (developer demo data): read it again —
    // reconciling the difference flew it in as one huge gain and counted it
    // twice (Level 26 on the badge, 16 in the panel; design review 2026-12-13).
    const loaded = addAppEventListener('marketing_demo_data_loaded', () => void sync());
    const cleared = addAppEventListener('marketing_demo_data_cleared', () => void sync());
    // The intro's ending showed the level and lit the crystal with what the first day
    // brought. Sparks for it on Home would tell it again, over the crystal turning to gold.
    const intro = addAppEventListener('introLeaving', () => void sync());
    return () => {
      sub.remove();
      loaded.remove();
      cleared.remove();
      intro.remove();
    };
  }, [sync]);

  // --- Landing -----------------------------------------------------------------------
  /** A spark that closes the ring: the new level is React state (JS), the rest of the hit is not. */
  const creditLevelUp = useCallback(
    (next: number) => {
      // Late, after the books have been settled: they already showed it.
      if (next > levelNow.current) reachLevel(next, true);
    },
    [reachLevel]
  );

  const onHit = useCallback(
    (angle: number, ringTo: number, newLevel: number | null) => {
      'worklet';
      // The whole hit runs on the UI thread, in the spark's own frame: knock away
      // from the impact, a bounce, the flash and the ring. Only a level-up reaches JS.
      const knock = (to: number) =>
        withSequence(withTiming(to, { duration: 30 }), withTiming(0, { duration: 230 }));
      bodyX.value = knock(-Math.cos(angle) * 3);
      bodyY.value = knock(-Math.sin(angle) * 3);
      bodyScale.value = withSequence(
        withTiming(1.18, { duration: 50 }),
        withSpring(1, { damping: 11, stiffness: 260, mass: 1 })
      );
      impactAngle.value = angle;
      impactFlash.value = withSequence(
        withTiming(1, { duration: 30 }),
        withTiming(0, { duration: 230, easing: Easing.out(Easing.quad) })
      );
      pulse.value = withSequence(withTiming(1, { duration: 50 }), withSpring(0, { damping: 11, stiffness: 260, mass: 1 }));
      ring.value = newLevel !== null
        ? withSequence(
            withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 0 }),
            withDelay(240, withTiming(ringTo, { duration: 380, easing: Easing.out(Easing.cubic) }))
          )
        : withTiming(ringTo, { duration: 180, easing: Easing.out(Easing.cubic) });
      if (newLevel !== null) scheduleOnRN(creditLevelUp, newLevel);
    },
    [impactAngle, impactFlash, pulse, ring, bodyX, bodyY, bodyScale, creditLevelUp]
  );

  // --- Launching ----------------------------------------------------------------------
  const launchWave = useCallback(
    (flight: Flight, to: Point, from: Point, delay = 0) => {
      const count = sparkCount(flight.amount);
      const share = Math.floor(flight.amount / count);
      const hits: SparkHit[] = [];
      for (let i = 0; i < count; i++) {
        const value = i === count - 1 ? flight.amount - share * (count - 1) : share;
        const before = levelOf(ringXp.current);
        ringXp.current += value;
        const after = levelOf(ringXp.current);
        hits.push({ value, ringTo: ringOf(ringXp.current), newLevel: after > before ? after : null });
      }
      const id = nextId.current++;
      setWaves(prev => [...prev, { id, flightId: flight.id, from, to, hits, seed: id * 7.31, delay }]);
      later(() => {
        setWaves(prev => prev.filter(w => w.id !== id));
        ledger.current = landFlight(ledger.current, flight.id);
        launched.current.delete(flight.id);
        setShownXp(displayedXP(ledger.current));
        // The last spark is home: ring and level follow the books exactly (a gain
        // taken back while sparks were flying is settled here, not mid-flight).
        if (launched.current.size === 0) showDirect(false);
      }, delay + waveMs(flight.amount) + 120);
    },
    [later, showDirect]
  );

  /** Sends every flight that waits into the air — when the badge can be seen. */
  const pump = useCallback(() => {
    if (!ready.current) return;
    const waiting = ledger.current.flights.filter(f => !launched.current.has(f.id));
    if (waiting.length === 0) return;
    if (reducedMotion) {
      for (const f of waiting) ledger.current = landFlight(ledger.current, f.id);
      origins.current.clear();
      showDirect(true);
      return;
    }
    const measure = badge.current;
    if (!badgeVisible.current || !measure) return; // they wait for the badge
    const wait = xpWait();
    if (wait > 0) {
      // A light is landing on the page: what it has lit is seen first (xpWait).
      later(() => pumpRef.current(), wait);
      return;
    }
    for (const f of waiting) launched.current.add(f.id);
    measure(target => {
      const frame = frameRef.current;
      const go = (ox: number, oy: number) => {
        const toLayer = (p: Point) => ({ x: p.x - ox, y: p.y - oy });
        for (const f of waiting) {
          const origin = origins.current.get(f.id);
          origins.current.delete(f.id);
          const quiet = quietOrigins.current.delete(f.id);
          // Above the finger and whole on screen; the sparks burst out of the note itself.
          const from = origin ? popPlacement(toLayer(origin), width) : { x: width / 2, y: height / 2 };
          if (origin && !quiet) {
            const popId = nextId.current++;
            setPops(prev => [...prev, { id: popId, at: from, amount: f.amount }]);
            later(() => setPops(prev => prev.filter(p => p.id !== popId)), POP_MS + 400);
            // The wave is mounted now and waits on the UI thread: a JS timer here
            // would start the sparks late whenever JS is busy with the check itself.
            launchWave(f, toLayer(target), from, POP_MS);
          } else {
            launchWave(f, toLayer(target), from);
          }
        }
      };
      if (frame) frame.measureInWindow((ox, oy) => go(ox, oy));
      else go(0, 0);
    });
  }, [reducedMotion, showDirect, width, height, later, launchWave]);

  // --- Honest: snap to storage when idle ---------------------------------------------
  const reconcileTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconcile = useCallback(() => {
    if (reconcileTimer.current) clearTimeout(reconcileTimer.current);
    reconcileTimer.current = setTimeout(async () => {
      const l = ledger.current;
      // Not while sparks fly, XP is held, or a moment is waiting / on screen (its XP
      // flies when it ends — sync XP without an event then flies from there too).
      if (!ready.current || l.flights.length > 0 || l.held.length > 0 || pendingRef.current.size > 0) {
        return reconcile();
      }
      const real = await GamificationService.getTotalXP();
      const diff = real - ledgerTotal(ledger.current);
      if (diff === 0) return;
      ledger.current = receiveGain(ledger.current, { amount: diff, source: 'reconcile' }, Date.now(), false);
      if (diff < 0) showDirect(false);
      else pump();
    }, RECONCILE_MS);
  }, [pump, showDirect]);
  useEffect(() => () => {
    if (reconcileTimer.current) clearTimeout(reconcileTimer.current);
  }, []);
  const reconcileRef = useRef(reconcile);
  reconcileRef.current = reconcile;

  // --- Gains --------------------------------------------------------------------------
  useEffect(() => {
    const sub = addAppEventListener('xpGained', event => {
      if (!ready.current || !event || !event.amount) return;
      const gain = {
        amount: event.amount,
        source: event.source,
        sourceId: event.sourceId,
        metadata: event.metadata,
      };
      const origin = takeXpOrigin(gain);
      const { nextId: before, shown: shownBefore, flights } = ledger.current;
      const waiting = new Set(flights.filter(f => !launched.current.has(f.id)).map(f => f.id));
      ledger.current = receiveGain(ledger.current, gain, Date.now(), !!origin, waiting);
      if (event.amount < 0) {
        // XP nobody has seen come needs no "−N XP" either.
        const lost = ledger.current.shown - shownBefore;
        if (lost < 0) {
          // Sparks in the air carry ring values baked at launch: moving the ring now
          // would be overwritten by them. Book the loss and settle when they land.
          if (launched.current.size > 0) ringXp.current += lost;
          else showLoss();
          // Seen either way: "−N XP" where it was taken back and under the badge.
          notifyLoss(lost, origin);
        }
      } else if (origin) {
        // What flies now starts at the control (held XP leaves later, from its window).
        for (const f of ledger.current.flights) {
          if (f.id >= before && f.from === 'action') origins.current.set(f.id, origin);
        }
      }
      pump();
      reconcile();
    });
    const levelSub = addAppEventListener('levelUp', () => reconcile());
    return () => {
      sub.remove();
      levelSub.remove();
    };
  }, [pump, reconcile, showLoss, notifyLoss]);

  // --- Held XP: released when its window closes, or after 2 s without one ----------------
  useEffect(
    () => keepWindowXp((kind, payers) => heldFor(ledger.current, kind, payers), () => levelNow.current),
    []
  );
  const head = queuedTypes[0] ?? null;
  const lastHead = useRef(head);
  const lastLength = useRef(queuedTypes.length);
  useEffect(() => {
    const closed = lastHead.current;
    const closedSameAgain = head === closed && queuedTypes.length < lastLength.current;
    const kind = releasedKind(closed, head, closedSameAgain);
    lastHead.current = head;
    lastLength.current = queuedTypes.length;
    // The window said where its XP leaves from (its Continue button).
    const origin = kind && takeMomentOrigin(kind);
    // A new chapter without trophies has no XP: those held belong to a trophy still to be shown.
    if (kind && (origin || closed !== 'level_up')) {
      const before = ledger.current.nextId;
      ledger.current = releaseHeld(ledger.current, kind, origin?.payers);
      if (origin) {
        for (const f of ledger.current.flights) {
          if (f.id >= before) {
            origins.current.set(f.id, origin.point);
            quietOrigins.current.add(f.id);
          }
        }
      }
      pump();
      // The window behind it comes once they are in the badge and the badge was seen.
      const flying = ledger.current.flights.filter(f => f.id >= before && launched.current.has(f.id));
      if (flying.length > 0) badgePlays(Math.max(...flying.map(f => waveMs(f.amount))) + BADGE_SEEN_MS);
    }
    tellOwed();
  }, [head, queuedTypes.length, pump, tellOwed]);
  // --- Quiet notes (E8): one at a time next to the badge, only while no window is up ---
  const [notes, setNotes] = useState<NoteData[]>([]);
  const notesRef = useRef(notes);
  notesRef.current = notes;
  const showPlainNote = useCallback((note: Omit<PlainNoteData, 'id' | 'kind'>) => {
    setNotes(prev => [...prev, { ...note, kind: 'plain', id: nextId.current++ }]);
  }, []);
  const showTrophyNote = useCallback((note: Omit<TrophyNoteData, 'id'>) => {
    setNotes(prev => {
      const next: TrophyNoteData = { ...note, id: nextId.current++ };
      // Waiting trophy notes (not the one on screen) fold into one (enqueueMoment rule).
      const last = prev[prev.length - 1];
      if (prev.length >= 2 && last && last.kind !== 'plain') {
        return [
          ...prev.slice(0, -1),
          { ...last, items: [...last.items, ...next.items], xp: last.xp + next.xp, payers: [...last.payers, ...next.payers], boost: last.boost ?? next.boost },
        ];
      }
      return [...prev, next];
    });
  }, []);
  /** A note left: its XP flies from its number (no second pop), the trophy gate hears it. */
  const noteDone = useCallback(
    (point: XpOriginPoint | null) => {
      const head = notesRef.current[0];
      noteOut.current = false;
      setNotes(prev => prev.slice(1));
      if (head?.kind === 'plain') {
        tellAfterNote();
        reconcileRef.current();
        return; // a plain note holds no XP and is no trophy
      }
      const before = ledger.current.nextId;
      if (head) ledger.current = releaseHeld(ledger.current, 'trophy', head.payers);
      if (point) {
        for (const f of ledger.current.flights) {
          if (f.id >= before) {
            origins.current.set(f.id, point);
            quietOrigins.current.add(f.id);
          }
        }
      }
      DeviceEventEmitter.emit('achievementCelebrationClosed');
      pumpRef.current();
      tellAfterNote();
      reconcileRef.current();
    },
    [tellAfterNote]
  );
  useEffect(() => listenTrophyNotes(note => showTrophyNote(note)), [showTrophyNote]);
  const pendingRef = useRef(pendingHoldKinds(queuedTypes));
  pendingRef.current = pendingHoldKinds(queuedTypes);
  if (notes.some(n => n.kind !== 'plain')) pendingRef.current.add('trophy');
  useEffect(() => {
    const tick = setInterval(() => {
      if (ledger.current.held.length === 0) return;
      const next = expireHeld(ledger.current, Date.now(), pendingRef.current);
      if (next !== ledger.current) {
        ledger.current = next;
        pump();
      }
    }, HOLD_FALLBACK_MS / 4);
    return () => clearInterval(tick);
  }, [pump]);

  // --- The badge ---------------------------------------------------------------------
  // Stable identities: the badge registers once (a changing callback re-ran its
  // cleanup, unregistered it and nothing registered again — e.g. after a window
  // resize on a tablet or in split screen). The latest pump goes through a ref.
  const pumpRef = useRef(pump);
  pumpRef.current = pump;
  const registerBadge = useCallback(
    (measure: ((done: (center: Point) => void) => void) | null) => {
      badge.current = measure;
      if (measure) pumpRef.current();
    },
    []
  );
  const setBadgeVisible = useCallback((visible: boolean) => {
    badgeVisible.current = visible;
    if (!visible) return;
    pumpRef.current();
    tellOwed();
  }, [tellOwed]);

  const noteTap = useRef<(() => void) | null>(null);
  const notesApi = useMemo(
    () => ({ showTrophyNote, showPlainNote, noteDone, current: notes[0] ?? null, windowUp: queuedTypes.length > 0, noteTap, noteOut, badgeBusy }),
    [showTrophyNote, showPlainNote, noteDone, notes, queuedTypes.length, badgeBusy]
  );

  const value = useMemo(
    () => ({
      level,
      ring,
      pulse,
      bodyX,
      bodyY,
      bodyScale,
      impactAngle,
      impactFlash,
      ghost,
      ghostOpacity,
      levelUpKey,
      tagKey,
      registerBadge,
      setBadgeVisible,
    }),
    [level, ring, pulse, bodyX, bodyY, bodyScale, impactAngle, impactFlash, ghost, ghostOpacity, levelUpKey, tagKey, registerBadge, setBadgeVisible]
  );

  return (
    <XpDisplayContext.Provider value={value}>
      <ShownXpContext.Provider value={shownXp}>
      <MomentNotesContext.Provider value={notesApi}>
      {children}
      <View ref={frameRef} collapsable={false} style={StyleSheet.absoluteFill} pointerEvents="none" />
      {pops.map(p => (
        <View key={p.id} pointerEvents="none" style={[styles.popPin, { left: p.at.x - POP_ROOM / 2, top: p.at.y }]}>
          <XpPop amount={p.amount} />
        </View>
      ))}
      {waves.length > 0 && (
        // Skia's canvas does not see React context — everything goes in as props.
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          {waves.map(w => (
            <SparkWave key={w.id} wave={w} onHit={onHit} />
          ))}
        </Canvas>
      )}
      </MomentNotesContext.Provider>
      </ShownXpContext.Provider>
    </XpDisplayContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Sparks
// ---------------------------------------------------------------------------

function rand(seed: number) {
  const x = Math.sin(seed) * 43758.5453;
  return x - Math.floor(x);
}

type HitFn = (angle: number, ringTo: number, newLevel: number | null) => void;

/** The four brushes of a spark, made once; a spark is drawn around 0,0. */
function sparkPaints() {
  const fill = (color: string, opacity = 1) => {
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color(withAlpha(color, opacity)));
    return paint;
  };
  const glow = Skia.Paint();
  glow.setAntiAlias(true);
  glow.setShader(
    Skia.Shader.MakeRadialGradient(
      { x: 0, y: 0 },
      GLOW_R,
      [Skia.Color(withAlpha(GOLD, 0.8)), Skia.Color(withAlpha(GOLD, 0))],
      null,
      TileMode.Clamp
    )
  );
  return { tail: fill(GOLD, 0.35), trail: fill(GOLD, 0.6), glow, core: fill(fixed.sparkCore) };
}
const GLOW_R = 13;

interface SparkPath {
  from: Point;
  scatter: Point;
  control: Point;
  to: Point;
  incoming: number;
  delay: number;
  size: number;
  ringTo: number;
  newLevel: number | null;
}

/** Where a spark is at `q` (0–1) of its way: a burst out of the note, then the arc. */
function sparkAt(p: SparkPath, q: number): Point {
  'worklet';
  if (q <= 0) return p.from;
  if (q < SCATTER_SHARE) {
    const s = 1 - Math.pow(1 - q / SCATTER_SHARE, 3);
    return { x: p.from.x + (p.scatter.x - p.from.x) * s, y: p.from.y + (p.scatter.y - p.from.y) * s };
  }
  const u = Math.min(1, (q - SCATTER_SHARE) / (1 - SCATTER_SHARE));
  const e = Math.pow(u, 1.35);
  const a = 1 - e;
  return {
    x: a * a * p.scatter.x + 2 * a * e * p.control.x + e * e * p.to.x,
    y: a * a * p.scatter.y + 2 * a * e * p.control.y + e * e * p.to.y,
  };
}

/**
 * One gain in the air. The whole wave is ONE picture drawn from ONE clock (E33b,
 * 2026-12-24): as separate nodes every spark had 11 derived values — 60 to 130 per
 * wave, all built in the frame of the tick and all run every frame. Quick ticks
 * stacked the waves up and the app stuttered.
 */
function SparkWave({ wave, onHit }: { wave: Wave; onHit: HitFn }) {
  const total = (wave.hits.length - 1) * SPARK_STAGGER + SPARK_DURATION;
  const clock = useSharedValue(0);
  useEffect(() => {
    clock.value = withDelay(wave.delay, withTiming(1, { duration: total, easing: Easing.linear }));
  }, [clock, total, wave.delay]);

  const paints = useMemo(sparkPaints, []);
  const paths = useMemo(
    () =>
      wave.hits.map((hit, i): SparkPath => {
        const angle = rand(wave.seed + i) * Math.PI * 2;
        const reach = 22 + rand(wave.seed + i * 3.1) * 30;
        const scatter = { x: wave.from.x + Math.cos(angle) * reach, y: wave.from.y + Math.sin(angle) * reach };
        // A soft arc that heads for the badge from the first moment (kolo 11).
        const dx = wave.to.x - scatter.x;
        const dy = wave.to.y - scatter.y;
        const dist = Math.hypot(dx, dy) || 1;
        const bow = (0.12 + 0.22 * rand(wave.seed + i * 5.7)) * (rand(wave.seed + i * 2.3) < 0.8 ? 1 : -1);
        const control = {
          x: scatter.x + dx * 0.5 + (-dy / dist) * dist * bow,
          y: scatter.y + dy * 0.5 + (dx / dist) * dist * bow,
        };
        const incoming =
          Math.atan2(control.y - wave.to.y, control.x - wave.to.x) + (rand(wave.seed + i * 4.4) - 0.5) * 0.9;
        return {
          from: wave.from,
          scatter,
          control,
          to: {
            x: wave.to.x + Math.cos(incoming) * BADGE_RING_R,
            y: wave.to.y + Math.sin(incoming) * BADGE_RING_R,
          },
          incoming,
          delay: i * SPARK_STAGGER,
          size: 0.8 + rand(wave.seed + i * 9.1) * 0.5,
          ringTo: hit.ringTo,
          newLevel: hit.newLevel,
        };
      }),
    [wave]
  );

  // Every spark that landed since the last frame hits the ring, in order.
  useAnimatedReaction(
    () => {
      let landed = 0;
      for (const p of paths) if (clock.value * total - p.delay >= SPARK_DURATION) landed++;
      return landed;
    },
    (landed, before) => {
      for (let i = before ?? 0; i < landed; i++) {
        const p = paths[i];
        if (p) onHit(p.incoming, p.ringTo, p.newLevel);
      }
    }
  );

  const picture = useDerivedValue(() =>
    createPicture(canvas => {
      'worklet';
      for (const p of paths) {
        const q = (clock.value * total - p.delay) / SPARK_DURATION;
        if (q <= 0 || q >= 1) continue;
        const tail = sparkAt(p, q - 0.1);
        const trail = sparkAt(p, q - 0.05);
        const head = sparkAt(p, q);
        canvas.drawCircle(tail.x, tail.y, 1.6 * p.size, paints.tail);
        canvas.drawCircle(trail.x, trail.y, 2.3 * p.size, paints.trail);
        canvas.save();
        canvas.translate(head.x, head.y);
        canvas.scale(p.size, p.size);
        canvas.drawCircle(0, 0, GLOW_R, paints.glow);
        canvas.drawCircle(0, 0, 4.2, paints.core);
        canvas.restore();
      }
    })
  );

  return <Picture picture={picture} />;
}

// ---------------------------------------------------------------------------
// The level badge layer — pinned top-left over the tab screens (plan 6.0, layer 2)
// ---------------------------------------------------------------------------

const BADGE = TOP_ROW_HEIGHT;
const BADGE_CANVAS = 76;

/**
 * Sits exactly over the left slot of TopRow. Seen only on the five tabs, not
 * while onboarding runs and not while a sheet or detail covers the screen
 * (their tops would collide with it); flights wait until it is back.
 */
export function LevelBadgeLayer() {
  const multiplier = useMultiplierState();
  const mark = useBadgeMark(multiplier);
  const insets = useSafeAreaInsets();
  const segments = useSegments();
  const router = useRouter();
  const { state: tutorial } = useTutorial();
  const covered = useOverlayCovered();
  const { setBadgeVisible } = useXpDisplay();
  const { current: note, windowUp, noteTap, badgeBusy, noteOut } = useMomentNotes();
  const { enqueue } = useModalQueue();
  const visible = segments[0] === '(tabs)' && !tutorial.isActive && !covered;
  useEffect(() => {
    setBadgeVisible(visible);
  }, [visible, setBadgeVisible]);
  // On the native driver: on iOS React's writes leave such an opacity alone, on Android the
  // fade ends right through them. Through Reanimated the page that opened was still being
  // built when the fade ended, its write brought an older value back, and the badge stayed
  // over the levels page half faded (2026-12-28; before that it stayed away after the
  // trophies). With reduced motion too: a dissolve moves nothing.
  const fade = useRef(new RNAnimated.Value(visible ? 1 : 0)).current;
  useEffect(() => {
    RNAnimated.timing(fade, { toValue: visible ? 1 : 0, duration: 180, useNativeDriver: true }).start();
  }, [visible, fade]);

  // E9: the level panel grows out of the badge (tabs only, nothing open, no moment).
  // A note waits for an open panel: it used to shut it under the user's eyes.
  const [panelOut, setPanelOut] = useState(false);
  const noteComes = useNoteTurn(visible && note && !windowUp && !panelOut ? note.id : null, badgeBusy, noteOut);
  const moment: 'quiet' | 'big' | null = windowUp ? 'big' : noteComes ? 'quiet' : null;
  const openNote = useCallback(() => noteTap.current?.(), [noteTap]);
  const panel = useLevelPanel({ closeKey: segments.join('/'), covered: covered || !visible, moment, openNote });
  useEffect(() => setPanelOut(panel.shown), [panel.shown]);
  // Home's crystal and level line are the same thing as the badge: they open its panel.
  const openFromPage = useRef(panel.openFromPage);
  openFromPage.current = panel.openFromPage;
  useEffect(() => {
    const sub = addAppEventListener('openLevelPanel', () => openFromPage.current());
    return () => sub.remove();
  }, []);
  const [help, setHelp] = useState(false);
  // The room of the tab bar and the ad banner (the panel and the help sheet give the
  // banner's part back while they are open – bannerGate).
  const bottomChrome = TAB_BAR_HEIGHT + insets.bottom + AD_BANNER_ROOM;
  const { t } = useI18n();
  const { showPlainNote } = useMomentNotes();

  // Switching the harmony multiplier on (panel button or the "ready" note): the
  // activation window follows (E10 converts it).
  const activateHarmony = useCallback(async () => {
    const result = await multiplier.activate();
    if (result?.success) {
      enqueue({
        type: 'multiplier_activation',
        priority: ModalPriority.MULTIPLIER_ACTIVATION,
        props: { multiplier: result.multiplier, harmonyStreakLength: multiplier.harmonyDays, bonusXP: result.xpBonusAwarded || 0 },
      });
    }
  }, [multiplier, enqueue]);

  // 2c: "ready" is announced ONCE per readiness (key = the harmony streak's start,
  // stored — D-9); the dot on the badge and the panel's button stay anyway (P73).
  const status = multiplier.status;
  const readyKey = multiplier.streakStartDate ?? '';
  useEffect(() => {
    if (status?.kind !== 'ready' || !readyKey) return;
    let cancelled = false;
    void (async () => {
      const announced = await AsyncStorage.getItem(READY_ANNOUNCED_KEY);
      if (cancelled || !shouldAnnounceReady(status, readyKey, announced)) return;
      await AsyncStorage.setItem(READY_ANNOUNCED_KEY, readyKey);
      const factor = multiplier.print(XP_MULTIPLIERS.HARMONY_STREAK_MULTIPLIER);
      showPlainNote({
        icon: 'flash',
        overline: t('gamification.multiplier.harmonyOverline', { count: XP_MULTIPLIERS.HARMONY_STREAK_DAYS_REQUIRED }),
        title: t('gamification.levelPanel.readyTitle', { factor }),
        xp: 0,
        action: { label: t('gamification.levelPanel.noteAction'), run: () => void activateHarmony() },
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [status, readyKey, multiplier, showPlainNote, t, activateHarmony]);

  // 2d: what the Home multiplier section announced, now here (L-11).
  useEffect(() => {
    const comeback = async (bonus: number) => {
      const info = await XPMultiplierService.getActiveMultiplier();
      if (!info.isActive || String(info.source) !== 'inactive_user_return') return;
      const key = info.activatedAt ? new Date(info.activatedAt).toISOString() : 'comeback';
      if ((await AsyncStorage.getItem(COMEBACK_ANNOUNCED_KEY)) === key) return;
      await AsyncStorage.setItem(COMEBACK_ANNOUNCED_KEY, key);
      showPlainNote({
        icon: 'sunny',
        overline: t('gamification.multiplier.welcomeBack'),
        title: t('gamification.multiplier.boostTitle', {
          factor: new Intl.NumberFormat(t('common.locale')).format(XP_MULTIPLIERS.COMEBACK_MULTIPLIER),
          count: XP_MULTIPLIERS.COMEBACK_DURATION,
        }),
        xp: bonus,
      });
    };
    // The comeback starts at app start — maybe before this layer listened.
    void comeback(XP_REWARDS.SPECIAL.COMEBACK_BONUS);
    const sub = addAppEventListener('xpMultiplierActivated', event => {
      const e = event as { source?: string; xpBonusAwarded?: number };
      if (e?.source === 'inactive_user_return') void comeback(e.xpBonusAwarded ?? XP_REWARDS.SPECIAL.COMEBACK_BONUS);
      else if (e?.source && !ANNOUNCED_ELSEWHERE.has(e.source)) {
        // Every other source keeps its activation window, as Home's old section
        // did ('special_event'). The challenge's 'weekly_challenge' is told in its
        // own window since E18. Review 2026-11-25: an allow-list with a wrong
        // name ('challenge_completion') lost that window.
        void XPMultiplierService.getActiveMultiplier().then(info => {
          if (info.isActive) {
            enqueue({
              type: 'multiplier_activation',
              priority: ModalPriority.MULTIPLIER_ACTIVATION,
              props: { multiplier: info, harmonyStreakLength: 0, bonusXP: (event as { xpBonusAwarded?: number }).xpBonusAwarded || 0 },
            });
          }
        });
      }
      // 'achievement' rides in the trophy moment (E8); 'harmony_streak' is switched on here.
    });
    return () => sub.remove();
  }, [showPlainNote, t, enqueue]);

  return (
    <>
      {panel.shown && (
        <LiveLevelPanel
          panel={panel}
          multiplier={multiplier}
          topInset={insets.top}
          bottomChrome={bottomChrome}
          onOpenLevels={() => router.push('/levels-overview')}
          onHelp={() => setHelp(true)}
          onActivate={activateHarmony}
        />
      )}
      <RNAnimated.View
        pointerEvents={visible ? 'box-none' : 'none'}
        style={[styles.layer, { paddingTop: insets.top + TOP_ROW_OFFSET, opacity: fade }]}
      >
        <View style={[contentColumn, styles.layerRow]} pointerEvents="box-none">
          <LevelBadge mark={mark} onPress={panel.onBadgePress} openness={panel.progress} open={panel.shown} />
          {visible && noteComes && !panel.shown && <NoteHost />}
        </View>
      </RNAnimated.View>
      {help && <HelpSheet topic="multiplier" bottomInset={bottomChrome} onClosed={() => setHelp(false)} />}
    </>
  );
}

/** Only the open panel follows the XP number (ShownXpContext). */
function LiveLevelPanel(props: Omit<React.ComponentProps<typeof LevelPanel>, 'shownXp'>) {
  return <LevelPanel {...props} shownXp={useShownXp()} />;
}

export type BadgeMark =
  | { kind: 'tag'; factor: string; label: string }
  | { kind: 'dot'; label: string }
  | null;

export const LevelBadge = memo(function LevelBadge({
  onPress,
  mark = null,
  openness,
  open = false,
}: {
  onPress?: () => void;
  mark?: BadgeMark;
  /** 0 = the badge alone … 1 = its panel is open; the ring grows into the panel's (E9). */
  openness?: RNAnimated.Value;
  /** The panel is out: nothing else comes out of the badge (the LEVEL UP tag gives way). */
  open?: boolean;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const {
    level,
    ring,
    pulse,
    bodyX,
    bodyY,
    bodyScale,
    impactAngle,
    impactFlash,
    ghost,
    ghostOpacity,
    levelUpKey,
    tagKey,
    registerBadge,
  } = useXpDisplay();
  const ref = useRef<View>(null);
  useEffect(() => () => registerBadge(null), [registerBadge]);

  const center = BADGE_CANVAS / 2;
  const ringPath = useMemo(() => {
    const p = Skia.Path.Make();
    p.addArc(Skia.XYWHRect(center - BADGE_RING_R, center - BADGE_RING_R, BADGE_RING_R * 2, BADGE_RING_R * 2), -90, 359.9);
    return p;
  }, [center]);
  const impactArc = useMemo(() => {
    const p = Skia.Path.Make();
    p.addArc(Skia.XYWHRect(center - BADGE_RING_R, center - BADGE_RING_R, BADGE_RING_R * 2, BADGE_RING_R * 2), -26, 52);
    return p;
  }, [center]);
  const impactTransform = useDerivedValue(() => [{ rotate: impactAngle.value }]);
  const bodyStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: bodyX.value }, { translateY: bodyY.value }, { scale: bodyScale.value }],
  }));

  const flash = useSharedValue(0);
  useEffect(() => {
    if (levelUpKey === 0) return;
    flash.value = 0;
    flash.value = withDelay(160, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [levelUpKey, flash]);
  const glowR = useDerivedValue(
    () => 26 + 10 * pulse.value + 14 * (flash.value > 0 && flash.value < 1 ? 1 - flash.value : 0)
  );
  const glowOpacity = useDerivedValue(
    () => 0.18 + 0.55 * pulse.value + (flash.value > 0 && flash.value < 1 ? 0.8 * (1 - flash.value) : 0)
  );
  const burstTransform = useDerivedValue(() => [{ scale: 0.6 + 0.9 * flash.value }]);
  const burstOpacity = useDerivedValue(() => (flash.value <= 0 || flash.value >= 1 ? 0 : 1 - flash.value));
  const burst = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return { x: center + Math.cos(a) * 30, y: center + Math.sin(a) * 30 };
      }),
    [center]
  );
  const rippleR = useDerivedValue(() => 4 + 11 * (1 - impactFlash.value));

  // The ring grows into the panel's big ring from its own top-left corner (built
  // once: a re-render must not swap the animated node mid-animation).
  const openStyle = useMemo(() => {
    if (!openness) return null;
    const grow = (BADGE * (LEVEL_BADGE_OPEN_SCALE - 1)) / 2;
    const to = (value: number) => openness.interpolate({ inputRange: [0, 1], outputRange: [0, value] });
    return {
      transform: [
        { translateX: to(grow) },
        { translateY: to(grow + LEVEL_BADGE_OPEN_DROP) },
        { scale: openness.interpolate({ inputRange: [0, 1], outputRange: [1, LEVEL_BADGE_OPEN_SCALE] }) },
      ],
    };
  }, [openness]);
  const markFade = useMemo(
    () =>
      openness
        ? { opacity: openness.interpolate({ inputRange: [0, 0.3], outputRange: [1, 0], extrapolate: 'clamp' }) }
        : null,
    [openness]
  );

  const label = mark
    ? t('gamification.badge.levelWithMark', { level, mark: mark.label })
    : t('onboarding.done.statLevel', { level });

  return (
    <View style={styles.badgeBox} pointerEvents="box-none">
      {/* Measure THIS (48×48), not the row (P12). */}
      <View
        ref={ref}
        collapsable={false}
        onLayout={() =>
          registerBadge(done => ref.current?.measureInWindow((x, y, w, h) => done({ x: x + w / 2, y: y + h / 2 })))
        }
      >
        <RNAnimated.View style={openStyle}>
        <PressableScale
          {...(onPress ? { onPress } : null)}
          feel={null}
          accessibilityLabel={label}
          pressScale={0.92}
          style={styles.badgeHit}
        >
          <Animated.View style={[styles.badgeBody, bodyStyle]}>
            <Canvas style={styles.badgeCanvas} pointerEvents="none">
              <Circle cx={center} cy={center} r={glowR} opacity={glowOpacity}>
                <RadialGradient c={vec(center, center)} r={glowR} colors={[GOLD, withAlpha(GOLD, 0)]} />
              </Circle>
              <Circle cx={center} cy={center} r={BADGE / 2 - 2} color={c.surface} />
              <Circle cx={center} cy={center} r={BADGE_RING_R} style="stroke" strokeWidth={4} color={c.track} />
              {/* XP taken back: the lost piece lingers in grey, then drains into the ring's end. */}
              <Path
                path={ringPath}
                style="stroke"
                strokeWidth={4}
                strokeCap="round"
                start={ring}
                end={ghost}
                color={c.textFaint}
                opacity={ghostOpacity}
              />
              <Path path={ringPath} style="stroke" strokeWidth={4} strokeCap="round" start={0} end={ring}>
                <SkiaLinearGradient
                  start={vec(center - BADGE_RING_R, 0)}
                  end={vec(center + BADGE_RING_R, 0)}
                  colors={[GOLD, GOLD_DEEP]}
                />
              </Path>
              <Group transform={impactTransform} origin={vec(center, center)} opacity={impactFlash}>
                <Circle cx={center + BADGE_RING_R} cy={center} r={14}>
                  <RadialGradient
                    c={vec(center + BADGE_RING_R, center)}
                    r={14}
                    colors={[c.rewardHit, withAlpha(GOLD, 0)]}
                  />
                </Circle>
                <Path path={impactArc} style="stroke" strokeWidth={6} strokeCap="round" color={c.rewardHit} />
                <Circle
                  cx={center + BADGE_RING_R}
                  cy={center}
                  r={rippleR}
                  style="stroke"
                  strokeWidth={1.6}
                  color={c.rewardHit}
                />
              </Group>
              <Group transform={burstTransform} origin={vec(center, center)} opacity={burstOpacity}>
                {burst.map((s, i) => (
                  <Circle key={i} cx={s.x} cy={s.y} r={2.4} color={i % 2 ? GOLD : fixed.sparkCore} />
                ))}
              </Group>
            </Canvas>
            <View style={styles.badgeNumber} pointerEvents="none">
              <RollingNumber text={`${level}`} variant="bodyStrong" style={{ fontFamily: fonts.bold, color: c.text }} />
            </View>
          </Animated.View>
        </PressableScale>
        {mark && (
          <RNAnimated.View pointerEvents="none" style={[styles.markPin, markFade]}>
            <Animated.View
              key={mark.kind}
              exiting={ZoomOut.duration(160)}
              style={mark.kind === 'tag' ? styles.markTagPlace : styles.markDotPlace}
            >
              <Arrive
                from="nothing"
                springy
                style={[mark.kind === 'tag' ? styles.markTag : styles.markDot, { borderColor: c.canvas }]}
              >
                {mark.kind === 'tag' && (
                  <Text maxFontSizeMultiplier={1} style={styles.markTagText}>
                    {mark.factor}
                  </Text>
                )}
              </Arrive>
            </Animated.View>
          </RNAnimated.View>
        )}
        </RNAnimated.View>
      </View>
      <LevelUpTag tagKey={tagKey} level={level} onPress={onPress} hidden={open} />
    </View>
  );
});

const TAG_IN_MS = 300;
/** Slid out and read; until then no window comes over it. */
const TAG_READ_MS = 1200;
const TAG_OUT_MS = 300 + 700 + 1700;
/** Slid back again: its place is free for a note. */
const TAG_GONE_MS = TAG_OUT_MS + 260;
const AFTER_NOTE_MS = 300;

/** Reduced motion: a dissolve is no motion. `last` = the value at which it is gone again. */
function fadesInAndOut(after: number, stays: number, last: number) {
  const calm = { duration: 200, reduceMotion: ReduceMotion.Never };
  return withSequence(
    ReduceMotion.Never,
    withDelay(after, withTiming(1, calm), ReduceMotion.Never),
    withDelay(stays, withTiming(last, calm), ReduceMotion.Never)
  );
}

/** "LEVEL UP · 17" slides out of the badge for a moment after a level up. */
function LevelUpTag({
  tagKey,
  level,
  onPress,
  hidden = false,
}: {
  tagKey: number;
  level: number;
  onPress?: (() => void) | undefined;
  /** The panel is out: the tag gives way at once. */
  hidden?: boolean;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const reducedMotion = useReducedMotion();
  const p = useSharedValue(0);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!hidden) return;
    p.value = withTiming(0, { duration: 120, reduceMotion: ReduceMotion.Never });
    setLive(false);
  }, [hidden, p]);
  useEffect(() => {
    if (tagKey === 0) return undefined;
    // With reduced motion a sequence jumps to its end: the tag was never seen. It dissolves there.
    p.value = reducedMotion
      ? fadesInAndOut(TAG_IN_MS, 1700, 0)
      : withSequence(
          withDelay(TAG_IN_MS, withSpring(1, { damping: 14, stiffness: 200, mass: 1 })),
          withDelay(1700, withTiming(0, { duration: 260 }))
        );
    const on = setTimeout(() => setLive(true), TAG_IN_MS);
    const off = setTimeout(() => setLive(false), TAG_OUT_MS);
    return () => {
      clearTimeout(on);
      clearTimeout(off);
    };
    // The system's setting is read, not followed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tagKey, p]);
  const style = useAnimatedStyle(() =>
    reducedMotion
      ? { opacity: p.value }
      : {
          opacity: Math.min(1, p.value),
          transform: [{ translateX: (1 - p.value) * -16 }, { scale: 0.9 + 0.1 * p.value }],
        }
  );
  const tappable = live && !hidden && !!onPress;
  return (
    <Animated.View
      pointerEvents={tappable ? 'auto' : 'none'}
      style={[styles.tag, { backgroundColor: c.text }, style]}
    >
      <Pressable
        onPress={onPress}
        disabled={!tappable}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={t('gamification.badge.levelUpLabel', { level })}
        style={styles.tagHit}
      >
        <Text maxFontSizeMultiplier={1.3} style={[typeStyle('overline', c.canvas), styles.tagText]}>
          {t('gamification.badge.levelUpTag', { level })}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// "+25 XP" at the place it was earned
// ---------------------------------------------------------------------------

/** Pops above a control, holds a beat, then cracks open (the sparks take over). Negative drifts away. */
/** Room for the widest note, centred on the place the XP was earned. */
const POP_ROOM = 240;

function XpPop({ amount }: { amount: number }) {
  const { c } = useDesign();
  const { t } = useI18n();
  const reducedMotion = useReducedMotion();
  const p = useSharedValue(0);
  const positive = amount > 0;
  // 25 XP times 2.5 is a half: shown whole, like everywhere else.
  const xp = wholeXp(Math.abs(amount), 0).have;
  useEffect(() => {
    p.value = reducedMotion
      ? fadesInAndOut(0, 700, 2)
      : positive
        ? withSequence(
            withSpring(1, { damping: 11, stiffness: 320, mass: 0.6 }),
            withDelay(240, withTiming(2, { duration: 170, easing: Easing.out(Easing.quad) }))
          )
        : withSequence(withTiming(1, { duration: 180 }), withDelay(380, withTiming(2, { duration: 260 })));
    // One pop per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() => {
    const inP = Math.min(1, p.value);
    const outP = Math.max(0, p.value - 1);
    if (reducedMotion) return { opacity: inP * (1 - outP) };
    return {
      opacity: inP * (1 - outP),
      transform: [
        { translateY: (1 - inP) * 8 - (positive ? 0 : 10 * outP) },
        { scale: (0.6 + 0.4 * inP) * (positive ? 1 + 0.35 * outP : 1) },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.pop,
        {
          // Opaque, lifted: it must read on any card — one that just lit up green,
          // gold or dark (the soft reward tint is see-through in the dark mode).
          backgroundColor: c.surface,
          borderColor: positive ? withAlpha(GOLD, 0.55) : c.border,
          boxShadow: shadows.note,
        },
        style,
      ]}
    >
      {positive && <Ionicons name="sparkles" size={11} color={GOLD} style={styles.popIcon} />}
      <Text
        maxFontSizeMultiplier={1.3}
        style={[typeStyle('caption', positive ? c.rewardText : c.textMuted), { fontFamily: fonts.bold }]}
      >
        {positive
          ? t('achievements.card.xpReward', { xp })
          : t('gamification.xp.amountLost', { xp })}
      </Text>
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// The quiet trophy note (E8) — slides out of the badge, holds, slides back
// ---------------------------------------------------------------------------

const NOTE_HOLD_MS = { common: 2600, rare: 3400 } as const;

/** Shows the head note while no window is up. */
function NoteHost() {
  const { current, windowUp, noteDone } = useMomentNotes();
  if (!current || windowUp) return null;
  if (current.kind === 'plain') return <PlainNoteView key={current.id} note={current} onDone={noteDone} />;
  return <TrophyNoteView key={current.id} note={current} onDone={noteDone} />;
}

/** Hold of a note that offers an action — long enough to read and decide. */
const ACTION_HOLD_MS = 6000;
const PLAIN_HOLD_MS = 3400;

function PlainNoteView({ note, onDone }: { note: PlainNoteData; onDone: (point: XpOriginPoint | null) => void }) {
  const { c } = useDesign();
  const { t } = useI18n();
  const reducedMotion = useReducedMotion();
  const p = useSharedValue(0);
  const ended = useRef(false);
  const end = useCallback(() => {
    if (ended.current) return;
    ended.current = true;
    onDone(null);
  }, [onDone]);
  const endRef = useRef(end);
  endRef.current = end;
  useEffect(() => () => endRef.current(), []);
  const left = useRef(false);
  const leave = useCallback(
    (act: boolean) => {
      if (left.current) return;
      left.current = true;
      if (act && note.action) {
        // Done first (no exit to wait for), then the action — it opens a window.
        end();
        note.action.run();
        return;
      }
      p.value = withTiming(0, { duration: 240 }, finished => {
        if (finished) scheduleOnRN(end);
      });
    },
    [p, end, note.action]
  );
  const leaveRef = useRef(leave);
  leaveRef.current = leave;
  const { noteTap } = useMomentNotes();
  useEffect(() => {
    // A tap on the badge only lets the note go; it never runs the action.
    noteTap.current = () => leaveRef.current(false);
    return () => {
      noteTap.current = null;
    };
  }, [noteTap]);
  const xpText = note.xp > 0 ? t('achievements.card.xpReward', { xp: note.xp }) : null;
  useEffect(() => {
    feel('note');
    AccessibilityInfo.announceForAccessibility(`${note.overline}. ${note.title}.${xpText ? ` ${xpText}.` : ''}`);
    p.value = withSpring(1, { damping: 14, stiffness: 200, mass: 1 });
    const id = setTimeout(() => leaveRef.current(false), note.action ? ACTION_HOLD_MS : PLAIN_HOLD_MS);
    return () => clearTimeout(id);
    // One note = one entrance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() =>
    reducedMotion
      ? { opacity: p.value }
      : { opacity: p.value, transform: [{ translateX: (1 - p.value) * -16 }, { scale: 0.92 + 0.08 * p.value }] }
  );
  return (
    <Animated.View style={[styles.noteWrap, style]} pointerEvents="box-none">
      <PressableScale
        onPress={() => leave(true)}
        feel={null}
        pressScale={0.97}
        accessibilityLabel={`${note.overline}. ${note.title}.${xpText ? ` ${xpText}.` : ''}${
          note.action ? ` ${note.action.label}` : ''
        }`}
        style={[styles.note, { backgroundColor: c.surface, borderColor: withAlpha(GOLD_DEEP, 0.6) }]}
      >
        <View style={[styles.medal, { borderColor: GOLD_DEEP, backgroundColor: c.surface }]}>
          <Ionicons name={note.icon} size={16} color={c.rewardText} />
        </View>
        <View style={styles.noteText}>
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={typeStyle('overline', c.rewardText)}>
            {note.overline}
          </Text>
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={typeStyle('label', c.text)}>
            {note.title}
          </Text>
        </View>
        {note.action ? (
          <View style={[styles.noteAction, { backgroundColor: GOLD }]}>
            <Text maxFontSizeMultiplier={1.2} style={[typeStyle('caption', fixed.goldInk), { fontFamily: fonts.bold }]}>
              {note.action.label}
            </Text>
          </View>
        ) : xpText ? (
          <Text maxFontSizeMultiplier={1.2} style={[typeStyle('caption', c.rewardText), styles.plainXp, { fontFamily: fonts.bold }]}>
            {xpText}
          </Text>
        ) : null}
      </PressableScale>
    </Animated.View>
  );
}

function TrophyNoteView({
  note,
  onDone,
}: {
  note: TrophyNoteData;
  onDone: (point: XpOriginPoint | null) => void;
}) {
  const { c, mode } = useDesign();
  const { t } = useI18n();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const top = note.items[0]!;
  const tier = rarity[(top.rarity as keyof typeof rarity) ?? 'common'] ?? rarity.common;
  const rare = top.rarity === 'rare';
  const names = note.items.map(i => t(i.nameKey)).join(' · ');
  const overline =
    note.items.length > 1
      ? t('achievements.celebration.trophiesUnlocked', { count: note.items.length })
      : t(`achievements.celebration.rarity_${top.rarity}`);
  const xpText = t('achievements.card.xpReward', { xp: note.xp });
  const boostLine = note.boost
    ? t('gamification.multiplier.boostLine', { factor: note.boost.factor, count: note.boost.hours })
    : null;
  const p = useSharedValue(0);
  const xpRef = useRef<View>(null);
  const left = useRef(false);
  // The note ends exactly once — also if it is torn down before its exit
  // animation finishes (a tap navigates away, a sheet or a window covers it):
  // a cancelled animation must not leave it queued, its XP held and the
  // storage check paused, to replay later (review 2026-11-24).
  const ended = useRef(false);
  const end = useCallback(
    (point: XpOriginPoint | null) => {
      if (ended.current) return;
      ended.current = true;
      onDone(point);
    },
    [onDone]
  );
  const endRef = useRef(end);
  endRef.current = end;
  useEffect(() => () => endRef.current(null), []);
  const leave = useCallback(
    (open: boolean) => {
      if (left.current) return;
      left.current = true;
      const measure = (then: (point: XpOriginPoint | null) => void) => {
        if (xpRef.current) xpRef.current.measureInWindow((x, y, w, h) => then({ x: x + w / 2, y: y + h / 2 }));
        else then(null);
      };
      if (open) {
        // Navigating away: done now (no exit to wait for), then open the room.
        measure(point => {
          end(point);
          router.push('/achievements');
        });
        return;
      }
      measure(point => {
        p.value = withTiming(0, { duration: 240 }, finished => {
          if (finished) scheduleOnRN(end, point);
        });
      });
    },
    [p, end, router]
  );
  const leaveRef = useRef(leave);
  leaveRef.current = leave;
  const { noteTap } = useMomentNotes();
  useEffect(() => {
    noteTap.current = () => leaveRef.current(true);
    return () => {
      noteTap.current = null;
    };
  }, [noteTap]);
  useEffect(() => {
    feel(rare ? 'confirm' : 'note');
    AccessibilityInfo.announceForAccessibility(
      note.items
        .map(item =>
          t('achievements.celebration.announcement', {
            rarity: (rarity[item.rarity as keyof typeof rarity] ?? rarity.common).label,
            name: t(item.nameKey),
            xp: String(note.xp),
          })
        )
        .join(' ')
    );
    p.value = withSpring(1, { damping: 14, stiffness: 200, mass: 1 });
    const id = setTimeout(() => leaveRef.current(false), NOTE_HOLD_MS[rare ? 'rare' : 'common']);
    return () => clearTimeout(id);
    // One note = one entrance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() =>
    reducedMotion
      ? { opacity: p.value }
      : { opacity: p.value, transform: [{ translateX: (1 - p.value) * -16 }, { scale: 0.92 + 0.08 * p.value }] }
  );
  return (
    <Animated.View style={[styles.noteWrap, style]} pointerEvents="box-none">
      <PressableScale
        onPress={() => leave(true)}
        feel={null}
        pressScale={0.97}
        accessibilityLabel={`${overline}. ${names}. ${xpText}.${boostLine ? ` ${boostLine}.` : ''} ${t(
          'achievements.celebration.opensTrophyRoom'
        )}`}
        style={[styles.note, { backgroundColor: c.surface, borderColor: rare ? tier.glow : c.border }]}
      >
        <View style={styles.medals}>
          {note.items.slice(0, 3).map((item, i) => (
            <View
              key={item.id}
              style={[
                styles.medal,
                { borderColor: (rarity[item.rarity as keyof typeof rarity] ?? rarity.common).ring[1], backgroundColor: c.surface },
                i > 0 && styles.medalOverlap,
              ]}
            >
              <Text maxFontSizeMultiplier={1} style={styles.medalIcon}>
                {item.icon}
              </Text>
            </View>
          ))}
        </View>
        <View style={styles.noteText}>
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={typeStyle('overline', tier.chipText[mode])}>
            {overline}
          </Text>
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={typeStyle('label', c.text)}>
            {names}
          </Text>
        </View>
        <View ref={xpRef} collapsable={false} style={styles.noteXp}>
          {note.boost && (
            <View style={[styles.boostTag, { backgroundColor: GOLD }]}>
              <Text maxFontSizeMultiplier={1} style={styles.boostText}>
                {t('gamification.multiplier.factorTag', { factor: note.boost.factor })}
              </Text>
            </View>
          )}
          <Text maxFontSizeMultiplier={1.2} style={[typeStyle('caption', c.rewardText), { fontFamily: fonts.bold }]}>
            {xpText}
          </Text>
        </View>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, left: 0, right: 0 },
  layerRow: { height: TOP_ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg },
  badgeBox: { flexDirection: 'row', alignItems: 'center' },
  badgeHit: { width: BADGE, height: BADGE, alignItems: 'center', justifyContent: 'center' },
  badgeBody: { width: BADGE, height: BADGE, alignItems: 'center', justifyContent: 'center' },
  badgeCanvas: {
    position: 'absolute',
    width: BADGE_CANVAS,
    height: BADGE_CANVAS,
    left: (BADGE - BADGE_CANVAS) / 2,
    top: (BADGE - BADGE_CANVAS) / 2,
  },
  badgeNumber: { alignItems: 'center', justifyContent: 'center' },
  markPin: { position: 'absolute', top: 0, left: 0, width: BADGE, height: BADGE },
  markTagPlace: { position: 'absolute', right: -9, bottom: -3 },
  markTag: {
    minWidth: 26,
    height: 19,
    paddingHorizontal: 5,
    borderRadius: radius.pill,
    borderWidth: 2,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markTagText: { ...typeStyle('micro', fixed.goldInk), fontFamily: fonts.bold },
  markDotPlace: { position: 'absolute', right: 1, top: 1 },
  markDot: {
    width: 12,
    height: 12,
    borderRadius: radius.pill,
    borderWidth: 2,
    backgroundColor: GOLD_DEEP,
  },
  // Out of the layout: hidden, it must not push the quiet note away from the badge.
  tag: { position: 'absolute', left: BADGE + space.sm, borderRadius: radius.pill },
  noteWrap: { flex: 1, marginLeft: space.sm, marginRight: space.sm },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: space.md,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  medals: { flexDirection: 'row' },
  medal: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalOverlap: { marginLeft: -10 },
  medalIcon: { ...typeStyle('label', fixed.ink) },
  noteText: { flexShrink: 1, marginLeft: space.sm },
  noteXp: { marginLeft: space.sm, alignItems: 'flex-end' },
  boostTag: { borderRadius: radius.pill, paddingHorizontal: 6, marginBottom: 2 },
  noteAction: { marginLeft: space.sm, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 6 },
  plainXp: { marginLeft: space.sm },
  boostText: { ...typeStyle('micro', fixed.goldInk), fontFamily: fonts.bold },
  tagHit: { paddingHorizontal: space.md, paddingVertical: 5 },
  tagText: { letterSpacing: 1.4 },
  // 1×1, never 0×0: iOS skips redrawing a zero-size view, and a recycled one then
  // keeps the outline of what it was before (a make-up bracket flashed here for a
  // quarter of a second on every un-ticked bonus, Petr 2026-12-24). The width is the
  // room the note's text may take: a 1 pt pin squeezed the words out of it.
  popPin: { position: 'absolute', width: POP_ROOM, height: 1, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  pop: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  popIcon: { marginRight: 3 },
});
