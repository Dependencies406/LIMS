/** @vitest-environment jsdom */
/**
 * phase49g2BuilderDirectionInputs.test.tsx
 *
 * Phase 49G2 Task 4, on the REAL builder page (fake Firestore):
 *   - the Directions card's "Direction inputs" list adds, edits and deletes
 *     inputs, upper-cases IDs and shows DIR_IN_<ID>
 *   - Save carries `directionInputs` into updateTemplate (read back from the store)
 *   - a template document with no `directionInputs` key loads as [] and saves []
 *   - Verify knows DIR_IN_* for an input added but not yet saved
 * and on the REAL MockupHarness:
 *   - one Test Data box per input feeds DIR_IN_* through parseDirectionInput
 *     (0.1 + 0 + 0.2 shows 0.3; a cleared box is awaiting input, not 0)
 *   - a template without direction inputs has no such box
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
];

const DIRECTIONS: RecorderTemplate['directions'] = [
  { id: 'T', label: 'Tension', enabledBy: 'TENS' },
  { id: 'C', label: 'Compression', enabledBy: 'COMP' },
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
          { id: 'Z', label: 'Zero sum', order: 1, type: 'formula', expression: 'DIR_IN_Z1 + DIR_IN_Z2 + DIR_IN_Z3' },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    recordInputs: RECORD_INPUTS,
    directions: DIRECTIONS,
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
  return screen.getByTestId('direction-inputs-list');
}

function addInput(list: HTMLElement, id: string, label: string) {
  fireEvent.click(within(list).getByText('+ Add direction input'));
  const index = within(list).getAllByLabelText('Direction input ID').length - 1;
  fireEvent.change(within(list).getAllByLabelText('Direction input ID')[index], { target: { value: id } });
  fireEvent.change(within(list).getAllByLabelText('Direction input label')[index], { target: { value: label } });
}

const ZEROS = [
  { id: 'Z1', label: 'Zero after Run 1' },
  { id: 'Z2', label: 'Zero after Run 2' },
  { id: 'Z3', label: 'Zero after Run 3' },
];

describe('Builder — Direction inputs list (Directions card)', () => {
  it('sits inside the Directions card, below the directions list, and starts empty', async () => {
    const list = await openSettings(await seedTemplate());
    const card = screen.getByTestId('directions-card');
    expect(card.contains(list)).toBe(true);
    expect(within(list).getByText('No direction inputs.')).toBeTruthy();
    // Below the directions list: the last direction row comes before the list.
    const lastDirection = within(card).getAllByLabelText('Direction ID').at(-1)!;
    expect(lastDirection.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('adds and edits inputs; IDs are upper-cased and DIR_IN_<ID> is shown', async () => {
    const list = await openSettings(await seedTemplate());
    addInput(list, 'z1', 'Zero after Run 1');
    addInput(list, 'Z2', 'Zero after Run 2');

    expect((within(list).getAllByLabelText('Direction input ID')[0] as HTMLInputElement).value).toBe('Z1');
    expect((within(list).getAllByLabelText('Direction input label')[1] as HTMLInputElement).value).toBe('Zero after Run 2');
    expect(within(list).getByText('DIR_IN_Z1')).toBeTruthy();
    expect(within(list).getByText('DIR_IN_Z2')).toBeTruthy();

    fireEvent.change(within(list).getAllByLabelText('Direction input label')[0], { target: { value: 'Zero, run 1' } });
    expect((within(list).getAllByLabelText('Direction input label')[0] as HTMLInputElement).value).toBe('Zero, run 1');
  });

  it('deletes an input', async () => {
    const list = await openSettings(await seedTemplate());
    addInput(list, 'Z1', 'Zero after Run 1');
    addInput(list, 'Z2', 'Zero after Run 2');
    fireEvent.click(within(list).getAllByLabelText('Delete direction input')[0]);
    expect(within(list).getAllByLabelText('Direction input ID')).toHaveLength(1);
    expect((within(list).getByLabelText('Direction input ID') as HTMLInputElement).value).toBe('Z2');
    expect(within(list).queryByText('DIR_IN_Z1')).toBeNull();
  });

  it('Save carries directionInputs to updateTemplate', async () => {
    const id = await seedTemplate();
    const list = await openSettings(id);
    for (const input of ZEROS) addInput(list, input.id, input.label);
    fireEvent.click(screen.getByText('Save'));

    await waitFor(() => expect(store().get(`recorderTemplates/${id}`)!.data.directionInputs).toEqual(ZEROS));
    expect((await recorderTemplateService.getTemplateById(id))!.directionInputs).toEqual(ZEROS);
  });

  it('a saved template loads its inputs into the list', async () => {
    const id = await seedTemplate({ directionInputs: ZEROS });
    const list = await openSettings(id);
    expect(within(list).getAllByLabelText('Direction input ID').map((el) => (el as HTMLInputElement).value)).toEqual([
      'Z1', 'Z2', 'Z3',
    ]);
  });

  it('a template document with no directionInputs key loads as [] and saves []', async () => {
    const id = await seedTemplate();
    const entry = store().get(`recorderTemplates/${id}`)!;
    const { directionInputs: _d, ...oldData } = entry.data;
    store().set(`recorderTemplates/${id}`, { data: oldData, version: entry.version });

    const list = await openSettings(id);
    expect(within(list).getByText('No direction inputs.')).toBeTruthy();
    fireEvent.click(screen.getByText('Save'));
    await waitFor(() => expect(store().get(`recorderTemplates/${id}`)!.data.directionInputs).toEqual([]));
  });

  it('Verify knows DIR_IN_* once the inputs are added (before Save), and not before', async () => {
    const list = await openSettings(await seedTemplate());
    fireEvent.click(screen.getByText('Verify'));
    expect((await screen.findAllByText(/'DIR_IN_Z1' is not a direction input in this template/)).length).toBeGreaterThan(0);

    for (const input of ZEROS) addInput(list, input.id, input.label);
    fireEvent.click(screen.getByText('Verify'));
    expect(await screen.findByText(/No issues found|publishable/i)).toBeTruthy();
  });
});

// ── Test Data: DIR_IN_* boxes ──────────────────────────────────────────────

function harnessTemplate(withInputs: boolean): RecorderTemplate {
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
          { id: 'Z', label: 'Zero sum', order: 1, type: 'formula', expression: withInputs ? 'DIR_IN_Z1 + DIR_IN_Z2 + DIR_IN_Z3' : 'DIR_IS_T' },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    recordInputs: RECORD_INPUTS,
    directions: DIRECTIONS,
    directionInputs: withInputs ? ZEROS : [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u',
    updatedBy: 'u',
  } as RecorderTemplate;
}

describe('Test Data — direction input boxes', () => {
  it('one box per input, labelled DIR_IN_<ID>, next to "Preview as direction"', () => {
    render(<MockupHarness template={harnessTemplate(true)} />);
    for (const id of ['Z1', 'Z2', 'Z3']) {
      expect((screen.getByLabelText(`DIR_IN_${id}`) as HTMLInputElement).value).toBe('');
    }
    const select = screen.getByLabelText('Preview as direction');
    expect(select.closest('div')!.parentElement!.contains(screen.getByLabelText('DIR_IN_Z1'))).toBe(true);
  });

  it('feeds DIR_IN_*: 0.1 + 0 + 0.2 shows 0.3; clearing Z2 shows awaiting input, not 0.1 + 0.2', () => {
    render(<MockupHarness template={harnessTemplate(true)} />);
    // Phase 49L: a typed reading, so the row holds data and is evaluated.
    fireEvent.change(screen.getByLabelText('M_R (row 1)'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('DIR_IN_Z1'), { target: { value: '0.1' } });
    fireEvent.change(screen.getByLabelText('DIR_IN_Z2'), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText('DIR_IN_Z3'), { target: { value: '0.2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Evaluate' }));
    expect(screen.getByTestId('M_Z-row0').textContent).toBe('0.3');

    fireEvent.change(screen.getByLabelText('DIR_IN_Z2'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Evaluate' }));
    const cell = screen.getByTestId('M_Z-row0');
    expect(cell.textContent).toBe('…');
    expect(cell.querySelector('span')!.getAttribute('title')).toBe('DIR_IN_Z2 has no value yet.');
  });

  it('text that is not a number reads awaiting input too', () => {
    render(<MockupHarness template={harnessTemplate(true)} />);
    fireEvent.change(screen.getByLabelText('M_R (row 1)'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('DIR_IN_Z1'), { target: { value: 'abc' } });
    fireEvent.change(screen.getByLabelText('DIR_IN_Z2'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('DIR_IN_Z3'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Evaluate' }));
    expect(screen.getByTestId('M_Z-row0').querySelector('span')!.getAttribute('title')).toBe('DIR_IN_Z1 has no value yet.');
  });

  it('is not offered for a template without direction inputs', () => {
    render(<MockupHarness template={harnessTemplate(false)} />);
    expect(screen.queryByLabelText(/^DIR_IN_/)).toBeNull();
  });
});
