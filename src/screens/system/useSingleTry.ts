/**
 * One try at a time (E22c, the database error screen): `trying` is true from the
 * press until the try is over — success or failure — and a press during a try
 * starts nothing. The screen shows "Trying again…" meanwhile and stays up.
 */
import { useCallback, useRef, useState } from 'react';

export function useSingleTry(attempt: () => Promise<void>, onStart?: () => void) {
  const [trying, setTrying] = useState(false);
  // A ref, not the state: two presses in one frame both see `trying === false`.
  const busy = useRef(false);
  const run = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setTrying(true);
    onStart?.();
    try {
      await attempt();
    } catch {
      // The caller reports its own failure; the button simply comes back.
    } finally {
      busy.current = false;
      setTrying(false);
    }
  }, [attempt, onStart]);
  return { trying, run };
}
