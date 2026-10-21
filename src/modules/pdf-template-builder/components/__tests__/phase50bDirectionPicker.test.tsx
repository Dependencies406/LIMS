/** @vitest-environment jsdom */
/**
 * Phase 50B Task 4 — the record-table panel's Direction dropdown.
 *
 * A recorder template with directions (Tension / Compression…) keeps each
 * direction's points apart, so a record-table element has to say which one it
 * prints (`directionId`). Same setup as ElementPropertiesPanel.test.tsx: the
 * recorder template list is mocked, the panel is rendered on its own.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import type { RecorderTemplate } from '../../../../types';
import type { RecordTableElement } from '../../types';

const hoisted = vi.hoisted(() => ({
  getAllTemplates: vi.fn(),
}));

afterEach(() => {
  cleanup();
  hoisted.getAllTemplates.mockReset();
});

vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'u1', role: 'admin' } }),
}));

vi.mock('../../../../services/recorderTemplateService', () => ({
  recorderTemplateService: { getAllTemplates: hoisted.getAllTemplates },
}));

vi.mock('../../../../services/spreadsheetTemplateService', () => ({
  getAvailableTemplates: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../../../services/dataSourceDiscoveryService', () => ({
  getDataSourceDiscovery: () => ({
    getAllDataSources: () => [],
    getDataSource: () => undefined,
  }),
}));

import { ElementPropertiesPanel } from '../ElementPropertiesPanel';

const NOTE = 'Pick a direction — this table prints nothing until one is chosen.';

function template(id: string, name: string, overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id,
    name,
    equipmentTypeId: 'eqtype1',
    roundCount: 2,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['UTM'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'CAL', label: 'Calibration', order: 0,
        columns: [{ id: 'R1', label: 'Round 1', order: 0, type: 'number' }],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    status: 'active',
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
    ...overrides,
  } as RecorderTemplate;
}

const WITH_DIRECTIONS = template('force', 'Force ISO 7500-1', {
  directions: [
    { id: 'T', label: 'Tension', enabledBy: 'TENS' },
    { id: 'C', label: 'Compression', enabledBy: 'COMP' },
  ],
});
const WITHOUT_DIRECTIONS = template('utm', 'UTM');

function element(overrides: Partial<RecordTableElement> = {}): RecordTableElement {
  return {
    id: 'rt1',
    type: 'record-table',
    x: 0,
    y: 0,
    width: 400,
    recorderTemplateId: 'force',
    ...overrides,
  } as RecordTableElement;
}

async function renderPanel(el: RecordTableElement) {
  hoisted.getAllTemplates.mockResolvedValue([WITH_DIRECTIONS, WITHOUT_DIRECTIONS]);
  const onUpdate = vi.fn();
  render(<ElementPropertiesPanel element={el} onUpdate={onUpdate} />);
  // The panel shows "Refreshing…" while the recorder template list loads.
  await waitFor(() => expect(screen.getByText('Refresh list')).toBeTruthy());
  return onUpdate;
}

/** The Direction dropdown, found through its label. */
function directionSelect(): HTMLSelectElement {
  return screen.getByText('Direction').parentElement!.querySelector('select') as HTMLSelectElement;
}

function templateSelect(): HTMLSelectElement {
  return screen.getByText('— Select a recorder template —').closest('select') as HTMLSelectElement;
}

describe('ElementPropertiesPanel — record-table Direction dropdown (Phase 50B)', () => {
  it('a template with directions shows a Direction dropdown: "— choose a direction —", then one option per direction label', async () => {
    await renderPanel(element());
    const options = Array.from(directionSelect().options).map((o) => ({ value: o.value, text: o.text }));
    expect(options).toEqual([
      { value: '', text: '— choose a direction —' },
      { value: 'T', text: 'Tension' },
      { value: 'C', text: 'Compression' },
    ]);
  });

  it('with none chosen, shows the amber note', async () => {
    await renderPanel(element());
    const note = screen.getByText(NOTE);
    expect(note.className).toContain('amber');
    expect(directionSelect().value).toBe('');
  });

  it('choosing a direction writes its id to the element', async () => {
    const onUpdate = await renderPanel(element());
    fireEvent.change(directionSelect(), { target: { value: 'C' } });
    expect(onUpdate).toHaveBeenCalledWith({ directionId: 'C' });
  });

  it('with a direction chosen, shows it selected and no amber note', async () => {
    await renderPanel(element({ directionId: 'T' }));
    expect(directionSelect().value).toBe('T');
    expect(screen.queryByText(NOTE)).toBeNull();
  });

  it('going back to "— choose a direction —" clears the id', async () => {
    const onUpdate = await renderPanel(element({ directionId: 'T' }));
    fireEvent.change(directionSelect(), { target: { value: '' } });
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(Object.keys(onUpdate.mock.calls[0][0])).toEqual(['directionId']);
    expect(onUpdate.mock.calls[0][0].directionId).toBeUndefined();
  });

  it('changing the recorder template also clears directionId', async () => {
    const onUpdate = await renderPanel(element({ directionId: 'T' }));
    fireEvent.change(templateSelect(), { target: { value: 'utm' } });
    expect(onUpdate).toHaveBeenCalledTimes(1);
    const update = onUpdate.mock.calls[0][0];
    // The key must be PRESENT (set to undefined), or the old id would survive the merge.
    expect(Object.keys(update).sort()).toEqual(['columns', 'directionId', 'recorderTemplateId', 'sections']);
    expect(update.recorderTemplateId).toBe('utm');
    expect(update.directionId).toBeUndefined();
  });

  it('a template WITHOUT directions shows no Direction dropdown and no note', async () => {
    await renderPanel(element({ recorderTemplateId: 'utm' }));
    expect(screen.queryByText('Direction')).toBeNull();
    expect(screen.queryByText(NOTE)).toBeNull();
  });

  it('no recorder template chosen shows no Direction dropdown', async () => {
    await renderPanel(element({ recorderTemplateId: undefined }));
    expect(screen.queryByText('Direction')).toBeNull();
    expect(screen.queryByText(NOTE)).toBeNull();
  });

  it('a stored id the template no longer lists stays visible and selected, instead of the panel silently showing "choose"', async () => {
    await renderPanel(element({ directionId: 'GONE' }));
    expect(directionSelect().value).toBe('GONE');
    expect(Array.from(directionSelect().options).map((o) => o.text)).toContain('GONE (not in this template)');
    expect(screen.queryByText(NOTE)).toBeNull();
  });
});
