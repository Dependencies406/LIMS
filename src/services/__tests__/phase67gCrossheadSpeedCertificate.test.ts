/**
 * phase67gCrossheadSpeedCertificate.test.ts
 *
 * Phase 67G: scripts/createCrossheadSpeedCertificatePdfTemplate.ts writes the
 * Crosshead Speed certificate PDF template ("Crosshead Speed ASTM E2658
 * Certificate", 5 pages): page 1 and 2 always, one 12-column results table per
 * direction (page 3 Ascending, page 4 Descending), and the Calibration Curve
 * page with End of Certificate, always. Written before the script, as the
 * gate. Proven here with fakes, no real Firestore:
 *   1. printed with SCS-CAL-26040 on "Crosshead Speed ASTM E2658"
 *      (CROSSHEAD_SPEED_CERT_TEMPLATE; spec section 8 inputs on CAL-DMN-001,
 *      stopwatch CAL-ELC-001 picked and frozen, r 0.01 mm/min, rounds 1-12 =
 *      26.4 C, all ticked, no remark): 5 pages, every table cell as
 *      PHASE_67G_PROMPT Task 1 lists it;
 *   2. Ascending only / Descending only -> 4 pages; a Draft preview lists
 *      exactly Received Date and Issued Date as missing (as 66B);
 *   3. 20 calibration points per direction: still 5 pages, every Setting;
 *   4. no text element clips (fake font and the REAL Sarabun); the results
 *      table laid out with the real Sarabun keeps its font above 6 pt and
 *      every cell inside its column (no ellipsis);
 *   5. the template's shape, the read-back through pdfTemplateService and the
 *      script's document = createTemplate's;
 *   6. the run: report only, --apply writes one document, and the refusals.
 *
 * The harness is phase66bCrossheadCertificateRev2.test.ts's (fake jsPDF,
 * render, pageTexts, HEADER / FOOTER, chart page, real Sarabun, the run),
 * phase67fCrossheadSpeedTexts.test.ts's (STANDARDS, PICKED, SPEC_INPUTS,
 * rowsOf, the evaluation) and phase67cRecordStandardsTables.test.ts's
 * stopwatch(), copied: test files export nothing.
 *
 * Every expected table string is PHASE_67G_PROMPT Task 1's (the planner's
 * figures from the spec section 8 inputs), never copied from a render.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Timestamp as AdminTimestamp } from 'firebase-admin/firestore';

const hoisted = vi.hoisted(() => {
  const state = {
    page: 0,
    texts: [] as Array<{ s: string; page: number; el: string | null }>,
    fonts: [] as string[],
    images: [] as number[],
    inText: null as string | null,
    /** Each text element's full text, as the renderer resolved it before wrapping or clipping. */
    resolved: new Map<string, string>(),
    /** The page (0-based) of every filled diamond (lines(..., 'F')) and filled 4 x 4 square (rect(..., 'F')). */
    diamonds: [] as number[],
    squares: [] as number[],
  };
  function makePdf() {
    let fontSize = 10;
    return {
      setFontSize: vi.fn((s: number) => { fontSize = s; }),
      getFontSize: () => fontSize,
      setFont: vi.fn((family: string) => { state.fonts.push(family); }),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      // The Record Chart's calls (phase66aRecordChart.test.ts fakePdf).
      setLineDashPattern: vi.fn(),
      getLineWidth: () => 1,
      getDrawColor: () => '#000000',
      getFillColor: () => '#000000',
      getTextColor: () => '#000000',
      text: vi.fn((s: unknown) => {
        if (typeof s === 'string') state.texts.push({ s, page: state.page, el: state.inText });
      }),
      addPage: vi.fn(() => { state.page += 1; }),
      addImage: vi.fn(() => { state.images.push(state.page); }),
      rect: vi.fn((...args: unknown[]) => {
        if (args[4] === 'F' && args[2] === 4 && args[3] === 4) state.squares.push(state.page);
      }),
      line: vi.fn(),
      lines: vi.fn((...args: unknown[]) => {
        if (args[4] === 'F') state.diamonds.push(state.page);
      }),
      triangle: vi.fn(),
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

import * as firestoreMock from 'firebase/firestore';
import { pdfTemplateService } from '../pdfTemplateService';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import { pdfFontManager } from '../pdfFontManager';
import { computeSafeLineHeight, layoutTextToLines } from '../pdfTextLayoutService';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap, type RecordStandardEnv } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, recordCheckboxIds } from '../recorderTemplateValidation';
import {
  computeRecordTableLayout,
  formatRecordValueForPdf,
  getRecordTableColumns,
  placeRecordTableHeaderGrid,
  recordTableFonts,
  recordTableResolutionDecimals,
  recordTableSource,
} from '../pdf-renderers/renderRecordTable';
import { recordStandardLabels } from '../pdf-renderers/recordStandardLabel';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';
import {
  CROSSHEAD_SPEED_CERTIFICATE_TEMPLATE_NAME,
  USAGE,
  buildCrossheadSpeedCertificatePdfTemplate,
  createCrossheadSpeedCertificatePdfTemplate,
  missingFromRecorderTemplate,
  parseArgs,
} from '../../../scripts/createCrossheadSpeedCertificatePdfTemplate';
import { buildPdfTemplateDocument, type ScriptDb } from '../../../scripts/createCrossheadCertificatePdfTemplate';
import type { ChartElement, PdfElement, PdfTemplate, RecordTableElement } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecordDirectionData, RecordRow, RoundEnvironment } from '../../types';

// -- The characters (String.fromCharCode, so no editor can change them) ------

const ch = (code: number) => String.fromCharCode(code);
const PLUS_MINUS = ch(0x00b1); // plus-minus
const DEGREE = ch(0x00b0); // degree
const APPROX = ch(0x2248); // approximately equal
const EN_DASH = ch(0x2013); // en dash
const CELSIUS = ch(0x2103); // degree Celsius (one character)
const ELLIPSIS = ch(0x2026); // horizontal ellipsis

// -- The record (67F harness: spec section 8 inputs, the stopwatch picked) ---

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
const TWENTY: SpeedInput[] = SPEC_INPUTS.concat(SPEC_INPUTS.slice(0, 9));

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

interface Variation {
  inputs?: SpeedInput[];
  /** Rounds not recorded (all recorded rounds are 26.4 C). */
  leaveOut?: number[];
  ticked?: Record<string, boolean>;
  remark?: string;
}

function environment(variation: Variation): RoundEnvironment[] {
  return Array.from({ length: 12 }, (_, i) => ({ roundIndex: i + 1, temperatureC: 26.4 }))
    .filter((round) => !(variation.leaveOut ?? []).includes(round.roundIndex));
}

/**
 * One direction as commit freezes it: the evaluated rows, the effective r and
 * the filled sentences (`reportText`, 50D2), evaluated by the app's own
 * evaluateMockup with the stopwatch picked (as 67F's evaluate).
 */
