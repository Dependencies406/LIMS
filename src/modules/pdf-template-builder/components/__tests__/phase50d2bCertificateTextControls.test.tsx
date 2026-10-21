/** @vitest-environment jsdom */
/**
 * Phase 50D2B Task 3 — the "Certificate Text" Add-panel item, its label, and
 * the "Certificate sentence" section in ElementPropertiesPanel.
 *
 * The Sentence list is the kind 'text' blocks of the recorder templates named
 * by this PDF template's record tables; the Direction list is the 50D1 rule
 * directions. An ordinary text element keeps its "Content" section. Same
 * setup as phase50d1DirectionRuleControls.test.tsx.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import type { RecorderTemplate } from '../../../../types';
import type { PdfElement, PdfPage, PdfTemplate } from '../../types';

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
import { ADD_PANEL_CATEGORIES, buildAddPanelPayload } from '../../addPanelCatalog';
import { getElementLabel } from '../../models/PdfElement';
import { layerDisplayName } from '../../layerNames';

const LONG_TEXT = '{DIR_NAME}: {SUMMARY_LO}-{SUMMARY_HI} {DIR_UNIT} — calibration range of the instrument as received';

const FORCE = {
  id: 'force',
  name: 'Force ISO 7500-1',
  sections: [{ id: 'CAL', label: 'Calibration', order: 0, columns: [{ id: 'R1', label: 'Round 1', order: 0, type: 'number' }] }],
  summaryFields: [],
  directions: [
    { id: 'T', label: 'Tension', enabledBy: 'TENS' },
    { id: 'C', label: 'Compression', enabledBy: 'COMP' },
  ],
  reportBlocks: [
    { id: 'BUD', label: 'Budget', order: 0, kind: 'table', columns: [], defaultRowCount: 1 },
    { id: 'TXT', label: 'Range', order: 1, kind: 'text', columns: [], defaultRowCount: 0, text: LONG_TEXT },
  ],
} as unknown as RecorderTemplate;

const table = (id: string, recorderTemplateId?: string): PdfElement =>
  ({ id, type: 'record-table', x: 0, y: 0, width: 400, ...(recorderTemplateId ? { recorderTemplateId } : {}) } as PdfElement);
const certText = (certificateText: { blockId: string; directionId?: string }): PdfElement =>
  ({ id: 'ct', type: 'text', x: 100, y: 100, width: 300, height: 20, fontSize: 10, certificateText } as PdfElement);
const page = (id: string, elements: PdfElement[]): PdfPage =>
  ({ id, pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements } as PdfPage);
const pdfTemplate = (pages: PdfPage[]): PdfTemplate => ({ name: 'Cert', pageSize: 'A4', elements: [], pages } as PdfTemplate);

const WITH_FORCE = pdfTemplate([page('p1', [table('rt1', 'force')])]);

async function renderPanel(element: PdfElement, template: PdfTemplate, templates: RecorderTemplate[] = [FORCE]) {
  hoisted.getAllTemplates.mockResolvedValue(templates);
  const onUpdate = vi.fn();
  const props = { element, template, page: template.pages![0], onUpdate, onPageUpdate: vi.fn() };
  const view = render(<ElementPropertiesPanel {...props} />);
  await waitFor(() => expect(hoisted.getAllTemplates).toHaveBeenCalled());
  await waitFor(() => expect(hoisted.getAllTemplates.mock.results[0]?.type).toBe('return'));
  await new Promise((r) => setTimeout(r, 0));
  /** The panel is controlled: re-render with the element as the parent would store it. */
  const rerender = (next: PdfElement) => view.rerender(<ElementPropertiesPanel {...props} element={next} />);
  return { onUpdate, rerender };
}

function selectByLabel(label: string): HTMLSelectElement {
  return screen.getByText(label).parentElement!.querySelector('select') as HTMLSelectElement;
}
const options = (select: HTMLSelectElement) => Array.from(select.options).map((o) => ({ value: o.value, text: o.text }));

describe('Add panel: Certificate Text', () => {
  it('is listed in Calibration Record right after Record Table', () => {
    const record = ADD_PANEL_CATEGORIES.find((c) => c.id === 'record')!;
    // Phase 50E (owner ruling 2026-10-16) added further items to this category;
    // what this test is about is the first two, in this order.
    expect(record.items.map((i) => i.name).slice(0, 2)).toEqual(['Record Table', 'Certificate Text']);
  });

  it('builds a text element with certificateText { blockId: "" } and no data source or static text', () => {
    const item = ADD_PANEL_CATEGORIES.flatMap((c) => c.items).find((i) => i.kind === 'certificateText')!;
    const el = buildAddPanelPayload(item) as PdfElement;
    expect(el.id).toMatch(/^text-\d+-[a-z0-9]+$/);
    const { id: _id, ...rest } = el;
    expect(rest).toEqual({
      type: 'text', x: 100, y: 100, width: 300, height: 20, fontSize: 10,
      certificateText: { blockId: '' },
    });
  });
});

