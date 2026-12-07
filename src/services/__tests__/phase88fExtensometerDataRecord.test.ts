/**
 * phase88fExtensometerDataRecord.test.ts
 *
 * Phase 88F: scripts/createExtensometerDataRecordPdfTemplate.ts writes the
 * Extensometer data-record PDF template ("Extensometer ISO 9513 Data Record",
 * A4 landscape, laid out as the Excel RawData, RelErr and UncBudget sheets).
 * Proven here with fakes, no real Firestore, on "Extensometer ISO 9513" as the
 * 88F data-record fixture leaves it (EXTENSOMETER_DATA_RECORD_TEMPLATE):
 *   1. Range 1 only (spec section 6): 5 pages; nothing missing; every page's
 *      text exactly the list written below; every table cell computed here,
 *      apart from the renderer, and cross-checked against spec section 6;
 *      Sarabun only; the logo and the signature on every page; no "...";
 *   2. all three ranges (88E's case): 13 pages in order, each range's own values;
 *   3. Range 1 and Range 3 without Range 2: 9 pages, no Range 2 page;
 *   4. 20 points per range on all four of its pages: 7 pt, no "...", every
 *      table above the text under it; the same with the REAL jsPDF;
 *   5. a Draft, not reviewed: the reviewer prints nothing; the keys missing
 *      data when the boxes are untouched;
 *   6. SPEC ticked, gauge-length sets 0: the readings grid prints the typed
 *      zeros, the error grid "-" in every cell, GLT "Specimen-defined";
 *   7. the template's shape and the script's run (report only, --apply, the
 *      refusals).
 *
 * Page count (owner ruling after the 88F Task 2 stop): the uncertainty budget
 * of a range prints on TWO pages, so a range prints 5 pages, not the prompt's 4:
 * one range 5 pages, all three 13 (prompt 10), Ranges 1 + 3 nine (prompt 7).
 *
 * The harness is phase67hCrossheadSpeedDataRecord.test.ts's (a fake jsPDF
 * recording every text() call with its page and position and measuring every
 * text with a REAL jsPDF holding the real Sarabun; spies marking which element
 * or table is drawing) and the record is phase88eExtensometerCertificate.test.ts's
 * (DMN_001, GL_DMN, SPEC_INPUTS, TWENTY, ALL_THREE), copied, as test files
 * export nothing:
 *   - a text element's wrapped lines are joined back into one string, so a
 *     clipped text comes back shorter;
 *   - a record-table cell's lines are joined with "\n";
 *   - a standards-table cell's lines are joined with " " (it wraps at spaces).
 *
 * Visual check: with PHASE88F_PDF_DIR set, test 4 also writes the golden and
 * the 20-point PDFs (real jsPDF, real Sarabun) into that folder. Unset, it
 * writes nothing.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { Timestamp as AdminTimestamp } from 'firebase-admin/firestore';

const hoisted = vi.hoisted(() => {
  type Table = { id: string; kind: 'record' | 'standards' };
  const state = {
    page: 0,
    texts: [] as Array<{ s: string; x: number; y: number; size: number; page: number; el: string | null; table: Table | null }>,
    rects: [] as Array<{ page: number; table: string | null; y: number; h: number }>,
    fonts: [] as string[],
    images: [] as number[],
    clips: 0,
    inText: null as string | null,
    inTable: null as Table | null,
    /** Each text element's full text, as the renderer resolved it before wrapping or clipping. */
    resolved: new Map<string, string>(),
    /** A real jsPDF holding the real Sarabun: the fake measures every text with it. */
    metrics: null as any,
    /** The real jsPDF class, and whether the next PDF made is the real one (test 4). */
    RealJsPDF: null as any,
    useReal: false,
  };
  const capture = (s: unknown, x: number, y: number, size: number) => {
    if (typeof s === 'string') state.texts.push({ s, x, y, size, page: state.page, el: state.inText, table: state.inTable });
  };
  const captureRect = (y: number, h: number) => state.rects.push({ page: state.page, table: state.inTable?.id ?? null, y, h });
  function makePdf() {
    let fontSize = 10;
    let style = 'normal';
    return {
      setFontSize: vi.fn((s: number) => { fontSize = s; }),
      getFontSize: () => fontSize,
      setFont: vi.fn((family: string, fontStyle?: string) => {
        state.fonts.push(family);
        style = fontStyle ?? 'normal';
      }),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      text: vi.fn((s: unknown, x: number, y: number) => capture(s, x, y, fontSize)),
      addPage: vi.fn(() => { state.page += 1; }),
      addImage: vi.fn(() => { state.images.push(state.page); }),
      rect: vi.fn((_x: number, y: number, _w: number, h: number) => captureRect(y, h)),
      line: vi.fn(),
      saveGraphicsState: vi.fn(),
      clip: vi.fn(() => { state.clips += 1; }),
      discardPath: vi.fn(),
      restoreGraphicsState: vi.fn(),
      addFileToVFS: vi.fn(),
      addFont: vi.fn(),
      output: vi.fn(() => new ArrayBuffer(0)),
      getTextWidth: (s: string) => {
        state.metrics.setFont('Sarabun', style === 'bold' ? 'bold' : 'normal');
        state.metrics.setFontSize(fontSize);
        return state.metrics.getTextWidth(String(s ?? ''));
      },
      internal: { pageSize: { width: 842, height: 595 } },
    } as any;
  }
  /** The real jsPDF, its drawing calls captured the same way. */
  function wrapReal(pdf: any) {
    const original = {
      text: pdf.text, addPage: pdf.addPage, addImage: pdf.addImage, setFont: pdf.setFont, rect: pdf.rect, clip: pdf.clip,
    };
    pdf.text = (s: unknown, x: number, y: number, ...rest: unknown[]) => {
      capture(s, x, y, pdf.getFontSize());
      return original.text.call(pdf, s, x, y, ...rest);
    };
    pdf.addPage = (...args: unknown[]) => {
      state.page += 1;
      return original.addPage.apply(pdf, args);
    };
    pdf.addImage = (...args: unknown[]) => {
      state.images.push(state.page);
      return original.addImage.apply(pdf, args);
    };
    pdf.setFont = (family: string, ...rest: unknown[]) => {
      state.fonts.push(family);
      return original.setFont.call(pdf, family, ...rest);
    };
    pdf.rect = (x: number, y: number, w: number, h: number, ...rest: unknown[]) => {
      captureRect(y, h);
      return original.rect.call(pdf, x, y, w, h, ...rest);
    };
    pdf.clip = (...args: unknown[]) => {
      state.clips += 1;
      return original.clip.apply(pdf, args);
    };
    return pdf;
  }
  return { state, makePdf, wrapReal };
});

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation((...args: unknown[]) =>
    (hoisted.state.useReal ? hoisted.wrapReal(new hoisted.state.RealJsPDF(...args)) : hoisted.makePdf())),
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

import * as firestoreMock from 'firebase/firestore';
import { pdfTemplateService } from '../pdfTemplateService';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import { computeSafeLineHeight, layoutTextToLines } from '../pdfTextLayoutService';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap, withRecordNumberInputs, type RecordStandardEnv } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds, recordNumberInputIds } from '../recorderTemplateValidation';
import { RECORD_DATE_KEYS } from '../pdfDataResolver';
import { declaredRecordTableColumnWidths } from '../pdf-renderers/renderRecordTable';
import { EXTENSOMETER_DATA_RECORD_TEMPLATE } from './fixtures/extensometerIso9513DataRecordTemplate';
import {
  DATA_RECORD_TABLES,
  EXTENSOMETER_DATA_RECORD_TEMPLATE_NAME,
  INSPECTION_INPUT_IDS,
  JOB_INFO_COLUMNS,
  PAGE_DESCRIPTIONS,
  RAW_DATA_TABLE,
  REL_ERR_TABLE,
  REQUIRED_BLOCK_IDS,
  STATIC_TEXT,
  TWO_LINE_INSPECTION_IDS,
  UNC_BUDGET_TABLE_1,
  UNC_BUDGET_TABLE_2,
  USAGE,
  buildExtensometerDataRecordPdfTemplate,
  createExtensometerDataRecordPdfTemplate,
  inspectionTexts,
  missingFromRecorderTemplate,
  parseArgs,
  type ScriptDb,
} from '../../../scripts/createExtensometerDataRecordPdfTemplate';
import { buildPdfTemplateDocument } from '../../../scripts/createCrossheadCertificatePdfTemplate';
import type { PdfElement, PdfTemplate, RecordTableElement } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecordDirectionData, RecordRow, RoundEnvironment } from '../../types';

// -- The characters (String.fromCharCode, so no editor can change them) ------

const ch = (code: number) => String.fromCharCode(code);
const DEGREE = ch(0x00b0); // degree
const PLUS_MINUS = ch(0x00b1); // plus-minus
const MICRO = ch(0x00b5); // micro sign
const EN_DASH = ch(0x2013); // en dash
const ARROW = ch(0x2192); // rightwards arrow
const CELSIUS = ch(0x2103); // degree Celsius (one character)
const NU = ch(0x03bd); // Greek nu
const ELLIPSIS = ch(0x2026); // horizontal ellipsis

const FONTS = resolve(__dirname, '../../../public/fonts');

// -- The record (phase88eExtensometerCertificate.test.ts) --------------------

const TEMPLATE = EXTENSOMETER_DATA_RECORD_TEMPLATE;
const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');
const DMN_001_CONSTANTS = { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062, k5: 0.0023, k6: 21.2, k7: 0.01 };
const STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: DMN_001_CONSTANTS },
};
const GL_DMN: RecordStandardEnv = {
  declared: [{ id: 'GL', label: 'Gauge-length instrument' }],
  picks: { GL: { equipmentId: 'CAL-DMN-001', constants: DMN_001_CONSTANTS } },
};

/** nominal, li run 1, lt run 1, li run 2, lt run 2, li run 3, lt run 3 (mm). */
type ExtInput = [number, number, number, number, number, number, number];

/** Spec section 6 inputs. */
const SPEC_INPUTS: ExtInput[] = [
  [50, 50.002, 49.9723, 49.995, 49.974, 49.995, 49.973],
  [100, 100.008, 99.9021, 99.993, 99.9, 99.997, 99.904],
  [200, 200.008, 199.90516, 199.98, 199.903, 199.992, 199.909],
  [300, 300.026, 299.846, 299.976, 299.846, 299.999, 299.847],
  [400, 400.064, 399.79732, 400.007, 399.799, 400.015, 399.789],
  [500, 499.997, 499.79462, 499.94, 499.809, 499.941, 499.799],
  [600, 599.952, 599.736, 599.912, 599.754, 599.91, 599.762],
  [700, 699.973, 699.68942, 699.944, 699.705, 699.952, 699.73],
];

const specRows = (...nominals: number[]): ExtInput[] => nominals.map((n) => SPEC_INPUTS.find((input) => input[0] === n)!);

/** 88C test f: NOM n, lt n every run, li the same every run. */
const synthetic = (nominal: number, li: number): ExtInput => [nominal, li, nominal, li, nominal, li, nominal];

/** 88E case 5: the 8 spec rows and 12 synthetic rows (li 0.01 mm above the nominal) = 20 points. */
const TWELVE_NOMINALS = [150, 250, 350, 450, 550, 650, 75, 125, 175, 225, 275, 325];
const TWENTY: ExtInput[] = [...SPEC_INPUTS, ...TWELVE_NOMINALS.map((n) => synthetic(n, n + 0.01))];

const rowsOf = (inputs: ExtInput[]): RecordRow[] =>
  inputs.map(([NOM, LI1, LT1, LI2, LT2, LI3, LT3]) => ({
    M_NOM: NOM,
    M_STD: DMN_001,
    M_LI1: LI1,
    M_LT1: LT1,
    M_LI2: LI2,
    M_LT2: LT2,
    M_LI3: LI3,
    M_LT3: LT3,
  }));

/** Range 1's rounds 1-6 (88D case a); Range 2's rounds 7-12 and Range 3's 13-18 (88D case b). */
const RANGE1_TEMPS = [21.7, 22.4, 22.0, 22.3, 22.4, 22.1];
const RANGE2_TEMPS = [25.0, 25.1, 25.1, 25.2, 25.2, 25.6];
const RANGE3_TEMPS = [20.0, 20.0, 20.0, 20.0, 20.0, 20.6];
const ALL_TEMPS = [...RANGE1_TEMPS, ...RANGE2_TEMPS, ...RANGE3_TEMPS];

