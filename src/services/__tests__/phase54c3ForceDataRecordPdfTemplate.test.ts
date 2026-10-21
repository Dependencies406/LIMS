/**
 * phase54c3ForceDataRecordPdfTemplate.test.ts
 *
 * Phase 54C3: scripts/createForceDataRecordPdfTemplate.ts writes the Force
 * data-record PDF template ("Force ISO 7500-1 Data Record", 10 pages, A4
 * landscape, laid out as the Excel RawData, RelErr and UncBudget sheets).
 * Proven here with fakes, no real Firestore:
 *   1. printed with the golden Excel record on Rev.3 (49I fixtures, both
 *      directions, Run 3′ done, Reviewed with a signature, Job Staff set, the
 *      50H2 standard snapshots, no free remark), every page's text equals the
 *      list written below — the Excel's labels and static text, the EXCEL values
 *      at the Excel's decimals and the Rev.3 golden block texts — changed ONLY
 *      by the deliberate differences listed under "Deliberate differences";
 *   2. one direction → 6 pages; a typed free remark; a Draft preview;
 *   3. 20 calibration points per direction still print on their own pages;
 *   4. the REAL jsPDF with the REAL Sarabun prints the same text, nothing
 *      clipped, the standards table never below 8 pt, every 20-point table ends
 *      above the element under it;
 *   5. the template's shape, the read-back through pdfTemplateService and the
 *      script's document = createTemplate's, key for key;
 *   6. the run: report only, --apply writes one document, and the refusals.
 *
 * How the text is captured. The fake jsPDF records every `text()` call with its
 * page and position, and measures every text with a REAL jsPDF holding the
 * real Sarabun (public/fonts), so it wraps, shrinks and clips exactly as the
 * printed PDF does (test 4 prints with the real jsPDF and gets the same text).
 * A spy marks which element is drawing:
 *   - a text element's wrapped lines are joined back into one string, so a
 *     clipped text comes back shorter;
 *   - a record-table cell's lines are joined with "\n": a header label wider
 *     than its 7 pt column breaks over lines where the Excel cell wraps, and
 *     test 1d proves that joining the lines back gives the Excel label;
 *   - a standards-table cell's lines are joined with " " (it wraps at spaces).
 *
 * Numbers: each expected cell is the EXCEL fixture value written with the
 * Excel's decimals, halves away from zero, by `excelText` below (written for
 * this test, not the app's excelNumberText). The new UncBudget columns come
 * from the fixture as 54C2 proves them: s(q) = u_rep·√3, Eval. = u_res·√3, the
 * standard's K1–K4 and ΔT.
 *
 * Deliberate differences from the Excel (owner decisions and rulings; test 1c
 * asserts each, and anything else that differs fails test 1):
 *   - dates DD/MM/YYYY; Recorded by = the Job's Staff (54A); Recorded Date = the
 *     Job item's calibration date (the Excel leaves it blank); Reviewed By /
 *     Reviewed Date from the Reviewer's signature, with the signature image
 *     (the Excel: a typed name, a blank date);
 *   - the company header (logo, address, phone, website, Page x of y) is added;
 *     the footer text is empty;
 *   - the inspection block, the standards table, Tables 1 and 2 and the A19
 *     note print once, on their own front pages (ruling 2A);
 *   - the direction's name in place of "1st/2nd Direction", also in
 *     "Range Summary — …" and UncBudget A4;
 *   - the direction's unit in place of the fixed "N" (RelErr row 23, UncBudget
 *     E4 and row 6); r as recorded "0.01 N"; residual zeros as typed ("0.02");
 *     classes "2", not "2.0";
 *   - the standard side of every residual row prints "-", and so do the RawData
 *     residual row's Standard cell (ruling 1A) and its UUC-Run-3′ cell (owner
 *     ruling 2026-10-21: the whole Run 3′ group);
 *   - zero row: RawData Run 3′ STD-Force (N16) and RelErr F′ (Rev.) (M24) print
 *     "-" where the Excel is blank (ruling 5);
 *   - RawData: the Start Temp. row above the table header, "Cal. Point(kN)" in
 *     the header (ruling 6); the unit inside each label; Run 3′ written with ′
 *     where the Excel types an apostrophe (owner ruling 2026-10-21);
 *   - measured points only (no "-" padding rows to 20); no thousands comma;
 *   - INS prints "Normal"/"Abnormal" (the Excel: TRUE); "Note (if any)" is not
 *     printed; Condition of Machine is static "Normal"; each direction's free
 *     Remark under its own RawData page, nothing when blank;
 *   - RelErr D9, D10, D11, A19 as the owner corrected them; ᵢ prints as i;
 *     "v_eff" for "ν_eff" (ruling 3A);
 *   - STD-Force columns with 5 decimals (the Excel prints General);
 *   - the standards table as 54C1 'dataRecord' prints it: the force standard's
 *     range used ("2–20 kN"; the Excel's typed "20 kN"), only the equations the
 *     record froze (the Excel lists all four of the device), "°C", due dates
 *     DD/MM/YYYY.
 * Not a difference: every Standard / Standard Used cell is the Excel's text,
 * e.g. "CAL-FRC-003 - Tensile 2-20 kN" (54C3A).
 *
 * Visual check: with PHASE54C3_PDF_DIR set, test 4 also writes the golden and
 * the 20-point PDFs (real jsPDF, real Sarabun) into that folder. Unset, it
 * writes nothing.
 *
 * `vitest.config` includes only `src/**`, so this test sits next to the 50H2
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
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds } from '../recorderTemplateValidation';
import { declaredRecordTableColumnWidths } from '../pdf-renderers/renderRecordTable';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_RECORD_INPUTS } from './fixtures/forceIso7500Template';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import {
  DATA_RECORD_TABLES,
  FORCE_DATA_RECORD_TEMPLATE_NAME,
  RAW_DATA_TABLE,
  REL_ERR_TABLE,
  REQUIRED_BLOCK_IDS,
  STATIC_TEXT,
  UNC_BUDGET_LEFT_TABLE,
  UNC_BUDGET_RIGHT_TABLE,
  buildForceDataRecordPdfTemplate,
  buildPdfTemplateDocument,
  createForceDataRecordPdfTemplate,
  missingFromRecorderTemplate,
  parseArgs,
  type ScriptDb,
} from '../../../scripts/createForceDataRecordPdfTemplate';
import type { PdfElement, PdfTemplate, RecordTableElement } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecordDirectionData, RecordRow, ReferenceStandardSnapshot, RoundEnvironment } from '../../types';

// ── The characters (String.fromCharCode, so no editor can change them) ─────

const ch = (code: number) => String.fromCharCode(code);
const PRIME = ch(0x2032); // ′
const DEGREE = ch(0x00b0); // °
const EM_DASH = ch(0x2014); // —
const EN_DASH = ch(0x2013); // –
const MINUS = ch(0x2212); // −
const TIMES = ch(0x00d7); // ×
const DELTA = ch(0x0394); // Δ
const SQRT = ch(0x221a); // √
const ARROW = ch(0x2192); // →
const CELSIUS = ch(0x2103); // ℃
const NU = ch(0x03bd); // ν
const SUB_I = ch(0x1d62); // ᵢ
const SUB_N = ch(0x2099); // ₙ
const ELLIPSIS = ch(0x2026); // …

const FONTS = resolve(__dirname, '../../../public/fonts');

// ── The golden record (the 50H2 / 54C3A harness, on Rev.3) ─────────────────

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

/** Rounds d*8 + run*2 + 1 (start) and + 2 (end). */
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

