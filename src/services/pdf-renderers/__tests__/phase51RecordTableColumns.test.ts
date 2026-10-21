/**
 * phase51RecordTableColumns.test.ts
 *
 * Phase 51 Tasks 2 and 6 — a Record Table's column width mode (Auto / Equal /
 * Custom %) and per-column body alignment (Left / Centre / Right).
 *
 * What is proved here: a table without the new fields lays out and draws
 * exactly as the content-based ladder does; 'equal' and 'custom' widths fill
 * the table in the declared proportions and reach BOTH the draw pass
 * (renderRecordTable) and the measure pass (measureRecordTableHeights), so
 * pagination slices against the widths drawn; a column's alignment entry moves
 * its body text; and a printed header's spanning cells follow the new widths.
 *
 * The fake jsPDF and the real renderer helpers follow
 * phase50h2aRecordTableHeader.test.ts.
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

import {
  computeRecordTableLayout,
  declaredRecordTableColumnWidths,
  distributeRecordTableColumnWidths,
  formatRecordValueForPdf,
  getRecordTableColumns,
  renderRecordTable,
  RECORD_TABLE_MIN_COLUMN_WIDTH,
} from '../renderRecordTable';
import { pdfTemplateRenderer } from '../../pdfTemplateRenderer';
import type { RecordTableElement } from '../../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecorderTemplate } from '../../../types';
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

type TextCall = { s: string; x: number; y: number; opts: { align?: string; maxWidth?: number } };
const textCalls = (pdf: any): TextCall[] =>
  pdf.__calls
    .filter((c: any) => c.op === 'text')
    .map((c: any) => ({ s: String(c.args[0]), x: c.args[1] as number, y: c.args[2] as number, opts: c.args[3] as TextCall['opts'] }));
const rects = (pdf: any): number[][] =>
  pdf.__calls.filter((c: any) => c.op === 'rect').map((c: any) => c.args.slice(0, 4) as number[]);

// ── A Force-like six-column table (the Machine Classification table) ──────

const X = 28;
const WIDTH = 539;
const KEYS = ['M_FN', 'M_Q', 'M_B', 'M_V', 'M_RES', 'M_CLS'];

function template(): RecorderTemplate {
  return {
    id: 'force-like',
    name: 'Force-like',
    sections: [
      {
        id: 'M', label: 'Machine', order: 0,
        columns: [
          { id: 'FN', label: 'Fn', order: 0, type: 'number' },
          { id: 'Q', label: 'q', order: 1, type: 'number' },
          { id: 'B', label: 'b', order: 2, type: 'number' },
          { id: 'V', label: 'v', order: 3, type: 'number' },
          { id: 'RES', label: 'Resolution', order: 4, type: 'number' },
          { id: 'CLS', label: 'Class', order: 5, type: 'text' },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
  } as unknown as RecorderTemplate;
}

function record(cls: [string, string] = ['1', '0.5']): CalibrationRecord {
  return {
    id: 'rec-51',
    status: 'draft',
    rows: [
      { M_FN: 2, M_Q: 0.12, M_B: 0.05, M_V: 0.01, M_RES: 0.001, M_CLS: cls[0] },
      { M_FN: 50, M_Q: -0.08, M_B: 0.03, M_V: 0.02, M_RES: 0.001, M_CLS: cls[1] },
    ],
    summary: {},
    columnUnits: {},
    conversionSnapshots: {},
    reportUnit: 'kN',
  } as unknown as CalibrationRecord;
}

function element(overrides: Partial<RecordTableElement> = {}): RecordTableElement {
  return {
    id: 'rt', type: 'record-table', x: X, y: 100, width: WIDTH, height: 400, fontSize: 9,
    showSectionHeaders: false,
    ...overrides,
  } as RecordTableElement;
}

const jobData = (rec: CalibrationRecord = record()) => ({ record: rec, recordTemplate: template(), conversionRules: [] });

function layoutFor(el: RecordTableElement, rec: CalibrationRecord = record()) {
  return computeRecordTableLayout({
    pdf: makePdf(),
    columns: getRecordTableColumns(el, template()),
    rows: rec.rows,
    conversionRules: [],
    conversionSnapshotFor: () => undefined,
    totalWidth: WIDTH,
    fontSize: 9,
    headerFontSize: 9,
    sectionHeaderFontSize: 9,
    showSectionHeaders: false,
    spans: [],
    cellPadding: 4,
    cellBold: false,
    headerBold: true,
    sectionHeaderBold: true,
    helpers: helpers(),
    columnWidthMode: el.columnWidthMode,
    columnWidthPercents: el.columnWidthPercents,
  });
}

function draw(el: RecordTableElement, rec: CalibrationRecord = record()) {
  const pdf = makePdf();
  renderRecordTable(pdf, el, jobData(rec), undefined, helpers());
  return pdf;
}

/** Body text calls only: the column-name row draws one line per column first. */
const bodyCalls = (pdf: any) => textCalls(pdf).slice(KEYS.length);

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

