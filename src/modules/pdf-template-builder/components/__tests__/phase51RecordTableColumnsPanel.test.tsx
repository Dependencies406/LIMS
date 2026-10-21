/** @vitest-environment jsdom */
/**
 * Phase 51 Task 3 — the record-table Properties panel: the "Column Width"
 * choice (Auto / Equal / Custom), and beside each CHECKED column an "Align"
 * select and, in Custom only, a "% width" input; under the list in Custom, the
 * Total line and a note per column narrower than 36 pt.
 *
 * Mocks follow ElementPropertiesPanel.test.tsx.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import type { RecorderTemplate } from '../../../../types';
import type { RecordTableElement } from '../../types';

afterEach(() => {
  cleanup();
  hoisted.getAllTemplates.mockClear();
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
  getDataSourceDiscovery: () => ({
    getAllDataSources: () => [],
    getDataSource: () => undefined,
  }),
}));

import { ElementPropertiesPanel } from '../ElementPropertiesPanel';

function template(): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'UTM',
    equipmentTypeId: 'eqtype1',
    roundCount: 2,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['UTM'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'CAL', label: 'Calibration', order: 0,
        columns: [
          { id: 'R1', label: 'Round 1', order: 0, type: 'number' },
          { id: 'R2', label: 'Round 2', order: 1, type: 'number' },
        ],
      },
      {
        id: 'NOTE', label: 'Notes', order: 1,
        columns: [{ id: 'REM', label: 'Remark', order: 0, type: 'text' }],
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

/** Round 1 and Round 2 checked, Remark unchecked. */
function baseElement(overrides: Partial<RecordTableElement> = {}): RecordTableElement {
  return {
    id: 'rt1',
    type: 'record-table',
    x: 0,
    y: 0,
    width: 400,
    recorderTemplateId: 'tpl1',
    columns: ['CAL_R1', 'CAL_R2'],
    ...overrides,
  } as RecordTableElement;
}

async function renderPanel(element: RecordTableElement, onUpdate = vi.fn()) {
  hoisted.getAllTemplates.mockResolvedValue([template()]);
  render(<ElementPropertiesPanel element={element} onUpdate={onUpdate} />);
  await waitFor(() => expect(screen.getByText('Columns')).toBeTruthy());
  return onUpdate;
}

/** A Column Width radio, by its option label ("Auto" is also an Align option, so the text alone is ambiguous). */
const radio = (label: string) =>
  Array.from(document.querySelectorAll<HTMLInputElement>('input[name="record-table-column-width-mode-rt1"]'))
    .find((input) => input.closest('label')!.textContent!.startsWith(label))!;

