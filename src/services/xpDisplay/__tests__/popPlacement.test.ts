import { POP_EDGE, POP_HALF_WIDTH, POP_LIFT, popPlacement } from '../popPlacement';

describe('popPlacement — the XP note above the finger, whole on screen', () => {
  const W = 430;

  it('sits above the control, not on it', () => {
    expect(popPlacement({ x: 200, y: 500 }, W)).toEqual({ x: 200, y: 500 - POP_LIFT });
  });

  it('moves in from the right edge (the habit check sits there)', () => {
    const p = popPlacement({ x: 400, y: 500 }, W);
    expect(p.x).toBe(W - POP_EDGE - POP_HALF_WIDTH);
    expect(p.x + POP_HALF_WIDTH).toBeLessThanOrEqual(W - POP_EDGE);
  });

  it('moves in from the left edge', () => {
    expect(popPlacement({ x: 10, y: 500 }, W).x).toBe(POP_EDGE + POP_HALF_WIDTH);
  });

  it('never leaves the top of the screen', () => {
    expect(popPlacement({ x: 200, y: 5 }, W).y).toBeGreaterThanOrEqual(POP_EDGE);
  });

  it('a layer narrower than the note keeps it at the left room, not off screen', () => {
    expect(popPlacement({ x: 50, y: 300 }, 80).x).toBe(POP_EDGE + POP_HALF_WIDTH);
  });
});
