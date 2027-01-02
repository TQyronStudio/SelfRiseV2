/**
 * How the hovering crystal moves (premium-design-plan.md 11.6). The owner's rules are
 * guarded here one by one: the turn never jumps, every tick is equally strong, gold
 * belongs to the finished day only.
 */
import {
  light,
  push,
  arrange,
  BREATH_S,
  changeStage,
  createMotion,
  CrystalMotion,
  CrystalPose,
  drag,
  follow,
  GAP_FAR,
  GAP_NEAR,
  GAP_PRESSED,
  gild,
  GOLD_HIGH,
  GOLD_LOW,
  grab,
  isLively,
  letGo,
  levelUp,
  moteAt,
  setDay,
  setStill,
  setUnlit,
  SPIN,
  step,
  tick,
  twinOf,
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

  it.each([0.1, 0.3, 0.5, 0.6, 1, 1.5])(
    'another chapter asked for after %s s follows without a cut, and only the last one stays',
    after => {
      const m = crystal();
      changeStage(m, 2, 1);
      let was = play(m, after).at(-1)!;
      changeStage(m, 5, 1);
      changeStage(m, 4, 1);
      const grows = (p: CrystalPose, stage: number) =>
        Math.max(0, ...p.list.filter(one => one.stage === stage).map(one => one.grow));
      for (const p of play(m, 5)) {
        for (const stage of [1, 2, 3, 4]) expect(Math.abs(grows(p, stage) - grows(was, stage))).toBeLessThan(0.12);
        expect(grows(p, 5)).toBe(0);
        expect(was.blaze - p.blaze).toBeLessThan(0.12);
        was = p;
      }
      expect(was.list).toEqual([{ stage: 4, grow: 1 }]);
      expect(m.morph).toBeNull();
      expect(m.next).toBeNull();
    }
  );

  it('a level inside the same chapter only grows it', () => {
    const m = crystal({ stage: 1, size: 0.9 });
    changeStage(m, 1, 0.95);
    expect(m.morph).toBeNull();
    expect(last(play(m, 4)).size).toBeCloseTo(0.95, 3);
  });
});

describe('a new level', () => {
  /** How far it turned in `seconds`, wrap or not. */
  const turned = (m: CrystalMotion, seconds: number) => {
    let sum = 0;
    let at = m.angle;
    for (let i = 0; i < Math.round(seconds / FRAME); i++) {
      step(m, FRAME);
      sum += m.angle >= at ? m.angle - at : m.angle - at + 40 * Math.PI;
      at = m.angle;
    }
    return sum;
  };

  it('turns the crystal once more than it would turn anyway', () => {
    const calm = turned(crystal(), 8);
    const m = crystal();
    levelUp(m, 0);
    expect(Math.abs(turned(m, 8) - calm - 2 * Math.PI)).toBeLessThan(0.15);
    expect(m.spin).toBeCloseTo(SPIN, 2);
    expect(m.raise).toBeNull();
  });

  it('presses it down, heats it up and throws it, without a jump', () => {
    const m = crystal();
    play(m, 1);
    levelUp(m, 0);
    const poses = play(m, 2);
    expect(Math.min(...poses.map(p => p.gap))).toBeCloseTo(GAP_PRESSED, 0);
    expect(Math.max(...poses.map(p => p.blaze))).toBeGreaterThan(0.6);
    expect(Math.max(...poses.map(p => p.blaze))).toBeLessThan(1);
    expect(m.dust.length + poses.filter(p => p.surge > 0.5).length).toBeGreaterThan(0);
    poses.slice(1).forEach((p, i) => expect(Math.abs(p.gap - poses[i]!.gap)).toBeLessThan(2.2));
  });

  it('starts from where a check has just thrown the crystal', () => {
    for (const after of [0.15, 0.3, 0.5, 0.7]) {
      const m = crystal();
      tick(m, false);
      const before = play(m, after).at(-1)!;
      levelUp(m, 0);
      const poses = [before, ...play(m, 0.4)];
      poses.slice(1).forEach((p, i) => expect(Math.abs(p.gap - poses[i]!.gap)).toBeLessThan(2.2));
    }
  });

  it('comes after the gold of the day the same check finished', () => {
    const m = crystal({ day: 0.5 });
    setDay(m, 1);
    tick(m, true);
    levelUp(m, 1.1);
    const poses = play(m, 0.9);
    expect(m.gold).toBe(true);
    expect(Math.max(...poses.map(p => p.blaze))).toBe(0);
    expect(m.front).toBe(1);
    expect(Math.max(...play(m, 1).map(p => p.blaze))).toBeGreaterThan(0.6);
  });

  it('several levels at once are one moment, and a new chapter takes it in', () => {
    const m = crystal();
    levelUp(m, 0);
    const first = m.raise;
    levelUp(m, 0);
    expect(m.raise).toBe(first);
    changeStage(m, 3, 0.9);
    expect(m.raise).toBeNull();
    levelUp(m, 0);
    expect(m.raise).toBeNull();
  });

  it('a check during the charge is not lost', () => {
    const m = crystal();
    levelUp(m, 0);
    play(m, 0.2);
    tick(m, true);
    play(m, 2);
    expect(m.gold).toBe(true);
    expect(m.press).toBeNull();
  });

  it('asked for while the crystal is still growing, it comes when it has grown', () => {
    const m = crystal({ grown: 0.8 });
    levelUp(m, 0, true);
    arrange(m, { stage: 2, size: 1, day: 0.5, gold: false }); // the day has come, too
    expect(Math.max(...play(m, 1).map(p => p.blaze))).toBe(0);
    m.grown = 1;
    expect(Math.max(...play(m, 1).map(p => p.blaze))).toBeGreaterThan(0.97);
  });

  it('leaves the turn to a finger that holds it, and nothing moves with reduced motion', () => {
    const m = crystal();
    grab(m);
    levelUp(m, 0);
    play(m, 1);
    expect(m.angle).toBeCloseTo(0.5, 9);
    const still = crystal({ still: true });
    levelUp(still, 0);
    expect(still.raise).toBeNull();
  });
});

