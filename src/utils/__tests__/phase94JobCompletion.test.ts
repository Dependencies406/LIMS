/**
 * Phase 94 — the job's Completed Date rules (src/utils/jobCompletion.ts).
 * Expected values are written by hand.
 */

import { describe, it, expect } from 'vitest';
import {
  labTodayIso,
  isIsoCalendarDate,
  completedDateAfterStatusChange,
  completedDateError,
  COMPLETED_DATE_ERRORS,
} from '../jobCompletion';

describe('Phase 94 labTodayIso (Asia/Bangkok, UTC+7)', () => {
  it('late evening UTC that is already the next day in Bangkok', () => {
    expect(labTodayIso(new Date('2026-12-07T18:30:00Z'))).toBe('2026-12-08');
  });
  it('just before Bangkok midnight stays on the same day', () => {
    expect(labTodayIso(new Date('2026-12-07T16:59:59Z'))).toBe('2026-12-07');
  });
  it('Bangkok midnight is the next day', () => {
    expect(labTodayIso(new Date('2026-12-07T17:00:00Z'))).toBe('2026-12-08');
  });
  it('pads month and day; crosses the year in Bangkok', () => {
    expect(labTodayIso(new Date('2026-03-04T05:00:00Z'))).toBe('2026-03-04');
    expect(labTodayIso(new Date('2026-12-31T20:00:00Z'))).toBe('2027-01-01');
  });
});

describe('Phase 94 isIsoCalendarDate', () => {
  it('accepts real dates, including Feb 29 in a leap year', () => {
    expect(isIsoCalendarDate('2026-12-08')).toBe(true);
    expect(isIsoCalendarDate('2028-02-29')).toBe(true);
    expect(isIsoCalendarDate('2000-02-29')).toBe(true);
  });
  it('rejects impossible dates and other formats', () => {
    expect(isIsoCalendarDate('2026-02-30')).toBe(false);
    expect(isIsoCalendarDate('2026-02-29')).toBe(false);
    expect(isIsoCalendarDate('1900-02-29')).toBe(false);
    expect(isIsoCalendarDate('2026-04-31')).toBe(false);
    expect(isIsoCalendarDate('2026-13-01')).toBe(false);
    expect(isIsoCalendarDate('2026-00-10')).toBe(false);
    expect(isIsoCalendarDate('2026-01-00')).toBe(false);
    expect(isIsoCalendarDate('08/12/2026')).toBe(false);
    expect(isIsoCalendarDate('2026-1-8')).toBe(false);
    expect(isIsoCalendarDate('')).toBe(false);
  });
});

describe('Phase 94 completedDateAfterStatusChange', () => {
  const TODAY = '2026-12-08';
  it('same status: value unchanged (R3: an old Completed job is never stamped)', () => {
    expect(completedDateAfterStatusChange('Completed', 'Completed', '', TODAY)).toBe('');
    expect(completedDateAfterStatusChange('Completed', 'Completed', '2026-11-01', TODAY)).toBe('2026-11-01');
    expect(completedDateAfterStatusChange('Pending', 'Pending', '', TODAY)).toBe('');
  });
  it('to Completed: today when empty (R1)', () => {
    expect(completedDateAfterStatusChange('In Progress', 'Completed', '', TODAY)).toBe(TODAY);
    expect(completedDateAfterStatusChange('Pending', 'Completed', '   ', TODAY)).toBe(TODAY);
  });
  it('to Completed: an existing value is kept, trimmed', () => {
    expect(completedDateAfterStatusChange('Halt', 'Completed', ' 2026-12-01 ', TODAY)).toBe('2026-12-01');
  });
  it('away from Completed: cleared (R2)', () => {
    expect(completedDateAfterStatusChange('Completed', 'In Progress', '2026-12-01', TODAY)).toBe('');
    expect(completedDateAfterStatusChange('Completed', 'Pending', '2026-12-01', TODAY)).toBe('');
    expect(completedDateAfterStatusChange('Completed', 'Halt', '2026-12-01', TODAY)).toBe('');
  });
  it('between two other statuses: cleared', () => {
    expect(completedDateAfterStatusChange('Pending', 'In Progress', '', TODAY)).toBe('');
  });
});

describe('Phase 94 completedDateError (R4)', () => {
  const TODAY = '2026-12-08';
  it('exact messages', () => {
    expect(COMPLETED_DATE_ERRORS).toEqual({
      invalid: 'Completed Date is not a valid date.',
      future: 'Completed Date cannot be in the future.',
      beforeReceived: 'Completed Date cannot be before the Received Date.',
    });
  });
  it('not yyyy-mm-dd or not a real date', () => {
    expect(completedDateError('08/12/2026', '', TODAY)).toBe('Completed Date is not a valid date.');
    expect(completedDateError('2026-02-30', '', TODAY)).toBe('Completed Date is not a valid date.');
    expect(completedDateError('', '', TODAY)).toBe('Completed Date is not a valid date.');
  });
  it('future', () => {
    expect(completedDateError('2026-12-09', '', TODAY)).toBe('Completed Date cannot be in the future.');
    expect(completedDateError('2027-01-01', '2026-12-01', TODAY)).toBe('Completed Date cannot be in the future.');
  });
  it('equal to today is valid', () => {
    expect(completedDateError('2026-12-08', '2026-12-01', TODAY)).toBeNull();
  });
  it('before the received date', () => {
    expect(completedDateError('2026-11-30', '2026-12-01', TODAY)).toBe(
      'Completed Date cannot be before the Received Date.'
    );
  });
  it('equal to the received date is valid', () => {
    expect(completedDateError('2026-12-01', '2026-12-01', TODAY)).toBeNull();
  });
  it('empty or non-date received date is ignored', () => {
    expect(completedDateError('2020-01-01', '', TODAY)).toBeNull();
    expect(completedDateError('2020-01-01', 'soon', TODAY)).toBeNull();
  });
});
