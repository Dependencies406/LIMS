/**
 * Phase 48E — groupId / groupName are editor-only: the same elements with and without the
 * group fields produce identical jsPDF calls (text, and the shape calls too).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Job } from '../../types';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';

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
      hoisted.calls.push(['text', ...args]);
    }),
    addPage: vi.fn(),
    rect: vi.fn((...args: unknown[]) => {
      hoisted.calls.push(['rect', ...args]);
    }),
    line: vi.fn((...args: unknown[]) => {
      hoisted.calls.push(['line', ...args]);
    }),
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

function template(elements: unknown[]): PdfTemplate {
  return {
    name: 'Phase 48E',
    pageSize: 'A4',
    elements: [],
    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements }],
  } as unknown as PdfTemplate;
}

function job(): Job {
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
  } as unknown as Job;
}

async function pdfCalls(elements: unknown[]): Promise<unknown[][]> {
  hoisted.calls = [];
  await pdfTemplateRenderer.renderTemplate(template(elements), job());
  return hoisted.calls;
}

beforeEach(() => {
  hoisted.calls = [];
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
});

describe('Phase 48E — group fields are editor-only', () => {
  it('the same elements with and without groupId/groupName produce identical jsPDF calls', async () => {
    const elements = [
      { id: 'el-1', type: 'text', x: 20, y: 30, width: 300, fontSize: 11, dataSource: { type: 'text', key: 'job.title' } },
      { id: 'el-2', type: 'text', x: 20, y: 60, width: 300, fontSize: 11, staticText: 'Hello lab' },
      { id: 'el-3', type: 'rectangle', x: 20, y: 90, width: 100, height: 40, strokeColor: '#000000', strokeWidth: 1 },
      { id: 'el-4', type: 'line', x: 20, y: 150, x1: 20, y1: 150, x2: 220, y2: 150, color: '#000000', width: 1 },
    ];
    const without = await pdfCalls(elements);
    const grouped = await pdfCalls(elements.map((el) => ({ ...el, groupId: 'group-1', groupName: 'Header block' })));

    const texts = without.filter((c) => c[0] === 'text').map((c) => c[1]);
    expect(texts).toContain('Test Job');
    expect(texts).toContain('Hello lab');
    expect(without.some((c) => c[0] === 'rect')).toBe(true);
    expect(without.some((c) => c[0] === 'line')).toBe(true);
    expect(grouped).toEqual(without);
  });
});
