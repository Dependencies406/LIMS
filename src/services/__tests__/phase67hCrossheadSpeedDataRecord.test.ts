/**
 * phase67hCrossheadSpeedDataRecord.test.ts
 *
 * Phase 67H: scripts/createCrossheadSpeedDataRecordPdfTemplate.ts writes the
 * Crosshead Speed data-record PDF template ("Crosshead Speed ASTM E2658 Data
 * Record", 7 pages, A4 landscape, laid out as the Excel Raw Data, Relative
 * Error and Uncertainty Budget sheets). Written before the script, as the
 * gate. Proven here with fakes, no real Firestore:
 *   1. printed with the SCS-CAL-26040 speed record on "Crosshead Speed ASTM
 *      E2658" (CROSSHEAD_SPEED_CERT_TEMPLATE; spec section 8 inputs on
 *      CAL-DMN-001, stopwatch CAL-ELC-001 picked and frozen, both directions,
 *      r 0.01 mm/min, rounds 1-12 = 26.4 C, blank remark, INS1-6 ticked,
 *      Reviewed with a signature, Job Staff set), every page's text equals the
 *      list written below — the planner's numbers (PHASE_67H_PROMPT Task 3,
 *      from spec sections 3 and 5) and the Excel's labels and static text —
 *      changed ONLY by the deliberate differences listed below (1b asserts
 *      each);
 *   2. one direction -> 4 pages; varied run temperatures over / under their
 *      own run's columns; a typed free remark; a Draft preview;
 *   3. 20 calibration points per direction still print on their own pages;
 *   4. the REAL jsPDF with the REAL Sarabun prints the same text, nothing
 *      clipped, the standards table never below 8 pt, "September 30, 2026" on
 *      one line in every date box;
 *   5. the template's shape, the read-back through pdfTemplateService and the
 *      script's document = createTemplate's, key for key;
 *   6. the run: report only, --apply writes one document, and the refusals.
 *
 * The harness is phase65bCrossheadDataRecordPdfTemplate.test.ts's (a fake
 * jsPDF recording every text() call with its page and position and measuring
 * every text with a REAL jsPDF holding the real Sarabun; spies marking which
 * element or table is drawing) and the record is
 * phase67gCrossheadSpeedCertificate.test.ts's (STANDARDS, PICKED, SPEC_INPUTS,
 * the stopwatch snapshot), copied, as test files export nothing:
 *   - a text element's wrapped lines are joined back into one string, so a
 *     clipped text comes back shorter;
 *   - a record-table cell's lines are joined with "\n": a header label wider
 *     than its 7 pt column breaks at a space;
 *   - a standards-table cell's lines are joined with " " (it wraps at spaces).
 *
 * Deliberate differences from the Excel (owner decisions 2026-11-03; 1b
 * asserts each, and anything else that differs fails test 1):
 *   - the Displacement data-record frame (65B) replaces the Excel's three-block
 *     sheet header (Job Info / UUC Info / Reference Standard Info and the Timing
 *     Device block): company header from Company settings, "Page x of y", the
 *     job-info rows with Cal. Date on every page, the Reviewer's signature
 *     image, an empty footer; the stopwatch and the DMN are in the page-1
 *     standards table;
 *   - Raw Data: the Standard column is added; the run temperatures sit in a
 *     Start Temp. row over Ini. Pos. 1-3 and an End Temp. row under End. Pos.
 *     1-3 (the Excel: a Round 1-3 block); no %RH; the "Machine Resolution"
 *     line; the direction's free Remark; positions and times as typed;
 *   - Relative Error: the Excel's single signed-MAX "Relative Error" is
 *     replaced by Largest |Error| and Relative Repeatability; "Resolution / %
 *     of Reading" becomes "Relative Resolution / %"; the Excel's Classify
 *     column is not printed; the class table is ASTM E2658 Table 1 A-F in %;
 *     the Reference line is added;
 *   - Uncertainty Budget: spec section 5 columns, all in %; u_temp-D, u_temp-t
 *     and u_rep dropped; u_bias-D, u_bias-t and CMC added; u_res-D named
 *     u_res-S; u_sd with the 3, u_cal-D k=2, k from v_eff truncated, Report U
 *     = max(U, CMC) rounded up to 2 significant figures; "Uncetainty" ->
 *     "Uncertainty"; "v_eff" for the Greek nu.
 *
 * Visual check: with PHASE67H_PDF_DIR set, test 4 also writes the golden and
 * the 20-point PDFs (real jsPDF, real Sarabun) into that folder. Unset, it
 * writes nothing.
 *
 * `vitest.config` includes only `src/**`, so this test sits next to the 65B
 * test. firebase/firestore mock as there.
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
import { layoutTextToLines } from '../pdfTextLayoutService';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap, type RecordStandardEnv } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, recordCheckboxIds } from '../recorderTemplateValidation';
import { RECORD_DATE_KEYS } from '../pdfDataResolver';
import { declaredRecordTableColumnWidths } from '../pdf-renderers/renderRecordTable';
import { CROSSHEAD_SPEED_RECORD_INPUTS, CROSSHEAD_SPEED_TEMPLATE } from './fixtures/crossheadE2658Template';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';
import {
  CROSSHEAD_SPEED_DATA_RECORD_TEMPLATE_NAME,
  DATA_RECORD_TABLES,
  JOB_INFO_COLUMNS,
  RAW_DATA_TABLE,
  REL_ERR_TABLE,
  REQUIRED_BLOCK_IDS,
  STATIC_TEXT,
  UNC_BUDGET_TABLE,
  USAGE,
  buildCrossheadSpeedDataRecordPdfTemplate,
  buildPdfTemplateDocument,
  createCrossheadSpeedDataRecordPdfTemplate,
  inspectionTexts,
  missingFromRecorderTemplate,
  parseArgs,
  type ScriptDb,
} from '../../../scripts/createCrossheadSpeedDataRecordPdfTemplate';
import type { PdfElement, PdfTemplate, RecordTableElement } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecordDirectionData, RecordRow, RoundEnvironment } from '../../types';

// -- The characters (String.fromCharCode, so no editor can change them) ------

const ch = (code: number) => String.fromCharCode(code);
const DEGREE = ch(0x00b0); // degree
const PLUS_MINUS = ch(0x00b1); // plus-minus
const SQRT = ch(0x221a); // square root
const TIMES = ch(0x00d7); // multiplication sign
const EN_DASH = ch(0x2013); // en dash
const ARROW = ch(0x2192); // rightwards arrow
const CELSIUS = ch(0x2103); // degree Celsius (one character)
const NU = ch(0x03bd); // Greek nu
const ELLIPSIS = ch(0x2026); // horizontal ellipsis

const FONTS = resolve(__dirname, '../../../public/fonts');

// -- The record (phase67gCrossheadSpeedCertificate.test.ts) ------------------

const TEMPLATE = CROSSHEAD_SPEED_CERT_TEMPLATE;
const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');

const STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062 } },
};

/** Spec section 2: CAL-ELC-001's K1-K3, picked once per record. */
const SW_CONSTANTS = { k1: 0.0000018, k2: 0.00336, k3: 0.01 };
const PICKED: RecordStandardEnv = {
  declared: [{ id: 'SW', label: 'Stopwatch' }],
  picks: { SW: { equipmentId: 'CAL-ELC-001', constants: SW_CONSTANTS } },
};

type SpeedInput = [number, number, number, number, number, number, number, number, number, number];

/** Spec section 8 row inputs: S, then start, end, time of runs 1, 2, 3. */
const SPEC_INPUTS: SpeedInput[] = [
  [2, 3.01774, 11.01992, 239.96, 3.014456, 11.01755, 239.94, 3.01482, 11.01823, 239.11],
  [5, 2.0392, 7.07658, 60.18, 2.03551, 7.08992, 60.44, 2.03499, 7.06692, 60.1],
  [10, 3.07234, 13.10254, 59.98, 3.07781, 13.0081, 59.29, 3.08899, 13.09822, 60.01],
  [20, 10.13618, 30.15438, 60.08, 10.11121, 30.19982, 60.01, 10.23445, 30.29981, 60.11],
  [30, 10.13558, 40.21818, 60.1, 10.14482, 40.182, 59.98, 10.14802, 40.22833, 60.12],
  [40, 20.04398, 60.24241, 60.41, 20.042221, 60.29928, 60.32, 20.059821, 60.11022, 60.22],
  [60, 20.40928, 80.44776, 60.01, 20.5221, 80.27731, 59.71, 20.279, 80.8727, 60.44],
  [100, 34.13596, 134.65808, 60.31, 34.12228, 135.0001, 60.44, 34.0018, 134.5582, 60.13],
  [150, 50.28044, 200.4994, 60.09, 50.281111, 200.99811, 60.16, 50.44822, 200.11332, 59.89],
  [200, 80.08182, 280.37382, 60.11, 80.088111, 280.11822, 59.99, 80.08621, 281.0011, 60.25],
  [250, 80.66004, 330.4241, 59.96, 80.23492, 331.4422, 60.2, 80.49111, 330.1103, 59.99],
];

/** SPEC_INPUTS and its first 9: 20 points. */
const TWENTY_INPUTS: SpeedInput[] = SPEC_INPUTS.concat(SPEC_INPUTS.slice(0, 9));

const rowsOf = (inputs: SpeedInput[]): RecordRow[] =>
  inputs.map(([S, ST1, EN1, TM1, ST2, EN2, TM2, ST3, EN3, TM3]) => ({
    M_S: S,
    M_STD: DMN_001,
    M_ST1: ST1,
    M_EN1: EN1,
    M_TM1: TM1,
    M_ST2: ST2,
    M_EN2: EN2,
    M_TM2: TM2,
    M_ST3: ST3,
    M_EN3: EN3,
    M_TM3: TM3,
  }));

type DirectionId = 'AS' | 'DS';
const DIR_NAME: Record<DirectionId, string> = { AS: 'Ascending', DS: 'Descending' };

const CHECKBOX_IDS = recordCheckboxIds(TEMPLATE);
/** ASC, DES and INS1-6 all ticked. */
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(CHECKBOX_IDS.map((id) => [id, true]));

/** Rounds 1-12 all 26.4 C. */
const ROUNDS_26_4 = Array(12).fill(26.4) as number[];

/**
 * One direction as commit freezes it: the evaluated rows, the effective r and
 * the filled blocks (`reportText`), evaluated by the app's own evaluateMockup
 * with the stopwatch picked (as 67G).
 */
