/**
 * The rules of the Goals page (migration E14, from the Design Lab's
 * GoalsConcept / goalParts) — pure, tested in __tests__/goalsPageLogic.test.ts.
 * The pace itself is goalCalculations.paceOf (one rule for card, overview and
 * detail); this file only reads it.
 */
import { DateString } from '@/src/types/common';
import { AddGoalProgressInput, Goal, GoalStatus } from '@/src/types/goal';
import { MAX_GOAL_VALUE } from '@/src/constants/goals';
import { daysBetween, parseDate } from '@/src/utils/date';
import { goalDate, paceOf } from '@/src/utils/goalCalculations';

/**
 * A finished goal: first its bar (GoalTrack) or the ring of its detail (Ring) fills up in front
 * of the user, both in 700 ms, and only then its window opens over it. The rest is for a slow
 * phone, which draws the log a while after it is stored, and for a look at the full bar.
 */
export const BAR_FIRST_MS = 950;

/** The milestone notches on a goal's track (their XP is the storage's). */
export const GOAL_MILESTONES = [25, 50, 75] as const;

/**
 * A log that passes a milestone sends a light along the bar (GoalTrack) to its notch. It sets
 * off with the filling of the bar and arrives LIGHT_MS after the log, when the bar has got
 * there too. The firm touch and the sentence "50 % — milestone reached" come with it.
 */
export const LIGHT_AFTER_MS = 60;
export const LIGHT_MS = 640;
/** Over 1: it gathers speed on its way. */
export const LIGHT_PULL = 1.6;
/** How far the light has got (0…1) after the share `t` of its time. */
export const lightEase = (t: number) => Math.pow(t, LIGHT_PULL);

/**
 * Where the light runs when a goal goes from one share to another: to the last notch the log
 * has passed, to the very end when it finished the goal, nowhere (null) when it passed nothing.
 */
export function lightTarget(from: number, to: number): number | null {
  if (from < 1 && to >= 1) return 1;
  const passed = GOAL_MILESTONES.map(percent => percent / 100).filter(at => from < at && to >= at);
  return passed[passed.length - 1] ?? null;
}

/** When the light passes the share `at` on its way to `to` (ms after the log). */
export function lightPassesAt(at: number, to: number): number {
  return LIGHT_AFTER_MS + (LIGHT_MS - LIGHT_AFTER_MS) * Math.pow(at / to, 1 / LIGHT_PULL);
}

// ---------------------------------------------------------------------------
// Numbers
// ---------------------------------------------------------------------------

/** A goal's number to read: one decimal below 100, none from 100 on. */
export function formatGoalNumber(value: number, locale: string): string {
  return value.toLocaleString(locale, {
    maximumFractionDigits: Math.abs(value) >= 100 ? 0 : 1,
  });
}

/** Currency signs English writes before the number ("$5,000", "€20"). */
const PREFIX_SIGNS = new Set(['$', '£', '€', '¥', '₹', '₩', '₽', '₺', '₪', '₱', 'US$', 'A$', 'C$']);

/**
 * Whether the goal's unit goes BEFORE the number (design review 2026-12-13):
 * English writes "$5,000", German and Spanish "5.000 $"; a word ("books")
 * always follows the number.
 */
export function unitGoesFirst(unit: string, locale: string): boolean {
  return locale.toLowerCase().startsWith('en') && PREFIX_SIGNS.has(unit.trim());
}

/**
 * One of each unit the app itself suggests (goals.units, all three languages —
 * a goal keeps the word it was made with). A unit the user typed is their own
 * word: it stays as written.
 */
const ONE_OF: Record<string, string> = {
  books: 'book', hours: 'hour', lessons: 'lesson', applications: 'application',
  connections: 'connection', minutes: 'minute', projects: 'project', recipes: 'recipe',
  Bücher: 'Buch', Stunden: 'Stunde', Lektionen: 'Lektion', Bewerbungen: 'Bewerbung',
  Kontakte: 'Kontakt', Minuten: 'Minute', Projekte: 'Projekt', Rezepte: 'Rezept',
  libros: 'libro', horas: 'hora', lecciones: 'lección', solicitudes: 'solicitud',
  contactos: 'contacto', minutos: 'minuto', proyectos: 'proyecto', recetas: 'receta',
};

/**
 * The unit to stand by a number the user reads: "book" by "1", "books" otherwise.
 * Takes the shown text, not the value: 0.96 is shown as 1.
 */
export function unitFor(number: string, unit: string): string {
  const u = unit.trim();
  return (number === '1' && ONE_OF[u]) || u;
}

/** Time can be had by halves; the other things of ONE_OF come whole. */
const BY_HALVES = new Set(['hours', 'minutes', 'Stunden', 'Minuten', 'horas', 'minutos']);

/** Whether the unit is a thing counted whole (books, lessons): nobody reads to "1.5 books". */
export function comesWhole(unit: string): boolean {
  const u = unit.trim();
  return Object.prototype.hasOwnProperty.call(ONE_OF, u) && !BY_HALVES.has(u);
}