// ── 1. No new fields: exactly the content-based widths and today's draw ────

describe('a table without the new fields prints as before', () => {
  it('colWidths are the content-based distribution (header vs cell natural width + padding)', () => {
    const rec = record();
    const cols = getRecordTableColumns(element(), template());
    // The natural width the ladder starts from, computed here by hand: the
    // fake measures length × fontSize × 0.5, at the 9 pt the element sets.
    const natural = cols.map((col) => {
      const header = col.label.length * 9 * 0.5;
      const cells = rec.rows.map((row) => formatRecordValueForPdf(row[col.key], col.column).length * 9 * 0.5);
      return Math.max(header, ...cells) + 4 * 2;
    });
    const expected = distributeRecordTableColumnWidths(natural, WIDTH, RECORD_TABLE_MIN_COLUMN_WIDTH);

    expect(layoutFor(element()).colWidths).toEqual(expected);
    expect(layoutFor(element({ columnWidthMode: 'auto' })).colWidths).toEqual(expected);
  });

  it('every pdf.text call is identical with no fields, with mode "auto", and with auto + unused percents', () => {
    const plain = textCalls(draw(element()));
    expect(plain.length).toBeGreaterThan(KEYS.length);
    expect(textCalls(draw(element({ columnWidthMode: 'auto' })))).toEqual(plain);
    expect(textCalls(draw(element({
      columnWidthMode: 'auto',
      columnWidthPercents: { M_FN: 50, M_CLS: 5 },
      columnAlign: {},
    })))).toEqual(plain);
  });

  it('body text keeps the type rule: numbers right at cx + cw − padding, text left at cx + padding', () => {
    const { colWidths } = layoutFor(element());
    const colX = colWidths.map((_, i) => X + sum(colWidths.slice(0, i)));
    const firstRow = bodyCalls(draw(element())).slice(0, KEYS.length);

    for (let i = 0; i < 5; i++) {
      expect(firstRow[i].opts.align).toBe('right');
      expect(firstRow[i].x).toBeCloseTo(colX[i] + colWidths[i] - 4, 9);
    }
    expect(firstRow[5].opts.align).toBe('left');
    expect(firstRow[5].x).toBeCloseTo(colX[5] + 4, 9);
  });
});

// ── 2. Equal: six widths of 539/6, reaching both the draw and the measure pass ─

