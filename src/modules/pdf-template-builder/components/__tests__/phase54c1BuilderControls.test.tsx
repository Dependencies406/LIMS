/** @vitest-environment jsdom */
/**
 * phase54c1BuilderControls.test.tsx
 *
 * Phase 54C1 Task 5.6, in the builder:
 *   - the record-table panel: beside each CHECKED column, a "Decimals" input
 *     (blank = Auto) and an "E" (scientific) checkbox, enabled only once
 *     Decimals is set; they write `columnNumberFormat`, and an emptied map is
 *     saved as undefined;
 *   - the Reference Standards panel: a "Column layout" select (owner ruling
 *     2026-10-21: not "Columns", which phase50eStandardsTableBuilder.test.tsx
 *     keeps off this panel) writing `columnsLayout`; the canvas preview shows
 *     the chosen layout's headers.
 *
 * Record-table setup from phase51RecordTableColumnsPanel.test.tsx; standards
 * panel and canvas setup from phase50eStandardsTableBuilder.test.tsx.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import type { RecorderTemplate } from '../../../../types';
import type { PdfElement, PdfPage, PdfTemplate, RecordTableElement } from '../../types';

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
import { PdfTemplateBuilderCanvas } from '../PdfTemplateBuilderCanvas';
import {
  STANDARDS_TABLE_DATA_RECORD_HEADERS,
  STANDARDS_TABLE_DATA_RECORD_PERCENTS,
  STANDARDS_TABLE_HEADERS,
} from '../../../../services/pdf-renderers/renderStandardsTable';

// ── Record table: Decimals / E ─────────────────────────────────────────────

function template(): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'Force',
    equipmentTypeId: 'eqtype1',
    roundCount: 2,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['F'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'RAW', label: 'RawData', order: 0,
        columns: [
          { id: 'R1', label: 'Round 1', order: 0, type: 'number' },
          { id: 'VEFF', label: 'veff', order: 1, type: 'formula', expression: '0' },
        ],
      },
      { id: 'NOTE', label: 'Notes', order: 1, columns: [{ id: 'REM', label: 'Remark', order: 0, type: 'text' }] },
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

/** Round 1 and veff checked, Remark unchecked. */
function table(overrides: Partial<RecordTableElement> = {}): RecordTableElement {
  return {
    id: 'rt1', type: 'record-table', x: 0, y: 0, width: 400,
    recorderTemplateId: 'tpl1', columns: ['RAW_R1', 'RAW_VEFF'],
    ...overrides,
  } as RecordTableElement;
}

async function renderTablePanel(element: RecordTableElement) {
  hoisted.getAllTemplates.mockResolvedValue([template()]);
  const onUpdate = vi.fn();
  render(<ElementPropertiesPanel element={element} onUpdate={onUpdate} />);
  await waitFor(() => expect(screen.getByText('Columns')).toBeTruthy());
  return onUpdate;
}

const decimals = (label: string) => screen.getByLabelText(`Decimals ${label}`) as HTMLInputElement;
const scientific = (label: string) => screen.getByLabelText(`Scientific ${label}`) as HTMLInputElement;