const roundsFrom = (temperatures: number[]): RoundEnvironment[] =>
  temperatures.map((temperatureC, i) => ({ roundIndex: i + 1, temperatureC }));

/** INS1-8 ticked, Range 1 only, digital last digit 0.001 mm (r 1 um) - as typed (the evaluator's view). */
const BASE_RECORD: Record<string, boolean | string> = {
  INS1: true,
  INS2: true,
  INS3: true,
  INS4: true,
  INS5: true,
  INS6: true,
  INS7: true,
  INS8: true,
  R1: true,
  LMAX: '0',
  LMIN: '0',
  LD: '0.001',
  AB: '0',
  AA: '0',
  AI: '0',
};

/** The same record inputs as commit stores them (88A): number inputs as numbers; ANALOG / INDIR untouched (absent). */
const COMMITTED_INPUTS = (extra: Record<string, boolean> = {}): Record<string, boolean | number> => ({
  ...Object.fromEntries(INSPECTION_INPUT_IDS.map((id) => [id, true])),
  R1: true,
  LMAX: 0,
  LMIN: 0,
  LD: 0.001,
  AB: 0,
  AA: 0,
  AI: 0,
  ...extra,
});

/** Le used 25, gauge-length set 1 = 25 mm with the spec's readings. */
const BASE_DIRECTION: Record<string, string> = {
  LEU: '25',
  RU: '0',
  LE1: '25',
  G1A: '25.208',
  G1B: '25.207',
  G1C: '25.205',
  LE2: '0',
  G2A: '0',
  G2B: '0',
  G2C: '0',
  LE3: '0',
  G3A: '0',
  G3B: '0',
  G3C: '0',
};

type Range = 'R1' | 'R2' | 'R3';
const DIR_NAME: Record<Range, string> = { R1: 'Range 1', R2: 'Range 2', R3: 'Range 3' };

interface Case {
  rows?: ExtInput[];
  record?: Record<string, boolean | string>;
  direction?: Record<string, string>;
  temperatures?: number[];
  remark?: string;
}

/**
 * One range as commit freezes it: the evaluated rows and the filled blocks
 * (`reportText`), evaluated by the app's own evaluateMockup with the
 * gauge-length instrument picked (as 88E). `remark` is the range's free remark.
 */
function committedDirection(range: Range, c: Case = {}): RecordDirectionData {
  const direction = { ...BASE_DIRECTION, ...c.direction };
  const env = environmentToEnvMap(
    roundsFrom(c.temperatures ?? RANGE1_TEMPS),
    null,
    { uucResolution: '0.001', uucUnit: 'mm' },
    withRecordNumberInputs(
      { checkboxIds: recordCheckboxIds(TEMPLATE), values: { ...BASE_RECORD, ...c.record } },
      recordNumberInputIds(TEMPLATE),
    ),
    { directionIds: directionIds(TEMPLATE), current: range, inputs: { ids: directionInputIds(TEMPLATE), values: direction } },
    GL_DMN,
  );
  const rawRows = rowsOf(c.rows ?? SPEC_INPUTS);
  const result = evaluateMockup(TEMPLATE, rawRows, env, STANDARDS, {}, {
    DIR_NAME: DIR_NAME[range],
    DIR_UNIT: '',
    UUC_UNIT: 'mm',
    REMARK: c.remark ?? '',
  });
  const rows = result.rows.map((cells, i) => {
    const row: RecordRow = { ...rawRows[i] };
    for (const [key, cell] of Object.entries(cells)) {
      if (cell.error) throw new Error(`fixture ${range} ${key}: ${cell.error.message}`);
      row[key] = cell.value as string | number | null;
    }
    return row;
  });
  const texts = result.texts ?? {};
  for (const [id, { unresolved }] of Object.entries(texts)) {
    if (unresolved.length > 0) throw new Error(`fixture ${range} ${id}: unresolved ${unresolved.join(', ')}`);
  }
  return {
    rows,
    uucResolution: '0.001',
    uucUnit: 'mm',
    inputs: direction,
    summary: {},
    conversionSnapshots: {},
    reportText: Object.fromEntries(Object.entries(texts).map(([id, t]) => [id, t.text])),
    ...(c.remark ? { remark: c.remark } : {}),
  } as unknown as RecordDirectionData;
}

/** A 1 x 1 PNG: the logo and the reviewer's signature. */
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/** CAL-DMN-001 picked once per record as the gauge-length instrument, frozen in recordStandardSnapshots.GL (67A). */
const GL_SNAPSHOT = {
  equipmentId: 'CAL-DMN-001',
  name: 'Digital Indicator',
  capacity: '0-300 mm',
  serialNumber: 'DMN-SN-001',
  manufacturer: 'Mitutoyo',
  dueDate: new Date(2026, 11, 16),
  traceability: 'NIMT',
  capturedAt: new Date(2026, 8, 11),
  constants: DMN_001_CONSTANTS,
};

/**
 * 88E's golden record, Reviewed with a signature (not approved), its committed
 * record inputs (COMMITTED_INPUTS). The ID "-" is this test's choice (as 67H),
 * so the ID box is not blank.
 */
function goldenRecord(directions: Record<string, RecordDirectionData>, overrides: Record<string, unknown> = {}): CalibrationRecord {
  return {
    id: 'rec-88f',
    recordNumber: 'EXT-001',
    status: 'reviewed',
    rows: [],
    summary: {},
    directions,
    conversionSnapshots: {},
    columnUnits: {},
    recordInputs: COMMITTED_INPUTS(),
    contextSnapshot: {
      job: {
        jobId: 'SCS-CAL-26026',
        title: 'CAL EXTENSOMETER',
        customerName: 'SIAM FIBRE CEMENT GROUP COMPANY LIMITED',
        assignedStaff: 'uid-staff',
        assignedStaffName: 'Nattawat Rooplor',
        receivedDate: '2026-09-11',
      },
      item: {
        name: 'Clip-on Extensometer',
        manufacturer: 'Epsilon',
        model: '3542-050M-025-ST',
        serialNumber: 'E88001',
        assetTag: '-',
        accessories: '-',
        machineLocation: 'QC Laboratory',
        resolution: '0.001',
        unit: 'mm',
        certificateNumber: 'SCS-EXT-26001',
        calibrationDate: '2026-09-11',
        calibrationMethods: 'SCS-CP-02',
      },
      capturedAt: new Date(2026, 8, 11),
    },
    environmentInstrument: {
      equipmentId: 'CAL-TMP-001',
      name: 'Thermo-Hygrometer',
      capacity: `-20 to 70 ${CELSIUS}`,
      serialNumber: 'SMART1704050462A',
      dueDate: new Date(2026, 11, 4),
      traceability: 'NIMT',
      capturedAt: new Date(2026, 8, 11),
    },
    recordStandardSnapshots: { GL: GL_SNAPSHOT },
    standardSnapshots: {
      [DMN_001]: {
        equipmentId: 'CAL-DMN-001',
        equationId: 'mm',
        displayName: 'Digital Indicator',
        equipmentCode: 'CAL-DMN-001',
        equipmentName: 'Digital Indicator',
        manufacturer: 'Mitutoyo',
        coefficients: [0, 1],
        inputUnit: 'mm',
        outputUnit: 'mm',
        rangeMin: 0,
        rangeMax: 300,
        serialNumber: 'DMN-SN-001',
        dueDate: new Date(2026, 11, 16),
        traceability: 'NIMT',
      },
    },
    reviewerSignature: { signatureData: PNG, signerName: 'Test Reviewer', signerPosition: 'Quality Officer', signedDate: new Date(2026, 8, 11) },
    ...overrides,
  } as unknown as CalibrationRecord;
}

/** Company settings as recordTemplatePrintService.prepareRecordDataContext returns them. */
const COMPANY = {
  name: 'SCS Instruments',
  address: '178/57 Soi Buddhamonthon Sai 2 Soi 33, Salathammasop,Thawiwatthana, Bangkok 10170, Thailand',
  phone: '+66 (0) 2 024 8471',
  email: '',
  website: 'www.scsinstruments.co.th',
  fax: '',
  logo: PNG,
  taxId: '',
  registrationNumber: '',
  businessLicense: '',
};

/** 88D case b: R2 Decreasing (2 synthetic rows, class 2), R3 Increasing (3 spec rows, its own Le 50). */
const THREE: Record<string, boolean | string> = { R2: true, R3: true, R2DEC: true };
const RANGE2_ROWS: ExtInput[] = [synthetic(10, 10.15), synthetic(40, 40.6)];
const RANGE3_ROWS = specRows(100, 200, 300);
const RANGE3_DIRECTION = { LEU: '50', LE1: '50', G1A: '50.01', G1B: '50.01', G1C: '50.01' };
const THREE_INPUTS = COMMITTED_INPUTS({ R2: true, R3: true, R2DEC: true });

const R1 = committedDirection('R1');
const R1_ONLY = () => ({ R1 });
const ALL_THREE = () => ({
  R1: committedDirection('R1', { temperatures: ALL_TEMPS, record: THREE }),
  R2: committedDirection('R2', { temperatures: ALL_TEMPS, record: THREE, rows: RANGE2_ROWS }),
  R3: committedDirection('R3', { temperatures: ALL_TEMPS, record: THREE, rows: RANGE3_ROWS, direction: RANGE3_DIRECTION }),
});

/** The recorder template as the script reads it from the database. */
const EXT = { id: TEMPLATE.id, name: TEMPLATE.name, directions: TEMPLATE.directions, recordInputs: TEMPLATE.recordInputs };
const DATA_RECORD = buildExtensometerDataRecordPdfTemplate(EXT);
const allElements = (t: Omit<PdfTemplate, 'id'>) => t.pages!.flatMap((p) => p.elements);

// -- The harness ---------------------------------------------------------------

const renderer = pdfTemplateRenderer as any;
const original = {
  text: renderer.renderTextElement,
  element: renderer.renderElement,
  recordTable: renderer.renderRecordTableElement,
};
let spies: Array<{ mockRestore(): void }> = [];

beforeAll(async () => {
  const actual = await vi.importActual<typeof import('jspdf')>('jspdf');
  hoisted.state.RealJsPDF = actual.jsPDF;
  const metrics = new actual.jsPDF({ unit: 'pt', format: 'a4' });
  for (const [file, style] of [['Sarabun-Regular.ttf', 'normal'], ['Sarabun-Bold.ttf', 'bold']] as const) {
    metrics.addFileToVFS(file, readFileSync(resolve(FONTS, file)).toString('base64'));
    metrics.addFont(file, 'Sarabun', style);
  }
  metrics.setFont('Sarabun', 'normal');
  expect(metrics.getFont().fontName).toBe('Sarabun'); // not a silent Helvetica fallback
  hoisted.state.metrics = metrics;
});

beforeEach(() => {
  // The font manager downloads Sarabun: serve the real files, so the real jsPDF (test 4) embeds them.
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const bytes = readFileSync(resolve(FONTS, String(url).split('/').pop()!));
    return {
      ok: true,
      headers: { get: () => 'font/ttf' },
      arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    };
  }) as any);
  // The renderer reads an image's natural size through Image (a browser global).
  vi.stubGlobal('Image', class {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = 300;
    naturalHeight = 100;
    set src(_value: string) { queueMicrotask(() => this.onload?.()); }
  });
  const s = hoisted.state;
  spies = [
    vi.spyOn(renderer, 'renderTextElement').mockImplementation((...args: any[]) => {
      s.inText = args[1].id;
      const resolved = renderer.resolveTextElementContent(args[1], args[2], args[3]);
      if (resolved?.text) s.resolved.set(args[1].id, resolved.text);
      try {
        return original.text.apply(renderer, args);
      } finally {
        s.inText = null;
      }
    }),
    vi.spyOn(renderer, 'renderElement').mockImplementation(async (...args: any[]) => {
      const standards = args[1].type === 'standards-table';
      if (standards) s.inTable = { id: args[1].id, kind: 'standards' };
      try {
        return await original.element.apply(renderer, args);
      } finally {
        if (standards) s.inTable = null;
      }
    }),
    vi.spyOn(renderer, 'renderRecordTableElement').mockImplementation((...args: any[]) => {
      s.inTable = { id: args[1].id, kind: 'record' };
      try {
        return original.recordTable.apply(renderer, args);
      } finally {
        s.inTable = null;
      }
    }),
  ];
  s.page = 0;
  s.texts = [];
  s.rects = [];
  s.fonts = [];
  s.images = [];
  s.clips = 0;
  s.resolved = new Map();
  s.useReal = false;
});
afterEach(() => {
  vi.unstubAllGlobals();
  // Only these spies: vi.restoreAllMocks() would also reset the jspdf mock's constructor.
  for (const spy of spies) spy.mockRestore();
  hoisted.state.useReal = false;
});

