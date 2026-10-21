/**
 * phase54c3aStandardLabelAndRemark.test.ts
 *
 * Phase 54C3A (owner rulings 1A and 4A on the 54C3 gate, 2026-10-21):
 *   1. a record table prints a 'standard' cell as the frozen standard's name,
 *      `<equipmentCode> - <equation name>` — the Excel RawData/UncBudget
 *      "CAL-FRC-003 - Tensile 2-20 kN" — never the key `<equipmentId>::<equationId>`;
 *   2. draw and measure use the same text, so the measured row heights are
 *      the drawn ones even when the name wraps;
 *   3. the fallbacks: no snapshot → the key; no equipment code → the
 *      equipment id; another column type → unchanged; null → '';
 *   4. the data record's standards table prints exactly as before (equationName moved);
 *   5. a direction's blank free remark (`record.directions.<id>.remark`) is not
 *      missing data and prints nothing, also with Continue; the exemption is
 *      that key exactly.
 *
 * Printed through pdfTemplateRenderer.renderTemplateWithContext with a fake
 * jsPDF (the 50H2 harness, copied: test files export nothing). The golden
 * record is the 49I Force data on FORCE_REV3_TEMPLATE, committed the way
 * phase50h2ForceCertificatePdfTemplate.test.ts builds it, with the 50H2
 * standard snapshots. In the 49I fixture each row's STD is already the
 * Excel's text ("CAL-FRC-003 - Tensile 2-20 kN"), so it is the expectation.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const hoisted = vi.hoisted(() => {
  const state = {
    page: 0,
    texts: [] as Array<{ s: string; page: number; el: string | null }>,
    inText: null as string | null,
  };
  function makePdf() {
    let fontSize = 10;
    const rects: Array<{ x: number; y: number; w: number; h: number; style?: string }> = [];
    return {
      __rects: rects,
      setFontSize: vi.fn((s: number) => { fontSize = s; }),
      getFontSize: () => fontSize,
      setFont: vi.fn(),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      text: vi.fn((s: unknown) => {
        if (typeof s === 'string') state.texts.push({ s, page: state.page, el: state.inText });
      }),
      addPage: vi.fn(() => { state.page += 1; }),
      addImage: vi.fn(),
      rect: vi.fn((x: number, y: number, w: number, h: number, style?: string) => { rects.push({ x, y, w, h, style }); }),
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

vi.mock('firebase/firestore', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const fake = createFakeFirestore();
  class Timestamp {
    private readonly date: Date;
    constructor(date: Date) { this.date = date; }
    toDate() { return this.date; }
    static now() { return new Timestamp(new Date()); }
    static fromDate(d: Date) { return new Timestamp(d); }
  }
  return { ...fake, Timestamp, setDoc: vi.fn(fake.setDoc) };
});
vi.mock('../firebase', () => ({ db: {} }));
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
import { isRecordDirectionRemarkKey, isRecordSignatureKey } from '../pdfDataResolver';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds } from '../recorderTemplateValidation';
import {
  computeRecordTableLayout,
  formatRecordValueForPdf,
  getRecordTableColumns,
  renderRecordTable,
} from '../pdf-renderers/renderRecordTable';
import { equationName, recordStandardLabels } from '../pdf-renderers/recordStandardLabel';
import { dataRecordStandardsTableCells } from '../pdf-renderers/renderStandardsTable';
import { createPdfElement } from '../../modules/pdf-template-builder/models/PdfElement';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import type { PdfElement, PdfTemplate, RecordTableElement } from '../../modules/pdf-template-builder/types';
import type {
  CalibrationRecord,
  RecordColumn,
  RecordDirectionData,
  RecordRow,
  ReferenceStandardSnapshot,
  RoundEnvironment,
} from '../../types';

const ch = (code: number) => String.fromCharCode(code);
const EM_DASH = ch(0x2014); // —
const EN_DASH = ch(0x2013); // –
const ARROW = ch(0x2192); // →
const CELSIUS = ch(0x2103); // ℃

// ── The golden record (the 50H2 harness, on Rev.3) ──────────────────────────

const TEMPLATE = FORCE_REV3_TEMPLATE;
type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

const equationIdOf = (equation: string) => equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(standard.equipmentId, equationIdOf(standard.equation));
}
const STANDARDS: StandardsById = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    standardKey(name),
    { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
  ]),
);

function rowsOf(direction: DirectionName): RecordRow[] {
  return EXCEL.directions[direction].rows.map(({ input }) => {
    const row: RecordRow = { M_STD: standardKey(input.STD) };
    for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
    return row;
  });
}

function environment(): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  (Object.keys(EXCEL.directions) as DirectionName[]).forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds;
}

const CHECKBOX_IDS = recordCheckboxIds(TEMPLATE);
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(CHECKBOX_IDS.map((id) => [id, true]));

function committedDirection(direction: DirectionName, rawRows: RecordRow[] = rowsOf(direction)): RecordDirectionData {
  const zeros = EXCEL.directions[direction].residualZero;
  const inputs = { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) };
  const env = environmentToEnvMap(
    environment(),
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: CHECKBOX_IDS, values: ALL_TICKED },
    { directionIds: directionIds(TEMPLATE), current: DIRECTION_ID[direction], inputs: { ids: directionInputIds(TEMPLATE), values: inputs } },
  );
  const result = evaluateMockup(TEMPLATE, rawRows, env, STANDARDS, {}, {
    DIR_NAME: direction,
    DIR_UNIT: EXCEL.job.reportUnit,
    UUC_UNIT: EXCEL.job.uucUnit,
    REMARK: '',
  });
  const rows = result.rows.map((cells, i) => {
    const row: RecordRow = { ...rawRows[i] };
    for (const [key, cell] of Object.entries(cells)) {
      if (cell.error) throw new Error(`fixture ${direction} ${key}: ${cell.error.message}`);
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
    reportText: Object.fromEntries(Object.entries(result.texts ?? {}).map(([id, t]) => [id, t.text])),
  } as unknown as RecordDirectionData;
}

/** The 50H2 golden snapshots: displayName "Standard Load Cell — <equation>", code = equipment id. */
function snapshotOf(name: string): [string, ReferenceStandardSnapshot] {
  const s = EXCEL.standards[name as keyof typeof EXCEL.standards];
  const [, min, max] = s.equation.match(/(\d+)-(\d+)/)!;
  return [standardKey(name), {
    equipmentId: s.equipmentId,
    equationId: equationIdOf(s.equation),
    displayName: `Standard Load Cell ${EM_DASH} ${s.equation}`,
    equipmentCode: s.equipmentId,
    equipmentName: 'Standard Load Cell',
    coefficients: [s.C0, s.C1, s.C2, s.C3],
    inputUnit: s.inputUnit,
    outputUnit: s.outputUnit,
    rangeMin: Number(min),
    rangeMax: Number(max),
    serialNumber: s.equipmentId === 'CAL-FRC-003' ? '66841' : '66782',
    dueDate: new Date(2026, 11, 16),
    traceability: 'NIMT',
  } as unknown as ReferenceStandardSnapshot];
}
const SNAPSHOTS = Object.fromEntries(Object.keys(EXCEL.standards).map(snapshotOf));

