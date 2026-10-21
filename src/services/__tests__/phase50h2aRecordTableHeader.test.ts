/**
 * phase50h2aRecordTableHeader.test.ts
 *
 * Phase 50H2A Task 3: a Record Table's printed header (`headerRows`) prints
 * like the Excel Report rows 79-81 and 128-130 — several rows, cells that
 * span columns or rows, and a unit row showing the direction's reporting unit.
 *
 * The record is the 49I golden Force record, built the way
 * phase50bDirectionRecordTable.test.ts builds it (that file cannot be
 * imported: it is a test file): every direction's rows run through the real
 * calculator from the Excel fixture, stored under `directions[id]`.
 *
 * Every table is drawn through the REAL renderer helpers
 * (`pdfTemplateRenderer.getRendererHelpers()`), so `normalizePdfText` (Fₙ →
 * Fn) and `wrapTextForCell` are the ones a certificate uses.
 */

import { describe, it, expect, vi } from 'vitest';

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

import {
  computeRecordTableLayout,
  layoutRecordTableHeader,
  placeRecordTableHeaderGrid,
  recordTableSource,
  renderRecordTable,
  getRecordTableColumns,
  RecordTableHeaderError,
} from '../pdf-renderers/renderRecordTable';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import { recalculateRecord } from '../recordRecalculation';
import { makeStandardKey } from '../referenceStandardVariables';
import type { StandardsById } from '../recorderTemplateMockup';
import { directionIds, directionInputIds, recordCheckboxIds } from '../recorderTemplateValidation';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';
import type { RecordTableElement, RecordTableHeaderRow } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecordDirectionData, RecordRow, RoundEnvironment } from '../../types';
import type { RendererHelpers } from '../pdf-renderers/rendererHelpers';

// Written with char codes, never as literals or escapes (the editor can change them).
const SUB_N = String.fromCharCode(0x2099); // ₙ
const F_N = `F${SUB_N}`;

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

const texts = (pdf: any): string[] =>
  pdf.__calls.filter((c: any) => c.op === 'text').map((c: any) => String(c.args[0]));
const rects = (pdf: any): number[][] =>
  pdf.__calls.filter((c: any) => c.op === 'rect').map((c: any) => c.args.slice(0, 4) as number[]);

// ── The committed Force record (49I fixtures), as phase50bDirectionRecordTable builds it ─

type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_NAMES = Object.keys(EXCEL.directions) as DirectionName[];
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(standard.equipmentId, standard.equation.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
}

const STANDARDS: StandardsById = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    standardKey(name),
    { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
  ]),
);

function environment(): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  DIRECTION_NAMES.forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds;
}

function ticks(): Record<string, boolean> {
  const values: Record<string, boolean> = {};
  for (const id of recordCheckboxIds(FORCE_TEMPLATE)) values[id] = true;
  return values;
}

function committedDirection(name: DirectionName): RecordDirectionData {
  const zeros = EXCEL.directions[name].residualZero;
  const rawRows: RecordRow[] = EXCEL.directions[name].rows.map(({ input }) => {
    const row: RecordRow = { M_STD: standardKey(input.STD) };
    for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
    return row;
  });
  const inputs = { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) };
  const result = recalculateRecord(
    FORCE_TEMPLATE,
    rawRows,
    environment(),
    STANDARDS,
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(FORCE_TEMPLATE), values: ticks() },
    { directionIds: directionIds(FORCE_TEMPLATE), current: DIRECTION_ID[name], inputs: { ids: directionInputIds(FORCE_TEMPLATE), values: inputs } },
  );
  const rows = result.rowResults.map((cells) => {
    const row: RecordRow = {};
    for (const [key, cell] of Object.entries(cells)) {
      if (cell.error) throw new Error(`fixture ${name} ${key}: ${cell.error.message}`);
      row[key] = cell.value as string | number | null;
    }
    return row;
  });
  return {
    rows,
    reportUnit: 'kN',
    uucResolution: EXCEL.job.uucResolution,
    uucUnit: EXCEL.job.uucUnit,
    inputs,
    summary: {},
    conversionSnapshots: {},
  } as RecordDirectionData;
}