async function render(record: CalibrationRecord, template: Omit<PdfTemplate, 'id'> = DATA_RECORD) {
  const context = {
    record,
    recordTemplate: TEMPLATE,
    conversionRules: [],
    company: COMPANY,
    footer: { text: '', page_number: 1, total_pages: 1 },
  };
  const result = await pdfTemplateRenderer.renderTemplateWithContext(template as PdfTemplate, context as any);
  return { ...result, pageCount: hoisted.state.page + 1 };
}

/**
 * Page n (1-based): every drawn text in order. A text element's lines are
 * joined into one string; a table cell's lines (same x, going down) with "\n"
 * (record table) or " " (standards table).
 */
function pageTexts(n: number): string[] {
  const out: string[] = [];
  let last: (typeof hoisted.state.texts)[number] | null = null;
  for (const t of hoisted.state.texts.filter((x) => x.page === n - 1)) {
    const sameElement = last !== null && t.el !== null && t.el === last.el;
    const sameCell = last !== null && t.table !== null && last.table?.id === t.table.id
      && Math.abs(t.x - last.x) < 0.01 && t.y > last.y;
    if (sameElement) out[out.length - 1] += t.s;
    else if (sameCell) out[out.length - 1] += (t.table!.kind === 'standards' ? ' ' : '\n') + t.s;
    else out.push(t.s);
    last = t;
  }
  return out;
}

/** Every text element's drawn text (lines joined), by element id. */
function drawnByElement(): Map<string, string> {
  const map = new Map<string, string>();
  for (const t of hoisted.state.texts) {
    if (t.el !== null) map.set(t.el, (map.get(t.el) ?? '') + t.s);
  }
  return map;
}

/** The cells of one table on page n, as pageTexts joins them. */
function tableCells(n: number, tableId: string): string[] {
  const texts = hoisted.state.texts;
  hoisted.state.texts = texts.filter((t) => t.table?.id === tableId);
  try {
    return pageTexts(n);
  } finally {
    hoisted.state.texts = texts;
  }
}

/** Each record table's drawn bottom, and the top of the first element under it, on its page (as 67H). */
function tableBottoms(template: Omit<PdfTemplate, 'id'>, printedPages: number[]) {
  return printedPages.flatMap((templatePage, printedIndex) => {
    const page = template.pages![templatePage - 1];
    return page.elements
      .filter((el) => el.type === 'record-table')
      .map((table) => {
        const drawn = hoisted.state.rects.filter((r) => r.page === printedIndex && r.table === table.id);
        const below = page.elements.filter((el) => el.id !== table.id && el.type !== 'line' && el.y >= table.y);
        return {
          id: table.id,
          rects: drawn.length,
          bottom: Math.max(...drawn.map((r) => r.y + r.h)),
          boxBottom: table.y + table.height!,
          nextTop: below.length > 0 ? Math.min(...below.map((el) => el.y)) : 595.28,
        };
      });
  });
}

// -- The expected cells, computed here (not by the renderer) -------------------
//
// Each cell from the row value commit froze (the app's evaluateMockup, above),
// written with this file's own formatter: toFixed / toExponential /
// toPrecision, which round the exact value; "-0.000" written "0.000" as Excel.
// Then cross-checked against spec section 6 (test 1).

const STD = 'CAL-DMN-001 - Digital Indicator';
const fixed = (x: unknown, decimals: number) => {
  const text = Number(x).toFixed(decimals);
  return /^-0(\.0+)?$/.test(text) ? text.slice(1) : text;
};
const scientific = (x: unknown, decimals: number) => {
  const [mantissa, exponent] = Number(x).toExponential(decimals).split('e');
  const e = Number(exponent);
  return `${mantissa}E${e < 0 ? '-' : '+'}${String(Math.abs(e)).padStart(2, '0')}`;
};
const significant2 = (x: unknown) => {
  if (Number(x) === 0) return '0.00';
  const text = Number(x).toPrecision(2);
  if (text.includes('e')) throw new Error(`significant2: ${x} needs an exponent`);
  return text;
};
const typed = (x: unknown) => String(x);
type Cell = (row: RecordRow) => string;
const f3: (key: string) => Cell = (key) => (row) => fixed(row[key], 3);
const f5: (key: string) => Cell = (key) => (row) => fixed(row[key], 5);
const sci3: (key: string) => Cell = (key) => (row) => scientific(row[key], 3);
const sig2: (key: string) => Cell = (key) => (row) => significant2(row[key]);
const asTyped: (key: string) => Cell = (key) => (row) => typed(row[key]);
const std: Cell = () => STD;

/** Each table's cells, in its column order (the prompt's Task 2 formats). */
const RAW_CELLS: Cell[] = [asTyped('M_NOM'), std, ...[1, 2, 3].flatMap((n) => [asTyped(`M_LI${n}`), asTyped(`M_LT${n}`)])];
const REL_CELLS: Cell[] = [
  f3('M_NOM'), ...[1, 2, 3].flatMap((n) => [f5(`M_LT${n}`), f5(`M_LI${n}`), f3(`M_Q${n}`)]),
  f3('M_QAVG'), f3('M_DQ'), f3('M_QBP'), sig2('M_ARES'), asTyped('M_CPT'),
];
const UNC1_CELLS: Cell[] = [
  f3('M_NOM'), f5('M_X'), std, f3('M_Q1'), f3('M_Q2'), f3('M_Q3'), f3('M_QAVG'),
  ...['M_UB', 'M_UCAL', 'M_UA', 'M_UBS', 'M_UD', 'M_URS', 'M_USTDC'].map(sci3),
];
const UNC2_CELLS: Cell[] = [
  f3('M_NOM'), sig2('M_ARES'), ...['M_UR', 'M_UAL', 'M_UL', 'M_UQ'].map(sci3),
  (row) => fixed(row.M_NU, 0), (row) => fixed(row.M_K, 2), f5('M_UP'), (row) => fixed(row.M_UUM, 2), sig2('M_REPU'),
  asTyped('M_CPT'),
];
const cellsOf = (direction: RecordDirectionData, cells: Cell[]) =>
  (direction.rows as RecordRow[]).flatMap((row) => cells.map((cell) => cell(row)));

// -- The expected text -----------------------------------------------------------

/** Company header, every page. */
const HEADER = (page: number, of: number) => [
  '178/57 Soi Buddhamonthon Sai 2 Soi 33, Salathammasop,Thawiwatthana, Bangkok 10170, Thailand',
  'Tel.:',
  '+66 (0) 2 024 8471',
  'www.scsinstruments.co.th',
  `Page ${page} of ${of}`,
];

/**
 * The job-info rows, Cal. Date on every page; dates "September 11, 2026". The
 * Model box is 30 pt wide and holds two lines (the 67H frame, copied): the
 * 88E model "3542-050M-025-ST" needs three, so it prints its first two lines,
 * "3542-050M-" (PHASE_88F_RESULT, a finding for the planner).
 */
const MODEL_PRINTED = '3542-050M-';
const JOB_INFO = (reviewed = true) => [
  'Request No.', 'Cal. Date', 'UUC Name', 'Manufact.', 'Model', 'S/N', 'ID', 'Accessory',
  'Recorded by', 'Recorded Date', 'Reviewed By', 'Reviewed Date',
  'SCS-CAL-26026', 'September 11, 2026', 'Clip-on Extensometer', 'Epsilon', MODEL_PRINTED, 'E88001', '-', '-',
  'Nattawat Rooplor', 'September 11, 2026',
  ...(reviewed ? ['Test Reviewer', 'September 11, 2026'] : []),
];
const FRAME = (page: number, of: number, reviewed = true) => [...HEADER(page, of), ...JOB_INFO(reviewed)];

/** The eight inspection texts = the recorder template's INS1-INS8 labels. */
const INSPECTION = INSPECTION_INPUT_IDS.map((id) => TEMPLATE.recordInputs!.find((input) => input.id === id)!.label);

/** "Usage Standard Reference": 'dataRecord' layout - thermometer, the GL instrument, the row standard (67C order). */
const STANDARDS_TABLE = [
  'Standard ID', 'Name / Serial No. / Capacity', `Conversion Equation Coefficient (Input${ARROW}Output Unit)`,
  'Unit Conversion Used', 'Due Date (Next Cal.)',
  'CAL-TMP-001', `Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 ${DEGREE}C`, 'n/a', 'None', 'December 4, 2026',
  'CAL-DMN-001', 'Digital Indicator / S/N DMN-SN-001 / 0-300 mm', 'n/a', 'None', 'December 16, 2026',
  'CAL-DMN-001', `Digital Indicator / S/N DMN-SN-001 / 0${EN_DASH}300 mm`,
  `Digital Indicator: y=0.000E+00 + 1.000E+00x (mm${ARROW}mm)`, 'None', 'December 16, 2026',
];

interface Front {
  condition?: string;
  type?: string;
  indicator?: string;
  method?: string;
  resolution?: string[];
}

/** Page 1. */
const FRONT_PAGE = (of: number, reviewed = true, o: Front = {}) => [
  ...FRAME(1, of, reviewed),
  'Preliminary', 'inspection',
  ...INSPECTION.flatMap((text) => ['Normal', text]),
  'Condition of Extensometer', o.condition ?? 'As-found; Normal',
  'System Information',
  'Extensometer type', o.type ?? 'Contact',
  'Indicator type', o.indicator ?? 'Digital',
  'Gauge-length method', o.method ?? 'Direct',
  'Resolution (Procedure 3.8.1)',
  ...STATIC_TEXT.resolution.flatMap(([label], r) => [label, (o.resolution ?? ['0', '0', '0.001', '0', '0', '0'])[r]]),
  'Usage Standard Reference',
  ...STANDARDS_TABLE,
];

const RAW_HEADER = [
  'Nominal', 'Standard', 'UUC-Run-1 li', 'STD-Run-1 lt', 'UUC-Run-2 li', 'STD-Run-2 lt', 'UUC-Run-3 li', 'STD-Run-3 lt',
  'mm', '-', 'mm', 'mm', 'mm', 'mm', 'mm', 'mm',
];

interface RangeValues {
  label: string;
  direction: string;
  glType: string;
  leUsed: string;
  rOverride: string;
  rUsed: string;
  readings: string[][];
  start: string[];
  end: string[];
  errors: string[][];
  classification: string;
}

const R1_VALUES: RangeValues = {
  label: 'Range 1',
  direction: 'Range 1: Increasing',
  glType: 'Fixed (Le = 25 mm)',
  leUsed: '25',
  rOverride: '0',
  rUsed: '1',
  readings: [['1', '25', '25.208', '25.207', '25.205'], ['2', '0', '0', '0', '0'], ['3', '0', '0', '0', '0']],
  start: ['21.7', '22.0', '22.4'],
  end: ['22.4', '22.3', '22.1'],
  // Task 1b's pinned strings (the gate).
  errors: [
    ['1', '25', '25.20667', '0.832', '0.828', '0.820', '0.827', '0.832', '1'],
    ['2', ...Array(8).fill('-')],
    ['3', ...Array(8).fill('-')],
  ],
  classification: 'Range 1 (Increasing, 50 to 700 mm): meets class 1 of ISO 9513:2012',
};

/** Raw Data, one range. */
const RAW_PAGE = (page: number, of: number, d: RecordDirectionData, v: RangeValues, remark?: string) => [
  ...FRAME(page, of),
  'Raw Data:', v.label,
  'Direction:', v.direction,
  'Gauge-length type:', v.glType,
  'Le used (mm):', v.leUsed,
  `r override (${MICRO}m, 0 = record-head r):`, v.rOverride,
  `r used (${MICRO}m):`, v.rUsed,
  ...STATIC_TEXT.readingsHeader, ...v.readings.flat(),
  `Start Temp. (${DEGREE}C)`, ...v.start,
  ...RAW_HEADER,
  ...cellsOf(d, RAW_CELLS),
  `End Temp. (${DEGREE}C)`, ...v.end,
  'Note/Remark',
  ...(remark === undefined ? [] : [remark]),
];

