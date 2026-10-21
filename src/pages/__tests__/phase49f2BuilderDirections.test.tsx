/** @vitest-environment jsdom */
/**
 * phase49f2BuilderDirections.test.tsx
 *
 * Phase 49F2 Task 2, on the REAL builder page (fake Firestore):
 *   - the Settings tab's Directions card adds, edits and deletes directions,
 *     shows DIR_IS_<ID>, and offers only checkbox record inputs as "Turned on by"
 *   - Save carries `directions` into updateTemplate (read back from the store)
 *   - a template document with no `directions` key loads as [] and saves []
 *   - Verify knows DIR_IS_* for a direction added but not yet saved
 * and Task 2d, on the REAL MockupHarness:
 *   - "Preview as direction" feeds DIR_IS_* (1 for the chosen one, 0 for the rest)
 *   - a template without directions has no such select
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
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
import { RecorderTemplateBuilderPage, MockupHarness } from '../RecorderTemplateBuilderPage';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
  window.sessionStorage.clear();
});
afterEach(cleanup);

const RECORD_INPUTS: RecorderTemplate['recordInputs'] = [
  { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
  { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
  { id: 'NOTE', label: 'Note', type: 'text' },
];

async function seedTemplate(overrides: Partial<RecorderTemplate> = {}): Promise<string> {
  return recorderTemplateService.createTemplate({
    name: 'test',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['CTM'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'M', label: 'Measurements', order: 0,
        columns: [
          { id: 'R', label: 'Reading', order: 0, type: 'number' },
          { id: 'K', label: 'Code', order: 1, type: 'formula', expression: '1 if DIR_IS_T == 1 else 2' },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    recordInputs: RECORD_INPUTS,
    createdBy: 'admin1',
    updatedBy: 'admin1',
    ...overrides,
  } as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>);
}

async function openSettings(id: string) {
  render(
    <MemoryRouter initialEntries={[`/recorder-templates/${id}`]}>
      <Routes>
        <Route path="/recorder-templates/:templateId" element={<RecorderTemplateBuilderPage />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByLabelText('Sections tab');
  fireEvent.click(screen.getByLabelText('Settings tab'));
  return screen.getByTestId('directions-card');
}

function addDirection(card: HTMLElement, id: string, label: string, enabledBy: string) {
  fireEvent.click(within(card).getByText('+ Add direction'));
  const index = within(card).getAllByLabelText('Direction ID').length - 1;
  fireEvent.change(within(card).getAllByLabelText('Direction ID')[index], { target: { value: id } });
  fireEvent.change(within(card).getAllByLabelText('Direction label')[index], { target: { value: label } });
  fireEvent.change(within(card).getAllByLabelText('Direction turned on by')[index], { target: { value: enabledBy } });
}

describe('Builder — Directions card (Settings tab)', () => {
  it('sits directly below Record inputs, and starts empty', async () => {
    const card = await openSettings(await seedTemplate());
    expect(within(card).getByText('No directions.')).toBeTruthy();
    const recordInputsCard = screen.getByText('Record inputs').closest('.rounded-xl')!;
    expect(recordInputsCard.nextElementSibling).toBe(card);
  });

  it('adds and edits directions; IDs are upper-cased and DIR_IS_<ID> is shown', async () => {
    const card = await openSettings(await seedTemplate());
    addDirection(card, 't', 'Tension', 'TENS');
    addDirection(card, 'C', 'Compression', 'COMP');

    expect((within(card).getAllByLabelText('Direction ID')[0] as HTMLInputElement).value).toBe('T');
    expect((within(card).getAllByLabelText('Direction label')[1] as HTMLInputElement).value).toBe('Compression');
    expect((within(card).getAllByLabelText('Direction turned on by')[1] as HTMLSelectElement).value).toBe('COMP');
    expect(within(card).getByText('DIR_IS_T')).toBeTruthy();
    expect(within(card).getByText('DIR_IS_C')).toBeTruthy();
  });

  it('"Turned on by" lists the checkbox record inputs only', async () => {
    const card = await openSettings(await seedTemplate());
    fireEvent.click(within(card).getByText('+ Add direction'));
    const options = Array.from((within(card).getByLabelText('Direction turned on by') as HTMLSelectElement).options).map((o) => o.value);
    expect(options).toEqual(['', 'TENS', 'COMP']);
  });

  it('deletes a direction', async () => {
    const card = await openSettings(await seedTemplate());
    addDirection(card, 'T', 'Tension', 'TENS');
    addDirection(card, 'C', 'Compression', 'COMP');
    fireEvent.click(within(card).getAllByLabelText('Delete direction')[0]);
    expect(within(card).getAllByLabelText('Direction ID')).toHaveLength(1);
    expect((within(card).getByLabelText('Direction ID') as HTMLInputElement).value).toBe('C');
    expect(within(card).queryByText('DIR_IS_T')).toBeNull();
  });

  it('Save carries directions to updateTemplate', async () => {
    const id = await seedTemplate();
    const card = await openSettings(id);
    addDirection(card, 'T', 'Tension', 'TENS');
    addDirection(card, 'C', 'Compression', 'COMP');
    fireEvent.click(screen.getByText('Save'));

    await waitFor(() =>
      expect(store().get(`recorderTemplates/${id}`)!.data.directions).toEqual([
        { id: 'T', label: 'Tension', enabledBy: 'TENS' },
        { id: 'C', label: 'Compression', enabledBy: 'COMP' },
      ]),
    );
    expect((await recorderTemplateService.getTemplateById(id))!.directions).toHaveLength(2);
  });

  it('a saved template loads its directions into the card', async () => {
    const id = await seedTemplate({ directions: [{ id: 'T', label: 'Tension', enabledBy: 'TENS' }] });
    const card = await openSettings(id);
    expect((within(card).getByLabelText('Direction label') as HTMLInputElement).value).toBe('Tension');
  });

  it('a template document with no directions key loads as [] and saves []', async () => {
    const id = await seedTemplate();
    const entry = store().get(`recorderTemplates/${id}`)!;
    const { directions: _d, ...oldData } = entry.data;
    store().set(`recorderTemplates/${id}`, { data: oldData, version: entry.version });

    const card = await openSettings(id);
    expect(within(card).getByText('No directions.')).toBeTruthy();
    fireEvent.click(screen.getByText('Save'));
    await waitFor(() => expect(store().get(`recorderTemplates/${id}`)!.data.directions).toEqual([]));
  });

  it('Verify knows DIR_IS_T once direction T is added (before Save), and not before', async () => {
    const card = await openSettings(await seedTemplate());
    fireEvent.click(screen.getByText('Verify'));
    expect(await screen.findByText(/DIR_IS_T/)).toBeTruthy();

    addDirection(card, 'T', 'Tension', 'TENS');
    fireEvent.click(screen.getByText('Verify'));
    expect(await screen.findByText(/No issues found|publishable/i)).toBeTruthy();
  });
});

// ── Test Data: "Preview as direction" ──────────────────────────────────────

function harnessTemplate(withDirections: boolean): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'T',
    equipmentTypeId: 'eq1',
    roundCount: 0,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['T'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'M', label: 'M', order: 0,
        columns: [
          { id: 'R', label: 'Reading', order: 0, type: 'number' },
          { id: 'K', label: 'Code', order: 1, type: 'formula', expression: '1 if DIR_IS_T == 1 else 2' },
          { id: 'C', label: 'Is C', order: 2, type: 'formula', expression: 'DIR_IS_C' },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    recordInputs: RECORD_INPUTS,
    directions: withDirections
      ? [
          { id: 'T', label: 'Tension', enabledBy: 'TENS' },
          { id: 'C', label: 'Compression', enabledBy: 'COMP' },
        ]
      : [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u',
    updatedBy: 'u',
  } as RecorderTemplate;
}

describe('Test Data — Preview as direction', () => {
  it('T gives 1 (DIR_IS_C 0); C gives 2 (DIR_IS_C 1)', () => {
    render(<MockupHarness template={harnessTemplate(true)} />);
    const select = screen.getByLabelText('Preview as direction') as HTMLSelectElement;
    expect(select.value).toBe('T'); // the first direction until another is chosen
    // Phase 49L: a typed reading, so the row holds data and is evaluated.
    fireEvent.change(screen.getByLabelText('M_R (row 1)'), { target: { value: '5' } });

    fireEvent.click(screen.getByRole('button', { name: 'Evaluate' }));
    expect(screen.getByTestId('M_K-row0').textContent).toBe('1');
    expect(screen.getByTestId('M_C-row0').textContent).toBe('0');

    fireEvent.change(select, { target: { value: 'C' } });
    fireEvent.click(screen.getByRole('button', { name: 'Evaluate' }));
    expect(screen.getByTestId('M_K-row0').textContent).toBe('2');
    expect(screen.getByTestId('M_C-row0').textContent).toBe('1');
  });

  it('is not offered for a template without directions', () => {
    render(<MockupHarness template={harnessTemplate(false)} />);
    expect(screen.queryByLabelText('Preview as direction')).toBeNull();
  });
});