function committedDirection(current: DirectionId, inputs = SPEC_INPUTS, rounds = ROUNDS_26_4): RecordDirectionData {
  const environment: RoundEnvironment[] = rounds.map((temperatureC, i) => ({ roundIndex: i + 1, temperatureC }));
  const env = environmentToEnvMap(
    environment,
    null,
    { uucResolution: '0.01', uucUnit: 'mm/min' },
    { checkboxIds: CHECKBOX_IDS, values: ALL_TICKED },
    { directionIds: directionIds(TEMPLATE), current },
    PICKED,
  );
  const rawRows = rowsOf(inputs);
  const result = evaluateMockup(TEMPLATE, rawRows, env, STANDARDS, {}, {
    DIR_NAME: DIR_NAME[current],
    DIR_UNIT: '',
    UUC_UNIT: 'mm/min',
    REMARK: '',
  });
  const rows = result.rows.map((cells, i) => {
    const row: RecordRow = { ...rawRows[i] };
    for (const [key, cell] of Object.entries(cells)) {
      if (cell.error) throw new Error(`fixture ${current} ${key}: ${cell.error.message}`);
      row[key] = cell.value as string | number | null;
    }
    return row;
  });
  const texts = result.texts ?? {};
  for (const [id, { unresolved }] of Object.entries(texts)) {
    if (unresolved.length > 0) throw new Error(`fixture ${current} ${id}: unresolved ${unresolved.join(', ')}`);
  }
  return {
    rows,
    uucResolution: '0.01',
    uucUnit: 'mm/min',
    inputs: {},
    summary: {},
    conversionSnapshots: {},
    reportText: Object.fromEntries(Object.entries(texts).map(([id, t]) => [id, t.text])),
  } as unknown as RecordDirectionData;
}

/** A 1 x 1 PNG: the logo and the signature. */
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const AS = committedDirection('AS');
const DS = committedDirection('DS');
const BOTH = () => ({ AS, DS });

/** phase67cRecordStandardsTables.test.ts stopwatch(), with the picked constants (as 67G). */
const STOPWATCH = {
  equipmentId: 'CAL-ELC-001',
  name: 'Digital Stopwatch',
  capacity: '10 h',
  serialNumber: '2O0140',
  manufacturer: 'SEIKO',
  dueDate: new Date(2027, 2, 15),
  traceability: 'NIMT',
  capturedAt: new Date(2026, 8, 11),
  constants: SW_CONSTANTS,
};

/**
 * Job SCS-CAL-26040 as the 67G record, Reviewed with a signature (not
 * approved) and the six inspection boxes ticked, as the 65B record. The ID
 * "-" is this test's choice (the 65B record's), so the ID box is not blank.
 */
