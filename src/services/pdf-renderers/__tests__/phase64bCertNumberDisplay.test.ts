/**
 * phase64bCertNumberDisplay.test.ts
 *
 * Phase 64B Task 3 — two record-table number displays the 64C Crosshead
 * certificate script sets per column (`columnNumberFormat[key].mode`):
 *   - 'significant2': 2 significant figures, halves away from zero, trailing
 *     zeros kept (`excelSignificantText`);
 *   - 'uucResolution': the decimals of the direction's resolution r
 *     (`recordTableResolutionDecimals`).
 *
 * What is proved here: every string the prompt lists, the spec §9
 * (SCS-CAL-26040 Ascending) E% / R% / Res% computed from the raw readings,
 * where r comes from (direction, Job item, none), that text, null and a
 * failed conversion behave as before, that an unknown mode is ignored, and
 * that the measure pass sees the same text the draw pass draws.
 *
 * The fake jsPDF and the real renderer helpers follow
 * phase54c1RecordTableNumberFormat.test.ts.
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

import { excelSignificantText } from '../excelNumberText';
import { formatRecordValueForPdf, recordTableResolutionDecimals, renderRecordTable } from '../renderRecordTable';
import { pdfTemplateRenderer } from '../../pdfTemplateRenderer';
import type { RecordTableColumnNumberFormat, RecordTableElement } from '../../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecordColumn, RecorderTemplate } from '../../../types';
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

// ── 1. excelSignificantText ────────────────────────────────────────────────

const SIGNIFICANT_CASES: Array<[number, string]> = [
  [0.04, '0.040'],
  [0.008, '0.0080'],
  [-0.0092791388959104595, '-0.0093'],
  [0.00096004493010273, '0.00096'],
  [0.0133333333333333, '0.013'],
  [0.0374629183355509, '0.037'],
  [0.0157747705178800, '0.016'],
  [0.0465, '0.047'],
  [-0.0465, '-0.047'],
  [0.0995, '0.10'],
  [9.96, '10'],
  [2.675, '2.7'],
  [1.3, '1.3'],
  [0.36, '0.36'],
  [0.21, '0.21'],
  [0.15, '0.15'],
  [123, '120'],
  [99.5, '100'],
  [0, '0.00'],
  [-0, '0.00'],
  [Number.NaN, 'NaN'],
];

describe('excelSignificantText: 2 significant figures, trailing zeros kept', () => {
  it.each(SIGNIFICANT_CASES)('%s → "%s"', (value, text) => {
    expect(excelSignificantText(value)).toBe(text);
  });
});

// ── 2. Spec §9: SCS-CAL-26040 Ascending, computed from the raw readings ───

/** A: B1, B2, B3 — docs/CROSSHEAD_E2309_SPEC.md §9 (row 175 reading 2 kept as in the Excel). */
const SPEC_ROWS: Array<[number, [number, number, number]]> = [
  [25, [25.0018, 25.0022, 25.00232]],
  [50, [49.99736, 49.99778, 49.99784]],
  [75, [74.96082, 74.96098, 74.9612]],
  [100, [99.92809, 99.92852, 99.92866]],
  [125, [124.91779, 124.91833, 124.91866]],
  [150, [149.93011, 149.93142, 149.93154]],
  [175, [174.94715, 174.974749, 174.94786]],
  [200, [199.9436, 199.94444, 199.94462]],
  [225, [224.91574, 224.9159, 224.91608]],
  [275, [274.86736, 274.86789, 274.8678]],
  [300, [299.88228, 299.88244, 299.88326]],
];
const R_MM = 0.01;

/** E% = the run with the largest |(A − Bi)/Bi × 100|, sign kept (spec §3). */
function errorPercent(a: number, b: number[]): number {
  return b.map((bi) => ((a - bi) / bi) * 100).reduce((best, e) => (Math.abs(e) > Math.abs(best) ? e : best));
}
/** R% = (max B − min B) / mean B × 100. */
function repeatabilityPercent(b: number[]): number {
  const mean = b.reduce((s, v) => s + v, 0) / b.length;
  return ((Math.max(...b) - Math.min(...b)) / mean) * 100;
}

