/**
 * The month's light (crystalHue.ts): the same crystal, violet. It may change nothing but the
 * colour, and the gold of the finished day not at all.
 */
import { CRYSTAL_PALETTE } from '../crystalData';
import { CRYSTAL_PALETTES, monthStage, toAmethyst } from '../crystalHue';

type Rgb = readonly number[];
const degrees = ([r = 0, g = 0, b = 0]: Rgb): number => {
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  const sixth =
    max === r
      ? (g - b) / range
      : max === g
        ? (b - r) / range + 2
        : (r - g) / range + 4;
  return (sixth * 60 + 360) % 360;
};
const STOPS = ['g0', 'g1', 'g2', 'halo', 'fa', 'fb', 'fh'] as const;
const modes = ['dark', 'light'] as const;

it('turns ice into violet, as light as it was', () => {
  for (const ice of [
    [0.1, 0.6, 1],
    [0.02, 0.12, 0.8],
    [0.5, 0.9, 0.95],
  ]) {
    const violet = toAmethyst(ice);
    expect(degrees(violet)).toBeGreaterThan(255);
    expect(degrees(violet)).toBeLessThan(300);
    expect(Math.max(...violet)).toBeCloseTo(Math.max(...ice), 6);
  }
});

it('leaves white, grey and black alone', () => {
  for (const grey of [0, 0.4, 1])
    expect(toAmethyst([grey, grey, grey])).toEqual([grey, grey, grey]);
});

it.each(modes)('changes only the colours of the crystal (%s)', mode => {
  const ice = CRYSTAL_PALETTE[mode];
  const violet = CRYSTAL_PALETTES.amethyst[mode];
  expect(CRYSTAL_PALETTES.ice[mode]).toBe(ice);
  expect(violet.gold).toBe(ice.gold);
  expect(Object.keys(violet)).toEqual(Object.keys(ice));
  const turned: string[] = [...STOPS, 'body'];
  for (const [key, value] of Object.entries(ice))
    if (!turned.includes(key))
      expect(violet[key as keyof typeof violet]).toBe(value);
  for (const key of STOPS) {
    expect(violet[key].map(([at]) => at)).toEqual(ice[key].map(([at]) => at));
    expect(violet[key]).not.toEqual(ice[key]);
  }
  expect(violet.body).toHaveLength(ice.body.length);
  expect(violet.body).not.toEqual(ice.body);
});

it('gives every star a shape of its own, and stays inside for anything else', () => {
  expect([1, 2, 3, 4, 5].map(monthStage)).toEqual([0, 1, 2, 5, 4]);
  expect([0, -3, 9].map(monthStage)).toEqual([0, 0, 4]);
});

it.each(modes)('lights the ground in violet, not in pink (%s)', mode => {
  for (const [, ...rgb] of CRYSTAL_PALETTES.amethyst[mode].fb)
    expect(Math.abs(degrees(rgb) - 272)).toBeLessThan(4);
});
