/**
 * The ring and the sparks of a stone's birth (stoneBurst.ts): nothing before the flash, all
 * around the stone, and nothing left on the screen when the clock stops.
 */
import {
  BURST_MS,
  flashAt,
  makeSparks,
  ringAt,
  RING_MS,
  sparkAt,
} from '../stoneBurst';

const sparks = makeSparks(200);
const lit = (ms: number) =>
  sparks.map(spark => sparkAt(spark, ms)).filter(now => now !== null);

it('shows nothing before the flash and leaves nothing behind', () => {
  for (const ms of [0, BURST_MS]) {
    expect(lit(ms)).toEqual([]);
    expect(ringAt(ms)).toBeNull();
    expect(flashAt(ms)).toBe(0);
  }
  expect(RING_MS).toBeLessThan(BURST_MS);
});

it('throws the sparks to every side, the fast ones over half of the screen', () => {
  const now = lit(900);
  expect(now.length).toBeGreaterThan(70);
  for (const [x, y] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ] as const)
    expect(now.filter(s => s.x * x > 0 && s.y * y > 0).length).toBeGreaterThan(
      8
    );
  const far = Math.max(...now.map(s => Math.hypot(s.x, s.y)));
  expect(far).toBeGreaterThan(190);
  expect(far).toBeLessThan(330);
});

it('slows them down and lets them fall', () => {
  const side = { ...sparks[1]!, angle: 0, late: 0, life: 3000 };
  const at = (ms: number) => sparkAt(side, ms)!;
  expect(at(400).x - at(200).x).toBeLessThan(at(200).x);
  expect(at(1600).y).toBeGreaterThan(at(400).y);
  expect(at(1600).light).toBeLessThan(at(400).light);
});

it('is one flash, and the ring only grows and fades', () => {
  const flash = Array.from({ length: 80 }, (_, i) => flashAt(i * 10));
  const top = flash.indexOf(Math.max(...flash));
  expect(top * 10).toBeLessThan(100);
  for (let i = top + 1; i < flash.length; i++)
    expect(flash[i]).toBeLessThanOrEqual(flash[i - 1]!);
  expect(ringAt(20)!.light).toBeLessThan(0.2);
  for (let ms = 20; ms < RING_MS; ms += 20) {
    const [was, now] = [ringAt(ms - 10)!, ringAt(ms)!];
    expect(now.way).toBeGreaterThan(was.way);
    // It comes out of the flash, and from then on it only fades.
    if (ms > 200) expect(now.light).toBeLessThan(was.light);
  }
});