const SPEC_E: Record<number, string> = {
  25: '-0.0093', 50: '0.0053', 75: '0.052', 100: '0.072', 125: '0.066', 150: '0.047',
  175: '0.030', 200: '0.028', 225: '0.037', 275: '0.048', 300: '0.039',
};
const SPEC_R: Record<number, string> = {
  25: '0.0021', 50: '0.00096', 75: '0.00051', 100: '0.00057', 125: '0.00070', 150: '0.00095',
  175: '0.016', 200: '0.00051', 225: '0.00015', 275: '0.00019', 300: '0.00033',
};
const SPEC_RES: Record<number, string> = {
  25: '0.040', 50: '0.020', 75: '0.013', 100: '0.010', 125: '0.0080', 150: '0.0067',
  175: '0.0057', 200: '0.0050', 225: '0.0044', 275: '0.0036', 300: '0.0033',
};

describe('spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures', () => {
  it.each(SPEC_ROWS.map(([a, b]) => [a, SPEC_E[a], b] as const))('E%% A=%s → "%s"', (a, text, b) => {
    expect(excelSignificantText(errorPercent(a, [...b]))).toBe(text);
  });
  it.each(SPEC_ROWS.map(([a, b]) => [a, SPEC_R[a], b] as const))('R%% A=%s → "%s"', (_a, text, b) => {
    expect(excelSignificantText(repeatabilityPercent([...b]))).toBe(text);
  });
  it.each(SPEC_ROWS.map(([a]) => [a, SPEC_RES[a]] as const))('Res%% A=%s → "%s"', (a, text) => {
    expect(excelSignificantText((R_MM / a) * 100)).toBe(text);
  });
});

// ── 3. 'uucResolution': r from the direction, else the Job item ───────────

