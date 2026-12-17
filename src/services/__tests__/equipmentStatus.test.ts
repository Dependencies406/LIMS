import { describe, it, expect } from 'vitest';
import type { EquipmentStatus } from '../../types';
import {
  CALIBRATION_RESULT_REQUIRED,
  calibrationEventIssue,
  canRecordReceipt,
  daysUntilDue,
  hasNoResult,
  deriveEquipmentStatus,
  statusAfterCalibrationEvent,
} from '../equipmentStatus';

// Fixed LOCAL "now": 2026-09-30 09:14. A time of day that is not midnight is what
// exposed the old UTC-vs-local off-by-one (due yesterday read as -0, not overdue).
const TODAY = new Date(2026, 8, 30, 9, 14);

describe('daysUntilDue', () => {
  it('counts whole local calendar days: due today = 0, due yesterday = -1', () => {
    expect(daysUntilDue('2026-09-29', TODAY)).toBe(-1);
    expect(daysUntilDue('2026-09-30', TODAY)).toBe(0);
    expect(daysUntilDue('2026-10-01', TODAY)).toBe(1);
    expect(daysUntilDue('2026-10-30', TODAY)).toBe(30);
    expect(daysUntilDue('2026-10-31', TODAY)).toBe(31);
  });

  it('falls back to new Date() for a non date-only string, by its local calendar day', () => {
    expect(daysUntilDue(new Date(2026, 8, 29, 23, 0).toISOString(), TODAY)).toBe(-1);
  });

  it('returns null for a missing or unparseable date', () => {
    expect(daysUntilDue(undefined, TODAY)).toBeNull();
    expect(daysUntilDue('', TODAY)).toBeNull();
    expect(daysUntilDue('not a date', TODAY)).toBeNull();
  });
});

describe('deriveEquipmentStatus — the date decides active / due_soon / overdue', () => {
  const derive = (date: string | undefined, stored: EquipmentStatus | undefined = 'active') =>
    deriveEquipmentStatus(stored, true, date, TODAY);

  it('due yesterday -> overdue', () => {
    expect(derive('2026-09-29')).toBe('overdue');
  });

  it('due today (0 days) -> due_soon', () => {
    expect(derive('2026-09-30')).toBe('due_soon');
  });

  it('+30 days -> due_soon; +31 days -> active', () => {
    expect(derive('2026-10-30')).toBe('due_soon');
    expect(derive('2026-10-31')).toBe('active');
  });

  it.each<EquipmentStatus>(['pending', 'retired', 'out_of_service', 'halted', 'calibration'])(
    'stored %s is preserved even when overdue by date',
    (stored) => {
      expect(derive('2020-01-01', stored)).toBe(stored);
    }
  );

  it('stale stored overdue with a future date heals to active', () => {
    expect(derive('2027-06-01', 'overdue')).toBe('active');
  });

  it('stale stored due_soon heals both ways', () => {
    expect(derive('2027-06-01', 'due_soon')).toBe('active');
    expect(derive('2026-09-01', 'due_soon')).toBe('overdue');
  });

  it('stored active that has gone past due -> overdue (nobody edited it)', () => {
    expect(derive('2026-09-01', 'active')).toBe('overdue');
  });

  it('missing stored status -> the date decides', () => {
    expect(derive('2026-09-29', undefined)).toBe('overdue');
  });

  it('requiresCalibration false -> active, whatever the date', () => {
    expect(deriveEquipmentStatus('overdue', false, '2020-01-01', TODAY)).toBe('active');
  });

  it('missing or invalid date -> active', () => {
    expect(derive(undefined)).toBe('active');
    expect(derive('not a date')).toBe('active');
  });
});