const TENSION = committedDirection('Tension');

function committedRecord(directions: Record<string, RecordDirectionData>): CalibrationRecord {
  return {
    id: 'rec-50h2a',
    recordNumber: 'FRC-001',
    status: 'approved',
    rows: [],
    summary: {},
    directions,
    conversionSnapshots: {},
    columnUnits: {},
  } as unknown as CalibrationRecord;
}

const RECORD_KN = committedRecord({ T: TENSION });
const RECORD_N = committedRecord({ T: { ...TENSION, reportUnit: 'N' } });

// ── The two Excel headers (Report rows 79-81 and 128-130) ──────────────────

const UNIT = '{DIR_UNIT}';
const RESULTS_COLUMNS = ['M_PT', 'M_F1', 'M_F2', 'M_F3', 'M_F3R', 'M_K', 'M_REPU'];
const RESULTS_HEADER: RecordTableHeaderRow[] = [
  {
    cells: [
      { text: 'Machine Indication, Fi' },
      { text: 'Reference Force from Standard, F', colSpan: 4 },
      { text: 'Coverage Factor, k', rowSpan: 2 },
      { text: 'Expanded Uncertainty, U', rowSpan: 2 },
    ],
  },
  { cells: [{ text: F_N }, { text: 'Run 1' }, { text: 'Run 2' }, { text: 'Run 3' }, { text: 'Run 3\n(Decreasing)' }] },
  { cells: [UNIT, UNIT, UNIT, UNIT, UNIT, 'C.F. 95.45%', '%'].map((text) => ({ text })) },
];

const CLASS_COLUMNS = ['M_PT', 'M_QM', 'M_B', 'M_V', 'M_A', 'M_CLS'];
const CLASS_HEADER: RecordTableHeaderRow[] = [
  {
    cells: [
      { text: 'Nominal Force' },
      { text: 'Relative Error (%)', colSpan: 3 },
      { text: 'Relative Resolution (%)', rowSpan: 2 },
      { text: 'Class of Machine', rowSpan: 2 },
    ],
  },
  { cells: [{ text: F_N }, { text: 'q (mean)' }, { text: 'b' }, { text: 'v' }] },
  { cells: [UNIT, '%', '%', '%', '%', '-'].map((text) => ({ text })) },
];

function element(columns: string[], headerRows: RecordTableHeaderRow[] | undefined, overrides: Partial<RecordTableElement> = {}): RecordTableElement {
  return {
    id: 'rt-50h2a',
    type: 'record-table',
    x: 20,
    y: 30,
    width: 900,
    recorderTemplateId: FORCE_TEMPLATE.id,
    sections: ['M'],
    columns,
    directionId: 'T',
    ...(headerRows !== undefined ? { headerRows } : {}),
    ...overrides,
  } as RecordTableElement;
}

const jobData = (record: CalibrationRecord) => ({ record, recordTemplate: FORCE_TEMPLATE, conversionRules: [] });

function draw(record: CalibrationRecord, el: RecordTableElement) {
  const pdf = makePdf();
  renderRecordTable(pdf, el, jobData(record), undefined, helpers());
  return pdf;
}

/** The header layout exactly as renderRecordTable computes it, through the exported functions. */
function headerLayoutFor(record: CalibrationRecord, el: RecordTableElement) {
  const pdf = makePdf();
  const h = helpers();
  const columns = getRecordTableColumns(el, FORCE_TEMPLATE, {});
  const grid = placeRecordTableHeaderGrid(el, record, columns.length, h.normalizePdfText);
  const source = recordTableSource(el, record, FORCE_TEMPLATE);
  const layout = computeRecordTableLayout({
    pdf, columns, rows: source.rows, conversionRules: [], conversionSnapshotFor: () => undefined,
    totalWidth: el.width!, fontSize: 9, headerFontSize: 9, sectionHeaderFontSize: 9,
    showSectionHeaders: false, spans: [], cellPadding: 4, cellBold: false, headerBold: true,
    sectionHeaderBold: true, helpers: h, headerGrid: grid,
  });
  return layoutRecordTableHeader({
    pdf, helpers: h, grid, colWidths: layout.colWidths, fontSize: layout.headerFontSize,
    bold: true, family: 'Helvetica', cellPadding: 4, minRowHeight: 18,
  });
}