const TENSION = committedDirection('Tension');
const COMPRESSION = committedDirection('Compression');

function goldenRecord(overrides: Record<string, unknown> = {}): CalibrationRecord {
  return {
    id: 'rec-54c3a',
    recordNumber: 'FRC-001',
    status: 'approved',
    rows: [],
    summary: {},
    directions: { T: TENSION, C: COMPRESSION },
    conversionSnapshots: {},
    columnUnits: {},
    contextSnapshot: { job: { jobId: 'SCS-CAL-26040' }, item: { name: 'Universal Testing Machine' }, capturedAt: new Date(2026, 8, 11) },
    environmentInstrument: {
      equipmentId: 'CAL-TMP-001',
      name: 'Thermo-Hygrometer',
      capacity: `-20 to 70 ${CELSIUS}`,
      serialNumber: 'SMART1704050462A',
      dueDate: new Date(2026, 11, 4),
      traceability: 'NIMT',
      capturedAt: new Date(2026, 8, 11),
    },
    standardSnapshots: SNAPSHOTS,
    ...overrides,
  } as unknown as CalibrationRecord;
}

// ── The harness ─────────────────────────────────────────────────────────────

const renderer = pdfTemplateRenderer as any;
const originalRenderText = renderer.renderTextElement;
let textSpy: { mockRestore(): void } | undefined;

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
  textSpy = vi.spyOn(renderer, 'renderTextElement').mockImplementation((...args: any[]) => {
    hoisted.state.inText = args[1].id;
    try {
      return originalRenderText.apply(renderer, args);
    } finally {
      hoisted.state.inText = null;
    }
  });
  hoisted.state.page = 0;
  hoisted.state.texts = [];
});
afterEach(() => {
  vi.unstubAllGlobals();
  textSpy?.mockRestore();
});

