// Smart Bonus Conversion — the fast version must give exactly what the original gave.
//
// WHY (2026-12-13): the trophy check runs the conversion over every habit's whole
// history (habit streak trophies), and the original took ~170 ms for 15 habits × 2
// years in Node — several times that on a phone, on every check-off. It was
// rewritten with Maps. The screens use the same rule, so ANY difference in output
// would change what the habit list, the detail and the trophies show. This suite
// runs the original (copied verbatim below, from commit 0af1074) and the new one
// on thousands of random histories and demands identical output.

import { applySmartBonusConversion } from '../smartBonusConversion';
import { DateString, DayOfWeek } from '../../types/common';
import { Habit, HabitCompletion } from '../../types/habit';
import { formatDateToString, getDayOfWeekFromDateString, getWeekDates, subtractDays, today } from '../date';
import { wasScheduledOnDate } from '../habitImmutability';

// ---- the original, verbatim (only renamed) ----------------------------------
function referenceConversion(habit: Habit, completions: HabitCompletion[]): HabitCompletion[] {
  // Group completions by week
  const weeklyCompletions = new Map<string, HabitCompletion[]>();
  
  completions.forEach(completion => {
    const weekDates = getWeekDates(completion.date);
    const weekKey = weekDates[0]; // Use Monday as week key
    
    if (weekKey && !weeklyCompletions.has(weekKey)) {
      weeklyCompletions.set(weekKey, []);
    }
    if (weekKey) {
      weeklyCompletions.get(weekKey)!.push(completion);
    }
  });

  // Apply conversion logic for each week
  const convertedCompletions: HabitCompletion[] = [];
  
  weeklyCompletions.forEach((weekCompletions, weekKey) => {
    const weekDates = getWeekDates(weekKey);
    
    // Find missed scheduled days (days that were scheduled but not completed)
    const missedScheduledDays: DateString[] = [];
    const bonusCompletions: HabitCompletion[] = [];
    const scheduledCompletions: HabitCompletion[] = [];
    
    weekDates.forEach(date => {
      const dayOfWeek = getDayOfWeekFromDateString(date);
      // IMMUTABILITY PRINCIPLE: Use historical scheduled days for each date
      const isScheduled = wasScheduledOnDate(habit, date, dayOfWeek);
      const completion = weekCompletions.find(c => c.date === date);
      
      if (isScheduled) {
        if (completion?.completed) {
          scheduledCompletions.push(completion);
        } else {
          // Only PAST days count as missed for make-up pairing — today is
          // still in progress, so a bonus must not be consumed to "cover"
          // a day the user can still complete (N-4.2). Days before habit
          // creation never count.
          const todayStr = formatDateToString(new Date());
          const habitCreationDate = habit.createdAt instanceof Date ? habit.createdAt : new Date(habit.createdAt);
          const creationDateString = formatDateToString(habitCreationDate);

          if (date < todayStr && date >= creationDateString) {
            missedScheduledDays.push(date);
          }
        }
      } else if (completion?.completed) {
        bonusCompletions.push(completion);
      }
    });

    // Pair missed scheduled days with bonus completions chronologically
    const sortedMissed = [...missedScheduledDays].sort();
    const sortedBonuses = [...bonusCompletions].sort((a, b) => a.date.localeCompare(b.date));
    
    const conversions: Array<{ missedDate: DateString; bonusCompletion: HabitCompletion }> = [];
    
    // Create pairings (1:1)
    const pairCount = Math.min(sortedMissed.length, sortedBonuses.length);
    for (let i = 0; i < pairCount; i++) {
      const missedDate = sortedMissed[i];
      const bonusCompletion = sortedBonuses[i];
      
      if (missedDate && bonusCompletion) {
        conversions.push({
          missedDate,
          bonusCompletion
        });
      }
    }

    // Apply conversions
    weekCompletions.forEach(completion => {
      const conversion = conversions.find(c => c.bonusCompletion.id === completion.id);
      
      if (conversion) {
        // Convert bonus to makeup completion (bonus day becomes makeup)
        convertedCompletions.push({
          ...completion,
          isBonus: false, // No longer a bonus
          isConverted: true,
          convertedFromDate: conversion.missedDate // Reference to the missed day this covers
        });
        
        // NOTE: Missed scheduled day is intentionally NOT added to convertedCompletions
        // This effectively "hides" the missed day - it won't show as red anymore
      } else {
        // Keep original completion unchanged
        convertedCompletions.push(completion);
      }
    });
    
    // Add covered missed days as "covered" entries (for UI to show blue dot only)
    const convertedMissed = sortedMissed.slice(0, pairCount);
    convertedMissed.forEach(missedDate => {
      const existingCompletion = weekCompletions.find(c => c.date === missedDate);
      if (!existingCompletion) {
        convertedCompletions.push({
          id: `covered-${missedDate}-${habit.id}`,
          habitId: habit.id,
          date: missedDate,
          completed: false, // Not actually completed, but covered
          isBonus: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          isCovered: true // New flag to indicate this missed day is covered by makeup
        });
      }
    });

    // Add any remaining missed days as failed completions (for display purposes)
    const unconvertedMissed = sortedMissed.slice(pairCount);
    unconvertedMissed.forEach(missedDate => {
      // Only add if not already present
      const existingCompletion = weekCompletions.find(c => c.date === missedDate);
      if (!existingCompletion) {
        convertedCompletions.push({
          id: `missed-${missedDate}-${habit.id}`,
          habitId: habit.id,
          date: missedDate,
          completed: false,
          isBonus: false,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    });
  });

  return convertedCompletions;
}

// ------------------------------------------------------------------------------

/** Deterministic random numbers, so a failure is reproducible. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

const DAYS = Object.values(DayOfWeek);

function randomCase(seed: number): { habit: Habit; completions: HabitCompletion[] } {
  const r = rng(seed);
  const t = today();
  const ageDays = 1 + Math.floor(r() * 60);
  const created = new Date();
  created.setDate(created.getDate() - ageDays);
  const scheduledDays = DAYS.filter(() => r() < 0.5);
  if (scheduledDays.length === 0) scheduledDays.push(DayOfWeek.MONDAY);
  const habit = {
    id: `h${seed}`,
    name: 'H',
    color: 'blue',
    icon: 'book',
    scheduledDays,
    isActive: true,
    order: 0,
    createdAt: r() < 0.5 ? created : created.toISOString(),
    updatedAt: created,
  } as unknown as Habit;

  const completions: HabitCompletion[] = [];
  const span = ageDays + 3; // a few days before creation too
  for (let d = 0; d <= span; d++) {
    if (r() < 0.55) continue;
    const date = subtractDays(t, d) as DateString;
    const n = r() < 0.05 ? 2 : 1; // the odd duplicate date
    for (let k = 0; k < n; k++) {
      completions.push({
        id: r() < 0.02 && completions.length > 0 ? completions[completions.length - 1]!.id : `c${seed}_${d}_${k}`,
        habitId: habit.id,
        date,
        completed: r() < 0.9,
        isBonus: !scheduledDays.includes(getDayOfWeekFromDateString(date)),
        createdAt: created,
        updatedAt: created,
      } as HabitCompletion);
    }
  }
  // Storage order is not sorted by date.
  completions.sort(() => (r() < 0.5 ? -1 : 1));
  return { habit, completions };
}

/** Generated entries carry `new Date()` timestamps — compare everything else. */
function comparable(list: HabitCompletion[]): unknown[] {
  return list.map(c =>
    c.id.startsWith('covered-') || c.id.startsWith('missed-')
      ? { ...c, createdAt: 'generated', updatedAt: 'generated' }
      : c
  );
}

describe('applySmartBonusConversion — same output as the original', () => {
  test('3 000 random histories', () => {
    for (let seed = 1; seed <= 3000; seed++) {
      const { habit, completions } = randomCase(seed);
      const expected = comparable(referenceConversion(habit, completions));
      const actual = comparable(applySmartBonusConversion(habit, completions));
      if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        expect({ seed, actual }).toEqual({ seed, actual: expected });
      }
    }
  });

  test('a covered day and a make-up are produced (the cases are not trivial)', () => {
    let converted = 0;
    let covered = 0;
    for (let seed = 1; seed <= 3000; seed++) {
      const { habit, completions } = randomCase(seed);
      for (const c of applySmartBonusConversion(habit, completions)) {
        if (c.isConverted) converted++;
        if (c.isCovered) covered++;
      }
    }
    expect(converted).toBeGreaterThan(100);
    expect(covered).toBeGreaterThan(100);
  });

  test('empty history', () => {
    const { habit } = randomCase(1);
    expect(applySmartBonusConversion(habit, [])).toEqual([]);
  });
});