describe('a level flares less than the birth of a crystal', () => {
  const brightest = (grand?: boolean) => {
    const m = crystal();
    levelUp(m, 0, grand);
    return Math.max(...play(m, 2).map(p => p.blaze));
  };
  it('because the birth happens only a few times in an account', () => {
    expect(brightest()).toBeCloseTo(0.72, 1);
    expect(brightest(true)).toBeGreaterThan(0.97);
  });
});

describe('a chapter only looked at', () => {
  it('is there soon and without a celebration', () => {
    const m = crystal({ day: 0.8 });
    changeStage(m, 3, 1, true);
    const poses = play(m, 0.75);
    expect(last(poses).list).toEqual([{ stage: 3, grow: 1 }]);
    expect(m.dust).toEqual([]);
    expect(Math.max(...poses.map(p => p.blaze))).toBeLessThan(0.35);
    expect(Math.max(...poses.map(p => p.surge))).toBeLessThan(0.9);
    expect(poses.every(p => p.waveAmount === 0)).toBe(true);
  });

  it('flares no less when a real chapter comes', () => {
    const m = crystal();
    changeStage(m, 3, 1);
    expect(Math.max(...play(m, 2).map(p => p.blaze))).toBeGreaterThan(0.97);
    expect(m.dust.length).toBeGreaterThan(0);
  });

  it('gets its gold back without a tick, at the user\'s own crystal', () => {
    const m = crystal({ stage: 3 });
    changeStage(m, 2, 1, true);
    gild(m);
    const poses = play(m, 1);
    expect(m).toMatchObject({ gold: true, front: 1, press: null });
    expect(m.dust).toEqual([]);
    // It climbs, it is not simply there.
    expect(poses.some(p => p.goldY > 20 && p.goldY < 120)).toBe(true);
  });

  it('tapped while the crystal is only half grown, the half goes and the other one comes', () => {
    const m = crystal({ grown: 0.5 });
    arrange(m, { stage: 4, size: 1, day: 0, gold: false });
    const poses = play(m, 1.2);
    const first = poses[0]!.list.find(one => one.stage === 2)!;
    expect(first.grow).toBeGreaterThan(0.45);
    expect(first.grow).toBeLessThan(0.55);
    // Never nothing on the stage, and never a jump.
    poses.slice(1).forEach((p, i) => {
      for (const stage of [2, 4]) {
        const grow = (pose: CrystalPose) => pose.list.find(one => one.stage === stage)?.grow ?? 0;
        expect(Math.abs(grow(p) - grow(poses[i]!))).toBeLessThan(0.12);
      }
    });
    expect(last(poses).list).toEqual([{ stage: 4, grow: 1 }]);
  });
});

