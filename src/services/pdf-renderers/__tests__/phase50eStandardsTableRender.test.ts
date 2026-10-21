/**
 * phase50eStandardsTableRender.test.ts
 *
 * Phase 50E Task 4, through a FULL render (renderTemplateWithContext), which
 * is what proves the element is wired into the renderer's own element switch
 * and not merely drawable on its own:
 *
 *   - the table prints on a record page beside ordinary text;
 *   - a seventh standard REJECTS the whole render with the owner's sentence —
 *     the same path 50D1's "No page of this PDF template applies to this
 *     record." takes to the screen (out of renderTemplateWithContext, through
 *     recordTemplatePrintService.generatePdfBlob, into useTemplatePdfWorkflow's
 *     catch, shown in the generator's error box);
 *   - in a Job PDF (no record in the context) it draws nothing and the rest of
 *     the page still prints;
 *   - it is never reported as missing data, and never paginates.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const hoisted = vi.hoisted(() => {
  const state = { texts: [] as string[], rects: 0, pages: 1 };
  function makePdf() {
    let fontSize = 9;
    return {
      setFontSize: vi.fn((s: number) => { fontSize = s; }),
      getFontSize: () => fontSize,
      setFont: vi.fn(),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      text: vi.fn((s: unknown) => {
        if (typeof s === 'string') state.texts.push(s);
      }),
      addPage: vi.fn(() => { state.pages += 1; }),
      rect: vi.fn(() => { state.rects += 1; }),
      line: vi.fn(),
      addFileToVFS: vi.fn(),
      addFont: vi.fn(),
      output: vi.fn(() => ({ arraybuffer: new ArrayBuffer(0) })),
      getTextWidth: (s: string) => String(s ?? '').length * fontSize * 0.5,
      internal: { pageSize: { width: 595, height: 842 } },
    } as any;
  }
  return { state, makePdf };
});

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => hoisted.makePdf()),
}));
vi.mock('../../companyInfoService', () => ({
  getCompanyInfo: vi.fn().mockResolvedValue({ companyName: 'Test Co' }),
  formatCompanyAddress: vi.fn(() => ''),
}));
vi.mock('../../customerService', () => ({
  customerService: { getCustomerByCode: vi.fn().mockResolvedValue(null) },
}));
vi.mock('../../userService', () => ({
  userService: { getUserById: vi.fn().mockResolvedValue({ displayName: 'Staff' }) },
}));
vi.mock('../../documentIndexService', () => ({
  documentIndexService: { list: vi.fn().mockResolvedValue([]) },
}));

import { pdfTemplateRenderer } from '../../pdfTemplateRenderer';
import { pdfDataResolver } from '../../pdfDataResolver';
import { STANDARDS_TABLE_HEADERS, STANDARDS_TABLE_ROW_COUNT } from '../renderStandardsTable';
import type { PdfElement, PdfPage, PdfTemplate } from '../../../modules/pdf-template-builder/types';
import type { CalibrationRecord, ReferenceStandardSnapshot, RecorderTemplate } from '../../../types';

const SIMPLE_TEMPLATE = { id: 'force', name: 'Force', sections: [] } as unknown as RecorderTemplate;

const standardsTable = (id = 'st'): PdfElement =>
  ({ id, type: 'standards-table', x: 40, y: 500, width: 500, height: 112, fontSize: 9 } as PdfElement);
const staticText = (id: string, value: string): PdfElement =>
  ({ id, type: 'text', x: 20, y: 40, width: 300, fontSize: 12, staticText: value } as PdfElement);

function template(elements: PdfElement[]): PdfTemplate {
  const page = { id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements } as PdfPage;
  return { name: 'Phase 50E', description: '', pageSize: 'A4', elements: [], pages: [page] } as unknown as PdfTemplate;
}

function standard(equipmentId: string, equipmentName: string): ReferenceStandardSnapshot {
  return {
    equipmentId,
    equationId: 'e1',
    equipmentName,
    displayName: `${equipmentName} — e1`,
    equipmentCode: 'EQ',
    coefficients: [0, 1],
    inputUnit: 'mV/V',
    outputUnit: 'kN',
    serialNumber: `${equipmentId}-sn`,
    capturedAt: new Date(2026, 9, 1),
  } as ReferenceStandardSnapshot;
}

function recordWithStandards(count: number): CalibrationRecord {
  const standardSnapshots: Record<string, ReferenceStandardSnapshot> = {};
  for (let i = 0; i < count; i++) {
    standardSnapshots[`eq-${i}:e1`] = standard(`eq-${i}`, `Device ${i}`);
  }
  return {
    id: 'rec-50e', status: 'approved', rows: [], summary: {},
    conversionSnapshots: {}, columnUnits: {}, standardSnapshots,
  } as unknown as CalibrationRecord;
}

function context(record?: CalibrationRecord) {
  return {
    ...(record ? { record } : {}),
    recordTemplate: SIMPLE_TEMPLATE,
    conversionRules: [],
    company: { name: 'Test Co', address: '', phone: '', email: '', website: '', fax: '', logo: '', taxId: '', registrationNumber: '', businessLicense: '' },
    footer: { text: '', page_number: 1, total_pages: 1 },
  };
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
  hoisted.state.texts = [];
  hoisted.state.rects = 0;
  hoisted.state.pages = 1;
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('a Reference Standards element in a full record render', () => {
  it('prints the Excel headers and the record\'s standards beside the page\'s other text', async () => {
    await pdfTemplateRenderer.renderTemplateWithContext(
      template([staticText('front', 'CALIBRATION CERTIFICATE'), standardsTable()]),
      context(recordWithStandards(2)) as any,
      {},
    );

    expect(hoisted.state.texts).toEqual([
      'CALIBRATION CERTIFICATE',
      ...STANDARDS_TABLE_HEADERS,
      'Device 0', '-', 'eq-0-sn', '-', '-',
      'Device 1', '-', 'eq-1-sn', '-', '-',
    ]);
    // Header + the two used lines, five cells each — no empty rows below (Phase 51).
    expect(hoisted.state.rects).toBe((1 + 2) * STANDARDS_TABLE_HEADERS.length);
    expect(hoisted.state.pages).toBe(1);
  });

  it('a seventh standard rejects the render with the owner sentence', async () => {
    await expect(
      pdfTemplateRenderer.renderTemplateWithContext(
        template([standardsTable()]),
        context(recordWithStandards(7)) as any,
        {},
      ),
    ).rejects.toThrowError('This record lists 7 reference standards; the certificate has room for 6.');
  });

  it('a Job PDF (no record in the context) draws nothing for it; the page still prints', async () => {
    await pdfTemplateRenderer.renderTemplateWithContext(
      template([staticText('front', 'JOB SHEET'), standardsTable()]),
      context() as any,
      {},
    );
    expect(hoisted.state.texts).toEqual(['JOB SHEET']);
    expect(hoisted.state.rects).toBe(0);
  });

  it('is never reported as missing data (it has no data source to resolve)', () => {
    expect(pdfDataResolver.validateTemplate(template([standardsTable()]), context(recordWithStandards(2)) as any)).toEqual([]);
    expect(pdfDataResolver.validateTemplate(template([standardsTable()]), context() as any)).toEqual([]);
  });
});
