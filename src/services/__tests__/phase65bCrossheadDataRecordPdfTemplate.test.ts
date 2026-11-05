/**
 * phase65bCrossheadDataRecordPdfTemplate.test.ts
 *
 * Phase 65B: scripts/createCrossheadDataRecordPdfTemplate.ts writes the
 * Crosshead data-record PDF template ("Crosshead Displacement ASTM E2309 Data
 * Record", 7 pages, A4 landscape, laid out as the Excel Raw Data, Relative
 * Error and Uncertainty Budget sheets). Proven here with fakes, no real
 * Firestore:
 *   1. printed with the SCS-CAL-26040 record on Rev.2 (spec section 9 inputs on
 *      CAL-DMN-001, both directions, r 0.01 mm, rounds 1-12 = 26.4 C, blank
 *      remark, INS1-6 ticked, Reviewed with a signature and Position, Job Staff
 *      set), every page's text equals the list written below — the planner's
 *      numbers (PHASE_65B_PROMPT Task 3, from spec sections 3 and 5) and the
 *      Excel's labels and static text — changed ONLY by the deliberate
 *      differences listed below (1b asserts each);
 *   2. one direction -> 4 pages; varied run temperatures under their own
 *      columns; a typed free remark; a Draft preview;
 *   3. 20 calibration points per direction still print on their own pages;
 *   4. the REAL jsPDF with the REAL Sarabun prints the same text, nothing
 *      clipped, the standards table never below 8 pt, "September 30, 2026" on
 *      one line in every date box;
 *   5. the template's shape, the read-back through pdfTemplateService and the
 *      script's document = createTemplate's, key for key;
 *   6. the run: report only, --apply writes one document, and the refusals.
 *
 * The harness is phase54c3ForceDataRecordPdfTemplate.test.ts's (a fake jsPDF
 * recording every text() call with its page and position and measuring every
 * text with a REAL jsPDF holding the real Sarabun; spies marking which element
 * or table is drawing) and phase64cCrossheadCertificatePdfTemplate.test.ts's
 * record (STANDARDS, SPEC_INPUTS, the environment), copied, as test files
 * export nothing:
 *   - a text element's wrapped lines are joined back into one string, so a
 *     clipped text comes back shorter;
 *   - a record-table cell's lines are joined with "\n": a header label wider
 *     than its 7 pt column breaks at a space;
 *   - a standards-table cell's lines are joined with " " (it wraps at spaces).
 *
 * Deliberate differences from the Excel (owner decisions 2026-10-26; 1b
 * asserts each, and anything else that differs fails test 1):
 *   - the Force data-record frame replaces the Excel's three-block sheet
 *     header: company header from Company settings, "Page x of y", the
 *     job-info rows with Cal. Date on every page, the Reviewer's signature
 *     image, an empty footer; dates "September 11, 2026"; Recorded by = the
 *     Job's Staff; Recorded Date = the calibration date; Reviewed By / Reviewed
 *     Date from the Reviewer's signature;
 *   - Raw Data: the Standard column is added; the run temperatures sit in a
 *     Start Temp. row over and an End Temp. row under Reading Position 1-3
 *     (the Excel: a Round 1-3 block); no %RH; the "Machine Resolution" line;
 *     the direction's free Remark;
 *   - Relative Error: the Error (mm) column is added; "Felative Error 2" ->
 *     "Relative Error 2"; the reported error is the run with the largest |e%|,
 *     sign kept (the Excel: a signed MAX); the Average is not truncated; the
 *     class table is the full ASTM E2309-20 Table 1 in mm and %; the Excel's
 *     Classify columns Q-T are not printed;
 *   - Uncertainty Budget: "Uncetainty" -> "Uncertainty"; spec section 5
 *     columns: U_std, Bias_std, u_bias and CMC added, u_temp, u_int and u_rep
 *     dropped; u_sd with the 3 (the Excel n-1), u_cal k=2 (the Excel k=1),
 *     u_res with 2, v_eff capped at 1,000,000, Report U = max(U %, CMC)
 *     rounded up to 2 significant figures; "v_eff" for the Greek nu.
 *
 * Visual check: with PHASE65B_PDF_DIR set, test 4 also writes the golden and
 * the 20-point PDFs (real jsPDF, real Sarabun) into that folder. Unset, it
 * writes nothing.
 *
 * `vitest.config` includes only `src/**`, so this test sits next to the 54C3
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
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, recordCheckboxIds } from '../recorderTemplateValidation';
import { RECORD_DATE_KEYS } from '../pdfDataResolver';
import { declaredRecordTableColumnWidths } from '../pdf-renderers/renderRecordTable';
import { CROSSHEAD_RECORD_INPUTS } from './fixtures/crossheadE2309Template';
import { CROSSHEAD_CERT_TEMPLATE } from './fixtures/crossheadE2309CertificateTemplate';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import {
  CROSSHEAD_DATA_RECORD_TEMPLATE_NAME,
  DATA_RECORD_TABLES,
  JOB_INFO_COLUMNS,
  RAW_DATA_TABLE,
  REL_ERR_TABLE,
  REQUIRED_BLOCK_IDS,
  STATIC_TEXT,
  UNC_BUDGET_TABLE,
  buildCrossheadDataRecordPdfTemplate,
  buildPdfTemplateDocument,
  createCrossheadDataRecordPdfTemplate,
  inspectionTexts,
  missingFromRecorderTemplate,
  parseArgs,
  type ScriptDb,
} from '../../../scripts/createCrossheadDataRecordPdfTemplate';
import type { PdfElement, PdfTemplate, RecordTableElement } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecordDirectionData, RecordRow, RoundEnvironment } from '../../types';

// ── The characters (String.fromCharCode, so no editor can change them) ─────

const ch = (code: number) => String.fromCharCode(code);
const DEGREE = ch(0x00b0); // °
const PLUS_MINUS = ch(0x00b1); // ±
const SQRT = ch(0x221a); // √
const TIMES = ch(0x00d7); // ×
const EN_DASH = ch(0x2013); // –
const ARROW = ch(0x2192); // →
const CELSIUS = ch(0x2103); // ℃ (one character)
const NU = ch(0x03bd); // ν
const ELLIPSIS = ch(0x2026); // …

const FONTS = resolve(__dirname, '../../../public/fonts');

// ── The record (phase64cCrossheadCertificatePdfTemplate.test.ts, on Rev.2) ──

const TEMPLATE = CROSSHEAD_REV2_TEMPLATE;
const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');

const STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062 } },
};

/** Spec section 9 row inputs, A: B1, B2, B3 (row 175 reading 2 kept as in the Excel). */
const SPEC_INPUTS: Array<[number, number, number, number]> = [
  [25, 25.0018, 25.0022, 25.00232],
  [50, 49.99736, 49.99778, 49.99784],
  [75, 74.96082, 74.96098, 74.9612],
  [100, 99.92809, 99.92852, 99.92866],
  [125, 124.91779, 124.91833, 124.91866],
  [150, 149.93011, 149.93142, 149.93154],
  [175, 174.94715, 174.974749, 174.94786],
  [200, 199.9436, 199.94444, 199.94462],
  [225, 224.91574, 224.9159, 224.91608],
  [275, 274.86736, 274.86789, 274.8678],
  [300, 299.88228, 299.88244, 299.88326],
];
/** 20 points: the 11, then the first 9 again. */
const TWENTY_INPUTS = [...SPEC_INPUTS, ...SPEC_INPUTS.slice(0, 9)];

