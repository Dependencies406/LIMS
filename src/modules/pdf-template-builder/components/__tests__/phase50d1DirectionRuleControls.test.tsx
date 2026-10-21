/** @vitest-environment jsdom */
/**
 * Phase 50D1 Task 3 — "Print this page" (Page Settings) and "Print this
 * element" (every element) in ElementPropertiesPanel.
 *
 * The choices are the directions of every recorder template a record table in
 * the PDF template points at, by label. With none, nothing new is shown. Same
 * setup as phase50bDirectionPicker.test.tsx: the recorder template list is
 * mocked, the panel is rendered on its own.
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

function recorderTemplate(id: string, name: string, directions?: RecorderTemplate['directions']): RecorderTemplate {
  return {
    id,
    name,
    sections: [{ id: 'CAL', label: 'Calibration', order: 0, columns: [{ id: 'R1', label: 'Round 1', order: 0, type: 'number' }] }],
    summaryFields: [],
    ...(directions ? { directions } : {}),
  } as unknown as RecorderTemplate;
}

const FORCE = recorderTemplate('force', 'Force ISO 7500-1', [
  { id: 'T', label: 'Tension', enabledBy: 'TENS' },
  { id: 'C', label: 'Compression', enabledBy: 'COMP' },
]);
// Shares T with FORCE (union by id: listed once) and adds X.
const OTHER = recorderTemplate('other', 'Other', [
  { id: 'T', label: 'Tension (other)', enabledBy: 'TENS' },
  { id: 'X', label: 'Extra', enabledBy: 'EXT' },
]);
const UTM = recorderTemplate('utm', 'UTM');

const table = (id: string, recorderTemplateId: string): PdfElement =>
  ({ id, type: 'record-table', x: 0, y: 0, width: 400, recorderTemplateId } as PdfElement);
const textEl = (extra: Partial<PdfElement> = {}): PdfElement =>
  ({ id: 'txt', type: 'text', x: 0, y: 0, staticText: '- End of Certificate -', ...extra } as PdfElement);

function pdfTemplate(pages: PdfPage[], elements: PdfElement[] = []): PdfTemplate {
  return { name: 'Cert', pageSize: 'A4', elements, pages } as PdfTemplate;
}
const page = (id: string, elements: PdfElement[], extra: Partial<PdfPage> = {}): PdfPage =>
  ({ id, pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements, ...extra } as PdfPage);

/** Front page, then a Force table on page 2. */
const WITH_FORCE = pdfTemplate([page('p1', []), page('p2', [table('rt1', 'force')])]);
const WITH_UTM_ONLY = pdfTemplate([page('p1', [table('rt1', 'utm')])]);

async function renderPanel(props: { element: PdfElement | null; template: PdfTemplate; page?: PdfPage }) {
  hoisted.getAllTemplates.mockResolvedValue([FORCE, OTHER, UTM]);
  const onUpdate = vi.fn();
  const onPageUpdate = vi.fn();
  render(
    <ElementPropertiesPanel
      element={props.element}
      template={props.template}
      page={props.page ?? props.template.pages![0]}
      onUpdate={onUpdate}
      onPageUpdate={onPageUpdate}
    />,
  );
  await waitFor(() => expect(hoisted.getAllTemplates).toHaveBeenCalled());
  // The list is loaded asynchronously; wait for the state update to land.
  await waitFor(() => expect(hoisted.getAllTemplates.mock.results[0]?.type).toBe('return'));
  await new Promise((r) => setTimeout(r, 0));
  return { onUpdate, onPageUpdate };
}

function selectByLabel(label: string): HTMLSelectElement {
  return screen.getByText(label).parentElement!.querySelector('select') as HTMLSelectElement;
}
const options = (select: HTMLSelectElement) => Array.from(select.options).map((o) => ({ value: o.value, text: o.text }));

describe('Print this page (Page Settings, no element selected)', () => {
  it('is shown with "Always" and one "performed" choice per direction label', async () => {
    await renderPanel({ element: null, template: WITH_FORCE });
    await waitFor(() => expect(screen.getByText('Print this page')).toBeTruthy());
    expect(options(selectByLabel('Print this page'))).toEqual([
      { value: '', text: 'Always' },
      { value: 'T', text: 'Only when Tension was performed' },
      { value: 'C', text: 'Only when Compression was performed' },
    ]);
    expect(selectByLabel('Print this page').value).toBe('');
  });

  it('choosing a direction writes { directionRule: { directionId, when: "performed" } }', async () => {
    const { onPageUpdate } = await renderPanel({ element: null, template: WITH_FORCE });
    await waitFor(() => expect(screen.getByText('Print this page')).toBeTruthy());
    fireEvent.change(selectByLabel('Print this page'), { target: { value: 'C' } });
    expect(onPageUpdate).toHaveBeenCalledWith({ directionRule: { directionId: 'C', when: 'performed' } });
  });

  it('"Always" clears the rule (the key present, set to undefined)', async () => {
    const template = pdfTemplate([page('p1', [table('rt1', 'force')], { directionRule: { directionId: 'T', when: 'performed' } })]);
    const { onPageUpdate } = await renderPanel({ element: null, template });
    await waitFor(() => expect(selectByLabel('Print this page').value).toBe('T'));
    fireEvent.change(selectByLabel('Print this page'), { target: { value: '' } });
    expect(onPageUpdate).toHaveBeenCalledTimes(1);
    expect(Object.keys(onPageUpdate.mock.calls[0][0])).toEqual(['directionRule']);
    expect(onPageUpdate.mock.calls[0][0].directionRule).toBeUndefined();
  });

  it('a stored id not in the list shows as "<id> (not in this template)", selected', async () => {
    const template = pdfTemplate([page('p1', [table('rt1', 'force')], { directionRule: { directionId: 'GONE', when: 'performed' } })]);
    await renderPanel({ element: null, template });
    await waitFor(() => expect(screen.getByText('Print this page')).toBeTruthy());
    expect(selectByLabel('Print this page').value).toBe('GONE');
    expect(options(selectByLabel('Print this page')).map((o) => o.text)).toContain('GONE (not in this template)');
  });

  it('is not shown when no record table names a template with directions', async () => {
    await renderPanel({ element: null, template: WITH_UTM_ONLY });
    await waitFor(() => expect(screen.getByText('Page Settings')).toBeTruthy());
    expect(screen.queryByText('Print this page')).toBeNull();
  });
});