/** A goal's amount with its unit: "$5,000", "5.000 $", "12 books", "1 book", "12". */
export function formatGoalAmount(value: number, unit: string, locale: string): string {
  const number = formatGoalNumber(value, locale);
  return withGoalUnit(number, unitFor(number, unit), locale);
}

/**
 * The numbers in the composer's preview, as the goal's card will write them. What nobody has
 * typed yet is left out: "— → — kg" read as a fault. Null = no number is there yet.
 */
export function composerAmount(
  goal: { measure: boolean; start: number; target: number; current: number; unit: string },
  locale: string
): string | null {
  const { measure, start, target, current, unit } = goal;
  const known = Number.isFinite(target) && (measure ? target >= 0 : target > 0);
  const to = known ? formatGoalAmount(target, unit, locale) : null;
  if (!measure) return to && `${formatGoalNumber(current, locale)} / ${to}`;
  if (!Number.isFinite(start)) return to && `→ ${to}`;
  if (to === null) return formatGoalAmount(start, unit, locale);
  return `${formatGoalNumber(start, locale)} → ${to}`;
}

/** An already formatted number with the unit on the right side of it. */
export function withGoalUnit(number: string, unit: string, locale: string): string {
  const u = unit.trim();
  if (!u) return number;
  if (!unitGoesFirst(u, locale)) return `${number} ${u}`;
  // The sign stays in front: "−$50", not "$−50".
  const sign = /^[-−+]/.test(number) ? number.charAt(0) : '';
  return `${sign}${u}${number.slice(sign.length)}`;
}

/** "4500000.5" → "4,500,000.5" in the locale, while typing on the pad. */
export function groupTyped(text: string, locale: string): string {
  if (!text) return text;
  const [int = '', dec] = text.split('.');
  const grouped = Number(int || '0').toLocaleString(locale, {
    maximumFractionDigits: 0,
  });
  const sep = (1.5).toLocaleString(locale).charAt(1);
  return dec !== undefined ? `${grouped}${sep}${dec}` : grouped;
}

/** One key of the number pad applied to the typed text (max 13 digits). */
export function typeKey(prev: string, key: string): string {
  if (key === 'back') return prev.slice(0, -1);
  if (key === '.') return prev.includes('.') ? prev : (prev || '0') + '.';
  if (prev.replace('.', '').length >= 13) return prev;
  return prev === '0' ? key : prev + key;
}

// ---------------------------------------------------------------------------
// Logging
// ---------------------------------------------------------------------------

export type LogMode = 'add' | 'subtract' | 'set';

export type LogAmountError = 'valueRequired' | 'valueTooLarge';

/** The same rule as the old progress form: more than 0, at most MAX_GOAL_VALUE. */
export function logAmountError(amount: number): LogAmountError | null {
  if (!(amount > 0)) return 'valueRequired';
  if (amount > MAX_GOAL_VALUE) return 'valueTooLarge';
  return null;
}

/** A measure goal's reading (E16): 0 is a real reading (a debt paid off); empty is not. */
export function readingError(text: string, value: number): 'readingRequired' | 'valueTooLarge' | null {
  if (text.trim() === '' || !Number.isFinite(value) || value < 0) return 'readingRequired';
  if (value > MAX_GOAL_VALUE) return 'valueTooLarge';
  return null;
}

/** The ± step for a reading, from the goal's size: kg by 0.1, a mortgage by 1 000. */
export function readingStep(span: number): number {
  const s = Math.abs(span);
  return s >= 100000 ? 1000 : s >= 1000 ? 10 : s >= 100 ? 1 : 0.1;
}

/** The storage's input for a log — the mode maps 1:1 to its progress type. */
export function logInput(
  goalId: string,
  mode: LogMode,
  amount: number,
  note: string,
  date: DateString
): AddGoalProgressInput {
  return { goalId, value: amount, note: note.trim(), date, progressType: mode };
}

/** "+1 book", "−50 $", "40 kg" — the amount as the undo note names it. */
export function loggedAmount(
  mode: LogMode,
  amount: number,
  unit: string,
  locale: string
): string {
  const sign = mode === 'add' ? '+' : mode === 'subtract' ? '−' : '';
  const number = formatGoalNumber(amount, locale);
  // A unit the user typed cannot be made singular: a 1 goes without it rather
  // than as "+1 pages". The app's own units can ("+1 book").
  // A currency sign is not a word: "+$1" keeps it.
  if (unitGoesFirst(unit, locale)) return withGoalUnit(`${sign}${number}`, unit, locale);
  const word = unitFor(number, unit);
  const usersOwnByOne = number === '1' && word === unit.trim();
  return word && !usersOwnByOne ? `${sign}${number} ${word}` : `${sign}${number}`;
}

/**
 * What the note after a log adds (E14c, D-4) — only what the storage reports
 * it really did, never a guess:
 *   noXp      — an "add" that earned nothing (the goal's 3 XP a day are used);
 *   milestone — the milestone the storage says to name (null when none).
 */
