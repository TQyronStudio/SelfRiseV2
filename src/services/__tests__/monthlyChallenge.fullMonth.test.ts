/**
 * Every monthly challenge lived through a whole month (final check, 2026-12-23).
 *
 * WHY THIS EXISTS: the other tests check one rule at a time. Here the REAL
 * storages, XP service, event integration, tracker and lifecycle run together
 * on the real in-memory SQLite: a user has a November, the challenge is made on
 * 1 December from that November, December is lived day by day (with mis-taps, a
 * deleted and an edited entry), and 1 January closes the month. Each evening the
 * stored value must equal what this test counts itself from its own diary.
 */
type Mods = ReturnType<typeof load>;

jest.mock('react-native', () => {
  const { EventEmitter } = require('events');
  const bus = new EventEmitter();
  bus.setMaxListeners(100);
  return {
    DeviceEventEmitter: {
      emit: (name: string, payload: unknown) => bus.emit(name, payload),
      addListener: (name: string, fn: (p: unknown) => void) => {
        bus.on(name, fn);
        return { remove: () => bus.off(name, fn) };
      },
      removeAllListeners: (name: string) => bus.removeAllListeners(name),
    },
    AppState: { currentState: 'active', addEventListener: () => ({ remove: () => undefined }) },
    AccessibilityInfo: { isReduceMotionEnabled: async () => false, addEventListener: () => ({ remove: () => undefined }) },
    Dimensions: { get: () => ({ width: 375, height: 667 }) },
    Platform: { OS: 'ios', select: (o: any) => o.ios },
  };
});