const rowsOf = (inputs: Array<[number, number, number, number]>): RecordRow[] =>
  inputs.map(([PT, B1, B2, B3]) => ({ M_PT: PT, M_STD: DMN_001, M_B1: B1, M_B2: B2, M_B3: B3 }));

type DirectionId = 'AS' | 'DS';
const DIR_NAME: Record<DirectionId, string> = { AS: 'Ascending', DS: 'Descending' };

const CHECKBOX_IDS = recordCheckboxIds(TEMPLATE);
/** ASC, DES and INS1-6 all ticked. */
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(CHECKBOX_IDS.map((id) => [id, true]));

/** Rounds 1-12 all 26.4 C (spec section 9). */
const ROUNDS_26_4 = Array(12).fill(26.4) as number[];

/**
 * One direction as commit freezes it: the evaluated rows, the effective r and
 * the filled blocks (`reportText`), evaluated by the app's own evaluateMockup.
 */
function committedDirection(current: DirectionId, inputs = SPEC_INPUTS, rounds = ROUNDS_26_4): RecordDirectionData {
  const environment: RoundEnvironment[] = rounds.map((temperatureC, i) => ({ roundIndex: i + 1, temperatureC }));
  const env = environmentToEnvMap(
    environment,
    null,
    { uucResolution: '0.01', uucUnit: 'mm' },
    { checkboxIds: CHECKBOX_IDS, values: ALL_TICKED },
    { directionIds: directionIds(TEMPLATE), current },
  );
  const rawRows = rowsOf(inputs);
  const result = evaluateMockup(TEMPLATE, rawRows, env, STANDARDS, {}, {
    DIR_NAME: DIR_NAME[current],
    DIR_UNIT: '',
    UUC_UNIT: 'mm',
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
    uucUnit: 'mm',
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

/**
 * Job SCS-CAL-26040 (the 64C record): reviewed with a signature and Position,
 * Job Staff set, the six inspection boxes ticked. The ID and the accessory are
 * this test's choice (the accessory is long, so it wraps).
 */
function goldenRecord(directions: Record<string, RecordDirectionData>, overrides: Record<string, unknown> = {}): CalibrationRecord {
  return {
    id: 'rec-65b',
    recordNumber: 'CHD-001',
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
        name: 'UTM - Crosshead Displacement',
        manufacturer: 'Zwick/Roell',
        model: 'Z050',
        serialNumber: '748487',
        assetTag: '-',
        accessories: 'Load Cell 50 kN, Model: Xforce K, Serial No.:834479',
        resolution: '0.01',
        unit: 'mm',
        certificateNumber: 'SCS-CHD-26023',
        calibrationDate: '2026-09-11',
        calibrationMethods: 'SCS-CP-03',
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
const CROSSHEAD = { id: TEMPLATE.id, name: TEMPLATE.name, directions: TEMPLATE.directions, recordInputs: TEMPLATE.recordInputs };
const DATA_RECORD = buildCrossheadDataRecordPdfTemplate(CROSSHEAD);
const allElements = (t: Omit<PdfTemplate, 'id'>) => t.pages!.flatMap((p) => p.elements);

// ── The harness ─────────────────────────────────────────────────────────────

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

// ── The expected text ───────────────────────────────────────────────────────
//
// The rows are the planner's (PHASE_65B_PROMPT Task 3), written out literally.

const words = (line: string) => line.trim().split(/\s+/);
const STD = 'CAL-DMN-001 - Digital Indicator';

/** Raw Data: Position, B1, B2, B3, Average (the Standard cell is added below). */
const RAW_ROWS = [
  '25 25.00180 25.00220 25.00232 25.00211',
  '50 49.99736 49.99778 49.99784 49.99766',
  '75 74.96082 74.96098 74.96120 74.96100',
  '100 99.92809 99.92852 99.92866 99.92842',
  '125 124.91779 124.91833 124.91866 124.91826',
  '150 149.93011 149.93142 149.93154 149.93102',
  '175 174.94715 174.97475 174.94786 174.95659',
  '200 199.94360 199.94444 199.94462 199.94422',
  '225 224.91574 224.91590 224.91608 224.91591',
  '275 274.86736 274.86789 274.86780 274.86768',
  '300 299.88228 299.88244 299.88326 299.88266',
].map(words);

/** Relative Error from Relative Resolution onwards: RESP, E1P, E2P, E3P, EP, EMM, RMM, RP, CLS. */
const REL_REST = [
  '0.04000 -0.00720 -0.00880 -0.00928 -0.00928 -0.00232 0.00052 0.00208 A',
  '0.02000 0.00528 0.00444 0.00432 0.00528 0.00264 0.00048 0.00096 A',
  '0.01333 0.05227 0.05205 0.05176 0.05227 0.03918 0.00038 0.00051 A',
  '0.01000 0.07196 0.07153 0.07139 0.07196 0.07191 0.00057 0.00057 A',
  '0.00800 0.06581 0.06538 0.06511 0.06581 0.08221 0.00087 0.00070 A',
  '0.00667 0.04662 0.04574 0.04566 0.04662 0.06989 0.00143 0.00095 A',
  '0.00571 0.03021 0.01443 0.02980 0.03021 0.05285 0.02760 0.01577 A',
  '0.00500 0.02821 0.02779 0.02770 0.02821 0.05640 0.00102 0.00051 A',
  '0.00444 0.03746 0.03739 0.03731 0.03746 0.08426 0.00034 0.00015 A',
  '0.00364 0.04826 0.04806 0.04810 0.04826 0.13264 0.00053 0.00019 A',
  '0.00333 0.03926 0.03920 0.03893 0.03926 0.11772 0.00098 0.00033 A',
].map(words);

/** Uncertainty Budget, UNC_BUDGET_TABLE order. */
const UNC_ROWS = [
  '25 3.40000E-03 3.10000E-02 2.72274E-04 1.57198E-04 1.70000E-03 1.96299E-03 1.78979E-02 4.08248E-03 1.85410E-02 1.00000E+06 2.00 0.03708 0.14833 0.36 0.36',
  '50 5.00000E-03 3.10000E-02 2.61534E-04 1.50997E-04 2.50000E-03 2.88675E-03 1.78979E-02 4.08248E-03 1.87512E-02 1.00000E+06 2.00 0.03750 0.07500 0.36 0.36',
  '75 7.50000E-03 4.65000E-02 1.90788E-04 1.10151E-04 3.75000E-03 4.33013E-03 2.68468E-02 4.08248E-03 2.77532E-02 1.00000E+06 2.00 0.05551 0.07401 0.21 0.21',
  '100 1.00000E-02 6.20000E-02 2.97041E-04 1.71497E-04 5.00000E-03 5.77350E-03 3.57957E-02 4.08248E-03 3.68288E-02 1.00000E+06 2.00 0.07366 0.07366 0.21 0.21',
  '125 1.25000E-02 7.75000E-02 4.39204E-04 2.53574E-04 6.25000E-03 7.21688E-03 4.47446E-02 4.08248E-03 4.59343E-02 1.00000E+06 2.00 0.09187 0.07350 0.21 0.21',
  '150 1.50000E-02 9.30000E-02 7.93242E-04 4.57979E-04 7.50000E-03 8.66025E-03 5.36936E-02 4.08248E-03 5.50557E-02 1.00000E+06 2.00 0.11011 0.07341 0.21 0.21',
  '175 1.75000E-02 1.08500E-01 1.57333E-02 9.08365E-03 8.75000E-03 1.01036E-02 6.26425E-02 4.08248E-03 6.48221E-02 5.18660E+03 2.00 0.12968 0.07410 0.21 0.21',
  '200 2.00000E-02 1.24000E-01 5.44426E-04 3.14325E-04 1.00000E-02 1.15470E-02 7.15914E-02 4.08248E-03 7.33173E-02 1.00000E+06 2.00 0.14664 0.07332 0.21 0.21',
  '225 2.25000E-02 1.39500E-01 1.70098E-04 9.82061E-05 1.12500E-02 1.29904E-02 8.05404E-02 4.08248E-03 8.24545E-02 1.00000E+06 2.00 0.16491 0.07329 0.21 0.21',
  '275 2.75000E-02 1.70500E-01 2.83608E-04 1.63741E-04 1.37500E-02 1.58771E-02 9.84382E-02 4.08248E-03 1.00737E-01 1.00000E+06 2.00 0.20147 0.07326 0.21 0.21',
  '300 3.00000E-02 1.86000E-01 5.25738E-04 3.03535E-04 1.50000E-02 1.73205E-02 1.07387E-01 4.08248E-03 1.09881E-01 1.00000E+06 2.00 0.21976 0.07325 0.21 0.21',
].map(words);

/** Row i of 20 points: the 11, then the first 9 again (every cell depends on its own row only). */
const twenty = <T>(rows: T[]) => [...rows, ...rows.slice(0, 9)];

const rawDataRow = ([pt, b1, b2, b3, avg]: string[]) => [pt, STD, b1, b2, b3, avg];
const relErrRow = (raw: string[], rest: string[]) => [raw[0], '0.01', ...raw.slice(1), ...rest];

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
  'SCS-CAL-26040', 'September 11, 2026', 'UTM - Crosshead Displacement', 'Zwick/Roell', 'Z050', '748487', '-',
  'Load Cell 50 kN, Model: Xforce K, Serial No.:834479', 'Nattawat Rooplor', 'September 11, 2026',
  ...(reviewed ? ['Test Reviewer', 'September 11, 2026'] : []),
];

/** The six inspection texts (Raw Data C4:C9 = the recorder template's labels). */
const INSPECTION = CROSSHEAD_RECORD_INPUTS.slice(0, 6).map((input) => input.label);

/** "Usage Standard Reference", as 54C1 'dataRecord' prints it, due dates in long form (65A2). */
const STANDARDS_TABLE = [
  'Standard ID', 'Name / Serial No. / Capacity', `Conversion Equation Coefficient (Input${ARROW}Output Unit)`,
  'Unit Conversion Used', 'Due Date (Next Cal.)',
  'CAL-TMP-001', `Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 ${DEGREE}C`, 'n/a', 'None', 'December 4, 2026',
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
  'Position', 'Standard', 'Reading Position 1', 'Reading Position 2', 'Reading Position 3', 'Reading Average',
  'mm', '-', 'mm', 'mm', 'mm', 'mm',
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
  'Measurement Results:', name, 'Machine Resolution: 0.01 mm',
  `Start Temp. (${DEGREE}C)`, ...temps.start,
  ...RAW_DATA_HEADER,
  ...rows.flatMap(rawDataRow),
  `End Temp. (${DEGREE}C)`, ...temps.end,
  'Note/Remark',
  ...(remark === undefined ? [] : [remark]),
];

const REL_ERR_HEADER = [
  'Position', 'Machine\nResolution', 'Reading\nPosition 1', 'Reading\nPosition 2', 'Reading\nPosition 3', 'Reading\nAverage',
  'Relative\nResolution', 'Relative\nError 1', 'Relative\nError 2', 'Relative\nError 3', 'Relative\nError', 'Error',
  'Read. Max. -\nRead. Min.', 'Relative\nRepeatability', 'Class of\nMachine',
  'mm', 'mm', 'mm', 'mm', 'mm', 'mm', '%', '%', '%', '%', '%', 'mm', 'mm', '%',
];

/** ASTM E2309-20 Table 1 (spec section 4), then the Excel's two foot lines. */
const CLASS_TABLE = [
  'Class of', 'Resolution', 'Error', 'Repeatability',
  'Machine', 'mm', '% of Reading', 'mm', '% of Displacement', 'mm', '% of Displacement',
  'A', `${PLUS_MINUS} 0.013`, `${PLUS_MINUS} 0.25`, `${PLUS_MINUS} 0.025`, `${PLUS_MINUS} 0.5`, `${PLUS_MINUS} 0.025`, `${PLUS_MINUS} 0.5`,
  'B', `${PLUS_MINUS} 0.038`, `${PLUS_MINUS} 0.5`, `${PLUS_MINUS} 0.075`, `${PLUS_MINUS} 1.0`, `${PLUS_MINUS} 0.075`, `${PLUS_MINUS} 1.0`,
  'C', `${PLUS_MINUS} 0.064`, `${PLUS_MINUS} 1.0`, `${PLUS_MINUS} 0.125`, `${PLUS_MINUS} 2.0`, `${PLUS_MINUS} 0.125`, `${PLUS_MINUS} 2.0`,
  'D', `${PLUS_MINUS} 0.13`, `${PLUS_MINUS} 1.5`, `${PLUS_MINUS} 0.25`, `${PLUS_MINUS} 3.0`, `${PLUS_MINUS} 0.25`, `${PLUS_MINUS} 3.0`,
  'Remark: Resolution is not criteria for classification when speed application only, is verified.',
  'Reference: ASTM E2309/E2309M',
];

/** Relative Error, one direction. */
const REL_ERR_PAGE = (page: number, of: number, name: string, raw = RAW_ROWS, rest = REL_REST) => [
  ...HEADER(page, of),
  ...JOB_INFO(),
  'Relative Error:', name,
  ...REL_ERR_HEADER,
  ...raw.flatMap((row, i) => relErrRow(row, rest[i])),
  ...CLASS_TABLE,
];

const UNC_HEADER = [
  'Position', 'U_std', 'Bias_std', 'S.D.', 'u_sd', 'u_cal', 'u_drift', 'u_bias', 'u_res', 'u_c', 'v_eff', 'k', 'U', 'U', 'CMC', 'Report U',
  'Distribution\nType', '-', '-', '-', 'A, Normal', 'B, Normal', 'B,\nRectangular', 'B,\nRectangular', 'B,\nRectangular', '-', '-',
  'at C.F. Lv.', '-', '-', '-', '-',
  'Distribution\nFactor', '-', '-', '-', `${SQRT}3`, 'k=2', `${SQRT}3`, `${SQRT}3`, `${SQRT}3 ${TIMES}${SQRT}2`, '-', '-', '95.45%',
  '-', '-', '-', '-',
  'mm', 'mm', 'mm', 'mm', 'mm', 'mm', 'mm', 'mm', 'mm', 'mm', '-', '-', 'mm', '%', '%', '%',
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

// ── 1. The SCS-CAL-26040 record ─────────────────────────────────────────────

describe('1. the SCS-CAL-26040 record, both directions', () => {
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
    for (const text of ['{DIR_UNIT}', '::', ELLIPSIS, 'Felative', 'Uncetainty', NU]) expect([text, all.includes(text)]).toEqual([text, false]);
    expect(s.clips).toBe(0); // no standards-table cell clipped
    // Every record-table text at 7 pt: no table had to shrink.
    const recordSizes = s.texts.filter((t) => t.table?.kind === 'record').map((t) => t.size);
    expect([Math.min(...recordSizes), Math.max(...recordSizes)]).toEqual([7, 7]);
  });

  it('the run temperatures print "26.4" six times on each Raw Data page', async () => {
    await render(goldenRecord(BOTH()));
    for (const page of [2, 3]) expect(pageTexts(page).filter((t) => t === '26.4')).toHaveLength(6);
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
    /** Row `row` (0 = 25 mm) of a table on page n, after its header. */
    const rowOf = (page: number, table: string, headerCells: number, columns: number, row: number) =>
      cells(page, table).slice(headerCells + columns * row, headerCells + columns * (row + 1));

    it('the frame: company header, Page x of 7, the job-info rows on every page, an empty footer', () => {
      for (const [i, page] of pages.entries()) {
        expect(page.slice(0, 5)).toEqual(HEADER(i + 1, 7));
        expect(page.slice(5, 5 + JOB_INFO().length)).toEqual(JOB_INFO());
      }
      for (let n = 1; n <= 7; n++) expect(drawn.has(`cd-p${n}-footer`)).toBe(false);
    });

    it('dates in long form; Recorded by = Job Staff; Recorded Date = calibration date; Reviewed By / Date from the signature', async () => {
      for (let n = 1; n <= 7; n++) {
        const p = `cd-p${n}`;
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
      expect([later.get('cd-p4-job-cal-date'), later.get('cd-p4-job-recorded-date'), later.get('cd-p4-job-reviewed-date')])
        .toEqual(['September 10, 2026', 'September 10, 2026', 'September 12, 2026']);
    });

    it('Raw Data: the Standard column is added; temperatures in Start / End rows; no %RH; the RES line; Note/Remark', () => {
      for (const [page, p] of [[2, 'cd-p2'], [3, 'cd-p3']] as const) {
        const table = cells(page, `${p}-table`);
        expect(table[1]).toBe('Standard');
        expect(RAW_ROWS.map((_, row) => rowOf(page, `${p}-table`, RAW_DATA_HEADER.length, 6, row)[1])).toEqual(Array(11).fill(STD));
        const texts = pages[page - 1];
        expect(texts.indexOf(`Start Temp. (${DEGREE}C)`)).toBe(texts.indexOf('Position') - 4);
        expect(texts.indexOf(`End Temp. (${DEGREE}C)`)).toBe(texts.indexOf('Note/Remark') - 4);
        expect(texts.join('\n')).not.toMatch(/RH|Humidity|Round/);
        expect(drawn.get(`${p}-resolution`)).toBe('Machine Resolution: 0.01 mm');
        expect(drawn.get(`${p}-remark-label`)).toBe('Note/Remark');
        expect(drawn.has(`${p}-remark`)).toBe(false); // blank remark: nothing
      }
    });

    it('Relative Error: Error (mm) added; "Relative Error 2"; the largest |e%| with its sign; the Average not truncated', () => {
      const table = cells(4, 'cd-p4-table');
      expect([table[11], table[15 + 11]]).toEqual(['Error', 'mm']); // label row, then its unit in the unit row
      expect(table[8]).toBe('Relative\nError 2'); // the Excel: "Felative Error 2"
      const row25 = rowOf(4, 'cd-p4-table', REL_ERR_HEADER.length, 15, 0);
      // E1P, E2P, E3P, then the reported EP: the run with the largest |e%| (run 3), sign kept; the Excel's signed MAX is -0.00720.
      expect(row25.slice(7, 11)).toEqual(['-0.00720', '-0.00880', '-0.00928', '-0.00928']);
      expect(row25[11]).toBe('-0.00232'); // Error (mm) from the same run
      // Row 175: (174.94715 + 174.974749 + 174.94786) / 3 = 174.9565863…: rounded, the Excel's TRUNC gives 174.95658.
      expect(rowOf(4, 'cd-p4-table', REL_ERR_HEADER.length, 15, 6)[5]).toBe('174.95659');
    });

    it('Relative Error: the full ASTM 2020 class table in mm and %; the Excel\'s Classify columns Q-T not printed', () => {
      for (const page of [4, 5]) expect(pages[page - 1].slice(-CLASS_TABLE.length)).toEqual(CLASS_TABLE);
      expect(REL_ERR_TABLE.columns).toHaveLength(15);
      expect(cells(4, 'cd-p4-table')).toHaveLength(REL_ERR_HEADER.length + 15 * 11);
      expect(pages.join('\n')).not.toMatch(/Classify/);
    });

    it('Uncertainty Budget: spec section 5 columns; no u_temp, u_int, u_rep; √3, k=2, √3 ×√2; v_eff capped; Report U = max(U %, CMC) up', () => {
      const header = cells(6, 'cd-p6-table').slice(0, 16);
      expect(header).toEqual(['Position', 'U_std', 'Bias_std', 'S.D.', 'u_sd', 'u_cal', 'u_drift', 'u_bias', 'u_res', 'u_c', 'v_eff', 'k', 'U', 'U', 'CMC', 'Report U']);
      expect(pages.join('\n')).not.toMatch(/u_temp|u_int|u_rep/);
      const factors = cells(6, 'cd-p6-table').slice(32, 48);
      expect([factors[4], factors[5], factors[8]]).toEqual([`${SQRT}3`, 'k=2', `${SQRT}3 ${TIMES}${SQRT}2`]);
      const rows = UNC_ROWS.map((_, row) => rowOf(6, 'cd-p6-table', UNC_HEADER.length, 16, row));
      expect(rows.map((r) => r[10]).filter((nu) => nu !== '1.00000E+06')).toEqual(['5.18660E+03']); // only row 175 under the cap
      expect(rows[0].slice(13)).toEqual(['0.14833', '0.36', '0.36']); // U % 0.14833 < CMC 0.36
      expect(rows[2].slice(13)).toEqual(['0.07401', '0.21', '0.21']);
      expect(drawn.get('cd-p6-title')).toBe('Uncertainty Budgets (let weighting factor (c) = 1)'); // the Excel: "Uncetainty"
    });
  });
});

// ── 2. One direction, run temperatures, a free remark, a Draft ──────────────

/** Rounds 1-6 Ascending, 7-12 Descending (65A). */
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

  it('varied rounds: each direction prints its own runs, each value over / under its own Reading Position column', async () => {
    await render(goldenRecord({ AS: committedDirection('AS', SPEC_INPUTS, VARIED_ROUNDS), DS: committedDirection('DS', SPEC_INPUTS, VARIED_ROUNDS) }));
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
      for (const [kind, values] of [['start', temps.start], ['end', temps.end]] as const) {
        values.forEach((text, run) => {
          const el = elements.find((e) => e.id === `cd-p${page}-${kind}-temp-${run + 1}`)!;
          const column = 2 + run; // Reading Position 1, 2, 3
          expect({ id: el.id, drawn: drawn.get(el.id), x: el.x, end: el.x + el.width!, align: el.align })
            .toEqual({ id: el.id, drawn: text, x: xs[column], end: xs[column] + widths[column] - 4, align: 'right' });
          // The drawn text ends where the column's numbers end.
          const t = hoisted.state.texts.find((x) => x.el === el.id)!;
          expect(t.x).toBeCloseTo(xs[column] + widths[column] - 4, 6);
        });
      }
      // Start over the table, End directly under its box.
      expect(elements.find((e) => e.id === `cd-p${page}-start-temp-1`)!.y + 11).toBeLessThanOrEqual(table.y);
      expect(elements.find((e) => e.id === `cd-p${page}-end-temp-1`)!.y).toBe(table.y + table.height!);
    }
  });

  it('a free remark typed on Descending prints under "Note/Remark" on the Raw Data Descending page only', async () => {
    const remark = 'Crosshead stopped once at 175 mm; run 2 repeated after a 10 minute pause.';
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
      expect([drawn.has(`cd-p${n}-job-reviewed-by`), drawn.has(`cd-p${n}-job-reviewed-date`)]).toEqual([false, false]);
    }
    expect(hoisted.state.images).toEqual(Array.from({ length: 7 }, (_, page) => page)); // the logo only
  });

  it('a Draft whose inspection boxes are untouched: exactly the six INS keys are missing data (absent, not false)', async () => {
    const result = await render(goldenRecord(BOTH(), { status: 'draft', reviewerSignature: undefined, recordInputs: {} }));
    expect(result.missingData.map((m) => m.dataSource)).toEqual([1, 2, 3, 4, 5, 6].map((i) => `record.recordInputs.INS${i}`));
    // Without Continue they print nothing.
    expect([1, 2, 3, 4, 5, 6].map((i) => drawnByElement().get(`cd-p1-ins${i}`))).toEqual(Array(6).fill(undefined));
  });

  it('an unticked box prints "Abnormal"', async () => {
    await render(goldenRecord(BOTH(), { recordInputs: { ...ALL_TICKED, INS5: false } }));
    expect([1, 2, 3, 4, 5, 6].map((i) => drawnByElement().get(`cd-p1-ins${i}`)))
      .toEqual(['Normal', 'Normal', 'Normal', 'Normal', 'Abnormal', 'Normal']);
  });
});

