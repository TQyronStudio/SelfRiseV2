/**
 * A window of the moment queue that waits for what happens behind it: a goal's bar fills up
 * first, then its window opens over it (technical-guides:Goals.md). It is in the queue all the
 * time, so what comes next (a trophy of the same log) and the held XP wait as for any other.
 */
import { useEffect, useRef, useState } from 'react';

export interface MomentOpening {
  /** Date.now() of its opening. */
  at: number;
  /**
   * Called off meanwhile (Undo): once what it is about has really been taken back (true), it
   * leaves the queue without ever opening. Not sooner: its XP are held as long as it is in the
   * queue, and would set off just before they are taken back. False = it still holds, or the
   * Undo failed: the window opens after all.
   */
  off: Promise<boolean> | null;
}

/** False while the window still waits. */
export function useOpened(
  opening: MomentOpening | undefined,
  onClose: () => void
): boolean {
  const [open, setOpen] = useState(
    () => !opening || (!opening.off && Date.now() >= opening.at)
  );
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (open || !opening) return undefined;
    let here = true;
    const id = setTimeout(
      () => {
        if (!opening.off) {
          setOpen(true);
          return;
        }
        void opening.off.then(takenBack => {
          if (!here) return;
          if (takenBack) closeRef.current();
          else setOpen(true);
        });
      },
      Math.max(0, opening.at - Date.now())
    );
    return () => {
      here = false;
      clearTimeout(id);
    };
  }, [open, opening]);
  return open;
}
