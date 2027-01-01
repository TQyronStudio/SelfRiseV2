/** The light from a tile to the crystal (technical-guides:Home.md, rule 8). */
import { createHabitLights, FADE_MS, FLIGHT_MS, type HabitLights, lightPath, LINGERS_MS, PATIENCE_MS } from '../habitLights';

const way = { from: { x: 60, y: 700 }, to: { x: 200, y: 400 }, color: '#123456' };

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('its way', () => {
  it('starts in the tile, ends in the crystal and only climbs', () => {
    const { at, x, y } = lightPath(way.from, way.to, 0);
    expect([at[0], x[0], y[0]]).toEqual([0, 60, 700]);
    expect(at.at(-1)).toBe(1);
    expect(x.at(-1)).toBeCloseTo(200);
    expect(y.at(-1)).toBeCloseTo(400);
    for (let i = 1; i < y.length; i++) expect(y[i]!).toBeLessThan(y[i - 1]!);
  });

  it('speeds up towards the crystal', () => {
    const { x, y } = lightPath(way.from, way.to, 0);
    const piece = (i: number) => Math.hypot(x[i]! - x[i - 1]!, y[i]! - y[i - 1]!);
    expect(piece(x.length - 1)).toBeGreaterThan(piece(1) * 2);
  });

  it('swings into a bar in its direction, and does not run past its beginning', () => {
    const [from, to] = [{ x: 307, y: 367 }, { x: 45, y: 325 }];
    const { x, y } = lightPath(from, to, 0, { x: to.x - 56, y: to.y + 22 });
    expect([x[0], y[0]]).toEqual([307, 367]);
    expect(x.at(-1)).toBeCloseTo(45);
    expect(y.at(-1)).toBeCloseTo(325);
    // The last piece: to the right and up. Without it the light came from the right and turned.
    expect(x.at(-1)! - x.at(-2)!).toBeGreaterThan(0);
    expect(y.at(-1)! - y.at(-2)!).toBeLessThan(0);
    const plain = lightPath(from, to, 0).x;
    expect(plain.at(-1)! - plain.at(-2)!).toBeLessThan(0);
    // It never leaves the screen on its left.
    expect(Math.min(...x)).toBeGreaterThan(25);
  });

  it('leaves outwards; right under the crystal to both sides in turn', () => {
    const start = (fromX: number, key: number) => {
      const { x } = lightPath({ x: fromX, y: 700 }, way.to, key);
      return Math.sign(x[1]! - x[0]!);
    };
    expect([start(60, 0), start(60, 1)]).toEqual([-1, -1]);
    expect([start(340, 0), start(340, 1)]).toEqual([1, 1]);
    expect([start(200, 0), start(200, 1)]).toEqual([-1, 1]);
  });
});

describe('the crystal’s side', () => {
  /** Launched and at once on screen. */
  const fly = (lights: HabitLights, id: string) => {
    lights.launch(id, way);
    lights.drawn(lights.flights().at(-1)!.key);
  };

  it('waits exactly until the light arrives', () => {
    const lights = createHabitLights();
    const heard = jest.fn();
    lights.subscribe(heard);
    fly(lights, 'a');
    expect(heard).toHaveBeenCalledTimes(1);
    expect([...lights.waiting()]).toEqual(['a']);
    expect(lights.flights()).toMatchObject([{ id: 'a', ...way }]);

    jest.advanceTimersByTime(FLIGHT_MS - 1);
    expect(lights.waiting().has('a')).toBe(true);
    jest.advanceTimersByTime(1);
    expect(lights.waiting().size).toBe(0);
    expect(heard).toHaveBeenCalledTimes(2);
    // The tail is still arriving, and on a busy phone the light itself.
    jest.advanceTimersByTime(FADE_MS + LINGERS_MS - 1);
    expect(lights.flights()).toHaveLength(1);
    jest.advanceTimersByTime(1);
    expect(lights.flights()).toHaveLength(0);
  });

  it('counts from the moment the light is on screen, however late a busy phone draws it', () => {
    const lights = createHabitLights();
    lights.launch('a', way);
    jest.advanceTimersByTime(FLIGHT_MS + FADE_MS + 100);
    expect(lights.flights()).toHaveLength(1);
    lights.drawn(lights.flights()[0]!.key);
    jest.advanceTimersByTime(FLIGHT_MS - 1);
    expect(lights.waiting().has('a')).toBe(true);
    jest.advanceTimersByTime(1);
    expect(lights.waiting().has('a')).toBe(false);
  });

  it('takes a light nobody drew for landed, so the crystal never waits for ever', () => {
    const lights = createHabitLights();
    lights.launch('a', way);
    const { key } = lights.flights()[0]!;
    jest.advanceTimersByTime(PATIENCE_MS);
    expect(lights.waiting().size).toBe(0);
    expect(lights.flights()).toHaveLength(0);
    // Drawn after all (back on the tab): nothing starts again.
    const heard = jest.fn();
    lights.subscribe(heard);
    lights.drawn(key);
    jest.runAllTimers();
    expect(heard).not.toHaveBeenCalled();
  });

  it('starts a light once, even if it is drawn twice', () => {
    const lights = createHabitLights();
    const heard = jest.fn();
    fly(lights, 'a');
    lights.subscribe(heard);
    lights.drawn(lights.flights()[0]!.key);
    jest.runAllTimers();
    expect(heard).toHaveBeenCalledTimes(2); // landed, gone
  });

  it('gives the same set and list until something changes', () => {
    const lights = createHabitLights();
    lights.launch('a', way);
    expect(lights.waiting()).toBe(lights.waiting());
    const before = lights.waiting();
    lights.launch('b', way);
    expect(lights.waiting()).not.toBe(before);
    expect(before.has('b')).toBe(false);
  });

  it('waits for the newer light of a habit ticked twice', () => {
    const lights = createHabitLights();
    fly(lights, 'a');
    jest.advanceTimersByTime(200);
    fly(lights, 'a');
    expect(lights.flights()).toHaveLength(2);
    jest.advanceTimersByTime(FLIGHT_MS - 200);
    expect(lights.waiting().has('a')).toBe(true);
    jest.advanceTimersByTime(200);
    expect(lights.waiting().has('a')).toBe(false);
  });

  it('lets every light arrive on its own', () => {
    const lights = createHabitLights();
    fly(lights, 'a');
    jest.advanceTimersByTime(100);
    fly(lights, 'b');
    jest.advanceTimersByTime(FLIGHT_MS - 100);
    expect([...lights.waiting()]).toEqual(['b']);
  });

  it('leaves nothing behind when the page goes away', () => {
    const lights = createHabitLights();
    fly(lights, 'a');
    lights.launch('c', way);
    lights.clear();
    expect(lights.waiting().size).toBe(0);
    expect(lights.flights()).toHaveLength(0);
    const heard = jest.fn();
    const leave = lights.subscribe(heard);
    jest.runAllTimers();
    expect(heard).not.toHaveBeenCalled();
    leave();
    lights.launch('b', way);
    expect(heard).not.toHaveBeenCalled();
  });
});
