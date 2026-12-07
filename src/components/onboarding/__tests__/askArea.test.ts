/**
 * Step 4 — the habit to tick must never hide under the ask card.
 *
 * Found on the simulator (E21c): on a restart from Settings the new habit is
 * appended after the old ones, and its row sat under the card — the tap hit an
 * older habit instead. The list scrolls by askRevealScroll; these pin its sums.
 * Window coordinates: the card's top at 600, the safe area's top at 50.
 */
import { ASK_REVEAL_GAP, askRevealScroll } from '../askArea';

const ASK_TOP = 600;
const VIEW_TOP = 50;

describe('askRevealScroll — the habit row stays above the ask card', () => {
  it('a row already in the free space does not move', () => {
    expect(askRevealScroll(200, 120, ASK_TOP, VIEW_TOP)).toBe(0);
  });

  it('a row under the card scrolls up just enough, with air below it', () => {
    // 520 + 120 = 640 → must end at 600 - 16 = 584.
    const delta = askRevealScroll(520, 120, ASK_TOP, VIEW_TOP);
    expect(delta).toBe(640 + ASK_REVEAL_GAP - ASK_TOP);
    expect(520 - delta + 120).toBe(ASK_TOP - ASK_REVEAL_GAP);
  });

  it('a row far down the list (restart: the new habit is last) comes into view', () => {
    const delta = askRevealScroll(1400, 120, ASK_TOP, VIEW_TOP);
    const top = 1400 - delta;
    expect(top).toBeGreaterThanOrEqual(VIEW_TOP + ASK_REVEAL_GAP);
    expect(top + 120).toBeLessThanOrEqual(ASK_TOP - ASK_REVEAL_GAP);
  });

  it('a row scrolled away above the screen comes back down', () => {
    const delta = askRevealScroll(-300, 120, ASK_TOP, VIEW_TOP);
    expect(delta).toBeLessThan(0);
    expect(-300 - delta).toBe(VIEW_TOP + ASK_REVEAL_GAP);
  });

  it('a row taller than the free space shows its top (the check sits there)', () => {
    const delta = askRevealScroll(700, 900, ASK_TOP, VIEW_TOP);
    expect(700 - delta).toBe(VIEW_TOP + ASK_REVEAL_GAP);
  });
});