/** ISO 9513:2012 Table 2, as the 88E certificate: Class, then the two header rows, then 0.2 / 0.5 / 1 / 2. */
const CLASS_TABLE = [
  'Class',
  'Gauge-length error', 'Rel. resolution', 'Resolution', 'Rel. bias', 'Bias',
  'qLe (%)', 'ares (%)', `r (${MICRO}m)`, 'qrb (%)', `qb (${MICRO}m)`,
  ...[
    ['0.2', '0.2', '0.1', '0.2', '0.2', '0.6'],
    ['0.5', '0.5', '0.25', '0.5', '0.5', '1.5'],
    ['1', '1.0', '0.5', '1.0', '1.0', '3.0'],
    ['2', '2.0', '1.0', '2.0', '2.0', '6.0'],
  ].flatMap(([cls, qle, ares, r, qrb, qb]) => [cls, `${PLUS_MINUS} ${qle}`, ares, r, `${PLUS_MINUS} ${qrb}`, `${PLUS_MINUS} ${qb}`]),
];

const ERROR_HEADER = [
  'Set', 'Le (mm)', "Mean L'e (mm)", 'qLe 1 (%)', 'qLe 2 (%)', 'qLe 3 (%)', 'qLe mean (%)', 'Worst |qLe| (%)', 'Class qLe',
];

const REL_HEADER = [
  'Nominal', 'STD-Run-1 lt', 'UUC-Run-1 li', 'q1 (qrb)', 'STD-Run-2 lt', 'UUC-Run-2 li', 'q2 (qrb)', 'STD-Run-3 lt',
  'UUC-Run-3 li', 'q3 (qrb)', 'q mean', 'Delta q', 'qb', 'ares', 'Point class',
  'mm', 'mm', 'mm', '%', 'mm', 'mm', '%', 'mm', 'mm', '%', '%', '%', `${MICRO}m`, '%',
];

/** Relative Error, one range. */
const REL_PAGE = (page: number, of: number, d: RecordDirectionData, v: RangeValues) => [
  ...FRAME(page, of),
  'Relative Error:', v.label,
  ...ERROR_HEADER, ...v.errors.flat(),
  'Classification:', v.classification,
  ...CLASS_TABLE,
  ...REL_HEADER,
  ...cellsOf(d, REL_CELLS),
];

const UNC1_HEADER = [
  'Nominal', 'Mean lt', 'Standard', 'q1', 'q2', 'q3', 'q mean', 'u_b', 'u_cal', 'u_A', 'u_B', 'u_D', 'u_r,std', 'u_std',
  'mm', 'mm', '-', ...Array(11).fill('%'),
];
const UNC2_HEADER = [
  'Nominal', 'ares', 'u_r', 'u_al', 'u_L', 'u_q', 'v_eff', 'k', 'U', 'U', 'Report U', 'Point class',
  'mm', '%', '%', '%', '%', '%', '-', 'C.F. 95.45%', '%', `${MICRO}m`, '%',
];

/** Uncertainty Budget, one range, page `part` of 2. */
const UNC_PAGE = (page: number, of: number, d: RecordDirectionData, label: string, part: 1 | 2) => [
  ...FRAME(page, of),
  `Uncertainty Budget (${part} of 2):`, label,
  ...(part === 1 ? UNC1_HEADER : UNC2_HEADER),
  ...cellsOf(d, part === 1 ? UNC1_CELLS : UNC2_CELLS),
];

/** One range's four kinds of page, printed as pages a, b, c, c+1 of `of`. */
const RANGE_PAGES = (pages: [number, number, number], of: number, d: RecordDirectionData, v: RangeValues) => ({
  raw: RAW_PAGE(pages[0], of, d, v),
  rel: REL_PAGE(pages[1], of, d, v),
  unc1: UNC_PAGE(pages[2], of, d, v.label, 1),
  unc2: UNC_PAGE(pages[2] + 1, of, d, v.label, 2),
});

const R1_PAGES = () => {
  const r = RANGE_PAGES([2, 3, 4], 5, R1, R1_VALUES);
  return [FRONT_PAGE(5), r.raw, r.rel, r.unc1, r.unc2];
};

const expectPages = (expected: string[][]) =>
  expected.forEach((texts, i) => expect({ page: i + 1, texts: pageTexts(i + 1) }).toEqual({ page: i + 1, texts }));

/** Row `row` of a table on page n, after its header. */
const rowOf = (page: number, table: string, headerCells: number, columns: number, row: number) =>
  tableCells(page, table).slice(headerCells + columns * row, headerCells + columns * (row + 1));

// -- 1. Range 1 only (spec section 6) --------------------------------------------

describe('1. Range 1 only, spec section 6', () => {
  it('5 pages "Page x of 5"; nothing missing; each page prints exactly the expected text', async () => {
    const result = await render(goldenRecord(R1_ONLY()));
    expect(result.pageCount).toBe(5);
    expect(result.missingData).toEqual([]);
    expectPages(R1_PAGES());
    expect(pageTexts(5)).toContain('Page 5 of 5');
  });

  it('every font drawn is Sarabun; the logo and the signature on all 5 pages; nothing clipped, cut or mistyped; tables at 7 pt', async () => {
    await render(goldenRecord(R1_ONLY()));
    const s = hoisted.state;
    expect(new Set(s.fonts)).toEqual(new Set(['Sarabun']));
    expect(s.images).toEqual(Array.from({ length: 5 }, (_, page) => [page, page]).flat());
    const all = s.texts.map((t) => t.s).join('\n');
    for (const text of ['{DIR_UNIT}', 'RSTD_', 'DIR_IN_', 'REC_', '::', '[unresolved', ELLIPSIS, NU]) {
      expect([text, all.includes(text)]).toEqual([text, false]);
    }
    expect(s.clips).toBe(0);
    const recordSizes = s.texts.filter((t) => t.table?.kind === 'record').map((t) => t.size);
    expect([Math.min(...recordSizes), Math.max(...recordSizes)]).toEqual([7, 7]);
  });

  it('the Task 1b pinned strings print on the Raw Data and Relative Error pages', async () => {
    await render(goldenRecord(R1_ONLY()));
    const drawn = drawnByElement();
    expect(drawn.get('xd-p2-r-used')).toBe('1');
    expect(['1', '2', '3'].map((run) => drawn.get(`xd-p2-start-temp-${run}`))).toEqual(['21.7', '22.0', '22.4']);
    expect(['1', '2', '3'].map((run) => drawn.get(`xd-p2-end-temp-${run}`))).toEqual(['22.4', '22.3', '22.1']);
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((c) => drawn.get(`xd-p5-gl-error-r1c${c}`)))
      .toEqual(['25', '25.20667', '0.832', '0.828', '0.820', '0.827', '0.832', '1']);
    for (const set of [2, 3]) {
      expect([1, 2, 3, 4, 5, 6, 7, 8].map((c) => drawn.get(`xd-p5-gl-error-r${set}c${c}`))).toEqual(Array(8).fill('-'));
    }
    expect(drawn.get('xd-p5-classification')).toBe(R1_VALUES.classification);
    expect(drawn.get('xd-p1-indicator')).toBe('Digital');
    expect(drawn.get('xd-p1-method')).toBe('Direct');
  });

  it('cross-check against spec section 6: q1-q3, q mean, u_b, u_cal, u_std, u_q, v_eff, k, U, Report U, Point class', async () => {
    await render(goldenRecord(R1_ONLY()));
    // Spec section 6, Range 1: Nom | q1 | q2 | q3 | q mean | u_b | u_cal | u_std | u_q | v_eff | k | U % | Printed U % | Point class.
    const SPEC: Array<[number, number, number, number, number, number, number, number, number, number, number, number, string, string]> = [
      [50, 0.0594, 0.0420, 0.0440, 0.0485, 0.00550, 0.03602, 0.03650, 0.03871, 4216, 2.00, 0.0774, '0.078', '0.2'],
      [100, 0.1060, 0.0931, 0.0931, 0.0974, 0.00430, 0.03600, 0.03648, 0.03854, 8950, 2.00, 0.0771, '0.078', '0.2'],
      [200, 0.0514, 0.0385, 0.0415, 0.0438, 0.00391, 0.03600, 0.03648, 0.03850, 11483, 2.00, 0.0770, '0.078', '0.2'],
      [300, 0.0600, 0.0434, 0.0507, 0.0514, 0.00483, 0.03600, 0.03648, 0.03860, 6417, 2.00, 0.0772, '0.078', '0.2'],
      [400, 0.0667, 0.0520, 0.0565, 0.0584, 0.00434, 0.03600, 0.03648, 0.03854, 8741, 2.00, 0.0771, '0.078', '0.2'],
      [500, 0.0405, 0.0262, 0.0284, 0.0317, 0.00444, 0.03600, 0.03648, 0.03856, 8209, 2.00, 0.0771, '0.078', '0.2'],
      [600, 0.0360, 0.0263, 0.0247, 0.0290, 0.00353, 0.03600, 0.03648, 0.03846, 14304, 2.00, 0.0769, '0.077', '0.2'],
      [700, 0.0405, 0.0342, 0.0317, 0.0355, 0.00262, 0.03600, 0.03648, 0.03839, 22014, 2.00, 0.0768, '0.077', '0.2'],
    ];
    /** |printed - spec| within half a unit of each one's last digit (both are rounded). */
    const near = (printed: string, spec: number, specDecimals: number) => {
      const decimals = printed.includes('E')
        ? Number(printed.split('E')[0].split('.')[1]?.length ?? 0) - Number(printed.split('E')[1])
        : (printed.split('.')[1]?.length ?? 0);
      return Math.abs(Number(printed) - spec) <= 0.5 * 10 ** -decimals + 0.5 * 10 ** -specDecimals + 1e-12;
    };
    SPEC.forEach(([nom, q1, q2, q3, qavg, ub, ucal, ustd, uq, nu, k, up, report, cls], row) => {
      const rel = rowOf(3, 'xd-p5-table', REL_HEADER.length, 15, row);
      const unc1 = rowOf(4, 'xd-p8-table', UNC1_HEADER.length, 14, row);
      const unc2 = rowOf(5, 'xd-p9-table', UNC2_HEADER.length, 12, row);
      expect([rel[0], unc1[0], unc2[0]]).toEqual([fixed(nom, 3), fixed(nom, 3), fixed(nom, 3)]);
      const checks: Array<[string, string, number, number]> = [
        ['q1', rel[3], q1, 4], ['q2', rel[6], q2, 4], ['q3', rel[9], q3, 4], ['q mean', rel[10], qavg, 4],
        ['q1 unc', unc1[3], q1, 4], ['q mean unc', unc1[6], qavg, 4],
        ['u_b', unc1[7], ub, 5], ['u_cal', unc1[8], ucal, 5], ['u_std', unc1[13], ustd, 5], ['u_q', unc2[5], uq, 5],
        ['U', unc2[8], up, 4],
      ];
      for (const [name, printed, spec, decimals] of checks) {
        expect({ nom, name, printed, near: near(printed, spec, decimals) }).toEqual({ nom, name, printed, near: true });
      }
      // v_eff within 1: the spec's column is cut, not rounded, at 50 mm and 300 mm (4216.53 prints 4217,
      // 6417.73 prints 6418), and 400 mm is the known nit (8741 in the spec, 8740.998 computed) - PHASE_88F_RESULT.
      expect({ nom, nu: Math.abs(Number(unc2[6]) - nu) <= 1 }).toEqual({ nom, nu: true });
      expect([nom, unc2[7], unc2[10], unc2[11], rel[14]]).toEqual([nom, fixed(k, 2), report, cls, cls]);
    });
    // The common components (spec: u_A 0.0012615, u_B 0.0057735, u_al 0.0088405, u_L 0.0075977 - its last digit a known nit).
    const first1 = rowOf(4, 'xd-p8-table', UNC1_HEADER.length, 14, 0);
    const first2 = rowOf(5, 'xd-p9-table', UNC2_HEADER.length, 12, 0);
    expect([first1[9], first1[10], first2[3], first2[4]]).toEqual(['1.262E-03', '5.774E-03', '8.840E-03', '7.598E-03']);
  });

  it('the INS6 label takes two lines, every other inspection label one; each prints whole', async () => {
    await render(goldenRecord(R1_ONLY()));
    const lines = INSPECTION_INPUT_IDS.map((_, i) => hoisted.state.texts.filter((t) => t.el === `xd-p1-ins${i + 1}-text`).length);
    expect(lines).toEqual([1, 1, 1, 1, 1, 2, 1, 1]);
    expect(TWO_LINE_INSPECTION_IDS).toEqual(['INS6']);
    const drawn = drawnByElement();
    INSPECTION.forEach((text, i) => expect(drawn.get(`xd-p1-ins${i + 1}-text`)).toBe(text));
  });
});

