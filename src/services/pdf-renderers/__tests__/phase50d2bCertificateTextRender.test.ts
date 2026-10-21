/**
 * phase50d2bCertificateTextRender.test.ts
 *
 * Phase 50D2B Task 2: a Text element with a `certificateText` source prints
 * the sentence frozen on the record (certificateTextSource.ts) through the
 * normal text path, and pdfDataResolver.validateTemplate lists a performed
 * direction whose sentence is missing — but not a direction that was not
 * performed. Ordinary text elements print as before.
 *
 * Fake jsPDF and the full-render pattern copied from
 * phase50d1DirectionPages.test.ts.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const hoisted = vi.hoisted(() => {
  const state = {
    page: 0,
    texts: [] as Array<{ s: string; page: number }>,
    fonts: [] as Array<[string, string]>,
  };
  function makePdf() {
    let fontSize = 10;
    return {
      setFontSize: vi.fn((s: number) => { fontSize = s; }),
      getFontSize: () => fontSize,
      setFont: vi.fn((name: string, style: string) => { state.fonts.push([name, style]); }),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      text: vi.fn((s: unknown) => {
        if (typeof s === 'string') state.texts.push({ s, page: state.page });
      }),
      addPage: vi.fn(() => { state.page += 1; }),
      rect: vi.fn(),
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
import type { PdfElement, PdfPage, PdfTemplate } from '../../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecorderTemplate } from '../../../types';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
  hoisted.state.page = 0;
  hoisted.state.texts = [];
  hoisted.state.fonts = [];
});
afterEach(() => {
  vi.unstubAllGlobals();
});

// ── Fixtures ────────────────────────────────────────────────────────────────

const T_TEXT = 'Tension: 2-50 kN';
const C_TEXT = 'Compression: 500-5,000 N';

function certificateText(id: string, certificateText: { blockId: string; directionId?: string }, y = 100, extra: Partial<PdfElement> = {}): PdfElement {
  return { id, type: 'text', x: 20, y, width: 400, height: 20, fontSize: 10, certificateText, ...extra } as PdfElement;
}
function staticText(id: string, text: string, y: number): PdfElement {
  return { id, type: 'text', x: 20, y, width: 400, fontSize: 12, staticText: text } as PdfElement;
}

function page(id: string, pageNumber: number, elements: PdfElement[]): PdfPage {
  return { id, pageNumber, pageSize: 'A4', orientation: 'portrait', elements } as PdfPage;
}
function template(elements: PdfElement[]): PdfTemplate {
  return { name: 'Phase 50D2B', description: '', pageSize: 'A4', elements: [], pages: [page('p1', 1, elements)] } as unknown as PdfTemplate;
}

const FORCE = {
  id: 'force',
  name: 'Force',
  sections: [],
  directions: [{ id: 'T', label: 'Tension' }, { id: 'C', label: 'Compression' }],
} as unknown as RecorderTemplate;

function record(directions: Record<string, Record<string, string> | undefined>): CalibrationRecord {
  return {
    id: 'rec-50d2b',
    status: 'approved',
    rows: [],
    summary: {},
    directions: Object.fromEntries(
      Object.entries(directions).map(([id, reportText]) => [id, { rows: [], summary: {}, ...(reportText ? { reportText } : {}) }]),
    ),
    conversionSnapshots: {},
    columnUnits: {},
  } as unknown as CalibrationRecord;
}

/** Shaped like recordTemplatePrintService.prepareRecordDataContext builds it. */
function context(rec: CalibrationRecord, recordTemplate: RecorderTemplate = FORCE) {
  return {
    record: rec,
    recordTemplate,
    conversionRules: [],
    company: { name: 'Test Co', address: '', phone: '', email: '', website: '', fax: '', logo: '', taxId: '', registrationNumber: '', businessLicense: '' },
    footer: { text: '', page_number: 1, total_pages: 1 },
  };
}

async function render(tpl: PdfTemplate, ctx: unknown, options: Record<string, unknown> = {}) {
  await pdfTemplateRenderer.renderTemplateWithContext(tpl, ctx as any, options as any);
  return hoisted.state.texts.map((t) => t.s);
}

// ── Rendering ───────────────────────────────────────────────────────────────

