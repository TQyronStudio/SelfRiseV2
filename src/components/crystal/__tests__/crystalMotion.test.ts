/**
 * How the hovering crystal moves (premium-design-plan.md 11.6). The owner's rules are
 * guarded here one by one: the turn never jumps, every tick is equally strong, gold
 * belongs to the finished day only.
 */
import {
  arrange,
  BREATH_S,
  changeStage,
  createMotion,
  CrystalMotion,
  CrystalPose,
  drag,
  GAP_FAR,
  GAP_NEAR,
  GAP_PRESSED,
  GOLD_HIGH,
  GOLD_LOW,
  grab,
  isLively,
  letGo,
  moteAt,
  setDay,
  setStill,
  SPIN,
  step,
  tick,
  unfinish,
} from '../crystalMotion';

const FRAME = 1 / 60;
const crystal = (over: Partial<Parameters<typeof createMotion>[0]> = {}) =>
  createMotion({ stage: 2, size: 1, day: 0, gold: false, still: false, grown: 1, ...over });

/** Plays `seconds` and returns every pose on the way. */
function play(m: CrystalMotion, seconds: number): CrystalPose[] {
  return Array.from({ length: Math.round(seconds / FRAME) }, () => step(m, FRAME));
}
const last = <T>(list: T[]): T => list[list.length - 1]!;

describe('the turn', () => {
  it('keeps one pace; ticks, the finished day and a new chapter never change it', () => {
    const calm = crystal();
    const busy = crystal();
    for (let i = 0; i < 3; i++) {
      tick(busy, i === 2);
      play(calm, 0.8);
      play(busy, 0.8);
    }
    changeStage(busy, 3, 0.88);
    play(calm, 3);
    play(busy, 3);
    expect(busy.angle).toBeCloseTo(calm.angle, 9);
    expect(calm.spin).toBeCloseTo(SPIN, 9);
  });

  it('follows the finger, keeps its speed when let go and eases back', () => {
    const m = crystal();
    const before = m.angle;
    drag(m, 50);
    expect(m.angle).toBe(before); // nobody holds it
    grab(m);
    drag(m, 50);
    expect(m.angle).toBeGreaterThan(before + 0.3);
    const held = m.angle;
    play(m, 0.5);
    expect(m.angle).toBe(held); // held = it waits for the finger
    letGo(m, -100000);
    expect(m.spin).toBeLessThan(-5);
    expect(m.spin).toBeGreaterThan(-8); // never faster than the eye can follow
    play(m, 8);
    expect(m.spin).toBeCloseTo(SPIN, 2);
  });

  it('never jumps when the angle starts again: not the crystal, not the shards that circle slower', () => {
    for (let turn = 1; turn <= 20; turn++) {
      const m = crystal();
      m.angle = turn * 2 * Math.PI - SPIN * FRAME * 0.5;
      const was = m.angle;
      step(m, FRAME);
      for (const share of [1, 0.55]) {
        expect(Math.cos(m.angle * share)).toBeCloseTo(Math.cos(was * share), 2);
        expect(Math.sin(m.angle * share)).toBeCloseTo(Math.sin(was * share), 2);
      }
      if (turn === 20) expect(m.angle).toBeLessThan(0.1);
    }
  });
});

describe('hovering', () => {
  it('stays between the two poles, brightest when they are closest', () => {
    const poses = play(crystal(), BREATH_S);
    const gaps = poses.map(p => p.gap);
    expect(Math.min(...gaps)).toBeCloseTo(GAP_NEAR, 1);
    expect(Math.max(...gaps)).toBeCloseTo(GAP_FAR, 1);
    const nearest = poses.reduce((a, b) => (b.gap < a.gap ? b : a));
    const furthest = poses.reduce((a, b) => (b.gap > a.gap ? b : a));
    expect(nearest.close).toBeGreaterThan(0.98);
    expect(furthest.close).toBeLessThan(0.02);
  });

  it('asks for every frame only while something happens', () => {
    const m = crystal();
    play(m, 1);
    expect(isLively(m)).toBe(false);
    tick(m, false);
    expect(isLively(m)).toBe(true);
    play(m, 5);
    expect(isLively(m)).toBe(false);
    expect(m.dust).toEqual([]);
    expect(m.hits).toEqual([]);
  });
});

describe('a tick', () => {
  it('is equally strong at any point of the breath: pressed to the same gap, then thrown up', () => {
    const throws = [0, 0.7, 1.4, 2.1, 2.8, 3.5].map(wait => {
      const m = crystal();
      const before = last(play(m, 0.5 + wait));
      tick(m, false);
      const gaps = [before, ...play(m, 0.7)].map(p => p.gap);
      return {
        low: Math.min(...gaps),
        jump: Math.max(...gaps.slice(1).map((gap, i) => Math.abs(gap - gaps[i]!))),
        light: m.hits.length,
      };
    });
    for (const t of throws) {
      expect(t.low).toBeCloseTo(GAP_PRESSED, 0);
      expect(t.jump).toBeLessThan(8); // pressed down, not placed there
      expect(t.light).toBe(1);
    }
  });

  it('sends a band of light up and adds the light of the day without turning anything gold', () => {
    const m = crystal();
    setDay(m, 0.25);
    tick(m, false);
    const poses = play(m, 3);
    expect(Math.max(...poses.map(p => p.waveAmount))).toBeGreaterThan(0.5);
    expect(last(poses).waveAmount).toBe(0);
    expect(last(poses).day).toBeCloseTo(0.25, 3);
    expect(poses.every(p => p.goldY === GOLD_LOW && p.goldAmount === 0)).toBe(true);
  });

  it('throws dust that is gone again', () => {
    const m = crystal();
    tick(m, true);
    play(m, 0.5);
    expect(m.dust.length).toBeGreaterThan(20);
    expect(m.dust.some(d => (moteAt(d)?.alpha ?? 0) > 0)).toBe(true);
    play(m, 4);
    expect(m.dust).toEqual([]);
  });
});

