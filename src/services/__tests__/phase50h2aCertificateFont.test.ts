/**
 * phase50h2aCertificateFont.test.ts
 *
 * Phase 50H2A Task 2 (owner decision: the whole certificate is printed in
 * Sarabun):
 *   - a text element, a record table (headerStyle / cellStyle font) and a
 *     standards table (font) that ask for 'Sarabun' draw in Sarabun; without
 *     those fields every family is today's;
 *   - Sarabun asked for but not registered for the pdf stops the print;
 *   - the 50H1 sentences reach the pdf unchanged; ₙ and ᵢ print as n and i.
 *
 * Everything goes through the real font manager and renderer helpers.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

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

import { pdfFontManager, CERTIFICATE_FONT_UNAVAILABLE_MESSAGE } from '../pdfFontManager';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import { renderRecordTable } from '../pdf-renderers/renderRecordTable';
import { renderStandardsTable } from '../pdf-renderers/renderStandardsTable';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';
import type { RecordTableElement, StandardsTableElement, TextElement } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord } from '../../types';
import type { RendererHelpers } from '../pdf-renderers/rendererHelpers';

// Written with char codes, never as literals or escapes (the editor can change them).
const ch = (code: number) => String.fromCharCode(code);
const SUB_0 = ch(0x2080); // ₀
const ARROW = ch(0x2192); // →
const MACRON = ch(0x0304); // combining macron (q̄)
const SUB_I = ch(0x1d62); // ᵢ
const SUB_N = ch(0x2099); // ₙ

const F0_SENTENCE = `Relative zero error, f${SUB_0} = 0.0600 %  ${ARROW}  Class 1`;
const WORST_SENTENCE = `Worst-case point class (q${MACRON}, b, v, a) = 2`;

// Every font registration downloads Sarabun: stub it, so no test touches the network.
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** A fake jsPDF that records every setFont family and every drawn text. */
function makePdf() {
  let fontSize = 10;
  const fonts: string[] = [];
  const drawn: string[] = [];
  return {
    __fonts: fonts,
    __drawn: drawn,
    setFont: vi.fn((family: string) => { fonts.push(family); }),
    setFontSize: vi.fn((s: number) => { fontSize = s; }),
    getFontSize: () => fontSize,
    setTextColor: vi.fn(),
    setDrawColor: vi.fn(),
    setLineWidth: vi.fn(),
    setFillColor: vi.fn(),
    text: vi.fn((s: unknown) => { drawn.push(String(s)); }),
    rect: vi.fn(),
    line: vi.fn(),
    addFileToVFS: vi.fn(),
    addFont: vi.fn(),
    getTextWidth: (s: string) => String(s ?? '').length * fontSize * 0.5,
    internal: { pageSize: { width: 595, height: 842 } },
  } as any;
}

async function registeredPdf() {
  const pdf = makePdf();
  expect(await pdfFontManager.ensureFontsReadyForPdf(pdf)).toBe(true);
  return pdf;
}

const helpers = (): RendererHelpers => (pdfTemplateRenderer as any).getRendererHelpers();

function drawText(pdf: any, text: string, font?: string) {
  const element = {
    id: 'txt', type: 'text', x: 20, y: 20, width: 2000, fontSize: 10, staticText: text,
    ...(font ? { font } : {}),
  } as unknown as TextElement;
  (pdfTemplateRenderer as any).renderTextElement(pdf, element, {}, {});
}

// ── The record table: a record that holds the Tension direction ────────────

const RECORD = {
  id: 'rec-font',
  status: 'approved',
  rows: [],
  summary: {},
  directions: { T: { rows: [{ M_PT: 2, M_CLS: '1' }, { M_PT: 50, M_CLS: '0.5' }], reportUnit: 'kN', conversionSnapshots: {} } },
  conversionSnapshots: {},
  columnUnits: {},
  environmentInstrument: undefined,
  standardSnapshots: {},
} as unknown as CalibrationRecord;

function recordTable(overrides: Partial<RecordTableElement> = {}): RecordTableElement {
  return {
    id: 'rt', type: 'record-table', x: 20, y: 20, width: 500,
    sections: ['M'], columns: ['M_PT', 'M_CLS'], directionId: 'T', showSectionHeaders: true,
    ...overrides,
  } as RecordTableElement;
}

const recordJob = { record: RECORD, recordTemplate: FORCE_TEMPLATE, conversionRules: [] };

function standardsTable(font?: string): StandardsTableElement {
  return { id: 'st', type: 'standards-table', x: 20, y: 20, width: 500, height: 112, ...(font ? { font } : {}) } as StandardsTableElement;
}

