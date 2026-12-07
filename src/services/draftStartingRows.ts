/**
 * draftStartingRows.ts
 *
 * Phase 88C4 (owner ruling G4): the blank rows a new record starts with, in one
 * place, so the builder's Test Data tab starts exactly like a new draft
 * (calibrationRecordService's createDraft); with directions, every direction
 * gets this many rows. Why the cap exists: the Phase 21 Task 2 comment kept in
 * calibrationRecordService.ts where the constant used to be.
 */

import type { RecordRow } from '../types';

/** Phase 21 Task 2: a new draft starts with at most this many rows. */
export const DRAFT_STARTING_ROW_CAP = 5;

/** `Math.min(defaultRowCount, DRAFT_STARTING_ROW_CAP)` blank rows, each its own new object. */
export function draftStartingRows(defaultRowCount: number): RecordRow[] {
  return Array.from(
    { length: Math.min(defaultRowCount, DRAFT_STARTING_ROW_CAP) },
    () => ({} as RecordRow),
  );
}
