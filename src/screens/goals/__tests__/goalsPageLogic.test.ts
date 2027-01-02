import en from '@/src/locales/en';
import de from '@/src/locales/de';
import es from '@/src/locales/es';
import { Goal, GoalCategory, GoalStatus } from '@/src/types/goal';
import {
  comesWhole,
  BAR_FIRST_MS,
  composerAmount,
  deadlineLayout,
  formatGoalAmount,
  formatGoalNumber,
  groupTyped,
  LIGHT_AFTER_MS,
  LIGHT_MS,
  lightEase,
  lightPassesAt,
  lightTarget,
  logAmountError,
  loggedAmount,
  logInput,
  logNoteParts,
  MAX_MONTH_TICKS,
  STACK_STEP,
  overviewOf,
  typeKey,
  unitFor,
} from '../goalsPageLogic';
import { valueAfter } from '@/src/utils/goalCalculations';

const TODAY = '2026-02-20';
let n = 0;
const goal = (over: Record<string, unknown> = {}): Goal =>
  ({
    id: `g${++n}`,
    title: `Goal ${n}`,
    unit: 'books',
    targetValue: 100,
    currentValue: 50,
    status: GoalStatus.ACTIVE,
    category: GoalCategory.LEARNING,
    startDate: '2026-01-01',
    targetDate: '2026-04-11',
    order: n,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...over,
  }) as Goal;

describe('numbers', () => {
  it('one decimal below 100, none from 100', () => {
    expect(formatGoalNumber(84.56, 'en-US')).toBe('84.6');
    expect(formatGoalNumber(1234.5, 'en-US')).toBe('1,235');
    expect(formatGoalNumber(1234.5, 'de-DE')).toBe('1.235');
  });
  it('groups what is typed, keeping the decimal part', () => {
    expect(groupTyped('4500000.5', 'en-US')).toBe('4,500,000.5');
    expect(groupTyped('4500000.', 'de-DE')).toBe('4.500.000,');
    expect(groupTyped('', 'en-US')).toBe('');
  });
  it('the pad: one dot, no leading zero, 13 digits at most, backspace', () => {
    expect(typeKey('', '.')).toBe('0.');
    expect(typeKey('1.5', '.')).toBe('1.5');
    expect(typeKey('0', '7')).toBe('7');
    expect(typeKey('1234567890123', '4')).toBe('1234567890123');
    expect(typeKey('12', 'back')).toBe('1');
  });
});

describe('logging', () => {
  it('previews the value after add / subtract / set', () => {
    expect(valueAfter(40, 'add', 5)).toBe(45);
    expect(valueAfter(40, 'subtract', 50)).toBe(0);
    expect(valueAfter(40, 'set', 12)).toBe(12);
  });
  it('an amount must be above 0 and within the limit', () => {
    expect(logAmountError(0)).toBe('valueRequired');
    expect(logAmountError(NaN)).toBe('valueRequired');
    expect(logAmountError(1e13)).toBe('valueTooLarge');
    expect(logAmountError(5)).toBeNull();
  });
  it('the mode is the storage progress type, the note trimmed', () => {
    expect(logInput('g', 'set', 40, '  hi ', '2026-02-20')).toEqual({
      goalId: 'g',
      value: 40,
      note: 'hi',
      date: '2026-02-20',
      progressType: 'set',
    });
  });
  it('names the logged amount with its sign and unit', () => {
    expect(loggedAmount('add', 1, 'books', 'en-US')).toBe('+1 book');
    expect(loggedAmount('add', 1, 'pages', 'en-US')).toBe('+1'); // the user's own word
    expect(loggedAmount('add', 2, 'books', 'en-US')).toBe('+2 books');
    expect(loggedAmount('subtract', 50, '$', 'en-US')).toBe('−$50');
    expect(loggedAmount('add', 1, '$', 'en-US')).toBe('+$1');
    expect(loggedAmount('subtract', 50, '$', 'de-DE')).toBe('−50 $');
    expect(loggedAmount('set', 84.6, 'kg', 'de-DE')).toBe('84,6 kg');
    expect(loggedAmount('add', 3, ' ', 'en-US')).toBe('+3');
  });
});

// Design review 2026-12-13: "Save $5,000" sat above "2,750 / 5,000 $".
describe('formatGoalAmount', () => {
  it('puts a currency sign first in English only', () => {
    expect(formatGoalAmount(5000, '$', 'en-US')).toBe('$5,000');
    expect(formatGoalAmount(20, '€', 'en-US')).toBe('€20');
    expect(formatGoalAmount(5000, '$', 'de-DE')).toBe('5.000 $');
    expect(formatGoalAmount(5000, '€', 'es-ES')).toBe('5000 €');
  });
  it('keeps a word after the number, and a minus before the sign', () => {
    expect(formatGoalAmount(12, 'books', 'en-US')).toBe('12 books');
    expect(formatGoalAmount(12, ' ', 'en-US')).toBe('12');
    expect(formatGoalAmount(-50, '$', 'en-US')).toBe('-$50');
  });
});