function oneTemplate(elements: PdfElement[]): PdfTemplate {
  return {
    id: 't-54c3a',
    name: 'Phase 54C3A',
    scope: 'calibrationDataRecords',
    pageSize: 'A4',
    orientation: 'portrait',
    elements,
    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements }],
  } as PdfTemplate;
}

const context = (record: CalibrationRecord) => ({
  record,
  recordTemplate: TEMPLATE,
  conversionRules: [],
  company: { name: '', address: '', phone: '', email: '', website: '', fax: '', logo: '', taxId: '', registrationNumber: '', businessLicense: '' },
  footer: { text: '', page_number: 1, total_pages: 1 },
});

async function render(record: CalibrationRecord, elements: PdfElement[], options: Record<string, unknown> = {}) {
  return pdfTemplateRenderer.renderTemplateWithContext(oneTemplate(elements), context(record) as any, options);
}

function standardTable(directionId: string, overrides: Partial<RecordTableElement> = {}): RecordTableElement {
  return {
    id: `rt-${directionId}`,
    type: 'record-table',
    x: 20,
    y: 20,
    width: 500,
    directionId,
    sections: ['M'],
    columns: ['M_PT', 'M_STD'],
    showSectionHeaders: false,
    ...overrides,
  } as RecordTableElement;
}

const pageTexts = () => hoisted.state.texts.filter((t) => t.page === 0).map((t) => t.s);

// ── 1. The standard's name ──────────────────────────────────────────────────

describe('1. a standard cell prints the frozen standard\'s name, as the Excel', () => {
  it.each([['T', 'Tension'], ['C', 'Compression']] as const)('%s: every row prints Cal. point and "<code> - <equation>"', async (id, name) => {
    const table = standardTable(id);
    await render(goldenRecord(), [table]);
    const header = getRecordTableColumns(table, TEMPLATE, {}).map((c) => c.label);
    const texts = pageTexts();
    expect(texts.slice(0, 2)).toEqual(header);
    expect(texts.slice(2)).toEqual(EXCEL.directions[name].rows.flatMap((r) => [String(r.input.PT), r.input.STD]));
    // The Excel's own names, spelled out.
    expect(new Set(texts.slice(2).filter((_, i) => i % 2 === 1))).toEqual(new Set(
      name === 'Tension'
        ? ['CAL-FRC-003 - Tensile 2-20 kN', 'CAL-FRC-004 - Tensile 10-100 kN']
        : ['CAL-FRC-003 - Compressive 2-20 kN', 'CAL-FRC-004 - Compressive 10-100 kN'],
    ));
    for (const text of texts) expect(text).not.toContain('::');
  });

  it('recordStandardLabels gives one name per frozen standard', () => {
    expect(recordStandardLabels(goldenRecord())).toEqual(
      Object.fromEntries(Object.keys(EXCEL.standards).map((name) => [standardKey(name), name])),
    );
  });
});

// ── 2. Draw and measure agree ───────────────────────────────────────────────

