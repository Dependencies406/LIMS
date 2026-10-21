/**
 * phase54c1RecordTableNumberFormat.test.ts
 *
 * Phase 54C1 Task 5.2 — a Record Table column can print with its own decimals
 * (`columnNumberFormat`), separately from the recorder template's format that
 * the certificate shares.
 *
 * What is proved here: a column with an entry prints Excel TEXT digits (fixed
 * and scientific) while its neighbours keep the recorder format; a text cell
 * such as "-" prints as it is; a converted value is rounded AFTER conversion;
 * an invalid entry and no entry both print exactly the recorder format; and
 * the measure pass (measureRecordTableHeights) sees the same text the draw
 * pass draws.
 *
 * The fake jsPDF and the real renderer helpers follow
 * phase51RecordTableColumns.test.ts.
 */

import { describe, it, expect, vi } from 'vitest';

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

import { formatRecordValueForPdf, getRecordTableColumns, renderRecordTable } from '../renderRecordTable';
import { pdfTemplateRenderer } from '../../pdfTemplateRenderer';
import type { RecordTableColumnNumberFormat, RecordTableElement } from '../../../modules/pdf-template-builder/types';
import type { CalibrationRecord, ConversionRule, RecordColumn, RecorderTemplate } from '../../../types';
import type { RendererHelpers } from '../rendererHelpers';

// ── A fake jsPDF: font-size-aware widths, every draw call recorded in order ─

function makePdf() {
  let fontSize = 10;
  const calls: Array<{ op: string; args: unknown[] }> = [];
  const record = (op: string) => vi.fn((...args: unknown[]) => { calls.push({ op, args }); });
  return {
    __calls: calls,
    setFontSize: vi.fn((s: number) => { fontSize = s; calls.push({ op: 'setFontSize', args: [s] }); }),
    getFontSize: () => fontSize,
    setFont: record('setFont'),
    setTextColor: record('setTextColor'),
    setDrawColor: record('setDrawColor'),
    setLineWidth: record('setLineWidth'),
    setFillColor: record('setFillColor'),
    text: record('text'),
    rect: record('rect'),
    line: record('line'),
    getTextWidth: (s: string) => String(s ?? '').length * fontSize * 0.5,
    internal: { pageSize: { width: 595, height: 842 } },
  } as any;
}

const helpers = (): RendererHelpers => (pdfTemplateRenderer as any).getRendererHelpers();

const textCalls = (pdf: any): string[] =>
  pdf.__calls.filter((c: any) => c.op === 'text').map((c: any) => String(c.args[0]));
const rects = (pdf: any): number[][] =>
  pdf.__calls.filter((c: any) => c.op === 'rect').map((c: any) => c.args.slice(0, 4) as number[]);

// ── A RelErr-like table: forces, an error, a v_eff, a remark ───────────────

const KEYS = ['R_F', 'R_Q', 'R_VEFF', 'R_REM'];