describe("'equal' widths", () => {
  it('gives six widths of 539 / 6', () => {
    const { colWidths } = layoutFor(element({ columnWidthMode: 'equal' }));
    expect(colWidths).toHaveLength(6);
    colWidths.forEach((w) => expect(w).toBeCloseTo(WIDTH / 6, 9));
    expect(declaredRecordTableColumnWidths(KEYS, WIDTH, 'equal', undefined)).toEqual(KEYS.map(() => WIDTH / 6));
  });

  it('the draw pass draws every cell 539 / 6 wide, starting at x', () => {
    const drawn = rects(draw(element({ columnWidthMode: 'equal' })));
    // Header row: fill + border per column.
    for (let i = 0; i < 6; i++) {
      expect(drawn[i * 2][0]).toBeCloseTo(X + (WIDTH / 6) * i, 9);
      expect(drawn[i * 2][2]).toBeCloseTo(WIDTH / 6, 9);
    }
  });

  it('measure and draw get the same widths: the measured row heights are the heights drawn', () => {
    // A class text so long it still needs two lines at the 6 pt floor in an
    // equal column (~90 pt), but fits one line in its wide auto column — so
    // the row heights show which widths each pass used.
    const long = 'Class 1 from 2 kN to 50 kN, class 0.5 above';
    const rec = record([long, '1']);
    const wrap = { overflowMode: 'wrap' as const, maxWrapLines: 6 };

    const equalEl = element({ ...wrap, columnWidthMode: 'equal' });
    const measuredEqual = (pdfTemplateRenderer as any).measureRecordTableHeights(makePdf(), equalEl, jobData(rec));
    const measuredAuto = (pdfTemplateRenderer as any).measureRecordTableHeights(makePdf(), element(wrap), jobData(rec));

    const drawn = rects(draw(equalEl, rec));
    const headerHeight = drawn[0][3];
    const drawnRowHeights = [drawn[12][3], drawn[24][3]];

    expect(measuredEqual.headerHeight).toBeCloseTo(headerHeight, 9);
    expect(measuredEqual.rowHeights).toHaveLength(2);
    measuredEqual.rowHeights.forEach((h: number, i: number) => expect(h).toBeCloseTo(drawnRowHeights[i], 9));
    // The equal layout really differs from auto here, so the agreement above is not by chance.
    expect(measuredEqual.rowHeights[0]).not.toBeCloseTo(measuredAuto.rowHeights[0], 3);
  });
});

// ── 3. Custom: the declared ratio, scaled to fill the table ────────────────

describe("'custom' widths", () => {
  it('{15,15,15,10,25,20} gives widths in that ratio, filling 539', () => {
    const percents = { M_FN: 15, M_Q: 15, M_B: 15, M_V: 10, M_RES: 25, M_CLS: 20 };
    const { colWidths } = layoutFor(element({ columnWidthMode: 'custom', columnWidthPercents: percents }));
    const expected = [15, 15, 15, 10, 25, 20].map((p) => (WIDTH * p) / 100);
    colWidths.forEach((w, i) => expect(w).toBeCloseTo(expected[i], 9));
    expect(sum(colWidths)).toBeCloseTo(WIDTH, 9);
  });

  it('percents adding up to 80 are scaled to fill 539', () => {
    const percents = { M_FN: 10, M_Q: 10, M_B: 10, M_V: 10, M_RES: 20, M_CLS: 20 };
    const widths = declaredRecordTableColumnWidths(KEYS, WIDTH, 'custom', percents)!;
    [10, 10, 10, 10, 20, 20].forEach((p, i) => expect(widths[i]).toBeCloseTo((WIDTH * p) / 80, 9));
    expect(sum(widths)).toBeCloseTo(WIDTH, 9);
  });

  it('a column with no entry (or 0) weighs 100 / n', () => {
    const percents = { M_FN: 20, M_Q: 20, M_B: 20, M_V: 20, M_RES: 0 }; // M_RES 0, M_CLS missing
    const widths = declaredRecordTableColumnWidths(KEYS, WIDTH, 'custom', percents)!;
    const weights = [20, 20, 20, 20, 100 / 6, 100 / 6];
    weights.forEach((w, i) => expect(widths[i]).toBeCloseTo((WIDTH * w) / sum(weights), 9));
  });

  it('applies no 36 pt floor', () => {
    const percents = { M_FN: 1, M_Q: 20, M_B: 20, M_V: 20, M_RES: 20, M_CLS: 19 };
    const { colWidths } = layoutFor(element({ columnWidthMode: 'custom', columnWidthPercents: percents }));
    expect(colWidths[0]).toBeCloseTo(WIDTH / 100, 9);
    expect(colWidths[0]).toBeLessThan(RECORD_TABLE_MIN_COLUMN_WIDTH);
  });

  it("'auto' or absent declares nothing (null), so the content ladder runs", () => {
    expect(declaredRecordTableColumnWidths(KEYS, WIDTH, undefined, { M_FN: 50 })).toBeNull();
    expect(declaredRecordTableColumnWidths(KEYS, WIDTH, 'auto', { M_FN: 50 })).toBeNull();
  });
});

