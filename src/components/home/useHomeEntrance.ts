import { useMemo, useState } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import { handover } from '@/src/components/crystal/crystalHandover';
import type { IntroClock, IntroKind } from '@/src/components/ui/introTimeline';
import { useLaunch } from '@/src/components/ui/launchCurtain';

/**
 * How Home enters, decided once, when it first mounts (tabs stay mounted, R-32):
 *  - under a curtain still to play: on the curtain's own clock (E23). A Home first opened
 *    later, after a deep link, must not read a finished one;
 *  - first opened by the end of the intro: it is simply there. The intro's crystal flies into
 *    its card, so the card must stand in its place already when it is asked where it is;
 *  - otherwise it settles in on its own clock.
 */
export function useHomeEntrance(): {
  kind: IntroKind;
  clock: IntroClock | undefined;
} {
  const launch = useLaunch();
  const [first] = useState(() =>
    launch.curtainUp
      ? 'curtain'
      : handover.phase() !== 'free'
        ? 'intro'
        : 'alone'
  );
  const over = useSharedValue(1);
  const there = useMemo<IntroClock>(
    () => ({ t: over, done: true, skip: () => {} }),
    [over]
  );
  if (first === 'intro') return { kind: 'settle', clock: there };
  if (first === 'curtain' && launch.clock)
    return { kind: 'launch', clock: launch.clock };
  return { kind: 'settle', clock: undefined };
}
