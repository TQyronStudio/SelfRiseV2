/** The big trophy window keeps its button on the screen (trophyStage.ts). */
import { HEADLINE_OVER, MEDAL, trophyStage } from '../trophyStage';

const SE = { height: 667, top: 20, bottom: 0 };
const PRO_MAX = { height: 956, top: 62, bottom: 34 };
const headlineTop = (medalCy: number) => medalCy - MEDAL / 2 - HEADLINE_OVER;

it('stands a third down the screen while everything fits', () => {
  const big = trophyStage({ ...PRO_MAX, panel: 380 });
  expect(big.medalCy).toBeCloseTo(956 * 0.33);
  expect(big.scrolls).toBe(false);
  // Before the panel is measured nothing moves either.
  expect(trophyStage({ ...SE, panel: 0 }).medalCy).toBeCloseTo(667 * 0.33);
});

it('goes up for a taller panel, and the panel ends on the screen', () => {
  const at = trophyStage({ ...SE, panel: 420 });
  expect(at.medalCy).toBeLessThan(667 * 0.33);
  expect(at.scrolls).toBe(false);
  expect(at.panelTop + 420).toBeLessThanOrEqual(667 - 16);
  expect(headlineTop(at.medalCy)).toBeGreaterThanOrEqual(SE.top);
});

it('never pushes the headline into the clock: from there on the text scrolls', () => {
  const at = trophyStage({ ...SE, panel: 700 });
  expect(headlineTop(at.medalCy)).toBeGreaterThanOrEqual(SE.top);
  expect(at.scrolls).toBe(true);
  expect(at.panelTop + at.panelRoom).toBeLessThanOrEqual(667 - 16);
});