describe('Print this element (every element)', () => {
  it('is shown on a text element, with Always, then performed / NOT performed per direction', async () => {
    await renderPanel({ element: textEl(), template: WITH_FORCE });
    await waitFor(() => expect(screen.getByText('Print this element')).toBeTruthy());
    expect(options(selectByLabel('Print this element'))).toEqual([
      { value: '', text: 'Always' },
      { value: 'performed:T', text: 'Only when Tension was performed' },
      { value: 'notPerformed:T', text: 'Only when Tension was NOT performed' },
      { value: 'performed:C', text: 'Only when Compression was performed' },
      { value: 'notPerformed:C', text: 'Only when Compression was NOT performed' },
    ]);
    expect(screen.getAllByText('Print this element')).toHaveLength(1);
  });

  it('is shown on a record-table element too (one place for every type)', async () => {
    await renderPanel({ element: WITH_FORCE.pages![1].elements[0], template: WITH_FORCE });
    await waitFor(() => expect(screen.getByText('Print this element')).toBeTruthy());
    expect(screen.getAllByText('Print this element')).toHaveLength(1);
  });

  it.each([
    ['performed:T', { directionId: 'T', when: 'performed' }],
    ['notPerformed:T', { directionId: 'T', when: 'notPerformed' }],
    ['performed:C', { directionId: 'C', when: 'performed' }],
    ['notPerformed:C', { directionId: 'C', when: 'notPerformed' }],
  ])('choosing %s writes exactly that rule', async (value, rule) => {
    const { onUpdate } = await renderPanel({ element: textEl(), template: WITH_FORCE });
    await waitFor(() => expect(screen.getByText('Print this element')).toBeTruthy());
    fireEvent.change(selectByLabel('Print this element'), { target: { value } });
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith({ directionRule: rule });
  });

  it('"Always" clears the rule (the key present, set to undefined)', async () => {
    const { onUpdate } = await renderPanel({
      element: textEl({ directionRule: { directionId: 'C', when: 'notPerformed' } }),
      template: WITH_FORCE,
    });
    await waitFor(() => expect(selectByLabel('Print this element').value).toBe('notPerformed:C'));
    fireEvent.change(selectByLabel('Print this element'), { target: { value: '' } });
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(Object.keys(onUpdate.mock.calls[0][0])).toEqual(['directionRule']);
    expect(onUpdate.mock.calls[0][0].directionRule).toBeUndefined();
  });

  it('a stored id not in the list shows as "<id> (not in this template)", selected', async () => {
    await renderPanel({ element: textEl({ directionRule: { directionId: 'GONE', when: 'notPerformed' } }), template: WITH_FORCE });
    await waitFor(() => expect(screen.getByText('Print this element')).toBeTruthy());
    expect(selectByLabel('Print this element').value).toBe('notPerformed:GONE');
    expect(options(selectByLabel('Print this element')).map((o) => o.text)).toContain('GONE (not in this template)');
  });

  it('is not shown when no record table names a template with directions', async () => {
    await renderPanel({ element: textEl(), template: WITH_UTM_ONLY });
    await waitFor(() => expect(hoisted.getAllTemplates).toHaveBeenCalled());
    expect(screen.queryByText('Print this element')).toBeNull();
  });

  it('is not shown when the PDF template has no record table at all', async () => {
    await renderPanel({ element: textEl(), template: pdfTemplate([page('p1', [textEl()])]) });
    expect(screen.queryByText('Print this element')).toBeNull();
  });
});

describe('the direction list', () => {
  it('is the union by id over every record table (pages and template.elements), labels from the first template naming the id', async () => {
    const template = pdfTemplate([page('p1', [table('rt1', 'force')])], [table('rt2', 'other')]);
    await renderPanel({ element: null, template });
    await waitFor(() => expect(screen.getByText('Print this page')).toBeTruthy());
    expect(options(selectByLabel('Print this page')).map((o) => o.text)).toEqual([
      'Always',
      'Only when Tension was performed',
      'Only when Compression was performed',
      'Only when Extra was performed',
    ]);
  });
});