describe('statusAfterCalibrationEvent', () => {
  const eq = (status: EquipmentStatus, calibrationInterval?: number) => ({ status, calibrationInterval });

  it('fail -> halted, with no date fields (due date does not move)', () => {
    expect(
      statusAfterCalibrationEvent(eq('active', 12), {
        result: 'fail',
        receivedDate: '2026-09-30',
        calibrationDate: '2026-09-28',
      })
    ).toEqual({ status: 'halted' });
  });

  it('sent out only (no dates, no result) -> calibration', () => {
    expect(statusAfterCalibrationEvent(eq('overdue', 12), {})).toEqual({ status: 'calibration' });
  });

  it('pass + interval 12 from 2026-09-30 -> active, last 2026-09-30, next 2027-09-30', () => {
    expect(
      statusAfterCalibrationEvent(eq('calibration', 12), { result: 'pass', calibrationDate: '2026-09-30' })
    ).toEqual({ status: 'active', lastCalibrationDate: '2026-09-30', nextCalibrationDate: '2027-09-30' });
  });

  it('calibrationDate is preferred over receivedDate as the basis', () => {
    expect(
      statusAfterCalibrationEvent(eq('calibration', 12), {
        result: 'pass',
        calibrationDate: '2026-09-25',
        receivedDate: '2026-09-30',
      })
    ).toEqual({ status: 'active', lastCalibrationDate: '2026-09-25', nextCalibrationDate: '2027-09-25' });
  });

  it('dates without a result -> nothing changes ("no result", app fix 21)', () => {
    expect(statusAfterCalibrationEvent(eq('active', 6), { receivedDate: '2026-09-30' })).toEqual({});
    expect(statusAfterCalibrationEvent(eq('calibration', 6), { calibrationDate: '2026-09-30' })).toEqual({});
  });

  it('calibrationEventIssue: a dated event needs pass / fail; a sent-out-only event needs none (app fix 21)', () => {
    expect(calibrationEventIssue({ receivedDate: '2026-09-30' })).toBe(CALIBRATION_RESULT_REQUIRED);
    expect(calibrationEventIssue({ calibrationDate: '2026-09-30' })).toBe(CALIBRATION_RESULT_REQUIRED);
    expect(calibrationEventIssue({ calibrationDate: '2026-09-30', result: 'fail' })).toBeNull();
    expect(calibrationEventIssue({})).toBeNull();
    expect(hasNoResult({ receivedDate: '2026-09-30' })).toBe(true);
    expect(hasNoResult({ receivedDate: '2026-09-30', result: 'pass' })).toBe(false);
    expect(hasNoResult({})).toBe(false);
  });

  it('pass without an interval -> active, last set, no next', () => {
    expect(
      statusAfterCalibrationEvent(eq('halted'), { result: 'pass', calibrationDate: '2026-09-30' })
    ).toEqual({ status: 'active', lastCalibrationDate: '2026-09-30' });
  });

  it('pending + pass -> dates set, no status (approval stays the manager\'s act)', () => {
    expect(
      statusAfterCalibrationEvent(eq('pending', 12), { result: 'pass', calibrationDate: '2026-09-30' })
    ).toEqual({ lastCalibrationDate: '2026-09-30', nextCalibrationDate: '2027-09-30' });
  });

  it('pending + fail -> {} (intended); pending + sent-only -> {}', () => {
    expect(statusAfterCalibrationEvent(eq('pending', 12), { result: 'fail' })).toEqual({});
    expect(statusAfterCalibrationEvent(eq('pending', 12), {})).toEqual({});
  });

  it('retired -> {} whatever the event', () => {
    expect(
      statusAfterCalibrationEvent(eq('retired', 12), { result: 'pass', calibrationDate: '2026-09-30' })
    ).toEqual({});
    expect(statusAfterCalibrationEvent(eq('retired', 12), { result: 'fail' })).toEqual({});
    expect(statusAfterCalibrationEvent(eq('retired', 12), {})).toEqual({});
  });
});

describe('canRecordReceipt — Record Receipt only on the open, newest event', () => {
  it('newest event saved with only a sent date -> true', () => {
    expect(canRecordReceipt({}, 0)).toBe(true);
  });

  it('newest event with a calibrationDate only -> false', () => {
    expect(canRecordReceipt({ calibrationDate: '2024-03-01' }, 0)).toBe(false);
  });

  it('newest event with a result only -> false', () => {
    expect(canRecordReceipt({ result: 'pass' }, 0)).toBe(false);
    expect(canRecordReceipt({ result: 'fail' }, 0)).toBe(false);
  });

  it('newest event with a receivedDate -> false', () => {
    expect(canRecordReceipt({ receivedDate: '2026-09-30' }, 0)).toBe(false);
  });

  it('sent-only event that is not the newest (index 1, 2) -> false', () => {
    expect(canRecordReceipt({}, 1)).toBe(false);
    expect(canRecordReceipt({}, 2)).toBe(false);
  });
});