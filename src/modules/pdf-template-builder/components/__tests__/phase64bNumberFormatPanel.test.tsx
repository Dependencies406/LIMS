/** @vitest-environment jsdom */
/**
 * phase64bNumberFormatPanel.test.tsx
 *
 * Phase 64B Task 4 — the record-table panel shows a `columnNumberFormat`
 * entry the certificate script set (`mode`) as grey text instead of the
 * Decimals input and the "E" checkbox: "Resolution (r)" or "2 sig. fig.",
 * titled "Set by the certificate script". No control edits or removes it;
 * a column without a mode keeps its Decimals input.
 *
 * Record-table setup from phase54c1BuilderControls.test.tsx.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import type { RecorderTemplate } from '../../../../types';
import type { RecordTableColumnNumberFormat, RecordTableElement } from '../../types';

afterEach(() => {
  cleanup();
  hoisted.getAllTemplates.mockReset();
});

const hoisted = vi.hoisted(() => ({
  getAllTemplates: vi.fn(),
}));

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
  getDataSourceDiscovery: () => ({ getAllDataSources: () => [], getDataSource: () => undefined }),
}));

import { ElementPropertiesPanel } from '../ElementPropertiesPanel';

function template(): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'Crosshead',
    equipmentTypeId: 'eqtype1',
    roundCount: 2,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['C'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'CLS', label: 'Classification', order: 0,
        columns: [
          { id: 'A', label: 'Machine reading', order: 0, type: 'number' },
          { id: 'EP', label: 'Relative Error', order: 1, type: 'formula', expression: '0' },
          { id: 'EMM', label: 'Error mm', order: 2, type: 'formula', expression: '0' },
        ],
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
  } as RecorderTemplate;
}

const RESOLUTION: RecordTableColumnNumberFormat = { decimals: 0, mode: 'uucResolution' };
const SIGNIFICANT: RecordTableColumnNumberFormat = { decimals: 0, mode: 'significant2' };

/** One column of each mode and one { decimals: 3 } column, all printed. */
function table(): RecordTableElement {
  return {
    id: 'rt1', type: 'record-table', x: 0, y: 0, width: 400,
    recorderTemplateId: 'tpl1', columns: ['CLS_A', 'CLS_EP', 'CLS_EMM'],
    columnNumberFormat: { CLS_A: RESOLUTION, CLS_EP: SIGNIFICANT, CLS_EMM: { decimals: 3 } },
  } as RecordTableElement;
}

async function renderTablePanel(element: RecordTableElement) {
  hoisted.getAllTemplates.mockResolvedValue([template()]);
  const onUpdate = vi.fn();
  render(<ElementPropertiesPanel element={element} onUpdate={onUpdate} />);
  await waitFor(() => expect(screen.getByText('Columns')).toBeTruthy());
  return onUpdate;
}

describe('record table: a mode set by the certificate script is shown, not editable', () => {
  it('each mode column shows its text and title, with no Decimals or E control', async () => {
    await renderTablePanel(table());
    const resolution = screen.getByText('Resolution (r)');
    const significant = screen.getByText('2 sig. fig.');
    expect(resolution.getAttribute('title')).toBe('Set by the certificate script');
    expect(significant.getAttribute('title')).toBe('Set by the certificate script');
    for (const label of ['Machine reading', 'Relative Error']) {
      expect(screen.queryByLabelText(`Decimals ${label}`)).toBeNull();
      expect(screen.queryByLabelText(`Scientific ${label}`)).toBeNull();
    }
  });

  it('the { decimals: 3 } column keeps its Decimals input showing 3, and its E box', async () => {
    await renderTablePanel(table());
    expect((screen.getByLabelText('Decimals Error mm') as HTMLInputElement).value).toBe('3');
    expect((screen.getByLabelText('Scientific Error mm') as HTMLInputElement).disabled).toBe(false);
  });

  it('changing other properties keeps both mode entries unchanged', async () => {
    const onUpdate = await renderTablePanel(table());

    fireEvent.change(screen.getByLabelText('Decimals Error mm'), { target: { value: '4' } });
    expect(onUpdate).toHaveBeenLastCalledWith({
      columnNumberFormat: { CLS_A: RESOLUTION, CLS_EP: SIGNIFICANT, CLS_EMM: { decimals: 4 } },
    });

    fireEvent.click(screen.getByLabelText('Scientific Error mm'));
    expect(onUpdate).toHaveBeenLastCalledWith({
      columnNumberFormat: { CLS_A: RESOLUTION, CLS_EP: SIGNIFICANT, CLS_EMM: { decimals: 3, scientific: true } },
    });

    fireEvent.change(screen.getByLabelText('Decimals Error mm'), { target: { value: '' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ columnNumberFormat: { CLS_A: RESOLUTION, CLS_EP: SIGNIFICANT } });

    fireEvent.change(screen.getByLabelText('Align Machine reading'), { target: { value: 'center' } });
    const last = onUpdate.mock.calls[onUpdate.mock.calls.length - 1][0];
    expect(last).toEqual({ columnAlign: { CLS_A: 'center' } });
    expect(Object.hasOwn(last, 'columnNumberFormat')).toBe(false);
  });
});
