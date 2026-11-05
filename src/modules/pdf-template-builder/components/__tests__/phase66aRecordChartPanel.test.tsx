/** @vitest-environment jsdom */
/**
 * Phase 66A — the "Record Chart" Add-panel item and the "Record Chart
 * Properties" panel in ElementPropertiesPanel.
 *
 *   8. the Add item builds a chart element with `series: []`, a fresh id each time;
 *   9. the panel: choose a recorder template, Add line, set direction / X / Y /
 *      legend — every update carries exactly those keys and never an undefined
 *      value; Remove; a template without directions; an old chart (no `series`)
 *      still shows "Chart Element Properties".
 *
 * Same setup as phase50d2bCertificateTextControls.test.tsx.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import type { RecorderTemplate } from '../../../../types';
import type { ChartElement, PdfElement, PdfPage, PdfTemplate } from '../../types';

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

const SEP = String.fromCharCode(0x203a); // ›

const CROSSHEAD = {
  id: 'crosshead',
  name: 'Crosshead Displacement ASTM E2309 Rev.2',
  sections: [{
    id: 'M',
    label: 'Measurement',
    order: 0,
    columns: [
      { id: 'PT', label: 'Machine reading A (mm)', order: 0, type: 'number' },
      { id: 'BAVG', label: 'Average standard reading (mm)', order: 1, type: 'formula', expression: 'AVERAGE(M_B1, M_B2, M_B3)' },
    ],
  }],
  summaryFields: [],
  directions: [
    { id: 'AS', label: 'Ascending', enabledBy: 'ASC' },
    { id: 'DS', label: 'Descending', enabledBy: 'DES' },
  ],
} as unknown as RecorderTemplate;

const PLAIN = {
  id: 'plain',
  name: 'Plain',
  sections: [{ id: 'S', label: '', order: 0, columns: [{ id: 'A', label: 'A value', order: 0, type: 'number' }] }],
  summaryFields: [],
} as unknown as RecorderTemplate;

const NEW_CHART = (): ChartElement => {
  const item = ADD_PANEL_CATEGORIES.flatMap((c) => c.items).find((i) => i.kind === 'recordChart')!;
  return buildAddPanelPayload(item) as ChartElement;
};

const page = (elements: PdfElement[]): PdfPage =>
  ({ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements } as PdfPage);
const pdfTemplate = (elements: PdfElement[]): PdfTemplate =>
  ({ name: 'Cert', pageSize: 'A4', elements: [], pages: [page(elements)] } as PdfTemplate);

async function renderPanel(element: PdfElement) {
  hoisted.getAllTemplates.mockResolvedValue([CROSSHEAD, PLAIN]);
  const onUpdate = vi.fn();
  const template = pdfTemplate([element]);
  const props = { element, template, page: template.pages![0], onUpdate, onPageUpdate: vi.fn() };
  const view = render(<ElementPropertiesPanel {...props} />);
  await waitFor(() => expect(hoisted.getAllTemplates).toHaveBeenCalled());
  await waitFor(() => expect(hoisted.getAllTemplates.mock.results[0]?.type).toBe('return'));
  await new Promise((r) => setTimeout(r, 0));
  let current = element;
  /** The panel is controlled: apply the last update and re-render, as the builder would store it. */
  const apply = () => {
    const updates = onUpdate.mock.calls[onUpdate.mock.calls.length - 1][0];
    current = { ...current, ...updates };
    view.rerender(<ElementPropertiesPanel {...props} element={current} />);
    return updates;
  };
  return { onUpdate, apply };
}

const select = (label: string) => screen.getByLabelText(label) as HTMLSelectElement;
const optionTexts = (el: HTMLSelectElement) => Array.from(el.options).map((o) => o.text);

/** True when no value anywhere in `value` is undefined. */
function hasNoUndefined(value: unknown): boolean {
  if (value === undefined) return false;
  if (Array.isArray(value)) return value.every(hasNoUndefined);
  if (value && typeof value === 'object') return Object.values(value).every(hasNoUndefined);
  return true;
}

describe('Phase 66A — 8. the Record Chart Add item', () => {
  it('builds the 5.1 element with a fresh id each time', () => {
    const a = NEW_CHART();
    const b = NEW_CHART();
    const { id, ...rest } = a;
    expect(rest).toEqual({
      type: 'chart', x: 100, y: 100, width: 400, height: 260,
      series: [], font: 'Helvetica', fontSize: 9, xAxisLabel: '', yAxisLabel: '',
    });
    expect(id).toMatch(/^chart-\d+-[a-z0-9]+$/);
    expect(b.id).not.toBe(id);
  });
});

