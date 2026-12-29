/**
 * The Trophy Room's data (migration E19a): one load for the whole room —
 * unlocked trophies, their unlock dates, the batch progress of the rest
 * (`calculateAllProgressRealTime`, never per card) and the loyalty active days
 * (the same LoyaltyService number the loyalty trophies count) and the months
 * with a challenge (monthShelf.ts). Rules live in
 * src/services/achievements/trophyRoom.ts.
 *
 * Reloads quietly when the room comes back into focus and when a trophy is
 * unlocked while it is open; the first load shows the loading state, a failed
 * first load the error state (a failed reload keeps what is on screen).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { AchievementStorage } from '@/src/services/achievementStorage';
import { AchievementService } from '@/src/services/achievementService';
import { LoyaltyService } from '@/src/services/loyaltyService';
import { buildTrophyStates, dueForUnlock, TrophyState } from '@/src/services/achievements/trophyRoom';
import { MonthlyChallengeService } from '@/src/services/monthlyChallengeService';
import { monthShelf, ShelfMonth } from '@/src/services/monthShelf';
import { addAppEventListener } from '@/src/utils/appEvents';
import { today } from '@/src/utils/date';

interface Room {
  trophies: TrophyState[];
  activeDays: number;
  months: ShelfMonth[];
}

export type TrophyRoomData = { status: 'loading' } | { status: 'error' } | ({ status: 'ready' } & Room);

async function loadRoom(): Promise<Room> {
  const [user, events, progress, loyalty, months] = await Promise.all([
    AchievementStorage.getUserAchievements(),
    AchievementStorage.getUnlockEvents(),
    AchievementService.calculateAllProgressRealTime(),
    LoyaltyService.getLoyaltyData().catch(() => null),
    // The room is about trophies: it opens without the months rather than not at all.
    MonthlyChallengeService.getMonths().catch(error => {
      console.error('The months of the trophy room failed to load:', error);
      return [];
    }),
  ]);
  const trophies = buildTrophyStates({ unlockedIds: user.unlockedAchievements, unlockEvents: events, progress });
  // A met-but-locked trophy is unlocked here (its usual moment plays); the
  // 'achievementUnlocked' event then reloads the room. Only those ids are checked,
  // and only when there are any — a condition that is not truly met just stays.
  const due = dueForUnlock(trophies);
  if (due.length > 0) {
    void AchievementService.runBatchAchievementCheck({ achievementIds: due, forceUpdate: true }).catch(
      error => console.warn('Trophy room unlock check failed:', error)
    );
  }
  return {
    trophies,
    activeDays: loyalty?.totalActiveDays ?? 0,
    months: monthShelf(months, today().slice(0, 7)),
  };
}

export function useTrophyRoom(): { data: TrophyRoomData; reload: () => void } {
  const [data, setData] = useState<TrophyRoomData>({ status: 'loading' });
  const seq = useRef(0);
  const shown = useRef(false);

  const load = useCallback(() => {
    const mine = ++seq.current;
    if (!shown.current) setData({ status: 'loading' });
    loadRoom()
      .then(room => {
        if (mine !== seq.current) return; // a newer load is on its way
        shown.current = true;
        setData({ status: 'ready', ...room });
      })
      .catch(error => {
        console.error('Trophy room load failed:', error);
        if (mine !== seq.current || shown.current) return;
        setData({ status: 'error' });
      });
  }, []);

  // First load and every return to the room.
  useFocusEffect(load);

  useEffect(() => {
    const sub = addAppEventListener('achievementUnlocked', () => load());
    return () => {
      sub.remove();
      seq.current++; // nothing may land after the room is gone
    };
  }, [load]);

  return { data, reload: load };
}
