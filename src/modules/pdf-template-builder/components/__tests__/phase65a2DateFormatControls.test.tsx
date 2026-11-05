/** @vitest-environment jsdom */
/**
 * phase65a2DateFormatControls.test.tsx
 *
 * Phase 65A2, in the builder:
 *   - a text element on a record date key (not in the discovery catalogue)
 *     shows the Date Format select, and choosing "Long date" writes
 *     `dateFormat: 'MMMM D, YYYY'`; a record key that is not a date shows none;
 *   - a discovery 'date' source still shows the select, with the same options
 *     in the same order as before ('' "Default (ISO format)" last);
 *   - Reference Standards, both layouts: a "Due Date format" select showing
 *     DD/MM/YYYY when absent, writing 'MMMM D, YYYY' for Long date and
 *     undefined for DD/MM/YYYY, with no '' option.
 *
 * Setup from phase61bManufacturerControl.test.tsx.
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
// Only 'job.appointmentDate' is a catalogued date source; every record key is uncatalogued.
vi.mock('../../../../services/dataSourceDiscoveryService', () => ({
  getDataSourceDiscovery: () => ({
    getAllDataSources: () => [],
    getDataSource: (key: string) => (key === 'job.appointmentDate' ? { key, type: 'date', label: 'Appointment Date' } : undefined),
  }),
}));

import { ElementPropertiesPanel } from '../ElementPropertiesPanel';

/** The Date Format options exactly as they were before Phase 65A2. */
const DATE_FORMAT_OPTIONS: Array<[string, string]> = [
  ['DD/MM/YYYY', 'DD/MM/YYYY (e.g., 25/12/2024)'],
  ['MM/DD/YYYY', 'MM/DD/YYYY (e.g., 12/25/2024)'],
  ['YYYY-MM-DD', 'YYYY-MM-DD (e.g., 2024-12-25)'],
  ['DD-MM-YYYY', 'DD-MM-YYYY (e.g., 25-12-2024)'],
  ['MMMM D, YYYY', 'Long date (e.g., February 24, 2026)'],
  ['Month DD, YYYY', 'Month DD, YYYY (e.g., December 25, 2024)'],
  ['DD Month YYYY', 'DD Month YYYY (e.g., 25 December 2024)'],
  ['DD/MM/YY', 'DD/MM/YY (e.g., 25/12/24)'],
  ['MM/DD/YY', 'MM/DD/YY (e.g., 12/25/24)'],
  ['DD MMM YYYY', 'DD MMM YYYY (e.g., 25 Dec 2024)'],
  ['MMM DD, YYYY', 'MMM DD, YYYY (e.g., Dec 25, 2024)'],
  ['DD MMMM YYYY', 'DD MMMM YYYY (e.g., 25 December 2024)'],
  ['MMMM DD, YYYY', 'MMMM DD, YYYY (e.g., December 25, 2024)'],
  ['', 'Default (ISO format)'],
];

const page = (elements: PdfElement[]): PdfPage =>
  ({ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements } as PdfPage);

async function renderPanel(element: PdfElement, heading: string) {
  hoisted.getAllTemplates.mockResolvedValue([]);
  const tpl = { name: 'Certificate', pageSize: 'A4', elements: [], pages: [page([element])] } as PdfTemplate;
  const onUpdate = vi.fn();
  render(
    <ElementPropertiesPanel element={element} template={tpl} page={tpl.pages![0]} onUpdate={onUpdate} onPageUpdate={vi.fn()} />,
  );
  await waitFor(() => expect(screen.getByText(heading)).toBeTruthy());
  return onUpdate;
}

const textOn = (key: string, extra: Partial<PdfElement> = {}): PdfElement =>
  ({ id: 'tx', type: 'text', x: 40, y: 100, width: 200, height: 20, fontSize: 10, dataSource: { type: 'text', key }, ...extra } as PdfElement);

/** The Date Format select: the <select> right after its "Date Format" label (the label has no htmlFor). */
function dateFormatSelect(): HTMLSelectElement | null {
  const label = screen.queryByText('Date Format', { selector: 'label' });
  return (label?.parentElement?.querySelector('select') as HTMLSelectElement | null) ?? null;
}

const options = (select: HTMLSelectElement) => Array.from(select.options).map((o) => [o.value, o.text]);

describe('Date Format select on record date keys', () => {
  it.each([
    ['record.approvedAt'],
    ['record.reviewerSignature.signedDate'],
  ])('%s: shown; choosing Long date writes dateFormat MMMM D, YYYY', async (key) => {
    const onUpdate = await renderPanel(textOn(key), 'Text Element Properties');
    const select = dateFormatSelect();
    expect(select).not.toBeNull();
    expect(select!.value).toBe('DD/MM/YYYY');
    fireEvent.change(select!, { target: { value: 'MMMM D, YYYY' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ dateFormat: 'MMMM D, YYYY' });
  });

  it('record.reviewerSignature.signerName: no Date Format select', async () => {
    await renderPanel(textOn('record.reviewerSignature.signerName'), 'Text Element Properties');
    expect(dateFormatSelect()).toBeNull();
  });

  it('a discovery date source still shows it, with the same options in the same order', async () => {
    await renderPanel(textOn('job.appointmentDate'), 'Text Element Properties');
    const select = dateFormatSelect();
    expect(select).not.toBeNull();
    expect(options(select!)).toEqual(DATE_FORMAT_OPTIONS);
  });

  it('a record date key shows the same options as a discovery date source', async () => {
    await renderPanel(textOn('record.approvedAt'), 'Text Element Properties');
    expect(options(dateFormatSelect()!)).toEqual(DATE_FORMAT_OPTIONS);
  });
});

describe('Reference Standards: Due Date format select', () => {
  const standards = (overrides: Partial<PdfElement> = {}): PdfElement =>
    ({ id: 'st', type: 'standards-table', x: 40, y: 500, width: 500, height: 112, fontSize: 9, ...overrides } as PdfElement);
  const dueSelect = () => screen.getByLabelText('Due Date format') as HTMLSelectElement;

  it.each([
    ['certificate (absent)', {}],
    ['certificate (explicit)', { columnsLayout: 'certificate' }],
    ['data record', { columnsLayout: 'dataRecord' }],
  ])('%s: present, DD/MM/YYYY when absent, Long date writes MMMM D, YYYY, DD/MM/YYYY writes undefined', async (_name, extra) => {
    const onUpdate = await renderPanel(standards(extra as Partial<PdfElement>), 'Reference Standards Properties');
    expect(dueSelect().id).toBe('standards-due-date-format-st');
    expect(dueSelect().value).toBe('DD/MM/YYYY');
    fireEvent.change(dueSelect(), { target: { value: 'MMMM D, YYYY' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ dueDateFormat: 'MMMM D, YYYY' });
    cleanup();

    const onUpdate2 = await renderPanel(
      standards({ ...extra, dueDateFormat: 'MMMM D, YYYY' } as Partial<PdfElement>),
      'Reference Standards Properties',
    );
    expect(dueSelect().value).toBe('MMMM D, YYYY');
    fireEvent.change(dueSelect(), { target: { value: 'DD/MM/YYYY' } });
    expect(onUpdate2).toHaveBeenLastCalledWith({ dueDateFormat: undefined });
  });

  it("its options are the Date Format list without the '' entry", async () => {
    await renderPanel(standards(), 'Reference Standards Properties');
    expect(options(dueSelect())).toEqual(DATE_FORMAT_OPTIONS.filter(([value]) => value !== ''));
  });
});