describe('2. draw and measure use the same text', () => {
  it('a name that wraps: the measured row heights are the drawn ones, and taller than one line', () => {
    // One name made much longer than its key, so measuring the key instead of the name gives other heights.
    const tensile003 = standardKey('CAL-FRC-003 - Tensile 2-20 kN');
    const long = {
      ...SNAPSHOTS[tensile003],
      displayName: `Standard Load Cell ${EM_DASH} Tensile 2-20 kN low range, the reference load cell for the small points`,
    };
    const table = standardTable('T', { width: 160, overflowMode: 'wrap', maxWrapLines: 10 });
    const jobData = context(goldenRecord({ standardSnapshots: { ...SNAPSHOTS, [tensile003]: long } }));
    const measured = renderer.measureRecordTableHeights(hoisted.makePdf(), table, jobData) as { rowHeights: number[] };

    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, table, jobData, undefined, renderer.getRendererHelpers());
    const firstColumnFills = (pdf.__rects as Array<{ x: number; h: number; style?: string }>)
      .filter((r) => r.style === 'F' && r.x === table.x);
    const drawnRows = firstColumnFills.slice(1).map((r) => r.h); // [0] is the header

    expect(drawnRows).toHaveLength(TENSION.rows.length);
    expect(measured.rowHeights).toEqual(drawnRows);
    expect(Math.max(...drawnRows)).toBeGreaterThan(18);
    // What wrapped is the name, not the key.
    const drawn = (pdf.text as any).mock.calls.map((c: any[]) => c[0]).join(' ');
    expect(drawn).toContain('CAL-FRC-003');
    expect(drawn).not.toContain('::');
  });

  it('column widths are taken from the name too (the layout pass), in draw and in measure', () => {
    const table = standardTable('C', { width: 300 });
    const record = goldenRecord();
    const helpers = renderer.getRendererHelpers();
    const layoutWith = (standardLabels: Record<string, string> | undefined) => computeRecordTableLayout({
      pdf: hoisted.makePdf(), columns: getRecordTableColumns(table, TEMPLATE, {}), rows: COMPRESSION.rows,
      conversionRules: [], conversionSnapshotFor: () => undefined, standardLabels,
      totalWidth: 300, fontSize: 9, headerFontSize: 9, sectionHeaderFontSize: 9, showSectionHeaders: false, spans: [],
      cellPadding: 4, cellBold: false, headerBold: true, sectionHeaderBold: true, helpers,
      cellFont: 'Helvetica', headerFont: 'Helvetica', sectionHeaderFont: 'Helvetica',
    }).colWidths;
    const named = layoutWith(recordStandardLabels(record));
    expect(named).not.toEqual(layoutWith(undefined)); // the key and the name differ in width

    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, table, context(record), undefined, helpers);
    const fills = (pdf.__rects as Array<{ w: number; style?: string }>).filter((r) => r.style === 'F');
    expect(fills.slice(2, 4).map((r) => r.w)).toEqual(named); // first body row: Cal. point, Standard

    // Measure plans the same widths: a 1-line name in each row gives the 18 pt minimum row everywhere.
    const measured = renderer.measureRecordTableHeights(hoisted.makePdf(), table, context(record)) as { rowHeights: number[] };
    expect(measured.rowHeights).toEqual(fills.filter((_, i) => i % 2 === 0).slice(1).map((r: any) => r.h));
  });
});

// ── 3. The fallbacks ────────────────────────────────────────────────────────

