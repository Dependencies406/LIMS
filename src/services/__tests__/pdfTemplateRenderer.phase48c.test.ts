/**
 * Phase 48C — dates in PDF text default to DD/MM/YYYY (owner decision D3),
 * through renderTemplate. The mock jsPDF records every string drawn.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Job } from '../../types';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';

const hoisted = vi.hoisted(() => ({
  texts: [] as string[],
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

function textElement(key: string, type: string, extra: Record<string, unknown> = {}) {
  return { id: `el-${key}`, type: 'text', x: 10, y: 10, width: 400, fontSize: 10, dataSource: { type, key }, ...extra };
}

function template(elements: unknown[]): PdfTemplate {
  return {
    name: 'Phase 48C dates',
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
    createdAt: new Date('2026-10-01T08:00:00Z'),
    updatedAt: new Date('2026-10-06T08:00:00Z'),
    createdBy: 'u1',
    ...overrides,
  } as unknown as Job;
}

/** The strings drawn for one text element. */
async function drawn(element: unknown, jobOverrides: Record<string, unknown> = {}): Promise<string[]> {
  hoisted.texts = [];
  await pdfTemplateRenderer.renderTemplate(template([element]), job(jobOverrides));
  return hoisted.texts;
}

beforeEach(() => {
  hoisted.texts = [];
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
});

describe('Phase 48C — PDF dates default to DD/MM/YYYY', () => {
  it("a date-typed element with no dateFormat and value '2026-10-06' → '06/10/2026'", async () => {
    expect(await drawn(textElement('job.date', 'date'), { receivedDate: '2026-10-06' })).toEqual(['06/10/2026']);
  });

  it('the completed and expected finish dates print the same way', async () => {
    expect(await drawn(textElement('job.completedDate', 'text'), { completedDate: '2026-10-07' })).toEqual(['07/10/2026']);
    expect(await drawn(textElement('job.expectedFinishDate', 'date'), { expectedFinishDate: '2026-12-31' })).toEqual([
      '31/12/2026',
    ]);
  });

  it('a Date value → DD/MM/YYYY', async () => {
    const eq = { id: 'eq-1', name: 'Gauge', calibrationDate: new Date(2026, 9, 6, 14, 3) };
    expect(await drawn(textElement('equipment.calibrationDate', 'text'), { equipment: [eq] })).toEqual(['06/10/2026']);
  });

  it('an invalid Date draws nothing: the resolver reports it missing', async () => {
    const eq = { id: 'eq-1', name: 'Gauge', calibrationDate: new Date('x') };
    const element = textElement('equipment.calibrationDate', 'text');
    expect(await drawn(element, { equipment: [eq] })).toEqual([]);
    hoisted.texts = [];
    await pdfTemplateRenderer.renderTemplate(template([element]), job({ equipment: [eq] }), {
      showMissingDataAsNA: true,
      missingDataLabel: '-',
    });
    expect(hoisted.texts).toEqual(['-']);
  });

  it('a Firestore Timestamp (has toDate) → DD/MM/YYYY', async () => {
    const stamp = { seconds: 0, nanoseconds: 0, toDate: () => new Date(2026, 9, 6, 9, 0) };
    const eq = { id: 'eq-1', name: 'Gauge', calibrationDate: stamp };
    expect(await drawn(textElement('equipment.calibrationDate', 'text'), { equipment: [eq] })).toEqual(['06/10/2026']);
  });

  it('an ISO date-time string → DD/MM/YYYY', async () => {
    const eq = { id: 'eq-1', name: 'Gauge', calibrationDate: '2026-10-06T03:00:00Z' };
    expect(await drawn(textElement('equipment.calibrationDate', 'text'), { equipment: [eq] })).toEqual(['06/10/2026']);
  });

  it("an explicit 'DD MMM YYYY' is kept", async () => {
    const el = textElement('job.date', 'date', { dateFormat: 'DD MMM YYYY' });
    expect(await drawn(el, { receivedDate: '2026-10-06' })).toEqual(['06 Oct 2026']);
  });

  it("a non-date string such as 'Lab 2026-10' is unchanged", async () => {
    expect(await drawn(textElement('job.title', 'text'), { title: 'Lab 2026-10' })).toEqual(['Lab 2026-10']);
  });

  it("a date field holding '06/10/2026' (not ISO) prints as stored, not read month-first", async () => {
    expect(await drawn(textElement('job.date', 'date'), { receivedDate: '06/10/2026' })).toEqual(['06/10/2026']);
  });

  it('an empty date stays empty', async () => {
    expect(await drawn(textElement('job.date', 'date'), { receivedDate: '' })).toEqual([]);
  });
});
