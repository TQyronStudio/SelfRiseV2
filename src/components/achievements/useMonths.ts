/**
 * The data of the room "Your months": every stored month, and the one whose stone arrives now
 * (monthArrival.ts). Loads again quietly whenever the page comes back into focus.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { MonthlyChallengeService } from '@/src/services/monthlyChallengeService';
import { arrivingMonth, lastArrived } from '@/src/services/monthArrival';
import { monthShelf, type ShelfMonth } from '@/src/services/monthShelf';
import { today } from '@/src/utils/date';

export type MonthsData =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'ready';
      months: ShelfMonth[];
      thisMonth: string;
      arriving: string | null;
    };

export function useMonths(): { data: MonthsData; reload: () => void } {
  const [data, setData] = useState<MonthsData>({ status: 'loading' });
  const seq = useRef(0);

  const load = useCallback(() => {
    const mine = ++seq.current;
    Promise.all([
      MonthlyChallengeService.getMonths(),
      // Not known = nothing arrives: better no light than the same one every time.
      lastArrived().catch(() => '9999-12'),
    ])
      .then(([rows, seen]) => {
        if (mine !== seq.current) return;
        const thisMonth = today().slice(0, 7);
        const months = monthShelf(rows, thisMonth);
        setData({
          status: 'ready',
          months,
          thisMonth,
          arriving: arrivingMonth(months, seen),
        });
      })
      .catch(error => {
        console.error('The months failed to load:', error);
        if (mine !== seq.current) return;
        setData(was => (was.status === 'ready' ? was : { status: 'error' }));
      });
  }, []);

  useFocusEffect(load);
  useEffect(
    () => () => {
      seq.current++; // nothing may land after the page is gone
    },
    []
  );
  return { data, reload: load };
}