function load() {
  return {
    init: require('../database/init') as typeof import('../database/init'),
    habits: (require('../storage/SQLiteHabitStorage') as typeof import('../storage/SQLiteHabitStorage')).sqliteHabitStorage,
    goals: (require('../storage/SQLiteGoalStorage') as typeof import('../storage/SQLiteGoalStorage')).sqliteGoalStorage,
    journal: (require('../../config/featureFlags') as typeof import('../../config/featureFlags')).getGratitudeStorageImpl() as any,
    Service: (require('../monthlyChallengeService') as typeof import('../monthlyChallengeService')).MonthlyChallengeService,
    Tracker: (require('../monthlyProgressTracker') as typeof import('../monthlyProgressTracker')).MonthlyProgressTracker,
    Integration: (require('../monthlyProgressIntegration') as typeof import('../monthlyProgressIntegration')).MonthlyProgressIntegration,
    Lifecycle: (require('../monthlyChallengeLifecycleManager') as typeof import('../monthlyChallengeLifecycleManager'))
      .MonthlyChallengeLifecycleManager as any,
    Stars: (require('../starRatingService') as typeof import('../starRatingService')).StarRatingService,
    AsyncStorage: require('@react-native-async-storage/async-storage'),
    Emitter: (require('react-native') as typeof import('react-native')).DeviceEventEmitter,
  };
}

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const pad = (n: number) => String(n).padStart(2, '0');
const dayId = (month: string, d: number) => `${month}-${pad(d)}`;
const weekday = (date: string) => DAYS[new Date(`${date}T12:00:00`).getDay()]!;
const mondayKey = (date: string) => {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getMonth()}-${d.getDate()}`;
};

/** What the test itself says happened. */
interface Diary {
  habits: { habit: string; date: string; bonus: boolean }[];
  entries: { id: string; date: string; length: number }[];
  goalDays: Set<string>;
  goalsDone: string[];
}

let m: Mods;
let diary: Diary;
let ids: Record<string, string>;
const schedule: Record<string, string[]> = {
  daily: DAYS,
  mwf: ['monday', 'wednesday', 'friday'],
  sun: ['sunday'],
  tue: ['tuesday'],
};

const tick = (ms = 1500) => jest.advanceTimersByTimeAsync(ms);
/** Waits for `p` while the fake clock runs (storage and XP wait on timers themselves). */
async function settle<T>(p: Promise<T>): Promise<T> {
  const where = new Error('did not settle');
  let open = true;
  const done = p.finally(() => (open = false));
  done.catch(() => undefined);
  for (let i = 0; open && i < 5000; i++) await jest.advanceTimersByTimeAsync(50);
  if (open) throw where;
  return done;
}
const at = (date: string, hour = 9) => jest.setSystemTime(new Date(`${date}T${pad(hour)}:00:00`));

async function doHabit(habit: string, date: string) {
  const bonus = !schedule[habit]!.includes(weekday(date));
  await settle(m.habits.toggleCompletion(ids[habit]!, date as any, bonus));
  diary.habits.push({ habit, date, bonus });
  await tick();
}
async function undoHabit(habit: string, date: string) {
  await settle(m.habits.toggleCompletion(ids[habit]!, date as any, !schedule[habit]!.includes(weekday(date))));
  diary.habits = diary.habits.filter(h => !(h.habit === habit && h.date === date));
  await tick();
}
async function write(date: string, length: number) {
  const e: any = await settle(m.journal.create({ content: 'x'.repeat(length), date }));
  diary.entries.push({ id: e.id, date, length });
  await tick();
  return e.id as string;
}
async function logGoal(goal: string, date: string, value: number) {
  await settle(m.goals.addProgress({ goalId: ids[goal]!, value, note: '', date: date as any, progressType: 'add' }));
  diary.goalDays.add(date);
  await tick();
}

/** The value of `key` counted from the diary — written apart from the app's code. */
function expected(key: string, star: number, minLength: number, month: string, today: string): number {
  const inMonth = (d: string) => d.startsWith(month);
  const habits = diary.habits.filter(h => inMonth(h.date));
  const entries = diary.entries.filter(e => inMonth(e.date));
  const habitDays = new Set(habits.map(h => h.date));
  const count = (d: string) => entries.filter(e => e.date === d).length;
  const days = Array.from({ length: Number(today.slice(8)) }, (_, i) => dayId(month, i + 1));
  const run = (ok: (d: string) => boolean) => {
    let n = 0;
    for (const d of days) n = ok(d) ? n + 1 : d === today ? n : 0;
    return n;
  };
  const firstThree = (test: (length: number) => boolean) =>
    days.reduce((s, d) => s + entries.filter(e => e.date === d).slice(0, 3).filter(e => test(e.length)).length, 0);
  switch (key) {
    case 'scheduled_habit_completions': return habits.filter(h => !h.bonus).length;
    case 'bonus_habit_completions': return habits.filter(h => h.bonus).length;
    case 'unique_weekly_habits': return new Set(habits.map(h => `${mondayKey(h.date)}|${h.habit}`)).size;
    case 'habit_streak_days': return run(d => habitDays.has(d));
    case 'quality_journal_entries': return firstThree(l => l >= 33);
    case 'total_journal_entries_with_bonus': return entries.length;
    case 'daily_journal_streak': return run(d => count(d) >= star);
    case 'deep_journal_entries':
      return days.reduce((s, d) => s + Math.min(3, entries.filter(e => e.date === d && e.length >= minLength).length), 0);
    case 'daily_goal_progress': return days.filter(d => diary.goalDays.has(d)).length;
    case 'goal_completions': return diary.goalsDone.filter(inMonth).length;
    case 'triple_feature_days': return days.filter(d => habitDays.has(d) && count(d) > 0 && diary.goalDays.has(d)).length;
    case 'perfect_days': return days.filter(d => habitDays.has(d) && count(d) >= 3).length;
    default: throw new Error(key);
  }
}

async function setUp(star: number) {
  jest.resetModules();
  jest.useFakeTimers({ now: new Date(2026, 9, 31, 9), doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  for (const level of ['log', 'warn', 'error', 'info'] as const) jest.spyOn(console, level).mockImplementation(() => undefined);
  m = load();
  require('../../config/i18n'); // the generator waits for the texts
  await tick(100);
  await m.init.initializeDatabase();
  await m.AsyncStorage.clear();
  await m.AsyncStorage.setItem('user_star_ratings', JSON.stringify({
    habits: star, journal: star, goals: star, consistency: star, mastery: 1, special: 1, history: [], lastUpdated: new Date(),
  }));
  await m.Integration.initialize();
  diary = { habits: [], entries: [], goalDays: new Set(), goalsDone: [] };
  ids = {};
  for (const [name, days] of Object.entries(schedule)) {
    ids[name] = (await settle(m.habits.create({ name, color: 'blue', icon: 'star', scheduledDays: days } as any))).id;
  }
  for (const g of ['long', 'g1', 'g2', 'g3', 'g4', 'g5']) {
    ids[g] = (await settle(m.goals.create({ title: g, unit: 'x', targetValue: g === 'long' ? 100000 : 10, category: 'personal' } as any))).id;
    await tick(200);
  }
}

/** An ordinary November: some gaps, short entries. */
async function november() {
  for (let d = 1; d <= 30; d++) {
    const date = dayId('2026-11', d);
    at(date);
    if (d % 5) await doHabit('daily', date);
    if (schedule.mwf!.includes(weekday(date))) await doHabit('mwf', date);
    if (d % 5 === 0) await doHabit('sun', date);
    for (let i = 0; i < (d % 6 ? 3 : 1); i++) await write(date, 60);
    if (d % 2) await logGoal('long', date, 3);
    if (d === 15) {
      await logGoal('g1', date, 10);
      diary.goalsDone.push(date);
    }
  }
}

/** A better day than November's. */
async function goodDay(date: string) {
  const d = Number(date.slice(8));
  await doHabit('daily', date);
  if (schedule.mwf!.includes(weekday(date))) await doHabit('mwf', date);
  if (d % 2) await doHabit('sun', date);
  if (d % 3 === 0) await doHabit('tue', date);
  for (let i = 0; i < 5; i++) await write(date, 150);
  await logGoal('long', date, 3);
  if (d % 7 === 0) {
    await logGoal(`g${1 + d / 7}`, date, 10);
    diary.goalsDone.push(date);
  }
  if (d === 4) {
    // A mis-tap taken back, an entry written and deleted, an entry cut short
    await doHabit('tue', date);
    await undoHabit('tue', date);
    const gone = await write(date, 200);
    await settle(m.journal.delete(gone));
    diary.entries = diary.entries.filter(e => e.id !== gone);
    const cut = diary.entries.find(e => e.date === date)!;
    await settle(m.journal.update(cut.id, { content: 'short' }));
    cut.length = 5;
  }
}

async function startUp() {
  await settle(m.Lifecycle.performStartupLifecycleCheck());
  await tick(5000);
}

function force(template: string) {
  const all = Object.values((m.Service as any).getChallengeTemplates((k: string) => k)).flat() as any[];
  const chosen = all.find(t => t.id === template);
  const original = m.Service.selectTemplateForCategory.bind(m.Service);
  jest.spyOn(m.Service, 'selectChallengeCategory').mockReturnValue({
    selectedCategory: chosen.category, selectionReason: '', alternativeCategories: [], categoryWeights: [], warnings: [],
  } as any);
  jest.spyOn(m.Service, 'selectTemplateForCategory').mockImplementation((...args) => ({
    ...original(...args), selectedTemplate: chosen,
  }));
}

const db = () => m.init.getDatabase();
const paid = () => db().getAllAsync<{ amount: number }>("SELECT amount FROM xp_transactions WHERE source = 'monthly_challenge' ORDER BY timestamp");

afterEach(() => {
  m?.Integration.cleanup();
  jest.clearAllTimers();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const TEMPLATES = [
  'habits_consistency_master', 'habits_variety_champion', 'habits_streak_builder', 'habits_bonus_hunter',
  'journal_reflection_expert', 'journal_gratitude_guru', 'journal_consistency_writer', 'journal_depth_explorer',
  'goals_progress_champion', 'goals_completion_master',
  'consistency_triple_master', 'consistency_perfect_month', 'consistency_xp_champion', 'consistency_balance_expert',
];

describe('a whole month with each challenge', () => {
  test.each(TEMPLATES)('%s', async template => {
    const star = 4;
    await setUp(star);
    await november();

    at('2026-12-01', 7);
    force(template);
    await startUp();
    const challenge = (await m.Service.getCurrentChallenge())!;
    const req = challenge.requirements[0]!;
    expect(challenge.templateId).toBe(template);
    expect([challenge.startDate, challenge.endDate, challenge.starLevel]).toEqual(['2026-12-01', '2026-12-31', star]);

    const done: any[] = [];
    m.Emitter.addListener('monthly_challenge_completed', (e: any) => done.push(e));
    const milestones: number[] = [];
    m.Emitter.addListener('monthly_milestone_reached', (e: any) => milestones.push(e.milestone));

    const mismatches: string[] = [];
    let doneOn = 0;
    for (let d = 1; d <= 31; d++) {
      const date = dayId('2026-12', d);
      at(date);
      await goodDay(date);
      await tick(5000);
      const value = (await m.Tracker.getChallengeProgress(challenge.id))!.progress[req.trackingKey] ?? 0;
      if (!done.length && !['monthly_xp_total', 'balance_score'].includes(req.trackingKey)) {
        const want = expected(req.trackingKey, star, req.minEntryLength ?? 0, '2026-12', date);
        if (value !== want) mismatches.push(`day ${d}: app ${value}, diary ${want}`);
      }
      if (done.length && !doneOn) doneOn = d;
    }
    expect(mismatches).toEqual([]);
    // Better than November every single day → reachable, but not in the first days
    expect(done).toHaveLength(1);
    expect(doneOn).toBeGreaterThan(5);
    expect(new Set(milestones).size).toBe(milestones.length);
    expect((await paid()).filter(p => p.amount === done[0].totalXPEarned)).toHaveLength(1);
    expect(done[0].newStarLevel).toBe(star + 1);

    // 1 January: December is closed once, a new challenge comes
    at('2027-01-01', 8);
    const payments = (await paid()).length;
    await startUp();
    expect((await paid()).length).toBe(payments);
    const january = (await m.Service.getCurrentChallenge())!;
    expect([january.startDate, january.endDate]).toEqual(['2027-01-01', '2027-01-31']);
    expect(await m.Service.getCompletedMonthsInRowBefore('2027-01')).toBe(1);
  }, 120000);
});

const activeOf = async () => (await m.Service.getCurrentChallenge())!;
const valueOf = async (c: { id: string; requirements: { trackingKey: string }[] }) =>
  (await m.Tracker.getChallengeProgress(c.id))!.progress[c.requirements[0]!.trackingKey] ?? 0;
const starsNow = async () => (await m.Stars.getCurrentStarRatings()) as any;
const allChallenges = () =>
  db().getAllAsync<{ id: string; status: string; month: string }>('SELECT id, status, month FROM monthly_challenges ORDER BY created_at');

describe('the most loyal user may miss a day (90 % ceiling, Petr 2026-12-23)', () => {
  test.each([
    ['consistency_perfect_month', 28],
    ['journal_reflection_expert', 84],
  ])('%s: three missed days still finish it', async (template, target) => {
    await setUp(4);
    await november();
    at('2026-12-01', 7);
    force(template);
    await startUp();
    expect((await activeOf()).requirements[0]!.target).toBe(target);
    const done: any[] = [];
    m.Emitter.addListener('monthly_challenge_completed', (e: any) => done.push(e));
    for (let d = 1; d <= 31; d++) {
      const date = dayId('2026-12', d);
      at(date);
      if (![5, 15, 24].includes(d)) {
        await doHabit('daily', date);
        for (let i = 0; i < 3; i++) await write(date, 60);
      }
      await tick(5000);
      if (d === 30) expect(done).toHaveLength(0);
    }
    expect(done).toHaveLength(1);
  }, 60000);

  test('5★ is the exception: every day counts, and every day finishes it', async () => {
    await setUp(5);
    await november();
    at('2026-12-01', 7);
    force('consistency_perfect_month');
    await startUp();
    expect((await activeOf()).requirements[0]!.target).toBe(31);
    const done: any[] = [];
    m.Emitter.addListener('monthly_challenge_completed', (e: any) => done.push(e));
    for (let d = 1; d <= 31; d++) {
      expect(done).toHaveLength(0);
      const date = dayId('2026-12', d);
      at(date);
      await doHabit('daily', date);
      for (let i = 0; i < 3; i++) await write(date, 60);
      await tick(5000);
    }
    expect(done).toHaveLength(1);
  }, 60000);
});

describe('other users', () => {
  test('first app start on the 8th: counts from the 8th, target for the days left', async () => {
    await setUp(2);
    await november();
    for (let d = 1; d <= 7; d++) {
      at(dayId('2026-12', d));
      await doHabit('daily', dayId('2026-12', d));
    }
    at('2026-12-08', 7);
    force('habits_streak_builder');
    await startUp();
    const c = await activeOf();
    expect(c.requirements[0]!.target).toBe(22); // 90 % of the 24 days, the 8th to the 31st
    at('2026-12-08', 9);
    await doHabit('daily', '2026-12-08');
    await tick(5000);
    expect(await valueOf(c)).toBe(1); // the seven days before it do not count
  }, 60000);

  test('a brand-new user on the 1st gets a warm-up; finishing it pays and leaves the stars', async () => {
    await setUp(1);
    at('2026-12-01', 7);
    await startUp();
    const c = await activeOf();
    expect(c.generationReason).toBe('warm_up');
    const done: any[] = [];
    m.Emitter.addListener('monthly_challenge_completed', (e: any) => done.push(e));
    for (let d = 1; d <= 31; d++) {
      at(dayId('2026-12', d));
      await goodDay(dayId('2026-12', d));
    }
    expect(done).toHaveLength(1);
    expect(done[0].totalXPEarned).toBeGreaterThan(0);
    const { habits, journal, goals, consistency } = await starsNow();
    expect([habits, journal, goals, consistency]).toEqual([1, 1, 1, 1]);
  }, 60000);

  test('a new user on the 15th gets a warm-up for the rest of the month', async () => {
    await setUp(1);
    at('2026-12-15', 18);
    await startUp();
    const c = await activeOf();
    expect([c.generationReason, c.endDate]).toEqual(['warm_up', '2026-12-31']);
  }, 60000);

  test('two missed months: no reward, the level holds once, then drops; one challenge a month', async () => {
    await setUp(3);
    await november();
    at('2026-12-01', 7);
    force('habits_consistency_master');
    await startUp();
    for (let d = 1; d <= 31; d++) {
      at(dayId('2026-12', d));
      if (d % 4 === 0) await doHabit('daily', dayId('2026-12', d));
      else await write(dayId('2026-12', d), 60);
    }
    const failed: any[] = [];
    m.Emitter.addListener('monthly_challenge_failed', (e: any) => failed.push(e));
    at('2027-01-01', 8);
    await startUp();
    expect(failed).toHaveLength(1);
    expect((await starsNow()).habits).toBe(3);
    for (let d = 1; d <= 31; d++) {
      at(dayId('2027-01', d));
      await write(dayId('2027-01', d), 60);
    }
    at('2027-02-01', 8);
    await startUp();
    await startUp(); // a second start closes nothing again
    expect(failed).toHaveLength(2);
    expect((await starsNow()).habits).toBe(2);
    expect((await paid()).filter(p => p.amount > 150)).toEqual([]);
    expect((await allChallenges()).map(c => [c.month, c.status])).toEqual([
      ['2026-12', 'failed'], ['2027-01', 'failed'], ['2027-02', 'active'],
    ]);
  }, 120000);

  test('the app closed for two months: the old challenge is closed, this month gets its own', async () => {
    await setUp(3);
    await november();
    at('2026-12-01', 7);
    force('habits_consistency_master');
    await startUp();
    at('2027-02-03', 8);
    await startUp();
    expect((await allChallenges()).map(c => [c.month, c.status])).toEqual([['2026-12', 'failed'], ['2027-02', 'active']]);
  }, 60000);

  test('a habit done after the daily XP limit still counts, at once', async () => {
    await setUp(3);
    await november();
    at('2026-12-01', 7);
    force('habits_consistency_master');
    await startUp();
    const c = await activeOf();
    const { GamificationService } = require('../gamificationService') as typeof import('../gamificationService');
    jest.spyOn(GamificationService, 'addXP').mockResolvedValue({ success: false, xpGained: 0 } as any);
    at('2026-12-02');
    await doHabit('daily', '2026-12-02');
    await tick(3000);
    expect(await valueOf(c)).toBe(1);
  }, 60000);

  test('the generator breaks: a fallback challenge is stored and moves', async () => {
    await setUp(3);
    await november();
    at('2026-12-02', 7);
    jest.spyOn(m.Service, 'selectChallengeCategory').mockImplementation(() => {
      throw new Error('broken');
    });
    await startUp();
    m.Tracker.clearAllProgressCache();
    const c = await activeOf();
    expect([c.templateId, c.startDate, c.endDate]).toEqual(['fallback:habits_consistency_master', '2026-12-01', '2026-12-31']);
    await doHabit('daily', '2026-12-02');
    await tick(3000);
    expect(await valueOf(c)).toBe(1);
    await startUp();
    expect(await allChallenges()).toHaveLength(1);
  }, 60000);

  test('every habit scheduled every day → Bonus Hunter never comes, nor one above the level', async () => {
    await setUp(2);
    await november();
    for (const name of ['mwf', 'sun', 'tue']) await settle(m.habits.update(ids[name]!, { scheduledDays: DAYS } as any));
    jest.spyOn(m.Service, 'selectChallengeCategory').mockReturnValue({
      selectedCategory: 'habits', selectionReason: '', alternativeCategories: [], categoryWeights: [], warnings: [],
    } as any);
    // Everything else used lately: Bonus Hunter would be the only one left
    jest.spyOn(m.Service as any, 'getRecentTemplateIds').mockResolvedValue([
      'habits_consistency_master', 'habits_variety_champion', 'habits_streak_builder',
    ]);
    at('2026-12-01', 7);
    await startUp();
    // Streak Builder needs 3★, this user has 2★
    expect(['habits_consistency_master', 'habits_variety_champion']).toContain((await activeOf()).templateId);
  }, 60000);
});
