import {
  dayDoneVerdict,
  parseDayDoneRecord,
  SUNRISE_MS,
  SUNRISE_TIMELINE,
  sunriseAt,
  sunriseGeometry,
  sunriseOpacity,
} from '../dayDoneLogic';

const TODAY = '2026-12-23';
const base = {
  record: {},
  kind: 'habits' as const,
  today: TODAY,
  onboarding: false,
  windowOpen: false,
};

describe('dayDoneVerdict', () => {
  it('plays the first finish of the day', () => {
    expect(dayDoneVerdict(base)).toBe('play');
    expect(dayDoneVerdict({ ...base, record: { habits: '2026-12-22' } })).toBe('play');
  });
  it('un-ticking and ticking again on the same day stays quiet', () => {
    expect(dayDoneVerdict({ ...base, record: { habits: TODAY } })).toBe('ignore');
  });
  it('habits and journal are counted apart', () => {
    expect(dayDoneVerdict({ ...base, kind: 'journal', record: { habits: TODAY } })).toBe('play');
  });
  it('an open window is stronger and uses the day up', () => {
    expect(dayDoneVerdict({ ...base, windowOpen: true })).toBe('used');
  });
  it('the onboarding ends with its own sunrise', () => {
    expect(dayDoneVerdict({ ...base, onboarding: true, windowOpen: true })).toBe('ignore');
  });
});

describe('parseDayDoneRecord', () => {
  it('reads its own format and survives anything else', () => {
    expect(parseDayDoneRecord(JSON.stringify({ habits: TODAY }))).toEqual({ habits: TODAY });
    for (const raw of [null, '', 'x{', 'null', '3', '{"habits":5}']) {
      expect(parseDayDoneRecord(raw)).toEqual({});
    }
  });
});

describe('the timeline', () => {
  it('lasts 2.2–2.6 s and the text stands still for at least a second', () => {
    expect(SUNRISE_MS).toBeGreaterThanOrEqual(2200);
    expect(SUNRISE_MS).toBeLessThanOrEqual(2600);
    expect(SUNRISE_TIMELINE.melt[0] - SUNRISE_TIMELINE.text[1]).toBeGreaterThanOrEqual(1000);
  });
  it('everything has moved before the scene ends', () => {
    for (const [start, end] of Object.values(SUNRISE_TIMELINE)) {
      expect(start).toBeLessThan(end);
      expect(end).toBeLessThanOrEqual(SUNRISE_MS);
      expect(sunriseAt(start, [start, end])).toBe(0);
      expect(sunriseAt(end, [start, end])).toBe(1);
    }
  });
  it('fades in, holds, and is fully gone at the end', () => {
    const { appear, melt } = SUNRISE_TIMELINE;
    const at = (ms: number) => sunriseOpacity(ms, appear[1], melt[0], melt[1]);
    expect(at(0)).toBe(0);
    expect(at(appear[1])).toBe(1);
    expect(at(melt[0])).toBe(1);
    expect(at(SUNRISE_MS)).toBe(0);
  });
});

describe('sunriseGeometry', () => {
  // [width, height, safe area top]
  it.each([
    ['iPhone SE', 320, 568, 20],
    ['iPhone SE 3', 375, 667, 20],
    ['iPhone 17 Pro Max', 440, 956, 62],
    ['iPad', 834, 1194, 24],
  ])('%s: the sun clears the top row, the scene stays in the upper part', (_, width, height, top) => {
    const rowBottom = top + 56;
    const g = sunriseGeometry({ width, rowBottom, lineHeight: 28 * 1.3 });
    expect(g.horizon - g.sunLift - g.sunR).toBeGreaterThan(rowBottom);
    expect(g.textTop).toBeGreaterThan(g.horizon);
    expect(g.height).toBeLessThan(height * 0.6);
  });
});
