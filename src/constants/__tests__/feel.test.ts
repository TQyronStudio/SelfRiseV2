import {
  FEEL,
  FeelMoment,
  feelFor,
  MAX_PATTERN_MS,
  SOUND_MOMENTS,
  SOUND_ONSETS_MS,
} from '../feel';

const moments = Object.keys(FEEL) as FeelMoment[];

describe('the feel of SelfRise', () => {
  it('makes a sound only at the big moments', () => {
    for (const moment of moments) {
      if (FEEL[moment].sound !== null) {
        expect(SOUND_MOMENTS).toContain(moment);
      }
    }
    // Everyday moments stay silent.
    for (const daily of [
      'tap',
      'press',
      'check',
      'uncheck',
      'saved',
      'bonusEntry',
      'goalMilestone',
      'note',
    ] as const) {
      expect(FEEL[daily].sound).toBeNull();
    }
  });

  it('never gives a warning a sound', () => {
    expect(FEEL.invalid.sound).toBeNull();
    expect(FEEL.gentleWarning.sound).toBeNull();
  });

  it('keeps every pattern short, in order, with at most one heavy tap', () => {
    for (const moment of moments) {
      const { pattern } = FEEL[moment];
      expect(pattern.length).toBeGreaterThan(0);
      const times = pattern.map(p => p.at);
      expect(times).toEqual([...times].sort((a, b) => a - b));
      expect(times[times.length - 1]!).toBeLessThanOrEqual(MAX_PATTERN_MS);
      expect(pattern.filter(p => p.tap === 'heavy').length).toBeLessThanOrEqual(
        1
      );
    }
  });

  it('lands every tap of a sounding moment on a note of its sound', () => {
    for (const moment of SOUND_MOMENTS) {
      const { pattern, sound } = FEEL[moment];
      expect(sound).not.toBeNull();
      for (const step of pattern) {
        expect(SOUND_ONSETS_MS[sound!]).toContain(step.at);
      }
    }
  });

  it('ticks on a check only when asked, and never on an un-check', () => {
    const on = { haptics: true, sounds: true, checkSound: true };
    expect(feelFor('check', on).sound).toBe('check');
    expect(feelFor('uncheck', on).sound).toBeNull();
    expect(feelFor('saved', on).sound).toBeNull();
    expect(feelFor('dayDone', on).sound).toBe('dayDone');
    expect(feelFor('check', { ...on, checkSound: false }).sound).toBeNull();
    expect(feelFor('check', { ...on, sounds: false }).sound).toBeNull();
  });

  it("follows the user's switches", () => {
    expect(feelFor('chapter', { haptics: false, sounds: true })).toEqual({
      pattern: [],
      sound: 'chapter',
    });
    expect(
      feelFor('chapter', { haptics: true, sounds: false }).sound
    ).toBeNull();
    expect(
      feelFor('chapter', { haptics: true, sounds: false }).pattern
    ).toHaveLength(3);
  });
});