describe('the finished day', () => {
  it('turns the ice to gold from the ground up, only after the press', () => {
    const m = crystal({ day: 0.75 });
    setDay(m, 1);
    tick(m, true);
    step(m, FRAME);
    expect(m.gold).toBe(false);
    const edge = play(m, 1.2).map(p => p.goldY);
    edge.forEach((y, i) => expect(y).toBeGreaterThanOrEqual(i ? edge[i - 1]! : GOLD_LOW));
    expect(last(edge)).toBe(GOLD_HIGH);
    expect(m.gold).toBe(true);
  });

  it('stays gold when the next tick comes before the press is over', () => {
    const m = crystal();
    tick(m, true);
    step(m, FRAME);
    tick(m, false);
    play(m, 2);
    expect(m.gold).toBe(true);
  });

  it('gives the gold back when it is opened again, also in the middle of the press', () => {
    const m = crystal({ gold: true, day: 1 });
    unfinish(m);
    const edge = play(m, 1).map(p => p.goldY);
    edge.forEach((y, i) => expect(y).toBeLessThanOrEqual(i ? edge[i - 1]! : GOLD_HIGH));
    expect(last(edge)).toBe(GOLD_LOW);

    const quick = crystal();
    tick(quick, true);
    step(quick, FRAME);
    unfinish(quick);
    play(quick, 2);
    expect(quick.gold).toBe(false);
  });
});

describe('a new chapter', () => {
  it('grows the new crystal out of the old one and leaves only the new one', () => {
    const m = crystal({ stage: 0 });
    changeStage(m, 1, 0.88);
    const poses = play(m, 2.2);
    expect(poses[0]!.list.map(c => c.stage).sort()).toEqual([0, 1]);
    // There is always a crystal: one goes while the other comes.
    expect(Math.min(...poses.map(p => Math.max(...p.list.map(c => c.grow))))).toBeGreaterThan(0.1);
    // The larger one stands in front (is drawn last).
    for (const p of poses) if (p.list.length === 2) expect(p.list[1]!.grow).toBeGreaterThanOrEqual(p.list[0]!.grow);
    expect(last(poses).list).toEqual([{ stage: 1, grow: 1 }]);
    expect(last(poses).size).toBeCloseTo(0.88, 6);
  });

  it('does not lose the gold when the same action finished the day', () => {
    const m = crystal({ stage: 0 });
    tick(m, true);
    changeStage(m, 1, 0.88);
    play(m, 3);
    expect(m.stage).toBe(1);
    expect(m.gold).toBe(true);
  });

  it('a level inside the same chapter only grows it', () => {
    const m = crystal({ stage: 1, size: 0.9 });
    changeStage(m, 1, 0.95);
    expect(m.morph).toBeNull();
    expect(last(play(m, 4)).size).toBeCloseTo(0.95, 3);
  });
});

describe('the page still arriving', () => {
  it('is simply so before the crystal has grown: no tick, no wave', () => {
    const m = crystal({ grown: 0, stage: 0 });
    arrange(m, { stage: 4, size: 0.93, day: 1, gold: true });
    const pose = step(m, 0);
    expect(pose).toMatchObject({ day: 1, size: 0.93, goldY: GOLD_HIGH, surge: 0, waveAmount: 0 });
    expect(pose.list).toEqual([{ stage: 4, grow: 0 }]);
  });

  it('gets there on its own while it is growing', () => {
    const m = crystal({ grown: 0.4 });
    arrange(m, { stage: 2, size: 1, day: 0.5, gold: false });
    expect(step(m, FRAME).day).toBeLessThan(0.1);
    const poses = play(m, 3);
    expect(last(poses).day).toBeCloseTo(0.5, 3);
    expect(Math.max(...poses.map(p => p.surge))).toBe(0);
  });
});

describe('reduced motion', () => {
  it('holds still and changes only its state', () => {
    const m = crystal({ still: true });
    const before = step(m, FRAME);
    expect(last(play(m, 5))).toEqual(before);
    grab(m);
    drag(m, 80);
    tick(m, true);
    changeStage(m, 3, 0.9);
    expect(m).toMatchObject({ held: false, press: null, morph: null, stage: 3, gold: true });
    expect(m.dust).toEqual([]);
    expect(m.angle).toBe(before.angle);
  });

  it('switched on in the middle of a celebration puts everything where it was going', () => {
    const m = crystal();
    setDay(m, 1);
    tick(m, true);
    changeStage(m, 3, 0.9);
    play(m, 0.2);
    setStill(m, true);
    expect(m).toMatchObject({ stage: 3, size: 0.9, day: 1, gold: true, front: 1, morph: null, press: null });
    expect(isLively(m)).toBe(false);
    setStill(m, false);
    expect(m.spin).toBeCloseTo(SPIN, 9);
  });
});
