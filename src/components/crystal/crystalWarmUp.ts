/**
 * The first frame of the crystal has to compile its programs: a third of a second on the
 * thread that draws the screen, once after every install or update. So everything is drawn
 * once beforehand on a thread of its own, into nothing. The system keeps the result, the
 * screen never waits for it.
 */
import { createWorkletRuntime, scheduleOnRN, scheduleOnRuntime } from 'react-native-worklets';
import { CrystalKit, rehearse } from './crystalPainter';

/** Never wait longer: then the first frame simply costs what it costs. */
const PATIENCE_MS = 4000;

let warm: Promise<void> | null = null;

export function warmUpCrystal(kit: CrystalKit, light: boolean): Promise<void> {
  warm ??= new Promise<void>(resolve => {
    const timer = setTimeout(resolve, PATIENCE_MS);
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    try {
      const runtime = createWorkletRuntime({ name: 'crystal' });
      scheduleOnRuntime(runtime, () => {
        'worklet';
        try {
          rehearse(kit, light);
        } catch {
          // The real drawing has its own way out (FloatingCrystal: the crystal leaves, the page stays).
        }
        scheduleOnRN(done);
      });
    } catch {
      done();
    }
  });
  return warm;
}