describe('Phase 50H2A — font: Sarabun prints every draw in Sarabun', () => {
  it('a text element with font Sarabun', async () => {
    const pdf = await registeredPdf();
    drawText(pdf, 'Calibration Certificate', 'Sarabun');
    expect(pdf.__fonts.length).toBeGreaterThan(0);
    expect(pdf.__fonts.every((f: string) => f === 'Sarabun')).toBe(true);
  });

  it('a record table with headerStyle, cellStyle and sectionHeaderStyle font Sarabun', async () => {
    const pdf = await registeredPdf();
    renderRecordTable(pdf, recordTable({
      headerStyle: { font: 'Sarabun' }, cellStyle: { font: 'Sarabun' }, sectionHeaderStyle: { font: 'Sarabun' },
    }), recordJob, undefined, helpers());
    expect(pdf.__drawn.length).toBeGreaterThan(0);
    expect(pdf.__fonts.length).toBeGreaterThan(0);
    expect(pdf.__fonts.every((f: string) => f === 'Sarabun')).toBe(true);
  });

  it('a record table with a printed header and font Sarabun', async () => {
    const pdf = await registeredPdf();
    renderRecordTable(pdf, recordTable({
      headerStyle: { font: 'Sarabun' }, cellStyle: { font: 'Sarabun' },
      headerRows: [{ cells: [{ text: `F${SUB_N}` }, { text: 'Class' }] }, { cells: [{ text: '{DIR_UNIT}' }, { text: '-' }] }],
    }), recordJob, undefined, helpers());
    expect(pdf.__drawn.slice(0, 4)).toEqual(['Fn', 'Class', 'kN', '-']);
    expect(pdf.__fonts.every((f: string) => f === 'Sarabun')).toBe(true);
  });

  it('a standards table with font Sarabun', async () => {
    const pdf = await registeredPdf();
    renderStandardsTable(pdf, standardsTable('Sarabun'), { record: RECORD }, helpers());
    expect(pdf.__drawn.length).toBeGreaterThan(0);
    expect(pdf.__fonts.every((f: string) => f === 'Sarabun')).toBe(true);
  });
});

describe('Phase 50H2A — without the font fields every family is today\'s', () => {
  it('text element, record table and standards table all draw in helvetica', async () => {
    const pdf = await registeredPdf();
    drawText(pdf, 'Calibration Certificate');
    renderRecordTable(pdf, recordTable(), recordJob, undefined, helpers());
    renderStandardsTable(pdf, standardsTable(), { record: RECORD }, helpers());
    expect(pdf.__fonts.length).toBeGreaterThan(0);
    expect(pdf.__fonts.every((f: string) => f === 'helvetica')).toBe(true);
  });

  it('Thai text still selects Sarabun without the field', async () => {
    const pdf = await registeredPdf();
    drawText(pdf, `${ch(0x0e17)}${ch(0x0e14)}`);
    expect(pdf.__fonts).toEqual(['Sarabun']);
  });
});

describe('Phase 50H2A — Sarabun asked for but not loaded', () => {
  it('applyFont throws the certificate-font error', () => {
    const pdf = makePdf();
    expect(() => pdfFontManager.applyFont(pdf, { textSample: 'abc', requestedFamily: 'Sarabun', fontSize: 10 }))
      .toThrow('The certificate font (Sarabun) could not be loaded. Check the internet connection and try again.');
    expect(CERTIFICATE_FONT_UNAVAILABLE_MESSAGE)
      .toBe('The certificate font (Sarabun) could not be loaded. Check the internet connection and try again.');
    expect(pdf.setFont).not.toHaveBeenCalled();
  });

  it('a text element with font Sarabun stops the print the same way, whatever the case', () => {
    const pdf = makePdf();
    expect(() => drawText(pdf, 'Calibration Certificate', 'sarabun')).toThrow(CERTIFICATE_FONT_UNAVAILABLE_MESSAGE);
    expect(pdf.text).not.toHaveBeenCalled();
  });

  it('Helvetica on an unregistered pdf is unchanged', () => {
    const pdf = makePdf();
    pdfFontManager.applyFont(pdf, { textSample: 'abc', requestedFamily: 'Helvetica', fontSize: 10 });
    expect(pdf.__fonts).toEqual(['helvetica']);
  });
});

describe('Phase 50H2A — the 50H1 sentences in Sarabun', () => {
  it('reach the pdf unchanged: f₀, →, q̄', async () => {
    const pdf = await registeredPdf();
    drawText(pdf, F0_SENTENCE, 'Sarabun');
    drawText(pdf, WORST_SENTENCE, 'Sarabun');
    expect(pdf.__drawn).toEqual([F0_SENTENCE, WORST_SENTENCE]);
    expect(pdf.__fonts.every((f: string) => f === 'Sarabun')).toBe(true);
  });

  it('"Fᵢ" prints "Fi" and "Fₙ" prints "Fn"', async () => {
    const pdf = await registeredPdf();
    drawText(pdf, `F${SUB_I}`, 'Sarabun');
    drawText(pdf, `F${SUB_N}`, 'Sarabun');
    expect(pdf.__drawn).toEqual(['Fi', 'Fn']);
  });
});
