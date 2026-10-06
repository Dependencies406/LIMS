/**
 * referenceStandardStatusWarning.test.ts
 *
 * Phase 45B: a reference standard whose equipment is Retired, Out of Service,
 * Halted, Pending Approval or In Calibration gets a 'status' warning — warn,
 * never block. Proven through the REAL production path (`loadStandardOptions`
 * over the fake Firestore, then `checkOptionWarnings`), so the status the
 * warning sees is the one `mapEquipment` derives at read time (Phase 45A).
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { EquipmentStatus } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { loadStandardOptions, checkOptionWarnings } from '../referenceStandardOptions';

beforeEach(() => {
  (firebaseMock as any).store.clear();
});

function seedEquipment(id: string, overrides: Record<string, unknown> = {}) {
  const store = (firebaseMock as any).store as Map<string, { data: any; version: number }>;
  store.set(`equipmentControl/${id}`, {
    data: {
      name: `Transducer ${id}`,
      category: 'FRC',
      serialNumber: `SN-${id}`,
      isReferenceStandard: true,
      requiresCalibration: true,
      status: 'active',
      lastCalibrationDate: '2026-01-15',
      nextCalibrationDate: '2027-01-15',
      ...overrides,
    },
    version: 0,
  });
}

function seedEquation(
  equipmentId: string,
  equationId: string,
  descendingCoefficients: number[],
  overrides: Record<string, unknown> = {},
) {
  const store = (firebaseMock as any).store as Map<string, { data: any; version: number }>;
  store.set(`equipmentControl/${equipmentId}/conversionEquations/${equationId}`, {
    data: {
      name: `${equipmentId} range`,
      inputUnit: 'mV/V',
      outputUnit: 'N',
      degree: descendingCoefficients.length - 1,
      coefficients: descendingCoefficients.map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
      divisor: 1,
      createdAt: new Date(),
      ...overrides,
    },
    version: 0,
  });
}

// The moment of calibration: after the default seed's last calibration, before
// its next due date (2027-01-15), so the default seed is NOT past due.
const CALIBRATION_DATE = new Date('2026-09-30');

async function warningsFor(equipmentOverrides: Record<string, unknown>) {
  seedEquipment('EQ-A', equipmentOverrides);
  seedEquation('EQ-A', 'eq1', [2, 0]);
  const options = await loadStandardOptions();
  expect(options).toHaveLength(1);
  return checkOptionWarnings(options[0], [], 'N', CALIBRATION_DATE);
}

describe('checkOptionWarnings — equipment status (Phase 45B)', () => {
  it.each<[EquipmentStatus, string]>([
    ['retired', 'Retired'],
    ['out_of_service', 'Out of Service'],
    ['halted', 'Halted'],
    ['pending', 'Pending Approval'],
    ['calibration', 'In Calibration'],
  ])('%s -> exactly one status warning naming "%s"', async (status, label) => {
    const warnings = await warningsFor({ status });
    const statusWarnings = warnings.filter((w) => w.kind === 'status');
    expect(statusWarnings).toHaveLength(1);
    expect(statusWarnings[0].message).toContain(`"${label}"`);
    expect(statusWarnings[0].message).toContain('EQ-A');
    expect(statusWarnings[0].message).toContain('should not normally be used as a reference standard');
  });

  it('active with a future due date -> no status warning (and no warning at all)', async () => {
    const warnings = await warningsFor({ status: 'active' });
    expect(warnings.some((w) => w.kind === 'status')).toBe(false);
    expect(warnings).toEqual([]);
  });

  it('stored overdue with a past due date -> a due-date warning and NO status warning', async () => {
    const warnings = await warningsFor({ status: 'overdue', nextCalibrationDate: '2026-01-15' });
    expect(warnings.some((w) => w.kind === 'due-date')).toBe(true);
    expect(warnings.some((w) => w.kind === 'status')).toBe(false);
  });

  it('halted AND past due -> both warnings, status first', async () => {
    const warnings = await warningsFor({ status: 'halted', nextCalibrationDate: '2026-01-15' });
    expect(warnings.map((w) => w.kind)).toEqual(['status', 'due-date']);
  });
});
