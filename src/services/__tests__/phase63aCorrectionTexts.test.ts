/** @vitest-environment jsdom */
/**
 * phase63aCorrectionTexts.test.ts
 *
 * Phase 63A correction: the last load-cell / force wording is gone.
 *   - the two equation warnings are unit-neutral: the unknown-unit one tells
 *     the user to choose an Output Unit, the divisor one speaks of "values",
 *     not "forces". Nothing else about them changed (kind, when they appear).
 *   - on the REAL EquipmentDetailPage the uncertainty block of the Add
 *     Conversion Equation modal carries the neutral Thai label and help, and
 *     "Stage D" / "LCDB" are nowhere in the document. Harness copied from
 *     src/pages/equipment/__tests__/phase63aEquationTexts.test.tsx; this file
 *     is .ts, so the tree is built with React.createElement.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { ConversionEquation } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'admin1', email: 'admin@lab.test' }, isAdmin: true }),
}));

vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

import * as firebaseMock from '../firebase';
import { conversionEquationService } from '../conversionEquationService';
import { checkOutputUnitRecognised, checkDivisorAgreement } from '../referenceStandardVariables';
import { EquipmentDetailPage } from '../../pages/equipment/EquipmentDetailPage';

describe('Phase 63A correction — neutral equation warnings', () => {
  it('checkOutputUnitRecognised on "kg" gives the new neutral text', () => {
    const warning = checkOutputUnitRecognised({ displayName: 'Old eq', outputUnit: 'kg' });
    expect(warning).toEqual({
      kind: 'unit',
      message:
        'Old eq has output unit "kg", which LIMS does not recognise. Values cannot be converted until this is corrected — choose an Output Unit from the list.',
    });
    expect(warning!.message).not.toMatch(/force/i);
  });

  it('checkDivisorAgreement with divisor 1000 says "values from this equation", never "forces"', () => {
    const warning = checkDivisorAgreement({ name: 'Eq A', divisor: 1000, outputUnit: 'N' });
    expect(warning).not.toBeNull();
    expect(warning!.kind).toBe('unit');
    expect(warning!.message).toContain('values from this equation');
    expect(warning!.message).not.toMatch(/force/i);
    expect(warning!.message).toContain('a factor of 1000');
  });

  it('a divisor of 1 and a recognised unit still give no warning', () => {
    expect(checkDivisorAgreement({ name: 'Eq A', divisor: 1, outputUnit: 'N' })).toBeNull();
    expect(checkOutputUnitRecognised({ displayName: 'Eq A', outputUnit: 'kN' })).toBeNull();
  });
});

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

const EQUIP_ID = 'CAL-DMN-001';

// A legacy "kg" equation, so the card's own unit warning is on screen too.
const LEGACY_EQUATION: ConversionEquation = {
  id: 'eq1',
  name: 'Old eq',
  inputUnit: 'V',
  outputUnit: 'kg',
  degree: 1,
  coefficients: [
    { value: 1, inputMode: 'decimal', raw: '1' },
    { value: 0, inputMode: 'decimal', raw: '0' },
  ],
  divisor: 1,
  createdBy: 'admin@lab.test',
  createdAt: new Date('2025-01-01'),
  updatedAt: new Date('2025-01-01'),
} as ConversionEquation;

const NEW_LABEL = 'ค่าความไม่แน่นอน (%)';
const NEW_HELP = 'ค่าจากใบ certificate ของมาตรฐานอ้างอิง — เว้นว่างได้หากไม่ใช้';

function seedEquipment() {
  store().set(`equipmentControl/${EQUIP_ID}`, {
    data: {
      name: 'Digital indicator',
      category: 'DMN',
      serialNumber: 'SN-001',
      location: 'Lab A',
      status: 'active',
      custodian: 'admin@lab.test',
      authorizedUsers: ['admin@lab.test'],
      requiresCalibration: true,
      externalProvider: false,
      registrationDate: '2025-01-01',
      nextCalibrationDate: '2099-01-01',
      createdAt: new Date('2025-01-01'),
    },
    version: 0,
  });
}

async function openAddEquation() {
  seedEquipment();
  vi.spyOn(conversionEquationService, 'subscribe').mockImplementation((_id, callback) => {
    callback([LEGACY_EQUATION]);
    return () => {};
  });
  render(
    React.createElement(
      MemoryRouter,
      { initialEntries: [`/equipment/${EQUIP_ID}`] },
      React.createElement(
        Routes,
        null,
        React.createElement(Route, { path: '/equipment/:id', element: React.createElement(EquipmentDetailPage) }),
      ),
    ),
  );
  fireEvent.click(await screen.findByRole('button', { name: /^Conversion Equations/ }));
  await screen.findByText('Old eq');
  fireEvent.click(screen.getByRole('button', { name: 'Add Equation' }));
  await screen.findByText('Add Conversion Equation');
}

describe('Phase 63A correction — uncertainty block texts', () => {
  beforeEach(() => {
    store().clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('Add Equation: the neutral label and help render; "Stage D" and "LCDB" appear nowhere', async () => {
    await openAddEquation();

    expect(screen.getByText(NEW_LABEL)).toBeTruthy();
    expect(screen.getByText(NEW_HELP)).toBeTruthy();

    const text = document.body.textContent ?? '';
    expect(text).not.toContain('Stage D');
    expect(text).not.toContain('LCDB');
    expect(text).not.toContain('Uncertainty Budget');
  });
});