// ── 4. Alignment per column ────────────────────────────────────────────────

describe('columnAlign', () => {
  it('centre on a number column draws at cx + cw/2 with align "center"; left at cx + padding; no entry keeps the rule', () => {
    const el = element({ columnWidthMode: 'equal', columnAlign: { M_FN: 'center', M_Q: 'left' } });
    const w = WIDTH / 6;
    const firstRow = bodyCalls(draw(el)).slice(0, KEYS.length);

    expect(firstRow[0].opts.align).toBe('center');
    expect(firstRow[0].x).toBeCloseTo(X + w / 2, 9);

    expect(firstRow[1].opts.align).toBe('left');
    expect(firstRow[1].x).toBeCloseTo(X + w + 4, 9);

    // M_B has no entry: a number column stays right-aligned.
    expect(firstRow[2].opts.align).toBe('right');
    expect(firstRow[2].x).toBeCloseTo(X + 3 * w - 4, 9);

    // M_CLS has no entry: a text column stays left-aligned.
    expect(firstRow[5].opts.align).toBe('left');
    expect(firstRow[5].x).toBeCloseTo(X + 5 * w + 4, 9);
  });

  it('header cells stay centred whatever the body alignment', () => {
    const el = element({ columnWidthMode: 'equal', columnAlign: { M_FN: 'left', M_CLS: 'right' } });
    const header = textCalls(draw(el)).slice(0, KEYS.length);
    expect(header.every((c) => c.opts.align === 'center')).toBe(true);
  });

  it('getRecordTableColumns resolves the override; an unknown value falls back to the type rule', () => {
    const el = element({ columnAlign: { M_FN: 'center', M_CLS: 'sideways' as never } });
    const cols = getRecordTableColumns(el, template());
    expect(cols.map((c) => c.align)).toEqual(['center', 'right', 'right', 'right', 'right', 'left']);
  });
});

// ── 5. A printed header (headerRows) follows the new widths ────────────────

describe('a 3-row printed header with equal widths', () => {
  it('spanning header cells are as wide as the equal columns they cover', () => {
    const el = element({
      columnWidthMode: 'equal',
      headerRows: [
        { cells: [{ text: 'Force', colSpan: 2 }, { text: 'Errors', colSpan: 3 }, { text: 'Class', rowSpan: 3 }] },
        { cells: [{ text: 'Fn' }, { text: 'q' }, { text: 'b' }, { text: 'v' }, { text: 'Res' }] },
        { cells: [{ text: '{DIR_UNIT}' }, { text: '%', colSpan: 4 }] },
      ],
    });
    const w = WIDTH / 6;
    const drawn = rects(draw(el));
    // Header cells in listing order, two rects (fill + border) each.
    const cell = (i: number) => drawn[i * 2];

    expect(cell(0)[0]).toBeCloseTo(X, 9); // Force
    expect(cell(0)[2]).toBeCloseTo(2 * w, 9);
    expect(cell(1)[0]).toBeCloseTo(X + 2 * w, 9); // Errors
    expect(cell(1)[2]).toBeCloseTo(3 * w, 9);
    expect(cell(2)[0]).toBeCloseTo(X + 5 * w, 9); // Class, spanning all three rows
    expect(cell(2)[2]).toBeCloseTo(w, 9);
    expect(cell(2)[3]).toBeCloseTo(cell(0)[3] + cell(3)[3] + cell(8)[3], 9);
    expect(cell(9)[0]).toBeCloseTo(X + w, 9); // % under q..Res
    expect(cell(9)[2]).toBeCloseTo(4 * w, 9);
  });
});
