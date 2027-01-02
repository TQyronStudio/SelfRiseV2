/**
 * iOS 26 takes a drag to the right anywhere on a pushed page as "back". Where a crystal turns
 * under the finger, turning it closed the whole page (the Trophy Room and the levels page,
 * found 2026-12-28), so there "back" may only start at the left edge.
 */
import * as fs from 'fs';
import * as path from 'path';

const LAYOUT = fs.readFileSync(path.join(process.cwd(), 'app/_layout.tsx'), 'utf8');

/** The pushed pages with a crystal under the finger. */
const TURNING = ['achievements', 'months', 'levels-overview'];

/** The pages of the list whose "back" would still start anywhere. */
const backFromAnywhere = (layout: string) =>
  TURNING.filter(page => {
    const line = layout.split('\n').find(l => l.includes(`<Stack.Screen name="${page}"`));
    return !line || !line.includes('...BACK_FROM_EDGE');
  });

describe('back on the pages where a crystal turns', () => {
  it('starts at the left edge only', () => {
    expect(backFromAnywhere(LAYOUT)).toEqual([]);
  });

  it('keeps a zone at the edge: never none, never half of the page', () => {
    const end = Number(/BACK_FROM_EDGE = \{ gestureResponseDistance: \{ end: (\d+) \} \}/.exec(LAYOUT)?.[1]);
    expect(end).toBeGreaterThanOrEqual(30);
    expect(end).toBeLessThanOrEqual(60);
  });

  it('would be noticed if a page lost it', () => {
    expect(backFromAnywhere(LAYOUT.split(', ...BACK_FROM_EDGE').join(''))).toEqual(TURNING);
  });
});