const RESULTS_TEXTS_KN = [
  'Machine Indication, Fi', 'Reference Force from Standard, F', 'Coverage Factor, k', 'Expanded Uncertainty, U',
  'Fn', 'Run 1', 'Run 2', 'Run 3', 'Run 3', '(Decreasing)',
  'kN', 'kN', 'kN', 'kN', 'kN', 'C.F. 95.45%', '%',
];

const CLASS_TEXTS_KN = [
  'Nominal Force', 'Relative Error (%)', 'Relative Resolution (%)', 'Class of Machine',
  'Fn', 'q (mean)', 'b', 'v',
  'kN', '%', '%', '%', '%', '-',
];

describe('Phase 50H2A — the Excel results header', () => {
  const el = element(RESULTS_COLUMNS, RESULTS_HEADER);

  it('draws the header texts in grid order, "\\n" as a line break, the unit row in kN', () => {
    const pdf = draw(RECORD_KN, el);
    expect(texts(pdf).slice(0, RESULTS_TEXTS_KN.length)).toEqual(RESULTS_TEXTS_KN);
  });

  it('prints "N" when the direction reports in N', () => {
    const pdf = draw(RECORD_N, el);
    const header = texts(pdf).slice(0, RESULTS_TEXTS_KN.length);
    expect(header.slice(10, 15)).toEqual(['N', 'N', 'N', 'N', 'N']);
    expect(header).not.toContain('kN');
  });

  it('a spanning cell starts at its first column and is as wide as its columns; a rowSpan cell is as tall as its rows', () => {
    const pdf = draw(RECORD_KN, el);
    const all = rects(pdf);
    const cellCount = RESULTS_HEADER.reduce((n, row) => n + row.cells.length, 0);
    const header = all.filter((_, i) => i % 2 === 0).slice(0, cellCount); // the fill rect of each cell
    // The first data row's fill rects give each column's x and width.
    const firstRow = all.slice(cellCount * 2).filter((_, i) => i % 2 === 0).slice(0, RESULTS_COLUMNS.length);
    const colX = firstRow.map((r) => r[0]);
    const colW = firstRow.map((r) => r[2]);
    const sum = (from: number, to: number) => colW.slice(from, to + 1).reduce((a, b) => a + b, 0);

    const [fi, refForce, k, u] = header;
    expect(fi[0]).toBeCloseTo(colX[0]);
    expect(fi[2]).toBeCloseTo(colW[0]);
    expect(refForce[0]).toBeCloseTo(colX[1]);
    expect(refForce[2]).toBeCloseTo(sum(1, 4));
    expect(k[0]).toBeCloseTo(colX[5]);
    expect(u[0]).toBeCloseTo(colX[6]);

    const layout = headerLayoutFor(RECORD_KN, el);
    expect(k[3]).toBeCloseTo(layout.rowHeights[0] + layout.rowHeights[1]);
    expect(u[3]).toBeCloseTo(layout.rowHeights[0] + layout.rowHeights[1]);
    // Row 3 starts below rows 1 and 2.
    const unitRow = header.slice(9);
    expect(unitRow).toHaveLength(7);
    for (const r of unitRow) expect(r[1]).toBeCloseTo(30 + layout.rowHeights[0] + layout.rowHeights[1]);
  });

  it('layoutRecordTableHeader height == measureRecordTableHeights().headerHeight == the height drawn', () => {
    const layout = headerLayoutFor(RECORD_KN, el);
    const measured = (pdfTemplateRenderer as any).measureRecordTableHeights(makePdf(), el, jobData(RECORD_KN));
    const pdf = draw(RECORD_KN, el);
    const cellCount = RESULTS_HEADER.reduce((n, row) => n + row.cells.length, 0);
    const firstDataRowY = rects(pdf)[cellCount * 2][1];

    expect(layout.rowHeights).toHaveLength(3);
    expect(measured.headerHeight).toBeCloseTo(layout.height);
    expect(firstDataRowY - 30).toBeCloseTo(layout.height);
    expect(measured.rowHeights).toHaveLength(TENSION.rows.length);
  });

  it('"Fₙ" prints "Fn": no drawn text keeps the subscript', () => {
    const pdf = draw(RECORD_KN, el);
    expect(texts(pdf)).toContain('Fn');
    expect(texts(pdf).some((t) => t.includes(SUB_N))).toBe(false);
  });
});

