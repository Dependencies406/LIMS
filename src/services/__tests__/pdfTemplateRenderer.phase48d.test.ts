/**
 * Phase 48D — renderer proofs for the Add panel and Layers.
 * - Customer contact, phone and email (Add panel "Customer" items, which have no section
 *   component) print the value from a sample job.
 * - A text element with and without `layerName` produces identical text calls.
 * The mock jsPDF records every text call.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Job } from '../../types';
import type { PdfElement, PdfTemplate } from '../../modules/pdf-template-builder/types';

const hoisted = vi.hoisted(() => ({
  calls: [] as unknown[][],
}));

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => ({
    setFontSize: vi.fn(),
    setFont: vi.fn(),
    setTextColor: vi.fn(),
    setDrawColor: vi.fn(),
    setLineWidth: vi.fn(),
    setFillColor: vi.fn(),
    text: vi.fn((...args: unknown[]) => {
      hoisted.calls.push(args);
    }),
    addPage: vi.fn(),
    rect: vi.fn(),
    line: vi.fn(),
    addFileToVFS: vi.fn(),
    addFont: vi.fn(),
    output: vi.fn(() => ({ arraybuffer: new ArrayBuffer(0) })),
    getTextWidth: (s: string) => Math.max(4, String(s).length * 4.5),
    internal: { pageSize: { width: 595, height: 842 } },
  })),
}));

vi.mock('../companyInfoService', () => ({
  getCompanyInfo: vi.fn().mockResolvedValue({ companyName: 'Test Co' }),
  formatCompanyAddress: vi.fn(() => ''),
}));
vi.mock('../customerService', () => ({
  customerService: { getCustomerByCode: vi.fn().mockResolvedValue(null) },
}));
vi.mock('../userService', () => ({
  userService: { getUserById: vi.fn().mockResolvedValue({ displayName: 'Staff' }) },
}));
vi.mock('../documentIndexService', () => ({
  documentIndexService: { list: vi.fn().mockResolvedValue([]) },
}));

import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import { ADD_PANEL_CATEGORIES, buildAddPanelPayload } from '../../modules/pdf-template-builder/addPanelCatalog';

function template(elements: unknown[]): PdfTemplate {
  return {
    name: 'Phase 48D',
    pageSize: 'A4',
    elements: [],
    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements }],
  } as unknown as PdfTemplate;
}

function job(overrides: Record<string, unknown> = {}): Job {
  return {
    id: 'job-1',
    jobId: 'JOB-001',
    title: 'Test Job',
    status: 'In Progress',
    customerCode: '',
    customerName: 'Acme',
    customerContact: 'Somchai Contact',
    customerPhone: '02-555-0199',
    customerEmail: 'lab@acme.example',
    equipment: [],
    createdAt: new Date('2026-10-01T08:00:00Z'),
    updatedAt: new Date('2026-10-06T08:00:00Z'),
    createdBy: 'u1',
    ...overrides,
  } as unknown as Job;
}

async function textCalls(elements: unknown[]): Promise<unknown[][]> {
  hoisted.calls = [];
  await pdfTemplateRenderer.renderTemplate(template(elements), job());
  return hoisted.calls;
}

const drawnStrings = (calls: unknown[][]) => calls.map((c) => c[0]).filter((s): s is string => typeof s === 'string');

beforeEach(() => {
  hoisted.calls = [];
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
});

describe('Phase 48D — Customer items from the Add panel print the job value', () => {
  const customerItems = ADD_PANEL_CATEGORIES.find((c) => c.id === 'customer')!.items.filter((i) => i.kind === 'customerField');

  it('the three customer fields are listed', () => {
    expect(customerItems.map((i) => (i as any).dataSourceKey)).toEqual([
      'customer.contact_person',
      'customer.phone',
      'customer.email',
    ]);
  });

  it.each([
    ['customer.contact_person', 'Somchai Contact'],
    ['customer.phone', '02-555-0199'],
    ['customer.email', 'lab@acme.example'],
  ])('%s draws "%s"', async (key, expected) => {
    const item = customerItems.find((i) => (i as any).dataSourceKey === key)!;
    const element = buildAddPanelPayload(item) as PdfElement;
    const strings = drawnStrings(await textCalls([element]));
    expect(strings.join('|')).toContain(expected);
  });
});

describe('Phase 48D — layerName is editor-only', () => {
  it('the same text element with and without layerName produces identical text calls', async () => {
    const base = {
      id: 'el-1', type: 'text', x: 20, y: 30, width: 300, fontSize: 11,
      dataSource: { type: 'text', key: 'job.title' },
    };
    const staticBase = { id: 'el-2', type: 'text', x: 20, y: 60, width: 300, fontSize: 11, staticText: 'Hello lab' };
    const without = await textCalls([base, staticBase]);
    const withName = await textCalls([
      { ...base, layerName: 'Header logo' },
      { ...staticBase, layerName: 'Greeting' },
    ]);
    expect(drawnStrings(without)).toContain('Test Job');
    expect(drawnStrings(without)).toContain('Hello lab');
    expect(withName).toEqual(without);
  });
});