describe('a chapter still ahead', () => {
  it('has no light of its own: nothing glows, nothing glints, and it all comes back', () => {
    const m = crystal({ day: 1 });
    setUnlit(m, true);
    levelUp(m, 0, true);
    const dark = play(m, 1.5);
    expect(last(dark)).toMatchObject({ unlit: 1, glint: 0, blaze: 0 });
    // It goes, it does not go out.
    expect(dark[0]!.unlit).toBeGreaterThan(0);
    expect(dark[0]!.unlit).toBeLessThan(0.3);
    setUnlit(m, false);
    expect(last(play(m, 1.5))).toMatchObject({ unlit: 0, glint: 1 });
  });

  it('is simply so when the page opens with it, and with reduced motion', () => {
    expect(step(crystal({ unlit: true }), FRAME).unlit).toBe(1);
    const page = crystal({ grown: 0 });
    arrange(page, { stage: 3, size: 1, day: 0.6, gold: false, unlit: true });
    expect(step(page, FRAME).unlit).toBe(1);
    const still = crystal();
    setUnlit(still, true);
    setStill(still, true);
    expect(still.unlit).toBe(1);
  });
});

it('whatever lit it, the glow never goes out at once', () => {
  const m = crystal();
  levelUp(m, 0);
  let was = 0;
  const steady = (seconds: number) => {
    for (const { blaze } of play(m, seconds)) {
      expect(was - blaze).toBeLessThan(0.05);
      was = blaze;
    }
  };
  steady(0.55); // at its brightest
  changeStage(m, 3, 1, true);
  steady(0.4);
  changeStage(m, 4, 1);
  steady(3);
  expect(was).toBeLessThan(0.02);
});

describe('two crystals that are one', () => {
  it('the second stands exactly where the first one is', () => {
    const first = crystal({ day: 0.9 });
    levelUp(first, 0);
    play(first, 0.7); // turning, high up
    const second = crystal({ day: 0 });
    play(second, 1.3);
    setDay(second, 1); // Home knows that the day is finished; it shows that later
    follow(second, twinOf(first));
    const [a, b] = [step(first, FRAME), step(second, FRAME)];
    for (const what of ['angle', 'gap', 'phase'] as const) expect(b[what]).toBeCloseTo(a[what], 6);
    expect(Math.abs(b.day - a.day)).toBeLessThan(0.01);
    // And it goes on the same way by itself.
    expect(last(play(second, 1)).angle).toBeCloseTo(last(play(first, 1)).angle, 6);
    expect(second.lift).toBeCloseTo(first.lift, 6);
  });

  it('what the second one saved up while it rested is never played', () => {
    const first = crystal();
    const second = crystal({ stage: 1 });
    tick(second, false); // the first tick, on another page
    changeStage(second, 2, 1);
    levelUp(second, 0);
    for (let i = 0; i < 30; i++) {
      step(first, FRAME);
      follow(second, twinOf(first));
      const pose = step(second, FRAME);
      expect(pose).toMatchObject({ surge: 0, blaze: 0, waveAmount: 0, list: [{ stage: 2, grow: 1 }] });
    }
    expect(second).toMatchObject({ press: null, morph: null, raise: null, dust: [] });
    expect(Math.abs(second.lift)).toBeLessThan(0.01);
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

describe('a crystal that grows by what arrives in it', () => {
  const seed = () =>
    createMotion({ stage: 2, size: 1, day: 0.1, gold: false, still: false, grown: 0 });
  const after = (m: ReturnType<typeof seed>, goal: number, seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) push(m, goal, 1 / 60);
    return m.grown;
  };

  it('grows only as far as it was given, and waits there', () => {
    const m = seed();
    expect(after(m, 0.2, 1)).toBeCloseTo(0.2, 6);
    expect(after(m, 0.2, 3)).toBeCloseTo(0.2, 6);
  });

  it('is whole soon after the last one, whatever the number of stars', () => {
    const m = seed();
    after(m, 0.2, 1);
    // One star has to push it all out before the flare (MONTH_PACE.rest).
    expect(after(m, 1, 0.3)).toBeLessThan(1);
    expect(after(m, 1, 0.35)).toBe(1);
  });

  it('shines at once when something arrives, and draws its light in within a breath', () => {
    const m = seed();
    light(m, 0.9);
    expect(m.day).toBe(0.9);
    light(m, 0.2);
    expect(m.day).toBe(0.9);
    for (let t = 0; t < 0.46; t += 1 / 60) step(m, 1 / 60);
    expect(m.day).toBeLessThan(0.25);
  });

  it('never goes back', () => {
    const m = seed();
    after(m, 0.6, 2);
    expect(after(m, 0.3, 1)).toBeCloseTo(0.6, 6);
  });
});