describe('Phase 66A — 9. the Record Chart Properties panel', () => {
  it('choose a template, Add line, set direction / X / Y / legend: exactly those keys', async () => {
    const { onUpdate, apply } = await renderPanel(NEW_CHART());
    expect(screen.getByText('Record Chart Properties')).toBeTruthy();
    expect(screen.queryByText('Chart Element Properties')).toBeNull();

    expect(optionTexts(select('Chart recorder template'))).toContain('Crosshead Displacement ASTM E2309 Rev.2');
    fireEvent.change(select('Chart recorder template'), { target: { value: 'crosshead' } });
    expect(apply()).toEqual({ recorderTemplateId: 'crosshead' });

    fireEvent.click(screen.getByText('Add line'));
    expect(apply()).toEqual({ series: [{ directionId: 'AS', xColumn: '', yColumn: '' }] });

    expect(optionTexts(select('Line 1 direction'))).toEqual([`${String.fromCharCode(0x2014)} choose a direction ${String.fromCharCode(0x2014)}`, 'Ascending', 'Descending']);
    expect(optionTexts(select('Line 1 X column'))).toEqual(expect.arrayContaining([
      `Measurement ${SEP} Machine reading A (mm) (M_PT)`,
      `Measurement ${SEP} Average standard reading (mm) (M_BAVG)`,
    ]));

    fireEvent.change(select('Line 1 direction'), { target: { value: 'DS' } });
    expect(apply()).toEqual({ series: [{ directionId: 'DS', xColumn: '', yColumn: '' }] });
    fireEvent.change(select('Line 1 X column'), { target: { value: 'M_PT' } });
    apply();
    fireEvent.change(select('Line 1 Y column'), { target: { value: 'M_BAVG' } });
    apply();
    fireEvent.change(screen.getByLabelText('Line 1 legend text'), { target: { value: 'Down' } });
    const last = apply();
    expect(last).toEqual({ series: [{ directionId: 'DS', xColumn: 'M_PT', yColumn: 'M_BAVG', label: 'Down' }] });
    expect(Object.keys(last.series[0])).toEqual(['directionId', 'xColumn', 'yColumn', 'label']);
    expect((screen.getByLabelText('Line 1 legend text') as HTMLInputElement).placeholder).toBe('direction name');

    // Clearing the legend or the direction leaves the key out, never undefined.
    fireEvent.change(screen.getByLabelText('Line 1 legend text'), { target: { value: '' } });
    expect(apply()).toEqual({ series: [{ directionId: 'DS', xColumn: 'M_PT', yColumn: 'M_BAVG' }] });
    fireEvent.change(select('Line 1 direction'), { target: { value: '' } });
    const cleared = apply();
    expect(Object.keys(cleared.series[0])).toEqual(['xColumn', 'yColumn']);

    for (const [updates] of onUpdate.mock.calls) {
      if ('series' in updates) expect(hasNoUndefined(updates.series)).toBe(true);
    }
  });

  it('Remove takes out that line only', async () => {
    const el = { ...NEW_CHART(), recorderTemplateId: 'crosshead', series: [
      { directionId: 'AS', xColumn: 'M_PT', yColumn: 'M_BAVG' },
      { directionId: 'DS', xColumn: 'M_PT', yColumn: 'M_BAVG', label: 'Down' },
    ] } as ChartElement;
    const { apply } = await renderPanel(el);
    fireEvent.click(screen.getByLabelText('Remove line 1'));
    expect(apply()).toEqual({ series: [{ directionId: 'DS', xColumn: 'M_PT', yColumn: 'M_BAVG', label: 'Down' }] });
    expect(screen.queryByTestId('chart-line-1')).toBeNull();
    expect(select('Line 1 direction').value).toBe('DS');
  });

  it('a template without directions: no Direction select, Add line has no directionId', async () => {
    const { apply } = await renderPanel({ ...NEW_CHART(), recorderTemplateId: 'plain' } as ChartElement);
    fireEvent.click(screen.getByText('Add line'));
    const updates = apply();
    expect(updates).toEqual({ series: [{ xColumn: '', yColumn: '' }] });
    expect(Object.keys(updates.series[0])).toEqual(['xColumn', 'yColumn']);
    expect(screen.queryByLabelText('Line 1 direction')).toBeNull();
    // A section without a label shows its id.
    expect(optionTexts(select('Line 1 X column'))).toContain(`S ${SEP} A value (S_A)`);
  });

  it('a direction or column not in the template is shown as such and kept', async () => {
    const el = { ...NEW_CHART(), recorderTemplateId: 'crosshead', series: [{ directionId: 'T', xColumn: 'M_OLD', yColumn: 'M_BAVG' }] } as ChartElement;
    await renderPanel(el);
    expect(select('Line 1 direction').value).toBe('T');
    expect(optionTexts(select('Line 1 direction'))).toContain('T (not in this template)');
    expect(select('Line 1 X column').value).toBe('M_OLD');
    expect(optionTexts(select('Line 1 X column'))).toContain('M_OLD (not in this template)');
  });

  it('titles, font and size update the element; a script font like Sarabun is kept as an option', async () => {
    const { apply } = await renderPanel({ ...NEW_CHART(), font: 'Sarabun' } as ChartElement);
    expect(select('Chart font').value).toBe('Sarabun');
    expect(optionTexts(select('Chart font'))).toEqual(['Helvetica', 'Times', 'Courier', 'Sarabun']);
    fireEvent.change(screen.getByLabelText('X axis title'), { target: { value: 'Machine Reading (mm)' } });
    expect(apply()).toEqual({ xAxisLabel: 'Machine Reading (mm)' });
    fireEvent.change(screen.getByLabelText('Y axis title'), { target: { value: 'Verification Apparatus (mm)' } });
    expect(apply()).toEqual({ yAxisLabel: 'Verification Apparatus (mm)' });
    fireEvent.change(screen.getByLabelText('Chart title'), { target: { value: 'Chart' } });
    expect(apply()).toEqual({ title: 'Chart' });
    fireEvent.change(select('Chart font'), { target: { value: 'Times' } });
    expect(apply()).toEqual({ font: 'Times' });
    fireEvent.change(screen.getByLabelText('Chart font size'), { target: { value: '8' } });
    expect(apply()).toEqual({ fontSize: 8 });
  });

  it('an old chart (no series) still shows "Chart Element Properties"', async () => {
    await renderPanel({ id: 'ch1', type: 'chart', x: 100, y: 200, width: 300, height: 200, title: 'Monthly results' } as PdfElement);
    expect(screen.getByText('Chart Element Properties')).toBeTruthy();
    expect(screen.queryByText('Record Chart Properties')).toBeNull();
    expect(screen.queryByText('Add line')).toBeNull();
  });
});
