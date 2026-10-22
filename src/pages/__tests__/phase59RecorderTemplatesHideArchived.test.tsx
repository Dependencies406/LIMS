/** @vitest-environment jsdom */
/**
 * Phase 59 — Recorder Templates list: archived templates are hidden.
 *
 * Renders the REAL RecorderTemplatesListPage. Unticked (default) shows draft +
 * active; ticking "Show archived templates" shows ONLY the archived ones.
 * Archive / Delete / Edit buttons keep their existing rules.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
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

import { recorderTemplateService } from '../../services/recorderTemplateService';
import { certificateNumberConfigService } from '../../services/certificateNumberConfigService';
import { RecorderTemplatesListPage } from '../RecorderTemplatesListPage';

function tpl(id: string, name: string, status: RecorderTemplate['status']): RecorderTemplate {
  return {
    id,
    name,
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: [], separator: '-', includeYear: true, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [],
    summaryFields: [],
    customFunctions: [],
    status,
    version: status === 'draft' ? 0 : 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as RecorderTemplate;
}

const DRAFT = 'Draft Template';
const ACTIVE = 'Active Template';
const ARCHIVED = 'Archived Template';

async function renderPage(templates: RecorderTemplate[]) {
  vi.spyOn(recorderTemplateService, 'getAllTemplates').mockResolvedValue(templates);
  vi.spyOn(certificateNumberConfigService, 'getActiveConfigs').mockResolvedValue([]);
  render(
    <MemoryRouter>
      <RecorderTemplatesListPage />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull());
}

const checkbox = () => screen.getByLabelText('Show archived templates') as HTMLInputElement;
const rowOf = (name: string) => screen.getByText(name).closest('div.rounded-xl') as HTMLElement;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Phase 59 — Recorder Templates hide archived', () => {
  beforeEach(() => {
    // fresh spies per test via renderPage
  });

  const all = () => [tpl('t1', DRAFT, 'draft'), tpl('t2', ACTIVE, 'active'), tpl('t3', ARCHIVED, 'archived')];

  it('a. default: draft and active shown, archived hidden, checkbox unticked', async () => {
    await renderPage(all());
    expect(screen.getByText(DRAFT)).toBeTruthy();
    expect(screen.getByText(ACTIVE)).toBeTruthy();
    expect(screen.queryByText(ARCHIVED)).toBeNull();
    expect(screen.queryByText('archived')).toBeNull();
    expect(checkbox().checked).toBe(false);
  });

  it('b. tick: only the archived template is shown', async () => {
    await renderPage(all());
    fireEvent.click(checkbox());
    expect(checkbox().checked).toBe(true);
    expect(screen.getByText(ARCHIVED)).toBeTruthy();
    expect(screen.queryByText(DRAFT)).toBeNull();
    expect(screen.queryByText(ACTIVE)).toBeNull();
  });

  it('c. untick again: back to draft and active', async () => {
    await renderPage(all());
    fireEvent.click(checkbox());
    fireEvent.click(checkbox());
    expect(checkbox().checked).toBe(false);
    expect(screen.getByText(DRAFT)).toBeTruthy();
    expect(screen.getByText(ACTIVE)).toBeTruthy();
    expect(screen.queryByText(ARCHIVED)).toBeNull();
  });

  it('d. no archived templates and ticked: "No archived templates", others hidden', async () => {
    await renderPage([tpl('t1', DRAFT, 'draft'), tpl('t2', ACTIVE, 'active')]);
    expect(screen.queryByText('No archived templates')).toBeNull();
    fireEvent.click(checkbox());
    expect(screen.getByText('No archived templates')).toBeTruthy();
    expect(screen.queryByText(DRAFT)).toBeNull();
    expect(screen.queryByText(ACTIVE)).toBeNull();
  });

  it('e. zero templates at all: "No recorder templates yet" is unchanged', async () => {
    await renderPage([]);
    expect(screen.getByText('No recorder templates yet')).toBeTruthy();
    expect(screen.queryByLabelText('Show archived templates')).toBeNull();
  });

  it('f. Archive stays on the active row, Delete on the draft row, Edit on both', async () => {
    await renderPage(all());
    const activeRow = within(rowOf(ACTIVE));
    const draftRow = within(rowOf(DRAFT));
    expect(activeRow.getByRole('button', { name: 'Archive' })).toBeTruthy();
    expect(activeRow.queryByRole('button', { name: 'Delete' })).toBeNull();
    expect(draftRow.getByRole('button', { name: 'Delete' })).toBeTruthy();
    expect(draftRow.queryByRole('button', { name: 'Archive' })).toBeNull();
    expect(activeRow.getByRole('button', { name: 'Edit' })).toBeTruthy();
    expect(draftRow.getByRole('button', { name: 'Edit' })).toBeTruthy();
  });
});
