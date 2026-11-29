/**
 * The rules of a goal's form (migration E15) — the composer sheet's ONE copy of
 * what the old GoalForm checked (plan E15 point 2: share, do not copy). Pure,
 * tested in __tests__/goalFormRules.test.ts. Errors are i18n KEYS; the screen
 * translates them.
 */
import { DateString } from '@/src/types/common';
import { MAX_GOAL_VALUE } from '@/src/constants/goals';
import { daysBetween, formatDateToString, parseDate } from '@/src/utils/date';

export const GOAL_TITLE_MIN = 2;
export const GOAL_TITLE_MAX = 100;
export const GOAL_UNIT_MAX = 20;
export const GOAL_DESCRIPTION_MAX = 300;

export type GoalFormField = 'title' | 'unit' | 'targetValue' | 'startValue' | 'description';

export function goalFormErrors(data: {
  title: string;
  unit: string;
  targetValue: number;
  description?: string | undefined;
  /** E16: a measure goal may aim at 0 and needs a start different from the target. */
  kind?: 'count' | 'measure';
  startValue?: number;
}): Partial<Record<GoalFormField, string>> {
  const errors: Partial<Record<GoalFormField, string>> = {};
  const title = data.title.trim();
  if (!title) errors.title = 'goals.form.errors.titleRequired';
  else if (title.length < GOAL_TITLE_MIN) errors.title = 'goals.form.errors.titleTooShort';
  else if (title.length > GOAL_TITLE_MAX) errors.title = 'goals.form.errors.titleTooLong';
  const unit = data.unit.trim();
  if (!unit) errors.unit = 'goals.form.errors.unitRequired';
  else if (unit.length > GOAL_UNIT_MAX) errors.unit = 'goals.form.errors.unitTooLong';
  if (data.kind === 'measure') {
    // A reading goal may go down to 0 (a debt paid off) — but it needs both ends.
    const start = data.startValue ?? NaN;
    if (!Number.isFinite(start) || start < 0 || start === data.targetValue) {
      errors.startValue = 'goals.form.errors.startRequired';
    } else if (start > MAX_GOAL_VALUE) {
      errors.startValue = 'goals.form.errors.targetValueTooLarge';
    }
    if (!Number.isFinite(data.targetValue) || data.targetValue < 0) {
      errors.targetValue = 'goals.form.errors.targetRequiredMeasure';
    } else if (data.targetValue > MAX_GOAL_VALUE) {
      errors.targetValue = 'goals.form.errors.targetValueTooLarge';
    }
  } else if (!(data.targetValue > 0)) errors.targetValue = 'goals.form.errors.targetValueRequired';
  else if (data.targetValue > MAX_GOAL_VALUE) errors.targetValue = 'goals.form.errors.targetValueTooLarge';
  if (data.description && data.description.length > GOAL_DESCRIPTION_MAX) {
    errors.description = 'goals.form.errors.descriptionTooLong';
  }
  return errors;
}

/**
 * A typed number, read the way people write it (the old form used parseInt and
 * silently cut 10.5 km to 10):
 *   "10.5" / "10,5" → 10.5;  "1 000 000" → 1000000;
 *   "1.000,5" / "1,000.5" → 1000.5 (both marks: the last one is the decimal);
 *   "10,000" / "10.000" → 10000 (one mark followed by exactly three digits, or
 *   the same mark more than once, groups thousands).
 * Empty or anything else → NaN.
 */
export function parseGoalNumber(text: string): number {
  let s = text.replace(/[\s\u00a0\u202f']/g, '');
  if (!s || !/^[\d.,]+$/.test(s)) return NaN;
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot !== -1 && lastComma !== -1) {
    const decimal = lastDot > lastComma ? '.' : ',';
    const group = decimal === '.' ? ',' : '.';
    s = s.split(group).join('').replace(decimal, '.');
  } else {
    const mark = lastDot !== -1 ? '.' : lastComma !== -1 ? ',' : null;
    if (mark) {
      const parts = s.split(mark);
      const grouped =
        parts.length > 2 ||
        (parts.length === 2 && parts[1]!.length === 3 && /^[1-9]\d{0,2}$/.test(parts[0]!));
      s = grouped ? parts.join('') : parts.join('.');
    }
  }
  if (!/^\d*\.?\d*$/.test(s) || s === '.' || s === '') return NaN;
  return Number(s);
}

// ---------------------------------------------------------------------------
// Deadline presets
// ---------------------------------------------------------------------------

export type DeadlinePreset = 'm1' | 'm3' | 'm6' | 'year' | 'none' | 'pick';
export const DEADLINE_PRESETS: DeadlinePreset[] = ['m1', 'm3', 'm6', 'year', 'none', 'pick'];

/** The same day N months on; the 31st lands on the month's last day, never in the next month. */
export function addMonthsClamped(date: DateString, months: number): DateString {
  const d = parseDate(date);
  const target = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d.getDate(), last));
  return formatDateToString(target);
}

/** Within this many days of 31 December, "end of year" means next year's. */
const YEAR_END_MIN_DAYS = 14;

/** The date a preset stands for; null = no deadline (or "pick" — the calendar says). */
export function presetDeadline(preset: DeadlinePreset, today: DateString): DateString | null {
  switch (preset) {
    case 'm1':
      return addMonthsClamped(today, 1);
    case 'm3':
      return addMonthsClamped(today, 3);
    case 'm6':
      return addMonthsClamped(today, 6);
    case 'year': {
      const year = parseDate(today).getFullYear();
      const end = `${year}-12-31` as DateString;
      return daysBetween(today, end) < YEAR_END_MIN_DAYS ? (`${year + 1}-12-31` as DateString) : end;
    }
    default:
      return null;
  }
}

/** "That's about N a week": the span over the weeks to the deadline. */
export function weeklyPace(
  span: number,
  deadline: DateString | null,
  today: DateString
): number | null {
  if (!deadline || !(span > 0) || !Number.isFinite(span)) return null;
  const weeks = Math.max(1, daysBetween(today, deadline)) / 7;
  return span / weeks;
}
