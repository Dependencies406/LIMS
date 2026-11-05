/** @vitest-environment jsdom */
/**
 * phase61bManufacturerControl.test.tsx
 *
 * Phase 61B, in the builder: under the Reference Standards "Column layout"
 * select, a "Manufacturer column (ASTM E2309)" checkbox shown only for the
 * Certificate layout, writing `showManufacturer` (true, or undefined when
 * unticked); the select keeps its two options; the canvas preview shows the
 * six manufacturer headers only when it is on.
 *
 * Setup from phase54c1BuilderControls.test.tsx.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import type { PdfElement, PdfPage, PdfTemplate } from '../../types';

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
  STANDARDS_TABLE_COLUMN_PERCENTS,
  STANDARDS_TABLE_DATA_RECORD_HEADERS,
  STANDARDS_TABLE_HEADERS,
  STANDARDS_TABLE_MANUFACTURER_HEADERS,
  STANDARDS_TABLE_MANUFACTURER_PERCENTS,
} from '../../../../services/pdf-renderers/renderStandardsTable';

const LABEL = 'Manufacturer column (ASTM E2309)';

const standards = (overrides: Partial<PdfElement> = {}): PdfElement =>
  ({ id: 'st', type: 'standards-table', x: 40, y: 500, width: 500, height: 112, fontSize: 9, ...overrides } as PdfElement);
const page = (elements: PdfElement[]): PdfPage =>
  ({ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements } as PdfPage);

async function renderStandardsPanel(element: PdfElement) {
  hoisted.getAllTemplates.mockResolvedValue([]);
  const tpl = { name: 'Certificate', pageSize: 'A4', elements: [], pages: [page([element])] } as PdfTemplate;
  const onUpdate = vi.fn();
  render(
    <ElementPropertiesPanel element={element} template={tpl} page={tpl.pages![0]} onUpdate={onUpdate} onPageUpdate={vi.fn()} />,
  );
  await waitFor(() => expect(screen.getByText('Reference Standards Properties')).toBeTruthy());
  return onUpdate;
}

const checkbox = () => screen.getByLabelText(LABEL) as HTMLInputElement;

describe('Reference Standards: Manufacturer column checkbox', () => {
  it('shown, unticked, for the Certificate layout (absent or explicit)', async () => {
    await renderStandardsPanel(standards());
    expect(checkbox().type).toBe('checkbox');
    expect(checkbox().checked).toBe(false);
    cleanup();

    await renderStandardsPanel(standards({ columnsLayout: 'certificate' } as Partial<PdfElement>));
    expect(checkbox().checked).toBe(false);
  });

  it('hidden for the Data record layout', async () => {
    await renderStandardsPanel(standards({ columnsLayout: 'dataRecord', showManufacturer: true } as Partial<PdfElement>));
    expect(screen.queryByLabelText(LABEL)).toBeNull();
  });

  it('ticking writes true; unticking writes undefined', async () => {
    const onUpdate = await renderStandardsPanel(standards());
    fireEvent.click(checkbox());
    expect(onUpdate).toHaveBeenLastCalledWith({ showManufacturer: true });
    cleanup();

    const onUpdate2 = await renderStandardsPanel(standards({ showManufacturer: true } as Partial<PdfElement>));
    expect(checkbox().checked).toBe(true);
    fireEvent.click(checkbox());
    expect(onUpdate2).toHaveBeenLastCalledWith({ showManufacturer: undefined });
  });

  it('the Column layout select still has exactly its two options', async () => {
    await renderStandardsPanel(standards({ showManufacturer: true } as Partial<PdfElement>));
    const select = screen.getByLabelText('Column layout') as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => [o.value, o.text])).toEqual([
      ['certificate', 'Certificate'],
      ['dataRecord', 'Data record (RawData)'],
    ]);
  });
});

describe('the canvas preview and showManufacturer', () => {
  const previewHeaders = (element: PdfElement) => {
    const { container } = render(<PdfTemplateBuilderCanvas elements={[element]} pageSize="A4" selectedElementIds={[]} />);
    const preview = container.querySelector('[data-testid="standards-table-preview"]')!;
    return [...preview.querySelectorAll('th')].map((th) => ({ text: th.textContent, width: (th as HTMLElement).style.width }));
  };

  it('on: six headers, Manufacturer second, at their widths', () => {
    expect(previewHeaders(standards({ showManufacturer: true } as Partial<PdfElement>))).toEqual(
      STANDARDS_TABLE_MANUFACTURER_HEADERS.map((text, i) => ({ text, width: `${STANDARDS_TABLE_MANUFACTURER_PERCENTS[i]}%` })),
    );
  });

  it('absent or false: the five certificate headers', () => {
    const five = STANDARDS_TABLE_HEADERS.map((text, i) => ({ text, width: `${STANDARDS_TABLE_COLUMN_PERCENTS[i]}%` }));
    expect(previewHeaders(standards())).toEqual(five);
    cleanup();
    expect(previewHeaders(standards({ showManufacturer: false } as Partial<PdfElement>))).toEqual(five);
  });

  it('Data record ignores it', () => {
    expect(previewHeaders(standards({ columnsLayout: 'dataRecord', showManufacturer: true } as Partial<PdfElement>)).map((h) => h.text))
      .toEqual([...STANDARDS_TABLE_DATA_RECORD_HEADERS]);
  });
});
