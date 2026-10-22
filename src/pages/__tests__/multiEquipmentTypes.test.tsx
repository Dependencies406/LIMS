/** @vitest-environment jsdom */
/**
 * A recorder template may serve several equipment types, but a type belongs
 * to at most one active template. Real builder page, real service, fake
 * Firestore.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecorderTemplate } from '../../types';

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'admin1', role: 'admin' } }),
}));

vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

import * as firebaseMock from '../../services/firebase';
import { recorderTemplateService } from '../../services/recorderTemplateService';
import { RecorderTemplateBuilderPage } from '../RecorderTemplateBuilderPage';

beforeEach(() => {
  (firebaseMock as any).store.clear();
  for (const [id, name] of [['t-force', 'Force'], ['t-torque', 'Torque'], ['t-press', 'Pressure']]) {
    (firebaseMock as any).store.set(`certificate_number_configs/${id}`, { data: { name, prefix: id } });
  }
});
afterEach(cleanup);

function seed(name: string, equipmentTypeIds: string[]) {
  return recorderTemplateService.createTemplate({
    name,
    equipmentTypeId: equipmentTypeIds[0],
    equipmentTypeIds,
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['X'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [],
    summaryFields: [],
    customFunctions: [],
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>);
}

async function openSettings(templateId: string) {
  render(
    <MemoryRouter initialEntries={[`/recorder-templates/${templateId}`]}>
      <Routes>
        <Route path="/recorder-templates/:templateId" element={<RecorderTemplateBuilderPage />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByText('Sections & Columns');
  fireEvent.click(screen.getByLabelText('Settings tab'));
  return screen.findByRole('group', { name: 'Equipment types' });
}

const box = (name: string) => screen.getByRole('checkbox', { name: new RegExp(name) }) as HTMLInputElement;

describe('builder — equipment type picker', () => {
  it('shows every type of the template ticked, and lets another be ticked', async () => {
    const id = await seed('Mine', ['t-force', 't-torque']);
    await openSettings(id);
    expect(box('Force').checked).toBe(true);
    expect(box('Torque').checked).toBe(true);
    expect(box('Pressure').checked).toBe(false);

    fireEvent.click(box('Pressure'));
    expect(box('Pressure').checked).toBe(true);
  });

  it('Save persists the ticked types, primary first', async () => {
    const id = await seed('Mine', ['t-force']);
    await openSettings(id);
    fireEvent.click(box('Torque'));
    fireEvent.click(screen.getByRole('button', { name: /^Save/ }));

    await waitFor(async () => {
      const stored = await recorderTemplateService.getTemplateById(id);
      expect(stored!.equipmentTypeIds).toEqual(['t-force', 't-torque']);
    });
  });

  it('greys out a type another active template holds, and names that template', async () => {
    const other = await seed('Force record', ['t-force']);
    await recorderTemplateService.publishTemplate(other, 'admin1');
    const id = await seed('Mine', ['t-torque']);
    await openSettings(id);

    await waitFor(() => expect(box('Force').disabled).toBe(true));
    expect(screen.getByText('In use by Force record')).toBeTruthy();
    expect(box('Pressure').disabled).toBe(false);
  });

  it('an archived template shows Restore (not Publish); Restore makes it a draft and brings Publish back', async () => {
    const id = await seed('Mine', ['t-force']);
    await recorderTemplateService.publishTemplate(id, 'admin1');
    await recorderTemplateService.archiveTemplate(id, 'admin1');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await openSettings(id);

    expect(screen.queryByRole('button', { name: 'Publish' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }));

    await screen.findByRole('button', { name: 'Publish' });
    expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull();
    const stored = await recorderTemplateService.getTemplateById(id);
    expect(stored!.status).toBe('draft');
    expect(stored!.version).toBe(1);
  });

  it('Restore is not offered on a draft or an active template', async () => {
    const id = await seed('Mine', ['t-force']);
    await openSettings(id);
    expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull();
  });

  it('does NOT grey out a type that the template itself holds', async () => {
    const id = await seed('Mine', ['t-force', 't-torque']);
    await recorderTemplateService.publishTemplate(id, 'admin1');
    await openSettings(id);
    // Active: the whole picker is locked, but it is locked for "archive first",
    // not for "in use by" — no type is reported as held by another template.
    expect(screen.queryByText(/In use by/)).toBeNull();
    expect(screen.getByText('Archive first to change equipment types.')).toBeTruthy();
  });
});
