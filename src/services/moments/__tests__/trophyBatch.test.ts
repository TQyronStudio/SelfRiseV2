/** One action → one moment, onboarding kept safe (E8 point 1). */
import { routeTrophyBatch, trophyBatchXp } from '../trophyBatch';

const t = (id: string, rarity: string, xp = 50) => ({ id, rarity: rarity as any, xp });

describe('routeTrophyBatch()', () => {
  it('common and rare → one quiet note with all of them', () => {
    const m = routeTrophyBatch([t('a', 'common'), t('b', 'rare')], false);
    expect(m?.kind).toBe('quiet');
    expect(m?.kind === 'quiet' && m.items.map(i => i.id)).toEqual(['b', 'a']);
  });

  it('an epic in the batch → one window for the rarest, the rest inside', () => {
    const m = routeTrophyBatch([t('a', 'common'), t('e', 'epic'), t('r', 'rare')], false);
    expect(m?.kind).toBe('big');
    if (m?.kind !== 'big') return;
    expect(m.headliner.id).toBe('e');
    expect(m.also.map(i => i.id)).toEqual(['r', 'a']);
  });

  it('a trophy reported twice counts once', () => {
    const m = routeTrophyBatch([t('a', 'common'), t('a', 'common')], false);
    expect(m?.kind === 'quiet' && m.items).toHaveLength(1);
  });

  it('onboarding: nothing opens — its trophies wait for the ending (E21, R-27)', () => {
    expect(routeTrophyBatch([t('first-habit', 'common'), t('streak', 'rare')], true)).toBeNull();
    expect(routeTrophyBatch([t('first-goal', 'common')], true)).toBeNull();
    expect(routeTrophyBatch([t('legend', 'legendary')], true)).toBeNull();
  });

  it('nothing → nothing', () => {
    expect(routeTrophyBatch([], false)).toBeNull();
  });
});

describe('trophyBatchXp()', () => {
  const shown = [t('a', 'common', 50), t('b', 'rare', 100)];

  it('is what was really credited, in whole points', () => {
    expect(trophyBatchXp(300, shown)).toBe(300);
    // 150 + a set of trophies worth 75, both × 2.5
    expect(trophyBatchXp(562.5, shown)).toBe(562);
  });

  it('is the sum of the trophies when nothing was credited yet', () => {
    expect(trophyBatchXp(0, shown)).toBe(150);
  });
});