// -- 2. / 3. Several ranges -------------------------------------------------------

const R2_VALUES: RangeValues = {
  ...R1_VALUES,
  label: 'Range 2',
  direction: 'Range 2: Decreasing',
  start: ['25.0', '25.1', '25.2'],
  end: ['25.1', '25.2', '25.6'],
  classification: '',
};
const R3_VALUES: RangeValues = {
  ...R1_VALUES,
  label: 'Range 3',
  direction: 'Range 3: Increasing',
  glType: 'Fixed (Le = 50 mm)',
  leUsed: '50',
  readings: [['1', '50', '50.01', '50.01', '50.01'], ['2', '0', '0', '0', '0'], ['3', '0', '0', '0', '0']],
  start: ['20.0', '20.0', '20.0'],
  end: ['20.0', '20.0', '20.6'],
  errors: [
    ['1', '50', '50.01000', '0.020', '0.020', '0.020', '0.020', '0.020', '0.2'],
    ['2', ...Array(8).fill('-')],
    ['3', ...Array(8).fill('-')],
  ],
  classification: '',
};
/** The ranges' classification sentences, as each committed range froze its CLS block. */
const withClassification = (v: RangeValues, d: RecordDirectionData): RangeValues => ({
  ...v,
  classification: (d.reportText as Record<string, string>).CLS,
});

