/** @vitest-environment jsdom */
/**
 * phase50eStandardsTableBuilder.test.tsx
 *
 * Phase 50E Task 4, in the builder: the canvas shows the shape the element
 * always prints (the header row and six empty line rows — the lines themselves
 * come from the record at print time), the Layers row and the element label
 * read "Reference Standards", and Properties offers the font size with the
 * common position/size controls and nothing else, because there is nothing
 * else to author.
 *
 * Panel setup from phase50d2bCertificateTextControls.test.tsx, canvas setup
 * from PdfTemplateBuilderCanvas.test.tsx.
 */

import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import type { PdfElement, PdfPage, PdfTemplate } from '../../types';

const hoisted = vi.hoisted(() => ({ getAllTemplates: vi.fn() }));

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
  getDataSourceDiscovery: () => ({ getAllDataSources: () => [], getDataSource: () => undefined }),
}));

import { ElementPropertiesPanel } from '../ElementPropertiesPanel';
import { PdfTemplateBuilderCanvas } from '../PdfTemplateBuilderCanvas';
import { getElementLabel } from '../../models/PdfElement';
import { layerDisplayName } from '../../layerNames';
import {
  STANDARDS_TABLE_HEADERS,
  STANDARDS_TABLE_LINE_COUNT,
} from '../../../../services/pdf-renderers/renderStandardsTable';

const standards = (overrides: Partial<PdfElement> = {}): PdfElement =>
  ({ id: 'st', type: 'standards-table', x: 40, y: 500, width: 500, height: 112, fontSize: 9, ...overrides } as PdfElement);
const page = (elements: PdfElement[]): PdfPage =>
  ({ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements } as PdfPage);
const pdfTemplate = (elements: PdfElement[]): PdfTemplate =>
  ({ name: 'Cert', pageSize: 'A4', elements: [], pages: [page(elements)] } as PdfTemplate);

async function renderPanel(element: PdfElement) {
  hoisted.getAllTemplates.mockResolvedValue([]);
  const template = pdfTemplate([element]);
  const onUpdate = vi.fn();
  render(
    <ElementPropertiesPanel
      element={element}
      template={template}
      page={template.pages![0]}
      onUpdate={onUpdate}
      onPageUpdate={vi.fn()}
    />,
  );
  await waitFor(() => expect(screen.getByText('Reference Standards Properties')).toBeTruthy());
  return { onUpdate };
}

function numberInput(label: string): HTMLInputElement {
  return screen.getByText(label).parentElement!.querySelector('input') as HTMLInputElement;
}

describe('the canvas preview', () => {
  it('draws the header row and six empty line rows', () => {
    const { container } = render(
      <PdfTemplateBuilderCanvas elements={[standards()]} pageSize="A4" selectedElementIds={[]} />,
    );
    const preview = container.querySelector('[data-testid="standards-table-preview"]')!;
    expect(preview).toBeTruthy();

    const headers = [...preview.querySelectorAll('th')].map((th) => th.textContent);
    expect(headers).toEqual([...STANDARDS_TABLE_HEADERS]);

    const bodyRows = preview.querySelectorAll('tbody tr');
    expect(bodyRows).toHaveLength(STANDARDS_TABLE_LINE_COUNT);
    for (const row of bodyRows) {
      expect(row.querySelectorAll('td')).toHaveLength(STANDARDS_TABLE_HEADERS.length);
      // Empty while authoring: the lines come from the record at print time.
      expect(row.textContent?.trim()).toBe('');
    }
  });

  it('the element is sized as it prints (500 x 112 by default), not as a tall table', () => {
    const { container } = render(
      <PdfTemplateBuilderCanvas
        elements={[{ id: 'st', type: 'standards-table', x: 40, y: 500 } as PdfElement]}
        pageSize="A4"
        selectedElementIds={[]}
      />,
    );
    const box = container.querySelector('[data-testid="standards-table-preview"]')!.parentElement as HTMLElement;
    expect(box.style.width).toBe('500px');
    expect(box.style.height).toBe('112px');
  });
});

describe('the name it is known by', () => {
  it('the element label and the Layers row both read "Reference Standards"', () => {
    expect(getElementLabel(standards())).toBe('📐 Reference Standards');
    expect(layerDisplayName(standards())).toBe('Reference Standards');
  });

  it('a typed layer name still wins, as for every element', () => {
    expect(layerDisplayName(standards({ layerName: 'Standards used' }))).toBe('Standards used');
  });
});

describe('the Properties panel', () => {
  it('offers position, size and font size — and no data source, columns or pagination', async () => {
    await renderPanel(standards());
    expect(numberInput('X Position').value).toBe('40');
    expect(numberInput('Y Position').value).toBe('500');
    expect(numberInput('Width (pt)').value).toBe('500');
    expect(numberInput('Height (pt)').value).toBe('112');
    expect(numberInput('Font Size').value).toBe('9');

    expect(screen.queryByText('Content / Source')).toBeNull();
    expect(screen.queryByText(/Columns/)).toBeNull();
    expect(screen.queryByText(/Overflow/)).toBeNull();
    expect(screen.queryByText(/Data Source/)).toBeNull();
  });

  it('a new font size is reported to the builder', async () => {
    const { onUpdate } = await renderPanel(standards());
    fireEvent.change(numberInput('Font Size'), { target: { value: '8' } });
    expect(onUpdate).toHaveBeenCalledWith({ fontSize: 8 });
  });

  it('a new height is reported to the builder', async () => {
    const { onUpdate } = await renderPanel(standards());
    fireEvent.change(numberInput('Height (pt)'), { target: { value: '140' } });
    expect(onUpdate).toHaveBeenCalledWith({ height: 140 });
  });
});