describe('record table: Decimals and E per printed column', () => {
  it('beside each checked column only; blank (Auto) and E disabled by default', async () => {
    await renderTablePanel(table());
    expect(decimals('Round 1').value).toBe('');
    expect(decimals('Round 1').placeholder).toBe('Auto');
    expect(scientific('Round 1').disabled).toBe(true);
    expect(decimals('veff')).toBeTruthy();
    expect(screen.queryByLabelText('Decimals Remark')).toBeNull();
    expect(screen.queryByLabelText('Scientific Remark')).toBeNull();
  });

  it('typing decimals writes the map; blank removes the entry; an emptied map is undefined', async () => {
    const onUpdate = await renderTablePanel(table({ columnNumberFormat: { RAW_VEFF: { decimals: 2, scientific: true } } }));
    fireEvent.change(decimals('Round 1'), { target: { value: '5' } });
    expect(onUpdate).toHaveBeenLastCalledWith({
      columnNumberFormat: { RAW_VEFF: { decimals: 2, scientific: true }, RAW_R1: { decimals: 5 } },
    });

    fireEvent.change(decimals('veff'), { target: { value: '' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ columnNumberFormat: undefined });
  });

  it('decimals are kept to whole numbers 0–10', async () => {
    const onUpdate = await renderTablePanel(table());
    fireEvent.change(decimals('Round 1'), { target: { value: '12' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ columnNumberFormat: { RAW_R1: { decimals: 10 } } });
    fireEvent.change(decimals('Round 1'), { target: { value: '-3' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ columnNumberFormat: { RAW_R1: { decimals: 0 } } });
  });

  it('E is enabled once decimals are set, and writes / clears scientific', async () => {
    const onUpdate = await renderTablePanel(table({ columnNumberFormat: { RAW_VEFF: { decimals: 2 } } }));
    expect(scientific('veff').disabled).toBe(false);
    expect(scientific('veff').checked).toBe(false);

    fireEvent.click(scientific('veff'));
    expect(onUpdate).toHaveBeenLastCalledWith({ columnNumberFormat: { RAW_VEFF: { decimals: 2, scientific: true } } });
    cleanup();

    const onUpdate2 = await renderTablePanel(table({ columnNumberFormat: { RAW_VEFF: { decimals: 2, scientific: true } } }));
    expect(scientific('veff').checked).toBe(true);
    expect(decimals('veff').value).toBe('2');
    fireEvent.click(scientific('veff'));
    expect(onUpdate2).toHaveBeenLastCalledWith({ columnNumberFormat: { RAW_VEFF: { decimals: 2 } } });
  });

  it('changing decimals keeps E', async () => {
    const onUpdate = await renderTablePanel(table({ columnNumberFormat: { RAW_VEFF: { decimals: 2, scientific: true } } }));
    fireEvent.change(decimals('veff'), { target: { value: '3' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ columnNumberFormat: { RAW_VEFF: { decimals: 3, scientific: true } } });
  });
});

// ── Reference Standards: Column layout + canvas ────────────────────────────

const standards = (overrides: Partial<PdfElement> = {}): PdfElement =>
  ({ id: 'st', type: 'standards-table', x: 40, y: 500, width: 500, height: 112, fontSize: 9, ...overrides } as PdfElement);
const page = (elements: PdfElement[]): PdfPage =>
  ({ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements } as PdfPage);

async function renderStandardsPanel(element: PdfElement) {
  hoisted.getAllTemplates.mockResolvedValue([]);
  const tpl = { name: 'Data record', pageSize: 'A4', elements: [], pages: [page([element])] } as PdfTemplate;
  const onUpdate = vi.fn();
  render(
    <ElementPropertiesPanel element={element} template={tpl} page={tpl.pages![0]} onUpdate={onUpdate} onPageUpdate={vi.fn()} />,
  );
  await waitFor(() => expect(screen.getByText('Reference Standards Properties')).toBeTruthy());
  return onUpdate;
}

describe('Reference Standards: Column layout', () => {
  it('offers Certificate (the default) and Data record (RawData)', async () => {
    await renderStandardsPanel(standards());
    const select = screen.getByLabelText('Column layout') as HTMLSelectElement;
    expect(select.value).toBe('certificate');
    expect(Array.from(select.options).map((o) => [o.value, o.text])).toEqual([
      ['certificate', 'Certificate'],
      ['dataRecord', 'Data record (RawData)'],
    ]);
  });

  it('writes columnsLayout; Certificate writes undefined (absent = certificate)', async () => {
    const onUpdate = await renderStandardsPanel(standards());
    fireEvent.change(screen.getByLabelText('Column layout'), { target: { value: 'dataRecord' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ columnsLayout: 'dataRecord' });
    cleanup();

    const onUpdate2 = await renderStandardsPanel(standards({ columnsLayout: 'dataRecord' } as Partial<PdfElement>));
    expect((screen.getByLabelText('Column layout') as HTMLSelectElement).value).toBe('dataRecord');
    fireEvent.change(screen.getByLabelText('Column layout'), { target: { value: 'certificate' } });
    expect(onUpdate2).toHaveBeenLastCalledWith({ columnsLayout: undefined });
  });
});

describe('the canvas preview follows the layout', () => {
  const previewHeaders = (element: PdfElement) => {
    const { container } = render(<PdfTemplateBuilderCanvas elements={[element]} pageSize="A4" selectedElementIds={[]} />);
    const preview = container.querySelector('[data-testid="standards-table-preview"]')!;
    return [...preview.querySelectorAll('th')].map((th) => ({ text: th.textContent, width: (th as HTMLElement).style.width }));
  };

  it('Data record shows the five RawData headers at their widths', () => {
    expect(previewHeaders(standards({ columnsLayout: 'dataRecord' } as Partial<PdfElement>))).toEqual(
      STANDARDS_TABLE_DATA_RECORD_HEADERS.map((text, i) => ({ text, width: `${STANDARDS_TABLE_DATA_RECORD_PERCENTS[i]}%` })),
    );
  });

  it('absent or Certificate shows the certificate headers', () => {
    expect(previewHeaders(standards()).map((h) => h.text)).toEqual([...STANDARDS_TABLE_HEADERS]);
    cleanup();
    expect(previewHeaders(standards({ columnsLayout: 'certificate' } as Partial<PdfElement>)).map((h) => h.text))
      .toEqual([...STANDARDS_TABLE_HEADERS]);
  });
});
