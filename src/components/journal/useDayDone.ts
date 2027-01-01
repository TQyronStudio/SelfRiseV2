/**
 * The third entry of the day on the Today card (R-13, technical-guides:My-Journal.md): the card
 * glows once, the sunrise plays, and then comes what the day has brought — one thing at a time,
 * each when it can be seen:
 *
 *   the light lands, the last piece fills (felt lightly) → the sunrise → as the sun melts away
 *   the streak goes up → the bonus road opens.
 *
 * The dawn comes down over this very card: 0.13 s after the light nobody saw the piece fill up.
 * All at once, the streak went up behind the sunrise, and the road pushed the page down by its
 * height in the very frame in which the light landed (2026-12-29).
 *
 * Only a real third entry on the focused screen (completedTheDay), never the entries arriving
 * after launch, and never one the database has not taken yet, however slow it is.
 */
import { useEffect, useRef, useState } from 'react';
import {
  Easing,
  SharedValue,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { celebrateDay } from '@/src/components/moments/DayDoneSunrise';
import {
  SUNRISE_MS,
  SUNRISE_TIMELINE,
} from '@/src/components/moments/dayDoneLogic';
import { completedTheDay } from '@/src/screens/journal/journalDayLogic';
import { feel } from '@/src/services/feelService';
import { JOURNAL_DAILY_GOAL } from '@/src/utils/journalXp';
import { LOOK_MS } from './entryLights';

/** After the first picture of the sunrise: half melted, the old number shows through already. */
export const STREAK_COMES_MS = SUNRISE_TIMELINE.melt[0] + 300;
export const ROAD_COMES_MS = SUNRISE_MS + 100;

/** What the card still keeps back; the streak comes first, so the road waits with it. */
type Waits = 'streak' | 'road' | null;

export function useDayDone(
  /** The day's entries on the card, and in the database. */
  count: number,
  stored: number,
  focused: boolean,
  /** When what the last light has lit was seen (Date.now(); 0 = no light) — entryLights. */
  seenAt: () => number
): {
  glow: SharedValue<number>;
  streakWaits: boolean;
  roadWaits: boolean;
} {
  const [last, setCard] = useState<{ count: number; waits: Waits }>({
    count,
    waits: null,
  });
  let card = last;
  if (last.count !== count) {
    // While rendering, not in an effect: the road would be there for one frame. And valid at
    // once: what is held back (useHeld) is asked about in this same pass.
    const done = completedTheDay(last.count, count) && focused;
    const { waits } = last;
    card = {
      count,
      waits: done ? 'streak' : count < JOURNAL_DAILY_GOAL ? null : waits,
    };
    setCard(card);
  }

  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const here = useRef(true);
  useEffect(() => {
    const waiting = timers.current;
    here.current = true;
    return () => {
      here.current = false;
      waiting.forEach(clearTimeout);
    };
  }, []);

  const sure = Math.min(stored, count);
  const glow = useSharedValue(0);
  const prev = useRef<number | null>(null);
  useEffect(() => {
    const done = completedTheDay(prev.current, sure);
    prev.current = sure;
    if (!done) return;
    const now = (waits: Waits) => setCard(it => ({ ...it, waits }));
    if (!focused) {
      now(null);
      return;
    }
    const later = (ms: number, waits: Waits) =>
      timers.current.add(setTimeout(() => now(waits), ms));
    const seen = seenAt();
    const landed = seen > Date.now();
    if (landed) feel('lastPiece');
    void celebrateDay('journal', seen).then(sunrise => {
      if (!here.current) return;
      if (sunrise) {
        later(STREAK_COMES_MS, 'road');
        later(ROAD_COMES_MS, null);
      } else {
        // The second time in a day (an entry deleted and written again): something has to
        // answer the entry.
        if (!landed) feel('saved');
        later(LOOK_MS, null);
      }
    });
    glow.value = withSequence(
      withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) }),
      withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.cubic) })
    );
    // `focused` and `seenAt` are read, not followed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sure, glow]);

  return {
    glow,
    // Stored sooner than its light has landed: the card does not count the entry yet.
    streakWaits: card.waits === 'streak' || count < stored,
    roadWaits: card.waits !== null,
  };
}

/** The value as it stood when the wait began. */
export function useHeld<T>(value: T, waits: boolean): T {
  const [held, setHeld] = useState(value);
  if (!waits && held !== value) setHeld(value);
  return waits ? held : value;
}
