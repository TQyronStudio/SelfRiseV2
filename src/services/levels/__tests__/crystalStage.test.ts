import { crystalGrowth, crystalStage } from '../crystalStage';

describe('level crystal', () => {
  it('has a stage for every level chapter', () => {
    expect([0, 1, 10, 11, 21, 41, 61, 81, 100, 140].map(crystalStage)).toEqual([0, 0, 0, 1, 2, 3, 4, 5, 5, 5]);
  });

  it('grows with every level of a chapter and never past its picture', () => {
    for (let level = 2; level <= 100; level++) {
      const grew = crystalGrowth(level) > crystalGrowth(level - 1);
      expect(grew).toBe(crystalStage(level) === crystalStage(level - 1));
    }
    expect(crystalGrowth(11)).toBeCloseTo(0.88);
    expect(crystalGrowth(100)).toBeCloseTo(1);
    expect(crystalGrowth(140)).toBeCloseTo(1);
  });
});