describe('2. / 3. several ranges', () => {
  it('all three ranges: 13 pages in order; each range prints its own values (Range 3: 50 / 50.01000 / 0.020 ...)', async () => {
    const three = ALL_THREE();
    const result = await render(goldenRecord(three, { recordInputs: THREE_INPUTS }));
    expect(result.pageCount).toBe(13);
    expect(result.missingData).toEqual([]);
    const v = { R1: withClassification(R1_VALUES, three.R1), R2: withClassification(R2_VALUES, three.R2), R3: withClassification(R3_VALUES, three.R3) };
    expect(v.R2.classification).toMatch(/^Range 2 \(Decreasing, /);
    expect(v.R3.classification).toBe('Range 3 (Increasing, 100 to 300 mm): meets class 0.2 of ISO 9513:2012');
    expectPages([
      FRONT_PAGE(13),
      RAW_PAGE(2, 13, three.R1, v.R1), RAW_PAGE(3, 13, three.R2, v.R2), RAW_PAGE(4, 13, three.R3, v.R3),
      REL_PAGE(5, 13, three.R1, v.R1), REL_PAGE(6, 13, three.R2, v.R2), REL_PAGE(7, 13, three.R3, v.R3),
      UNC_PAGE(8, 13, three.R1, 'Range 1', 1), UNC_PAGE(9, 13, three.R1, 'Range 1', 2),
      UNC_PAGE(10, 13, three.R2, 'Range 2', 1), UNC_PAGE(11, 13, three.R2, 'Range 2', 2),
      UNC_PAGE(12, 13, three.R3, 'Range 3', 1), UNC_PAGE(13, 13, three.R3, 'Range 3', 2),
    ]);
  });

  it('Range 1 and Range 3 without Range 2: 9 pages, no Range 2 page', async () => {
    const three = ALL_THREE();
    const result = await render(goldenRecord({ R1: three.R1, R3: three.R3 }, { recordInputs: COMMITTED_INPUTS({ R3: true }) }));
    expect(result.pageCount).toBe(9);
    expect(result.missingData).toEqual([]);
    const v1 = withClassification(R1_VALUES, three.R1);
    const v3 = withClassification(R3_VALUES, three.R3);
    expectPages([
      FRONT_PAGE(9),
      RAW_PAGE(2, 9, three.R1, v1), RAW_PAGE(3, 9, three.R3, v3),
      REL_PAGE(4, 9, three.R1, v1), REL_PAGE(5, 9, three.R3, v3),
      UNC_PAGE(6, 9, three.R1, 'Range 1', 1), UNC_PAGE(7, 9, three.R1, 'Range 1', 2),
      UNC_PAGE(8, 9, three.R3, 'Range 3', 1), UNC_PAGE(9, 9, three.R3, 'Range 3', 2),
    ]);
    const all = hoisted.state.texts.map((t) => t.s);
    expect(all).not.toContain('Range 2');
  });

  it('a free remark typed on Range 3 prints under "Note/Remark" on its Raw Data page only', async () => {
    const three = ALL_THREE();
    const remark = 'Extensometer re-clamped once at 200 mm; run 2 repeated after 10 minutes.';
    const r3 = { ...three.R3, remark } as RecordDirectionData;
    await render(goldenRecord({ ...three, R3: r3 }, { recordInputs: THREE_INPUTS }));
    expect(pageTexts(4)).toEqual(RAW_PAGE(4, 13, r3, withClassification(R3_VALUES, r3), remark));
    expect(Array.from({ length: 13 }, (_, i) => i + 1).filter((n) => pageTexts(n).includes(remark))).toEqual([4]);
  });
});

// -- 4. Twenty points per range ----------------------------------------------------

const TWENTY_THREE = () => ({
  R1: committedDirection('R1', { temperatures: ALL_TEMPS, record: THREE, rows: TWENTY }),
  R2: committedDirection('R2', { temperatures: ALL_TEMPS, record: THREE, rows: TWENTY }),
  R3: committedDirection('R3', { temperatures: ALL_TEMPS, record: THREE, rows: TWENTY, direction: RANGE3_DIRECTION }),
});
const ALL_PAGE_NUMBERS = Array.from({ length: 13 }, (_, i) => i + 1);
/** Built once: the real-jsPDF case reads it in its table. */
const TWENTY_DATA = TWENTY_THREE();

function twentyPages(d: ReturnType<typeof TWENTY_THREE>) {
  const v = { R1: withClassification(R1_VALUES, d.R1), R2: withClassification(R2_VALUES, d.R2), R3: withClassification(R3_VALUES, d.R3) };
  return [
    FRONT_PAGE(13),
    RAW_PAGE(2, 13, d.R1, v.R1), RAW_PAGE(3, 13, d.R2, v.R2), RAW_PAGE(4, 13, d.R3, v.R3),
    REL_PAGE(5, 13, d.R1, v.R1), REL_PAGE(6, 13, d.R2, v.R2), REL_PAGE(7, 13, d.R3, v.R3),
    UNC_PAGE(8, 13, d.R1, 'Range 1', 1), UNC_PAGE(9, 13, d.R1, 'Range 1', 2),
    UNC_PAGE(10, 13, d.R2, 'Range 2', 1), UNC_PAGE(11, 13, d.R2, 'Range 2', 2),
    UNC_PAGE(12, 13, d.R3, 'Range 3', 1), UNC_PAGE(13, 13, d.R3, 'Range 3', 2),
  ];
}

describe('4. 20 points per range', () => {
  it('13 pages; every point on its range pages; every table at 7 pt, inside its box and above the element under it', async () => {
    const twenty = TWENTY_THREE();
    expect(twenty.R1.rows).toHaveLength(20);
    const result = await render(goldenRecord(twenty, { recordInputs: THREE_INPUTS }));
    expect(result.pageCount).toBe(13);
    expect(result.missingData).toEqual([]);
    expectPages(twentyPages(twenty));
    const bottoms = tableBottoms(DATA_RECORD, ALL_PAGE_NUMBERS);
    expect(bottoms).toHaveLength(12);
    for (const t of bottoms) {
      expect({ id: t.id, drawn: t.rects > 0, fits: t.bottom <= t.boxBottom && t.boxBottom <= t.nextTop })
        .toEqual({ id: t.id, drawn: true, fits: true });
    }
    const recordSizes = hoisted.state.texts.filter((t) => t.table?.kind === 'record').map((t) => t.size);
    expect([Math.min(...recordSizes), Math.max(...recordSizes)]).toEqual([7, 7]);
    expect(hoisted.state.texts.map((t) => t.s).join('')).not.toContain(ELLIPSIS);
  });

  describe('printed with the REAL jsPDF and the REAL Sarabun', () => {
    async function renderReal(record: CalibrationRecord, file: string) {
      hoisted.state.useReal = true;
      try {
        const result = await render(record);
        const dir = process.env.PHASE88F_PDF_DIR;
        if (dir) {
          mkdirSync(dir, { recursive: true });
          writeFileSync(join(dir, file), Buffer.from(result.pdf.output('arraybuffer') as ArrayBuffer));
        }
        return result;
      } finally {
        hoisted.state.useReal = false;
      }
    }

    it.each([
      ['Range 1 (spec section 6)', () => goldenRecord(R1_ONLY()), () => R1_PAGES(), [1, 2, 5, 8, 9], 'golden.pdf'],
      ['20 points, all three ranges', () => goldenRecord(TWENTY_DATA, { recordInputs: THREE_INPUTS }), () => twentyPages(TWENTY_DATA), ALL_PAGE_NUMBERS, 'twenty.pdf'],
    ] as const)('%s: the same text on the same pages; every text element whole but the Model box; nothing clipped or cut', async (_name, record, pages, printed, file) => {
      const result = await renderReal(record(), file);
      expect(result.pdf.getFontList()).toHaveProperty('Sarabun');
      expect(result.pdf.getNumberOfPages()).toBe(printed.length);
      expect(result.missingData).toEqual([]);
      expectPages(pages());

      // Every text element on a printed page drew every line of what it resolved, but the Model box (see JOB_INFO).
      const drawn = drawnByElement();
      const textElements = printed.flatMap((n) => DATA_RECORD.pages![n - 1].elements).filter((el) => el.type === 'text');
      let checked = 0;
      for (const el of textElements) {
        const text = hoisted.state.resolved.get(el.id);
        if (text === undefined) continue; // the empty footers, blank remarks
        if (el.id.endsWith('-job-model')) {
          expect({ id: el.id, drawn: drawn.get(el.id) }).toEqual({ id: el.id, drawn: MODEL_PRINTED });
          continue;
        }
        expect({ id: el.id, drawn: drawn.get(el.id) }).toEqual({ id: el.id, drawn: text });
        checked += 1;
      }
      // Not checked: one empty footer and one Model box per page, and each Raw Data page's blank remark.
      expect(checked).toBe(textElements.length - 2 * printed.length - printed.filter((n) => n >= 2 && n <= 4).length);

      expect(new Set(hoisted.state.fonts)).toEqual(new Set(['Sarabun']));
      expect(hoisted.state.clips).toBe(0);
      expect(hoisted.state.texts.map((t) => t.s).join('')).not.toContain(ELLIPSIS);
      expect(Math.min(...hoisted.state.texts.filter((t) => t.table?.kind === 'record').map((t) => t.size))).toBe(7);
      expect(Math.min(...hoisted.state.texts.filter((t) => t.table === null).map((t) => t.size))).toBe(7);
      for (const t of tableBottoms(DATA_RECORD, [...printed])) {
        expect({ id: t.id, fits: t.bottom <= t.boxBottom && t.boxBottom <= t.nextTop }).toEqual({ id: t.id, fits: true });
      }
    });

    it('the standards table: no cell shrinks below 8 pt (its size), none is clipped', async () => {
      await renderReal(goldenRecord(R1_ONLY()), 'standards.pdf');
      const sizes = hoisted.state.texts.filter((t) => t.table?.kind === 'standards').map((t) => t.size);
      expect(sizes.length).toBeGreaterThan(0);
      expect(Math.min(...sizes)).toBe(8);
      expect(hoisted.state.clips).toBe(0);
    });

    it('"September 30, 2026" prints on one line in every date box', async () => {
      const golden = goldenRecord(R1_ONLY());
      await renderReal(goldenRecord(R1_ONLY(), {
        contextSnapshot: { ...golden.contextSnapshot, item: { ...golden.contextSnapshot.item, calibrationDate: '2026-09-30' } },
        reviewerSignature: { signatureData: PNG, signerName: 'Test Reviewer', signerPosition: 'Quality Officer', signedDate: new Date(2026, 8, 30) },
      }), 'september30.pdf');
      const dateBoxes = [1, 2, 5, 8, 9].flatMap((n) => DATA_RECORD.pages![n - 1].elements)
        .filter((el) => /-job-(cal-date|recorded-date|reviewed-date)$/.test(el.id));
      expect(dateBoxes).toHaveLength(15);
      for (const el of dateBoxes) {
        const lines = hoisted.state.texts.filter((t) => t.el === el.id).map((t) => t.s);
        expect({ id: el.id, lines }).toEqual({ id: el.id, lines: ['September 30, 2026'] });
      }
      expect(layoutTextToLines({ text: 'September 30, 2026', maxWidth: dateBoxes[0].width!, pdf: hoisted.state.metrics, fontSize: 8 })).toHaveLength(1);
    });
  });
});

// -- 5. A Draft --------------------------------------------------------------------

describe('5. a Draft, not reviewed', () => {
  it('boxes ticked: nothing missing; Reviewed By / Date and the signature print nothing', async () => {
    const result = await render(goldenRecord(R1_ONLY(), { status: 'draft', reviewerSignature: undefined }));
    expect(result.pageCount).toBe(5);
    expect(result.missingData).toEqual([]);
    expect(pageTexts(1)).toEqual(FRONT_PAGE(5, false));
    const drawn = drawnByElement();
    for (const n of [1, 2, 5, 8, 9]) {
      expect([drawn.has(`xd-p${n}-job-reviewed-by`), drawn.has(`xd-p${n}-job-reviewed-date`)]).toEqual([false, false]);
    }
    expect(hoisted.state.images).toEqual([0, 1, 2, 3, 4]); // the logo only
  });

  it('the Draft preview of untouched boxes (number inputs still typed strings): exactly INS1-INS8 are missing data', async () => {
    // buildDraftPreview keeps the typed strings and writes no box nobody touched (88F gate, Task 1c).
    const typedOnly = { R1: true, LMAX: '0', LMIN: '0', LD: '0.001', AB: '0', AA: '0', AI: '0' };
    const result = await render(goldenRecord(R1_ONLY(), { status: 'draft', reviewerSignature: undefined, recordInputs: typedOnly }));
    expect(result.missingData.map((m) => m.dataSource)).toEqual(INSPECTION_INPUT_IDS.map((id) => `record.recordInputs.${id}`));
    const drawn = drawnByElement();
    // Without Continue they print nothing; the typed strings print as typed; IND / GLMETH still print (ruling B).
    expect(INSPECTION_INPUT_IDS.map((_, i) => drawn.get(`xd-p1-ins${i + 1}`))).toEqual(Array(8).fill(undefined));
    expect(['lmax', 'lmin', 'ld', 'ab', 'aa', 'ai'].map((id) => drawn.get(`xd-p1-${id}`))).toEqual(['0', '0', '0.001', '0', '0', '0']);
    expect([drawn.get('xd-p1-indicator'), drawn.get('xd-p1-method')]).toEqual(['Digital', 'Direct']);
  });

  it('an unticked inspection box prints "Abnormal"; ticked ANALOG / INDIR print "Analog" / "Indirect"', async () => {
    // Analog: r from the pointer width and the scale spacing, so b and a are typed (0 would divide by 0).
    const analog = committedDirection('R1', { record: { ANALOG: true, INDIR: true, AB: '0.1', AA: '1', AI: '1' } });
    await render(goldenRecord({ R1: analog }, { recordInputs: COMMITTED_INPUTS({ INS5: false, ANALOG: true, INDIR: true }) }));
    const drawn = drawnByElement();
    expect(INSPECTION_INPUT_IDS.map((_, i) => drawn.get(`xd-p1-ins${i + 1}`)))
      .toEqual(['Normal', 'Normal', 'Normal', 'Normal', 'Abnormal', 'Normal', 'Normal', 'Normal']);
    expect([drawn.get('xd-p1-indicator'), drawn.get('xd-p1-method')]).toEqual(['Analog', 'Indirect']);
  });
});

// -- 6. SPEC ticked, gauge-length sets 0 -------------------------------------------

describe('6. specimen-defined gauge length', () => {
  it('the readings grid prints the typed zeros; the error grid "-" in every cell; GLT "Specimen-defined"', async () => {
    const zeros = { LE1: '0', G1A: '0', G1B: '0', G1C: '0' };
    const spec = committedDirection('R1', { record: { SPEC: true }, direction: zeros });
    const result = await render(goldenRecord({ R1: spec }, { recordInputs: COMMITTED_INPUTS({ SPEC: true }) }));
    expect(result.pageCount).toBe(5);
    expect(result.missingData).toEqual([]);
    const v: RangeValues = {
      ...withClassification(R1_VALUES, spec),
      glType: 'Specimen-defined',
      readings: [['1', '0', '0', '0', '0'], ['2', '0', '0', '0', '0'], ['3', '0', '0', '0', '0']],
      errors: [1, 2, 3].map((set) => [String(set), ...Array(8).fill('-')]),
    };
    expect(pageTexts(2)).toEqual(RAW_PAGE(2, 5, spec, v));
    expect(pageTexts(3)).toEqual(REL_PAGE(3, 5, spec, v));
    const drawn = drawnByElement();
    expect(drawn.get('xd-p2-gl-type')).toBe('Specimen-defined');
    for (const set of [1, 2, 3]) {
      expect([1, 2, 3, 4, 5, 6, 7, 8].map((c) => drawn.get(`xd-p5-gl-error-r${set}c${c}`))).toEqual(Array(8).fill('-'));
    }
  });
});

// -- 7. The template and the run ---------------------------------------------------

type Store = Map<string, { data: Record<string, any>; version: number }>;
const fake = firestoreMock as any;
const store = () => fake.store as Store;
const setDocSpy = () => fake.setDoc as ReturnType<typeof vi.fn>;

/** A4 landscape in jsPDF points. */
const PAGE = { width: 841.89, height: 595.28 };

describe('7a. the template', () => {
  it('name, scope, A4 landscape, 13 pages with their rules; page 1 always', () => {
    const t = DATA_RECORD;
    expect(t.name).toBe(EXTENSOMETER_DATA_RECORD_TEMPLATE_NAME);
    expect(t.name).toBe('Extensometer ISO 9513 Data Record');
    expect(t.description).toBe(
      "Extensometer ISO 9513 Data Record: the Excel RawData, RelErr and UncBudget sheets, for 'Extensometer ISO 9513'. " +
        'Created by script (Phase 88F).',
    );
    expect([t.scope, t.pageSize, t.orientation]).toEqual(['calibrationDataRecords', 'A4', 'landscape']);
    expect(t.pages!.map((p) => [p.id, p.pageNumber, p.pageSize, p.orientation])).toEqual(
      ALL_PAGE_NUMBERS.map((n) => [`xd-page-${n}`, n, 'A4', 'landscape']),
    );
    const performed = (directionId: string) => ({ directionId, when: 'performed' });
    expect(t.pages!.map((p) => p.directionRule)).toEqual([
      undefined,
      performed('R1'), performed('R2'), performed('R3'),
      performed('R1'), performed('R2'), performed('R3'),
      performed('R1'), performed('R1'), performed('R2'), performed('R2'), performed('R3'), performed('R3'),
    ]);
    expect(allElements(t).filter((el) => el.directionRule)).toEqual([]);
    expect(t.elements).toEqual(t.pages![0].elements);
  });

  it('the tables: page, range, recorder template, columns, widths, header rows, number formats', () => {
    const tables = allElements(DATA_RECORD).filter((el) => el.type === 'record-table') as RecordTableElement[];
    const plan: Array<[string, string, typeof RAW_DATA_TABLE, number]> = [
      ['xd-p2-table', 'R1', RAW_DATA_TABLE, 154], ['xd-p3-table', 'R2', RAW_DATA_TABLE, 154], ['xd-p4-table', 'R3', RAW_DATA_TABLE, 154],
      ['xd-p5-table', 'R1', REL_ERR_TABLE, 154], ['xd-p6-table', 'R2', REL_ERR_TABLE, 154], ['xd-p7-table', 'R3', REL_ERR_TABLE, 154],
      ['xd-p8-table', 'R1', UNC_BUDGET_TABLE_1, 84], ['xd-p9-table', 'R1', UNC_BUDGET_TABLE_2, 84],
      ['xd-p10-table', 'R2', UNC_BUDGET_TABLE_1, 84], ['xd-p11-table', 'R2', UNC_BUDGET_TABLE_2, 84],
      ['xd-p12-table', 'R3', UNC_BUDGET_TABLE_1, 84], ['xd-p13-table', 'R3', UNC_BUDGET_TABLE_2, 84],
    ];
    expect(tables.map((el) => el.id)).toEqual(plan.map(([id]) => id));
    tables.forEach((el, i) => {
      const [id, range, table, y] = plan[i];
      expect([el.id, el.directionId, el.recorderTemplateId, el.sections, el.columns, el.headerRows, el.columnNumberFormat])
        .toEqual([id, range, 'extensometer-iso-9513', ['M'], table.columns, table.headerRows, table.columnNumberFormat]);
      expect(el.columnWidthMode).toBe('custom');
      expect(el.columnWidthPercents).toEqual(Object.fromEntries(table.columns.map((key, c) => [key, table.percents[c]])));
      expect([el.x, el.y, el.width, el.height, el.fontSize, el.headerFontSize, el.overflowMode, el.maxWrapLines, el.borderWidth])
        .toEqual([20, y, 802, 400, 7, 7, 'wrap', 2, 0.5]);
    });
    for (const table of DATA_RECORD_TABLES) {
      expect(table.percents).toHaveLength(table.columns.length);
      expect(table.percents.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 10);
    }
  });

  it('the columns and number formats as the prompt lists them; all 25 UNC columns over the two budget tables', () => {
    const f = (format: object, keys: string[]) => Object.fromEntries(keys.map((key) => [key, format]));
    expect(RAW_DATA_TABLE.columns).toEqual(['M_NOM', 'M_STD', 'M_LI1', 'M_LT1', 'M_LI2', 'M_LT2', 'M_LI3', 'M_LT3']);
    expect(RAW_DATA_TABLE.columnNumberFormat).toEqual({}); // ruling F2: as typed
    expect(REL_ERR_TABLE.columns).toEqual([
      'M_NOM', 'M_LT1', 'M_LI1', 'M_Q1', 'M_LT2', 'M_LI2', 'M_Q2', 'M_LT3', 'M_LI3', 'M_Q3', 'M_QAVG', 'M_DQ', 'M_QBP', 'M_ARES', 'M_CPT',
    ]);
    expect(REL_ERR_TABLE.columnNumberFormat).toEqual({
      M_NOM: { decimals: 3 },
      ...f({ decimals: 5 }, ['M_LT1', 'M_LI1', 'M_LT2', 'M_LI2', 'M_LT3', 'M_LI3']),
      ...f({ decimals: 3 }, ['M_Q1', 'M_Q2', 'M_Q3', 'M_QAVG', 'M_DQ', 'M_QBP']),
      M_ARES: { decimals: 0, mode: 'significant2' },
    });
    const PROMPT_UNC = [
      'M_NOM', 'M_X', 'M_STD', 'M_Q1', 'M_Q2', 'M_Q3', 'M_QAVG', 'M_UB', 'M_UCAL', 'M_UA', 'M_UBS', 'M_UD', 'M_URS', 'M_USTDC', 'M_ARES',
      'M_UR', 'M_UAL', 'M_UL', 'M_UQ', 'M_NU', 'M_K', 'M_UP', 'M_UUM', 'M_REPU', 'M_CPT',
    ];
    // Page 1 of 2 + page 2 of 2 without its repeated Nominal = the prompt's 25, in the prompt's order.
    expect([...UNC_BUDGET_TABLE_1.columns, ...UNC_BUDGET_TABLE_2.columns.slice(1)]).toEqual(PROMPT_UNC);
    expect(UNC_BUDGET_TABLE_2.columns[0]).toBe('M_NOM');
    const SCI = { decimals: 3, scientific: true };
    expect({ ...UNC_BUDGET_TABLE_1.columnNumberFormat, ...UNC_BUDGET_TABLE_2.columnNumberFormat }).toEqual({
      M_NOM: { decimals: 3 },
      M_X: { decimals: 5 },
      ...f({ decimals: 3 }, ['M_Q1', 'M_Q2', 'M_Q3', 'M_QAVG']),
      ...f(SCI, ['M_UB', 'M_UCAL', 'M_UA', 'M_UBS', 'M_UD', 'M_URS', 'M_USTDC', 'M_UR', 'M_UAL', 'M_UL', 'M_UQ']),
      M_ARES: { decimals: 0, mode: 'significant2' },
      M_NU: { decimals: 0 },
      M_K: { decimals: 2 },
      M_UP: { decimals: 5 },
      M_UUM: { decimals: 2 },
      M_REPU: { decimals: 0, mode: 'significant2' },
    });
    // The header labels as the prompt writes them (no Greek, no combining characters).
    const labels = [UNC_BUDGET_TABLE_1, UNC_BUDGET_TABLE_2].flatMap((t) => t.headerRows[0].cells.map((c) => c.text));
    expect([...labels.slice(0, 14), ...labels.slice(15)]).toEqual([
      'Nominal', 'Mean lt', 'Standard', 'q1', 'q2', 'q3', 'q mean', 'u_b', 'u_cal', 'u_A', 'u_B', 'u_D', 'u_r,std', 'u_std',
      'ares', 'u_r', 'u_al', 'u_L', 'u_q', 'v_eff', 'k', 'U', 'U', 'Report U', 'Point class',
    ]);
    expect(JSON.stringify(DATA_RECORD)).not.toContain('{DIR_UNIT}');
    expect(JSON.stringify(DATA_RECORD)).not.toContain(NU);
  });

  it('the run temperatures lie inside their UUC-Run-n li column: Start over it, End directly under the table box', () => {
    for (const n of [2, 3, 4]) {
      const elements = DATA_RECORD.pages![n - 1].elements;
      const table = elements.find((el) => el.type === 'record-table') as RecordTableElement;
      const widths = declaredRecordTableColumnWidths(table.columns!, table.width!, table.columnWidthMode, table.columnWidthPercents)!;
      const xs = widths.map((_, i) => table.x + widths.slice(0, i).reduce((a, b) => a + b, 0));
      for (const kind of ['start', 'end']) {
        [1, 2, 3].forEach((run) => {
          const el = elements.find((e) => e.id === `xd-p${n}-${kind}-temp-${run}`)!;
          const column = [2, 4, 6][run - 1];
          expect(RAW_HEADER[column]).toBe(`UUC-Run-${run} li`);
          expect({ id: el.id, x: el.x, end: el.x + el.width!, align: el.align })
            .toEqual({ id: el.id, x: xs[column], end: xs[column] + widths[column] - 4, align: 'right' });
        });
      }
      expect(elements.find((e) => e.id === `xd-p${n}-start-temp-1`)!.y + 11).toBeLessThanOrEqual(table.y);
      expect(elements.find((e) => e.id === `xd-p${n}-end-temp-1`)!.y).toBe(table.y + table.height! + 1);
    }
  });

  it('on every page, no two boxes overlap and every box lies inside the landscape A4 page; the body ends at y 580', () => {
    for (const page of DATA_RECORD.pages!) {
      const boxes = page.elements
        .filter((el) => el.type !== 'line')
        .map((el) => ({ id: el.id, x0: el.x, y0: el.y, x1: el.x + (el.width ?? 0), y1: el.y + (el.height ?? 0) }));
      for (const b of boxes) {
        expect([b.id, b.x0 >= 0 && b.y0 >= 0 && b.x1 <= PAGE.width && b.y1 <= PAGE.height && b.x1 > b.x0 && b.y1 > b.y0]).toEqual([b.id, true]);
        if (!b.id.endsWith('-footer')) expect([b.id, b.y1 <= 580]).toEqual([b.id, true]);
      }
      for (const [i, a] of boxes.entries()) {
        for (const b of boxes.slice(i + 1)) {
          const overlap = a.x0 < b.x1 - 1e-9 && b.x0 < a.x1 - 1e-9 && a.y0 < b.y1 - 1e-9 && b.y0 < a.y1 - 1e-9;
          expect([a.id, b.id, overlap]).toEqual([a.id, b.id, false]);
        }
      }
      for (const el of page.elements.filter((e) => e.type === 'line')) {
        expect([el.id, Math.max(el.y1!, el.y2!) <= 580]).toEqual([el.id, true]);
      }
    }
  });

  it('element ids `xd-p<page>-` and page ids are unique; only the listed element types; every font Sarabun', () => {
    const els = allElements(DATA_RECORD);
    const ids = els.map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const page of DATA_RECORD.pages!) {
      expect(page.elements.every((el) => el.id.startsWith(`xd-p${page.pageNumber}-`))).toBe(true);
    }
    expect([...new Set(els.map((el) => el.type))].sort()).toEqual(['image', 'line', 'record-table', 'standards-table', 'text']);
    for (const el of els.filter((e) => e.type === 'text')) expect([el.id, el.font]).toEqual([el.id, 'Sarabun']);
    for (const el of els.filter((e) => e.type === 'record-table')) {
      expect([el.headerStyle?.font, el.cellStyle?.font, el.sectionHeaderStyle?.font]).toEqual(['Sarabun', 'Sarabun', 'Sarabun']);
    }
    expect(els.filter((e) => e.type === 'standards-table').map((el) => [el.id, el.font, el.fontSize, el.columnsLayout, el.dueDateFormat]))
      .toEqual([['xd-p1-standards', 'Sarabun', 8, 'dataRecord', 'MMMM D, YYYY']]);
  });

  it('the job-info frame (67H) on every page; dates "MMMM D, YYYY"; the footer empty', () => {
    expect(JOB_INFO_COLUMNS.reduce((sum, c) => sum + c.width, 0)).toBe(802 - 78);
    const els = allElements(DATA_RECORD);
    for (const page of DATA_RECORD.pages!) {
      const p = `xd-p${page.pageNumber}`;
      expect(page.elements.filter((el) => /-job-[a-z-]+$/.test(el.id) && !el.id.endsWith('-label'))).toHaveLength(12);
      const signature = page.elements.find((el) => el.id === `${p}-reviewer-signature`)!;
      expect([signature.x, signature.y, signature.width, signature.height]).toEqual([748, 36, 74, 30]);
    }
    const values = els.filter((el) => el.type === 'text' && el.dataSource?.key && !el.booleanText);
    for (const el of values) expect([el.id, el.dateFormat]).toEqual([el.id, 'MMMM D, YYYY']);
    expect(values.filter((el) => (RECORD_DATE_KEYS as readonly string[]).includes(el.dataSource!.key))).toHaveLength(39);
    expect(els.filter((el) => el.id.endsWith('-footer')).map((el) => [el.staticText, el.fontSize, el.align])).toEqual(Array(13).fill(['', 8, 'right']));
    for (const key of ['company.logo', 'company.address', 'company.phone', 'company.website', 'page.counter', 'record.reviewerSignature']) {
      expect([key, els.filter((el) => el.dataSource?.key === key).length]).toEqual([key, 13]);
    }
  });

  it('INS1-INS8 print Normal / Abnormal with the recorder template labels, read when the script runs; Thai never typed', () => {
    const page1 = DATA_RECORD.pages![0].elements;
    for (let i = 1; i <= 8; i++) {
      const el = page1.find((e) => e.id === `xd-p1-ins${i}`)!;
      expect([el.dataSource?.key, el.booleanText]).toEqual([`record.recordInputs.INS${i}`, { true: 'Normal', false: 'Abnormal' }]);
      const text = page1.find((e) => e.id === `xd-p1-ins${i}-text`)!;
      expect(text.staticText).toBe(INSPECTION[i - 1]);
      expect(text.height).toBe(i === 6 ? 26 : 13);
    }
    expect(inspectionTexts(TEMPLATE)).toEqual(INSPECTION);
    // Measured: INS6 needs two lines at 8 pt in its 696 pt, the others one (the lists in the script).
    const metrics = hoisted.state.metrics;
    metrics.setFont('Sarabun', 'normal');
    metrics.setFontSize(8);
    const width = page1.find((e) => e.id === 'xd-p1-ins1-text')!.width!;
    expect(width).toBe(696);
    expect(INSPECTION.map((text) => layoutTextToLines({ text, maxWidth: width, pdf: metrics, fontSize: 8 }).length)).toEqual([1, 1, 1, 1, 1, 2, 1, 1]);
    expect(2 * computeSafeLineHeight({ fontSize: 8, text: INSPECTION[5] })).toBeLessThanOrEqual(26);
    // Another label prints; a missing INS id throws, naming it.
    const relabelled = TEMPLATE.recordInputs!.map((input) => (input.id === 'INS2' ? { ...input, label: 'Arms straight.' } : input));
    expect(buildExtensometerDataRecordPdfTemplate({ ...EXT, recordInputs: relabelled }).pages![0].elements
      .find((e) => e.id === 'xd-p1-ins2-text')!.staticText).toBe('Arms straight.');
    expect(() => buildExtensometerDataRecordPdfTemplate({ ...EXT, recordInputs: TEMPLATE.recordInputs!.filter((x) => x.id !== 'INS7') }))
      .toThrow(/no record input INS7 /);
    const scriptSource = readFileSync(resolve(__dirname, '../../../scripts/createExtensometerDataRecordPdfTemplate.ts'), 'utf8');
    expect([...scriptSource].some((c) => c.charCodeAt(0) >= 0x0e00 && c.charCodeAt(0) <= 0x0e7f)).toBe(false);
    const code = scriptSource.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    expect([...code].filter((c) => c.charCodeAt(0) > 0x7f)).toEqual([]);
    expect(scriptSource.includes('\r')).toBe(false);
  });

  it('the blocks name their page\'s range (page 1: Range 1); only the listed data keys', () => {
    for (const page of DATA_RECORD.pages!) {
      const range = page.directionRule?.directionId ?? 'R1';
      for (const el of page.elements.filter((e) => e.certificateText)) {
        expect([el.id, el.certificateText.directionId, el.staticText, el.dataSource]).toEqual([el.id, range, undefined, undefined]);
        expect(REQUIRED_BLOCK_IDS).toContain(el.certificateText.blockId);
      }
    }
    const printedBlocks = new Set(allElements(DATA_RECORD).filter((e) => e.certificateText).map((e) => e.certificateText.blockId));
    expect([...REQUIRED_BLOCK_IDS].filter((id) => !printedBlocks.has(id))).toEqual([]);
    expect(REQUIRED_BLOCK_IDS).toHaveLength(38);
    const keys = [...new Set(allElements(DATA_RECORD).flatMap((el) => (el.dataSource?.key ? [el.dataSource.key] : [])))].sort();
    const inputs = (range: string) => ['LEU', 'RU', 'LE1', 'G1A', 'G1B', 'G1C', 'LE2', 'G2A', 'G2B', 'G2C', 'LE3', 'G3A', 'G3B', 'G3C']
      .map((id) => `record.directions.${range}.inputs.${id}`);
    expect(keys).toEqual([
      'company.address', 'company.logo', 'company.phone', 'company.website', 'page.counter',
      'record.contextSnapshot.item.accessories', 'record.contextSnapshot.item.assetTag',
      'record.contextSnapshot.item.calibrationDate', 'record.contextSnapshot.item.manufacturer',
      'record.contextSnapshot.item.model', 'record.contextSnapshot.item.name', 'record.contextSnapshot.item.serialNumber',
      'record.contextSnapshot.job.assignedStaffName', 'record.contextSnapshot.job.jobId',
      ...['R1', 'R2', 'R3'].flatMap((range) => [...inputs(range), `record.directions.${range}.remark`]),
      ...['AA', 'AB', 'AI', 'INS1', 'INS2', 'INS3', 'INS4', 'INS5', 'INS6', 'INS7', 'INS8', 'LD', 'LMAX', 'LMIN']
        .map((id) => `record.recordInputs.${id}`),
      'record.reviewerSignature', 'record.reviewerSignature.signedDate', 'record.reviewerSignature.signerName',
    ].sort());
  });

  it('the static texts: ISO 9513 Table 2 (as 88E), the grids\' headers, the resolution labels', () => {
    expect([
      'Class', ...STATIC_TEXT.classHeader.flat(), ...STATIC_TEXT.classRows.flat(),
    ]).toEqual(CLASS_TABLE);
    expect(STATIC_TEXT.readingsHeader).toEqual(['Set', 'Le nominal (mm)', "L'e reading 1 (mm)", "L'e reading 2 (mm)", "L'e reading 3 (mm)"]);
    expect(STATIC_TEXT.errorHeader).toEqual(ERROR_HEADER);
    expect(STATIC_TEXT.resolution.map(([label, id]) => `${label} = ${id}`)).toEqual([
      'Digital: l_max,obs (10 s) (mm) = LMAX', 'l_min,obs (10 s) (mm) = LMIN', 'Last digit (if max = min) (mm) = LD',
      'Analog: b pointer width (mm) = AB', 'a scale spacing (mm) = AA', `i (${MICRO}m/div) = AI`,
    ]);
  });

  it('wrong directions throw, naming what was found', () => {
    const dir = (id: string, label: string) => ({ id, label, enabledBy: id });
    for (const directions of [undefined, [dir('R1', 'Range 1')], [dir('R1', 'Range 1'), dir('R3', 'Range 3'), dir('R2', 'Range 2')]]) {
      expect(() => buildExtensometerDataRecordPdfTemplate({ ...EXT, directions } as any)).toThrow(/exactly three directions with the ids R1, R2, R3/);
    }
  });

  describe('read back through pdfTemplateService', () => {
    beforeEach(() => {
      store().clear();
      setDocSpy().mockClear();
    });

    it('createTemplate -> getTemplate keeps every page, element, rule, table setting and font', async () => {
      const id = await pdfTemplateService.createTemplate(DATA_RECORD);
      const read = (await pdfTemplateService.getTemplate(id))!;
      expect([read.name, read.scope, read.orientation]).toEqual([EXTENSOMETER_DATA_RECORD_TEMPLATE_NAME, 'calibrationDataRecords', 'landscape']);
      expect(read.pages!.map((p) => [p.orientation, p.directionRule])).toEqual(DATA_RECORD.pages!.map((p) => [p.orientation, p.directionRule]));
      const readEls = allElements(read);
      const builtEls = allElements(DATA_RECORD);
      expect(readEls.map((el) => el.id)).toEqual(builtEls.map((el) => el.id));
      const kept = (el: PdfElement) => [
        el.id, el.x, el.y, el.width, el.height, el.font, el.fontSize, el.bold, el.align, el.verticalAlign, el.staticText, el.dataSource,
        el.dateFormat, el.directionId, el.recorderTemplateId, el.columns, el.headerRows, el.columnWidthMode, el.columnWidthPercents,
        el.columnNumberFormat, el.certificateText, el.booleanText, el.columnsLayout, el.dueDateFormat,
      ];
      for (const [i, el] of builtEls.entries()) expect(kept(readEls[i])).toEqual(kept(el));
    });

    it("the script's document equals createTemplate's, key for key; createdAt/updatedAt are admin Timestamps", async () => {
      await pdfTemplateService.createTemplate(DATA_RECORD);
      expect(setDocSpy()).toHaveBeenCalledTimes(1);
      const service = setDocSpy().mock.calls[0][1] as Record<string, any>;
      const script = buildPdfTemplateDocument(DATA_RECORD);
      expect(Object.keys(script).sort()).toEqual(Object.keys(service).sort());
      const { createdAt: sc, updatedAt: su, ...scriptRest } = script;
      const { createdAt: _vc, updatedAt: _vu, ...serviceRest } = service;
      expect(scriptRest).toStrictEqual(serviceRest);
      expect(sc).toBeInstanceOf(AdminTimestamp);
      expect(su).toBeInstanceOf(AdminTimestamp);
    });
  });
});