describe('3. fallbacks', () => {
  const standardColumn: RecordColumn = { id: 'STD', label: 'Standard', order: 0, type: 'standard' };
  const textColumn: RecordColumn = { id: 'NOTE', label: 'Note', order: 0, type: 'text' };
  const KEY = 'CAL-FRC-003::tensile-2-20-kn';
  const LABELS = { [KEY]: 'CAL-FRC-003 - Tensile 2-20 kN' };

  it('formatRecordValueForPdf: label for a standard cell; key without a label; other types unchanged; null ""', () => {
    expect(formatRecordValueForPdf(KEY, standardColumn, undefined, undefined, LABELS)).toBe('CAL-FRC-003 - Tensile 2-20 kN');
    expect(formatRecordValueForPdf(KEY, standardColumn)).toBe(KEY);
    expect(formatRecordValueForPdf('OTHER::key', standardColumn, undefined, undefined, LABELS)).toBe('OTHER::key');
    expect(formatRecordValueForPdf(KEY, textColumn, undefined, undefined, LABELS)).toBe(KEY);
    expect(formatRecordValueForPdf(null, standardColumn, undefined, undefined, LABELS)).toBe('');
    expect(formatRecordValueForPdf(undefined, standardColumn, undefined, undefined, LABELS)).toBe('');
  });

  it('a row whose standard was not frozen prints its key; the others still print names', async () => {
    const tensile003 = standardKey('CAL-FRC-003 - Tensile 2-20 kN');
    const { [tensile003]: _dropped, ...rest } = SNAPSHOTS;
    await render(goldenRecord({ standardSnapshots: rest }), [standardTable('T')]);
    const stdCells = pageTexts().slice(2).filter((_, i) => i % 2 === 1);
    expect(stdCells).toEqual(EXCEL.directions.Tension.rows.map((r) =>
      r.input.STD === 'CAL-FRC-003 - Tensile 2-20 kN' ? tensile003 : r.input.STD));
  });

  it('no snapshots at all: every key prints as before', async () => {
    await render(goldenRecord({ standardSnapshots: undefined }), [standardTable('T')]);
    const stdCells = pageTexts().slice(2).filter((_, i) => i % 2 === 1);
    expect(stdCells).toEqual(rowsOf('Tension').map((row) => row.M_STD));
    expect(recordStandardLabels(undefined)).toEqual({});
  });

  it('no equipment code: the equipment id; no equipment name: the whole displayName', () => {
    const snapshot = (over: Partial<ReferenceStandardSnapshot>) => ({
      standardSnapshots: {
        k: { equipmentId: 'EQ-1', equationId: 'e', displayName: `Load Cell ${EM_DASH} Range A`, equipmentCode: '', equipmentName: 'Load Cell', ...over } as ReferenceStandardSnapshot,
      },
    });
    expect(recordStandardLabels(snapshot({}))).toEqual({ k: 'EQ-1 - Range A' });
    expect(recordStandardLabels(snapshot({ equipmentCode: '  ' }))).toEqual({ k: 'EQ-1 - Range A' });
    expect(recordStandardLabels(snapshot({ equipmentCode: 'LC-9' }))).toEqual({ k: 'LC-9 - Range A' });
    expect(recordStandardLabels(snapshot({ equipmentName: '' }))).toEqual({ k: `EQ-1 - Load Cell ${EM_DASH} Range A` });
  });
});

// ── 4. The standards table is unchanged ─────────────────────────────────────

describe('4. the data record\'s standards table prints as before', () => {
  it('golden cells, exactly (as measured in 54C3 before the move)', () => {
    const fmt = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    expect(dataRecordStandardsTableCells(goldenRecord(), fmt, TEMPLATE)).toEqual([
      ['CAL-TMP-001', `Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 ${CELSIUS}`, 'n/a', 'None', '04/12/2026'],
      [
        'CAL-FRC-003',
        `Standard Load Cell / S/N 66841 / 2${EN_DASH}20 kN`,
        'Compressive 2-20 kN: y=0.000E+00 + 9.983E+00x + -1.677E-03x^2 + 9.699E-04x^3; ' +
          `Tensile 2-20 kN: y=0.000E+00 + -9.984E+00x + -1.670E-03x^2 + -1.310E-03x^3 (mV/V${ARROW}kN)`,
        'None',
        '16/12/2026',
      ],
      [
        'CAL-FRC-004',
        `Standard Load Cell / S/N 66782 / 10${EN_DASH}100 kN`,
        'Compressive 10-100 kN: y=0.000E+00 + 1.250E+02x + 2.298E-02x^2 + -3.465E-02x^3; ' +
          `Tensile 10-100 kN: y=0.000E+00 + -1.250E+02x + -1.365E-03x^2 + 1.381E-02x^3 (mV/V${ARROW}kN)`,
        'None',
        '16/12/2026',
      ],
    ]);
  });

  it('equationName: the displayName without "<equipment name> — "', () => {
    expect(equationName(SNAPSHOTS[standardKey('CAL-FRC-004 - Compressive 10-100 kN')])).toBe('Compressive 10-100 kN');
  });
});

// ── 5. A blank free remark ──────────────────────────────────────────────────