// Design review 2026-12-23: "1 books a week".
describe('one of a unit', () => {
  it('is singular for the units the app suggests, by the number shown', () => {
    expect(formatGoalAmount(1, 'books', 'en-US')).toBe('1 book');
    expect(formatGoalAmount(0.96, 'books', 'en-US')).toBe('1 book');
    expect(formatGoalAmount(1.5, 'books', 'en-US')).toBe('1.5 books');
    expect(formatGoalAmount(1, 'Bücher', 'de-DE')).toBe('1 Buch');
    expect(formatGoalAmount(1, 'pages', 'en-US')).toBe('1 pages'); // the user's own word
    expect(loggedAmount('add', 0.96, 'books', 'en-US')).toBe('+1 book');
  });
  it('gives the word alone where the number is drawn apart', () => {
    expect(unitFor('1', 'books')).toBe('book');
    expect(unitFor('12', 'books')).toBe('books');
    expect(unitFor('1', 'kg')).toBe('kg');
    expect(unitFor('1', ' ')).toBe('');
  });
  it.each([['en', en], ['de', de], ['es', es]])('knows every suggested unit (%s)', (_, locale) => {
    for (const unit of Object.values(locale.goals!.units)) {
      if (['kg', '$', '€'].includes(unit)) continue;
      expect(formatGoalAmount(1, unit, 'en-US')).not.toBe(`1 ${unit}`);
    }
  });
});

describe('overviewOf', () => {
  it('counts active, on pace (ahead included), with a deadline, completed', () => {
    const o = overviewOf(
      [
        goal(), // on pace
        goal({ currentValue: 70 }), // ahead
        goal({ currentValue: 10 }), // behind
        goal({ targetDate: '2026-02-01' }), // overdue
        goal({ targetDate: undefined }), // no deadline
        goal({ status: GoalStatus.COMPLETED, currentValue: 100 }),
      ],
      TODAY
    );
    expect(o).toEqual({ active: 5, onPace: 2, withDeadline: 4, completed: 1 });
  });
});

describe('deadlineLayout', () => {
  it('no deadlines, no line', () => {
    expect(deadlineLayout([goal({ targetDate: undefined })], TODAY, 300).dots).toEqual([]);
  });
  it('dots in date order; touching dots go to another lane', () => {
    const a = goal({ targetDate: '2026-03-01' });
    const b = goal({ targetDate: '2026-03-02' });
    const c = goal({ targetDate: '2026-08-01' });
    const layout = deadlineLayout([c, b, a], TODAY, 300);
    expect(layout.dots.map(d => d.goal.id)).toEqual([a.id, b.id, c.id]);
    expect(layout.dots.map(d => d.lane)).toEqual([0, 1, 0]);
    expect(layout.lanes).toBe(2);
    expect(layout.dots[2]!.x).toBeCloseTo(300 - 14);
  });
  it('goals due the same day are one stack in one lane, not a row each', () => {
    const due = '2026-03-24';
    const four = [1, 2, 3, 4].map(() => goal({ targetDate: due }));
    const layout = deadlineLayout(four, TODAY, 300);
    expect(layout.lanes).toBe(1);
    expect(new Set(layout.dots.map(d => d.lane))).toEqual(new Set([0]));
    const xs = layout.dots.map(d => d.x);
    expect(xs[3]! - xs[0]!).toBe(3 * STACK_STEP);
    expect(xs[0]!).toBeGreaterThanOrEqual(14);
  });
  it('the next deadline is the nearest one from today; a passed one sits at today', () => {
    const late = goal({ targetDate: '2026-02-01' });
    const soon = goal({ targetDate: '2026-02-21' });
    const layout = deadlineLayout([late, soon], TODAY, 300);
    expect(layout.next).toEqual({ goal: soon, days: 1 });
    expect(layout.dots[0]!.x).toBe(14);
  });
  it('completed goals are not on the line', () => {
    const done = goal({ status: GoalStatus.COMPLETED });
    expect(deadlineLayout([done], TODAY, 300).dots).toEqual([]);
  });
  it('a far deadline keeps the month ticks few', () => {
    const far = goal({ targetDate: '2029-12-31' });
    const layout = deadlineLayout([far], TODAY, 300);
    expect(layout.months.length).toBeLessThanOrEqual(MAX_MONTH_TICKS);
    expect(layout.months.length).toBeGreaterThan(0);
  });
});

describe('logNoteParts', () => {
  it('says "no XP today" only for an add that really got 0', () => {
    expect(logNoteParts('add', { xpAwarded: 0 }).noXp).toBe(true);
    expect(logNoteParts('add', { xpAwarded: 35 }).noXp).toBe(false);
    // unknown is not 0 — no claim
    expect(logNoteParts('add', { xpAwarded: null }).noXp).toBe(false);
    // set and subtract never earn: nothing to explain
    expect(logNoteParts('set', { xpAwarded: 0 }).noXp).toBe(false);
    expect(logNoteParts('subtract', { xpAwarded: -35 }).noXp).toBe(false);
  });
  it('names the milestone the storage reports, none otherwise', () => {
    expect(logNoteParts('add', { xpAwarded: 35, milestoneReached: 75 }).milestone).toBe(75);
    expect(logNoteParts('add', { xpAwarded: 35, milestoneReached: null }).milestone).toBeNull();
    expect(logNoteParts('add', { xpAwarded: 35 }).milestone).toBeNull();
  });
});