/** One direction as commit freezes it: evaluated rows, the reporting unit, the filled blocks (`reportText`). */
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
  const texts = result.texts ?? {};
  for (const [id, { unresolved }] of Object.entries(texts)) {
    if (unresolved.length > 0) throw new Error(`fixture ${direction} ${id}: unresolved ${unresolved.join(', ')}`);
  }
  return {
    rows,
    reportUnit: 'kN',
    uucResolution: EXCEL.job.uucResolution,
    uucUnit: EXCEL.job.uucUnit,
    inputs,
    summary: {},
    conversionSnapshots: {},
    reportText: Object.fromEntries(Object.entries(texts).map(([id, t]) => [id, t.text])),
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

/** A 1 x 1 PNG: the logo and the signature. */
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const TENSION = committedDirection('Tension');
const COMPRESSION = committedDirection('Compression');
const BOTH = () => ({ T: TENSION, C: COMPRESSION });

/**
 * The Job (JobSetup), Job Staff (54A), the six inspection boxes ticked, the
 * Reviewer's signature with Position. The Reviewer is the Excel's L2 name.
 */
function goldenRecord(directions: Record<string, RecordDirectionData>, overrides: Record<string, unknown> = {}): CalibrationRecord {
  return {
    id: 'rec-54c3',
    recordNumber: 'FRC-001',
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
        assignedStaff: 'uid-nattawat',
        assignedStaffName: 'Nattawat Rooplor',
      },
      item: {
        name: 'Universal Testing Machine',
        manufacturer: 'Zwick/Roell',
        model: 'Z050',
        serialNumber: 'DO748487',
        assetTag: '-',
        accessories: 'Load Cell 50 kN, Model: Xforce K, Serial No.:834479',
        resolution: '0.01',
        unit: 'N',
        certificateNumber: 'SCS-UTM-26084',
        calibrationDate: '2026-09-11',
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
    standardSnapshots: Object.fromEntries(Object.keys(EXCEL.standards).map(snapshotOf)),
    reviewerSignature: {
      signatureData: PNG,
      signerName: 'Surasit Tangtaweekiat',
      signerPosition: 'Laboratory Manager',
      signedDate: new Date(2026, 8, 12),
    },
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
const FORCE = { id: TEMPLATE.id, name: TEMPLATE.name, directions: TEMPLATE.directions };
const DATA_RECORD = buildForceDataRecordPdfTemplate(FORCE);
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

/** Excel TEXT(x, "0.00…") for the fixture's numbers: `decimals` places, halves away from zero. */
function excelText(x: number, decimals: number): string {
  const scaled = Math.abs(x) * 10 ** decimals;
  const rounded = Math.floor(scaled * (1 + 1e-12) + 0.5);
  // The Excel prints "-0.000" here; no golden value is such a number (checked at the 54C3 gate).
  if (x < 0 && rounded === 0) throw new Error(`${x} rounds to a negative zero`);
  const digits = String(rounded).padStart(decimals + 1, '0');
  const text = decimals > 0 ? `${digits.slice(0, -decimals)}.${digits.slice(-decimals)}` : digits;
  return `${x < 0 ? '-' : ''}${text}`;
}
/** Excel TEXT(x, "0.00E+00"). */
function excelScientific(x: number, decimals: number): string {
  let exponent = Math.floor(Math.log10(Math.abs(x)));
  let mantissa = excelText(x / 10 ** exponent, decimals);
  if (mantissa.startsWith('10.')) {
    exponent += 1;
    mantissa = excelText(x / 10 ** exponent, decimals);
  }
  return `${mantissa}E${exponent < 0 ? '-' : '+'}${String(Math.abs(exponent)).padStart(2, '0')}`;
}
/** A typed reading: as recorded, or at the Excel's decimals; not typed = "". */
const typed = (value: number | null, decimals?: number) =>
  (value === null ? '' : decimals === undefined ? String(value) : excelText(value, decimals));
/** A computed cell: the Excel's decimals; "-" (or a blank the app prints "-", see 1c) otherwise. */
const computed = (value: unknown, decimals: number) => (typeof value === 'number' ? excelText(value, decimals) : '-');
/** A computed cell printed as the app computes it (no decimals set). */
const asComputed = (value: unknown) => (typeof value === 'number' ? String(value) : '-');

const SQRT3 = Math.sqrt(3);
const standardOf = (name: string) => EXCEL.standards[name as keyof typeof EXCEL.standards];
type GoldenRow = (typeof EXCEL.directions)[DirectionName]['rows'][number];
const rowsFor = (name: DirectionName): GoldenRow[] => [...EXCEL.directions[name].rows];

/** Company header, every page. */
const HEADER = (page: number, of: number) => [
  '178/57 Soi Buddhamonthon Sai 2 Soi 33, Salathammasop,Thawiwatthana, Bangkok 10170, Thailand',
  'Tel.:',
  '+66 (0) 2 024 8471',
  'www.scsinstruments.co.th',
  `Page ${page} of ${of}`,
];

/** The sheets' rows 1-2: RawData has "Cal. Date"; RelErr and UncBudget do not. */
const JOB_INFO = (withCalDate: boolean, reviewed = true) => [
  'Request No.', ...(withCalDate ? ['Cal. Date'] : []), 'UUC Name', 'Manufact.', 'Model', 'S/N', 'ID', 'Accessory',
  'Recorded by', 'Recorded Date', 'Reviewed By', 'Reviewed Date',
  'SCS-CAL-26040', ...(withCalDate ? ['11/09/2026'] : []), 'Universal Testing Machine', 'Zwick/Roell', 'Z050',
  'DO748487', '-', 'Load Cell 50 kN, Model: Xforce K, Serial No.:834479', 'Nattawat Rooplor', '11/09/2026',
  ...(reviewed ? ['Surasit Tangtaweekiat', '12/09/2026'] : []),
];

/** The six inspection texts (RawData C4:C9 = the recorder template's labels). */
const INSPECTION = FORCE_RECORD_INPUTS.slice(0, 6).map((input) => input.label);

/** RawData H5:N8, as 54C1 'dataRecord' prints it. */
const STANDARDS_TABLE = [
  'Standard ID', 'Name / Serial No. / Capacity', `Conversion Equation Coefficient (Input${ARROW}Output Unit)`,
  'Unit Conversion Used', 'Due Date (Next Cal.)',
  'CAL-TMP-001', `Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 ${DEGREE}C`, 'n/a', 'None', '04/12/2026',
  'CAL-FRC-003', `Standard Load Cell / S/N 66841 / 2${EN_DASH}20 kN`,
  'Compressive 2-20 kN: y=0.000E+00 + 9.983E+00x + -1.677E-03x^2 + 9.699E-04x^3; ' +
    `Tensile 2-20 kN: y=0.000E+00 + -9.984E+00x + -1.670E-03x^2 + -1.310E-03x^3 (mV/V${ARROW}kN)`,
  'None', '16/12/2026',
  'CAL-FRC-004', `Standard Load Cell / S/N 66782 / 10${EN_DASH}100 kN`,
  'Compressive 10-100 kN: y=0.000E+00 + 1.250E+02x + 2.298E-02x^2 + -3.465E-02x^3; ' +
    `Tensile 10-100 kN: y=0.000E+00 + -1.250E+02x + -1.365E-03x^2 + 1.381E-02x^3 (mV/V${ARROW}kN)`,
  'None', '16/12/2026',
];

/** RawData rows 4-11 (page 1). */
const RAW_DATA_FRONT = (of: number) => [
  ...HEADER(1, of),
  ...JOB_INFO(true),
  'Preliminary', 'inspection',
  ...INSPECTION.flatMap((text) => ['Normal', text]),
  'Condition of Machine', 'Normal',
  'Usage Standard Reference',
  ...STANDARDS_TABLE,
];

/** RawData row 14 as printed: the unit inside each label, broken where the column is narrow. */
const RAW_DATA_HEADER = [
  'Cal. Point(kN)', 'Standard',
  ...['1', '2', '3', `3${PRIME}`].flatMap((run) => [`UUC-Run-${run}\n(kN)`, `STD-Run-${run}\n(mV/V)`, `STD-Force-${run}\n(kN)`]),
];

/** RawData A:N of one point: UUC readings and Cal. Point as recorded, mV/V and STD-Force 5 decimals. */
const rawDataRow = ({ input, excel }: GoldenRow) => [
  String(input.PT), input.STD,
  typed(input.U1), typed(input.S1, 5), computed(excel.F1, 5),
  typed(input.U2), typed(input.S2, 5), computed(excel.F2, 5),
  typed(input.U3), typed(input.S3, 5), computed(excel.F3, 5),
  // Zero row: L16 and M16 blank, as the Excel; N16 "-" where the Excel is blank (ruling 5).
  typed(input.U3R), typed(input.S3R, 5), computed(excel.F3R, 5),
];

/** The Rev.3 golden block texts (phase54c2ForceRev3Template GOLDEN), for the blocks this template prints. */
const BLOCKS: Record<DirectionName, Record<string, string>> = {
  Tension: {
    DFN: '50', DUNIT: 'kN', DRES: '0.01 N', DDT: '0.4',
    DTS1: '25', DTS2: '25', DTS3: '25.1', DTS4: '25.1',
    DTE1: '25.3', DTE2: '25.3', DTE3: '25.4', DTE4: '25.4',
    DZ1: '0.02', DZ2: '0.02', DZ3: '0.03',
    DF0: '0.060', DF0CLS: '1', DWORST: '2', DOVERALL: '2',
  },
  Compression: {
    DFN: '50', DUNIT: 'kN', DRES: '0.01 N', DDT: '0.4',
    DTS1: '25.3', DTS2: '25.3', DTS3: '25.4', DTS4: '25.4',
    DTE1: '25.6', DTE2: '25.6', DTE3: '25.7', DTE4: '25.7',
    DZ1: '0.02', DZ2: '0.02', DZ3: '0.03',
    DF0: '0.060', DF0CLS: '1', DWORST: '2', DOVERALL: '2',
  },
};

/** RawData rows 13-37 / 39-64 of one direction. */
const RAW_DATA_PAGE = (page: number, of: number, name: DirectionName, rows = rowsFor(name), remark?: string) => {
  const b = BLOCKS[name];
  return [
    ...HEADER(page, of),
    ...JOB_INFO(true),
    name, 'UUC-Unit (Input)', b.DUNIT, 'STD-Unit (Output)', b.DUNIT, 'Resolution, r', b.DRES,
    `Start Temp. (${DEGREE}C)`, b.DTS1, b.DTS2, b.DTS3, b.DTS4,
    ...RAW_DATA_HEADER,
    ...rows.flatMap(rawDataRow),
    // Row 36: "-" for the Standard cell, the standard side and the whole Run 3′ group.
    '0', '-', b.DZ1, '-', '-', b.DZ2, '-', '-', b.DZ3, '-', '-', '-', '-', '-',
    `End Temp. (${DEGREE}C)`, b.DTE1, b.DTE2, b.DTE3, b.DTE4,
    'Note/Remark',
    ...(remark === undefined ? [] : [remark]),
  ];
};

/** RelErr rows 4-19 (printed once). D9, D10, D11, A19 as corrected; qᵢ / Fᵢ print as qi / Fi. */
const REL_ERR_FRONT = (page: number, of: number) => [
  ...HEADER(page, of),
  ...JOB_INFO(false),
  `Table 1 ${EM_DASH} Symbols and Classification Reference (ISO 7500-1:2018)`,
  'Name', 'Unit', 'Meaning',
  'Relative indication error (per run)', '%', `qi = (Fi ${MINUS} F) / F ${TIMES} 100, for each of the 3 increasing-force runs`,
  'Mean relative indication error', '%', 'q = (q1 + q2 + q3) / 3',
  'Relative repeatability error', '%', `b = qmax ${MINUS} qmin (across the 3 runs)`,
  'Relative reversibility error', '%',
  `v = (F ${MINUS} F') / F ${TIMES} 100. Shown as "-" if no backward (reverse) reading was recorded. ` +
    'When the reverse run was recorded, v is included in the point class.',
  'Relative zero error', '%',
  `f0 = F0 / FN ${TIMES} 100. F0 = residual reading after force removal. FN = highest calibration point tested in that direction/range.`,
  'Relative resolution', '%', `a = r / Fi ${TIMES} 100. r = resolution of the force indicator.`,
  `Table 2 ${EM_DASH} Maximum Permissible Values (ISO 7500-1:2018, Table 2)`,
  'Class', 'q (indication)', 'b (repeatability)', 'v (reversibility)', 'f0 (zero)', 'a (resolution)',
  '0.50', '0.50', '0.50', '0.75', '0.05', '0.25',
  '1.00', '1.00', '1.00', '1.50', '0.10', '0.50',
  '2.00', '2.00', '2.00', '3.00', '0.20', '1.00',
  '3.00', '3.00', '3.00', '4.50', '0.30', '1.50',
  'All values are maximum permissible (absolute value of the metric must not exceed these).',
];

/** RelErr rows 22-23 as printed: the direction's unit where the Excel types "N". */
const REL_ERR_HEADER = [
  'Cal. Point', 'F1 (UUC)', 'F1 (STD)', 'q1', 'F2 (UUC)', 'F2 (STD)', 'q2', 'F3 (UUC)', 'F3 (STD)', 'q3',
  'q (mean)', 'b', "F' (Rev.)", 'v', 'a', 'Point Class',
  'kN', 'kN', 'kN', '%', 'kN', 'kN', '%', 'kN', 'kN', '%', '%', '%', 'kN', '%', '%',
];

/** RelErr A:P of one point. */
const relErrRow = ({ input, excel }: GoldenRow) => [
  String(input.PT),
  typed(input.U1, 5), computed(excel.F1, 5), computed(excel.Q1, 3),
  typed(input.U2, 5), computed(excel.F2, 5), computed(excel.Q2, 3),
  typed(input.U3, 5), computed(excel.F3, 5), computed(excel.Q3, 3),
  computed(excel.QM, 3), computed(excel.B, 3),
  // Zero row: M24 "-" where the Excel is blank (ruling 5).
  computed(excel.F3R, 5),
  computed(excel.V, 3), computed(excel.A, 3), asComputed(excel.CLS),
];

/** RelErr rows 21-51 / 53-83 of one direction. */
const REL_ERR_PAGE = (page: number, of: number, name: DirectionName, rows = rowsFor(name)) => {
  const b = BLOCKS[name];
  return [
    ...HEADER(page, of),
    ...JOB_INFO(false),
    name,
    ...REL_ERR_HEADER,
    ...rows.flatMap(relErrRow),
    // Row 44: residual zeros as typed, f0 and its class; "-" on the standard side.
    '0 (residual)', b.DZ1, '-', '-', b.DZ2, '-', '-', b.DZ3, '-', '-', b.DF0, '-', '-', '-', '-', b.DF0CLS,
    'Zero Error Check (after force removal)',
    'F0 (residual)', 'FN (max range)', b.DFN, 'f0', b.DF0, 'Class (f0)', b.DF0CLS,
    `Range Summary ${EM_DASH} ${name}`,
    'Worst-case point class (q,b,v,a)', b.DWORST,
    'Zero error class (f0)', b.DF0CLS,
    `Overall Class ${EM_DASH} ${name}`, b.DOVERALL,
  ];
};

/** UncBudget rows 5-6, A-S, as printed. */
const UNC_LEFT_HEADER = [
  'Cal. Point', 'Standard Used', 'q1', 'q2', 'q3', 'q avg', 'Eval.,\ns(q)', 'Dist.\nFactor', 'u_rep\n(Type A)', 'aZ', 'aF',
  'Eval.\n(aF,aZ)', 'Dist.\nFactor', 'u_res\n(Type B)', 'Cal.\nUncert.\n(Cert.)', 'Dist.\nFactor', 'u_cal',
  `Temp.\nDrift${TIMES}${DELTA}T`, 'Dist.\nFactor',
  'kN', '-', '%', '%', '%', '%', '%', `${SQRT}n`, '%', '%', '%', '%', `${SQRT}3`, '%', '%', 'k=2', '%', '%', `${SQRT}3`,
];

/** UncBudget A-S of one point (G, H, L, M, O, P, R, S as 54C2 proves them). */
const uncLeftRow = (name: DirectionName) => ({ input, excel }: GoldenRow) => {
  const s = standardOf(input.STD);
  const zero = input.PT === 0;
  return [
    String(input.PT), input.STD,
    computed(excel.Q1, 5), computed(excel.Q2, 5), computed(excel.Q3, 5), computed(excel.QM, 5),
    zero ? '-' : excelText((excel.UREP as number) * SQRT3, 5), zero ? '-' : excelText(SQRT3, 5), computed(excel.UREP, 5),
    computed(excel.AZ, 5), computed(excel.AF, 5),
    zero ? '-' : excelText((excel.URES as number) * SQRT3, 5), zero ? '-' : excelText(SQRT3, 5), computed(excel.URES, 5),
    // O: the Excel holds text ("0.13"), printed as recorded.
    String(s.K4), excelText(2, 5), computed(excel.UCAL, 5),
    excelText(EXCEL.directions[name].summary.DT * s.K1, 5), excelText(SQRT3, 5),
  ];
};

/** UncBudget rows 5-6, A, B, T-AG, as printed ("v_eff": ruling 3A). */
const UNC_RIGHT_HEADER = [
  'Cal. Point', 'Standard Used', 'u_temp', 'Drift of\nStd.', 'Dist.\nFactor', 'u_drift', 'Lin.\nApprox.', 'Dist.\nFactor',
  'u_lin', 'u_std\n(Type B)', 'u_c', 'v_eff', 'k', 'U', 'CMC', 'Report U',
  'kN', '-', '%', '%', `${SQRT}3`, '%', '%', `${SQRT}3`, '%', '%', '%', '-', '95.45%', '%', '%', '%',
];

/** UncBudget A, B, T-AG of one point. */
const uncRightRow = ({ input, excel }: GoldenRow) => {
  const s = standardOf(input.STD);
  return [
    String(input.PT), input.STD,
    // U and X: the Excel holds text ("0.13", "0.02"), printed as recorded.
    computed(excel.UTEMP, 5), String(s.K2), excelText(SQRT3, 5), computed(excel.UDRIFT, 5),
    String(s.K3), excelText(SQRT3, 5), computed(excel.ULIN, 5), computed(excel.USTD, 5), computed(excel.UC, 5),
    typeof excel.NU === 'number' ? excelScientific(excel.NU, 2) : '-',
    computed(excel.K, 2), computed(excel.U, 5), computed(excel.CMC, 5), computed(excel.REPU, 2),
  ];
};

/** UncBudget rows 4-26 / 29-51, left page. */
const UNC_LEFT_PAGE = (page: number, of: number, name: DirectionName, rows = rowsFor(name)) => {
  const b = BLOCKS[name];
  return [
    ...HEADER(page, of),
    ...JOB_INFO(false),
    name, 'F_N', b.DFN, b.DUNIT, 'Resolution, r', b.DRES, `${DELTA}T_max`, b.DDT,
    ...UNC_LEFT_HEADER,
    ...rows.flatMap(uncLeftRow(name)),
  ];
};

/** The right page: the direction's name only, as the Excel's column A. */
const UNC_RIGHT_PAGE = (page: number, of: number, name: DirectionName, rows = rowsFor(name)) => [
  ...HEADER(page, of),
  ...JOB_INFO(false),
  name,
  ...UNC_RIGHT_HEADER,
  ...rows.flatMap(uncRightRow),
];

/** The ten pages, in order. */
const ALL_PAGES = () => [
  RAW_DATA_FRONT(10),
  RAW_DATA_PAGE(2, 10, 'Tension'),
  RAW_DATA_PAGE(3, 10, 'Compression'),
  REL_ERR_FRONT(4, 10),
  REL_ERR_PAGE(5, 10, 'Tension'),
  REL_ERR_PAGE(6, 10, 'Compression'),
  UNC_LEFT_PAGE(7, 10, 'Tension'),
  UNC_RIGHT_PAGE(8, 10, 'Tension'),
  UNC_LEFT_PAGE(9, 10, 'Compression'),
  UNC_RIGHT_PAGE(10, 10, 'Compression'),
];

// ── 1. The golden record ────────────────────────────────────────────────────

describe('1. the golden Excel record, both directions', () => {
  it('10 pages; each page prints exactly the Excel text, changed only by the deliberate differences', async () => {
    const result = await render(goldenRecord(BOTH()));

    expect(result.pageCount).toBe(10);
    expect(result.missingData).toEqual([]);
    ALL_PAGES().forEach((expected, i) => {
      expect({ page: i + 1, texts: pageTexts(i + 1) }).toEqual({ page: i + 1, texts: expected });
    });
  });

  it('every font drawn is Sarabun; the logo and the signature on all 10 pages; nothing clipped or cut', async () => {
    await render(goldenRecord(BOTH()));
    const s = hoisted.state;
    expect(s.fonts.length).toBeGreaterThan(0);
    expect(new Set(s.fonts)).toEqual(new Set(['Sarabun']));
    expect(s.images).toEqual(Array.from({ length: 10 }, (_, page) => [page, page]).flat());
    const all = s.texts.map((t) => t.s).join('\n');
    expect(all).not.toContain('::');
    expect(all).not.toContain(NU);
    expect(all).not.toContain(SUB_I);
    expect(all).not.toContain(SUB_N);
    expect(all).not.toContain(ELLIPSIS); // no record-table cell cut
    expect(s.clips).toBe(0); // no standards-table cell clipped
    // Every table text at 7 pt or more: no table had to shrink.
    expect(Math.min(...s.texts.filter((t) => t.table?.kind === 'record').map((t) => t.size))).toBe(7);
  });

  describe('1c. each deliberate difference', () => {
    let drawn: Map<string, string>;
    let pages: string[][];
    beforeEach(async () => {
      await render(goldenRecord(BOTH()));
      drawn = drawnByElement();
      pages = Array.from({ length: 10 }, (_, i) => pageTexts(i + 1));
    });
    const cells = (page: number, table: string) => tableCells(page, table);
    /** Row `row` (0 = the zero row) of a table on page n, after its header. */
    const rowOf = (page: number, table: string, headerCells: number, columns: number, row: number) =>
      cells(page, table).slice(headerCells + columns * row, headerCells + columns * (row + 1));

    it('dates DD/MM/YYYY; Recorded by = Job Staff; Recorded Date = calibration date; Reviewed By / Date from the signature', () => {
      for (const p of ['dr-p2', 'dr-p5', 'dr-p7']) {
        expect(drawn.get(`${p}-job-recorded-by`)).toBe('Nattawat Rooplor'); // = JobSetup B5, the Excel's I2
        expect(drawn.get(`${p}-job-recorded-date`)).toBe('11/09/2026'); // the Excel: blank
        expect(drawn.get(`${p}-job-reviewed-by`)).toBe('Surasit Tangtaweekiat'); // the Excel types L2
        expect(drawn.get(`${p}-job-reviewed-date`)).toBe('12/09/2026'); // the Excel: blank
      }
      expect(drawn.get('dr-p2-job-cal-date')).toBe('11/09/2026'); // the Excel: "September 11, 2026"
      expect(hoisted.state.images.filter((page) => page === 4)).toHaveLength(2); // logo + signature, every page
    });

    it('the company header is added; the footer prints nothing', () => {
      for (const [i, page] of pages.entries()) expect(page.slice(0, 5)).toEqual(HEADER(i + 1, 10));
      for (let n = 1; n <= 10; n++) expect(drawn.has(`dr-p${n}-footer`)).toBe(false);
    });

    it('the front blocks print once, on their own front pages (ruling 2A)', () => {
      const pagesWith = (text: string) => pages.flatMap((page, i) => (page.includes(text) ? [i + 1] : []));
      expect(pagesWith('Preliminary')).toEqual([1]);
      expect(pagesWith('Usage Standard Reference')).toEqual([1]);
      expect(pagesWith(STANDARDS_TABLE[0])).toEqual([1]);
      expect(pagesWith(REL_ERR_FRONT(4, 10)[HEADER(4, 10).length + JOB_INFO(false).length])).toEqual([4]);
      expect(pagesWith(STATIC_TEXT.note)).toEqual([4]);
    });

    it('the direction name in place of "1st/2nd Direction", in Range Summary and UncBudget A4', () => {
      expect(drawn.get('dr-p2-direction')).toBe('Tension'); // RawData A13 "1st Direction" / B13 "Tension"
      expect(drawn.get('dr-p3-direction')).toBe('Compression');
      expect(drawn.get('dr-p5-range-summary')).toBe(`Range Summary ${EM_DASH} Tension`); // "… 1st Direction (Tension)"
      expect(drawn.get('dr-p6-range-summary')).toBe(`Range Summary ${EM_DASH} Compression`);
      expect(drawn.get('dr-p7-direction')).toBe('Tension'); // UncBudget A4 "1st Direction (Tension)"
      expect(drawn.get('dr-p10-direction')).toBe('Compression');
      for (const page of pages) expect(page.join('\n')).not.toMatch(/(1st|2nd) Direction/);
    });

    it('the unit for "N"; r as recorded; residual zeros as typed; classes without ".0"', () => {
      expect(cells(5, 'dr-p5-table').slice(16, 31).filter((c) => c !== '%')).toEqual(Array(8).fill('kN')); // RelErr row 23 "N"
      expect(cells(7, 'dr-p7-table')[19]).toBe('kN'); // UncBudget A6 "N"
      expect(drawn.get('dr-p7-unit')).toBe('kN'); // UncBudget E4 "N"
      expect(drawn.get('dr-p2-resolution')).toBe('0.01 N'); // RawData H13 "0.00001"
      expect(drawn.get('dr-p5-residual-dz1')).toBe('0.02'); // RelErr B44 "0.02000"
      expect([drawn.get('dr-p5-worst'), drawn.get('dr-p5-zero-class'), drawn.get('dr-p5-overall')]).toEqual(['2', '1', '2']); // "2.0", "1.0", "2.0"
    });

    it('the residual rows: "-" for the Standard cell, the standard side and the RawData Run 3′ group', () => {
      // RawData row 36: B36 "CAL-FRC-003 - Tensile 2-20 kN", D36 "-0.00150", E36 "0.01498", L36:N36 blank in the Excel.
      expect(drawn.get('dr-p2-residual-standard')).toBe('-');
      expect([3, 4, 6, 7, 9, 10, 11, 12, 13].map((i) => drawn.get(`dr-p2-residual-dash-${i}`))).toEqual(Array(9).fill('-'));
      // RelErr row 44: C44 "0.01498", F44, I44.
      expect([2, 5, 8].map((i) => drawn.get(`dr-p5-residual-dash-${i}`))).toEqual(['-', '-', '-']);
    });

    it('zero row: RawData N16 and RelErr M24 print "-" where the Excel is blank (ruling 5); L16, M16 stay blank', () => {
      const raw = rowOf(2, 'dr-p2-table', RAW_DATA_HEADER.length, 14, 0);
      expect(raw.slice(11)).toEqual(['', '', '-']);
      expect(rowOf(5, 'dr-p5-table', REL_ERR_HEADER.length, 16, 0)[12]).toBe('-');
    });

    it('RawData: Start Temp. above the header with "Cal. Point(kN)" in it (ruling 6); the unit in each label; ′ for the apostrophe', () => {
      const page = pages[1];
      expect(page.indexOf(`Start Temp. (${DEGREE}C)`)).toBeLessThan(page.indexOf('Cal. Point(kN)'));
      expect(page.indexOf('Cal. Point(kN)')).toBe(page.indexOf(`Start Temp. (${DEGREE}C)`) + 5);
      expect(cells(2, 'dr-p2-table').slice(11, 14)).toEqual([`UUC-Run-3${PRIME}\n(kN)`, `STD-Run-3${PRIME}\n(mV/V)`, `STD-Force-3${PRIME}\n(kN)`]);
    });

    it('measured points only, no padding rows; no thousands comma', () => {
      expect(cells(2, 'dr-p2-table')).toHaveLength(RAW_DATA_HEADER.length + 14 * 10);
      expect(cells(5, 'dr-p5-table')).toHaveLength(REL_ERR_HEADER.length + 16 * 10);
      for (const page of pages) {
        for (const text of page) if (/^-?[\d,]+\.\d+$/.test(text)) expect(text).not.toContain(',');
      }
    });

    it('INS "Normal"; no "Note (if any)"; Condition "Normal"; a blank Remark prints nothing', () => {
      expect([1, 2, 3, 4, 5, 6].map((i) => drawn.get(`dr-p1-ins${i}`))).toEqual(Array(6).fill('Normal')); // the Excel: TRUE
      expect(pages[0]).not.toContain('Note (if any)');
      expect(drawn.get('dr-p1-condition')).toBe('Normal');
      expect(drawn.has('dr-p2-remark')).toBe(false);
      expect(drawn.has('dr-p3-remark')).toBe(false);
    });

    it('RelErr D9, D10, D11, A19 as corrected; ᵢ prints i; "v_eff"', () => {
      const meaning = (row: number) => drawn.get(`dr-p4-t1-r${row}-meaning`)!;
      expect(meaning(3)).toContain('When the reverse run was recorded, v is included in the point class.');
      expect(meaning(3)).not.toContain('Note (a)');
      expect(meaning(4)).not.toContain('RawData');
      expect(meaning(5)).not.toContain('H13');
      expect(drawn.get('dr-p4-note')).not.toContain('informational');
      expect(meaning(0).startsWith('qi = (Fi ')).toBe(true);
      expect(cells(8, 'dr-p8-table')[11]).toBe('v_eff');
    });

    it('STD-Force with 5 decimals (the Excel prints General)', () => {
      const point2 = rowOf(2, 'dr-p2-table', RAW_DATA_HEADER.length, 14, 1);
      expect([point2[4], point2[7], point2[10], point2[13]]).toEqual(['1.99962', '2.00002', '2.00042', '1.99882']);
    });

    it('the standards table as 54C1 prints it: range used, °C, DD/MM/YYYY, the frozen equations', () => {
      const table = cells(1, 'dr-p1-standards');
      expect(table[11]).toBe(`Standard Load Cell / S/N 66841 / 2${EN_DASH}20 kN`); // the Excel: "… / 20 kN"
      expect(table[6]).toContain(`${DEGREE}C`); // the Excel: "℃"
      expect(table[9]).toBe('04/12/2026'); // the Excel: "December 4, 2026"
      expect(table[12]).not.toContain('0.4-2 kN'); // the Excel lists all four equations of the device
    });

    it('not a difference: every Standard / Standard Used cell is the Excel\'s text (54C3A)', () => {
      for (const [page, table, header, columns, name] of [
        [2, 'dr-p2-table', RAW_DATA_HEADER.length, 14, 'Tension'],
        [9, 'dr-p9-table', UNC_LEFT_HEADER.length, 19, 'Compression'],
        [10, 'dr-p10-table', UNC_RIGHT_HEADER.length, 16, 'Compression'],
      ] as const) {
        const all = cells(page, table);
        const standards = rowsFor(name).map((_, row) => all[header + columns * row + 1]);
        expect(standards).toEqual(rowsFor(name).map((r) => r.input.STD));
      }
    });
  });

  it('1d. every printed header cell, its lines joined back, is the Excel label (the unit and the two rulings aside)', async () => {
    await render(goldenRecord(BOTH()));
    /** The xlsm's own labels: RawData A15 + B14:N14, RelErr A22:P23, UncBudget A5:AG6. */
    const EXCEL_LABELS: Array<[string, string[]]> = [
      ['dr-p2-table', [
        'Cal. Point(kN)', 'Standard', 'UUC-Run-1(kN)', 'STD-Run-1 (mV/V)', 'STD-Force-1(kN)', 'UUC-Run-2(kN)',
        'STD-Run-2 (mV/V)', 'STD-Force-2(kN)', 'UUC-Run-3(kN)', 'STD-Run-3 (mV/V)', 'STD-Force-3(kN)',
        "UUC-Run-3'(kN)", "STD-Run-3' (mV/V)", "STD-Force-3'(kN)",
      ]],
      ['dr-p5-table', [
        'Cal. Point', 'F1 (UUC)', 'F1 (STD)', 'q1', 'F2 (UUC)', 'F2 (STD)', 'q2', 'F3 (UUC)', 'F3 (STD)', 'q3',
        'q (mean)', 'b', "F' (Rev.)", 'v', 'a', 'Point Class',
        'N', 'N', 'N', '%', 'N', 'N', '%', 'N', 'N', '%', '%', '%', 'N', '%', '%',
      ]],
      ['dr-p7-table', [
        'Cal. Point', 'Standard Used', 'q1', 'q2', 'q3', 'q avg', 'Eval., s(q)', 'Dist. Factor', 'u_rep (Type A)', 'aZ',
        'aF', 'Eval. (aF,aZ)', 'Dist. Factor', 'u_res (Type B)', 'Cal. Uncert. (Cert.)', 'Dist. Factor', 'u_cal',
        `Temp.Drift${TIMES}${DELTA}T`, 'Dist. Factor',
        'N', '-', '%', '%', '%', '%', '%', `${SQRT}n`, '%', '%', '%', '%', `${SQRT}3`, '%', '%', 'k=2', '%', '%', `${SQRT}3`,
      ]],
      ['dr-p8-table', [
        'Cal. Point', 'Standard Used', 'u_temp', 'Drift of Std.', 'Dist. Factor', 'u_drift', 'Lin. Approx.',
        'Dist. Factor', 'u_lin', 'u_std (Type B)', 'u_c', `${NU}_eff`, 'k', 'U', 'CMC', 'Report U',
        'N', '-', '%', '%', `${SQRT}3`, '%', '%', `${SQRT}3`, '%', '%', '%', '-', '95.45%', '%', '%', '%',
      ]],
    ];
    for (const [table, labels] of EXCEL_LABELS) {
      const page = Number(table.match(/p(\d+)/)![1]);
      const printed = tableCells(page, table).slice(0, labels.length);
      printed.forEach((cell, i) => {
        // The deliberate differences: the unit for "N" or "kN", ′ for the apostrophe, v for ν.
        const excel = labels[i]
          .replace(/^N$/, 'kN')
          .replace(/\(kN\)$/, '(kN)')
          .replace("3'", `3${PRIME}`)
          .replace(NU, 'v');
        const lines = cell.split('\n');
        expect({ table, i, cell, joined: [lines.join(' '), lines.join('')].includes(excel) })
          .toEqual({ table, i, cell, joined: true });
      });
    }
  });
});

// ── 2. One direction, a free remark, a Draft ────────────────────────────────

describe('2. one direction, a typed free remark, a Draft preview', () => {
  it('Tension only: 6 pages, "Page 6 of 6"', async () => {
    const result = await render(goldenRecord({ T: TENSION }, { recordInputs: { ...ALL_TICKED, COMP: false } }));
    expect(result.pageCount).toBe(6);
    expect(result.missingData).toEqual([]);
    const expected = [
      RAW_DATA_FRONT(6), RAW_DATA_PAGE(2, 6, 'Tension'), REL_ERR_FRONT(3, 6), REL_ERR_PAGE(4, 6, 'Tension'),
      UNC_LEFT_PAGE(5, 6, 'Tension'), UNC_RIGHT_PAGE(6, 6, 'Tension'),
    ];
    expected.forEach((texts, i) => expect({ page: i + 1, texts: pageTexts(i + 1) }).toEqual({ page: i + 1, texts }));
    expect(pageTexts(6)).toContain('Page 6 of 6');
  });

  it('Compression only: 6 pages, the same with Compression', async () => {
    const result = await render(goldenRecord({ C: COMPRESSION }, { recordInputs: { ...ALL_TICKED, TENS: false } }));
    expect(result.pageCount).toBe(6);
    const expected = [
      RAW_DATA_FRONT(6), RAW_DATA_PAGE(2, 6, 'Compression'), REL_ERR_FRONT(3, 6), REL_ERR_PAGE(4, 6, 'Compression'),
      UNC_LEFT_PAGE(5, 6, 'Compression'), UNC_RIGHT_PAGE(6, 6, 'Compression'),
    ];
    expected.forEach((texts, i) => expect({ page: i + 1, texts: pageTexts(i + 1) }).toEqual({ page: i + 1, texts }));
  });

  it('a free remark typed on Tension prints under "Note/Remark" on the RawData Tension page only', async () => {
    const remark = 'Machine adjusted by the customer before calibration; readings taken after a 30 minute warm-up.';
    await render(goldenRecord({ T: { ...TENSION, remark } as RecordDirectionData, C: COMPRESSION }));
    expect(pageTexts(2)).toEqual(RAW_DATA_PAGE(2, 10, 'Tension', undefined, remark));
    expect(pageTexts(3)).toEqual(RAW_DATA_PAGE(3, 10, 'Compression'));
    const pagesWith = Array.from({ length: 10 }, (_, i) => i + 1).filter((n) => pageTexts(n).includes(remark));
    expect(pagesWith).toEqual([2]);
  });

  it('a Draft, boxes ticked, not reviewed: renders; nothing missing; Reviewed By / Date and the signature print nothing', async () => {
    const result = await render(goldenRecord(BOTH(), { status: 'draft', reviewerSignature: undefined }));
    expect(result.pageCount).toBe(10);
    expect(result.missingData).toEqual([]);
    expect(pageTexts(1)).toEqual(RAW_DATA_FRONT(10).filter((t) => t !== 'Surasit Tangtaweekiat' && t !== '12/09/2026'));
    expect(hoisted.state.images).toEqual(Array.from({ length: 10 }, (_, page) => page)); // the logo only
  });

  it('a Draft whose inspection boxes are untouched: the six INS keys are missing data (absent, not false)', async () => {
    const result = await render(goldenRecord(BOTH(), { status: 'draft', reviewerSignature: undefined, recordInputs: {} }));
    expect(result.missingData.map((m) => m.dataSource)).toEqual(
      [1, 2, 3, 4, 5, 6].map((i) => `record.recordInputs.INS${i}`),
    );
    // Without Continue they print nothing.
    expect([1, 2, 3, 4, 5, 6].map((i) => drawnByElement().get(`dr-p1-ins${i}`))).toEqual(Array(6).fill(undefined));
  });

  it('an unticked box prints "Abnormal"', async () => {
    await render(goldenRecord(BOTH(), { recordInputs: { ...ALL_TICKED, INS3: false } }));
    expect([1, 2, 3, 4, 5, 6].map((i) => drawnByElement().get(`dr-p1-ins${i}`)))
      .toEqual(['Normal', 'Normal', 'Abnormal', 'Normal', 'Normal', 'Normal']);
  });
});

// ── 3. Twenty calibration points ────────────────────────────────────────────

const TWENTY = () => ({
  T: committedDirection('Tension', [...rowsOf('Tension'), ...rowsOf('Tension')]),
  C: committedDirection('Compression', [...rowsOf('Compression'), ...rowsOf('Compression')]),
});
const twice = (name: DirectionName) => [...rowsFor(name), ...rowsFor(name)];
const TWENTY_PAGES = () => [
  RAW_DATA_FRONT(10),
  RAW_DATA_PAGE(2, 10, 'Tension', twice('Tension')),
  RAW_DATA_PAGE(3, 10, 'Compression', twice('Compression')),
  REL_ERR_FRONT(4, 10),
  REL_ERR_PAGE(5, 10, 'Tension', twice('Tension')),
  REL_ERR_PAGE(6, 10, 'Compression', twice('Compression')),
  UNC_LEFT_PAGE(7, 10, 'Tension', twice('Tension')),
  UNC_RIGHT_PAGE(8, 10, 'Tension', twice('Tension')),
  UNC_LEFT_PAGE(9, 10, 'Compression', twice('Compression')),
  UNC_RIGHT_PAGE(10, 10, 'Compression', twice('Compression')),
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
        bottom: Math.max(...drawn.map((r) => r.y + r.h)),
        boxBottom: table.y + table.height!,
        nextTop: below.length > 0 ? Math.min(...below.map((el) => el.y)) : 595.28,
      };
    }));
}