function template(): RecorderTemplate {
  return {
    id: 'relerr-like',
    name: 'RelErr-like',
    sections: [
      {
        id: 'R', label: 'RelErr', order: 0,
        columns: [
          // The recorder's own formats — what the certificate prints.
          { id: 'F', label: 'F', order: 0, type: 'number', numberFormat: { notation: 'fixed', decimals: 2 } },
          { id: 'Q', label: 'q', order: 1, type: 'formula', expression: '0', numberFormat: { notation: 'fixed', decimals: 1 } },
          { id: 'VEFF', label: 'veff', order: 2, type: 'number', numberFormat: { notation: 'fixed', decimals: 0 } },
          { id: 'REM', label: 'Remark', order: 3, type: 'text' },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
  } as unknown as RecorderTemplate;
}

function record(rows?: CalibrationRecord['rows']): CalibrationRecord {
  return {
    id: 'rec-54c1',
    status: 'draft',
    rows: rows ?? [
      { R_F: 1.9996178243273723, R_Q: 0.019112435785383936, R_VEFF: 11619.888433, R_REM: 'ok' },
      { R_F: 2.675, R_Q: '-', R_VEFF: 1000000, R_REM: 'ok' },
    ],
    summary: {},
    columnUnits: {},
    conversionSnapshots: {},
    reportUnit: 'kN',
  } as unknown as CalibrationRecord;
}

function element(overrides: Partial<RecordTableElement> = {}): RecordTableElement {
  return {
    id: 'rt', type: 'record-table', x: 28, y: 100, width: 539, height: 400, fontSize: 9,
    showSectionHeaders: false,
    ...overrides,
  } as RecordTableElement;
}

const jobData = (rec: CalibrationRecord = record()) => ({ record: rec, recordTemplate: template(), conversionRules: [] });

function draw(el: RecordTableElement, rec: CalibrationRecord = record()) {
  const pdf = makePdf();
  renderRecordTable(pdf, el, jobData(rec), undefined, helpers());
  return pdf;
}

/** The body text of each row, in column order (the column-name row draws one line per column first). */
const bodyRows = (pdf: any): string[][] => {
  const body = textCalls(pdf).slice(KEYS.length);
  const rows: string[][] = [];
  for (let i = 0; i < body.length; i += KEYS.length) rows.push(body.slice(i, i + KEYS.length));
  return rows;
};

// ── 1. The override prints Excel TEXT digits; other columns are untouched ──

describe('a column with an entry prints its own decimals', () => {
  it('fixed: R_F at 5 decimals, R_Q at 3; R_VEFF and the remark keep the recorder format', () => {
    const el = element({ columnNumberFormat: { R_F: { decimals: 5 }, R_Q: { decimals: 3 } } });
    expect(bodyRows(draw(el))).toEqual([
      ['1.99962', '0.019', '11620', 'ok'],
      ['2.67500', '-', '1000000', 'ok'],
    ]);
    // Without the field: the recorder format (2, 1 and 0 decimals), unchanged
    // by this phase — including its "2.67" for 2.675 (binary toFixed), which
    // is why the data record needs its own Excel-rounded decimals.
    expect(bodyRows(draw(element()))).toEqual([
      ['2.00', '0.0', '11620', 'ok'],
      ['2.67', '-', '1000000', 'ok'],
    ]);
  });

  it('scientific: v_eff as "0.00E+00"', () => {
    const el = element({ columnNumberFormat: { R_VEFF: { decimals: 2, scientific: true } } });
    expect(bodyRows(draw(el)).map((row) => row[2])).toEqual(['1.16E+04', '1.00E+06']);
  });

  it('halves round away from zero (2.675 at 2 decimals → "2.68")', () => {
    const el = element({ columnNumberFormat: { R_F: { decimals: 2 } } });
    expect(bodyRows(draw(el, record([{ R_F: 2.675 }, { R_F: -2.675 }]))).map((row) => row[0])).toEqual(['2.68', '-2.68']);
  });

  it('a "-" a formula returned, and any other text, prints as it is', () => {
    const q = getRecordTableColumns(element({ columnNumberFormat: { R_Q: { decimals: 3 } } }), template())[1];
    expect(formatRecordValueForPdf('-', q.column, undefined, q.numberFormat)).toBe('-');
    expect(formatRecordValueForPdf('PASS', q.column, undefined, q.numberFormat)).toBe('PASS');
    expect(formatRecordValueForPdf(null, q.column, undefined, q.numberFormat)).toBe('');
  });

  it('the column plan carries the entry only when the element has one', () => {
    const cols = getRecordTableColumns(element({ columnNumberFormat: { R_Q: { decimals: 3 } } }), template());
    expect(cols.map((c) => c.numberFormat)).toEqual([undefined, { decimals: 3 }, undefined, undefined]);
    expect(cols.map((c) => Object.hasOwn(c, 'numberFormat'))).toEqual([false, true, false, false]);
    expect(getRecordTableColumns(element(), template()).some((c) => Object.hasOwn(c, 'numberFormat'))).toBe(false);
  });
});

// ── 2. Conversion first, then the override's rounding ─────────────────────

describe('a converted value is rounded AFTER conversion', () => {
  const RULE: ConversionRule = {
    id: 'r1', name: 'mV/V to %', fromUnit: 'mV/V', toUnit: '%', expression: 'VALUE * 100',
    active: true, createdAt: new Date(), updatedAt: new Date(), createdBy: 'admin1',
  };
  const converting: RecordColumn = {
    id: 'A', label: 'A', order: 0, type: 'formula', expression: '0',
    conversionEnabled: true, conversionSourceUnit: 'mV/V',
  };
  const three: RecordTableColumnNumberFormat = { decimals: 3 };

  it('live rule: 0.0123456 mV/V → 1.23456 % → "1.235" (rounding first would give "1.200")', () => {
    expect(formatRecordValueForPdf(0.0123456, converting, { targetUnit: '%', rules: [RULE] }, three)).toBe('1.235');
  });

  it('frozen snapshot: its convertedValue is the number rounded', () => {
    const text = formatRecordValueForPdf(0.0123456, converting, {
      targetUnit: '%',
      rules: [],
      snapshot: {
        ruleId: 'r1', ruleName: 'mV/V to %', expression: 'VALUE * 100',
        sourceUnit: 'mV/V', targetUnit: '%', rawValue: 0.0123456, convertedValue: 1.23456, capturedAt: new Date(),
      },
    }, three);
    expect(text).toBe('1.235');
  });

  it('a failed conversion keeps its " [!]" marker after the overridden digits', () => {
    expect(formatRecordValueForPdf(0.0123456, converting, { targetUnit: '%', rules: [] }, three)).toBe('0.012 [!]');
  });
});

// ── 3. Invalid entries and no entry: exactly the recorder format ───────────

describe('an invalid entry, or none, prints exactly what the recorder format prints', () => {
  const invalid = [
    { decimals: 11 },
    { decimals: -1 },
    { decimals: 1.5 },
    { decimals: Number.NaN },
    { decimals: '3' },
    {},
    null,
  ] as unknown as RecordTableColumnNumberFormat[];

  it.each(invalid.map((entry) => [JSON.stringify(entry), entry]))('entry %s', (_label, entry) => {
    const el = element({ columnNumberFormat: { R_F: entry, R_Q: entry, R_VEFF: entry } });
    expect(textCalls(draw(el))).toEqual(textCalls(draw(element())));
  });

  it('formatRecordValueForPdf: an invalid or absent entry equals the call without it', () => {
    const f = getRecordTableColumns(element(), template())[0].column;
    for (const value of [1.9996178243273723, 2.675, -0.004, 11619.888433]) {
      const plain = formatRecordValueForPdf(value, f);
      expect(formatRecordValueForPdf(value, f, undefined, undefined)).toBe(plain);
      for (const entry of invalid) expect(formatRecordValueForPdf(value, f, undefined, entry)).toBe(plain);
    }
  });

  it('a non-finite number keeps the recorder path even with a valid entry', () => {
    const f = getRecordTableColumns(element(), template())[0].column;
    expect(formatRecordValueForPdf(Number.NaN, f, undefined, { decimals: 3 })).toBe(formatRecordValueForPdf(Number.NaN, f));
  });

  it('an empty map draws exactly as no map', () => {
    expect(textCalls(draw(element({ columnNumberFormat: {} })))).toEqual(textCalls(draw(element())));
  });
});

// ── 4. Measure and draw use the same text ─────────────────────────────────

describe('measured row heights use the overridden text', () => {
  it('a 10-decimal override that wraps in an equal-width column: measured = drawn, and taller than without', () => {
    // A 120 pt table: four equal columns of 30 pt (22 pt inside the padding).
    // "1.9996178243E+00" is 16 characters — 48 pt on the fake even at the
    // 6 pt floor — so it wraps, while the recorder's "2.00" fits one line.
    const longRows = [{ R_F: 1.9996178243273723, R_Q: 0.5, R_VEFF: 1, R_REM: 'ok' }];
    const wrap = { overflowMode: 'wrap' as const, maxWrapLines: 6, columnWidthMode: 'equal' as const, width: 120 };
    const withOverride = element({ ...wrap, columnNumberFormat: { R_F: { decimals: 10, scientific: true } } });
    const without = element(wrap);
    const rec = record(longRows);

    const measured = (pdfTemplateRenderer as any).measureRecordTableHeights(makePdf(), withOverride, jobData(rec));
    const measuredWithout = (pdfTemplateRenderer as any).measureRecordTableHeights(makePdf(), without, jobData(rec));

    const drawn = rects(draw(withOverride, rec));
    // Header row: fill + border per column (8 rects); the body row's first rect follows.
    const drawnHeader = drawn[0][3];
    const drawnRow = drawn[KEYS.length * 2][3];

    expect(measured.headerHeight).toBeCloseTo(drawnHeader, 9);
    expect(measured.rowHeights).toHaveLength(1);
    expect(measured.rowHeights[0]).toBeCloseTo(drawnRow, 9);
    // The override really changes the height, so the agreement is not by chance.
    expect(measured.rowHeights[0]).toBeGreaterThan(measuredWithout.rowHeights[0]);
  });
});
