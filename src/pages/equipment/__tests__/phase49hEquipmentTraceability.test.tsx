/** @vitest-environment jsdom */
/**
 * phase49hEquipmentTraceability.test.tsx
 *
 * Phase 49H Task 2, on the REAL EquipmentDetailPage with the real hook and
 * service over the fake Firestore: the Traceability box in the edit form is
 * saved (and clearing it saves ""), and the read view shows it.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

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
import { equipmentControlService } from '../../../services/equipmentControlService';
import { EquipmentDetailPage } from '../EquipmentDetailPage';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

const EQUIP_ID = 'CAL-FRC-003';

function seedEquipment(extra: Record<string, unknown> = {}) {
  store().set(`equipmentControl/${EQUIP_ID}`, {
    data: {
      name: 'Load cell 200 kN',
      category: 'FRC',
      manufacturer: 'Acme',
      model: 'LC-200',
      serialNumber: 'SN-003',
      location: 'Lab A',
      status: 'active',
      custodian: 'admin@lab.test',
      authorizedUsers: ['admin@lab.test'],
      requiresCalibration: true,
      externalProvider: false,
      capacity: '200 kN',
      registrationDate: '2025-01-01',
      nextCalibrationDate: '2099-01-01',
      createdAt: new Date('2025-01-01'),
      ...extra,
    },
    version: 0,
  });
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={[`/equipment/${EQUIP_ID}`]}>
      <Routes>
        <Route path="/equipment/:id" element={<EquipmentDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function traceabilityInput(): HTMLInputElement {
  const label = screen.getByText('Traceability', { selector: 'label' });
  return label.parentElement!.querySelector('input') as HTMLInputElement;
}

beforeEach(() => {
  store().clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('EquipmentDetailPage — Traceability (Phase 49H)', () => {
  it('typing "NIMT" and saving sends traceability: "NIMT", stores it, and the read view shows it', async () => {
    seedEquipment();
    const update = vi.spyOn(equipmentControlService, 'updateEquipment');
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    fireEvent.change(traceabilityInput(), { target: { value: 'NIMT' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0][0]).toBe(EQUIP_ID);
    expect(update.mock.calls[0][1]).toMatchObject({ traceability: 'NIMT' });
    await waitFor(() => expect(store().get(`equipmentControl/${EQUIP_ID}`)!.data.traceability).toBe('NIMT'));

    // Back on the read view: a Traceability row with the saved value.
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Save Changes' })).toBeNull());
    const readLabel = screen.getByText('Traceability');
    expect(readLabel.parentElement!.textContent).toContain('NIMT');
  });

  it('clearing the box saves "" so the old value does not stay', async () => {
    seedEquipment({ traceability: 'NIMT' });
    const update = vi.spyOn(equipmentControlService, 'updateEquipment');
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(traceabilityInput().value).toBe('NIMT');
    fireEvent.change(traceabilityInput(), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0][1]).toMatchObject({ traceability: '' });
    await waitFor(() => expect(store().get(`equipmentControl/${EQUIP_ID}`)!.data.traceability).toBe(''));
  });
});
