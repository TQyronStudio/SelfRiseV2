/**
 * The turn of a quiet note (LevelBadgeLayer): it slides out of the badge where the LEVEL UP tag does,
 * and lies over it. One thing at a time, as with the windows (useWindowTurn): the XP of a closed
 * window reach the badge, the tag is read and gone, then the note. A level reached while the
 * note is out has its tag after it (XpDisplay, tellLevel), hence `out`.
 */
import { type RefObject, useEffect, useState } from 'react';

export function useNoteTurn(
  /** The note at the head; null = none to show now. */
  id: number | null,
  /** How long the badge is still busy, in ms. */
  busy: () => number,
  /** A note is on the screen; the one who ends it says so, too. */
  out: RefObject<boolean>
): boolean {
  const [turn, setTurn] = useState<number | null>(null);
  const comes = id !== null && turn === id;

  useEffect(() => {
    // Covered: when it is back, it asks again.
    if (id === null) setTurn(null);
    if (id === null || comes) return undefined;
    let here = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ask = () => {
      if (!here) return;
      const left = busy();
      if (left > 0) {
        timer = setTimeout(ask, left);
        return;
      }
      out.current = true;
      setTurn(id);
    };
    // The window before it has closed in this very pass; the XP layer lets go of its XP at the end.
    void Promise.resolve().then(ask);
    return () => {
      here = false;
      clearTimeout(timer);
    };
  }, [id, comes, busy, out]);

  useEffect(
    () => () => {
      out.current = false;
    },
    [id, out]
  );

  return comes;
}
