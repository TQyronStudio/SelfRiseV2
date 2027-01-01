/**
 * The light of a new entry (technical-guides:My-Journal.md): it leaves the writing sheet from
 * its Add button while the sheet goes down, and flies to the entry's place in the day — one of
 * the three segments, from the fourth entry on a point of the bonus road.
 *
 * Everything that belongs to the entry answers when the light is there: the count and the
 * segment (entryLights), the touch, the sunrise of the third entry; the ⭐ 🔥 👑 window once the
 * star it lit has been seen (`entryLights.seenAt`). No light — reduced motion, the card
 * scrolled away — and nothing waits.
 */
import { RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { Animated, type View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import type { Point } from '@/src/components/home/habitLights';
import { ROAD_LAST } from '@/src/screens/journal/journalDayLogic';
import { JOURNAL_DAILY_GOAL } from '@/src/utils/journalXp';
import { createEntryLights, EntryLights } from './entryLights';

/** Into a segment it swings from the left and a little below: it goes on through it. */
const SWING = { x: 56, y: 22 };

/** Where each place of the day is drawn (TodayCard keeps it). */
export type DaySpots = RefObject<Map<number, View | null>>;

export function useEntryLight(
  /** The view the lights are drawn in. */
  screen: RefObject<View | null>,
  /** What is visible of the day: under the top row, over the tab bar. */
  page: RefObject<View | null>,
  /** The day on the card. A new one has nothing to do with the last light. */
  day: string,
  /** The colour of the bonus road: a light turns to it as it comes to its point. */
  roadColor: string
): {
  entryLights: EntryLights;
  spots: DaySpots;
  /** The entry of this place in the day leaves `from` (a point of the window). */
  send: (place: number, color: string, from: Point) => void;
  /** Runs once no light is in the air. */
  whenThere: (run: () => void) => void;
} {
  const [entryLights] = useState(createEntryLights);
  // At midnight as well: an entry sent yesterday and stored today would keep yesterday's count.
  useEffect(() => () => entryLights.clear(), [entryLights, day]);
  const spots = useRef(new Map<number, View | null>());
  const still = useReducedMotion();

  const send = useCallback(
    (place: number, color: string, from: Point) => {
      const spot = spots.current.get(Math.min(place, ROAD_LAST));
      if (still || !spot) return;
      screen.current?.measureInWindow((sx, sy) =>
        page.current?.measureInWindow((_px, py, _pw, ph) =>
          spot.measureInWindow((x, y, _w, h) => {
            // Scrolled away: nobody would see where it goes.
            if (y < py || y + h > py + ph) return;
            // The left end of a segment (it fills up from there), the middle of a point.
            const to = { x: x - sx + h / 2, y: y - sy + h / 2 };
            entryLights.launch(place, {
              color,
              from: { x: from.x - sx, y: from.y - sy },
              to,
              clock: new Animated.Value(0),
              ...(place > JOURNAL_DAILY_GOAL
                ? { turns: roadColor }
                : { into: { x: to.x - SWING.x, y: to.y + SWING.y } }),
            });
          })
        )
      );
    },
    [still, entryLights, screen, page, roadColor]
  );

  const whenThere = useCallback(
    (run: () => void) => {
      if (!entryLights.flying()) {
        run();
        return;
      }
      const stop = entryLights.subscribe(() => {
        if (entryLights.flying()) return;
        stop();
        run();
      });
    },
    [entryLights]
  );

  return { entryLights, spots, send, whenThere };
}
