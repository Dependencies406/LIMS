/** @vitest-environment jsdom */
/**
 * phase63aEquationTexts.test.tsx
 *
 * Phase 63A Task 4e, on the REAL EquipmentDetailPage: the Conversion Equation
 * modal speaks of no load cell, force or unit example. The four new texts
 * render and none of the four old ones is in the document.
 *
 * The fake Firestore's onSnapshot never calls back, so the equation list is
 * fed through conversionEquationService.subscribe (spied) — one equation with
 * a legacy output unit "kg", whose Edit shows the unknown-unit option.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { ConversionEquation } from '../../../types';

vi.mock('../../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'admin1', email: 'admin@lab.test' }, isAdmin: true }),
}));

vi.mock('../../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

import * as firebaseMock from '../../../services/firebase';
import { conversionEquationService } from '../../../services/conversionEquationService';
import { EquipmentDetailPage } from '../EquipmentDetailPage';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

const EQUIP_ID = 'CAL-DMN-001';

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

const OLD_TEXTS = ['e.g. Load Cell Calibration Curve', 'e.g. mV/V, kN, N', '(not a known force unit)', 'e.g. 1, 1000, 9.81'];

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

async function openEquationsTab() {
  seedEquipment();
  vi.spyOn(conversionEquationService, 'subscribe').mockImplementation((_id, callback) => {
    callback([LEGACY_EQUATION]);
    return () => {};
  });
  render(
    <MemoryRouter initialEntries={[`/equipment/${EQUIP_ID}`]}>
      <Routes>
        <Route path="/equipment/:id" element={<EquipmentDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.click(await screen.findByRole('button', { name: /^Conversion Equations/ }));
  await screen.findByText('Old eq');
}

/** Every placeholder and every text in the document, so an old string is found wherever it is. */
function allText(): string {
  const placeholders = [...document.querySelectorAll('[placeholder]')].map((el) => el.getAttribute('placeholder'));
  return `${document.body.textContent ?? ''}\n${placeholders.join('\n')}`;
}

beforeEach(() => {
  store().clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Phase 63A — Conversion Equation texts', () => {
  it('Add Equation: the neutral placeholders render; no old text', async () => {
    await openEquationsTab();
    fireEvent.click(screen.getByRole('button', { name: 'Add Equation' }));
    await screen.findByText('Add Conversion Equation');

    expect(screen.getByPlaceholderText('e.g. Calibration curve')).toBeTruthy();
    expect(screen.getByPlaceholderText("Unit of the standard's reading")).toBeTruthy();
    expect(screen.getByPlaceholderText('e.g. 1')).toBeTruthy();
    for (const old of OLD_TEXTS) expect(allText()).not.toContain(old);
  });

  it('Edit an equation with output unit "kg": the option reads "kg (unknown unit)"; no old text', async () => {
    await openEquationsTab();
    fireEvent.click(screen.getByTitle('Edit'));
    await screen.findByText('Edit Conversion Equation');

    expect(screen.getByRole('option', { name: 'kg (unknown unit)' })).toBeTruthy();
    for (const old of OLD_TEXTS) expect(allText()).not.toContain(old);
  });
});
