/**
 * Words written but not saved. The writing sheet closes on a tap beside it and on
 * Android back, and what was typed used to go with it (found 2026-12-25). It waits
 * here instead and comes back when the sheet opens again: one text for a new entry,
 * one for the entry being edited. "Cancel" and a stored entry are the only ways it goes.
 *
 * Kept in memory only: a half-written thought never lies in storage or a backup.
 * Pure; tested in __tests__/entryDraft.test.ts.
 */
import type { EntryType } from './EntryCard';

let fresh: { type: EntryType; text: string } | null = null;
let edited: { id: string; type: EntryType; text: string } | null = null;

/** `id` = the entry being edited, null = a new entry (it keeps its kind with it). */
export function keepDraft(id: string | null, type: EntryType, text: string): void {
  const worth = text.trim().length > 0;
  if (id === null) fresh = worth ? { type, text } : null;
  else edited = worth ? { id, type, text } : null;
}

export function draftOf(id: string | null): { type: EntryType; text: string } | null {
  if (id === null) return fresh;
  return edited?.id === id ? { type: edited.type, text: edited.text } : null;
}

export function dropDraft(id: string | null): void {
  if (id === null) fresh = null;
  else if (edited?.id === id) edited = null;
}