function goldenRecord(directions: Record<string, RecordDirectionData>, overrides: Record<string, unknown> = {}): CalibrationRecord {
  return {
    id: 'rec-67h',
    recordNumber: 'CHS-001',
    status: 'reviewed',
    rows: [],
    summary: {},
    directions,
    conversionSnapshots: {},
    columnUnits: {},
    recordInputs: { ...ALL_TICKED },
    contextSnapshot: {
      job: {
        jobId: 'SCS-CAL-26040',
        title: 'CAL UTM SCG FIBER',
        customerName: 'SIAM FIBRE CEMENT GROUP COMPANY LIMITED',
        assignedStaff: 'uid-staff',
        assignedStaffName: 'Nattawat Rooplor',
        receivedDate: '2026-09-11',
      },
      item: {
        name: 'UTM - Crosshead Speed',
        manufacturer: 'Zwick/Roell',
        model: 'Z050',
        serialNumber: '748487',
        assetTag: '-',
        accessories: '-',
        resolution: '0.01',
        unit: 'mm/min',
        certificateNumber: 'SCS-CHD-26023',
        calibrationDate: '2026-09-11',
        calibrationMethods: 'SCS-CP-04',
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
    recordStandardSnapshots: { SW: STOPWATCH },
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

/** The recorder template as the script reads it from the database. */
const SPEED = { id: TEMPLATE.id, name: TEMPLATE.name, directions: TEMPLATE.directions, recordInputs: TEMPLATE.recordInputs };
const DATA_RECORD = buildCrossheadSpeedDataRecordPdfTemplate(SPEED);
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

// -- The expected text ---------------------------------------------------------
//
// The rows are the planner's (PHASE_67H_PROMPT Task 3), written out literally.

const words = (line: string) => line.trim().split(/\s+/);
const STD = 'CAL-DMN-001 - Digital Indicator';
/** A "a | b | c" row of the prompt; "<std>" is the standard's name. */
const pipes = (line: string) => line.split(' | ').map((cell) => (cell === '<std>' ? STD : cell));

/** Raw Data, RAW_DATA_TABLE order. */
const RAW_ROWS = [
  '2 | <std> | 3.01774 | 11.01992 | 239.96 | 2.00088 | 3.014456 | 11.01755 | 239.94 | 2.00127 | 3.01482 | 11.01823 | 239.11 | 2.00830',
  '5 | <std> | 2.0392 | 7.07658 | 60.18 | 5.02231 | 2.03551 | 7.08992 | 60.44 | 5.01761 | 2.03499 | 7.06692 | 60.1 | 5.02356',
  '10 | <std> | 3.07234 | 13.10254 | 59.98 | 10.03354 | 3.07781 | 13.0081 | 59.29 | 10.04921 | 3.08899 | 13.09822 | 60.01 | 10.00756',
  '20 | <std> | 10.13618 | 30.15438 | 60.08 | 19.99154 | 10.11121 | 30.19982 | 60.01 | 20.08526 | 10.23445 | 30.29981 | 60.11 | 20.02864',
  '30 | <std> | 10.13558 | 40.21818 | 60.1 | 30.03255 | 10.14482 | 40.182 | 59.98 | 30.04720 | 10.14802 | 40.22833 | 60.12 | 30.02027',
  '40 | <std> | 20.04398 | 60.24241 | 60.41 | 39.92561 | 20.042221 | 60.29928 | 60.32 | 40.04349 | 20.059821 | 60.11022 | 60.22 | 39.90408',
  '60 | <std> | 20.40928 | 80.44776 | 60.01 | 60.02848 | 20.5221 | 80.27731 | 59.71 | 60.04543 | 20.279 | 80.8727 | 60.44 | 60.15258',
  '100 | <std> | 34.13596 | 134.65808 | 60.31 | 100.00543 | 34.12228 | 135.0001 | 60.44 | 100.14343 | 34.0018 | 134.5582 | 60.13 | 100.33900',
  '150 | <std> | 50.28044 | 200.4994 | 60.09 | 149.99397 | 50.281111 | 200.99811 | 60.16 | 150.31616 | 50.44822 | 200.11332 | 59.89 | 149.93999',
  '200 | <std> | 80.08182 | 280.37382 | 60.11 | 199.92547 | 80.088111 | 280.11822 | 59.99 | 200.06345 | 80.08621 | 281.0011 | 60.25 | 200.08122',
  '250 | <std> | 80.66004 | 330.4241 | 59.96 | 249.93068 | 80.23492 | 331.4422 | 60.2 | 250.37270 | 80.49111 | 330.1103 | 59.99 | 249.66080',
].map(pipes);

/** Relative Error, REL_ERR_TABLE order. */
const REL_ROWS = [
  '2 | 0.01 | 2.00088 | 2.00127 | 2.00830 | 2.00348 | 0.50000 | -0.04390 | -0.06365 | -0.41328 | 0.41328 | 0.36938 | A',
  '5 | 0.01 | 5.02231 | 5.01761 | 5.02356 | 5.02116 | 0.20000 | -0.44428 | -0.35105 | -0.46894 | 0.46894 | 0.11789 | A',
  '10 | 0.01 | 10.03354 | 10.04921 | 10.00756 | 10.03010 | 0.10000 | -0.33432 | -0.48965 | -0.07556 | 0.48965 | 0.41408 | A',
  '20 | 0.01 | 19.99154 | 20.08526 | 20.02864 | 20.03515 | 0.05000 | 0.04229 | -0.42450 | -0.14300 | 0.42450 | 0.46680 | A',
  '30 | 0.01 | 30.03255 | 30.04720 | 30.02027 | 30.03334 | 0.03333 | -0.10837 | -0.15707 | -0.06752 | 0.15707 | 0.08955 | A',
  '40 | 0.01 | 39.92561 | 40.04349 | 39.90408 | 39.95773 | 0.02500 | 0.18633 | -0.10862 | 0.24037 | 0.24037 | 0.34898 | A',
  '60 | 0.01 | 60.02848 | 60.04543 | 60.15258 | 60.07550 | 0.01667 | -0.04744 | -0.07566 | -0.25366 | 0.25366 | 0.20622 | A',
  '100 | 0.01 | 100.00543 | 100.14343 | 100.33900 | 100.16262 | 0.01000 | -0.00543 | -0.14323 | -0.33785 | 0.33785 | 0.33243 | A',
  '150 | 0.01 | 149.99397 | 150.31616 | 149.93999 | 150.08337 | 0.00667 | 0.00402 | -0.21033 | 0.04002 | 0.21033 | 0.25035 | A',
  '200 | 0.01 | 199.92547 | 200.06345 | 200.08122 | 200.02338 | 0.00500 | 0.03728 | -0.03172 | -0.04059 | 0.04059 | 0.07787 | A',
  '250 | 0.01 | 249.93068 | 250.37270 | 249.66080 | 249.98806 | 0.00400 | 0.02774 | -0.14886 | 0.13586 | 0.14886 | 0.28472 | A',
].map(pipes);

/** Uncertainty Budget, UNC_BUDGET_TABLE order. */
const UNC_ROWS = [
  '2 4.17534E-03 1.20322E-01 2.12423E-02 2.45285E-02 2.23642E-01 9.00000E-07 1.03923E-06 1.93990E-03 1.44338E-01 1.70338E-03 2.93915E-01 7.12092E+01 2.04 0.59836 0.35 0.60',
  '5 3.13449E-03 3.60414E-02 3.37219E-02 3.89387E-02 3.55029E-01 9.00000E-07 1.03923E-06 1.93990E-03 5.77350E-02 6.77703E-03 3.65214E-01 2.10867E+04 2.00 0.73047 0.35 0.74',
  '10 2.10339E-02 1.21075E-01 1.70172E-02 1.96497E-02 1.79159E-01 9.00000E-07 1.03923E-06 1.93990E-03 2.88675E-02 6.83146E-03 2.19810E-01 2.17276E+01 2.13 0.46739 0.35 0.47',
  '20 4.71967E-02 1.36006E-01 8.47568E-03 9.78687E-03 8.92332E-02 9.00000E-07 1.03923E-06 1.93990E-03 1.44338E-02 6.79659E-03 1.63970E-01 4.22526E+00 2.87 0.47048 0.35 0.48',
  '30 1.34806E-02 2.59146E-02 5.65410E-03 6.52879E-03 5.95272E-02 9.00000E-07 1.03923E-06 1.93990E-03 9.62250E-03 6.79659E-03 6.65747E-02 8.71149E+01 2.03 0.13509 0.35 0.35',
  '40 7.50510E-02 1.08441E-01 5.00000E-03 5.77350E-03 4.45568E-02 9.00000E-07 1.03923E-06 1.93990E-03 7.21688E-03 6.76842E-03 1.17919E-01 2.79628E+00 4.53 0.53377 0.35 0.54',
  '60 6.72943E-02 6.46726E-02 5.00000E-03 5.77350E-03 3.57957E-02 9.00000E-07 1.03923E-06 1.93990E-03 4.81125E-03 6.79810E-03 7.48020E-02 3.57933E+00 3.31 0.24736 0.35 0.35',
  '100 1.67612E-01 9.66139E-02 5.00000E-03 5.77350E-03 3.57957E-02 9.00000E-07 1.03923E-06 1.93990E-03 2.88675E-03 6.77104E-03 1.03595E-01 2.64376E+00 4.53 0.46893 0.35 0.47',
  '150 2.03396E-01 7.82436E-02 5.00000E-03 5.77350E-03 3.57957E-02 9.00000E-07 1.03923E-06 1.93990E-03 1.92450E-03 6.79885E-03 8.66915E-02 3.01399E+00 3.31 0.28667 0.35 0.35',
  '200 8.52569E-02 2.46087E-02 5.00000E-03 5.77350E-03 3.57957E-02 9.00000E-07 1.03923E-06 1.93990E-03 1.44338E-03 6.79093E-03 4.46902E-02 2.17534E+01 2.13 0.09503 0.35 0.35',
  '250 3.59404E-01 8.30048E-02 5.00000E-03 5.77350E-03 3.57957E-02 9.00000E-07 1.03923E-06 1.93990E-03 1.15470E-03 6.79847E-03 9.09988E-02 2.88908E+00 4.53 0.41191 0.35 0.42',
].map(words);

/** Row i of 20 points: the 11, then the first 9 again (every cell depends on its own row only). */
const twenty = <T>(rows: T[]) => [...rows, ...rows.slice(0, 9)];

/** Company header, every page. */
const HEADER = (page: number, of: number) => [
  '178/57 Soi Buddhamonthon Sai 2 Soi 33, Salathammasop,Thawiwatthana, Bangkok 10170, Thailand',
  'Tel.:',
  '+66 (0) 2 024 8471',
  'www.scsinstruments.co.th',
  `Page ${page} of ${of}`,
];

/** The job-info rows, Cal. Date on every page; dates "September 11, 2026". */
const JOB_INFO = (reviewed = true) => [
  'Request No.', 'Cal. Date', 'UUC Name', 'Manufact.', 'Model', 'S/N', 'ID', 'Accessory',
  'Recorded by', 'Recorded Date', 'Reviewed By', 'Reviewed Date',
  'SCS-CAL-26040', 'September 11, 2026', 'UTM - Crosshead Speed', 'Zwick/Roell', 'Z050', '748487', '-', '-',
  'Nattawat Rooplor', 'September 11, 2026',
  ...(reviewed ? ['Test Reviewer', 'September 11, 2026'] : []),
];

/** The six inspection texts = the recorder template's INS1-INS6 labels. */
const INSPECTION = CROSSHEAD_SPEED_RECORD_INPUTS.slice(0, 6).map((input) => input.label);

/** "Usage Standard Reference": 'dataRecord' layout, thermometer, stopwatch, DMN (67C), due dates in long form. */
const STANDARDS_TABLE = [
  'Standard ID', 'Name / Serial No. / Capacity', `Conversion Equation Coefficient (Input${ARROW}Output Unit)`,
  'Unit Conversion Used', 'Due Date (Next Cal.)',
  'CAL-TMP-001', `Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 ${DEGREE}C`, 'n/a', 'None', 'December 4, 2026',
  'CAL-ELC-001', 'Digital Stopwatch / S/N 2O0140 / 10 h', 'n/a', 'None', 'March 15, 2027',
  'CAL-DMN-001', `Digital Indicator / S/N DMN-SN-001 / 0${EN_DASH}300 mm`,
  `Digital Indicator: y=0.000E+00 + 1.000E+00x (mm${ARROW}mm)`, 'None', 'December 16, 2026',
];

/** Page 1. */
const RAW_DATA_FRONT = (of: number, reviewed = true) => [
  ...HEADER(1, of),
  ...JOB_INFO(reviewed),
  'Preliminary', 'inspection',
  ...INSPECTION.flatMap((text) => ['Normal', text]),
  'Condition of Machine', 'Normal',
  'Usage Standard Reference',
  ...STANDARDS_TABLE,
];

const RAW_DATA_HEADER = [
  'Speed Setting', 'Standard', 'Ini. Pos. 1', 'End. Pos. 1', 'Time 1', 'Speed Rate 1', 'Ini. Pos. 2', 'End. Pos. 2', 'Time 2',
  'Speed Rate 2', 'Ini. Pos. 3', 'End. Pos. 3', 'Time 3', 'Speed Rate 3',
  'mm/min', '-', 'mm', 'mm', 's', 'mm/min', 'mm', 'mm', 's', 'mm/min', 'mm', 'mm', 's', 'mm/min',
];

interface RunTemperatures {
  start: string[];
  end: string[];
}
const T_26_4: RunTemperatures = { start: ['26.4', '26.4', '26.4'], end: ['26.4', '26.4', '26.4'] };

/** Raw Data, one direction. */
const RAW_DATA_PAGE = (
  page: number, of: number, name: string, rows = RAW_ROWS, temps = T_26_4, remark?: string,
) => [
  ...HEADER(page, of),
  ...JOB_INFO(),
  'Measurement Results:', name, 'Machine Resolution: 0.01 mm/min',
  `Start Temp. (${DEGREE}C)`, ...temps.start,
  ...RAW_DATA_HEADER,
  ...rows.flat(),
  `End Temp. (${DEGREE}C)`, ...temps.end,
  'Note/Remark',
  ...(remark === undefined ? [] : [remark]),
];

/** The prompt's labels; a "\n" stands where a label wider than its 7 pt column breaks at a space. */
const REL_ERR_HEADER = [
  'Speed Setting', 'Machine\nResolution', 'Actual Speed 1', 'Actual Speed 2', 'Actual Speed 3', 'Speed Rate\nAverage',
  'Relative\nResolution', 'Relative Error 1', 'Relative Error 2', 'Relative Error 3', 'Largest |Error|',
  'Relative\nRepeatability', 'Class of\nMachine',
  'mm/min', 'mm/min', 'mm/min', 'mm/min', 'mm/min', 'mm/min', '%', '%', '%', '%', '%', '%',
];

/** The 67G certificate's class table (ASTM E2658-15 Table 1, %, A-F), then the two lines beside it. */
const CLASS_TABLE = [
  'Class of', 'Relative Error', 'Relative Repeatability',
  'Machine', '%', '%',
  ...[['A', '0.5'], ['B', '1.0'], ['C', '2.0'], ['D', '5.0'], ['E', '10.0'], ['F', '20.0']]
    .flatMap(([cls, limit]) => [cls, `${PLUS_MINUS} ${limit}`, `${PLUS_MINUS} ${limit}`]),
  'Remark: Resolution is not criteria for classification when speed application only, is verified.',
  'Reference: ASTM E2658',
];

/** Relative Error, one direction. */
const REL_ERR_PAGE = (page: number, of: number, name: string, rows = REL_ROWS) => [
  ...HEADER(page, of),
  ...JOB_INFO(),
  'Relative Error:', name,
  ...REL_ERR_HEADER,
  ...rows.flat(),
  ...CLASS_TABLE,
];

const UNC_HEADER = [
  'Setting', 'S.D.', 'u_sd', 'u_cal-D', 'u_drift-D', 'u_bias-D', 'u_cal-t', 'u_drift-t', 'u_bias-t', 'u_res-S', 'u_res-t', 'u_c',
  'v_eff', 'k', 'U', 'CMC', 'Report U',
  'Distribution\nType', '-', 'A, Normal', 'B, Normal', 'B,\nRectangular', 'B,\nRectangular', 'B, Normal', 'B,\nRectangular',
  'B,\nRectangular', 'B,\nRectangular', 'B,\nRectangular', '-', '-', 'at C.F. Lv.', '-', '-', '-',
  'Distribution\nFactor', '-', `${SQRT}3`, 'k=2', `${SQRT}3`, `${SQRT}3`, 'k=2', `${SQRT}3`, `${SQRT}3`, `2${SQRT}3`,
  `2${SQRT}3 ${TIMES}${SQRT}2`, '-', '-', '95.45%', '-', '-', '-',
  'mm/min', 'mm/min', '%', '%', '%', '%', '%', '%', '%', '%', '%', '%', '-', '-', '%', '%', '%',
];

/** Uncertainty Budget, one direction. */
const UNC_PAGE = (page: number, of: number, name: string, rows = UNC_ROWS) => [
  ...HEADER(page, of),
  ...JOB_INFO(),
  'Uncertainty Budgets (let weighting factor (c) = 1)', name,
  ...UNC_HEADER,
  ...rows.flat(),
];

/** The seven pages, in order. */
const ALL_PAGES = () => [
  RAW_DATA_FRONT(7),
  RAW_DATA_PAGE(2, 7, 'Ascending'),
  RAW_DATA_PAGE(3, 7, 'Descending'),
  REL_ERR_PAGE(4, 7, 'Ascending'),
  REL_ERR_PAGE(5, 7, 'Descending'),
  UNC_PAGE(6, 7, 'Ascending'),
  UNC_PAGE(7, 7, 'Descending'),
];

const expectPages = (expected: string[][]) =>
  expected.forEach((texts, i) => expect({ page: i + 1, texts: pageTexts(i + 1) }).toEqual({ page: i + 1, texts }));

// -- 1. The SCS-CAL-26040 speed record ------------------------------------------

describe('1. the SCS-CAL-26040 speed record, both directions', () => {
  it('7 pages; nothing missing; each page prints exactly the expected text', async () => {
    const result = await render(goldenRecord(BOTH()));

    expect(result.pageCount).toBe(7);
    expect(result.missingData).toEqual([]);
    expectPages(ALL_PAGES());
  });

  it('every font drawn is Sarabun; the logo and the signature on all 7 pages; nothing clipped, cut or mistyped', async () => {
    await render(goldenRecord(BOTH()));
    const s = hoisted.state;
    expect(s.fonts.length).toBeGreaterThan(0);
    expect(new Set(s.fonts)).toEqual(new Set(['Sarabun']));
    expect(s.images).toEqual(Array.from({ length: 7 }, (_, page) => [page, page]).flat());
    const all = s.texts.map((t) => t.s).join('\n');
    for (const text of ['{DIR_UNIT}', 'RSTD_', '::', ELLIPSIS, 'Uncetainty', NU]) expect([text, all.includes(text)]).toEqual([text, false]);
    expect(s.clips).toBe(0); // no standards-table cell clipped
    // Every record-table text at 7 pt: no table had to shrink.
    const recordSizes = s.texts.filter((t) => t.table?.kind === 'record').map((t) => t.size);
    expect([Math.min(...recordSizes), Math.max(...recordSizes)]).toEqual([7, 7]);
  });

  it('the run temperatures print "26.4" six times on each Raw Data page; "Machine Resolution: 0.01 mm/min" on both', async () => {
    await render(goldenRecord(BOTH()));
    for (const page of [2, 3]) {
      expect(pageTexts(page).filter((t) => t === '26.4')).toHaveLength(6);
      expect(pageTexts(page)).toContain('Machine Resolution: 0.01 mm/min');
    }
  });

  describe('1b. each deliberate difference from the Excel', () => {
    let drawn: Map<string, string>;
    let pages: string[][];
    beforeEach(async () => {
      await render(goldenRecord(BOTH()));
      drawn = drawnByElement();
      pages = Array.from({ length: 7 }, (_, i) => pageTexts(i + 1));
    });
    const cells = (page: number, table: string) => tableCells(page, table);
    /** Row `row` (0 = 2 mm/min) of a table on page n, after its header. */
    const rowOf = (page: number, table: string, headerCells: number, columns: number, row: number) =>
      cells(page, table).slice(headerCells + columns * row, headerCells + columns * (row + 1));

    it('the frame replaces the Excel sheet header; the stopwatch and the DMN are in the page-1 standards table', () => {
      for (const [i, page] of pages.entries()) {
        expect(page.slice(0, 5)).toEqual(HEADER(i + 1, 7));
        expect(page.slice(5, 5 + JOB_INFO().length)).toEqual(JOB_INFO());
      }
      for (let n = 1; n <= 7; n++) expect(drawn.has(`sd-p${n}-footer`)).toBe(false);
      expect(pages.join('\n')).not.toMatch(/Job Info|UUC Info|Reference Standard Info|Timing Device/);
      const standards = cells(1, 'sd-p1-standards');
      expect(standards.slice(10, 15)).toEqual(['CAL-ELC-001', 'Digital Stopwatch / S/N 2O0140 / 10 h', 'n/a', 'None', 'March 15, 2027']);
      expect(standards[15]).toBe('CAL-DMN-001');
      for (let n = 2; n <= 7; n++) expect([n, pages[n - 1].some((t) => /CAL-ELC-001|Stopwatch/.test(t))]).toEqual([n, false]);
    });

    it('dates in long form; Recorded by = Job Staff; Recorded Date = calibration date; Reviewed By / Date from the signature', async () => {
      for (let n = 1; n <= 7; n++) {
        const p = `sd-p${n}`;
        expect(drawn.get(`${p}-job-cal-date`)).toBe('September 11, 2026');
        expect(drawn.get(`${p}-job-recorded-by`)).toBe('Nattawat Rooplor');
        expect(drawn.get(`${p}-job-recorded-date`)).toBe('September 11, 2026');
        expect(drawn.get(`${p}-job-reviewed-by`)).toBe('Test Reviewer');
        expect(drawn.get(`${p}-job-reviewed-date`)).toBe('September 11, 2026');
      }
      // A signature dated another day: Reviewed Date follows it, the two record dates do not.
      hoisted.state.page = 0;
      hoisted.state.texts = [];
      await render(goldenRecord(BOTH(), {
        reviewerSignature: { signatureData: PNG, signerName: 'Test Reviewer', signerPosition: 'Quality Officer', signedDate: new Date(2026, 8, 12) },
        contextSnapshot: { ...goldenRecord(BOTH()).contextSnapshot, item: { ...goldenRecord(BOTH()).contextSnapshot.item, calibrationDate: '2026-09-10' } },
      }));
      const later = drawnByElement();
      expect([later.get('sd-p4-job-cal-date'), later.get('sd-p4-job-recorded-date'), later.get('sd-p4-job-reviewed-date')])
        .toEqual(['September 10, 2026', 'September 10, 2026', 'September 12, 2026']);
    });

    it('Raw Data: Standard added; temperatures in Start / End rows; no %RH; the RES line; Note/Remark; positions and times as typed', () => {
      for (const [page, p] of [[2, 'sd-p2'], [3, 'sd-p3']] as const) {
        const table = cells(page, `${p}-table`);
        expect(table[1]).toBe('Standard');
        expect(RAW_ROWS.map((_, row) => rowOf(page, `${p}-table`, RAW_DATA_HEADER.length, 14, row)[1])).toEqual(Array(11).fill(STD));
        const texts = pages[page - 1];
        expect(texts.indexOf(`Start Temp. (${DEGREE}C)`)).toBe(texts.indexOf('Speed Setting') - 4);
        expect(texts.indexOf(`End Temp. (${DEGREE}C)`)).toBe(texts.indexOf('Note/Remark') - 4);
        expect(texts.join('\n')).not.toMatch(/RH|Humidity|Round/);
        expect(drawn.get(`${p}-resolution`)).toBe('Machine Resolution: 0.01 mm/min');
        expect(drawn.get(`${p}-remark-label`)).toBe('Note/Remark');
        expect(drawn.has(`${p}-remark`)).toBe(false); // blank remark: nothing
        // Owner ruling 1: as typed. Row 2 Ini. Pos. 2 keeps its 6 decimals; row 5 Time 3 prints "60.1".
        const row2 = rowOf(page, `${p}-table`, RAW_DATA_HEADER.length, 14, 0);
        expect([row2[0], row2[6], row2[4]]).toEqual(['2', '3.014456', '239.96']);
        expect(rowOf(page, `${p}-table`, RAW_DATA_HEADER.length, 14, 1)[12]).toBe('60.1');
        expect(row2[13]).toBe('2.00830'); // a speed rate: 5 decimals
      }
    });

    it('Relative Error: Largest |Error| and Relative Repeatability replace the signed MAX; Relative Resolution in %; no Classify', () => {
      const table = cells(4, 'sd-p4-table');
      expect(table.slice(10, 12)).toEqual(['Largest |Error|', 'Relative\nRepeatability']);
      expect([table[6], table[13 + 6]]).toEqual(['Relative\nResolution', '%']); // the Excel: "Resolution" / "% of Reading"
      expect(table.filter((t) => t === 'Relative\nError' || t === 'Relative Error')).toEqual([]);
      // Row 100 mm/min: the Excel's signed MAX prints 0.0; here Largest |Error| 0.33785 and Relative Repeatability 0.33243.
      const row100 = rowOf(4, 'sd-p4-table', REL_ERR_HEADER.length, 13, 7);
      expect(row100[0]).toBe('100');
      expect(row100.slice(7, 12)).toEqual(['-0.00543', '-0.14323', '-0.33785', '0.33785', '0.33243']);
      expect(pages.join('\n')).not.toMatch(/Classify|of Reading/);
      expect(REL_ERR_TABLE.columns).toHaveLength(13);
      expect(cells(4, 'sd-p4-table')).toHaveLength(REL_ERR_HEADER.length + 13 * 11);
    });

    it('Relative Error: the class table is ASTM E2658 Table 1 A-F in %, no Resolution column; the Reference line is added', () => {
      for (const page of [4, 5]) expect(pages[page - 1].slice(-CLASS_TABLE.length)).toEqual(CLASS_TABLE);
      const p4 = DATA_RECORD.pages![3].elements;
      expect(p4.filter((e) => /-class-h1-/.test(e.id)).map((e) => e.staticText)).toEqual(['Class of', 'Relative Error', 'Relative Repeatability']);
      expect(p4.filter((e) => /-class-r\d+c0$/.test(e.id)).map((e) => e.staticText)).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
      expect(drawn.get('sd-p4-reference')).toBe('Reference: ASTM E2658');
    });

    it('Uncertainty Budget: spec section 5 columns in %; u_temp and u_rep dropped; u_bias-D/-t and CMC added; u_res-S', () => {
      const header = cells(6, 'sd-p6-table').slice(0, 17);
      expect(header).toEqual(UNC_HEADER.slice(0, 17));
      expect(pages.join('\n')).not.toMatch(/u_temp|u_rep|u_res-D|U_std|Bias_std/);
      expect(header.filter((h) => ['u_bias-D', 'u_bias-t', 'CMC', 'u_res-S'].includes(h))).toEqual(['u_bias-D', 'u_bias-t', 'u_res-S', 'CMC']);
      // Every component in % (the Excel mixes mm/min, mm, s and %).
      const units = cells(6, 'sd-p6-table').slice(51, 68);
      expect(units.slice(2, 12)).toEqual(Array(10).fill('%'));
      const factors = cells(6, 'sd-p6-table').slice(34, 51);
      // u_sd with the 3 (the Excel n-1); u_cal-D k=2 (the Excel k=1).
      expect([factors[2], factors[3]]).toEqual([`${SQRT}3`, 'k=2']);
      const rows = UNC_ROWS.map((_, row) => rowOf(6, 'sd-p6-table', UNC_HEADER.length, 17, row));
      // Row 2: the Excel u_c 0.260764 and Report U 0.52; LIMS 2.93915E-01 and 0.60 (= up2(max(U 0.59836, CMC 0.35))).
      expect([rows[0][11], rows[0][14], rows[0][15], rows[0][16]]).toEqual(['2.93915E-01', '0.59836', '0.35', '0.60']);
      // k from v_eff truncated: 150 mm/min v_eff 3.01399 -> k(3) 3.31.
      expect([rows[8][12], rows[8][13]]).toEqual(['3.01399E+00', '3.31']);
      // Report U = CMC when U is below it (30 mm/min: U 0.13509).
      expect(rows[4].slice(14)).toEqual(['0.13509', '0.35', '0.35']);
      expect(drawn.get('sd-p6-title')).toBe('Uncertainty Budgets (let weighting factor (c) = 1)'); // the Excel: "Uncetainty"
    });
  });
});

// -- 2. One direction, run temperatures, a free remark, a Draft ----------------

/** Rounds 1-6 Ascending, 7-12 Descending (67F). */
const VARIED_ROUNDS = [26.4, 26.5, 26.4, 26.5, 26.4, 26.5, 25.0, 25.1, 25.1, 25.2, 25.2, 25.6];

describe('2. one direction, varied temperatures, a typed free remark, a Draft preview', () => {
  it('Ascending only: 4 pages, "Page 4 of 4"', async () => {
    const result = await render(goldenRecord({ AS }, { recordInputs: { ...ALL_TICKED, DES: false } }));
    expect(result.pageCount).toBe(4);
    expect(result.missingData).toEqual([]);
    expectPages([RAW_DATA_FRONT(4), RAW_DATA_PAGE(2, 4, 'Ascending'), REL_ERR_PAGE(3, 4, 'Ascending'), UNC_PAGE(4, 4, 'Ascending')]);
    expect(pageTexts(4)).toContain('Page 4 of 4');
  });

  it('Descending only: 4 pages, the same with Descending', async () => {
    const result = await render(goldenRecord({ DS }, { recordInputs: { ...ALL_TICKED, ASC: false } }));
    expect(result.pageCount).toBe(4);
    expect(result.missingData).toEqual([]);
    expectPages([RAW_DATA_FRONT(4), RAW_DATA_PAGE(2, 4, 'Descending'), REL_ERR_PAGE(3, 4, 'Descending'), UNC_PAGE(4, 4, 'Descending')]);
  });

  it('varied rounds: each direction prints its own runs, Start over Ini. Pos. n, End under End. Pos. n of the same run', async () => {
    await render(goldenRecord({
      AS: committedDirection('AS', SPEC_INPUTS, VARIED_ROUNDS),
      DS: committedDirection('DS', SPEC_INPUTS, VARIED_ROUNDS),
    }));
    const ascending = { start: ['26.4', '26.4', '26.4'], end: ['26.5', '26.5', '26.5'] };
    const descending = { start: ['25.0', '25.1', '25.2'], end: ['25.1', '25.2', '25.6'] };
    expect(pageTexts(2)).toEqual(RAW_DATA_PAGE(2, 7, 'Ascending', RAW_ROWS, ascending));
    expect(pageTexts(3)).toEqual(RAW_DATA_PAGE(3, 7, 'Descending', RAW_ROWS, descending));

    const drawn = drawnByElement();
    for (const [page, temps] of [[2, ascending], [3, descending]] as const) {
      const elements = DATA_RECORD.pages![page - 1].elements;
      const table = elements.find((el) => el.type === 'record-table') as RecordTableElement;
      const widths = declaredRecordTableColumnWidths(table.columns!, table.width!, table.columnWidthMode, table.columnWidthPercents)!;
      const xs = widths.map((_, i) => table.x + widths.slice(0, i).reduce((a, b) => a + b, 0));
      for (const [kind, values, columns] of [['start', temps.start, [2, 6, 10]], ['end', temps.end, [3, 7, 11]]] as const) {
        values.forEach((text, run) => {
          const el = elements.find((e) => e.id === `sd-p${page}-${kind}-temp-${run + 1}`)!;
          const column = columns[run]; // start: Ini. Pos. n; end: End. Pos. n
          expect(RAW_DATA_HEADER[column]).toBe(`${kind === 'start' ? 'Ini.' : 'End.'} Pos. ${run + 1}`);
          expect({ id: el.id, drawn: drawn.get(el.id), x: el.x, end: el.x + el.width!, align: el.align })
            .toEqual({ id: el.id, drawn: text, x: xs[column], end: xs[column] + widths[column] - 4, align: 'right' });
          // The drawn text ends where the column's numbers end.
          const t = hoisted.state.texts.find((x) => x.el === el.id)!;
          expect(t.x).toBeCloseTo(xs[column] + widths[column] - 4, 6);
        });
      }
      // Start over the table, End directly under its box.
      expect(elements.find((e) => e.id === `sd-p${page}-start-temp-1`)!.y + 11).toBeLessThanOrEqual(table.y);
      expect(elements.find((e) => e.id === `sd-p${page}-end-temp-1`)!.y).toBe(table.y + table.height!);
    }
  });

  it('a free remark typed on Descending prints under "Note/Remark" on the Raw Data Descending page only', async () => {
    const remark = 'Crosshead stopped once at 100 mm/min; run 2 repeated after a 10 minute pause.';
    await render(goldenRecord({ AS, DS: { ...DS, remark } as RecordDirectionData }));
    expect(pageTexts(2)).toEqual(RAW_DATA_PAGE(2, 7, 'Ascending'));
    expect(pageTexts(3)).toEqual(RAW_DATA_PAGE(3, 7, 'Descending', RAW_ROWS, T_26_4, remark));
    const pagesWith = Array.from({ length: 7 }, (_, i) => i + 1).filter((n) => pageTexts(n).includes(remark));
    expect(pagesWith).toEqual([3]);
  });

  it('a Draft, boxes ticked, not reviewed: nothing missing; Reviewed By / Date and the signature print nothing', async () => {
    const result = await render(goldenRecord(BOTH(), { status: 'draft', reviewerSignature: undefined }));
    expect(result.pageCount).toBe(7);
    expect(result.missingData).toEqual([]);
    expect(pageTexts(1)).toEqual(RAW_DATA_FRONT(7, false));
    const drawn = drawnByElement();
    for (let n = 1; n <= 7; n++) {
      expect([drawn.has(`sd-p${n}-job-reviewed-by`), drawn.has(`sd-p${n}-job-reviewed-date`)]).toEqual([false, false]);
    }
    expect(hoisted.state.images).toEqual(Array.from({ length: 7 }, (_, page) => page)); // the logo only
  });

  it('a Draft whose inspection boxes are untouched: exactly the six INS keys are missing data (absent, not false)', async () => {
    const result = await render(goldenRecord(BOTH(), { status: 'draft', reviewerSignature: undefined, recordInputs: {} }));
    expect(result.missingData.map((m) => m.dataSource)).toEqual([1, 2, 3, 4, 5, 6].map((i) => `record.recordInputs.INS${i}`));
    // Without Continue they print nothing.
    expect([1, 2, 3, 4, 5, 6].map((i) => drawnByElement().get(`sd-p1-ins${i}`))).toEqual(Array(6).fill(undefined));
  });

  it('an unticked box prints "Abnormal"', async () => {
    await render(goldenRecord(BOTH(), { recordInputs: { ...ALL_TICKED, INS5: false } }));
    expect([1, 2, 3, 4, 5, 6].map((i) => drawnByElement().get(`sd-p1-ins${i}`)))
      .toEqual(['Normal', 'Normal', 'Normal', 'Normal', 'Abnormal', 'Normal']);
  });
});

// -- 3. Twenty calibration points ----------------------------------------------

const TWENTY = () => ({ AS: committedDirection('AS', TWENTY_INPUTS), DS: committedDirection('DS', TWENTY_INPUTS) });
const TWENTY_PAGES = () => [
  RAW_DATA_FRONT(7),
  RAW_DATA_PAGE(2, 7, 'Ascending', twenty(RAW_ROWS)),
  RAW_DATA_PAGE(3, 7, 'Descending', twenty(RAW_ROWS)),
  REL_ERR_PAGE(4, 7, 'Ascending', twenty(REL_ROWS)),
  REL_ERR_PAGE(5, 7, 'Descending', twenty(REL_ROWS)),
  UNC_PAGE(6, 7, 'Ascending', twenty(UNC_ROWS)),
  UNC_PAGE(7, 7, 'Descending', twenty(UNC_ROWS)),
];

/** Each record table's drawn bottom, and the top of the first element under it, on its page. */
function tableBottoms(template: Omit<PdfTemplate, 'id'>) {
  return template.pages!.flatMap((page, i) => page.elements
    .filter((el) => el.type === 'record-table')
    .map((table) => {
      const drawn = hoisted.state.rects.filter((r) => r.page === i && r.table === table.id);
      const below = page.elements.filter((el) => el.id !== table.id && el.type !== 'line' && el.y >= table.y);
      return {
        id: table.id,
        rects: drawn.length,
        bottom: Math.max(...drawn.map((r) => r.y + r.h)),
        boxBottom: table.y + table.height!,
        nextTop: below.length > 0 ? Math.min(...below.map((el) => el.y)) : 595.28,
      };
    }));
}

describe('3. a direction with 20 calibration points', () => {
  it('still 7 pages, every point on its own direction page, every table inside its box and above the element under it', async () => {
    const result = await render(goldenRecord(TWENTY()));
    expect(result.pageCount).toBe(7);
    expect(result.missingData).toEqual([]);
    expectPages(TWENTY_PAGES());
    const bottoms = tableBottoms(DATA_RECORD);
    expect(bottoms).toHaveLength(6);
    for (const t of bottoms) {
      expect({ id: t.id, drawn: t.rects > 0, fits: t.bottom <= t.boxBottom && t.boxBottom <= t.nextTop })
        .toEqual({ id: t.id, drawn: true, fits: true });
    }
  });
});

// -- 4. The real jsPDF and the real Sarabun ------------------------------------

describe('4. printed with the REAL jsPDF and the REAL Sarabun', () => {
  async function renderReal(record: CalibrationRecord, file: string) {
    hoisted.state.useReal = true;
    try {
      const result = await render(record);
      const dir = process.env.PHASE67H_PDF_DIR;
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
    ['golden', () => goldenRecord(BOTH()), ALL_PAGES, 'golden.pdf'],
    ['20 points', () => goldenRecord(TWENTY()), TWENTY_PAGES, 'twenty.pdf'],
  ] as const)('%s: the same text on the same 7 pages; every text element whole; nothing clipped or cut', async (_name, record, pages, file) => {
    const result = await renderReal(record(), file);
    expect(result.pdf.getFontList()).toHaveProperty('Sarabun');
    expect(result.pageCount).toBe(7);
    expect(result.pdf.getNumberOfPages()).toBe(7);
    expect(result.missingData).toEqual([]);
    expectPages(pages());

    // Every text element drew every line of what it resolved (a clipped box would drop the last ones).
    const drawn = drawnByElement();
    const textElements = allElements(DATA_RECORD).filter((el) => el.type === 'text');
    let checked = 0;
    for (const el of textElements) {
      const text = hoisted.state.resolved.get(el.id);
      if (text === undefined) continue; // the empty footers and the blank remarks
      expect({ id: el.id, drawn: drawn.get(el.id) }).toEqual({ id: el.id, drawn: text });
      checked += 1;
    }
    expect(checked).toBe(textElements.length - 7 - 2);

    expect(new Set(hoisted.state.fonts)).toEqual(new Set(['Sarabun']));
    expect(hoisted.state.clips).toBe(0);
    expect(hoisted.state.texts.map((t) => t.s).join('')).not.toContain(ELLIPSIS);
    expect(Math.min(...hoisted.state.texts.filter((t) => t.table?.kind === 'record').map((t) => t.size))).toBe(7);
    expect(Math.min(...hoisted.state.texts.filter((t) => t.table === null).map((t) => t.size))).toBe(7);
    for (const t of tableBottoms(DATA_RECORD)) {
      expect({ id: t.id, fits: t.bottom <= t.boxBottom && t.boxBottom <= t.nextTop }).toEqual({ id: t.id, fits: true });
    }
  });

  it('the Remark and Reference lines beside the class table: each one line, inside its box', async () => {
    await renderReal(goldenRecord(BOTH()), 'class-notes.pdf');
    for (const id of ['sd-p4-remark', 'sd-p4-reference', 'sd-p5-remark', 'sd-p5-reference']) {
      expect({ id, lines: hoisted.state.texts.filter((t) => t.el === id).length }).toEqual({ id, lines: 1 });
    }
    const metrics = hoisted.state.metrics;
    metrics.setFont('Sarabun', 'normal');
    metrics.setFontSize(7);
    const remark = DATA_RECORD.pages![3].elements.find((e) => e.id === 'sd-p4-remark')!;
    expect(metrics.getTextWidth(STATIC_TEXT.remark)).toBeLessThan(remark.width!);
  });

  it('the standards table: no cell shrinks below 8 pt (its size), none is clipped', async () => {
    await renderReal(goldenRecord(BOTH()), 'standards.pdf');
    const sizes = hoisted.state.texts.filter((t) => t.table?.kind === 'standards').map((t) => t.size);
    expect(sizes.length).toBeGreaterThan(0);
    expect(Math.min(...sizes)).toBe(8);
    expect(hoisted.state.clips).toBe(0);
  });

  it('"September 30, 2026" prints on one line in every date box (Cal. Date, Recorded Date, Reviewed Date)', async () => {
    const golden = goldenRecord(BOTH());
    await renderReal(goldenRecord(BOTH(), {
      contextSnapshot: { ...golden.contextSnapshot, item: { ...golden.contextSnapshot.item, calibrationDate: '2026-09-30' } },
      reviewerSignature: { signatureData: PNG, signerName: 'Test Reviewer', signerPosition: 'Quality Officer', signedDate: new Date(2026, 8, 30) },
    }), 'september30.pdf');
    const dateBoxes = allElements(DATA_RECORD).filter((el) => /-job-(cal-date|recorded-date|reviewed-date)$/.test(el.id));
    expect(dateBoxes).toHaveLength(21);
    for (const el of dateBoxes) {
      const lines = hoisted.state.texts.filter((t) => t.el === el.id).map((t) => t.s);
      expect({ id: el.id, lines }).toEqual({ id: el.id, lines: ['September 30, 2026'] });
    }
    // Measured with the real Sarabun at 8 pt: 70.19 pt, inside the 72 pt box.
    const metrics = hoisted.state.metrics;
    metrics.setFont('Sarabun', 'normal');
    metrics.setFontSize(8);
    expect(metrics.getTextWidth('September 30, 2026')).toBeCloseTo(70.19, 2);
    expect(layoutTextToLines({ text: 'September 30, 2026', maxWidth: dateBoxes[0].width!, pdf: metrics, fontSize: 8 })).toHaveLength(1);
  });
});

// -- 5. The template's shape ---------------------------------------------------

type Store = Map<string, { data: Record<string, any>; version: number }>;
const fake = firestoreMock as any;
const store = () => fake.store as Store;
const setDocSpy = () => fake.setDoc as ReturnType<typeof vi.fn>;

/** Other ids, in the other order: nothing may be hard-coded. */
const ODD_IDS = {
  id: 'otherTplId',
  name: 'Other',
  directions: [
    { id: 'DSC9', label: 'Descending', enabledBy: 'A' },
    { id: 'ASC7', label: 'Ascending', enabledBy: 'B' },
  ],
  recordInputs: TEMPLATE.recordInputs,
};

/** A4 landscape in jsPDF points. */
const PAGE = { width: 841.89, height: 595.28 };

describe('5. the template', () => {
  it.each([
    ['AS / DS', SPEED, 'AS', 'DS'],
    ['other ids, other order', ODD_IDS, 'ASC7', 'DSC9'],
  ] as const)('%s: name, scope, A4 landscape, 7 pages by sheet with their rules', (_name, rt, ascending, descending) => {
    const t = buildCrossheadSpeedDataRecordPdfTemplate(rt);
    expect(t.name).toBe(CROSSHEAD_SPEED_DATA_RECORD_TEMPLATE_NAME);
    expect(t.name).toBe('Crosshead Speed ASTM E2658 Data Record');
    expect(t.description).toBe(
      `Crosshead Speed ASTM E2658 Data Record: the Excel Raw Data, Relative Error and Uncertainty Budget sheets, for '${rt.name}'. ` +
        'Created by script (Phase 67H).',
    );
    expect(t.scope).toBe('calibrationDataRecords');
    expect(t.pageSize).toBe('A4');
    expect(t.orientation).toBe('landscape');
    expect(t.pages!.map((p) => [p.id, p.pageNumber, p.pageSize, p.orientation])).toEqual(
      [1, 2, 3, 4, 5, 6, 7].map((n) => [`sd-page-${n}`, n, 'A4', 'landscape']),
    );
    const performed = (directionId: string) => ({ directionId, when: 'performed' });
    expect(t.pages!.map((p) => p.directionRule)).toEqual([
      undefined,
      performed(ascending), performed(descending),
      performed(ascending), performed(descending),
      performed(ascending), performed(descending),
    ]);
    expect(allElements(t).filter((el) => el.directionRule)).toEqual([]);
    expect(t.elements).toEqual(t.pages![0].elements);
  });

  it('the tables: page, direction, recorder template, columns, widths, header rows, number formats', () => {
    const t = buildCrossheadSpeedDataRecordPdfTemplate(ODD_IDS);
    const tables = allElements(t).filter((el) => el.type === 'record-table') as RecordTableElement[];
    const plan: Array<[string, string, typeof RAW_DATA_TABLE, number, number]> = [
      ['sd-p2-table', 'ASC7', RAW_DATA_TABLE, 100, 400], ['sd-p3-table', 'DSC9', RAW_DATA_TABLE, 100, 400],
      ['sd-p4-table', 'ASC7', REL_ERR_TABLE, 84, 404], ['sd-p5-table', 'DSC9', REL_ERR_TABLE, 84, 404],
      ['sd-p6-table', 'ASC7', UNC_BUDGET_TABLE, 84, 452], ['sd-p7-table', 'DSC9', UNC_BUDGET_TABLE, 84, 452],
    ];
    expect(tables.map((el) => el.id)).toEqual(plan.map(([id]) => id));
    tables.forEach((el, i) => {
      const [id, direction, table, y, height] = plan[i];
      expect([el.id, el.directionId, el.recorderTemplateId, el.sections, el.columns, el.headerRows, el.columnNumberFormat])
        .toEqual([id, direction, 'otherTplId', ['M'], table.columns, table.headerRows, table.columnNumberFormat]);
      expect(el.columnWidthMode).toBe('custom');
      expect(el.columnWidthPercents).toEqual(Object.fromEntries(table.columns.map((key, c) => [key, table.percents[c]])));
      expect([el.x, el.y, el.width, el.height, el.fontSize, el.headerFontSize, el.overflowMode, el.maxWrapLines, el.borderWidth])
        .toEqual([20, y, 802, height, 7, 7, 'wrap', 2, 0.5]);
    });
    for (const table of DATA_RECORD_TABLES) {
      expect(table.percents).toHaveLength(table.columns.length);
      expect(table.percents.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 10);
    }
    // The widths chosen in PHASE_67H_RESULT section 2e.
    expect(RAW_DATA_TABLE.percents).toEqual([7.2, 13.6, 6.8, 7, 5.6, 7, 6.8, 7, 5.6, 7, 6.8, 7, 5.6, 7]);
    expect(REL_ERR_TABLE.percents).toEqual([6.8, 7.6, 7.8, 7.8, 7.8, 8.4, 7.6, 7.6, 7.6, 7.6, 7.6, 8.4, 7.4]);
    expect(UNC_BUDGET_TABLE.percents).toEqual([6.4, ...Array(11).fill(6.2), 6.4, 5.2, 4.8, 4, 5]);
  });

  it('the columns, header rows and number formats exactly as the prompt lists them; units literal, never {DIR_UNIT}', () => {
    const row = (texts: string[]) => ({ cells: texts.map((text) => ({ text })) });
    const f = (format: object, keys: string[]) => Object.fromEntries(keys.map((key) => [key, format]));
    expect(RAW_DATA_TABLE.columns).toEqual([
      'M_S', 'M_STD', 'M_ST1', 'M_EN1', 'M_TM1', 'M_V1', 'M_ST2', 'M_EN2', 'M_TM2', 'M_V2', 'M_ST3', 'M_EN3', 'M_TM3', 'M_V3',
    ]);
    expect(RAW_DATA_TABLE.headerRows).toEqual([row(RAW_DATA_HEADER.slice(0, 14)), row(RAW_DATA_HEADER.slice(14))]);
    // Owner ruling 1: positions and times as typed (no entry).
    expect(RAW_DATA_TABLE.columnNumberFormat).toEqual(f({ decimals: 5 }, ['M_V1', 'M_V2', 'M_V3']));

    expect(REL_ERR_TABLE.columns).toEqual([
      'M_S', 'M_RESM', 'M_V1', 'M_V2', 'M_V3', 'M_VAVG', 'M_RESP', 'M_E1P', 'M_E2P', 'M_E3P', 'M_EMAX', 'M_REP', 'M_CLS',
    ]);
    expect(REL_ERR_TABLE.headerRows).toEqual([
      { cells: [...row(REL_ERR_HEADER.slice(0, 12)).cells, { text: 'Class of\nMachine', rowSpan: 2 }] },
      row(REL_ERR_HEADER.slice(13)),
    ]);
    expect(REL_ERR_TABLE.columnNumberFormat).toEqual({
      M_RESM: { decimals: 0, mode: 'uucResolution' },
      ...f({ decimals: 5 }, ['M_V1', 'M_V2', 'M_V3', 'M_VAVG', 'M_RESP', 'M_E1P', 'M_E2P', 'M_E3P', 'M_EMAX', 'M_REP']),
    });

    expect(UNC_BUDGET_TABLE.columns).toEqual([
      'M_S', 'M_SD', 'M_USD', 'M_UCALD', 'M_UDRD', 'M_UBSD', 'M_UCALT', 'M_UDRT', 'M_UBST', 'M_URSS', 'M_URST', 'M_UC', 'M_NU', 'M_K',
      'M_UP', 'M_CMC', 'M_REPU',
    ]);
    expect(UNC_BUDGET_TABLE.headerRows).toEqual([0, 1, 2, 3].map((r) => row(UNC_HEADER.slice(17 * r, 17 * (r + 1)))));
    expect(UNC_BUDGET_TABLE.columnNumberFormat).toEqual({
      ...f({ decimals: 5, scientific: true }, [
        'M_SD', 'M_USD', 'M_UCALD', 'M_UDRD', 'M_UBSD', 'M_UCALT', 'M_UDRT', 'M_UBST', 'M_URSS', 'M_URST', 'M_UC', 'M_NU',
      ]),
      M_K: { decimals: 2 },
      M_UP: { decimals: 5 },
      M_REPU: { decimals: 0, mode: 'significant2' },
    });
    // A header line joined back is the prompt's label: every "\n" stands where a space was.
    const joined = [...REL_ERR_HEADER, ...UNC_HEADER].map((label) => label.replace(/\n/g, ' '));
    for (const label of ['Machine Resolution', 'Speed Rate Average', 'Relative Resolution', 'Relative Repeatability', 'Class of Machine',
      'Distribution Type', 'B, Rectangular', 'Distribution Factor']) {
      expect(joined).toContain(label);
    }
    expect(JSON.stringify(DATA_RECORD)).not.toContain('{DIR_UNIT}');
    expect(JSON.stringify(DATA_RECORD)).not.toContain('RSTD_');
  });

  it('every text over or under a table lies inside its column: Start over Ini. Pos. n, End under End. Pos. n', () => {
    for (const page of DATA_RECORD.pages!) {
      const table = page.elements.find((el) => el.type === 'record-table') as RecordTableElement | undefined;
      if (!table) continue;
      const widths = declaredRecordTableColumnWidths(table.columns!, table.width!, table.columnWidthMode, table.columnWidthPercents)!;
      const xs = widths.map((_, i) => table.x + widths.slice(0, i).reduce((a, b) => a + b, 0));
      const aligned = page.elements.filter((el) => /^sd-p\d+-(start-temp|end-temp)-/.test(el.id));
      expect(aligned).toHaveLength(/p[23]-table/.test(table.id) ? 8 : 0);
      for (const el of aligned) {
        const i = xs.findIndex((x, c) => el.x >= x - 1e-9 && el.x < x + widths[c]);
        const right = el.align === 'right';
        const run = Number(el.id.slice(-1));
        const column = el.id.endsWith('label') ? 1 : (el.id.includes('start') ? [2, 6, 10] : [3, 7, 11])[run - 1];
        expect({ id: el.id, column: i, x: el.x, end: el.x + el.width! }).toEqual({
          id: el.id,
          column,
          x: right ? xs[i] : xs[i] + 4,
          end: xs[i] + widths[i] - 4,
        });
      }
    }
  });

  it('on every page, no two boxes overlap and every box lies inside the landscape A4 page; the body ends above y 580', () => {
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
          const overlap = a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
          expect([a.id, b.id, overlap]).toEqual([a.id, b.id, false]);
        }
      }
      for (const el of page.elements.filter((e) => e.type === 'line')) {
        expect([el.id, Math.max(el.y1!, el.y2!) <= 580]).toEqual([el.id, true]);
      }
    }
  });

  it('the job-info columns: the 65B keys, Cal. Date on every page, 76 pt date boxes, 724 pt in all, then the signature', () => {
    expect(JOB_INFO_COLUMNS.map((c) => [c.label, c.key, c.width])).toEqual([
      ['Request No.', 'record.contextSnapshot.job.jobId', 60],
      ['Cal. Date', 'record.contextSnapshot.item.calibrationDate', 76],
      ['UUC Name', 'record.contextSnapshot.item.name', 66],
      ['Manufact.', 'record.contextSnapshot.item.manufacturer', 46],
      ['Model', 'record.contextSnapshot.item.model', 34],
      ['S/N', 'record.contextSnapshot.item.serialNumber', 40],
      ['ID', 'record.contextSnapshot.item.assetTag', 20],
      ['Accessory', 'record.contextSnapshot.item.accessories', 100],
      ['Recorded by', 'record.contextSnapshot.job.assignedStaffName', 66],
      ['Recorded Date', 'record.contextSnapshot.item.calibrationDate', 76],
      ['Reviewed By', 'record.reviewerSignature.signerName', 64],
      ['Reviewed Date', 'record.reviewerSignature.signedDate', 76],
    ]);
    expect(JOB_INFO_COLUMNS.reduce((sum, c) => sum + c.width, 0)).toBe(802 - 78);
    for (const page of DATA_RECORD.pages!) {
      const p = `sd-p${page.pageNumber}`;
      expect(page.elements.filter((el) => /-job-[a-z-]+$/.test(el.id) && !el.id.endsWith('-label'))).toHaveLength(12);
      const signature = page.elements.find((el) => el.id === `${p}-reviewer-signature`)!;
      expect([signature.x, signature.y, signature.width, signature.height]).toEqual([748, 36, 74, 30]);
    }
  });

  it('element ids and page ids are unique', () => {
    const ids = allElements(DATA_RECORD).map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => /^sd-p[1-7]-/.test(id))).toBe(true);
    expect(new Set(DATA_RECORD.pages!.map((p) => p.id)).size).toBe(7);
  });

  it('every font is Sarabun: text elements, every record-table style, the standards table', () => {
    const els = allElements(DATA_RECORD);
    for (const el of els.filter((e) => e.type === 'text')) expect([el.id, el.font]).toEqual([el.id, 'Sarabun']);
    for (const el of els.filter((e) => e.type === 'record-table')) {
      expect([el.headerStyle?.font, el.cellStyle?.font, el.sectionHeaderStyle?.font]).toEqual(['Sarabun', 'Sarabun', 'Sarabun']);
    }
    expect(els.filter((e) => e.type === 'standards-table').map((el) => [el.id, el.x, el.y, el.font, el.fontSize, el.columnsLayout, el.dueDateFormat, el.showManufacturer, el.width, el.height]))
      .toEqual([['sd-p1-standards', 20, 192, 'Sarabun', 8, 'dataRecord', 'MMMM D, YYYY', undefined, 802, 350]]);
  });

  it('no checkbox, chart or treb-table; only the listed element types', () => {
    const types = new Set(allElements(DATA_RECORD).map((el) => el.type));
    expect([...types].sort()).toEqual(['image', 'line', 'record-table', 'standards-table', 'text']);
  });

  it('every date prints "MMMM D, YYYY": each record date key, and every value text element but the INS boxes', () => {
    const values = allElements(DATA_RECORD).filter((el) => el.type === 'text' && el.dataSource?.key && !el.booleanText);
    expect(allElements(DATA_RECORD).filter((el) => el.booleanText).map((el) => el.dateFormat)).toEqual(Array(6).fill(undefined));
    for (const el of values) expect([el.id, el.dateFormat]).toEqual([el.id, 'MMMM D, YYYY']);
    const dateKeys = values.filter((el) => (RECORD_DATE_KEYS as readonly string[]).includes(el.dataSource!.key));
    expect(dateKeys).toHaveLength(21); // Cal. Date, Recorded Date, Reviewed Date on 7 pages
  });

  it('INS1-INS6 print Normal / Abnormal; their texts are CROSSHEAD_SPEED_RECORD_INPUTS labels, byte for byte', () => {
    const page1 = DATA_RECORD.pages![0].elements;
    for (let i = 1; i <= 6; i++) {
      const el = page1.find((e) => e.id === `sd-p1-ins${i}`)!;
      expect([el.dataSource?.key, el.booleanText]).toEqual([`record.recordInputs.INS${i}`, { true: 'Normal', false: 'Abnormal' }]);
      expect(page1.find((e) => e.id === `sd-p1-ins${i}-text`)!.staticText).toBe(CROSSHEAD_SPEED_RECORD_INPUTS[i - 1].label);
    }
    expect(inspectionTexts(TEMPLATE)).toEqual(INSPECTION);
    // The script types no Thai and no other non-ASCII character outside its comments.
    const scriptSource = readFileSync(resolve(__dirname, '../../../scripts/createCrossheadSpeedDataRecordPdfTemplate.ts'), 'utf8');
    expect([...scriptSource].some((c) => c.charCodeAt(0) >= 0x0e00 && c.charCodeAt(0) <= 0x0e7f)).toBe(false);
    const code = scriptSource.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    expect([...code].filter((c) => c.charCodeAt(0) > 0x7f)).toEqual([]);
  });

  it('INS labels are read when the script runs: another label prints; a missing INS id throws, naming it', () => {
    const relabelled = TEMPLATE.recordInputs!.map((input) => (input.id === 'INS2' ? { ...input, label: 'Frame straight.' } : input));
    const t = buildCrossheadSpeedDataRecordPdfTemplate({ ...SPEED, recordInputs: relabelled });
    expect(t.pages![0].elements.find((e) => e.id === 'sd-p1-ins2-text')!.staticText).toBe('Frame straight.');
    const without = (ids: string[]) => TEMPLATE.recordInputs!.filter((input) => !ids.includes(input.id));
    expect(() => buildCrossheadSpeedDataRecordPdfTemplate({ ...SPEED, recordInputs: without(['INS4']) })).toThrow(/no record input INS4 /);
    expect(() => buildCrossheadSpeedDataRecordPdfTemplate({ ...SPEED, recordInputs: without(['INS1', 'INS6']) })).toThrow(/INS1, INS6/);
    expect(() => buildCrossheadSpeedDataRecordPdfTemplate({ ...SPEED, recordInputs: undefined })).toThrow(/INS1, INS2, INS3, INS4, INS5, INS6/);
  });

  it('the header logo, address, phone and website are read from Company settings, never typed in', () => {
    const els = allElements(DATA_RECORD);
    for (const key of ['company.logo', 'company.address', 'company.phone', 'company.website', 'page.counter', 'record.reviewerSignature']) {
      expect([key, els.filter((el) => el.dataSource?.key === key).length]).toEqual([key, 7]);
    }
    const typed = els.map((el) => el.staticText ?? '').join('\n');
    expect(typed).not.toContain('Buddhamonthon');
    expect(typed).not.toContain('024 8471');
    expect(typed).not.toContain('scsinstruments');
    expect(els.filter((el) => el.type === 'image').every((el) => el.dataSource?.key !== undefined && !el.imageUrl && !el.imagePath)).toBe(true);
    // The footer: one empty text per page, for the owner's Form No.
    expect(els.filter((el) => el.id.endsWith('-footer')).map((el) => [el.staticText, el.fontSize, el.align])).toEqual(Array(7).fill(['', 8, 'right']));
  });

  it('the static texts: the class table and the two lines beside it, as the prompt writes them, in the 65B line style', () => {
    expect([
      ...STATIC_TEXT.classHeader1, ...STATIC_TEXT.classHeader2, ...STATIC_TEXT.classRows.flat(), STATIC_TEXT.remark, STATIC_TEXT.reference,
    ]).toEqual(CLASS_TABLE);
    for (const pageIndex of [3, 4]) {
      const els = DATA_RECORD.pages![pageIndex].elements;
      const p = `sd-p${pageIndex + 1}`;
      const classCells = els.filter((e) => e.id.includes('-class-') && e.type === 'text');
      expect(classCells).toHaveLength(3 * 8);
      expect(classCells.every((e) => e.fontSize === 7 && e.align === 'center' && e.height === 10)).toBe(true);
      // Class column 60 pt, the other two 100 pt each (a cell is its column less 2 pt each side); 8 rows of 10 pt from y 492.
      expect(classCells.slice(0, 3).map((e) => [e.x - 2, e.width! + 4])).toEqual([[20, 60], [80, 100], [180, 100]]);
      expect([...new Set(classCells.map((e) => e.y))]).toEqual([492, 502, 512, 522, 532, 542, 552, 562]);
      expect(classCells.filter((e) => e.y < 512).every((e) => e.bold)).toBe(true);
      expect(classCells.filter((e) => e.y >= 512).every((e) => !e.bold)).toBe(true);
      // Three lines: top, under the header, bottom.
      expect(els.filter((e) => e.type === 'line').map((e) => [e.id, e.x1, e.y1, e.x2, e.y2])).toEqual([
        [`${p}-class-line-top`, 20, 491, 280, 491],
        [`${p}-class-line-header`, 20, 511, 280, 511],
        [`${p}-class-line-bottom`, 20, 572, 280, 572],
      ]);
      // Beside it: to its right, top-aligned, 7 pt, one line each.
      const remark = els.find((e) => e.id === `${p}-remark`)!;
      const reference = els.find((e) => e.id === `${p}-reference`)!;
      expect([remark.staticText, remark.x, remark.y, remark.fontSize, remark.height]).toEqual([STATIC_TEXT.remark, 300, 492, 7, 10]);
      expect([reference.staticText, reference.x, reference.y, reference.fontSize, reference.height]).toEqual([STATIC_TEXT.reference, 300, 503, 7, 10]);
    }
  });

  it('the value blocks name their page\'s direction; no element binds another key family', () => {
    const t = buildCrossheadSpeedDataRecordPdfTemplate(ODD_IDS);
    const els = allElements(t);
    for (const [i, page] of t.pages!.entries()) {
      const directionId = page.directionRule?.directionId;
      for (const el of page.elements.filter((e) => e.certificateText)) {
        expect([el.id, el.certificateText.directionId, el.staticText, el.dataSource]).toEqual([el.id, directionId, undefined, undefined]);
        expect(REQUIRED_BLOCK_IDS).toContain(el.certificateText.blockId);
      }
      if (!directionId) expect([i + 1, page.elements.some((e) => e.certificateText)]).toEqual([i + 1, false]);
    }
    expect(els.filter((e) => e.certificateText).map((e) => e.certificateText.blockId).sort())
      .toEqual(['DTE1', 'DTE1', 'DTE2', 'DTE2', 'DTE3', 'DTE3', 'DTS1', 'DTS1', 'DTS2', 'DTS2', 'DTS3', 'DTS3', 'RES', 'RES']);
    const keys = [...new Set(els.flatMap((el) => (el.dataSource?.key ? [el.dataSource.key] : [])))].sort();
    expect(keys).toEqual([
      'company.address', 'company.logo', 'company.phone', 'company.website', 'page.counter',
      'record.contextSnapshot.item.accessories', 'record.contextSnapshot.item.assetTag',
      'record.contextSnapshot.item.calibrationDate', 'record.contextSnapshot.item.manufacturer',
      'record.contextSnapshot.item.model', 'record.contextSnapshot.item.name', 'record.contextSnapshot.item.serialNumber',
      'record.contextSnapshot.job.assignedStaffName', 'record.contextSnapshot.job.jobId',
      'record.directions.ASC7.remark', 'record.directions.DSC9.remark',
      'record.recordInputs.INS1', 'record.recordInputs.INS2', 'record.recordInputs.INS3',
      'record.recordInputs.INS4', 'record.recordInputs.INS5', 'record.recordInputs.INS6',
      'record.reviewerSignature', 'record.reviewerSignature.signedDate', 'record.reviewerSignature.signerName',
    ]);
  });

  it('wrong directions throw', () => {
    const dir = (id: string, label: string) => ({ id, label, enabledBy: id });
    for (const directions of [undefined, [dir('AS', 'Ascending')], [dir('AS', 'Ascending'), dir('X', 'Cyclic')], [dir('AS', 'Ascending'), dir('A2', 'Ascending')]]) {
      expect(() => buildCrossheadSpeedDataRecordPdfTemplate({ ...SPEED, directions } as any))
        .toThrow(/exactly two directions, labelled "Ascending" and "Descending"/);
    }
  });

  describe('read back through pdfTemplateService', () => {
    beforeEach(() => {
      store().clear();
      setDocSpy().mockClear();
    });

    it('createTemplate -> getTemplate keeps every page, element, rule, table setting and font', async () => {
      const built = buildCrossheadSpeedDataRecordPdfTemplate(ODD_IDS);
      const id = await pdfTemplateService.createTemplate(built);
      const read = (await pdfTemplateService.getTemplate(id))!;

      expect(read.name).toBe(CROSSHEAD_SPEED_DATA_RECORD_TEMPLATE_NAME);
      expect(read.scope).toBe('calibrationDataRecords');
      expect(read.orientation).toBe('landscape');
      expect(read.pages!.map((p) => [p.orientation, p.directionRule])).toEqual(built.pages!.map((p) => [p.orientation, p.directionRule]));
      const readEls = allElements(read);
      const builtEls = allElements(built);
      expect(readEls.map((el) => el.id)).toEqual(builtEls.map((el) => el.id));
      const kept = (el: PdfElement) => [
        el.id, el.x, el.y, el.width, el.height, el.font, el.fontSize, el.bold, el.align, el.staticText, el.dataSource, el.dateFormat,
        el.directionId, el.recorderTemplateId, el.columns, el.headerRows, el.columnWidthMode, el.columnWidthPercents,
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

// -- 6. The run ----------------------------------------------------------------

describe('6. createCrossheadSpeedDataRecordPdfTemplate (the run)', () => {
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
  /** "Crosshead Speed ASTM E2658" as 67F left it in the database: a draft. */
  const SPEED_DOC = {
    name: SPEED.name,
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
    seed(`recorderTemplates/${SPEED.id}`, SPEED_DOC);
    seed('recorderTemplates/force', { name: 'Force ISO 7500-1 Rev.3', status: 'published', version: 1 });
    seed('pdf_templates/existing', { name: 'Crosshead Speed ASTM E2658 Certificate', scope: 'calibrationRecords' });
  });

  const run = (apply: boolean, name = SPEED.name) =>
    createCrossheadSpeedDataRecordPdfTemplate(adminDb(), { recorderTemplateName: name, apply });

  it('report only by default: the ids, the 7 pages with their rules and element counts, and nothing written', async () => {
    const before = snapshot();
    const outcome = await run(false);
    expect(outcome.kind).toBe('report');
    const ascending = 'only when Ascending (AS) was performed';
    const descending = 'only when Descending (DS) was performed';
    expect(outcome.lines).toEqual([
      'Recorder template: Crosshead Speed ASTM E2658 (id crosshead-astm-e2658)',
      'Ascending:         id AS',
      'Descending:        id DS',
      'PDF template:      Crosshead Speed ASTM E2658 Data Record (scope calibrationDataRecords, A4 landscape)',
      'Pages:             7',
      `Elements:          ${elementCount}`,
      ...DATA_RECORD.pages!.map((p, i) => `  page ${i + 1}: ${p.elements.length} elements, ${[
        'always - Raw Data: preliminary inspection, usage standard reference',
        `${ascending} - Raw Data (Ascending)`,
        `${descending} - Raw Data (Descending)`,
        `${ascending} - Relative Error (Ascending), class table`,
        `${descending} - Relative Error (Descending), class table`,
        `${ascending} - Uncertainty Budget (Ascending)`,
        `${descending} - Uncertainty Budget (Descending)`,
      ][i]}`),
      'Report only - nothing written. Add --apply to write.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('--apply writes ONE document, to pdf_templates, and reports its id', async () => {
    const outcome = await run(true);
    expect(outcome.kind).toBe('written');
    expect(writes).toHaveLength(1);
    expect(writes[0].collection).toBe('pdf_templates');
    expect(writes[0].data.name).toBe('Crosshead Speed ASTM E2658 Data Record');
    expect(writes[0].data.scope).toBe('calibrationDataRecords');
    expect(writes[0].data.orientation).toBe('landscape');
    expect(writes[0].data.pages).toHaveLength(7);
    expect(writes[0].data.pages[1].directionRule).toEqual({ directionId: 'AS', when: 'performed' });
    expect(outcome.lines).toContain(`Written: pdf_templates/${writes[0].id}`);
    // The other documents are untouched.
    expect(store().get('pdf_templates/existing')!.data).toEqual({ name: 'Crosshead Speed ASTM E2658 Certificate', scope: 'calibrationRecords' });
    expect(store().get(`recorderTemplates/${SPEED.id}`)!.data).toEqual(SPEED_DOC);
  });

  it('a second --apply stops on the name it just wrote', async () => {
    await run(true);
    const again = await run(true);
    expect(again.kind).toBe('stopped');
    expect(again.lines.join('\n')).toContain('already exists');
    expect(writes).toHaveLength(1);
  });

  it.each([
    ['no recorder template has the name', 'Crosshead Speed', /0 match/],
    ['two recorder templates have the name', 'Crosshead Speed ASTM E2658', /2 match/],
    ['the recorder template is not Ascending / Descending', 'Force ISO 7500-1 Rev.3', /exactly two directions/],
  ])('stops, writes nothing: %s', async (name, given, message) => {
    if (name.startsWith('two')) seed('recorderTemplates/speedCopy', { ...SPEED_DOC, status: 'published', version: 1 });
    const before = snapshot();
    const outcome = await run(true, given);
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines.join('\n')).toMatch(message);
    expect(outcome.lines[outcome.lines.length - 1]).toBe('STOPPED - nothing written.');
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it.each([
    [
      'a value block (DTE3)',
      { reportBlocks: TEMPLATE.reportBlocks!.filter((b) => b.id !== 'DTE3') },
      ['  - text blocks missing: DTE3'],
    ],
    [
      'a table column (M_EMAX)',
      { sections: TEMPLATE.sections.map((s) => ({ ...s, columns: s.columns.filter((c) => c.id !== 'EMAX') })) },
      ['  - columns missing: M_EMAX'],
    ],
    [
      'the 67E template (46 columns, no blocks)',
      { sections: CROSSHEAD_SPEED_TEMPLATE.sections, reportBlocks: CROSSHEAD_SPEED_TEMPLATE.reportBlocks },
      ['  - text blocks missing: RES, DTS1, DTE1, DTS2, DTE2, DTS3, DTE3', '  - columns missing: M_RESM, M_RESP, M_SD'],
    ],
  ] as const)('stops, writes nothing: %s is missing, naming it', async (_name, change, missingLines) => {
    seed(`recorderTemplates/${SPEED.id}`, { ...SPEED_DOC, ...change });
    const before = snapshot();
    const outcome = await run(true);
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines).toEqual([
      "Recorder template 'Crosshead Speed ASTM E2658' does not hold everything this data record prints:",
      ...missingLines,
      'Use the recorder template "Crosshead Speed ASTM E2658" with its data-record columns and blocks (Phase 67F).',
      'STOPPED - nothing written.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('stops, writes nothing: a record input (INS4) is missing, naming it', async () => {
    seed(`recorderTemplates/${SPEED.id}`, { ...SPEED_DOC, recordInputs: TEMPLATE.recordInputs!.filter((input) => input.id !== 'INS4') });
    const before = snapshot();
    const outcome = await run(true);
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines).toEqual([
      "Recorder template 'Crosshead Speed ASTM E2658' has no record input INS4 (the six preliminary-inspection boxes INS1-INS6 are needed).",
      'STOPPED - nothing written.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('missingFromRecorderTemplate: the 67F template holds everything; nothing = the 7 blocks and the 39 columns', () => {
    expect(missingFromRecorderTemplate({ sections: TEMPLATE.sections, reportBlocks: TEMPLATE.reportBlocks })).toEqual({ blocks: [], columns: [] });
    expect(CROSSHEAD_SPEED_TEMPLATE.sections[0].columns).toHaveLength(46);
    expect(CROSSHEAD_SPEED_TEMPLATE.reportBlocks).toBeUndefined();
    const none = missingFromRecorderTemplate({});
    expect(none.blocks).toEqual([...REQUIRED_BLOCK_IDS]);
    expect(none.blocks).toEqual(['RES', 'DTS1', 'DTE1', 'DTS2', 'DTE2', 'DTS3', 'DTE3']);
    expect(none.columns).toEqual([...new Set(DATA_RECORD_TABLES.flatMap((t) => t.columns))]);
    expect(none.columns).toHaveLength(39);
  });

  it('the stop for two matches lists what was found', async () => {
    seed('recorderTemplates/speedCopy', { ...SPEED_DOC, status: 'published', version: 1 });
    const outcome = await run(false);
    const text = outcome.lines.join('\n');
    expect(text).toContain(SPEED.id);
    expect(text).toContain('speedCopy');
  });

  it('parses the documented command line; --apply is off unless given', () => {
    const name = 'Crosshead Speed ASTM E2658';
    expect(parseArgs(['--recorder-template', name])).toEqual({ recorderTemplateName: name, apply: false });
    expect(parseArgs(['--recorder-template', name, '--apply'])).toEqual({ recorderTemplateName: name, apply: true });
    expect(parseArgs([])).toHaveProperty('error');
    expect(parseArgs(['--recorder-template', '--apply'])).toHaveProperty('error');
    expect((parseArgs([]) as { error: string }).error).toContain('create:crosshead-speed-data-record');
    expect(USAGE).toBe('Usage: npm.cmd run create:crosshead-speed-data-record -- --recorder-template "<exact name>" [--apply]');
  });
});