function committedDirection(current: DirectionId, variation: Variation = {}): RecordDirectionData {
  const env = environmentToEnvMap(
    environment(variation),
    null,
    { uucResolution: '0.01', uucUnit: 'mm/min' },
    { checkboxIds: CHECKBOX_IDS, values: { ...ALL_TICKED, ...variation.ticked } },
    { directionIds: directionIds(TEMPLATE), current },
    PICKED,
  );
  const rawRows = rowsOf(variation.inputs ?? SPEC_INPUTS);
  const result = evaluateMockup(TEMPLATE, rawRows, env, STANDARDS, {}, {
    DIR_NAME: DIR_NAME[current],
    DIR_UNIT: '',
    UUC_UNIT: 'mm/min',
    REMARK: variation.remark ?? '',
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

/** A 1 x 1 PNG: the logo and both signature images. */
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/** phase67cRecordStandardsTables.test.ts stopwatch(), with the picked constants. */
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
 * Job SCS-CAL-26040 as 66B's golden record, the item a Crosshead Speed
 * machine; the stopwatch frozen in `recordStandardSnapshots.SW` (67A).
 */
function goldenRecord(directions: Record<string, RecordDirectionData>, overrides: Record<string, unknown> = {}): CalibrationRecord {
  return {
    id: 'rec-67g',
    recordNumber: 'CHS-001',
    status: 'approved',
    rows: [],
    summary: {},
    directions,
    conversionSnapshots: {},
    columnUnits: {},
    contextSnapshot: {
      job: {
        jobId: 'SCS-CAL-26040',
        title: 'CAL UTM SCG FIBER',
        customerName: 'SIAM FIBRE CEMENT GROUP COMPANY LIMITED',
        customerAddress: '11 Moo 1 Nong Khae Industrial Estate, Nong Khai Nam, Nong Khae, Saraburi 18140',
        customerContact: '',
        customerEmail: '',
        customerPhone: '',
        assignedStaff: 'uid-staff',
        assignedStaffName: 'Nattawat Rooplor',
        receivedDate: '2026-09-11',
      },
      item: {
        name: 'UTM - Crosshead Speed',
        manufacturer: 'Zwick/Roell',
        model: 'Z050',
        serialNumber: '748487',
        assetTag: '',
        accessories: '-',
        machineLocation: 'QC Laboratory',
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
    approverSignature: { signatureData: PNG, signerName: 'Surasit Tungtaweekiat', signerPosition: 'Laboratory Manager', signedDate: new Date(2026, 8, 11) },
    approvedAt: new Date(2026, 8, 11),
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
const SPEED = { id: 'crosshead-astm-e2658', name: 'Crosshead Speed ASTM E2658', directions: TEMPLATE.directions };
const CERTIFICATE = buildCrossheadSpeedCertificatePdfTemplate(SPEED);

const BOTH = () => ({ AS: committedDirection('AS'), DS: committedDirection('DS') });

// -- The harness --------------------------------------------------------------

const renderer = pdfTemplateRenderer as any;
const originalRenderText = renderer.renderTextElement;
let textSpy: { mockRestore(): void } | undefined;

beforeEach(() => {
  // Every font registration downloads Sarabun: stub it, so it is "loaded" and no test touches the network.
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
  // The renderer reads an image's natural size through Image (a browser global).
  vi.stubGlobal('Image', class {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = 300;
    naturalHeight = 100;
    set src(_value: string) { queueMicrotask(() => this.onload?.()); }
  });
  textSpy = vi.spyOn(renderer, 'renderTextElement').mockImplementation((...args: any[]) => {
    hoisted.state.inText = args[1].id;
    const resolved = renderer.resolveTextElementContent(args[1], args[2], args[3]);
    if (resolved?.text) hoisted.state.resolved.set(args[1].id, resolved.text);
    try {
      return originalRenderText.apply(renderer, args);
    } finally {
      hoisted.state.inText = null;
    }
  });
  hoisted.state.page = 0;
  hoisted.state.texts = [];
  hoisted.state.fonts = [];
  hoisted.state.images = [];
  hoisted.state.resolved = new Map();
  hoisted.state.diamonds = [];
  hoisted.state.squares = [];
});
afterEach(() => {
  vi.unstubAllGlobals();
  // Only this spy: vi.restoreAllMocks() would also reset the jspdf mock's constructor.
  textSpy?.mockRestore();
});

function printContext(record: CalibrationRecord) {
  return {
    record,
    recordTemplate: TEMPLATE,
    conversionRules: [],
    company: COMPANY,
    footer: { text: '', page_number: 1, total_pages: 1 },
  };
}

async function render(record: CalibrationRecord, template: Omit<PdfTemplate, 'id'> = CERTIFICATE) {
  const result = await pdfTemplateRenderer.renderTemplateWithContext(template as PdfTemplate, printContext(record) as any);
  return { ...result, pageCount: hoisted.state.page + 1 };
}

/** Page n (1-based): every drawn text in order, a text element's wrapped lines joined back into one string. */
function pageTexts(n: number): string[] {
  const out: string[] = [];
  let last: string | null = null;
  for (const t of hoisted.state.texts.filter((x) => x.page === n - 1)) {
    if (t.el !== null && t.el === last) out[out.length - 1] += t.s;
    else out.push(t.s);
    last = t.el;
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

function allElements(t: Omit<PdfTemplate, 'id'>): PdfElement[] {
  return t.pages!.flatMap((p) => p.elements);
}

// -- The expected text (PHASE_67G_PROMPT) -----------------------------------------

/** Logo, then the right-hand column, Request No. and Certificate No., every page. */
const HEADER = (page: number, of: number) => [
  '178/57 Soi Buddhamonthon Sai 2 Soi 33, Salathammasop,Thawiwatthana, Bangkok 10170, Thailand',
  'Tel.:',
  '+66 (0) 2 024 8471',
  'www.scsinstruments.co.th',
  `Page ${page} of ${of}`,
  'Request No.:',
  'SCS-CAL-26040',
  'Certificate No.:',
  'SCS-CHD-26023',
];

/** The page footer, every page, with the Speed form number (Report footer). */
const FOOTER = [
  'Reproduction of this certificate, except in full, requires prior written approval from the laboratory.',
  'Results relate only to the items calibrated.',
  'LAB-FM-CP-04-002 Rev.01 Eff. 10-03-2026',
];

/** Every record date "MMMM D, YYYY". */
const LONG_DATE = 'September 11, 2026';

/** 67F's ENV sentence, rounds all 26.4. */
const ENV = (name: string) => `${name}: Temperature 26.4 ${PLUS_MINUS} 0.0 ${DEGREE}C`;
const RANGE = (name: string) => `${name}: 2-250 mm/min`;

const PAGE_1 = (of: number, mode: string, range: string, env: string) => [
  ...HEADER(1, of),
  '- CERTIFICATE OF CALIBRATION -',
  '- Customer Information -',
  "Customer's Name:", 'SIAM FIBRE CEMENT GROUP COMPANY LIMITED',
  "Customer's Address:", '11 Moo 1 Nong Khae Industrial Estate, Nong Khai Nam, Nong Khae, Saraburi 18140',
  '- Equipment Information -',
  "Equipment's Name:", 'UTM - Crosshead Speed',
  'Manufacturer:', 'Zwick/Roell',
  'Model/Type:', 'Z050',
  'Serial Number:', '748487',
  'Accessories:', '-',
  'Mode of Calibration:', mode,
  'Calibration Range:', range,
  'Condition of Machine:', 'Normal',
  'Location of Machine:', 'QC Laboratory',
  '- Calibration Details -',
  'Received Date:', LONG_DATE,
  'Calibration Date:', LONG_DATE,
  'Issued Date:', LONG_DATE,
  'Environmental Condition:', env,
  'Calibrated by:', 'Nattawat Rooplor',
  'Reviewed by:', 'Test Reviewer', 'Quality Officer', LONG_DATE,
  'Approved by:', 'Surasit Tungtaweekiat', 'Laboratory Manager', LONG_DATE,
  ...FOOTER,
];

const METHOD =
  'This device was calibrated using reference standards traceable to the SI unit system. The process ' +
  'follows internal procedure SCS-CP-04 and complies with ASTM E2658-15 requirements. It is recommended that ' +
  'verification be performed in accordance with the latest published issue of ASTM E2658, Verification of ' +
  'Speed for Material Testing Machines.';
const UNCERTAINTY =
  `The reported expanded uncertainty is based on a standard uncertainty multiplied by a coverage factor k ${APPROX} 2, ` +
  'providing a confidence level of approximately 95.45%. Calculations follow GLA-26 published by the Thai ' +
  'Industrial Standards Institute (TISI).';
const BASIS =
  'In accordance with ASTM E2658-15, the machine class is assigned based on the maximum permissible ' +
  'limits as shown in the reference table below.';

const PAGE_2 = (of: number) => [
  ...HEADER(2, of),
  '- Methodology Description -',
  'Calibration Method:',
  METHOD,
  'Measurement Uncertainty:',
  UNCERTAINTY,
  'Machine Classification Basis:',
  BASIS,
  'Class of', 'Relative Error', 'Relative Repeatability',
  'Machine', '%', '%',
  'A', `${PLUS_MINUS} 0.5`, `${PLUS_MINUS} 0.5`,
  'B', `${PLUS_MINUS} 1.0`, `${PLUS_MINUS} 1.0`,
  'C', `${PLUS_MINUS} 2.0`, `${PLUS_MINUS} 2.0`,
  'D', `${PLUS_MINUS} 5.0`, `${PLUS_MINUS} 5.0`,
  'E', `${PLUS_MINUS} 10.0`, `${PLUS_MINUS} 10.0`,
  'F', `${PLUS_MINUS} 20.0`, `${PLUS_MINUS} 20.0`,
  'Reference Standards:',
  'Standard Name', 'Manufacturer', 'Calibrated Range', 'Serial Number', 'Due Date', 'Traceability',
  'Thermo-Hygrometer', '-', `-20 to 70 ${DEGREE}C`, 'SMART1704050462A', 'December 4, 2026', 'NIMT',
  'Digital Stopwatch', 'SEIKO', '10 h', '2O0140', 'March 15, 2027', 'NIMT',
  'Digital Indicator', 'Mitutoyo', `0${EN_DASH}300 mm`, 'DMN-SN-001', 'December 16, 2026', 'NIMT',
  ...FOOTER,
];

/** PHASE_67G_PROMPT Task 2 header rows, as printed (grid order). */
const TABLE_HEADER = [
  'Setting', 'Actual Speed', 'Relative Error', 'Relative', 'Coverage', 'Expanded', 'Class',
  'Speed', 'Run 1', 'Run 2', 'Run 3', 'Average', 'Run 1', 'Run 2', 'Run 3', 'Repeatability', 'Factor-k', 'Uncertainty-U', 'of',
  'mm/min', 'mm/min', 'mm/min', 'mm/min', 'mm/min', '%', '%', '%', '%', 'C.F. 95.45%', '%', 'Machine',
];

/** PHASE_67G_PROMPT Task 1, the 11 rows, both directions. */
const TABLE_ROWS: string[][] = [
  '2.00 | 2.00088 | 2.00127 | 2.00830 | 2.00348 | -0.044 | -0.064 | -0.41 | 0.37 | 2.04 | 0.60 | A',
  '5.00 | 5.02231 | 5.01761 | 5.02356 | 5.02116 | -0.44 | -0.35 | -0.47 | 0.12 | 2.00 | 0.74 | A',
  '10.00 | 10.03354 | 10.04921 | 10.00756 | 10.03010 | -0.33 | -0.49 | -0.076 | 0.41 | 2.13 | 0.47 | A',
  '20.00 | 19.99154 | 20.08526 | 20.02864 | 20.03515 | 0.042 | -0.42 | -0.14 | 0.47 | 2.87 | 0.48 | A',
  '30.00 | 30.03255 | 30.04720 | 30.02027 | 30.03334 | -0.11 | -0.16 | -0.068 | 0.090 | 2.03 | 0.35 | A',
  '40.00 | 39.92561 | 40.04349 | 39.90408 | 39.95773 | 0.19 | -0.11 | 0.24 | 0.35 | 4.53 | 0.54 | A',
  '60.00 | 60.02848 | 60.04543 | 60.15258 | 60.07550 | -0.047 | -0.076 | -0.25 | 0.21 | 3.31 | 0.35 | A',
  '100.00 | 100.00543 | 100.14343 | 100.33900 | 100.16262 | -0.0054 | -0.14 | -0.34 | 0.33 | 4.53 | 0.47 | A',
  '150.00 | 149.99397 | 150.31616 | 149.93999 | 150.08337 | 0.0040 | -0.21 | 0.040 | 0.25 | 3.31 | 0.35 | A',
  '200.00 | 199.92547 | 200.06345 | 200.08122 | 200.02338 | 0.037 | -0.032 | -0.041 | 0.078 | 2.13 | 0.35 | A',
  '250.00 | 249.93068 | 250.37270 | 249.66080 | 249.98806 | 0.028 | -0.15 | 0.14 | 0.28 | 4.53 | 0.42 | A',
].map((row) => row.split(' | '));

const RES = 'Machine Resolution: 0.01 mm/min';

/** A results page; the blank Remark prints nothing; no End of Certificate. */
const RESULTS_PAGE = (page: number, of: number, name: string, rows: string[][] = TABLE_ROWS) => [
  ...HEADER(page, of),
  '- Measurement Results -',
  RES,
  `Mode of Calibration:   ${name}`,
  ...TABLE_HEADER,
  ...rows.flat(),
  ...FOOTER,
];

const AXIS_TITLES = ['Speed Setting (mm/min)', 'Average Actual Speed (mm/min)'];

/**
 * The Calibration Curve page: header, heading, the chart's texts, End of
 * Certificate, footer. The chart's texts are its axis titles, its legend
 * (sorted: their drawing order is the renderer's business) and the tick
 * numbers (the renderer's own nice-number rule; checked as numbers only).
 */
function expectChartPage(n: number, of: number, legends: string[]) {
  const texts = pageTexts(n);
  const head = [...HEADER(n, of), '- Calibration Curve -'];
  const tail = ['- End of Certificate -', ...FOOTER];
  expect(texts.slice(0, head.length)).toEqual(head);
  expect(texts.slice(texts.length - tail.length)).toEqual(tail);
  const chartTexts = texts.slice(head.length, texts.length - tail.length);
  const isTick = (s: string) => /^-?\d+(\.\d+)?$/.test(s);
  expect(chartTexts.filter((s) => !isTick(s)).sort()).toEqual([...AXIS_TITLES, ...legends].sort());
  expect(chartTexts.filter(isTick).length).toBeGreaterThan(0);
}

/** Filled diamonds and squares drawn on page n (1-based). */
const markers = (n: number) => ({
  diamonds: hoisted.state.diamonds.filter((p) => p === n - 1).length,
  squares: hoisted.state.squares.filter((p) => p === n - 1).length,
});

// -- 1. SCS-CAL-26040, both directions ------------------------------------------

describe('1. SCS-CAL-26040, both directions', () => {
  it('5 pages; page 1, page 2, Ascending, Descending (every table cell as the prompt), the Calibration Curve', async () => {
    const result = await render(goldenRecord(BOTH()));

    expect(result.pageCount).toBe(5);
    expect(result.missingData).toEqual([]);
    expect(pageTexts(1)).toEqual(PAGE_1(
      5,
      'Ascending and Descending',
      `${RANGE('Ascending')}; ${RANGE('Descending')}`,
      `${ENV('Ascending')}; ${ENV('Descending')}`,
    ));
    expect(pageTexts(2)).toEqual(PAGE_2(5));
    expect(pageTexts(3)).toEqual(RESULTS_PAGE(3, 5, 'Ascending'));
    expect(pageTexts(4)).toEqual(RESULTS_PAGE(4, 5, 'Descending'));
    expectChartPage(5, 5, ['Ascending', 'Descending']);
    for (const n of [1, 2, 3, 4, 5]) expect(pageTexts(n)).toContain(`Page ${n} of 5`);
  });

  it('the table body alone, row by row, on pages 3 and 4: the 11 rows of the prompt', async () => {
    await render(goldenRecord(BOTH()));
    for (const page of [3, 4]) {
      const texts = pageTexts(page);
      const start = texts.indexOf('Setting') + TABLE_HEADER.length;
      const body = Array.from({ length: 11 }, (_, r) => texts.slice(start + r * 12, start + (r + 1) * 12));
      body.forEach((row, r) => expect({ page, r, row }).toEqual({ page, r, row: TABLE_ROWS[r] }));
      expect(texts.slice(start + 11 * 12)).toEqual(FOOTER);
    }
  });

  it('page 5 draws 11 + 1 diamonds (Ascending) and 11 + 1 squares (Descending); no marker on pages 1-4', async () => {
    await render(goldenRecord(BOTH()));
    expect([1, 2, 3, 4, 5].map(markers)).toEqual([
      ...Array(4).fill({ diamonds: 0, squares: 0 }),
      { diamonds: 12, squares: 12 },
    ]);
  });

  it('End of Certificate only under the chart; no text has an ellipsis', async () => {
    await render(goldenRecord(BOTH()));
    const ends = hoisted.state.texts.filter((t) => t.s === '- End of Certificate -');
    expect(ends.map((t) => t.page)).toEqual([4]);
    expect(hoisted.state.texts.filter((t) => t.s.includes(ELLIPSIS))).toEqual([]);
  });

  it('every text is drawn in Sarabun; the logo prints on every page, the two signatures on page 1', async () => {
    await render(goldenRecord(BOTH()));
    expect(hoisted.state.fonts.length).toBeGreaterThan(0);
    expect(new Set(hoisted.state.fonts)).toEqual(new Set(['Sarabun']));
    expect(hoisted.state.images).toEqual([0, 0, 0, 1, 2, 3, 4]);
  });
});

// -- 2. One direction, a Draft ----------------------------------------------------

describe('2. one direction, a Draft preview', () => {
  it('Ascending only: 4 pages, "Page 4 of 4", the chart page with the Ascending line only', async () => {
    const ascending = committedDirection('AS', { ticked: { DES: false }, leaveOut: [7, 8, 9, 10, 11, 12] });
    const result = await render(goldenRecord({ AS: ascending }));

    expect(result.pageCount).toBe(4);
    expect(result.missingData).toEqual([]);
    expect(pageTexts(1)).toEqual(PAGE_1(4, 'Ascending', RANGE('Ascending'), ENV('Ascending')));
    expect(pageTexts(2)).toEqual(PAGE_2(4));
    expect(pageTexts(3)).toEqual(RESULTS_PAGE(3, 4, 'Ascending'));
    expectChartPage(4, 4, ['Ascending']);
    expect(pageTexts(4)).toContain('Page 4 of 4');
    expect(markers(4)).toEqual({ diamonds: 12, squares: 0 });
  });

  it('Descending only: 4 pages, pages 1 and 2, then Descending, then the chart page with the Descending line only', async () => {
    const descending = committedDirection('DS', { ticked: { ASC: false }, leaveOut: [1, 2, 3, 4, 5, 6] });
    const result = await render(goldenRecord({ DS: descending }));

    expect(result.pageCount).toBe(4);
    expect(result.missingData).toEqual([]);
    expect(pageTexts(1)).toEqual(PAGE_1(4, 'Descending', RANGE('Descending'), ENV('Descending')));
    expect(pageTexts(2)).toEqual(PAGE_2(4));
    expect(pageTexts(3)).toEqual(RESULTS_PAGE(3, 4, 'Descending'));
    expectChartPage(4, 4, ['Descending']);
    expect(markers(4)).toEqual({ diamonds: 0, squares: 12 });
  });

  it('a Draft preview lists exactly Received Date and Issued Date as missing (as 66B); the chart page still prints', async () => {
    const draft = goldenRecord(BOTH(), {
      status: 'draft',
      approvedAt: undefined,
      reviewerSignature: undefined,
      approverSignature: undefined,
    });
    (draft as any).contextSnapshot.job.receivedDate = '';
    const result = await render(draft);

    expect(result.missingData.map((m) => m.dataSource).sort()).toEqual(['record.approvedAt', 'record.contextSnapshot.job.receivedDate']);
    const page1 = pageTexts(1);
    expect(page1.slice(page1.indexOf('Received Date:'), page1.indexOf('Environmental Condition:'))).toEqual([
      'Received Date:', 'Calibration Date:', LONG_DATE, 'Issued Date:',
    ]);
    expect(page1.slice(page1.indexOf('Calibrated by:'), page1.indexOf(FOOTER[0]))).toEqual([
      'Calibrated by:', 'Nattawat Rooplor', 'Reviewed by:', 'Approved by:',
    ]);
    expect(result.pageCount).toBe(5);
    expectChartPage(5, 5, ['Ascending', 'Descending']);
    expect(markers(5)).toEqual({ diamonds: 12, squares: 12 });
  });
});

// -- 3. Twenty calibration points ---------------------------------------------------

describe('3. a direction with 20 calibration points', () => {
  it('still 5 pages, all 20 Settings printed in order on pages 3 and 4, 20 + 1 markers per line on the chart', async () => {
    expect(TWENTY).toHaveLength(20);
    const result = await render(goldenRecord({
      AS: committedDirection('AS', { inputs: TWENTY }),
      DS: committedDirection('DS', { inputs: TWENTY }),
    }));

    expect(result.pageCount).toBe(5);
    const settings = TWENTY.map(([s]) => s.toFixed(2));
    for (const page of [3, 4]) {
      const texts = pageTexts(page);
      const start = texts.indexOf('Setting') + TABLE_HEADER.length;
      expect(texts.slice(start - TABLE_HEADER.length, start)).toEqual(TABLE_HEADER);
      expect(Array.from({ length: 20 }, (_, i) => texts[start + i * 12])).toEqual(settings);
      // The first 11 rows are the prompt's, the next 9 repeat its first 9.
      expect(Array.from({ length: 20 }, (_, i) => texts.slice(start + i * 12, start + (i + 1) * 12)))
        .toEqual([...TABLE_ROWS, ...TABLE_ROWS.slice(0, 9)]);
      expect(texts.slice(start + 20 * 12)).toEqual(FOOTER);
      expect(texts).toContain(`Page ${page} of 5`);
    }
    expectChartPage(5, 5, ['Ascending', 'Descending']);
    expect(markers(5)).toEqual({ diamonds: 21, squares: 21 });
    expect(hoisted.state.texts.filter((t) => t.s.includes(ELLIPSIS))).toEqual([]);
  });
});

// -- 4. No text element clips; the table fits -------------------------------------

describe('4. no text clips, measured with the real Sarabun font', () => {
  async function realSarabunPdf() {
    const { jsPDF } = await vi.importActual<typeof import('jspdf')>('jspdf');
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    for (const [file, style] of [['Sarabun-Regular.ttf', 'normal'], ['Sarabun-Bold.ttf', 'bold']] as const) {
      const bytes = readFileSync(resolve(__dirname, '../../../public/fonts', file));
      pdf.addFileToVFS(file, bytes.toString('base64'));
      pdf.addFont(file, 'Sarabun', style);
    }
    pdf.setFont('Sarabun', 'normal');
    expect(pdf.getFont().fontName).toBe('Sarabun'); // not a silent Helvetica fallback
    return pdf;
  }

  /** How many lines `text` takes in `el`, and how many its height holds (the renderer's rule). */
  function fit(pdf: any, el: PdfElement, text: string) {
    const fontSize = el.fontSize ?? 12;
    pdf.setFont('Sarabun', el.bold ? 'bold' : 'normal');
    pdf.setFontSize(fontSize);
    const lines = layoutTextToLines({ text, maxWidth: el.width ?? 150, pdf, fontSize });
    const lineHeight = computeSafeLineHeight({ fontSize, text });
    return { lines: lines.length, holds: Math.max(1, Math.floor((el.height ?? 0) / lineHeight)) };
  }

  it('every printed text element fits its box, in both the fake and the real font (the chart texts are not text elements)', async () => {
    await render(goldenRecord(BOTH()));
    const drawn = drawnByElement();
    const pdf = await realSarabunPdf();
    const textElements = allElements(CERTIFICATE).filter((el) => el.type === 'text');

    let checked = 0;
    for (const el of textElements) {
      const text = hoisted.state.resolved.get(el.id);
      if (text === undefined) continue;
      // Fake font (what the renderer wrapped here): every line was drawn, nothing clipped.
      expect({ id: el.id, drawn: drawn.get(el.id) }).toEqual({ id: el.id, drawn: text });
      // Real Sarabun: the text wraps to no more lines than the box holds.
      const { lines, holds } = fit(pdf, el, text);
      expect({ id: el.id, text, lines: Math.min(lines, holds) }).toEqual({ id: el.id, text, lines });
      checked += 1;
    }
    // Every text element printed something except the two blank Remarks.
    const silent = textElements.filter((el) => !hoisted.state.resolved.has(el.id)).map((el) => el.id);
    expect(silent).toEqual(['cs-p3-rem', 'cs-p4-rem']);
    expect(checked).toBe(textElements.length - 2);
    for (const id of ['cs-p1-received', 'cs-p2-method', 'cs-p2-basis', 'cs-p5-heading', 'cs-p5-end']) {
      expect([id, hoisted.state.resolved.has(id)]).toEqual([id, true]);
    }
    expect(hoisted.state.resolved.get('cs-p1-received')).toBe(LONG_DATE);
  });

  const THREE_LINE_REMARK =
    'The machine was adjusted by the customer before calibration and the crosshead was run through its full travel ' +
    'twice before the first reading. Readings were taken after a warm-up of 30 minutes, with the load frame empty ' +
    'and the grips removed, at a crosshead speed of 10 mm/min in both directions of travel.';

  it('the Remark box is at least 4 lines and holds a 3-line free remark, drawn whole', async () => {
    const pdf = await realSarabunPdf();
    const remark = `Remark: ${THREE_LINE_REMARK}`;
    for (const id of ['cs-p3-rem', 'cs-p4-rem']) {
      const rem = allElements(CERTIFICATE).find((el) => el.id === id)!;
      const { lines, holds } = fit(pdf, rem, remark);
      expect({ id, lines }).toEqual({ id, lines: 3 });
      expect(holds).toBeGreaterThanOrEqual(4);
    }
    await render(goldenRecord({
      AS: committedDirection('AS', { remark: THREE_LINE_REMARK }),
      DS: committedDirection('DS', { remark: THREE_LINE_REMARK }),
    }));
    const drawn = drawnByElement();
    expect(drawn.get('cs-p3-rem')).toBe(remark);
    expect(drawn.get('cs-p4-rem')).toBe(remark);
  });

  /**
   * The results table laid out as renderRecordTable lays it out (its
   * parameters, renderRecordTable.ts :1110-1202), with the real jsPDF and the
   * real Sarabun registered for that pdf, so pdfFontManager.applyFont takes
   * its Sarabun path unchanged.
   */
  async function tableLayout(inputs: SpeedInput[], tableId: string) {
    const pdf = await realSarabunPdf();
    (pdfFontManager as any).registeredPdfInstances.add(pdf);
    const helpers = renderer.getRendererHelpers();
    const element = allElements(CERTIFICATE).find((el) => el.id === tableId) as RecordTableElement;
    const record = goldenRecord({
      AS: committedDirection('AS', { inputs }),
      DS: committedDirection('DS', { inputs }),
    });
    const columns = getRecordTableColumns(element, TEMPLATE, record.columnUnits ?? {});
    const headerGrid = placeRecordTableHeaderGrid(element, record, columns.length, helpers.normalizePdfText);
    const source = recordTableSource(element, record, TEMPLATE);
    const standardLabels = recordStandardLabels(record);
    const resolutionDecimals = recordTableResolutionDecimals(element, record, TEMPLATE);
    const { headerFont, cellFont, sectionHeaderFont } = recordTableFonts(element);
    const fontSize = element.fontSize ?? element.cellStyle?.fontSize ?? 9;
    const headerFontSize = element.headerFontSize ?? element.headerStyle?.fontSize ?? fontSize;
    const sectionHeaderFontSize = element.sectionHeaderFontSize ?? element.sectionHeaderStyle?.fontSize ?? headerFontSize;
    const cellPadding = 4;
    const cellBold = !!element.cellStyle?.bold;
    const headerBold = element.headerStyle?.bold ?? true;
    const layout = computeRecordTableLayout({
      pdf, columns, rows: source.rows, conversionRules: [], conversionSnapshotFor: (ri, key) =>
        source.conversionSnapshots?.[`${ri}:${key}`],
      standardLabels, resolutionDecimals,
      totalWidth: element.width ?? 400, fontSize, headerFontSize, sectionHeaderFontSize,
      showSectionHeaders: false, spans: [], cellPadding, cellBold, headerBold,
      sectionHeaderBold: element.sectionHeaderStyle?.bold ?? true, helpers,
      cellFont, headerFont, sectionHeaderFont, headerGrid,
      columnWidthMode: element.columnWidthMode, columnWidthPercents: element.columnWidthPercents,
    });
    const widthOf = (text: string, bold: boolean, size: number) => {
      pdf.setFont('Sarabun', bold ? 'bold' : 'normal');
      pdf.setFontSize(size);
      return pdf.getTextWidth(text);
    };
    // Every body cell, at the returned cell font, inside its column.
    const tooWide: string[] = [];
    source.rows.forEach((row, ri) => columns.forEach((col, ci) => {
      const text = helpers.normalizePdfText(formatRecordValueForPdf(row[col.key], col.column, {
        targetUnit: col.unit, rules: [], snapshot: undefined,
      }, col.numberFormat, standardLabels, resolutionDecimals));
      const w = widthOf(text, cellBold, layout.cellFontSize);
      if (w > layout.colWidths[ci] - cellPadding * 2) tooWide.push(`body r${ri} ${col.key} "${text}" ${w} > ${layout.colWidths[ci] - cellPadding * 2}`);
    }));
    // Every header cell (spanning ones over their columns), at the returned header font.
    for (const cell of headerGrid.cells) {
      const width = layout.colWidths.slice(cell.col, cell.col + cell.colSpan).reduce((a, b) => a + b, 0) - cellPadding * 2;
      const w = widthOf(cell.text, headerBold, layout.headerFontSize);
      if (w > width) tooWide.push(`header "${cell.text}" ${w} > ${width}`);
    }
    return { layout, tooWide, columns, rowCount: source.rows.length };
  }

  it.each([
    ['11 rows', SPEC_INPUTS],
    ['20 rows', TWENTY],
  ] as const)('the results table with the real Sarabun, %s: cell font > 6 pt, nothing wider than its column', async (name, inputs) => {
    for (const tableId of ['cs-p3-results', 'cs-p4-results']) {
      const { layout, tooWide, columns, rowCount } = await tableLayout(inputs as SpeedInput[], tableId);
      // For the RESULT.
      console.log(`[67G layout] ${tableId} ${name}: colWidths ${JSON.stringify(layout.colWidths.map((w) => Number(w.toFixed(2))))}` +
        ` (sum ${layout.colWidths.reduce((a, b) => a + b, 0).toFixed(2)}), cellFontSize ${layout.cellFontSize.toFixed(3)},` +
        ` headerFontSize ${layout.headerFontSize.toFixed(3)}`);
      expect(rowCount).toBe(inputs.length);
      expect(columns.map((c) => c.key)).toEqual(['M_S', 'M_V1', 'M_V2', 'M_V3', 'M_VAVG', 'M_E1P', 'M_E2P', 'M_E3P', 'M_REP', 'M_K', 'M_REPU', 'M_CLS']);
      expect(layout.cellFontSize).toBeGreaterThan(6);
      expect(layout.headerFontSize).toBeGreaterThan(6);
      expect(tooWide).toEqual([]);
      expect(layout.colWidths.reduce((a, b) => a + b, 0)).toBeCloseTo(539, 6);
    }
  });
});

// -- 5. The template's shape --------------------------------------------------------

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
};

const COLUMNS = ['M_S', 'M_V1', 'M_V2', 'M_V3', 'M_VAVG', 'M_E1P', 'M_E2P', 'M_E3P', 'M_REP', 'M_K', 'M_REPU', 'M_CLS'];

const HEADER_ROWS = [
  {
    cells: [
      { text: 'Setting' },
      { text: 'Actual Speed', colSpan: 4 },
      { text: 'Relative Error', colSpan: 3 },
      { text: 'Relative' },
      { text: 'Coverage' },
      { text: 'Expanded' },
      { text: 'Class' },
    ],
  },
  {
    cells: ['Speed', 'Run 1', 'Run 2', 'Run 3', 'Average', 'Run 1', 'Run 2', 'Run 3', 'Repeatability', 'Factor-k', 'Uncertainty-U', 'of']
      .map((text) => ({ text })),
  },
  {
    cells: ['mm/min', 'mm/min', 'mm/min', 'mm/min', 'mm/min', '%', '%', '%', '%', 'C.F. 95.45%', '%', 'Machine'].map((text) => ({ text })),
  },
];

const SIG2 = { decimals: 0, mode: 'significant2' };
const FIX5 = { decimals: 5 };
const NUMBER_FORMAT = {
  M_S: { decimals: 0, mode: 'uucResolution' },
  M_V1: FIX5,
  M_V2: FIX5,
  M_V3: FIX5,
  M_VAVG: FIX5,
  M_E1P: SIG2,
  M_E2P: SIG2,
  M_E3P: SIG2,
  M_REP: SIG2,
  M_K: { decimals: 2 },
  M_REPU: SIG2,
};

const PAGE_5_IDS = [
  'cs-p5-logo', 'cs-p5-address', 'cs-p5-tel-label', 'cs-p5-phone', 'cs-p5-website', 'cs-p5-counter',
  'cs-p5-request-label', 'cs-p5-request', 'cs-p5-certificate-label', 'cs-p5-certificate',
  'cs-p5-heading', 'cs-p5-chart', 'cs-p5-end',
  'cs-p5-footer-reproduction', 'cs-p5-footer-results', 'cs-p5-footer-form',
];

describe('5. the template', () => {
  it.each([
    ['AS / DS', SPEED, 'AS', 'DS'],
    ['other ids, other order', ODD_IDS, 'ASC7', 'DSC9'],
  ] as const)('%s: name, scope, A4, 5 pages, the page rules; no element rule', (_name, rt, ascending, descending) => {
    const t = buildCrossheadSpeedCertificatePdfTemplate(rt);
    expect(t.name).toBe(CROSSHEAD_SPEED_CERTIFICATE_TEMPLATE_NAME);
    expect(t.name).toBe('Crosshead Speed ASTM E2658 Certificate');
    expect(t.scope).toBe('calibrationRecords');
    expect(t.pageSize).toBe('A4');
    expect(t.orientation).toBe('portrait');
    expect(t.pages!.map((p) => [p.id, p.pageNumber, p.pageSize, p.orientation])).toEqual(
      [1, 2, 3, 4, 5].map((n) => [`cs-page-${n}`, n, 'A4', 'portrait']),
    );
    expect(t.pages!.map((p) => p.directionRule)).toEqual([
      undefined,
      undefined,
      { directionId: ascending, when: 'performed' },
      { directionId: descending, when: 'performed' },
      undefined,
    ]);
    expect(allElements(t).filter((el) => el.directionRule)).toEqual([]);
    expect(allElements(t).filter((el) => el.staticText === '- End of Certificate -').map((el) => el.id)).toEqual(['cs-p5-end']);
    // Page 1 as 64C (59); page 2 as 64C with a 3 x 8 class table (22 + 24 cells + 12 lines);
    // results: header 10, heading, RES, mode, table, REM, footer 3; chart page as 66B page 7.
    expect(t.pages!.map((p) => p.elements.length)).toEqual([59, 58, 18, 18, 16]);
    expect(t.elements).toEqual(t.pages![0].elements);
  });

  it('the results tables: columns, header rows and number formats as Task 2; one per direction', () => {
    const t = buildCrossheadSpeedCertificatePdfTemplate(ODD_IDS);
    const tables = allElements(t).filter((el) => el.type === 'record-table') as RecordTableElement[];
    expect(tables.map((el) => [el.id, el.directionId])).toEqual([['cs-p3-results', 'ASC7'], ['cs-p4-results', 'DSC9']]);
    for (const table of tables) {
      expect(table).toEqual({
        ...table,
        x: 28,
        y: 158,
        width: 539,
        height: 450,
        recorderTemplateId: 'otherTplId',
        sections: ['M'],
        columns: COLUMNS,
        headerRows: HEADER_ROWS,
        columnNumberFormat: NUMBER_FORMAT,
        fontSize: 9,
        headerFontSize: 9,
        sectionHeaderFontSize: 9,
        headerStyle: { bold: true, backgroundColor: '#f3f4f6', font: 'Sarabun' },
        sectionHeaderStyle: { bold: true, backgroundColor: '#e5e7eb', font: 'Sarabun' },
        cellStyle: { font: 'Sarabun' },
      });
      expect(table.columns).toEqual(COLUMNS);
      expect(table.headerRows).toEqual(HEADER_ROWS);
      expect(table.columnNumberFormat).toEqual(NUMBER_FORMAT);
      expect(table.columnNumberFormat).not.toHaveProperty('M_CLS');
      expect(table.overflowMode).toBeUndefined();
    }
  });

  it('page 2: the paragraphs, the 3-column class table, Reference Standards 32 pt lower than 64C', () => {
    const page2 = CERTIFICATE.pages![1].elements;
    const byId = (id: string) => page2.find((el) => el.id === id)!;
    expect(byId('cs-p2-method').staticText).toBe(METHOD);
    expect(byId('cs-p2-uncertainty').staticText).toBe(UNCERTAINTY);
    expect(byId('cs-p2-basis').staticText).toBe(BASIS);
    const cells = page2.filter((el) => /^cs-p2-class-[hr]\d+c\d+$/.test(el.id));
    expect(cells).toHaveLength(24);
    expect(cells.map((el) => el.staticText)).toEqual([
      'Class of', 'Relative Error', 'Relative Repeatability',
      'Machine', '%', '%',
      ...[['A', '0.5'], ['B', '1.0'], ['C', '2.0'], ['D', '5.0'], ['E', '10.0'], ['F', '20.0']]
        .flatMap(([cls, limit]) => [cls, `${PLUS_MINUS} ${limit}`, `${PLUS_MINUS} ${limit}`]),
    ]);
    expect(page2.filter((el) => el.type === 'line')).toHaveLength(12);
    expect([byId('cs-p2-standards-label').y, byId('cs-p2-standards').y]).toEqual([446 + 32, 462 + 32]);
    expect(byId('cs-p2-standards')).toMatchObject({
      type: 'standards-table', x: 28, width: 539, height: 126, font: 'Sarabun', fontSize: 9,
      showManufacturer: true, dueDateFormat: 'MMMM D, YYYY',
    });
  });

  it('pages 3 and 4: heading at 116, RES left / mode right at 138, REM at 616 height 56; no End of Certificate', () => {
    const t = buildCrossheadSpeedCertificatePdfTemplate(ODD_IDS);
    for (const [index, p, dir, label] of [[2, 'cs-p3', 'ASC7', 'Ascending'], [3, 'cs-p4', 'DSC9', 'Descending']] as const) {
      const els = t.pages![index].elements;
      const byId = (id: string) => els.find((el) => el.id === id)!;
      expect(byId(`${p}-heading`)).toMatchObject({ y: 116, staticText: '- Measurement Results -' });
      expect(byId(`${p}-res`)).toMatchObject({ x: 28, y: 138, certificateText: { blockId: 'RES', directionId: dir } });
      expect(byId(`${p}-mode`)).toMatchObject({ x: 310, y: 138, staticText: `Mode of Calibration:   ${label}` });
      expect(byId(`${p}-rem`)).toMatchObject({ x: 28, y: 616, width: 539, height: 56, certificateText: { blockId: 'REM', directionId: dir } });
      expect(els.some((el) => el.staticText === '- End of Certificate -')).toBe(false);
    }
  });

  it('page 1: the five record dates "MMMM D, YYYY", every other value DD/MM/YYYY', () => {
    const long = allElements(CERTIFICATE).filter((el) => el.dateFormat === 'MMMM D, YYYY').map((el) => el.id);
    expect(long).toEqual(['cs-p1-received', 'cs-p1-calibrated', 'cs-p1-issued', 'cs-p1-reviewer-date', 'cs-p1-approver-date']);
    const others = allElements(CERTIFICATE).filter((el) => el.dateFormat && el.dateFormat !== 'MMMM D, YYYY');
    expect(new Set(others.map((el) => el.dateFormat))).toEqual(new Set(['DD/MM/YYYY']));
  });

  it("page 5: ids and order; the chart field by field; End of Certificate 16 pt under it", () => {
    const t = buildCrossheadSpeedCertificatePdfTemplate(ODD_IDS);
    const page5 = t.pages![4];
    expect(page5.directionRule).toBeUndefined();
    expect(page5.elements.map((el) => el.id)).toEqual(PAGE_5_IDS);
    const byId = (id: string) => page5.elements.find((el) => el.id === id)!;
    expect(byId('cs-p5-heading')).toMatchObject({ y: 116, staticText: '- Calibration Curve -', bold: true, align: 'center' });
    const chart = byId('cs-p5-chart') as ChartElement;
    expect(chart).toEqual({
      id: 'cs-p5-chart',
      type: 'chart',
      x: 28,
      y: 140,
      width: 539,
      height: 460,
      chartType: 'line',
      recorderTemplateId: 'otherTplId',
      font: 'Sarabun',
      fontSize: 9,
      xAxisLabel: 'Speed Setting (mm/min)',
      yAxisLabel: 'Average Actual Speed (mm/min)',
      series: [
        { directionId: 'ASC7', xColumn: 'M_S', yColumn: 'M_VAVG', label: 'Ascending' },
        { directionId: 'DSC9', xColumn: 'M_S', yColumn: 'M_VAVG', label: 'Descending' },
      ],
    });
    const end = byId('cs-p5-end');
    expect(end).toMatchObject({ staticText: '- End of Certificate -', y: 616, bold: true, align: 'center' });
    expect(end.y).toBe(chart.y + chart.height! + 16);
  });

  it('only the listed element types; the chart is the only chart', () => {
    expect(allElements(CERTIFICATE).filter((el) => el.type === 'chart').map((el) => el.id)).toEqual(['cs-p5-chart']);
    const types = new Set(allElements(CERTIFICATE).map((el) => el.type));
    expect([...types].sort()).toEqual(['chart', 'image', 'line', 'record-table', 'standards-table', 'text']);
  });

  it('on every page, no two boxes overlap and every box lies inside the A4 page', () => {
    for (const page of CERTIFICATE.pages!) {
      const boxes = page.elements
        .filter((el) => el.type !== 'line')
        .map((el) => ({ id: el.id, x0: el.x, y0: el.y, x1: el.x + (el.width ?? 0), y1: el.y + (el.height ?? 0) }));
      for (const b of boxes) {
        expect([b.id, b.x0 >= 0 && b.y0 >= 0 && b.x1 <= 595 && b.y1 <= 842 && b.x1 > b.x0 && b.y1 > b.y0]).toEqual([b.id, true]);
      }
      for (const [i, a] of boxes.entries()) {
        for (const b of boxes.slice(i + 1)) {
          const overlap = a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
          expect([a.id, b.id, overlap]).toEqual([a.id, b.id, false]);
        }
      }
    }
  });

  it('element ids are unique; every element id is cs-p<page>-<name> on its own page', () => {
    const ids = allElements(CERTIFICATE).map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const page of CERTIFICATE.pages!) {
      for (const el of page.elements) expect(el.id.startsWith(`cs-p${page.pageNumber}-`)).toBe(true);
    }
  });

  it('every font is Sarabun: text elements, every record-table style, the standards table, the chart', () => {
    const els = allElements(CERTIFICATE);
    for (const el of els.filter((e) => e.type === 'text')) expect([el.id, el.font]).toEqual([el.id, 'Sarabun']);
    for (const el of els.filter((e) => e.type === 'record-table')) {
      expect([el.headerStyle?.font, el.cellStyle?.font, el.sectionHeaderStyle?.font]).toEqual(['Sarabun', 'Sarabun', 'Sarabun']);
    }
    expect(els.filter((e) => e.type === 'standards-table').map((el) => el.font)).toEqual(['Sarabun']);
    expect(els.filter((e) => e.type === 'chart').map((el) => el.font)).toEqual(['Sarabun']);
  });

  it('the header and page counter are read from Company settings on all 5 pages', () => {
    const els = allElements(CERTIFICATE);
    for (const key of ['company.logo', 'company.address', 'company.phone', 'company.website', 'page.counter']) {
      expect(els.filter((el) => el.dataSource?.key === key)).toHaveLength(5);
    }
  });

  it('no element text contains "{DIR_UNIT}"; every non-ASCII text character is one of plus-minus, approx, degree', () => {
    const els = allElements(CERTIFICATE);
    const texts = [
      ...els.map((el) => el.staticText ?? ''),
      ...els.flatMap((el) => ((el as RecordTableElement).headerRows ?? []).flatMap((row) => row.cells.map((cell) => cell.text))),
      ...els.map((el) => (el as ChartElement).xAxisLabel ?? ''),
      ...els.map((el) => (el as ChartElement).yAxisLabel ?? ''),
    ];
    expect(texts.filter((text) => text.includes('{DIR_UNIT}'))).toEqual([]);
    expect(JSON.stringify(CERTIFICATE)).not.toContain('DIR_UNIT');
    const nonAscii = new Set([...texts.join('')].filter((c) => c.charCodeAt(0) > 127));
    expect([...nonAscii].every((c) => [PLUS_MINUS, APPROX, DEGREE].includes(c))).toBe(true);
    expect([...JSON.stringify(CERTIFICATE)].filter((c) => c.charCodeAt(0) > 127 && ![PLUS_MINUS, APPROX, DEGREE].includes(c))).toEqual([]);
  });

  it('wrong directions throw', () => {
    const dir = (id: string, label: string) => ({ id, label, enabledBy: id });
    for (const directions of [
      undefined,
      [dir('AS', 'Ascending')],
      [dir('AS', 'Ascending'), dir('T', 'Tension')],
      [dir('T', 'Tension'), dir('C', 'Compression')],
    ]) {
      expect(() => buildCrossheadSpeedCertificatePdfTemplate({ id: 'x', name: 'X', directions } as any))
        .toThrow(/exactly two directions, labelled "Ascending" and "Descending"/);
    }
  });

  describe('read back through pdfTemplateService', () => {
    beforeEach(() => {
      store().clear();
      setDocSpy().mockClear();
    });

    it('createTemplate -> getTemplate keeps every page, element, rule, the formats and the chart series', async () => {
      const built = buildCrossheadSpeedCertificatePdfTemplate(ODD_IDS);
      const id = await pdfTemplateService.createTemplate(built);
      const read = (await pdfTemplateService.getTemplate(id))!;

      expect(read.name).toBe(CROSSHEAD_SPEED_CERTIFICATE_TEMPLATE_NAME);
      expect(read.scope).toBe('calibrationRecords');
      expect(read.pages!.map((p) => p.directionRule)).toEqual(built.pages!.map((p) => p.directionRule));
      const readEls = allElements(read);
      const builtEls = allElements(built);
      expect(readEls.map((el) => el.id)).toEqual(builtEls.map((el) => el.id));
      for (const [i, el] of builtEls.entries()) {
        const back = readEls[i] as any;
        const want = el as any;
        expect([back.id, back.directionRule, back.directionId, back.recorderTemplateId, back.series, back.xAxisLabel, back.yAxisLabel,
          back.dateFormat, back.dueDateFormat, back.font, back.columns, back.headerRows, back.columnNumberFormat])
          .toEqual([want.id, want.directionRule, want.directionId, want.recorderTemplateId, want.series, want.xAxisLabel, want.yAxisLabel,
            want.dateFormat, want.dueDateFormat, want.font, want.columns, want.headerRows, want.columnNumberFormat]);
      }
    });

    it("the script's document equals createTemplate's, key for key; createdAt/updatedAt are admin Timestamps", async () => {
      await pdfTemplateService.createTemplate(CERTIFICATE);
      expect(setDocSpy()).toHaveBeenCalledTimes(1);
      const service = setDocSpy().mock.calls[0][1] as Record<string, any>;

      const script = buildPdfTemplateDocument(CERTIFICATE);
      expect(Object.keys(script).sort()).toEqual(Object.keys(service).sort());
      const { createdAt: sc, updatedAt: su, ...scriptRest } = script;
      const { createdAt: _vc, updatedAt: _vu, ...serviceRest } = service;
      expect(scriptRest).toStrictEqual(serviceRest);
      expect(sc).toBeInstanceOf(AdminTimestamp);
      expect(su).toBeInstanceOf(AdminTimestamp);
    });
  });
});

// -- 6. The run ---------------------------------------------------------------------

describe('6. createCrossheadSpeedCertificatePdfTemplate (the run)', () => {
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
  /** As the owner imports it (67F): still a DRAFT, so the run must not need it published. */
  const IMPORTED = {
    name: SPEED.name,
    status: 'draft',
    version: 0,
    directions: SPEED.directions,
    sections: TEMPLATE.sections,
    reportBlocks: TEMPLATE.reportBlocks,
  };

  beforeEach(() => {
    store().clear();
    writes = [];
    seed(`recorderTemplates/${SPEED.id}`, IMPORTED);
    seed('recorderTemplates/utm', { name: 'UTM', status: 'active', version: 1 });
    seed('pdf_templates/existing', { name: 'Crosshead Displacement ASTM E2309 Certificate Rev.2', scope: 'calibrationRecords' });
  });

  it('report only by default: the ids, the 5 pages with their element counts, and nothing written', async () => {
    const before = snapshot();
    const outcome = await createCrossheadSpeedCertificatePdfTemplate(adminDb(), { recorderTemplateName: SPEED.name, apply: false });
    expect(outcome.kind).toBe('report');
    expect(outcome.lines).toEqual([
      'Recorder template: Crosshead Speed ASTM E2658 (id crosshead-astm-e2658)',
      'Ascending:         id AS',
      'Descending:        id DS',
      'PDF template:      Crosshead Speed ASTM E2658 Certificate (scope calibrationRecords, A4 portrait)',
      'Pages:             5',
      'Elements:          169',
      '  page 1: 59 elements, always - customer, equipment and calibration details, Calibrated by, Reviewed by / Approved by',
      '  page 2: 58 elements, always - methodology, class table, reference standards',
      '  page 3: 18 elements, only when Ascending (AS) was performed - measurement results (Ascending)',
      '  page 4: 18 elements, only when Descending (DS) was performed - measurement results (Descending)',
      '  page 5: 16 elements, always - Calibration Curve (Ascending and Descending chart), End of Certificate',
      'Report only - nothing written. Add --apply to write.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('--apply writes ONE document, to pdf_templates, and reports its id; the other documents are untouched', async () => {
    const outcome = await createCrossheadSpeedCertificatePdfTemplate(adminDb(), { recorderTemplateName: SPEED.name, apply: true });
    expect(outcome.kind).toBe('written');
    expect(writes).toHaveLength(1);
    expect(writes[0].collection).toBe('pdf_templates');
    expect(writes[0].data.name).toBe('Crosshead Speed ASTM E2658 Certificate');
    expect(writes[0].data.pages).toHaveLength(5);
    expect(writes[0].data.pages[2].directionRule).toEqual({ directionId: 'AS', when: 'performed' });
    expect(writes[0].data.pages[3].directionRule).toEqual({ directionId: 'DS', when: 'performed' });
    expect(writes[0].data.pages[4].directionRule).toBeUndefined();
    expect(writes[0].data.pages[4].elements.find((el: any) => el.id === 'cs-p5-chart').series).toHaveLength(2);
    expect(outcome.lines).toContain(`Written: pdf_templates/${writes[0].id}`);
    expect(outcome.lines[outcome.lines.length - 1]).toBe(`Written: pdf_templates/${writes[0].id}`);
    expect(store().get('pdf_templates/existing')!.data).toEqual({ name: 'Crosshead Displacement ASTM E2309 Certificate Rev.2', scope: 'calibrationRecords' });
    expect(store().get(`recorderTemplates/${SPEED.id}`)!.data).toEqual(IMPORTED);
  });

  it('a second --apply stops on the name it just wrote', async () => {
    await createCrossheadSpeedCertificatePdfTemplate(adminDb(), { recorderTemplateName: SPEED.name, apply: true });
    const again = await createCrossheadSpeedCertificatePdfTemplate(adminDb(), { recorderTemplateName: SPEED.name, apply: true });
    expect(again.kind).toBe('stopped');
    expect(again.lines.join('\n')).toContain("A PDF template named 'Crosshead Speed ASTM E2658 Certificate' already exists");
    expect(writes).toHaveLength(1);
  });

  it.each([
    ['no recorder template has the name', 'Crosshead Speed', /0 match/],
    ['two recorder templates have the name', SPEED.name, /2 match/],
    ['the recorder template has no Ascending / Descending', 'UTM', /exactly two directions/],
  ])('stops, writes nothing: %s', async (name, given, message) => {
    if (name.startsWith('two')) seed('recorderTemplates/speedCopy', { ...IMPORTED, version: 1 });
    const before = snapshot();
    const outcome = await createCrossheadSpeedCertificatePdfTemplate(adminDb(), { recorderTemplateName: given, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines.join('\n')).toMatch(message);
    expect(outcome.lines[outcome.lines.length - 1]).toBe('STOPPED - nothing written.');
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('the stop for two matches lists what was found', async () => {
    seed('recorderTemplates/speedCopy', { ...IMPORTED, version: 1 });
    const outcome = await createCrossheadSpeedCertificatePdfTemplate(adminDb(), { recorderTemplateName: SPEED.name, apply: false });
    const text = outcome.lines.join('\n');
    expect(text).toContain(SPEED.id);
    expect(text).toContain('speedCopy');
  });

  it('stops, writes nothing: the directions are Tension and Compression (the Force template)', async () => {
    seed(`recorderTemplates/${SPEED.id}`, {
      ...IMPORTED,
      directions: [{ id: 'T', label: 'Tension', enabledBy: 'TENS' }, { id: 'C', label: 'Compression', enabledBy: 'COMP' }],
    });
    const outcome = await createCrossheadSpeedCertificatePdfTemplate(adminDb(), { recorderTemplateName: SPEED.name, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines.join('\n')).toContain('labelled "Ascending" and "Descending". Found: T "Tension", C "Compression".');
    expect(writes).toEqual([]);
  });

  it('stops, writes nothing: a sentence block (REM) or a table column (M_REP) is missing, naming it', async () => {
    const noRemark = (TEMPLATE.reportBlocks ?? []).filter((b) => b.id !== 'REM');
    const noRep = TEMPLATE.sections.map((s) => ({ ...s, columns: s.columns.filter((c) => c.id !== 'REP') }));
    seed(`recorderTemplates/${SPEED.id}`, { ...IMPORTED, reportBlocks: noRemark, sections: noRep });
    const before = snapshot();
    const outcome = await createCrossheadSpeedCertificatePdfTemplate(adminDb(), { recorderTemplateName: SPEED.name, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines).toEqual([
      "Recorder template 'Crosshead Speed ASTM E2658' does not hold everything this certificate prints:",
      '  - text blocks missing: REM',
      '  - columns missing: M_REP',
      'Use the recorder template "Crosshead Speed ASTM E2658" with its five certificate text blocks (Phase 67F).',
      'STOPPED - nothing written.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('missingFromRecorderTemplate: the 67F template holds everything; the Displacement-only LLV is not asked for', () => {
    expect(missingFromRecorderTemplate({ sections: TEMPLATE.sections, reportBlocks: TEMPLATE.reportBlocks })).toEqual({ blocks: [], columns: [] });
    expect((TEMPLATE.reportBlocks ?? []).some((b) => b.id === 'LLV')).toBe(false);
  });

  it('parses the documented command line; --apply is off unless given; the usage names the Speed npm script', () => {
    const name = 'Crosshead Speed ASTM E2658';
    expect(parseArgs(['--recorder-template', name])).toEqual({ recorderTemplateName: name, apply: false });
    expect(parseArgs(['--recorder-template', name, '--apply'])).toEqual({ recorderTemplateName: name, apply: true });
    expect(parseArgs([])).toHaveProperty('error');
    expect(parseArgs(['--recorder-template', '--apply'])).toHaveProperty('error');
    expect(USAGE).toBe('Usage: npm.cmd run create:crosshead-speed-certificate -- --recorder-template "<exact name>" [--apply]');
    expect((parseArgs([]) as { error: string }).error).toContain('create:crosshead-speed-certificate');
  });
});
