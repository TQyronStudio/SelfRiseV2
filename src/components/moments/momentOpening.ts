/**
 * A window of the moment queue that waits for what happens behind it: a goal's bar fills up
 * first, then its window opens over it (technical-guides:Goals.md). It is in the queue all the
 * time, so what comes next (a trophy of the same log) and the held XP wait as for any other.
 */
import { useEffect, useRef, useState } from 'react';

export interface MomentOpening {
  /** Date.now() of its opening. */
  at: number;
  /** Called off meanwhile (Undo): it leaves the queue without ever opening. */
  off: boolean;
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
    const id = setTimeout(
      () => (opening.off ? closeRef.current() : setOpen(true)),
      Math.max(0, opening.at - Date.now())
    );
    return () => clearTimeout(id);
  }, [open, opening]);
  return open;
}