describe('5. a direction\'s blank free remark is not missing data', () => {
  const text = (id: string, y: number, key: string) =>
    createPdfElement('text', 20, y, { id, width: 400, height: 14, fontSize: 9, dataSource: { type: 'text', key } });
  const ELEMENTS = [
    text('rem', 20, 'record.directions.T.remark'),
    text('rem-x', 40, 'record.directions.T.remarkX'),
    text('rem-deep', 60, 'record.directions.T.remark.text'),
    text('rem-top', 80, 'record.remark'),
    text('sig', 100, 'record.reviewerSignature.signerName'),
  ];
  const STILL_MISSING = ['record.directions.T.remarkX', 'record.directions.T.remark.text', 'record.remark'];
  const withRemark = (remark: string | undefined) => goldenRecord({
    directions: { T: remark === undefined ? TENSION : { ...TENSION, remark }, C: COMPRESSION },
  });
  const byElement = () => {
    const map: Record<string, string> = {};
    for (const t of hoisted.state.texts) if (t.el) map[t.el] = (map[t.el] ?? '') + t.s;
    return map;
  };

  it('the key test is exact', () => {
    expect(isRecordDirectionRemarkKey('record.directions.T.remark')).toBe(true);
    expect(isRecordDirectionRemarkKey('record.directions.CMP9.remark')).toBe(true);
    for (const key of [
      'record.directions.T.remarkX', 'record.directions.T.remark.text', 'record.directions.remark',
      'record.directions..remark', 'record.remark', 'directions.T.remark', 'record.directions.T.rows', '', undefined, null,
    ]) {
      expect([key, isRecordDirectionRemarkKey(key as any)]).toEqual([key, false]);
    }
    // Signature keys are untouched.
    expect(isRecordSignatureKey('record.reviewerSignature.signerName')).toBe(true);
    expect(isRecordSignatureKey('record.directions.T.remark')).toBe(false);
  });

  it.each([['absent', undefined], ['blank', '']] as const)('%s: not listed as missing; prints nothing, also with Continue', async (_name, remark) => {
    const plain = await render(withRemark(remark), ELEMENTS);
    expect(plain.missingData.map((m) => m.dataSource)).toEqual(STILL_MISSING);
    expect(byElement()).toEqual({});

    hoisted.state.texts = [];
    const continued = await render(withRemark(remark), ELEMENTS, { showMissingDataAsNA: true });
    expect(continued.missingData.map((m) => m.dataSource)).toEqual(STILL_MISSING);
    // The other three print the missing-data label; the remark and the unsigned signature print nothing.
    expect(byElement()).toEqual({ 'rem-x': '-', 'rem-deep': '-', 'rem-top': '-' });
  });

  it.each([['absent', undefined], ['blank', '']] as const)('%s: an image bound to the remark key prints no missing-data label either', async (_name, remark) => {
    const image = createPdfElement('image', 20, 140, { id: 'rem-img', width: 60, height: 20, dataSource: { type: 'image', key: 'record.directions.T.remark' } });
    const control = createPdfElement('image', 100, 140, { id: 'x-img', width: 60, height: 20, dataSource: { type: 'image', key: 'record.directions.T.remarkX' } });
    const result = await render(withRemark(remark), [image, control], { showMissingDataAsNA: true });
    expect(result.missingData.map((m) => m.dataSource)).toEqual(['record.directions.T.remarkX']);
    // Only the control image draws the missing-data label (outside any text element).
    expect(hoisted.state.texts.filter((t) => t.el === null).map((t) => t.s)).toEqual(['-']);
  });

  it('a typed remark prints as before', async () => {
    const result = await render(withRemark('Machine adjusted'), ELEMENTS);
    expect(result.missingData.map((m) => m.dataSource)).toEqual(STILL_MISSING);
    expect(byElement()).toEqual({ rem: 'Machine adjusted' });
  });

  it('a signed signature prints as before', async () => {
    const signed = goldenRecord({ reviewerSignature: { signerName: 'Nattawat Rooplor', signedDate: new Date(2026, 8, 12) } });
    await render(signed, ELEMENTS);
    expect(byElement().sig).toBe('Nattawat Rooplor');
  });
});