describe('Column Width (Phase 51)', () => {
  it('is shown with Auto checked by default, above Overflow Handling', async () => {
    await renderPanel(baseElement());
    const columnWidth = screen.getByText('Column Width');
    const overflow = screen.getByText('Overflow Handling');
    expect(columnWidth.compareDocumentPosition(overflow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(radio('Auto').checked).toBe(true);
  });

  it('the radio saves the mode', async () => {
    const onUpdate = await renderPanel(baseElement());
    fireEvent.click(radio('Equal'));
    expect(onUpdate).toHaveBeenCalledWith({ columnWidthMode: 'equal' });
    fireEvent.click(radio('Custom'));
    expect(onUpdate).toHaveBeenCalledWith({ columnWidthMode: 'custom' });
  });

  it('the % width input shows only in Custom, and only beside checked columns', async () => {
    await renderPanel(baseElement({ columnWidthMode: 'equal' }));
    expect(screen.queryByLabelText('% width Round 1')).toBeNull();
    cleanup();

    await renderPanel(baseElement({ columnWidthMode: 'custom' }));
    expect(screen.getByLabelText('% width Round 1')).toBeTruthy();
    expect(screen.getByLabelText('% width Round 2')).toBeTruthy();
    expect(screen.queryByLabelText('% width Remark')).toBeNull();
  });

  it('typing a % saves it; blank removes the entry', async () => {
    const onUpdate = await renderPanel(baseElement({ columnWidthMode: 'custom', columnWidthPercents: { CAL_R2: 70 } }));
    fireEvent.change(screen.getByLabelText('% width Round 1'), { target: { value: '30' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ columnWidthPercents: { CAL_R2: 70, CAL_R1: 30 } });

    fireEvent.change(screen.getByLabelText('% width Round 2'), { target: { value: '' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ columnWidthPercents: undefined });
  });

  it('shows the Total of the checked columns in Custom', async () => {
    await renderPanel(baseElement({
      columnWidthMode: 'custom',
      columnWidthPercents: { CAL_R1: 30, CAL_R2: 50, NOTE_REM: 99 }, // Remark is unchecked: not counted
    }));
    expect(screen.getByText('Total: 80% — widths are scaled to fill the table.')).toBeTruthy();
  });

  it('names a custom column narrower than 36 pt at the current table width', async () => {
    // 400 pt × 5 / 100 = 20 pt for Round 1; Round 2 gets 380 pt.
    await renderPanel(baseElement({ columnWidthMode: 'custom', columnWidthPercents: { CAL_R1: 5, CAL_R2: 95 } }));
    expect(screen.getByText('Column Round 1 is very narrow; text may be cut off.')).toBeTruthy();
    expect(screen.queryByText('Column Round 2 is very narrow; text may be cut off.')).toBeNull();
  });
});

describe('Printed header text (Phase 51 follow-up)', () => {
  // The live Force class table's header as the 50H2 script first wrote it.
  const HEADER_ROWS = [
    { cells: [
      { text: 'Nominal Force' },
      { text: 'Relative Error (%)', colSpan: 3 },
      { text: 'Relative Resolution (%)', rowSpan: 2 },
      { text: 'Class of Machine', rowSpan: 2 },
    ] },
    { cells: [{ text: 'Fn' }, { text: 'q (mean)' }, { text: 'b' }, { text: 'v' }] },
    { cells: ['{DIR_UNIT}', '%', '%', '%', '%', '-'].map((text) => ({ text })) },
  ];

  it('shows each cell\'s text, with its span, row by row', async () => {
    await renderPanel(baseElement({ headerRows: HEADER_ROWS }));
    expect((screen.getByLabelText('Header row 1 cell 2') as HTMLTextAreaElement).value).toBe('Relative Error (%)');
    expect((screen.getByLabelText('Header row 3 cell 1') as HTMLTextAreaElement).value).toBe('{DIR_UNIT}');
    expect(screen.getByText('3 columns')).toBeTruthy();
    expect(screen.getAllByText('2 rows')).toHaveLength(2);
  });

  it('editing a cell saves only that cell\'s text; every span is kept', async () => {
    const onUpdate = await renderPanel(baseElement({ headerRows: HEADER_ROWS }));
    fireEvent.change(screen.getByLabelText('Header row 1 cell 2'), { target: { value: 'Relative Error' } });

    const expected = structuredClone(HEADER_ROWS);
    expected[0].cells[1].text = 'Relative Error';
    expect(onUpdate).toHaveBeenLastCalledWith({ headerRows: expected });
  });

  it('a table without a printed header shows no header editor', async () => {
    await renderPanel(baseElement());
    expect(screen.queryByLabelText('Header row 1 cell 1')).toBeNull();
  });
});

describe('Align per column (Phase 51)', () => {
  it('beside each checked column only', async () => {
    await renderPanel(baseElement());
    expect(screen.getByLabelText('Align Round 1')).toBeTruthy();
    expect(screen.getByLabelText('Align Round 2')).toBeTruthy();
    expect(screen.queryByLabelText('Align Remark')).toBeNull();
    const options = Array.from((screen.getByLabelText('Align Round 1') as HTMLSelectElement).options).map((o) => [o.value, o.text]);
    expect(options).toEqual([['', 'Auto'], ['left', 'Left'], ['center', 'Centre'], ['right', 'Right']]);
  });

  it('saves the choice; Auto removes the entry', async () => {
    const onUpdate = await renderPanel(baseElement({ columnAlign: { CAL_R2: 'left' } }));
    fireEvent.change(screen.getByLabelText('Align Round 1'), { target: { value: 'center' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ columnAlign: { CAL_R2: 'left', CAL_R1: 'center' } });

    fireEvent.change(screen.getByLabelText('Align Round 2'), { target: { value: '' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ columnAlign: undefined });
  });

  it('unchecking a column leaves its saved entries in place', async () => {
    const onUpdate = await renderPanel(baseElement({
      columnWidthMode: 'custom',
      columnWidthPercents: { CAL_R1: 30, CAL_R2: 70 },
      columnAlign: { CAL_R2: 'center' },
    }));
    const checkbox = screen.getByText('Round 2').parentElement!.querySelector('input[type="checkbox"]') as HTMLInputElement;
    fireEvent.click(checkbox);
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith({ columns: ['CAL_R1'] });
  });
});