describe('3. a direction with 20 calibration points', () => {
  it('still 10 pages, every point on its own direction page, every table above the element under it', async () => {
    const result = await render(goldenRecord(TWENTY()));
    expect(result.pageCount).toBe(10);
    expect(result.missingData).toEqual([]);
    TWENTY_PAGES().forEach((texts, i) => expect({ page: i + 1, texts: pageTexts(i + 1) }).toEqual({ page: i + 1, texts }));
    for (const t of tableBottoms(DATA_RECORD)) {
      expect({ id: t.id, fits: t.bottom <= t.boxBottom && t.boxBottom <= t.nextTop }).toEqual({ id: t.id, fits: true });
    }
  });
});

// ── 4. The real jsPDF and the real Sarabun ──────────────────────────────────

describe('4. printed with the REAL jsPDF and the REAL Sarabun', () => {
  async function renderReal(record: CalibrationRecord, file: string) {
    hoisted.state.useReal = true;
    try {
      const result = await render(record);
      const dir = process.env.PHASE54C3_PDF_DIR;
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
  ] as const)('%s: the same text on the same 10 pages; every text element whole; nothing clipped or cut', async (_name, record, pages, file) => {
    const result = await renderReal(record(), file);
    expect(result.pdf.getFontList()).toHaveProperty('Sarabun');
    expect(result.pageCount).toBe(10);
    expect(result.pdf.getNumberOfPages()).toBe(10);
    expect(result.missingData).toEqual([]);
    pages().forEach((texts, i) => expect({ page: i + 1, texts: pageTexts(i + 1) }).toEqual({ page: i + 1, texts }));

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
    expect(checked).toBe(textElements.length - 10 - 2);

    expect(new Set(hoisted.state.fonts)).toEqual(new Set(['Sarabun']));
    expect(hoisted.state.clips).toBe(0);
    expect(hoisted.state.texts.map((t) => t.s).join('')).not.toContain(ELLIPSIS);
    for (const t of tableBottoms(DATA_RECORD)) {
      expect({ id: t.id, fits: t.bottom <= t.boxBottom && t.boxBottom <= t.nextTop }).toEqual({ id: t.id, fits: true });
    }
  });

  it('the standards table: no golden cell shrinks below 8 pt (its size), none is clipped', async () => {
    await renderReal(goldenRecord(BOTH()), 'standards.pdf');
    const sizes = hoisted.state.texts.filter((t) => t.table?.kind === 'standards').map((t) => t.size);
    expect(sizes.length).toBeGreaterThan(0);
    expect(Math.min(...sizes)).toBe(8);
    expect(hoisted.state.clips).toBe(0);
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
    { id: 'CMP9', label: 'Compression', enabledBy: 'A' },
    { id: 'TEN7', label: 'Tension', enabledBy: 'B' },
  ],
};

/** A4 landscape in jsPDF points. */
const PAGE = { width: 841.89, height: 595.28 };

describe('5. the template', () => {
  it.each([
    ['T / C', FORCE, 'T', 'C'],
    ['other ids, other order', ODD_IDS, 'TEN7', 'CMP9'],
  ] as const)('%s: name, scope, A4 landscape, 10 pages in the order and with the rules of ruling 2A', (_name, rt, tension, compression) => {
    const t = buildForceDataRecordPdfTemplate(rt);
    expect(t.name).toBe(FORCE_DATA_RECORD_TEMPLATE_NAME);
    expect(t.name).toBe('Force ISO 7500-1 Data Record');
    expect(t.scope).toBe('calibrationDataRecords');
    expect(t.pageSize).toBe('A4');
    expect(t.orientation).toBe('landscape');
    expect(t.pages!.map((p) => [p.pageNumber, p.pageSize, p.orientation])).toEqual(
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [n, 'A4', 'landscape']),
    );
    const performed = (directionId: string) => ({ directionId, when: 'performed' });
    expect(t.pages!.map((p) => p.directionRule)).toEqual([
      undefined, performed(tension), performed(compression),
      undefined, performed(tension), performed(compression),
      performed(tension), performed(tension), performed(compression), performed(compression),
    ]);
    expect(allElements(t).filter((el) => el.directionRule)).toEqual([]);
    expect(t.elements).toEqual(t.pages![0].elements);
  });

  it('the tables: page, direction, recorder template, columns, widths, header rows, decimals', () => {
    const t = buildForceDataRecordPdfTemplate(ODD_IDS);
    const tables = allElements(t).filter((el) => el.type === 'record-table') as RecordTableElement[];
    const plan: Array<[string, string, typeof RAW_DATA_TABLE]> = [
      ['dr-p2-table', 'TEN7', RAW_DATA_TABLE], ['dr-p3-table', 'CMP9', RAW_DATA_TABLE],
      ['dr-p5-table', 'TEN7', REL_ERR_TABLE], ['dr-p6-table', 'CMP9', REL_ERR_TABLE],
      ['dr-p7-table', 'TEN7', UNC_BUDGET_LEFT_TABLE], ['dr-p8-table', 'TEN7', UNC_BUDGET_RIGHT_TABLE],
      ['dr-p9-table', 'CMP9', UNC_BUDGET_LEFT_TABLE], ['dr-p10-table', 'CMP9', UNC_BUDGET_RIGHT_TABLE],
    ];
    expect(tables.map((el) => el.id)).toEqual(plan.map(([id]) => id));
    tables.forEach((el, i) => {
      const [, direction, table] = plan[i];
      expect([el.id, el.directionId, el.recorderTemplateId, el.sections, el.columns, el.headerRows, el.columnNumberFormat])
        .toEqual([plan[i][0], direction, 'otherTplId', ['M'], table.columns, table.headerRows, table.columnNumberFormat]);
      expect(el.columnWidthMode).toBe('custom');
      expect(el.columnWidthPercents).toEqual(Object.fromEntries(table.columns.map((key, c) => [key, table.percents[c]])));
      expect([el.x, el.width, el.fontSize, el.headerFontSize, el.overflowMode, el.maxWrapLines]).toEqual([20, 802, 7, 7, 'wrap', 2]);
    });
    for (const table of DATA_RECORD_TABLES) {
      expect(table.percents).toHaveLength(table.columns.length);
      expect(table.percents.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 10);
    }
  });

  it('the columns, header rows and decimals exactly as the Excel sheets', () => {
    const U = '{DIR_UNIT}';
    const row = (texts: string[]) => ({ cells: texts.map((text) => ({ text })) });
    const d = (decimals: number, keys: string[]) => Object.fromEntries(keys.map((key) => [key, { decimals }]));
    expect(RAW_DATA_TABLE.columns).toEqual(['M_PT', 'M_STD', 'M_U1', 'M_S1', 'M_F1', 'M_U2', 'M_S2', 'M_F2', 'M_U3', 'M_S3', 'M_F3', 'M_U3R', 'M_S3R', 'M_F3R']);
    expect(RAW_DATA_TABLE.headerRows).toEqual([row([
      `Cal. Point(${U})`, 'Standard',
      `UUC-Run-1\n(${U})`, 'STD-Run-1\n(mV/V)', `STD-Force-1\n(${U})`,
      `UUC-Run-2\n(${U})`, 'STD-Run-2\n(mV/V)', `STD-Force-2\n(${U})`,
      `UUC-Run-3\n(${U})`, 'STD-Run-3\n(mV/V)', `STD-Force-3\n(${U})`,
      `UUC-Run-3${PRIME}\n(${U})`, `STD-Run-3${PRIME}\n(mV/V)`, `STD-Force-3${PRIME}\n(${U})`,
    ])]);
    expect(RAW_DATA_TABLE.columnNumberFormat).toEqual(d(5, ['M_S1', 'M_F1', 'M_S2', 'M_F2', 'M_S3', 'M_F3', 'M_S3R', 'M_F3R']));

    expect(REL_ERR_TABLE.columns).toEqual(['M_PT', 'M_U1', 'M_F1', 'M_Q1', 'M_U2', 'M_F2', 'M_Q2', 'M_U3', 'M_F3', 'M_Q3', 'M_QM', 'M_B', 'M_F3R', 'M_V', 'M_A', 'M_CLS']);
    expect(REL_ERR_TABLE.headerRows).toEqual([
      { cells: [
        ...row(['Cal. Point', 'F1 (UUC)', 'F1 (STD)', 'q1', 'F2 (UUC)', 'F2 (STD)', 'q2', 'F3 (UUC)', 'F3 (STD)', 'q3', 'q (mean)', 'b', "F' (Rev.)", 'v', 'a']).cells,
        { text: 'Point Class', rowSpan: 2 },
      ] },
      row([U, U, U, '%', U, U, '%', U, U, '%', '%', '%', U, '%', '%']),
    ]);
    expect(REL_ERR_TABLE.columnNumberFormat).toEqual({
      ...d(5, ['M_U1', 'M_F1', 'M_U2', 'M_F2', 'M_U3', 'M_F3', 'M_F3R']),
      ...d(3, ['M_Q1', 'M_Q2', 'M_Q3', 'M_QM', 'M_B', 'M_V', 'M_A']),
    });

    expect(UNC_BUDGET_LEFT_TABLE.columns).toEqual(['M_PT', 'M_STD', 'M_Q1', 'M_Q2', 'M_Q3', 'M_QM', 'M_SQ', 'M_HREP', 'M_UREP', 'M_AZ', 'M_AF', 'M_ERES', 'M_MRES', 'M_URES', 'M_UCERT', 'M_PCAL', 'M_UCAL', 'M_TDRIFT', 'M_STEMP']);
    expect(UNC_BUDGET_LEFT_TABLE.headerRows).toEqual([
      row(['Cal. Point', 'Standard Used', 'q1', 'q2', 'q3', 'q avg', 'Eval.,\ns(q)', 'Dist.\nFactor', 'u_rep\n(Type A)', 'aZ', 'aF', 'Eval.\n(aF,aZ)', 'Dist.\nFactor', 'u_res\n(Type B)', 'Cal.\nUncert.\n(Cert.)', 'Dist.\nFactor', 'u_cal', `Temp.\nDrift${TIMES}${DELTA}T`, 'Dist.\nFactor']),
      row([U, '-', '%', '%', '%', '%', '%', `${SQRT}n`, '%', '%', '%', '%', `${SQRT}3`, '%', '%', 'k=2', '%', '%', `${SQRT}3`]),
    ]);
    // Every number 0.00000 except O (Cal. Uncert., text in the Excel).
    expect(UNC_BUDGET_LEFT_TABLE.columnNumberFormat).toEqual(d(5, ['M_Q1', 'M_Q2', 'M_Q3', 'M_QM', 'M_SQ', 'M_HREP', 'M_UREP', 'M_AZ', 'M_AF', 'M_ERES', 'M_MRES', 'M_URES', 'M_PCAL', 'M_UCAL', 'M_TDRIFT', 'M_STEMP']));

    expect(UNC_BUDGET_RIGHT_TABLE.columns).toEqual(['M_PT', 'M_STD', 'M_UTEMP', 'M_DSTD', 'M_VDRIFT', 'M_UDRIFT', 'M_LIN', 'M_YLIN', 'M_ULIN', 'M_USTD', 'M_UC', 'M_NU', 'M_K', 'M_U', 'M_CMC', 'M_REPU']);
    expect(UNC_BUDGET_RIGHT_TABLE.headerRows).toEqual([
      row(['Cal. Point', 'Standard Used', 'u_temp', 'Drift of\nStd.', 'Dist.\nFactor', 'u_drift', 'Lin.\nApprox.', 'Dist.\nFactor', 'u_lin', 'u_std\n(Type B)', 'u_c', 'v_eff', 'k', 'U', 'CMC', 'Report U']),
      row([U, '-', '%', '%', `${SQRT}3`, '%', '%', `${SQRT}3`, '%', '%', '%', '-', '95.45%', '%', '%', '%']),
    ]);
    // U and X (Drift of Std., Lin. Approx.) are text in the Excel; ν_eff 0.00E+00; k and Report U 0.00.
    expect(UNC_BUDGET_RIGHT_TABLE.columnNumberFormat).toEqual({
      ...d(5, ['M_UTEMP', 'M_VDRIFT', 'M_UDRIFT', 'M_YLIN', 'M_ULIN', 'M_USTD', 'M_UC', 'M_U', 'M_CMC']),
      M_NU: { decimals: 2, scientific: true },
      ...d(2, ['M_K', 'M_REPU']),
    });
  });

  it('every text under or over a table lies inside its column, ending (numbers) or starting (labels) at the cells\' padding', () => {
    for (const page of DATA_RECORD.pages!) {
      const table = page.elements.find((el) => el.type === 'record-table') as RecordTableElement | undefined;
      if (!table) continue;
      const widths = declaredRecordTableColumnWidths(table.columns!, table.width!, table.columnWidthMode, table.columnWidthPercents)!;
      const xs = widths.map((_, i) => table.x + widths.slice(0, i).reduce((a, b) => a + b, 0));
      const aligned = page.elements.filter((el) => /^dr-p\d+-(residual|start-temp|end-temp)-/.test(el.id));
      if (/p[23]-table/.test(table.id)) expect(aligned).toHaveLength(14 + 5 + 5);
      if (/p[56]-table/.test(table.id)) expect(aligned).toHaveLength(16);
      for (const el of aligned) {
        const i = xs.findIndex((x, c) => el.x >= x - 1e-9 && el.x < x + widths[c]);
        const right = el.align === 'right';
        expect({ id: el.id, x: el.x, end: el.x + el.width! }).toEqual({
          id: el.id,
          x: right ? xs[i] : xs[i] + 4,
          end: xs[i] + widths[i] - 4,
        });
      }
    }
  });

  it('on every page, no two boxes overlap and every box lies inside the landscape A4 page', () => {
    for (const page of DATA_RECORD.pages!) {
      const boxes = page.elements
        .filter((el) => el.type !== 'line')
        .map((el) => ({ id: el.id, x0: el.x, y0: el.y, x1: el.x + (el.width ?? 0), y1: el.y + (el.height ?? 0) }));
      for (const b of boxes) {
        expect([b.id, b.x0 >= 0 && b.y0 >= 0 && b.x1 <= PAGE.width && b.y1 <= PAGE.height && b.x1 > b.x0 && b.y1 > b.y0]).toEqual([b.id, true]);
      }
      for (const [i, a] of boxes.entries()) {
        for (const b of boxes.slice(i + 1)) {
          const overlap = a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
          expect([a.id, b.id, overlap]).toEqual([a.id, b.id, false]);
        }
      }
    }
  });

  it('element ids and page ids are unique', () => {
    const ids = allElements(DATA_RECORD).map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => /^dr-p(10|[1-9])-/.test(id))).toBe(true);
    expect(new Set(DATA_RECORD.pages!.map((p) => p.id)).size).toBe(10);
  });

  it('every font is Sarabun: text elements, every record-table style, the standards table', () => {
    const els = allElements(DATA_RECORD);
    for (const el of els.filter((e) => e.type === 'text')) expect([el.id, el.font]).toEqual([el.id, 'Sarabun']);
    for (const el of els.filter((e) => e.type === 'record-table')) {
      expect([el.headerStyle?.font, el.cellStyle?.font, el.sectionHeaderStyle?.font]).toEqual(['Sarabun', 'Sarabun', 'Sarabun']);
    }
    expect(els.filter((e) => e.type === 'standards-table').map((el) => [el.font, el.fontSize, el.columnsLayout, el.width, el.height]))
      .toEqual([['Sarabun', 8, 'dataRecord', 802, 350]]);
  });

  it('no checkbox, chart or treb-table; only the listed element types', () => {
    const types = new Set(allElements(DATA_RECORD).map((el) => el.type));
    expect([...types].sort()).toEqual(['image', 'line', 'record-table', 'standards-table', 'text']);
  });

  it('INS1–INS6 print Normal / Abnormal; their texts are the recorder template\'s labels, byte for byte', () => {
    const page1 = DATA_RECORD.pages![0].elements;
    for (let i = 1; i <= 6; i++) {
      const el = page1.find((e) => e.id === `dr-p1-ins${i}`)!;
      expect([el.dataSource?.key, el.booleanText]).toEqual([`record.recordInputs.INS${i}`, { true: 'Normal', false: 'Abnormal' }]);
      expect(page1.find((e) => e.id === `dr-p1-ins${i}-text`)!.staticText).toBe(FORCE_RECORD_INPUTS[i - 1].label);
    }
    expect(STATIC_TEXT.inspection).toEqual(INSPECTION);
  });

  it('the header logo, address, phone and website are read from Company settings, never typed in', () => {
    const els = allElements(DATA_RECORD);
    for (const key of ['company.logo', 'company.address', 'company.phone', 'company.website', 'page.counter', 'record.reviewerSignature']) {
      expect([key, els.filter((el) => el.dataSource?.key === key)]).toEqual([key, expect.any(Array)]);
      expect(els.filter((el) => el.dataSource?.key === key)).toHaveLength(10);
    }
    const typed = els.map((el) => el.staticText ?? '').join('\n');
    expect(typed).not.toContain('Buddhamonthon');
    expect(typed).not.toContain('024 8471');
    expect(typed).not.toContain('scsinstruments');
    expect(els.filter((el) => el.type === 'image').every((el) => el.dataSource?.key !== undefined && !el.imageUrl && !el.imagePath)).toBe(true);
    // The footer: one empty text per page, for the owner's Form No.
    expect(els.filter((el) => el.id.endsWith('-footer')).map((el) => [el.staticText, el.fontSize, el.align])).toEqual(Array(10).fill(['', 8, 'right']));
  });

  it('no template text contains ν; the value blocks name their direction; no element binds another key family', () => {
    const t = buildForceDataRecordPdfTemplate(ODD_IDS);
    const els = allElements(t);
    expect(JSON.stringify(t)).not.toContain(NU);
    for (const [i, page] of t.pages!.entries()) {
      const directionId = page.directionRule?.directionId;
      for (const el of page.elements.filter((e) => e.certificateText)) {
        expect([el.id, el.certificateText.directionId, el.staticText, el.dataSource]).toEqual([el.id, directionId, undefined, undefined]);
        expect(REQUIRED_BLOCK_IDS).toContain(el.certificateText.blockId);
      }
      if (!directionId) expect([i + 1, page.elements.some((e) => e.certificateText)]).toEqual([i + 1, false]);
    }
    const keys = [...new Set(els.flatMap((el) => (el.dataSource?.key ? [el.dataSource.key] : [])))].sort();
    expect(keys).toEqual([
      'company.address', 'company.logo', 'company.phone', 'company.website', 'page.counter',
      'record.contextSnapshot.item.accessories', 'record.contextSnapshot.item.assetTag',
      'record.contextSnapshot.item.calibrationDate', 'record.contextSnapshot.item.manufacturer',
      'record.contextSnapshot.item.model', 'record.contextSnapshot.item.name', 'record.contextSnapshot.item.serialNumber',
      'record.contextSnapshot.job.assignedStaffName', 'record.contextSnapshot.job.jobId',
      'record.directions.CMP9.remark', 'record.directions.TEN7.remark',
      'record.recordInputs.INS1', 'record.recordInputs.INS2', 'record.recordInputs.INS3',
      'record.recordInputs.INS4', 'record.recordInputs.INS5', 'record.recordInputs.INS6',
      'record.reviewerSignature', 'record.reviewerSignature.signedDate', 'record.reviewerSignature.signerName',
    ]);
  });

  it('wrong directions throw', () => {
    const dir = (id: string, label: string) => ({ id, label, enabledBy: id });
    for (const directions of [undefined, [dir('T', 'Tension')], [dir('T', 'Tension'), dir('S', 'Shear')], [dir('T', 'Tension'), dir('T2', 'Tension')]]) {
      expect(() => buildForceDataRecordPdfTemplate({ id: 'x', name: 'X', directions } as any))
        .toThrow(/exactly two directions, labelled "Tension" and "Compression"/);
    }
  });

  describe('read back through pdfTemplateService', () => {
    beforeEach(() => {
      store().clear();
      setDocSpy().mockClear();
    });

    it('createTemplate → getTemplate keeps every page, element, rule, table setting and font', async () => {
      const built = buildForceDataRecordPdfTemplate(ODD_IDS);
      const id = await pdfTemplateService.createTemplate(built);
      const read = (await pdfTemplateService.getTemplate(id))!;

      expect(read.name).toBe(FORCE_DATA_RECORD_TEMPLATE_NAME);
      expect(read.scope).toBe('calibrationDataRecords');
      expect(read.orientation).toBe('landscape');
      expect(read.pages!.map((p) => [p.orientation, p.directionRule])).toEqual(built.pages!.map((p) => [p.orientation, p.directionRule]));
      const readEls = allElements(read);
      const builtEls = allElements(built);
      expect(readEls.map((el) => el.id)).toEqual(builtEls.map((el) => el.id));
      const kept = (el: PdfElement) => [
        el.id, el.x, el.y, el.width, el.height, el.font, el.directionId, el.recorderTemplateId, el.columns, el.headerRows,
        el.columnWidthMode, el.columnWidthPercents, el.columnNumberFormat, el.certificateText, el.booleanText, el.columnsLayout,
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

describe('6. createForceDataRecordPdfTemplate (the run)', () => {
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
  const REV3 = {
    name: FORCE.name,
    status: 'published',
    version: 1,
    directions: FORCE.directions,
    sections: TEMPLATE.sections,
    reportBlocks: TEMPLATE.reportBlocks,
  };
  const elementCount = allElements(DATA_RECORD).length;

  beforeEach(() => {
    store().clear();
    writes = [];
    seed(`recorderTemplates/${FORCE.id}`, REV3);
    seed('recorderTemplates/utm', { name: 'UTM', status: 'active', version: 1 });
    seed('pdf_templates/existing', { name: 'Force ISO 7500-1 Certificate', scope: 'calibrationRecords' });
  });

  it('report only by default: the ids, the 10 pages with their rules and element counts, and nothing written', async () => {
    const before = snapshot();
    const outcome = await createForceDataRecordPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: false });
    expect(outcome.kind).toBe('report');
    const tension = 'only when Tension (T) was performed';
    const compression = 'only when Compression (C) was performed';
    expect(outcome.lines).toEqual([
      'Recorder template: Force ISO 7500-1 Rev.3 (id force-iso-7500-1-rev3)',
      'Tension:           id T',
      'Compression:       id C',
      'PDF template:      Force ISO 7500-1 Data Record (scope calibrationDataRecords, A4 landscape)',
      'Pages:             10',
      `Elements:          ${elementCount}`,
      ...DATA_RECORD.pages!.map((p, i) => `  page ${i + 1}: ${p.elements.length} elements, ${[
        'always - RawData: preliminary inspection, usage standard reference',
        `${tension} - RawData (Tension)`,
        `${compression} - RawData (Compression)`,
        'always - RelErr: Tables 1 and 2, note',
        `${tension} - RelErr (Tension)`,
        `${compression} - RelErr (Compression)`,
        `${tension} - UncBudget (Tension), columns A-S`,
        `${tension} - UncBudget (Tension), columns A, B, T-AG`,
        `${compression} - UncBudget (Compression), columns A-S`,
        `${compression} - UncBudget (Compression), columns A, B, T-AG`,
      ][i]}`),
      'Report only - nothing written. Add --apply to write.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('--apply writes ONE document, to pdf_templates, and reports its id', async () => {
    const outcome = await createForceDataRecordPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    expect(outcome.kind).toBe('written');
    expect(writes).toHaveLength(1);
    expect(writes[0].collection).toBe('pdf_templates');
    expect(writes[0].data.name).toBe('Force ISO 7500-1 Data Record');
    expect(writes[0].data.scope).toBe('calibrationDataRecords');
    expect(writes[0].data.orientation).toBe('landscape');
    expect(writes[0].data.pages).toHaveLength(10);
    expect(writes[0].data.pages[1].directionRule).toEqual({ directionId: 'T', when: 'performed' });
    expect(outcome.lines).toContain(`Written: pdf_templates/${writes[0].id}`);
    // The other documents are untouched.
    expect(store().get('pdf_templates/existing')!.data).toEqual({ name: 'Force ISO 7500-1 Certificate', scope: 'calibrationRecords' });
    expect(store().get(`recorderTemplates/${FORCE.id}`)!.data).toEqual(REV3);
  });

  it('a second --apply stops on the name it just wrote', async () => {
    await createForceDataRecordPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    const again = await createForceDataRecordPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    expect(again.kind).toBe('stopped');
    expect(again.lines.join('\n')).toContain('already exists');
    expect(writes).toHaveLength(1);
  });

  it.each([
    ['no recorder template has the name', 'Force', /0 match/],
    ['two recorder templates have the name', 'Force ISO 7500-1 Rev.3', /2 match/],
    ['the recorder template has one direction', 'UTM', /exactly two directions/],
  ])('stops, writes nothing: %s', async (name, given, message) => {
    if (name.startsWith('two')) seed('recorderTemplates/forceCopy', { ...REV3, status: 'draft', version: 0 });
    const before = snapshot();
    const outcome = await createForceDataRecordPdfTemplate(adminDb(), { recorderTemplateName: given, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines.join('\n')).toMatch(message);
    expect(outcome.lines[outcome.lines.length - 1]).toBe('STOPPED - nothing written.');
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('stops, writes nothing: a value block or a table column is missing, naming them (Rev.2)', async () => {
    const noOverall = (TEMPLATE.reportBlocks ?? []).filter((b) => b.id !== 'DOVERALL');
    const noYlin = TEMPLATE.sections.map((s) => ({ ...s, columns: s.columns.filter((c) => c.id !== 'YLIN') }));
    seed(`recorderTemplates/${FORCE.id}`, { ...REV3, reportBlocks: noOverall, sections: noYlin });
    const before = snapshot();
    const outcome = await createForceDataRecordPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines).toEqual([
      "Recorder template 'Force ISO 7500-1 Rev.3' does not hold everything this data record prints:",
      '  - text blocks missing: DOVERALL',
      '  - columns missing: M_YLIN',
      'Use the recorder template "Force ISO 7500-1 Rev.3" (Phase 54C2).',
      'STOPPED - nothing written.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('missingFromRecorderTemplate: Rev.3 holds everything; nothing = the 19 blocks and the 49 columns', () => {
    expect(missingFromRecorderTemplate({ sections: TEMPLATE.sections, reportBlocks: TEMPLATE.reportBlocks })).toEqual({ blocks: [], columns: [] });
    const none = missingFromRecorderTemplate({});
    expect(none.blocks).toEqual([...REQUIRED_BLOCK_IDS]);
    expect(none.blocks).toHaveLength(19);
    expect(none.columns).toEqual([...new Set(DATA_RECORD_TABLES.flatMap((t) => t.columns))]);
    expect(none.columns).toHaveLength(49);
  });

  it('the stop for two matches lists what was found', async () => {
    seed('recorderTemplates/forceCopy', { ...REV3, status: 'draft', version: 0 });
    const outcome = await createForceDataRecordPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: false });
    const text = outcome.lines.join('\n');
    expect(text).toContain(FORCE.id);
    expect(text).toContain('forceCopy');
  });

  it('parses the documented command line; --apply is off unless given', () => {
    expect(parseArgs(['--recorder-template', 'Force ISO 7500-1 Rev.3'])).toEqual({ recorderTemplateName: 'Force ISO 7500-1 Rev.3', apply: false });
    expect(parseArgs(['--recorder-template', 'Force ISO 7500-1 Rev.3', '--apply'])).toEqual({ recorderTemplateName: 'Force ISO 7500-1 Rev.3', apply: true });
    expect(parseArgs([])).toHaveProperty('error');
    expect(parseArgs(['--recorder-template', '--apply'])).toHaveProperty('error');
    expect((parseArgs([]) as { error: string }).error).toContain('create:force-data-record');
  });
});
