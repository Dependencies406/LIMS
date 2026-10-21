/**
 * Phase 48H — through renderTemplate, the path the Job PDF preview uses:
 * - a Job's createdAt / updatedAt (Dates) print DD/MM/YYYY (owner decision D2: the resolver no
 *   longer treats a Date as empty);
 * - a saved chart element is still drawn exactly as before (D4: Chart is only hidden from the
 *   Add panel).
 * The mock jsPDF records every string drawn and every rect.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Job } from '../../types';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';

const hoisted = vi.hoisted(() => ({
  texts: [] as string[],
  rects: [] as unknown[][],
}));

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => ({
    setFontSize: vi.fn(),
    setFont: vi.fn(),
    setTextColor: vi.fn(),
    setDrawColor: vi.fn(),
    setLineWidth: vi.fn(),
    setFillColor: vi.fn(),
    text: vi.fn((s: unknown) => {
      if (typeof s === 'string') hoisted.texts.push(s);
    }),
    addPage: vi.fn(),
    rect: vi.fn((...args: unknown[]) => {
      hoisted.rects.push(args);
    }),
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

function textElement(key: string) {
  return { id: `el-${key}`, type: 'text', x: 10, y: 10, width: 400, fontSize: 10, dataSource: { type: 'text', key } };
}

function template(elements: unknown[]): PdfTemplate {
  return {
    name: 'Phase 48H',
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
    equipment: [],
    // Local times, so the expected day does not depend on the test machine's timezone
    createdAt: new Date(2026, 9, 1, 8, 0),
    updatedAt: new Date(2026, 9, 6, 23, 30),
    createdBy: 'u1',
    ...overrides,
  } as unknown as Job;
}

beforeEach(() => {
  hoisted.texts = [];
  hoisted.rects = [];
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
});

describe('Phase 48H — Job created / last-updated dates print', () => {
  it('createdAt (a Date) → DD/MM/YYYY', async () => {
    await pdfTemplateRenderer.renderTemplate(template([textElement('createdAt')]), job());
    expect(hoisted.texts).toEqual(['01/10/2026']);
  });

  it('updatedAt (a Date) → DD/MM/YYYY', async () => {
    await pdfTemplateRenderer.renderTemplate(template([textElement('updatedAt')]), job());
    expect(hoisted.texts).toEqual(['06/10/2026']);
  });

  it('both on one page, and the template is not flagged as missing data', async () => {
    const t = template([textElement('createdAt'), { ...textElement('updatedAt'), id: 'el-u', y: 40 }]);
    await pdfTemplateRenderer.renderTemplate(t, job(), { showMissingDataAsNA: true, missingDataLabel: '-' });
    expect(hoisted.texts).toEqual(['01/10/2026', '06/10/2026']);
  });
});

describe('Phase 48H — a saved chart is still drawn', () => {
  it('renderTemplate draws the chart box and its title', async () => {
    const chart = { id: 'ch1', type: 'chart', x: 100, y: 200, width: 300, height: 200, title: 'Monthly results' };
    await pdfTemplateRenderer.renderTemplate(template([chart]), job());
    expect(hoisted.texts).toEqual(['Monthly results']);
    expect(hoisted.rects).toEqual([
      [100, 200, 300, 200],
      [100, 200, 300, 200, 'FD'],
    ]);
  });
});