describe('a reading (E16)', () => {
  const { readingError, readingStep } = jest.requireActual('../goalsPageLogic');
  it('0 is a reading; empty is not', () => {
    expect(readingError('0', 0)).toBeNull();
    expect(readingError('', NaN)).toBe('readingRequired');
    expect(readingError('1e13', 1e13)).toBe('valueTooLarge');
  });
  it('the ± step follows the goal’s size', () => {
    expect(readingStep(6.6)).toBe(0.1);
    expect(readingStep(250)).toBe(1);
    expect(readingStep(1_000_000)).toBe(1000);
  });
});

describe('the note after a reading (E16)', () => {
  it('"no XP today" only when XP was due: a closer reading over the cap, never a reading further away', () => {
    expect(logNoteParts('set', { xpAwarded: 0 }, true).noXp).toBe(true);
    expect(logNoteParts('set', { xpAwarded: 0 }, false).noXp).toBe(false);
  });
});

describe('composerAmount', () => {
  const goal = { measure: false, start: 0, target: NaN, current: 0, unit: '' };
  const amount = (more: Partial<typeof goal>, locale = 'en-US') =>
    composerAmount({ ...goal, ...more }, locale);

  it('leaves out what nobody has typed yet', () => {
    expect(amount({})).toBeNull();
    expect(amount({ unit: 'books' })).toBeNull();
    const measure = { measure: true, start: NaN, current: NaN, unit: 'kg' };
    expect(amount(measure)).toBeNull();
    expect(amount({ ...measure, target: 75 })).toBe('→ 75 kg');
    expect(amount({ ...measure, start: 85 })).toBe('85 kg');
  });

  it('writes the numbers as the card of the goal will', () => {
    expect(amount({ target: 1, unit: 'books' })).toBe('0 / 1 book');
    expect(amount({ target: 5000, unit: '$' })).toBe('0 / $5,000');
    expect(amount({ target: 5000, unit: '$' }, 'de-DE')).toBe('0 / 5.000 $');
    expect(
      amount({ measure: true, start: 85, current: 85, target: 75, unit: 'kg' })
    ).toBe('85 → 75 kg');
  });

  it('knows a target of nothing only for something measured', () => {
    expect(amount({ target: 0 })).toBeNull();
    expect(amount({ measure: true, start: 8, target: 0 })).toBe('8 → 0');
  });
});

describe('the light on the bar', () => {
  it('runs to the last notch the log has passed, to the end when it finished the goal', () => {
    expect(lightTarget(0.1, 0.24)).toBeNull();
    expect(lightTarget(0.1, 0.25)).toBe(0.25);
    expect(lightTarget(0.1, 0.8)).toBe(0.75);
    expect(lightTarget(0.8, 0.99)).toBeNull();
    expect(lightTarget(0.8, 1)).toBe(1);
    expect(lightTarget(0, 1.4)).toBe(1);
    // It stood on the notch already, was finished already, or went back.
    expect(lightTarget(0.25, 0.4)).toBeNull();
    expect(lightTarget(1, 1.2)).toBeNull();
    expect(lightTarget(0.6, 0.4)).toBeNull();
    expect(lightTarget(1, 0.9)).toBeNull();
  });

  it('comes to each notch when it is really there', () => {
    expect(lightPassesAt(0.75, 0.75)).toBeCloseTo(LIGHT_MS);
    for (const [at, to] of [[0.25, 0.75], [0.5, 0.75], [0.25, 1], [0.75, 1]] as const) {
      const ms = lightPassesAt(at, to);
      expect(ms).toBeGreaterThan(LIGHT_AFTER_MS);
      expect(ms).toBeLessThan(LIGHT_MS);
      expect(lightEase((ms - LIGHT_AFTER_MS) / (LIGHT_MS - LIGHT_AFTER_MS)) * to).toBeCloseTo(at);
    }
    expect(lightPassesAt(0.25, 1)).toBeLessThan(lightPassesAt(0.5, 1));
  });

  it('is there before the window of a finished goal opens', () => {
    expect(LIGHT_MS).toBeLessThanOrEqual(BAR_FIRST_MS - 150);
  });
});

describe('comesWhole', () => {
  it('books and lessons come whole, in every language', () => {
    expect(['books', 'Bücher', 'libros', ' lessons '].map(comesWhole)).toEqual([true, true, true, true]);
  });
  it('kilos, money, time and a word of their own may have halves', () => {
    expect(['kg', '$', 'hours', 'Stunden', 'minutos', 'pages', '', 'toString'].map(comesWhole)).not.toContain(true);
  });
});