export function logNoteParts(
  mode: LogMode,
  result: { xpAwarded?: number | null; milestoneReached?: number | null },
  /**
   * Was XP due for this log? An "add" always; a measure goal's reading only when
   * closer to the target (E16) — a reading further away earns nothing by rule,
   * and "XP returns tomorrow" would be untrue.
   */
  xpDue: boolean = mode === 'add'
): { noXp: boolean; milestone: number | null } {
  return {
    noXp: xpDue && result.xpAwarded === 0,
    milestone: result.milestoneReached ?? null,
  };
}

// ---------------------------------------------------------------------------
// Overview and the deadline line
// ---------------------------------------------------------------------------

export interface GoalsOverview {
  active: number;
  /** Ahead of or on the plan line. */
  onPace: number;
  /** Goals with a deadline that pace can be read against (overdue included). */
  withDeadline: number;
  completed: number;
}

export function overviewOf(goals: Goal[], today: DateString): GoalsOverview {
  const active = goals.filter(g => g.status === GoalStatus.ACTIVE);
  const states = active.map(g => paceOf(g, today).state);
  return {
    active: active.length,
    onPace: states.filter(s => s === 'ahead' || s === 'onPace').length,
    withDeadline: states.filter(s => s !== 'none' && s !== 'done').length,
    completed: goals.filter(g => g.status === GoalStatus.COMPLETED).length,
  };
}

/** Dots closer than this (px) go to another lane. */
const LANE_GAP = 30;
/** Goals due the same day overlap by this step (px) in one stack. */
export const STACK_STEP = 14;
/** The line keeps this much room at each end for the dots. */
export const LINE_PAD = 14;
/** The line always shows at least a month. */
const MIN_SPAN_DAYS = 30;
/** Month ticks under the line, at most. */
export const MAX_MONTH_TICKS = 6;

export interface DeadlineDot {
  goal: Goal;
  date: DateString;
  x: number;
  lane: number;
}

export interface DeadlineLayout {
  dots: DeadlineDot[];
  lanes: number;
  /** First days of the months between today and the last deadline. */
  months: { date: DateString; x: number }[];
  /** The nearest deadline (today or later) and the days to it. */
  next: { goal: Goal; days: number } | null;
}

/**
 * Today on the left, the farthest deadline on the right; each active goal with
 * a deadline is a dot at its date. A passed deadline sits at today. Dots that
 * would touch go to a further lane.
 */
export function deadlineLayout(
  goals: Goal[],
  today: DateString,
  width: number
): DeadlineLayout {
  const dated = goals
    .filter(g => g.status === GoalStatus.ACTIVE)
    .map(goal => ({ goal, date: goalDate(goal.targetDate) }))
    .filter((d): d is { goal: Goal; date: DateString } => d.date !== null)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  if (dated.length === 0) return { dots: [], lanes: 0, months: [], next: null };

  const last = dated[dated.length - 1]!.date;
  const span = Math.max(MIN_SPAN_DAYS, daysBetween(today, last));
  const usable = Math.max(1, width - 2 * LINE_PAD);
  const xOf = (date: DateString) =>
    (Math.max(0, daysBetween(today, date)) / span) * usable + LINE_PAD;

  // Goals due the same day are one stack (overlapping, like avatars) — four
  // goals ending on 24 March are one place on the line, not four rows.
  const groups: { date: DateString; goals: Goal[] }[] = [];
  for (const { goal, date } of dated) {
    const last = groups[groups.length - 1];
    if (last && last.date === date) last.goals.push(goal);
    else groups.push({ date, goals: [goal] });
  }
  const laneEnds: number[] = [];
  const dots: DeadlineDot[] = [];
  for (const group of groups) {
    const n = group.goals.length;
    // The stack ends at its date; it never starts before the line does.
    const x = Math.max(xOf(group.date), LINE_PAD + (n - 1) * STACK_STEP);
    const left = x - (n - 1) * STACK_STEP;
    let lane = laneEnds.findIndex(end => left - end > LANE_GAP);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(x);
    } else {
      laneEnds[lane] = x;
    }
    group.goals.forEach((goal, i) =>
      dots.push({ goal, date: group.date, x: left + i * STACK_STEP, lane })
    );
  }

  // Month ticks: at most MAX_MONTH_TICKS, evenly stepped for far deadlines.
  const start = parseDate(today);
  const end = parseDate(last);
  const monthsAhead =
    (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  const step = Math.max(1, Math.ceil(monthsAhead / MAX_MONTH_TICKS));
  const months: { date: DateString; x: number }[] = [];
  for (let i = step; i <= monthsAhead; i += step) {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01` as DateString;
    months.push({ date, x: xOf(date) });
  }

  const upcoming = dated.find(d => d.date >= today);
  return {
    dots,
    lanes: laneEnds.length,
    months,
    next: upcoming
      ? { goal: upcoming.goal, days: daysBetween(today, upcoming.date) }
      : null,
  };
}