// ── 3. Twenty calibration points ────────────────────────────────────────────

const TWENTY = () => ({ AS: committedDirection('AS', TWENTY_INPUTS), DS: committedDirection('DS', TWENTY_INPUTS) });
const TWENTY_PAGES = () => [
  RAW_DATA_FRONT(7),
  RAW_DATA_PAGE(2, 7, 'Ascending', twenty(RAW_ROWS)),
  RAW_DATA_PAGE(3, 7, 'Descending', twenty(RAW_ROWS)),
  REL_ERR_PAGE(4, 7, 'Ascending', twenty(RAW_ROWS), twenty(REL_REST)),
  REL_ERR_PAGE(5, 7, 'Descending', twenty(RAW_ROWS), twenty(REL_REST)),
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

// ── 4. The real jsPDF and the real Sarabun ──────────────────────────────────

describe('4. printed with the REAL jsPDF and the REAL Sarabun', () => {
  async function renderReal(record: CalibrationRecord, file: string) {
    hoisted.state.useReal = true;
    try {
      const result = await render(record);
      const dir = process.env.PHASE65B_PDF_DIR;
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

// ── 5. The template's shape ─────────────────────────────────────────────────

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
    ['AS / DS', CROSSHEAD, 'AS', 'DS'],
    ['other ids, other order', ODD_IDS, 'ASC7', 'DSC9'],
  ] as const)('%s: name, scope, A4 landscape, 7 pages by sheet with their rules', (_name, rt, ascending, descending) => {
    const t = buildCrossheadDataRecordPdfTemplate(rt);
    expect(t.name).toBe(CROSSHEAD_DATA_RECORD_TEMPLATE_NAME);
    expect(t.name).toBe('Crosshead Displacement ASTM E2309 Data Record');
    expect(t.scope).toBe('calibrationDataRecords');
    expect(t.pageSize).toBe('A4');
    expect(t.orientation).toBe('landscape');
    expect(t.pages!.map((p) => [p.id, p.pageNumber, p.pageSize, p.orientation])).toEqual(
      [1, 2, 3, 4, 5, 6, 7].map((n) => [`cd-page-${n}`, n, 'A4', 'landscape']),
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
    const t = buildCrossheadDataRecordPdfTemplate(ODD_IDS);
    const tables = allElements(t).filter((el) => el.type === 'record-table') as RecordTableElement[];
    const plan: Array<[string, string, typeof RAW_DATA_TABLE, number, number]> = [
      ['cd-p2-table', 'ASC7', RAW_DATA_TABLE, 100, 400], ['cd-p3-table', 'DSC9', RAW_DATA_TABLE, 100, 400],
      ['cd-p4-table', 'ASC7', REL_ERR_TABLE, 84, 404], ['cd-p5-table', 'DSC9', REL_ERR_TABLE, 84, 404],
      ['cd-p6-table', 'ASC7', UNC_BUDGET_TABLE, 84, 452], ['cd-p7-table', 'DSC9', UNC_BUDGET_TABLE, 84, 452],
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
  });

  it('the columns, header rows and number formats exactly as the prompt lists them; the unit is "mm", never {DIR_UNIT}', () => {
    const row = (texts: string[]) => ({ cells: texts.map((text) => ({ text })) });
    const f = (format: object, keys: string[]) => Object.fromEntries(keys.map((key) => [key, format]));
    expect(RAW_DATA_TABLE.columns).toEqual(['M_PT', 'M_STD', 'M_B1', 'M_B2', 'M_B3', 'M_BAVG']);
    expect(RAW_DATA_TABLE.headerRows).toEqual([
      row(['Position', 'Standard', 'Reading Position 1', 'Reading Position 2', 'Reading Position 3', 'Reading Average']),
      row(['mm', '-', 'mm', 'mm', 'mm', 'mm']),
    ]);
    expect(RAW_DATA_TABLE.columnNumberFormat).toEqual(f({ decimals: 5 }, ['M_B1', 'M_B2', 'M_B3', 'M_BAVG']));

    expect(REL_ERR_TABLE.columns).toEqual([
      'M_PT', 'M_RESM', 'M_B1', 'M_B2', 'M_B3', 'M_BAVG', 'M_RESP', 'M_E1P', 'M_E2P', 'M_E3P', 'M_EP', 'M_EMM', 'M_RMM', 'M_RP', 'M_CLS',
    ]);
    expect(REL_ERR_TABLE.headerRows).toEqual([
      { cells: [...row(REL_ERR_HEADER.slice(0, 14)).cells, { text: 'Class of\nMachine', rowSpan: 2 }] },
      row(['mm', 'mm', 'mm', 'mm', 'mm', 'mm', '%', '%', '%', '%', '%', 'mm', 'mm', '%']),
    ]);
    expect(REL_ERR_TABLE.columnNumberFormat).toEqual({
      M_RESM: { decimals: 0, mode: 'uucResolution' },
      ...f({ decimals: 5 }, ['M_B1', 'M_B2', 'M_B3', 'M_BAVG', 'M_RESP', 'M_E1P', 'M_E2P', 'M_E3P', 'M_EP', 'M_EMM', 'M_RMM', 'M_RP']),
    });

    expect(UNC_BUDGET_TABLE.columns).toEqual([
      'M_PT', 'M_USTD', 'M_BSTD', 'M_SD', 'M_USD', 'M_UCAL', 'M_UDRIFT', 'M_UBIAS', 'M_URES', 'M_UC', 'M_NU', 'M_K', 'M_UMM', 'M_UP', 'M_CMC', 'M_REPU',
    ]);
    expect(UNC_BUDGET_TABLE.headerRows).toEqual([0, 1, 2, 3].map((r) => row(UNC_HEADER.slice(16 * r, 16 * (r + 1)))));
    expect(UNC_BUDGET_TABLE.columnNumberFormat).toEqual({
      ...f({ decimals: 5, scientific: true }, ['M_USTD', 'M_BSTD', 'M_SD', 'M_USD', 'M_UCAL', 'M_UDRIFT', 'M_UBIAS', 'M_URES', 'M_UC', 'M_NU']),
      M_K: { decimals: 2 },
      ...f({ decimals: 5 }, ['M_UMM', 'M_UP']),
      M_REPU: { decimals: 0, mode: 'significant2' },
    });
    // A header line joined back is the prompt's label: every "\n" stands where a space was.
    const joined = [...REL_ERR_HEADER, ...UNC_HEADER].map((label) => label.replace(/\n/g, ' '));
    expect(joined).toContain('Read. Max. - Read. Min.');
    expect(joined).toContain('B, Rectangular');
    expect(JSON.stringify(DATA_RECORD)).not.toContain('{DIR_UNIT}');
  });

  it('every text under or over a table lies inside its column, ending (numbers) or starting (labels) at the cells\' padding', () => {
    for (const page of DATA_RECORD.pages!) {
      const table = page.elements.find((el) => el.type === 'record-table') as RecordTableElement | undefined;
      if (!table) continue;
      const widths = declaredRecordTableColumnWidths(table.columns!, table.width!, table.columnWidthMode, table.columnWidthPercents)!;
      const xs = widths.map((_, i) => table.x + widths.slice(0, i).reduce((a, b) => a + b, 0));
      const aligned = page.elements.filter((el) => /^cd-p\d+-(start-temp|end-temp)-/.test(el.id));
      expect(aligned).toHaveLength(/p[23]-table/.test(table.id) ? 8 : 0);
      for (const el of aligned) {
        const i = xs.findIndex((x, c) => el.x >= x - 1e-9 && el.x < x + widths[c]);
        const right = el.align === 'right';
        expect({ id: el.id, column: i, x: el.x, end: el.x + el.width! }).toEqual({
          id: el.id,
          column: el.id.endsWith('label') ? 1 : 1 + Number(el.id.slice(-1)),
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
    }
  });

  it('the job-info columns: Force keys, Cal. Date on every page, 76 pt date boxes, 724 pt in all, then the signature', () => {
    expect(JOB_INFO_COLUMNS.map((c) => [c.label, c.key])).toEqual([
      ['Request No.', 'record.contextSnapshot.job.jobId'],
      ['Cal. Date', 'record.contextSnapshot.item.calibrationDate'],
      ['UUC Name', 'record.contextSnapshot.item.name'],
      ['Manufact.', 'record.contextSnapshot.item.manufacturer'],
      ['Model', 'record.contextSnapshot.item.model'],
      ['S/N', 'record.contextSnapshot.item.serialNumber'],
      ['ID', 'record.contextSnapshot.item.assetTag'],
      ['Accessory', 'record.contextSnapshot.item.accessories'],
      ['Recorded by', 'record.contextSnapshot.job.assignedStaffName'],
      ['Recorded Date', 'record.contextSnapshot.item.calibrationDate'],
      ['Reviewed By', 'record.reviewerSignature.signerName'],
      ['Reviewed Date', 'record.reviewerSignature.signedDate'],
    ]);
    expect(JOB_INFO_COLUMNS.reduce((sum, c) => sum + c.width, 0)).toBe(802 - 78);
    expect(JOB_INFO_COLUMNS.filter((c) => /Date/.test(c.label)).map((c) => c.width)).toEqual([76, 76, 76]);
    for (const page of DATA_RECORD.pages!) {
      const p = `cd-p${page.pageNumber}`;
      expect(page.elements.filter((el) => /-job-[a-z-]+$/.test(el.id) && !el.id.endsWith('-label'))).toHaveLength(12);
      const signature = page.elements.find((el) => el.id === `${p}-reviewer-signature`)!;
      expect([signature.x, signature.y, signature.width, signature.height]).toEqual([748, 36, 74, 30]);
    }
  });

  it('element ids and page ids are unique', () => {
    const ids = allElements(DATA_RECORD).map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => /^cd-p[1-7]-/.test(id))).toBe(true);
    expect(new Set(DATA_RECORD.pages!.map((p) => p.id)).size).toBe(7);
  });

  it('every font is Sarabun: text elements, every record-table style, the standards table', () => {
    const els = allElements(DATA_RECORD);
    for (const el of els.filter((e) => e.type === 'text')) expect([el.id, el.font]).toEqual([el.id, 'Sarabun']);
    for (const el of els.filter((e) => e.type === 'record-table')) {
      expect([el.headerStyle?.font, el.cellStyle?.font, el.sectionHeaderStyle?.font]).toEqual(['Sarabun', 'Sarabun', 'Sarabun']);
    }
    expect(els.filter((e) => e.type === 'standards-table').map((el) => [el.id, el.font, el.fontSize, el.columnsLayout, el.dueDateFormat, el.showManufacturer, el.width, el.height]))
      .toEqual([['cd-p1-standards', 'Sarabun', 8, 'dataRecord', 'MMMM D, YYYY', undefined, 802, 350]]);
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

  it('INS1–INS6 print Normal / Abnormal; their texts are the recorder template\'s labels, byte for byte', () => {
    const page1 = DATA_RECORD.pages![0].elements;
    for (let i = 1; i <= 6; i++) {
      const el = page1.find((e) => e.id === `cd-p1-ins${i}`)!;
      expect([el.dataSource?.key, el.booleanText]).toEqual([`record.recordInputs.INS${i}`, { true: 'Normal', false: 'Abnormal' }]);
      expect(page1.find((e) => e.id === `cd-p1-ins${i}-text`)!.staticText).toBe(CROSSHEAD_RECORD_INPUTS[i - 1].label);
    }
    expect(inspectionTexts(TEMPLATE)).toEqual(INSPECTION);
    // The script types no Thai: every Thai character in the template came from the recorder template.
    const scriptSource = readFileSync(resolve(__dirname, '../../../scripts/createCrossheadDataRecordPdfTemplate.ts'), 'utf8');
    expect(/[฀-๿]/.test(scriptSource)).toBe(false);
    expect(/[^\x00-\x7f]/.test(scriptSource.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''))).toBe(false); // no non-ASCII outside comments
  });

  it('INS labels are read when the script runs: another label prints; a missing INS id throws, naming it', () => {
    const relabelled = TEMPLATE.recordInputs!.map((input) => (input.id === 'INS2' ? { ...input, label: 'Frame straight.' } : input));
    const t = buildCrossheadDataRecordPdfTemplate({ ...CROSSHEAD, recordInputs: relabelled });
    expect(t.pages![0].elements.find((e) => e.id === 'cd-p1-ins2-text')!.staticText).toBe('Frame straight.');
    const without = (ids: string[]) => TEMPLATE.recordInputs!.filter((input) => !ids.includes(input.id));
    expect(() => buildCrossheadDataRecordPdfTemplate({ ...CROSSHEAD, recordInputs: without(['INS4']) })).toThrow(/no record input INS4 /);
    expect(() => buildCrossheadDataRecordPdfTemplate({ ...CROSSHEAD, recordInputs: without(['INS1', 'INS6']) })).toThrow(/INS1, INS6/);
    expect(() => buildCrossheadDataRecordPdfTemplate({ ...CROSSHEAD, recordInputs: undefined })).toThrow(/INS1, INS2, INS3, INS4, INS5, INS6/);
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

  it('the static texts: the class table and the two foot lines, as the prompt writes them', () => {
    expect([...STATIC_TEXT.classHeader1, ...STATIC_TEXT.classHeader2, ...STATIC_TEXT.classRows.flat(), STATIC_TEXT.remark, STATIC_TEXT.reference])
      .toEqual(CLASS_TABLE);
    const p4 = DATA_RECORD.pages![3].elements;
    // A colSpan header is centred over its two columns.
    const resolution = p4.find((e) => e.id === 'cd-p4-class-h1-1')!;
    const mm = p4.find((e) => e.id === 'cd-p4-class-h2-1')!;
    const percent = p4.find((e) => e.id === 'cd-p4-class-h2-2')!;
    expect([resolution.align, resolution.x, resolution.x + resolution.width!]).toEqual(['center', mm.x, percent.x + percent.width!]);
    expect(p4.filter((e) => e.id.includes('-class-') && e.type === 'text').every((e) => e.fontSize === 7)).toBe(true);
    expect(p4.filter((e) => e.type === 'line')).toHaveLength(3);
  });

  it('the value blocks name their page\'s direction; no element binds another key family', () => {
    const t = buildCrossheadDataRecordPdfTemplate(ODD_IDS);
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
      expect(() => buildCrossheadDataRecordPdfTemplate({ ...CROSSHEAD, directions } as any))
        .toThrow(/exactly two directions, labelled "Ascending" and "Descending"/);
    }
  });

  describe('read back through pdfTemplateService', () => {
    beforeEach(() => {
      store().clear();
      setDocSpy().mockClear();
    });

    it('createTemplate → getTemplate keeps every page, element, rule, table setting and font', async () => {
      const built = buildCrossheadDataRecordPdfTemplate(ODD_IDS);
      const id = await pdfTemplateService.createTemplate(built);
      const read = (await pdfTemplateService.getTemplate(id))!;

      expect(read.name).toBe(CROSSHEAD_DATA_RECORD_TEMPLATE_NAME);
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

// ── 6. The run ─────────────────────────────────────────────────────────────

describe('6. createCrossheadDataRecordPdfTemplate (the run)', () => {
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
  const REV2 = {
    name: CROSSHEAD.name,
    status: 'published',
    version: 1,
    directions: TEMPLATE.directions,
    recordInputs: TEMPLATE.recordInputs,
    sections: TEMPLATE.sections,
    reportBlocks: TEMPLATE.reportBlocks,
  };
  const elementCount = allElements(DATA_RECORD).length;

  beforeEach(() => {
    store().clear();
    writes = [];
    seed(`recorderTemplates/${CROSSHEAD.id}`, REV2);
    seed('recorderTemplates/force', { name: 'Force ISO 7500-1 Rev.3', status: 'published', version: 1 });
    seed('pdf_templates/existing', { name: 'Crosshead Displacement ASTM E2309 Certificate', scope: 'calibrationRecords' });
  });

  const run = (apply: boolean, name = CROSSHEAD.name) =>
    createCrossheadDataRecordPdfTemplate(adminDb(), { recorderTemplateName: name, apply });

  it('report only by default: the ids, the 7 pages with their rules and element counts, and nothing written', async () => {
    const before = snapshot();
    const outcome = await run(false);
    expect(outcome.kind).toBe('report');
    const ascending = 'only when Ascending (AS) was performed';
    const descending = 'only when Descending (DS) was performed';
    expect(outcome.lines).toEqual([
      'Recorder template: Crosshead Displacement ASTM E2309 Rev.2 (id crosshead-astm-e2309-rev2)',
      'Ascending:         id AS',
      'Descending:        id DS',
      'PDF template:      Crosshead Displacement ASTM E2309 Data Record (scope calibrationDataRecords, A4 landscape)',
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
    expect(writes[0].data.name).toBe('Crosshead Displacement ASTM E2309 Data Record');
    expect(writes[0].data.scope).toBe('calibrationDataRecords');
    expect(writes[0].data.orientation).toBe('landscape');
    expect(writes[0].data.pages).toHaveLength(7);
    expect(writes[0].data.pages[1].directionRule).toEqual({ directionId: 'AS', when: 'performed' });
    expect(outcome.lines).toContain(`Written: pdf_templates/${writes[0].id}`);
    // The other documents are untouched.
    expect(store().get('pdf_templates/existing')!.data).toEqual({ name: 'Crosshead Displacement ASTM E2309 Certificate', scope: 'calibrationRecords' });
    expect(store().get(`recorderTemplates/${CROSSHEAD.id}`)!.data).toEqual(REV2);
  });

  it('a second --apply stops on the name it just wrote', async () => {
    await run(true);
    const again = await run(true);
    expect(again.kind).toBe('stopped');
    expect(again.lines.join('\n')).toContain('already exists');
    expect(writes).toHaveLength(1);
  });

  it.each([
    ['no recorder template has the name', 'Crosshead', /0 match/],
    ['two recorder templates have the name', 'Crosshead Displacement ASTM E2309 Rev.2', /2 match/],
    ['the recorder template is not Ascending / Descending', 'Force ISO 7500-1 Rev.3', /exactly two directions/],
  ])('stops, writes nothing: %s', async (name, given, message) => {
    if (name.startsWith('two')) seed('recorderTemplates/crossheadCopy', { ...REV2, status: 'draft', version: 0 });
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
      'a table column (M_SD)',
      { sections: TEMPLATE.sections.map((s) => ({ ...s, columns: s.columns.filter((c) => c.id !== 'SD') })) },
      ['  - columns missing: M_SD'],
    ],
  ] as const)('stops, writes nothing: %s is missing, naming it', async (_name, change, missingLines) => {
    seed(`recorderTemplates/${CROSSHEAD.id}`, { ...REV2, ...change });
    const before = snapshot();
    const outcome = await run(true);
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines).toEqual([
      "Recorder template 'Crosshead Displacement ASTM E2309 Rev.2' does not hold everything this data record prints:",
      ...missingLines,
      'Use the recorder template "Crosshead Displacement ASTM E2309 Rev.2" (Phase 65A).',
      'STOPPED - nothing written.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('stops, writes nothing: a record input (INS4) is missing, naming it', async () => {
    seed(`recorderTemplates/${CROSSHEAD.id}`, { ...REV2, recordInputs: TEMPLATE.recordInputs!.filter((input) => input.id !== 'INS4') });
    const before = snapshot();
    const outcome = await run(true);
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines).toEqual([
      "Recorder template 'Crosshead Displacement ASTM E2309 Rev.2' has no record input INS4 (the six preliminary-inspection boxes INS1-INS6 are needed).",
      'STOPPED - nothing written.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('stops, writes nothing: the Phase 64A template (no DTS / DTE blocks, no RESM, no SD), naming them', async () => {
    seed(`recorderTemplates/${CROSSHEAD.id}`, {
      ...REV2, sections: CROSSHEAD_CERT_TEMPLATE.sections, reportBlocks: CROSSHEAD_CERT_TEMPLATE.reportBlocks,
    });
    const outcome = await run(true);
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines.slice(1, 3)).toEqual([
      '  - text blocks missing: DTS1, DTE1, DTS2, DTE2, DTS3, DTE3',
      '  - columns missing: M_RESM, M_SD',
    ]);
    expect(writes).toEqual([]);
  });

  it('missingFromRecorderTemplate: Rev.2 holds everything; nothing = the 7 blocks and the 31 columns', () => {
    expect(missingFromRecorderTemplate({ sections: TEMPLATE.sections, reportBlocks: TEMPLATE.reportBlocks })).toEqual({ blocks: [], columns: [] });
    const none = missingFromRecorderTemplate({});
    expect(none.blocks).toEqual([...REQUIRED_BLOCK_IDS]);
    expect(none.blocks).toEqual(['RES', 'DTS1', 'DTE1', 'DTS2', 'DTE2', 'DTS3', 'DTE3']);
    expect(none.columns).toEqual([...new Set(DATA_RECORD_TABLES.flatMap((t) => t.columns))]);
    expect(none.columns).toHaveLength(31);
  });

  it('the stop for two matches lists what was found', async () => {
    seed('recorderTemplates/crossheadCopy', { ...REV2, status: 'draft', version: 0 });
    const outcome = await run(false);
    const text = outcome.lines.join('\n');
    expect(text).toContain(CROSSHEAD.id);
    expect(text).toContain('crossheadCopy');
  });

  it('parses the documented command line; --apply is off unless given', () => {
    const name = 'Crosshead Displacement ASTM E2309 Rev.2';
    expect(parseArgs(['--recorder-template', name])).toEqual({ recorderTemplateName: name, apply: false });
    expect(parseArgs(['--recorder-template', name, '--apply'])).toEqual({ recorderTemplateName: name, apply: true });
    expect(parseArgs([])).toHaveProperty('error');
    expect(parseArgs(['--recorder-template', '--apply'])).toHaveProperty('error');
    expect((parseArgs([]) as { error: string }).error).toContain('create:crosshead-data-record');
  });
});
