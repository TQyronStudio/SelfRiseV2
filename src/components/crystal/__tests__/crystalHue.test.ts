/**
 * The stone of a month (crystalHue.ts): the month gives the stone, the stars how rich it is,
 * the year which side of it is seen. The gold of a finished day is none of it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { STONE_PICTURES } from '@/src/components/ui/stonePictures';
import {
  CRYSTAL_CHAPTERS,
  CRYSTAL_PALETTE,
  CRYSTAL_TABLE_CELLS,
} from '../crystalData';
import {
  crystalChapters,
  crystalPalettes,
  monthStage,
  monthStone,
  starsOf,
  stoneColours,
  stoneOf,
  STONES,
  type StoneName,
} from '../crystalHue';

const FIVE = [1, 2, 3, 4, 5];
const modes = ['dark', 'light'] as const;
const months = Array.from({ length: 48 }, (_, i) => {
  const month = String((i % 12) + 1).padStart(2, '0');
  return `${2026 + Math.floor(i / 12)}-${month}`;
});

it('gives every month of the year a stone of its own, the same one every year', () => {
  const names = months.map(month => monthStone(month).name);
  expect(new Set(names.slice(0, 12)).size).toBe(12);
  for (let i = 12; i < 48; i++) expect(names[i]).toBe(names[i - 12]);
  expect(monthStone('2027-02-01').name).toBe('amethyst');
});

it('shows the same picture again only after four years', () => {
  const look = (month: string) => {
    const { hue, mirrored } = monthStone(month);
    return `${hue} ${mirrored}`;
  };
  expect(new Set(months.map(look)).size).toBe(48);
  expect(look('2030-06')).toBe(look('2026-06'));
});

it('gives every star a shape of its own, and stays inside for anything else', () => {
  expect(FIVE.map(monthStage)).toEqual([0, 1, 2, 5, 4]);
  expect([0, -3, 9].map(monthStage)).toEqual([0, 0, 4]);
  expect(FIVE.map(monthStage).map(starsOf)).toEqual(FIVE);
});

it('leaves the ice of the level what it was', () => {
  expect(crystalPalettes('ice')).toBe(CRYSTAL_PALETTE);
  expect(crystalChapters('ice')).toBe(CRYSTAL_CHAPTERS);
});

describe.each(STONES)('%s', name => {
  it.each(modes)('has its own colours and not its own gold (%s)', mode => {
    const ice = CRYSTAL_PALETTE[mode];
    const usual = crystalPalettes(name)[mode];
    const other = crystalPalettes(`${name}-other`)[mode];
    for (const own of [usual, other]) {
      expect(own.gold).toBe(ice.gold);
      expect(Object.keys(own).sort()).toEqual(Object.keys(ice).sort());
      expect(own.body).not.toEqual(ice.body);
      expect(own.kinds).toHaveLength(ice.kinds.length);
      expect(own.effect).toHaveLength(ice.effect.length);
      for (const key of ['g0', 'g1', 'g2', 'halo', 'fa', 'fb', 'fh'] as const)
        for (const stop of own[key]) {
          expect(stop).toHaveLength(4);
          expect(stop.every(Number.isFinite)).toBe(true);
        }
    }
    expect(other.kinds).not.toEqual(usual.kinds);
    expect(stoneColours(name).text[mode]).toMatch(/^#[0-9A-F]{6}$/i);
  });

  it('has five shapes that fit the tables of the shader', () => {
    const cut = crystalChapters(name);
    expect(cut).toHaveLength(CRYSTAL_CHAPTERS.length);
    const five = FIVE.map(stars => cut[monthStage(stars)]!);
    expect(new Set(five).size).toBe(5);
    if (name !== 'amethyst')
      for (const chapter of five)
        expect(CRYSTAL_CHAPTERS).not.toContain(chapter);
    for (const { shards, rows, table, stars, seen } of five) {
      expect(shards.length % 10).toBe(0);
      expect(shards.length / 10).toBeGreaterThan(0);
      expect(shards.length / 10).toBeLessThanOrEqual(31);
      for (let i = 4; i < shards.length; i += 10)
        expect(shards[i]).toBeLessThanOrEqual(17);
      expect([...shards, ...stars].every(Number.isFinite)).toBe(true);
      expect(seen).toHaveLength(stars.length / 10);
      // Four half floats a cell.
      expect(Buffer.from(table, 'base64')).toHaveLength(
        rows * CRYSTAL_TABLE_CELLS * 8
      );
    }
  });

  it('has a picture for every number of stars, lit and not, of both sides', () => {
    // Jest gives every picture the same number, so the files are read from the list itself.
    const list = fs.readFileSync(
      path.join(__dirname, '../../ui/stonePictures.ts'),
      'utf8'
    );
    const { usual, other } = STONE_PICTURES[name]();
    for (const look of [usual, other])
      for (const key of ['lit', 'dark', 'light'] as const)
        expect(look[key]).toHaveLength(5);
    for (const side of ['', '-other'])
      for (const light of ['', '-dark', '-light'])
        for (const stars of FIVE) {
          const file = `assets/crystal/months/${name}-${stars}${side}${light}.webp`;
          expect(list.split(file)).toHaveLength(2);
          expect(
            fs.statSync(path.join(__dirname, '../../../..', file)).size
          ).toBeGreaterThan(500);
        }
  });
});

it('knows the stone behind both of its sides', () => {
  const both = STONES.flatMap((name: StoneName) => [
    stoneOf(name),
    stoneOf(`${name}-other`),
  ]);
  expect(both).toEqual(STONES.flatMap(name => [name, name]));
});