describe('7b. createExtensometerDataRecordPdfTemplate (the run)', () => {
  let writes: Array<{ collection: string; id: string; data: Record<string, any> }> = [];

  function adminDb(): ScriptDb {
    return {
      collection: (name) => ({
        where: (field, op, value) => ({
          get: async () => fake.getDocs(fake.query(fake.collection(fake.db, name), fake.where(field, op, value))),
        }),
        doc: () => {
          const ref = fake.doc(fake.collection(fake.db, name));
          return {
            id: ref.id,
            set: async (data: Record<string, any>) => {
              writes.push({ collection: name, id: ref.id, data });
              store().set(ref.path, { data, version: 0 });
            },
          };
        },
      }),
    };
  }
  const seed = (path: string, data: Record<string, any>) => store().set(path, { data, version: 0 });
  const snapshot = () => JSON.stringify([...store().entries()].sort(([a], [b]) => a.localeCompare(b)));
  /** "Extensometer ISO 9513" as the owner imports it from the 88F fixture: a draft. */
  const EXT_DOC = {
    name: EXT.name,
    status: 'draft',
    version: 0,
    directions: TEMPLATE.directions,
    recordInputs: TEMPLATE.recordInputs,
    sections: TEMPLATE.sections,
    reportBlocks: TEMPLATE.reportBlocks,
  };
  const elementCount = allElements(DATA_RECORD).length;

  beforeEach(() => {
    store().clear();
    writes = [];
    seed(`recorderTemplates/${EXT.id}`, EXT_DOC);
    seed('recorderTemplates/force', { name: 'Force ISO 7500-1 Rev.3', status: 'published', version: 1 });
    seed('pdf_templates/existing', { name: 'Extensometer ISO 9513 Certificate', scope: 'calibrationRecords' });
  });

  const run = (apply: boolean, name = EXT.name) =>
    createExtensometerDataRecordPdfTemplate(adminDb(), { recorderTemplateName: name, apply });

  it('report only by default: the ranges, the 13 pages with their rules and element counts, and nothing written', async () => {
    const before = snapshot();
    const outcome = await run(false);
    expect(outcome.kind).toBe('report');
    const when = (n: number) => `only when Range ${n} (R${n}) was performed`;
    expect(outcome.lines).toEqual([
      'Recorder template: Extensometer ISO 9513 (id extensometer-iso-9513)',
      'Ranges:            R1, R2, R3',
      'PDF template:      Extensometer ISO 9513 Data Record (scope calibrationDataRecords, A4 landscape)',
      'Pages:             13',
      `Elements:          ${elementCount}`,
      ...DATA_RECORD.pages!.map((p, i) => `  page ${i + 1}: ${p.elements.length} elements, ${[
        'always - Raw Data: preliminary inspection, condition, system information, resolution, usage standard reference',
        ...[1, 2, 3].map((n) => `${when(n)} - Raw Data (Range ${n})`),
        ...[1, 2, 3].map((n) => `${when(n)} - Relative Error (Range ${n}), gauge-length error, ISO 9513 Table 2`),
        ...[1, 2, 3].flatMap((n) => [1, 2].map((part) => `${when(n)} - Uncertainty Budget (Range ${n}, ${part} of 2)`)),
      ][i]}`),
      'Report only - nothing written. Add --apply to write.',
    ]);
    expect(PAGE_DESCRIPTIONS).toHaveLength(13);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('--apply writes ONE document, to pdf_templates, and reports its id; nothing else changes', async () => {
    const outcome = await run(true);
    expect(outcome.kind).toBe('written');
    expect(writes).toHaveLength(1);
    expect([writes[0].collection, writes[0].data.name, writes[0].data.scope, writes[0].data.orientation])
      .toEqual(['pdf_templates', 'Extensometer ISO 9513 Data Record', 'calibrationDataRecords', 'landscape']);
    expect(writes[0].data.pages).toHaveLength(13);
    expect(writes[0].data.pages[1].directionRule).toEqual({ directionId: 'R1', when: 'performed' });
    expect(outcome.lines).toContain(`Written: pdf_templates/${writes[0].id}`);
    expect(store().get('pdf_templates/existing')!.data).toEqual({ name: 'Extensometer ISO 9513 Certificate', scope: 'calibrationRecords' });
    expect(store().get(`recorderTemplates/${EXT.id}`)!.data).toEqual(EXT_DOC);
  });

  it('a second --apply stops on the name it just wrote', async () => {
    await run(true);
    const again = await run(true);
    expect(again.kind).toBe('stopped');
    expect(again.lines.join('\n')).toContain('already exists');
    expect(writes).toHaveLength(1);
  });

  it.each([
    ['no recorder template has the name', 'Extensometer', /0 match/],
    ['two recorder templates have the name', 'Extensometer ISO 9513', /2 match/],
    ['the recorder template has no R1 / R2 / R3', 'Force ISO 7500-1 Rev.3', /exactly three directions/],
  ])('stops, writes nothing: %s', async (name, given, message) => {
    if (name.startsWith('two')) seed('recorderTemplates/extCopy', { ...EXT_DOC, status: 'published', version: 1 });
    const before = snapshot();
    const outcome = await run(true, given);
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines.join('\n')).toMatch(message);
    expect(outcome.lines[outcome.lines.length - 1]).toBe('STOPPED - nothing written.');
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it.each([
    ['a gauge-length block (GQX2)', { reportBlocks: TEMPLATE.reportBlocks!.filter((b) => b.id !== 'GQX2') }, ['  - text blocks missing: GQX2']],
    ['the ruling-B block GLMETH', { reportBlocks: TEMPLATE.reportBlocks!.filter((b) => b.id !== 'GLMETH') }, ['  - text blocks missing: GLMETH']],
    [
      'a table column (M_USTDC)',
      { sections: TEMPLATE.sections.map((s) => ({ ...s, columns: s.columns.filter((c) => c.id !== 'USTDC') })) },
      ['  - columns missing: M_USTDC'],
    ],
    [
      'the 88E certificate template (its 7 blocks only)',
      { reportBlocks: TEMPLATE.reportBlocks!.slice(0, 7) },
      [`  - text blocks missing: ${REQUIRED_BLOCK_IDS.slice(5).join(', ')}`],
    ],
  ] as const)('stops, writes nothing: %s is missing, naming it', async (_name, change, missingLines) => {
    seed(`recorderTemplates/${EXT.id}`, { ...EXT_DOC, ...change });
    const before = snapshot();
    const outcome = await run(true);
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines).toEqual([
      "Recorder template 'Extensometer ISO 9513' does not hold everything this data record prints:",
      ...missingLines,
      'Import the recorder template "Extensometer ISO 9513" from the 88F data-record fixture first (export EXTENSOMETER_DATA_RECORD_TEMPLATE).',
      'STOPPED - nothing written.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('stops, writes nothing: a record input (INS4) is missing, naming it', async () => {
    seed(`recorderTemplates/${EXT.id}`, { ...EXT_DOC, recordInputs: TEMPLATE.recordInputs!.filter((input) => input.id !== 'INS4') });
    const before = snapshot();
    const outcome = await run(true);
    expect(outcome.lines).toEqual([
      "Recorder template 'Extensometer ISO 9513' has no record input INS4 (the eight preliminary-inspection boxes INS1-INS8 are needed).",
      'STOPPED - nothing written.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('missingFromRecorderTemplate: the 88F fixture holds everything; nothing = the 38 blocks and the 33 columns', () => {
    expect(missingFromRecorderTemplate({ sections: TEMPLATE.sections, reportBlocks: TEMPLATE.reportBlocks })).toEqual({ blocks: [], columns: [] });
    const none = missingFromRecorderTemplate({});
    expect(none.blocks).toEqual([...REQUIRED_BLOCK_IDS]);
    expect(none.blocks.slice(0, 5)).toEqual(['DIRN', 'GLT', 'CLS', 'COND', 'TYPE']);
    expect(none.columns).toEqual([...new Set(DATA_RECORD_TABLES.flatMap((t) => t.columns))]);
    expect(none.columns).toHaveLength(33);
  });

  it('parses the documented command line; --apply is off unless given', () => {
    const name = 'Extensometer ISO 9513';
    expect(parseArgs(['--recorder-template', name])).toEqual({ recorderTemplateName: name, apply: false });
    expect(parseArgs(['--recorder-template', name, '--apply'])).toEqual({ recorderTemplateName: name, apply: true });
    expect(parseArgs([])).toHaveProperty('error');
    expect(parseArgs(['--recorder-template', '--apply'])).toHaveProperty('error');
    expect(USAGE).toBe('Usage: npm.cmd run create:extensometer-data-record -- --recorder-template "<exact name>" [--apply]');
  });
});
