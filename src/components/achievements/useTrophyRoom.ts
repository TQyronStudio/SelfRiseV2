/**
 * The Trophy Room's data (migration E19a): one load for the whole room —
 * unlocked trophies, their unlock dates, the batch progress of the rest
 * (`calculateAllProgressRealTime`, never per card) and the loyalty active days
 * (the same LoyaltyService number the loyalty trophies count). Rules live in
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
import { buildTrophyStates, TrophyState } from '@/src/services/achievements/trophyRoom';
import { addAppEventListener } from '@/src/utils/appEvents';

export type TrophyRoomData =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; trophies: TrophyState[]; activeDays: number };

async function loadRoom(): Promise<{ trophies: TrophyState[]; activeDays: number }> {
  const [user, events, progress, loyalty] = await Promise.all([
    AchievementStorage.getUserAchievements(),
    AchievementStorage.getUnlockEvents(),
    AchievementService.calculateAllProgressRealTime(),
    LoyaltyService.getLoyaltyData().catch(() => null),
  ]);
  return {
    trophies: buildTrophyStates({ unlockedIds: user.unlockedAchievements, unlockEvents: events, progress }),
    activeDays: loyalty?.totalActiveDays ?? 0,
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