describe('a certificate-text element in a full render', () => {
  it('all directions on a T+C record → one line "Tension: 2-50 kN; Compression: 500-5,000 N"', async () => {
    // The record lists C first; the template order (T, C) decides.
    const rec = record({ C: { RANGE: C_TEXT }, T: { RANGE: T_TEXT } });
    const texts = await render(template([certificateText('ct', { blockId: 'RANGE' })]), context(rec));
    expect(texts).toEqual(['Tension: 2-50 kN; Compression: 500-5,000 N']);
  });

  it('one direction chosen prints that direction\'s sentence, with its name from the sentence itself', async () => {
    const rec = record({ T: { RANGE: T_TEXT }, C: { RANGE: C_TEXT } });
    const texts = await render(template([certificateText('ct', { blockId: 'RANGE', directionId: 'C' })]), context(rec));
    expect(texts).toEqual([C_TEXT]);
  });

  it('a T-only element on a C-only record draws nothing; the page\'s other text still prints', async () => {
    const rec = record({ C: { RANGE: C_TEXT } });
    const texts = await render(
      template([staticText('front', 'FRONT', 20), certificateText('ct', { blockId: 'RANGE', directionId: 'T' })]),
      context(rec),
    );
    expect(texts).toEqual(['FRONT']);
  });

  it('the [unresolved: …] marker prints as typed, in the element\'s own (normal) style', async () => {
    const marked = 'Residual: [unresolved: FIXED(1 / 0, 2)] %';
    const rec = record({ T: { RESID: marked } });
    const texts = await render(template([certificateText('ct', { blockId: 'RESID', directionId: 'T' })]), context(rec));
    expect(texts).toEqual([marked]);
    expect(hoisted.state.fonts.length).toBeGreaterThan(0);
    expect(hoisted.state.fonts.every(([, style]) => style === 'normal')).toBe(true);
  });

  it('a missing sentence prints "-" with showMissingDataAsNA, nothing without it', async () => {
    const rec = record({ T: { OTHER: 'x' } });
    const tpl = template([certificateText('ct', { blockId: 'RANGE', directionId: 'T' })]);
    expect(await render(tpl, context(rec))).toEqual([]);
    hoisted.state.texts = [];
    expect(await render(tpl, context(rec), { showMissingDataAsNA: true })).toEqual(['-']);
  });

  it('control: an ordinary static text element prints as before next to it', async () => {
    const rec = record({ T: { RANGE: T_TEXT } });
    const texts = await render(
      template([staticText('a', 'STATIC', 20), certificateText('ct', { blockId: 'RANGE' })]),
      context(rec),
    );
    expect(texts).toEqual(['STATIC', T_TEXT]);
  });
});

// ── validateTemplate ────────────────────────────────────────────────────────

describe('validateTemplate with certificate-text elements', () => {
  it('a performed direction without the sentence is listed, naming the block and the direction', () => {
    const rec = record({ T: { OTHER: 'x' }, C: { RANGE: C_TEXT } });
    const tpl = template([
      certificateText('ct-t', { blockId: 'RANGE', directionId: 'T' }),
      certificateText('ct-all', { blockId: 'RANGE' }),
    ]);
    expect(pdfDataResolver.validateTemplate(tpl, context(rec) as any)).toEqual([
      { elementId: 'ct-t', elementType: 'text', elementName: 'Certificate text', dataSource: 'certificateText.RANGE (T)', section: 'record', reason: 'missing' },
      { elementId: 'ct-all', elementType: 'text', elementName: 'Certificate text', dataSource: 'certificateText.RANGE', section: 'record', reason: 'missing' },
    ]);
  });

  it('a direction that was not performed is not listed; a present sentence is not listed', () => {
    const rec = record({ C: { RANGE: C_TEXT } });
    const tpl = template([
      certificateText('ct-t', { blockId: 'RANGE', directionId: 'T' }),
      certificateText('ct-c', { blockId: 'RANGE', directionId: 'C' }),
      certificateText('ct-all', { blockId: 'RANGE' }),
    ]);
    expect(pdfDataResolver.validateTemplate(tpl, context(rec) as any)).toEqual([]);
  });

  it('no sentence chosen yet is listed', () => {
    const rec = record({ T: { RANGE: T_TEXT } });
    const reports = pdfDataResolver.validateTemplate(template([certificateText('ct', { blockId: '' })]), context(rec) as any);
    expect(reports.map((r) => [r.elementId, r.dataSource])).toEqual([['ct', 'certificateText.(no sentence chosen)']]);
  });

  it('a Job context (no record) lists nothing for a certificate-text element', () => {
    const job = { jobNumber: 'J-1' };
    expect(pdfDataResolver.validateTemplate(template([certificateText('ct', { blockId: 'RANGE' })]), job as any)).toEqual([]);
  });
});