describe('label on the canvas and in Layers', () => {
  it('reads "Certificate text: (choose a sentence) · all directions" until chosen', () => {
    const el = certText({ blockId: '' });
    expect(getElementLabel(el)).toBe('🧾 Certificate text: (choose a sentence) · all directions');
    expect(layerDisplayName(el)).toBe('Certificate text: (choose a sentence) · all directions');
  });

  it('names the block and the direction once chosen', () => {
    expect(getElementLabel(certText({ blockId: 'TXT', directionId: 'T' }))).toBe('🧾 Certificate text: TXT · T');
    expect(layerDisplayName(certText({ blockId: 'TXT' }))).toBe('Certificate text: TXT · all directions');
  });
});

describe('Certificate sentence (Properties)', () => {
  it('is shown instead of "Content"; the Sentence list offers the text block only', async () => {
    await renderPanel(certText({ blockId: '' }), WITH_FORCE);
    await waitFor(() => expect(screen.getByText('Certificate sentence')).toBeTruthy());
    expect(screen.queryByText('Content')).toBeNull();
    expect(options(selectByLabel('Sentence'))).toEqual([
      { value: '', text: '— choose a sentence —' },
      { value: 'TXT', text: `TXT — ${LONG_TEXT.slice(0, 50)}` },
    ]);
    expect(screen.getByText('Prints the sentence frozen on the record at commit. A missing sentence is listed before printing.')).toBeTruthy();
    expect(screen.queryByText(/No sentence to choose/)).toBeNull();
  });

  it('the Direction list is "All performed directions" plus each direction by label', async () => {
    await renderPanel(certText({ blockId: '' }), WITH_FORCE);
    await waitFor(() => expect(screen.getByText('Certificate sentence')).toBeTruthy());
    expect(options(selectByLabel('Direction'))).toEqual([
      { value: '', text: 'All performed directions (joined with ; )' },
      { value: 'T', text: 'Tension' },
      { value: 'C', text: 'Compression' },
    ]);
  });

  it('choosing TXT and then Tension stores { blockId: "TXT", directionId: "T" }', async () => {
    const { onUpdate, rerender } = await renderPanel(certText({ blockId: '' }), WITH_FORCE);
    await waitFor(() => expect(screen.getByText('Certificate sentence')).toBeTruthy());
    fireEvent.change(selectByLabel('Sentence'), { target: { value: 'TXT' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ certificateText: { blockId: 'TXT' } });
    rerender(certText({ blockId: 'TXT' }));
    fireEvent.change(selectByLabel('Direction'), { target: { value: 'T' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ certificateText: { blockId: 'TXT', directionId: 'T' } });
    rerender(certText({ blockId: 'TXT', directionId: 'T' }));
    expect(selectByLabel('Sentence').value).toBe('TXT');
    expect(selectByLabel('Direction').value).toBe('T');
    fireEvent.change(selectByLabel('Direction'), { target: { value: '' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ certificateText: { blockId: 'TXT' } });
  });

  it('a saved id not in the list stays selected as "<id> (not in this template)"', async () => {
    await renderPanel(certText({ blockId: 'GONE' }), WITH_FORCE);
    await waitFor(() => expect(screen.getByText('Certificate sentence')).toBeTruthy());
    expect(selectByLabel('Sentence').value).toBe('GONE');
    expect(options(selectByLabel('Sentence')).map((o) => o.text)).toContain('GONE (not in this template)');
  });

  it('with no recorder template chosen the amber note shows and no Direction list', async () => {
    await renderPanel(certText({ blockId: '' }), pdfTemplate([page('p1', [table('rt1')])]));
    await waitFor(() => expect(screen.getByText('Certificate sentence')).toBeTruthy());
    expect(screen.getByText('No sentence to choose: add a Record Table, choose its recorder template, and give that template a text block (Report Blocks tab).')).toBeTruthy();
    expect(options(selectByLabel('Sentence'))).toEqual([{ value: '', text: '— choose a sentence —' }]);
    expect(screen.queryByText('Direction')).toBeNull();
  });

  it('a recorder template with no text block also shows the amber note', async () => {
    const noText = { ...FORCE, reportBlocks: [FORCE.reportBlocks![0]] } as RecorderTemplate;
    await renderPanel(certText({ blockId: '' }), WITH_FORCE, [noText]);
    await waitFor(() => expect(screen.getByText('Certificate sentence')).toBeTruthy());
    expect(screen.getByText(/No sentence to choose/)).toBeTruthy();
  });

  it('an ordinary text element still shows "Content" and no "Certificate sentence"', async () => {
    const plain = { id: 'txt', type: 'text', x: 0, y: 0, staticText: 'Hello' } as PdfElement;
    await renderPanel(plain, WITH_FORCE);
    await waitFor(() => expect(screen.getByText('Content')).toBeTruthy());
    expect(screen.queryByText('Certificate sentence')).toBeNull();
    expect(screen.getByText('Formatting')).toBeTruthy();
  });

  it('a certificate-text element keeps Formatting and "Print this element"', async () => {
    await renderPanel(certText({ blockId: '' }), WITH_FORCE);
    await waitFor(() => expect(screen.getByText('Certificate sentence')).toBeTruthy());
    expect(screen.getByText('Formatting')).toBeTruthy();
    expect(screen.getByText('Print this element')).toBeTruthy();
  });
});