/** One direction, two number columns: the machine reading and a second, untouched one. */
function template(withDirections = true): RecorderTemplate {
  return {
    id: 'crosshead-like',
    name: 'Crosshead-like',
    sections: [
      {
        id: 'M', label: 'Machine', order: 0,
        columns: [
          // The recorder's own format — what a column without an entry prints.
          { id: 'A', label: 'A', order: 0, type: 'number', numberFormat: { notation: 'fixed', decimals: 4 } },
          { id: 'E', label: 'E', order: 1, type: 'number', numberFormat: { notation: 'fixed', decimals: 4 } },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    ...(withDirections ? { directions: [{ id: 'ASC', label: 'Ascending', enabledBy: 'DIR_ASC' }] } : {}),
  } as unknown as RecorderTemplate;
}

const KEYS = ['M_A', 'M_E'];

/** A record whose Ascending direction holds `rows`. `directionR` undefined = the key is absent. */
function record(opts: {
  rows: CalibrationRecord['rows'];
  itemR: string;
  directionR?: string;
  status?: CalibrationRecord['status'];
  withDirections?: boolean;
}): CalibrationRecord {
  const withDirections = opts.withDirections ?? true;
  return {
    id: 'rec-64b',
    status: opts.status ?? 'committed',
    rows: withDirections ? [] : opts.rows,
    ...(withDirections
      ? {
        directions: {
          ASC: {
            rows: opts.rows,
            ...(opts.directionR !== undefined ? { uucResolution: opts.directionR } : {}),
            uucUnit: 'mm',
            summary: {},
          },
        },
      }
      : {}),
    summary: {},
    columnUnits: {},
    conversionSnapshots: {},
    contextSnapshot: { job: {}, item: { resolution: opts.itemR, unit: 'mm' }, capturedAt: new Date() },
  } as unknown as CalibrationRecord;
}

const RESOLUTION: RecordTableColumnNumberFormat = { decimals: 0, mode: 'uucResolution' };
const SIGNIFICANT: RecordTableColumnNumberFormat = { decimals: 0, mode: 'significant2' };

function element(overrides: Partial<RecordTableElement> = {}): RecordTableElement {
  return {
    id: 'rt', type: 'record-table', x: 28, y: 100, width: 539, height: 400, fontSize: 9,
    showSectionHeaders: false, directionId: 'ASC',
    columnNumberFormat: { M_A: RESOLUTION },
    ...overrides,
  } as RecordTableElement;
}

const jobData = (rec: CalibrationRecord, withDirections = true) =>
  ({ record: rec, recordTemplate: template(withDirections), conversionRules: [] });

function draw(el: RecordTableElement, rec: CalibrationRecord, withDirections = true) {
  const pdf = makePdf();
  renderRecordTable(pdf, el, jobData(rec, withDirections), undefined, helpers());
  return pdf;
}

/** The machine-reading text of each body row (the column-name row draws one line per column first). */
const machineColumn = (pdf: any): string[] =>
  textCalls(pdf).slice(KEYS.length).filter((_, i) => i % KEYS.length === 0);

const rowsOf = (...values: number[]) => values.map((v) => ({ M_A: v, M_E: v }));

describe("'uucResolution': the machine reading prints r's decimals", () => {
  it.each([
    ['0.01', [25, 2.675], ['25.00', '2.68']],
    ['0.005', [25], ['25.000']],
    ['1', [300], ['300']],
    ['0.5', [2.5], ['2.5']],
  ] as Array<[string, number[], string[]]>)('committed, direction r "%s": %j → %j', (r, values, texts) => {
    const rec = record({ rows: rowsOf(...values), itemR: r, directionR: r });
    expect(machineColumn(draw(element(), rec))).toEqual(texts);
  });

  it('the frozen direction r wins over a different Job item r on a committed record', () => {
    const rec = record({ rows: rowsOf(25), itemR: '0.1', directionR: '0.01' });
    expect(machineColumn(draw(element(), rec))).toEqual(['25.00']);
  });

  it('draft: direction override "0.001" with Job item "0.01" → "25.000"', () => {
    const rec = record({ rows: rowsOf(25), itemR: '0.01', directionR: '0.001', status: 'draft' });
    expect(machineColumn(draw(element(), rec))).toEqual(['25.000']);
  });

  it('draft: blank override (absent or "  ") with Job item "0.01" → "25.00"', () => {
    for (const directionR of [undefined, '', '  ']) {
      const rec = record({ rows: rowsOf(25), itemR: '0.01', directionR, status: 'draft' });
      expect(machineColumn(draw(element(), rec))).toEqual(['25.00']);
    }
  });

  it('a template without directions uses the Job item r', () => {
    const rec = record({ rows: rowsOf(25), itemR: '0.01', withDirections: false });
    const el = element({ directionId: undefined });
    expect(machineColumn(draw(el, rec, false))).toEqual(['25.00']);
  });

  it.each([
    ['blank everywhere', '', ''],
    ['"abc"', 'abc', 'abc'],
    ['"0"', '0', '0'],
    ['more than 10 decimals', '1e-11', '1e-11'],
  ])('no usable r (%s): prints exactly as a column with no entry', (_label, itemR, directionR) => {
    const rec = record({ rows: rowsOf(25, 2.675), itemR, directionR, status: 'draft' });
    const without = draw(element({ columnNumberFormat: undefined }), rec);
    expect(textCalls(draw(element(), rec))).toEqual(textCalls(without));
    expect(machineColumn(without)).toEqual(['25.0000', '2.6750']);
  });

  it('only the column with the entry changes; its neighbour keeps the recorder format', () => {
    const rec = record({ rows: rowsOf(25), itemR: '0.01', directionR: '0.01' });
    expect(textCalls(draw(element(), rec)).slice(KEYS.length)).toEqual(['25.00', '25.0000']);
  });

  it('recordTableResolutionDecimals: the one helper both passes call', () => {
    const tpl = template();
    expect(recordTableResolutionDecimals(element(), record({ rows: [], itemR: '0.01', directionR: '0.005' }), tpl)).toBe(3);
    expect(recordTableResolutionDecimals(element(), record({ rows: [], itemR: '0.01', directionR: '' }), tpl)).toBe(2);
    expect(recordTableResolutionDecimals(element(), record({ rows: [], itemR: '', directionR: '' }), tpl)).toBeUndefined();
    expect(recordTableResolutionDecimals(element(), record({ rows: [], itemR: '1e-10', directionR: '' }), tpl)).toBe(10);
    expect(recordTableResolutionDecimals(element(), record({ rows: [], itemR: '1e-11', directionR: '' }), tpl)).toBeUndefined();
  });
});

// ── 4. Both modes: text, null, conversion marker, unknown mode ────────────

describe('both modes leave text, null and conversion behaviour unchanged', () => {
  const number: RecordColumn = { id: 'A', label: 'A', order: 0, type: 'number', numberFormat: { notation: 'fixed', decimals: 4 } };
  const converting: RecordColumn = {
    id: 'C', label: 'C', order: 0, type: 'formula', expression: '0',
    conversionEnabled: true, conversionSourceUnit: 'mV/V',
  };

  it.each([['uucResolution', RESOLUTION], ['significant2', SIGNIFICANT]] as const)('%s: "-" and null', (_m, entry) => {
    expect(formatRecordValueForPdf('-', number, undefined, entry, undefined, 2)).toBe('-');
    expect(formatRecordValueForPdf('N/A', number, undefined, entry, undefined, 2)).toBe('N/A');
    expect(formatRecordValueForPdf(null, number, undefined, entry, undefined, 2)).toBe('');
  });

  it('a failed conversion keeps " [!]" after the digits', () => {
    const failed = { targetUnit: '%', rules: [] };
    expect(formatRecordValueForPdf(0.0123456, converting, failed, SIGNIFICANT)).toBe('0.012 [!]');
    expect(formatRecordValueForPdf(0.0123456, converting, failed, RESOLUTION, undefined, 2)).toBe('0.01 [!]');
  });

  it("'significant2' in a table: 0 prints \"0.00\", negatives keep the sign", () => {
    const rec = record({ rows: [{ M_A: 0, M_E: -0.0092791388959104595 }], itemR: '0.01', directionR: '0.01' });
    const el = element({ columnNumberFormat: { M_A: SIGNIFICANT, M_E: SIGNIFICANT } });
    expect(textCalls(draw(el, rec)).slice(KEYS.length)).toEqual(['0.00', '-0.0093']);
  });

  it('"uucResolution" with no resolutionDecimals passed equals the call with no entry', () => {
    for (const value of [25, 2.675, -0.004]) {
      expect(formatRecordValueForPdf(value, number, undefined, RESOLUTION)).toBe(formatRecordValueForPdf(value, number));
    }
  });

  it("an unknown mode ('foo') with decimals 2 behaves as { decimals: 2 }", () => {
    const foo = { decimals: 2, mode: 'foo' } as unknown as RecordTableColumnNumberFormat;
    for (const value of [25, 2.675, -0.004]) {
      expect(formatRecordValueForPdf(value, number, undefined, foo, undefined, 3))
        .toBe(formatRecordValueForPdf(value, number, undefined, { decimals: 2 }));
    }
    const rec = record({ rows: rowsOf(25, 2.675), itemR: '0.001', directionR: '0.001' });
    expect(textCalls(draw(element({ columnNumberFormat: { M_A: foo } }), rec)))
      .toEqual(textCalls(draw(element({ columnNumberFormat: { M_A: { decimals: 2 } } }), rec)));
    expect(machineColumn(draw(element({ columnNumberFormat: { M_A: foo } }), rec))).toEqual(['25.00', '2.68']);
  });
});

// ── 5. Measure and draw use the same text ─────────────────────────────────

describe('measured row heights use the mode text', () => {
  // A 60 pt table: two equal columns of 30 pt (22 pt inside the padding).
  // The layout breaks a line only between segments (a digit run is one), so
  // the values are negative: the minus sign is its own segment.
  const wrap = { overflowMode: 'wrap' as const, maxWrapLines: 6, columnWidthMode: 'equal' as const, width: 60 };

  it.each([
    // r 1e-10 → "-25.0000000000": "-" then 13 characters split over two lines;
    // the recorder's "-25.0000" takes two lines.
    ['uucResolution', RESOLUTION, rowsOf(-25), '1e-10'],
    // "-0.000012": "-" then "0.000012" (24 pt at the 6 pt floor) on its own
    // line; the recorder's "-0.0000" (21 pt) fits one.
    ['significant2', SIGNIFICANT, [{ M_A: -0.0000123456, M_E: 0 }], '0.01'],
  ] as const)('%s: measured = drawn, and taller than without the entry', (_m, entry, rows, r) => {
    const rec = record({ rows: [...rows], itemR: r, directionR: r });
    const withMode = element({ ...wrap, columnNumberFormat: { M_A: entry } });
    const without = element({ ...wrap, columnNumberFormat: undefined });

    const measured = (pdfTemplateRenderer as any).measureRecordTableHeights(makePdf(), withMode, jobData(rec));
    const measuredWithout = (pdfTemplateRenderer as any).measureRecordTableHeights(makePdf(), without, jobData(rec));

    const drawn = rects(draw(withMode, rec));
    // Header row: fill + border per column (4 rects); the body row's first rect follows.
    const drawnHeader = drawn[0][3];
    const drawnRow = drawn[KEYS.length * 2][3];

    expect(measured.headerHeight).toBeCloseTo(drawnHeader, 9);
    expect(measured.rowHeights).toHaveLength(1);
    expect(measured.rowHeights[0]).toBeCloseTo(drawnRow, 9);
    expect(measured.rowHeights[0]).toBeGreaterThan(measuredWithout.rowHeights[0]);
  });
});