describe('Phase 50H2A — the Excel classification header', () => {
  const el = element(CLASS_COLUMNS, CLASS_HEADER);

  it('draws the header texts in grid order, the unit row in kN', () => {
    const pdf = draw(RECORD_KN, el);
    expect(texts(pdf).slice(0, CLASS_TEXTS_KN.length)).toEqual(CLASS_TEXTS_KN);
  });

  it('prints "N" when the direction reports in N', () => {
    const pdf = draw(RECORD_N, el);
    expect(texts(pdf)[8]).toBe('N');
  });
});

describe('Phase 50H2A — a header that does not fit its printed columns', () => {
  const short: RecordTableHeaderRow[] = [
    RESULTS_HEADER[0],
    RESULTS_HEADER[1],
    { cells: RESULTS_HEADER[2].cells.slice(0, 6) }, // 6 cells for 7 columns
  ];
  const message = 'The printed header of this Record Table does not fit its 7 columns.';

  it('renderRecordTable throws RecordTableHeaderError and draws nothing', () => {
    const pdf = makePdf();
    let thrown: unknown;
    try {
      renderRecordTable(pdf, element(RESULTS_COLUMNS, short), jobData(RECORD_KN), undefined, helpers());
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeInstanceOf(RecordTableHeaderError);
    expect((thrown as Error).message).toBe(message);
    expect(pdf.text).not.toHaveBeenCalled();
    expect(pdf.rect).not.toHaveBeenCalled();
  });

  it('the pagination measure throws the same error', () => {
    expect(() =>
      (pdfTemplateRenderer as any).measureRecordTableHeights(makePdf(), element(RESULTS_COLUMNS, short), jobData(RECORD_KN)),
    ).toThrow(message);
  });

  it('a row that overfills, or a span past the last column or row, is refused too', () => {
    const over: RecordTableHeaderRow[] = [{ cells: [...RESULTS_HEADER[2].cells, { text: 'extra' }] }];
    const wide: RecordTableHeaderRow[] = [{ cells: [{ text: 'a', colSpan: 8 }] }];
    const tall: RecordTableHeaderRow[] = [{ cells: [{ text: 'a', rowSpan: 2 }, ...RESULTS_HEADER[2].cells.slice(1)] }];
    for (const rows of [over, wide, tall]) {
      expect(() => draw(RECORD_KN, element(RESULTS_COLUMNS, rows))).toThrow(RecordTableHeaderError);
    }
  });
});

describe('Phase 50H2A — without headerRows the header is today\'s', () => {
  it('headerRows undefined and [] make the same draw calls as the element without the field', () => {
    const base = element(RESULTS_COLUMNS, undefined, { showSectionHeaders: true });
    const without = draw(RECORD_KN, base).__calls;
    const asUndefined = draw(RECORD_KN, { ...base, headerRows: undefined }).__calls;
    const asEmpty = draw(RECORD_KN, { ...base, headerRows: [] }).__calls;
    expect(without.length).toBeGreaterThan(0);
    expect(asUndefined).toEqual(without);
    expect(asEmpty).toEqual(without);
  });
});
