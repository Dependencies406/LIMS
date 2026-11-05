/**
 * phase66bCrossheadCertificateRev2.test.ts
 *
 * Phase 66B: scripts/createCrossheadCertificateRev2PdfTemplate.ts writes the
 * Crosshead certificate Rev.2 PDF template ("Crosshead Displacement ASTM E2309
 * Certificate Rev.2", 7 pages): the Phase 64C certificate with the record
 * dates "MMMM D, YYYY", no End of Certificate on the classification pages, and
 * a new always-printed last page with the Calibration Curve (Phase 66A Record
 * Chart) and End of Certificate under it. Proven here with fakes, no real
 * Firestore:
 *   1. printed with the SCS-CAL-26040 record on the Rev.2 recorder template
 *      (spec section 9 inputs, both directions, r 0.01 mm, rounds 1-12 =
 *      26.4 C, no remark), pages 1-6 equal the 64C expected text changed ONLY
 *      by the listed differences; page 7 is the chart page;
 *   2. Ascending only -> 5 pages; Descending only -> 5 pages; a Draft preview
 *      lists exactly Received Date and Issued Date as missing (as 64C), and
 *      the chart page still prints;
 *   3. 20 calibration points per direction: still 7 pages, every point;
 *   4. no text element clips (fake font and the REAL Sarabun);
 *   5. the template's shape: pages 1-6 = the 64C build except exactly the
 *      Phase 66B changes, page 7 field by field, the read-back through
 *      pdfTemplateService and the script's document = createTemplate's;
 *   6. the run: report only, --apply writes one document, and the refusals.
 *
 * The harness, the record and the expected text are
 * phase64cCrossheadCertificatePdfTemplate.test.ts's, copied (test files export
 * nothing), with TEMPLATE = CROSSHEAD_REV2_TEMPLATE. The fake jsPDF also takes
 * the Record Chart's calls (phase66aRecordChart.test.ts) and records the page
 * of every filled diamond (lines(..., 'F')) and filled 4 x 4 square
 * (rect(..., 'F')).
 *
 * Differences from the 64C expected text (owner rulings 2026-10-26/27;
 * anything else that differs fails this test):
 *   - '11/09/2026' -> 'September 11, 2026' (Received, Calibration, Issued and
 *     both signed dates); Due Dates '04/12/2026' -> 'December 4, 2026',
 *     '16/12/2026' -> 'December 16, 2026';
 *   - no '- End of Certificate -' on the classification pages;
 *   - "Page x of 7" (both directions) / "of 5" (one direction);
 *   - the last page: header, '- Calibration Curve -', the chart's texts,
 *     '- End of Certificate -', footer.
 * Markers (owner ruling A, 2026-10-27): each printed line draws one marker per
 * point plus one in its legend sample, and the legend shows whenever the
 * chart has 2 lines set (renderRecordChart.ts), so 11 points = 12 markers.
 *
 * `vitest.config` includes only `src/**`, so this test sits next to the 64C
 * test. firebase/firestore mock and fake jsPDF as there.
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
import { computeSafeLineHeight, layoutTextToLines } from '../pdfTextLayoutService';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, recordCheckboxIds } from '../recorderTemplateValidation';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import {
  CROSSHEAD_CERTIFICATE_TEMPLATE_NAME,
  buildCrossheadCertificatePdfTemplate,
  buildPdfTemplateDocument,
  missingFromRecorderTemplate,
  type ScriptDb,
} from '../../../scripts/createCrossheadCertificatePdfTemplate';
import {
  CROSSHEAD_CERTIFICATE_REV2_TEMPLATE_NAME,
  LONG_DATE_IDS,
  USAGE,
  buildCrossheadCertificateRev2PdfTemplate,
  createCrossheadCertificateRev2PdfTemplate,
  parseArgs,
} from '../../../scripts/createCrossheadCertificateRev2PdfTemplate';
import type { ChartElement, PdfElement, PdfPage, PdfTemplate, RecordTableElement } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecordDirectionData, RecordRow, RoundEnvironment } from '../../types';

// -- The characters (String.fromCharCode, so no editor can change them) ------

const ch = (code: number) => String.fromCharCode(code);
const TIMES = ch(0x00d7); // multiplication sign
const PLUS_MINUS = ch(0x00b1); // plus-minus
const DEGREE = ch(0x00b0); // degree
const APPROX = ch(0x2248); // approximately equal
const EN_DASH = ch(0x2013); // en dash
const CELSIUS = ch(0x2103); // degree Celsius (one character)

// -- The record (phase64aCrossheadCertificateText.test.ts :74-144, copied) ---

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

const rowsOf = (inputs: Array<[number, number, number, number]>): RecordRow[] =>
  inputs.map(([PT, B1, B2, B3]) => ({ M_PT: PT, M_STD: DMN_001, M_B1: B1, M_B2: B2, M_B3: B3 }));

type DirectionId = 'AS' | 'DS';
const DIR_NAME: Record<DirectionId, string> = { AS: 'Ascending', DS: 'Descending' };

const CHECKBOX_IDS = recordCheckboxIds(TEMPLATE);
/** ASC, DES and INS1-6 all ticked. */
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(CHECKBOX_IDS.map((id) => [id, true]));

interface Variation {
  rows?: RecordRow[];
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
 * evaluateMockup, as 50H2's committedDirection.
 */
function committedDirection(current: DirectionId, variation: Variation = {}): RecordDirectionData {
  const env = environmentToEnvMap(
    environment(variation),
    null,
    { uucResolution: '0.01', uucUnit: 'mm' },
    { checkboxIds: CHECKBOX_IDS, values: { ...ALL_TICKED, ...variation.ticked } },
    { directionIds: directionIds(TEMPLATE), current },
  );
  const rawRows = variation.rows ?? rowsOf(SPEC_INPUTS);
  const result = evaluateMockup(TEMPLATE, rawRows, env, STANDARDS, {}, {
    DIR_NAME: DIR_NAME[current],
    DIR_UNIT: '',
    UUC_UNIT: 'mm',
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
    uucUnit: 'mm',
    inputs: {},
    summary: {},
    conversionSnapshots: {},
    reportText: Object.fromEntries(Object.entries(texts).map(([id, t]) => [id, t.text])),
  } as unknown as RecordDirectionData;
}

/** A 1 x 1 PNG: the logo and both signature images. */
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/** Job SCS-CAL-26040 (Excel Setup), the reference standards, both signatures with Position. */
function goldenRecord(directions: Record<string, RecordDirectionData>, overrides: Record<string, unknown> = {}): CalibrationRecord {
  return {
    id: 'rec-64c',
    recordNumber: 'CHD-001',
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
        name: 'UTM - Crosshead Displacement',
        manufacturer: 'Zwick/Roell',
        model: 'Z050',
        serialNumber: '748487',
        assetTag: '',
        accessories: '-',
        machineLocation: 'QC Laboratory',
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

/** The Rev.2 recorder template as the script reads it from the database. */
const CROSSHEAD = { id: 'crosshead-astm-e2309-rev2', name: 'Crosshead Displacement ASTM E2309 Rev.2', directions: TEMPLATE.directions };
const CERTIFICATE = buildCrossheadCertificateRev2PdfTemplate(CROSSHEAD);
/** The 64C template from the same source, for test 5. */
const CERTIFICATE_64C = buildCrossheadCertificatePdfTemplate(CROSSHEAD);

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

async function render(record: CalibrationRecord, template: Omit<PdfTemplate, 'id'> = CERTIFICATE) {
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

// -- The expected text ----------------------------------------------------------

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

/** The page footer, every page: Force's, with the Crosshead form number. */
const FOOTER = [
  'Reproduction of this certificate, except in full, requires prior written approval from the laboratory.',
  'Results relate only to the items calibrated.',
  'LAB-FM-CP-03-002 Rev.01 Eff. 10-03-2026',
];

/** Owner ruling 2026-10-27: every record date "MMMM D, YYYY". */
const LONG_DATE = 'September 11, 2026';

const ENV = (name: string) => `${name}: Temperature 26.4 ${PLUS_MINUS} 0.0 ${DEGREE}C`;

/** Report rows 3-34. */
const PAGE_1 = (of: number, mode: string, range: string, env: string) => [
  ...HEADER(1, of),
  '- CERTIFICATE OF CALIBRATION -',
  '- Customer Information -',
  "Customer's Name:", 'SIAM FIBRE CEMENT GROUP COMPANY LIMITED',
  "Customer's Address:", '11 Moo 1 Nong Khae Industrial Estate, Nong Khai Nam, Nong Khae, Saraburi 18140',
  '- Equipment Information -',
  "Equipment's Name:", 'UTM - Crosshead Displacement',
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

/** Report rows 39-59. */
const PAGE_2 = (of: number) => [
  ...HEADER(2, of),
  '- Methodology Description -',
  'Calibration Method:',
  'This device was calibrated using reference standards traceable to the SI unit system. The process follows ' +
    'internal procedure SCS-CP-03 and complies with ASTM E2309/E2309M - 20 requirements. It is recommended that ' +
    'verification be performed in accordance with the latest published issue of Practices E2309/E2309M.',
  'Measurement Uncertainty:',
  `The reported expanded uncertainty is based on a standard uncertainty multiplied by a coverage factor k ${APPROX} 2, ` +
    'providing a confidence level of approximately 95.45%. Calculations follow GLA-26 published by the Thai ' +
    'Industrial Standards Institute (TISI).',
  'Machine Classification Basis:',
  'In accordance with ASTM E2309/E2309M - 20, the machine class is assigned based on the maximum permissible ' +
    'limits as shown in the reference table below.',
  // Report C47:I52, % only, a space after the sign.
  'Class of', 'Relative Resolution', 'Relative Error', 'Relative Repeatability',
  'Machine', '% of Reading', '% of Displacement', '% of Displacement',
  'A', `${PLUS_MINUS} 0.25`, `${PLUS_MINUS} 0.5`, `${PLUS_MINUS} 0.5`,
  'B', `${PLUS_MINUS} 0.5`, `${PLUS_MINUS} 1.0`, `${PLUS_MINUS} 1.0`,
  'C', `${PLUS_MINUS} 1.0`, `${PLUS_MINUS} 2.0`, `${PLUS_MINUS} 2.0`,
  'D', `${PLUS_MINUS} 1.5`, `${PLUS_MINUS} 3.0`, `${PLUS_MINUS} 3.0`,
  // As 50E / 61B print it.
  'Reference Standards:',
  'Standard Name', 'Manufacturer', 'Calibrated Range', 'Serial Number', 'Due Date', 'Traceability',
  'Thermo-Hygrometer', '-', `-20 to 70 ${DEGREE}C`, 'SMART1704050462A', 'December 4, 2026', 'NIMT',
  'Digital Indicator', 'Mitutoyo', `0${EN_DASH}300 mm`, 'DMN-SN-001', 'December 16, 2026', 'NIMT',
  ...FOOTER,
];

/** Report rows 69-71 as printed. */
const RESULTS_HEADER = [
  'Machine', 'Verification Apparatus', 'Coverage', 'Expanded',
  'Reading', 'Reading 1', 'Reading 2', 'Reading 3', 'Average', 'Factor-k', 'Uncertainty-U',
  'mm', 'mm', 'mm', 'mm', 'mm', 'C.F. 95.45%', '%',
];
/** Report rows 115-117 as printed, with the Error column. */
const CLASS_HEADER = [
  'Machine', 'Error', 'Relative Error', 'Relative Resolution', 'Relative Repeatability', 'Class',
  'Reading', 'of',
  'mm', 'mm', '% of Displacement', '% of Reading', '% of Displacement', 'Machine',
];

/** RESULTS_COLUMNS order, as PHASE_64C_PROMPT Task 3 lists them (identical on pages 3 and 5). */
const RESULTS_ROWS: string[][] = [
  '25.00 25.00180 25.00220 25.00232 25.00211 2.00 0.36',
  '50.00 49.99736 49.99778 49.99784 49.99766 2.00 0.36',
  '75.00 74.96082 74.96098 74.96120 74.96100 2.00 0.21',
  '100.00 99.92809 99.92852 99.92866 99.92842 2.00 0.21',
  '125.00 124.91779 124.91833 124.91866 124.91826 2.00 0.21',
  '150.00 149.93011 149.93142 149.93154 149.93102 2.00 0.21',
  '175.00 174.94715 174.97475 174.94786 174.95659 2.00 0.21',
  '200.00 199.94360 199.94444 199.94462 199.94422 2.00 0.21',
  '225.00 224.91574 224.91590 224.91608 224.91591 2.00 0.21',
  '275.00 274.86736 274.86789 274.86780 274.86768 2.00 0.21',
  '300.00 299.88228 299.88244 299.88326 299.88266 2.00 0.21',
].map((row) => row.split(' '));

/** CLASS_COLUMNS order, as PHASE_64C_PROMPT Task 3 lists them (pages 4 and 6). */
const CLASS_ROWS: string[][] = [
  '25.00 -0.00232 -0.0093 0.040 0.0021 A',
  '50.00 0.00264 0.0053 0.020 0.00096 A',
  '75.00 0.03918 0.052 0.013 0.00051 A',
  '100.00 0.07191 0.072 0.010 0.00057 A',
  '125.00 0.08221 0.066 0.0080 0.00070 A',
  '150.00 0.06989 0.047 0.0067 0.00095 A',
  '175.00 0.05285 0.030 0.0057 0.016 A',
  '200.00 0.05640 0.028 0.0050 0.00051 A',
  '225.00 0.08426 0.037 0.0044 0.00015 A',
  '275.00 0.13264 0.048 0.0036 0.00019 A',
  '300.00 0.11772 0.039 0.0033 0.00033 A',
].map((row) => row.split(' '));

// The 64A sentences (phase64aCrossheadCertificateText.test.ts :68-70), as printed.
const RES = 'Machine Resolution: 0.01 mm';
const LLV = `The Lower Limit of Verification = r ${TIMES} 400 = 4 mm for class A`;

/** Report rows 66-92. */
const RESULTS_PAGE = (page: number, of: number, name: string) => [
  ...HEADER(page, of),
  '- Measurement Results -',
  RES,
  `Mode of Calibration:   ${name}`,
  LLV,
  ...RESULTS_HEADER,
  ...RESULTS_ROWS.flat(),
  ...FOOTER,
];

/** Report rows 113-128; the blank Remark prints nothing; no End of Certificate (it is under the chart now). */
const CLASS_PAGE = (page: number, of: number, name: string) => [
  ...HEADER(page, of),
  '- Machine Classification -',
  RES,
  `Mode of Calibration:   ${name}`,
  ...CLASS_HEADER,
  ...CLASS_ROWS.flat(),
  ...FOOTER,
];

const TICKS_0_300 = ['0', '50', '100', '150', '200', '250', '300'];

/** What the chart draws (renderRecordChart, not text elements), SORTED: X ticks, Y ticks, both axis titles, the legend. */
const CHART_TEXTS = (legends: string[]) =>
  [...TICKS_0_300, ...TICKS_0_300, 'Machine Reading (mm)', 'Verification Apparatus (mm)', ...legends].sort();

/**
 * The Calibration Curve page: header, heading, the chart's texts, End of
 * Certificate, footer. The chart's texts are compared sorted (their drawing
 * order is the renderer's business).
 */
function expectChartPage(n: number, of: number, legends: string[]) {
  const texts = pageTexts(n);
  const head = [...HEADER(n, of), '- Calibration Curve -'];
  const tail = ['- End of Certificate -', ...FOOTER];
  expect(texts.slice(0, head.length)).toEqual(head);
  expect(texts.slice(texts.length - tail.length)).toEqual(tail);
  expect(texts.slice(head.length, texts.length - tail.length).sort()).toEqual(CHART_TEXTS(legends));
}

/** Filled diamonds and squares drawn on page n (1-based). */
const markers = (n: number) => ({
  diamonds: hoisted.state.diamonds.filter((p) => p === n - 1).length,
  squares: hoisted.state.squares.filter((p) => p === n - 1).length,
});
// -- 1. SCS-CAL-26040, both directions ------------------------------------------

describe('1. SCS-CAL-26040, both directions', () => {
  it('7 pages; pages 1-6 are the 64C text with the long dates and no End of Certificate; page 7 is the Calibration Curve', async () => {
    const result = await render(goldenRecord(BOTH()));

    expect(result.pageCount).toBe(7);
    expect(result.missingData).toEqual([]);
    expect(pageTexts(1)).toEqual(PAGE_1(
      7,
      'Ascending and Descending',
      'Ascending: 25-300 mm; Descending: 25-300 mm',
      `${ENV('Ascending')}; ${ENV('Descending')}`,
    ));
    expect(pageTexts(2)).toEqual(PAGE_2(7));
    expect(pageTexts(3)).toEqual(RESULTS_PAGE(3, 7, 'Ascending'));
    expect(pageTexts(4)).toEqual(CLASS_PAGE(4, 7, 'Ascending'));
    expect(pageTexts(5)).toEqual(RESULTS_PAGE(5, 7, 'Descending'));
    expect(pageTexts(6)).toEqual(CLASS_PAGE(6, 7, 'Descending'));
    expectChartPage(7, 7, ['Ascending', 'Descending']);
  });

  it('page 7 draws 11 + 1 diamonds (Ascending) and 11 + 1 squares (Descending); no marker on pages 1-6', async () => {
    await render(goldenRecord(BOTH()));
    expect([1, 2, 3, 4, 5, 6, 7].map(markers)).toEqual([
      ...Array(6).fill({ diamonds: 0, squares: 0 }),
      { diamonds: 12, squares: 12 },
    ]);
  });

  it('every text is drawn in Sarabun; the logo prints on every page, the two signatures on page 1', async () => {
    await render(goldenRecord(BOTH()));
    expect(hoisted.state.fonts.length).toBeGreaterThan(0);
    expect(new Set(hoisted.state.fonts)).toEqual(new Set(['Sarabun']));
    expect(hoisted.state.images).toEqual([0, 0, 0, 1, 2, 3, 4, 5, 6]);
  });
});

// -- 2. One direction, a Draft ----------------------------------------------------

describe('2. one direction, a Draft preview', () => {
  it('Ascending only: 5 pages, "Page 5 of 5", the chart page with the Ascending line only', async () => {
    const ascending = committedDirection('AS', { ticked: { DES: false }, leaveOut: [7, 8, 9, 10, 11, 12] });
    const result = await render(goldenRecord({ AS: ascending }));

    expect(result.pageCount).toBe(5);
    expect(result.missingData).toEqual([]);
    expect(pageTexts(1)).toEqual(PAGE_1(5, 'Ascending', 'Ascending: 25-300 mm', ENV('Ascending')));
    expect(pageTexts(2)).toEqual(PAGE_2(5));
    expect(pageTexts(3)).toEqual(RESULTS_PAGE(3, 5, 'Ascending'));
    expect(pageTexts(4)).toEqual(CLASS_PAGE(4, 5, 'Ascending'));
    expectChartPage(5, 5, ['Ascending']);
    expect(pageTexts(5)).toContain('Page 5 of 5');
    expect(markers(5)).toEqual({ diamonds: 12, squares: 0 });
  });

  it('Descending only: 5 pages, pages 1 and 2, then Descending, then the chart page with the Descending line only', async () => {
    const descending = committedDirection('DS', { ticked: { ASC: false }, leaveOut: [1, 2, 3, 4, 5, 6] });
    const result = await render(goldenRecord({ DS: descending }));

    expect(result.pageCount).toBe(5);
    expect(result.missingData).toEqual([]);
    expect(pageTexts(1)).toEqual(PAGE_1(5, 'Descending', 'Descending: 25-300 mm', ENV('Descending')));
    expect(pageTexts(2)).toEqual(PAGE_2(5));
    expect(pageTexts(3)).toEqual(RESULTS_PAGE(3, 5, 'Descending'));
    expect(pageTexts(4)).toEqual(CLASS_PAGE(4, 5, 'Descending'));
    expectChartPage(5, 5, ['Descending']);
    expect(markers(5)).toEqual({ diamonds: 0, squares: 12 });
  });

  it('a Draft preview lists exactly Received Date and Issued Date as missing; the chart page still prints', async () => {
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
    expect(result.pageCount).toBe(7);
    expectChartPage(7, 7, ['Ascending', 'Descending']);
    expect(markers(7)).toEqual({ diamonds: 12, squares: 12 });
  });
});

// -- 3. Twenty calibration points ---------------------------------------------------

describe('3. a direction with 20 calibration points', () => {
  it('still 7 pages, every point printed in the tables, 20 + 1 markers per line on the chart', async () => {
    const twenty = SPEC_INPUTS.concat(SPEC_INPUTS.slice(0, 9));
    expect(twenty).toHaveLength(20);
    const rows = rowsOf(twenty);
    const result = await render(goldenRecord({ AS: committedDirection('AS', { rows }), DS: committedDirection('DS', { rows }) }));

    expect(result.pageCount).toBe(7);
    const points = twenty.map(([pt]) => pt.toFixed(2));
    for (const [page, header, width] of [[3, RESULTS_HEADER, 7], [4, CLASS_HEADER, 6], [5, RESULTS_HEADER, 7], [6, CLASS_HEADER, 6]] as const) {
      const texts = pageTexts(page);
      const start = texts.indexOf('Machine') + header.length;
      expect(texts.slice(start - header.length, start)).toEqual(header);
      const firstColumn = Array.from({ length: 20 }, (_, i) => texts[start + i * width]);
      expect(firstColumn).toEqual(points);
      expect(texts.slice(start + 20 * width)).toEqual(FOOTER);
      expect(texts).toContain(`Page ${page} of 7`);
    }
    expectChartPage(7, 7, ['Ascending', 'Descending']);
    expect(markers(7)).toEqual({ diamonds: 21, squares: 21 });
  });
});

// -- 4. No text element clips -----------------------------------------------------

describe('4. no text element clips, measured with the real Sarabun font', () => {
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
    const textElements = CERTIFICATE.pages!.flatMap((p) => p.elements).filter((el) => el.type === 'text');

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
    expect(silent).toEqual(['cc-p4-rem', 'cc-p6-rem']);
    expect(checked).toBe(textElements.length - 2);
    // The long dates and the page-7 texts were among those checked.
    for (const id of [...LONG_DATE_IDS, 'cc-p7-heading', 'cc-p7-end', 'cc-p7-counter']) expect([id, hoisted.state.resolved.has(id)]).toEqual([id, true]);
    expect(hoisted.state.resolved.get('cc-p1-received')).toBe(LONG_DATE);
  });

  const THREE_LINE_REMARK =
    'The machine was adjusted by the customer before calibration and the crosshead was run through its full travel ' +
    'twice before the first reading. Readings were taken after a warm-up of 30 minutes, with the load frame empty ' +
    'and the grips removed, at a crosshead speed of 10 mm/min in both directions of travel.';

  it('the Remark box is at least 4 lines and holds a 3-line free remark, drawn whole', async () => {
    const pdf = await realSarabunPdf();
    const remark = `Remark: ${THREE_LINE_REMARK}`;
    for (const id of ['cc-p4-rem', 'cc-p6-rem']) {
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
    expect(drawn.get('cc-p4-rem')).toBe(remark);
    expect(drawn.get('cc-p6-rem')).toBe(remark);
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

function allElements(t: Omit<PdfTemplate, 'id'>): PdfElement[] {
  return t.pages!.flatMap((p) => p.elements);
}

/**
 * Every difference between two page lists, element by element and key by
 * key. Page fields and the order of the elements kept must not change.
 */
function differences(before: PdfPage[], after: PdfPage[]): string[] {
  const out: string[] = [];
  expect(after).toHaveLength(before.length);
  before.forEach((page, i) => {
    const { elements: beforeEls, ...beforePage } = page;
    const { elements: afterEls, ...afterPage } = after[i];
    expect(afterPage).toEqual(beforePage);
    const afterById = new Map(afterEls.map((el) => [el.id, el]));
    for (const el of beforeEls) {
      const now = afterById.get(el.id) as unknown as Record<string, unknown> | undefined;
      if (!now) {
        out.push(`${el.id}: removed`);
        continue;
      }
      const was = el as unknown as Record<string, unknown>;
      for (const key of new Set([...Object.keys(was), ...Object.keys(now)])) {
        if (JSON.stringify(was[key]) !== JSON.stringify(now[key])) {
          out.push(`${el.id}.${key}: ${JSON.stringify(was[key])} -> ${JSON.stringify(now[key])}`);
        }
      }
    }
    for (const el of afterEls) if (!beforeEls.some((b) => b.id === el.id)) out.push(`${el.id}: added`);
    expect(afterEls.map((el) => el.id)).toEqual(beforeEls.map((el) => el.id).filter((id) => afterById.has(id)));
  });
  return out;
}

const PAGE_7_IDS = [
  'cc-p7-logo', 'cc-p7-address', 'cc-p7-tel-label', 'cc-p7-phone', 'cc-p7-website', 'cc-p7-counter',
  'cc-p7-request-label', 'cc-p7-request', 'cc-p7-certificate-label', 'cc-p7-certificate',
  'cc-p7-heading', 'cc-p7-chart', 'cc-p7-end',
  'cc-p7-footer-reproduction', 'cc-p7-footer-results', 'cc-p7-footer-form',
];

describe('5. the template', () => {
  it.each([
    ['AS / DS', CROSSHEAD, 'AS', 'DS'],
    ['other ids, other order', ODD_IDS, 'ASC7', 'DSC9'],
  ] as const)('%s: name, scope, A4, 7 pages, 204 elements, the page rules; no element rule', (_name, rt, ascending, descending) => {
    const t = buildCrossheadCertificateRev2PdfTemplate(rt);
    expect(t.name).toBe(CROSSHEAD_CERTIFICATE_REV2_TEMPLATE_NAME);
    expect(t.name).toBe('Crosshead Displacement ASTM E2309 Certificate Rev.2');
    expect(t.description).toBe(
      `Crosshead displacement calibration certificate (ASTM E2309) with the Calibration Curve page, for '${rt.name}'. ` +
        'Created by script (Phase 66B) from the Phase 64C layout.',
    );
    expect(t.scope).toBe('calibrationRecords');
    expect(t.pageSize).toBe('A4');
    expect(t.orientation).toBe('portrait');
    expect(t.pages!.map((p) => [p.id, p.pageNumber, p.pageSize, p.orientation])).toEqual(
      [1, 2, 3, 4, 5, 6, 7].map((n) => [`cc-page-${n}`, n, 'A4', 'portrait']),
    );
    expect(t.pages!.map((p) => p.directionRule)).toEqual([
      undefined,
      undefined,
      { directionId: ascending, when: 'performed' },
      { directionId: ascending, when: 'performed' },
      { directionId: descending, when: 'performed' },
      { directionId: descending, when: 'performed' },
      undefined,
    ]);
    expect(allElements(t).filter((el) => el.directionRule)).toEqual([]);
    expect(allElements(t).filter((el) => el.staticText === '- End of Certificate -').map((el) => el.id)).toEqual(['cc-p7-end']);
    expect(t.pages!.map((p) => p.elements.length)).toEqual([59, 57, 18, 18, 18, 18, 16]);
    expect(allElements(t)).toHaveLength(204);
    expect(allElements(buildCrossheadCertificatePdfTemplate(rt))).toHaveLength(190);
    expect(t.elements).toEqual(t.pages![0].elements);
  });

  it('pages 1-6 are the 64C build from the same source except exactly the Phase 66B changes', () => {
    expect(differences(CERTIFICATE_64C.pages!, CERTIFICATE.pages!.slice(0, 6))).toEqual([
      'cc-p1-received.dateFormat: "DD/MM/YYYY" -> "MMMM D, YYYY"',
      'cc-p1-calibrated.dateFormat: "DD/MM/YYYY" -> "MMMM D, YYYY"',
      'cc-p1-issued.dateFormat: "DD/MM/YYYY" -> "MMMM D, YYYY"',
      'cc-p1-reviewer-date.dateFormat: "DD/MM/YYYY" -> "MMMM D, YYYY"',
      'cc-p1-approver-date.dateFormat: "DD/MM/YYYY" -> "MMMM D, YYYY"',
      'cc-p2-standards.dueDateFormat: undefined -> "MMMM D, YYYY"',
      'cc-p4-end: removed',
      'cc-p6-end: removed',
    ]);
    // The same, as a deep equality: the 64C pages with those changes applied.
    const expected = structuredClone(CERTIFICATE_64C.pages!);
    for (const el of expected[0].elements) if ((LONG_DATE_IDS as readonly string[]).includes(el.id)) el.dateFormat = 'MMMM D, YYYY';
    (expected[1].elements.find((el) => el.id === 'cc-p2-standards') as any).dueDateFormat = 'MMMM D, YYYY';
    expected[3].elements = expected[3].elements.filter((el) => el.id !== 'cc-p4-end');
    expected[5].elements = expected[5].elements.filter((el) => el.id !== 'cc-p6-end');
    expect(CERTIFICATE.pages!.slice(0, 6)).toEqual(expected);
    // Only the five dates print long; every other value keeps DD/MM/YYYY.
    const long = allElements(CERTIFICATE).filter((el) => el.dateFormat === 'MMMM D, YYYY').map((el) => el.id);
    expect(long).toEqual([...LONG_DATE_IDS]);
    expect(LONG_DATE_IDS).toEqual(['cc-p1-received', 'cc-p1-calibrated', 'cc-p1-issued', 'cc-p1-reviewer-date', 'cc-p1-approver-date']);
    // Building Rev.2 leaves the 64C build as it was.
    expect(buildCrossheadCertificatePdfTemplate(CROSSHEAD)).toEqual(CERTIFICATE_64C);
    expect(CERTIFICATE_64C.name).toBe(CROSSHEAD_CERTIFICATE_TEMPLATE_NAME);
  });

  it("page 7: ids and order; header, heading and footer are page 3's; the chart and End of Certificate field by field", () => {
    const t = buildCrossheadCertificateRev2PdfTemplate(ODD_IDS);
    const page3 = t.pages![2].elements;
    const page7 = t.pages![6];
    expect(page7.directionRule).toBeUndefined();
    expect(page7.elements.map((el) => el.id)).toEqual(PAGE_7_IDS);
    const p3 = (name: string) => page3.find((el) => el.id === `cc-p3-${name}`)!;
    for (const el of page7.elements.filter((e) => !['cc-p7-heading', 'cc-p7-chart', 'cc-p7-end'].includes(e.id))) {
      expect(el).toEqual({ ...p3(el.id.slice('cc-p7-'.length)), id: el.id });
    }
    const byId = (id: string) => page7.elements.find((el) => el.id === id)!;
    expect(byId('cc-p7-heading')).toEqual({ ...p3('heading'), id: 'cc-p7-heading', staticText: '- Calibration Curve -' });

    const chart = byId('cc-p7-chart') as ChartElement;
    expect(chart).toEqual({
      id: 'cc-p7-chart',
      type: 'chart',
      x: 28,
      y: 140,
      width: 539,
      height: 460,
      chartType: 'line',
      recorderTemplateId: 'otherTplId',
      font: 'Sarabun',
      fontSize: 9,
      xAxisLabel: 'Machine Reading (mm)',
      yAxisLabel: 'Verification Apparatus (mm)',
      series: [
        { directionId: 'ASC7', xColumn: 'M_PT', yColumn: 'M_BAVG', label: 'Ascending' },
        { directionId: 'DSC9', xColumn: 'M_PT', yColumn: 'M_BAVG', label: 'Descending' },
      ],
    });
    expect(chart.title).toBeUndefined();
    expect(chart.dataSource).toBeUndefined();

    const end = byId('cc-p7-end');
    const end64c = buildCrossheadCertificatePdfTemplate(ODD_IDS).pages![5].elements.find((el) => el.id === 'cc-p6-end')!;
    expect(end).toEqual({ ...end64c, id: 'cc-p7-end', y: 616 });
    expect(end.y).toBe(chart.y + chart.height! + 16);
    expect(end.directionRule).toBeUndefined();
  });

  it('the chart is the only chart element; only the listed element types', () => {
    expect(allElements(CERTIFICATE).filter((el) => el.type === 'chart').map((el) => el.id)).toEqual(['cc-p7-chart']);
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

  it('element ids are unique; every element id is cc-p<page>-<name> on its own page', () => {
    const ids = allElements(CERTIFICATE).map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const page of CERTIFICATE.pages!) {
      for (const el of page.elements) expect(el.id.startsWith(`cc-p${page.pageNumber}-`)).toBe(true);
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

  it('the header and page counter are read from Company settings on all 7 pages', () => {
    const els = allElements(CERTIFICATE);
    for (const key of ['company.logo', 'company.address', 'company.phone', 'company.website', 'page.counter']) {
      expect(els.filter((el) => el.dataSource?.key === key)).toHaveLength(7);
    }
  });

  it('no element text contains "{DIR_UNIT}" and every non-ASCII text character is one of the stated four', () => {
    const els = allElements(CERTIFICATE);
    const texts = [
      ...els.map((el) => el.staticText ?? ''),
      ...els.flatMap((el) => ((el as RecordTableElement).headerRows ?? []).flatMap((row) => row.cells.map((cell) => cell.text))),
    ];
    expect(texts.filter((text) => text.includes('{DIR_UNIT}'))).toEqual([]);
    expect(JSON.stringify(CERTIFICATE)).not.toContain('DIR_UNIT');
    const nonAscii = new Set([...texts.join('')].filter((c) => c.charCodeAt(0) > 127));
    expect([...nonAscii].every((c) => [PLUS_MINUS, APPROX, TIMES, DEGREE].includes(c))).toBe(true);
  });

  it('wrong directions throw', () => {
    const dir = (id: string, label: string) => ({ id, label, enabledBy: id });
    for (const directions of [
      undefined,
      [dir('AS', 'Ascending')],
      [dir('AS', 'Ascending'), dir('T', 'Tension')],
      [dir('T', 'Tension'), dir('C', 'Compression')],
    ]) {
      expect(() => buildCrossheadCertificateRev2PdfTemplate({ id: 'x', name: 'X', directions } as any))
        .toThrow(/exactly two directions, labelled "Ascending" and "Descending"/);
    }
  });

  describe('read back through pdfTemplateService', () => {
    beforeEach(() => {
      store().clear();
      setDocSpy().mockClear();
    });

    it('createTemplate -> getTemplate keeps every page, element, rule, the date formats and the chart series', async () => {
      const built = buildCrossheadCertificateRev2PdfTemplate(ODD_IDS);
      const id = await pdfTemplateService.createTemplate(built);
      const read = (await pdfTemplateService.getTemplate(id))!;

      expect(read.name).toBe(CROSSHEAD_CERTIFICATE_REV2_TEMPLATE_NAME);
      expect(read.scope).toBe('calibrationRecords');
      expect(read.pages!.map((p) => p.directionRule)).toEqual(built.pages!.map((p) => p.directionRule));
      const readEls = allElements(read);
      const builtEls = allElements(built);
      expect(readEls.map((el) => el.id)).toEqual(builtEls.map((el) => el.id));
      for (const [i, el] of builtEls.entries()) {
        const back = readEls[i] as any;
        const want = el as any;
        expect([back.id, back.directionRule, back.directionId, back.recorderTemplateId, back.series, back.xAxisLabel, back.yAxisLabel, back.dateFormat, back.dueDateFormat, back.font])
          .toEqual([want.id, want.directionRule, want.directionId, want.recorderTemplateId, want.series, want.xAxisLabel, want.yAxisLabel, want.dateFormat, want.dueDateFormat, want.font]);
      }
      expect((readEls.find((el) => el.id === 'cc-p7-chart') as ChartElement).series).toEqual([
        { directionId: 'ASC7', xColumn: 'M_PT', yColumn: 'M_BAVG', label: 'Ascending' },
        { directionId: 'DSC9', xColumn: 'M_PT', yColumn: 'M_BAVG', label: 'Descending' },
      ]);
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

describe('6. createCrossheadCertificateRev2PdfTemplate (the run)', () => {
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
  /** As the owner imported it (65A): still a DRAFT, so the run must not need it published. */
  const IMPORTED = {
    name: CROSSHEAD.name,
    status: 'draft',
    version: 0,
    directions: CROSSHEAD.directions,
    sections: TEMPLATE.sections,
    reportBlocks: TEMPLATE.reportBlocks,
  };
  /** The old 64C certificate, not yet archived: the Rev.2 run must not stop on it. */
  const OLD_64C = { name: CROSSHEAD_CERTIFICATE_TEMPLATE_NAME, scope: 'calibrationRecords' };

  beforeEach(() => {
    store().clear();
    writes = [];
    seed(`recorderTemplates/${CROSSHEAD.id}`, IMPORTED);
    seed('recorderTemplates/utm', { name: 'UTM', status: 'active', version: 1 });
    seed('pdf_templates/existing', { name: 'Force ISO 7500-1 Certificate', scope: 'calibrationRecords' });
    seed('pdf_templates/old64c', OLD_64C);
  });

  it('report only by default: the ids, the 7 pages with their element counts, and nothing written', async () => {
    const before = snapshot();
    const outcome = await createCrossheadCertificateRev2PdfTemplate(adminDb(), { recorderTemplateName: CROSSHEAD.name, apply: false });
    expect(outcome.kind).toBe('report');
    expect(outcome.lines).toEqual([
      'Recorder template: Crosshead Displacement ASTM E2309 Rev.2 (id crosshead-astm-e2309-rev2)',
      'Ascending:         id AS',
      'Descending:        id DS',
      'PDF template:      Crosshead Displacement ASTM E2309 Certificate Rev.2 (scope calibrationRecords, A4 portrait)',
      'Pages:             7',
      'Elements:          204',
      '  page 1: 59 elements, always - customer, equipment and calibration details, Calibrated by, Reviewed by / Approved by',
      '  page 2: 57 elements, always - methodology, class table, reference standards',
      '  page 3: 18 elements, only when Ascending (AS) was performed - measurement results (Ascending)',
      '  page 4: 18 elements, only when Ascending (AS) was performed - machine classification (Ascending)',
      '  page 5: 18 elements, only when Descending (DS) was performed - measurement results (Descending)',
      '  page 6: 18 elements, only when Descending (DS) was performed - machine classification (Descending)',
      '  page 7: 16 elements, always - Calibration Curve (Ascending and Descending chart), End of Certificate',
      'Report only - nothing written. Add --apply to write.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('--apply writes ONE document, to pdf_templates, and reports its id; the old certificate is untouched', async () => {
    const outcome = await createCrossheadCertificateRev2PdfTemplate(adminDb(), { recorderTemplateName: CROSSHEAD.name, apply: true });
    expect(outcome.kind).toBe('written');
    expect(writes).toHaveLength(1);
    expect(writes[0].collection).toBe('pdf_templates');
    expect(writes[0].data.name).toBe('Crosshead Displacement ASTM E2309 Certificate Rev.2');
    expect(writes[0].data.pages).toHaveLength(7);
    expect(writes[0].data.pages[2].directionRule).toEqual({ directionId: 'AS', when: 'performed' });
    expect(writes[0].data.pages[6].directionRule).toBeUndefined();
    expect(writes[0].data.pages[6].elements.find((el: any) => el.id === 'cc-p7-chart').series).toHaveLength(2);
    expect(outcome.lines).toContain(`Written: pdf_templates/${writes[0].id}`);
    // The other documents are untouched.
    expect(store().get('pdf_templates/existing')!.data).toEqual({ name: 'Force ISO 7500-1 Certificate', scope: 'calibrationRecords' });
    expect(store().get('pdf_templates/old64c')!.data).toEqual(OLD_64C);
    expect(store().get(`recorderTemplates/${CROSSHEAD.id}`)!.data).toEqual(IMPORTED);
  });

  it('a second --apply stops on the name it just wrote', async () => {
    await createCrossheadCertificateRev2PdfTemplate(adminDb(), { recorderTemplateName: CROSSHEAD.name, apply: true });
    const again = await createCrossheadCertificateRev2PdfTemplate(adminDb(), { recorderTemplateName: CROSSHEAD.name, apply: true });
    expect(again.kind).toBe('stopped');
    expect(again.lines.join('\n')).toContain("A PDF template named 'Crosshead Displacement ASTM E2309 Certificate Rev.2' already exists");
    expect(writes).toHaveLength(1);
  });

  it.each([
    ['no recorder template has the name', 'Crosshead', /0 match/],
    ['two recorder templates have the name', CROSSHEAD.name, /2 match/],
    ['the recorder template has no Ascending / Descending', 'UTM', /exactly two directions/],
  ])('stops, writes nothing: %s', async (name, given, message) => {
    if (name.startsWith('two')) seed('recorderTemplates/crossheadCopy', { ...IMPORTED, version: 1 });
    const before = snapshot();
    const outcome = await createCrossheadCertificateRev2PdfTemplate(adminDb(), { recorderTemplateName: given, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines.join('\n')).toMatch(message);
    expect(outcome.lines[outcome.lines.length - 1]).toBe('STOPPED - nothing written.');
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('stops, writes nothing: the directions are Tension and Compression (the Force template)', async () => {
    seed(`recorderTemplates/${CROSSHEAD.id}`, {
      ...IMPORTED,
      directions: [{ id: 'T', label: 'Tension', enabledBy: 'TENS' }, { id: 'C', label: 'Compression', enabledBy: 'COMP' }],
    });
    const outcome = await createCrossheadCertificateRev2PdfTemplate(adminDb(), { recorderTemplateName: CROSSHEAD.name, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines.join('\n')).toContain('labelled "Ascending" and "Descending". Found: T "Tension", C "Compression".');
    expect(writes).toEqual([]);
  });

  it('stops, writes nothing: a sentence block (REM) or a table column (M_BAVG) is missing, naming it', async () => {
    const noRemark = (TEMPLATE.reportBlocks ?? []).filter((b) => b.id !== 'REM');
    const noAverage = TEMPLATE.sections.map((s) => ({ ...s, columns: s.columns.filter((c) => c.id !== 'BAVG') }));
    seed(`recorderTemplates/${CROSSHEAD.id}`, { ...IMPORTED, reportBlocks: noRemark, sections: noAverage });
    const before = snapshot();
    const outcome = await createCrossheadCertificateRev2PdfTemplate(adminDb(), { recorderTemplateName: CROSSHEAD.name, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines).toEqual([
      "Recorder template 'Crosshead Displacement ASTM E2309 Rev.2' does not hold everything this certificate prints:",
      '  - text blocks missing: REM',
      '  - columns missing: M_BAVG',
      'Use the recorder template "Crosshead Displacement ASTM E2309 Rev.2" with its six text blocks.',
      'STOPPED - nothing written.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('missingFromRecorderTemplate: the Rev.2 template holds everything', () => {
    expect(missingFromRecorderTemplate({ sections: TEMPLATE.sections, reportBlocks: TEMPLATE.reportBlocks })).toEqual({ blocks: [], columns: [] });
  });

  it('the stop for two matches lists what was found', async () => {
    seed('recorderTemplates/crossheadCopy', { ...IMPORTED, version: 1 });
    const outcome = await createCrossheadCertificateRev2PdfTemplate(adminDb(), { recorderTemplateName: CROSSHEAD.name, apply: false });
    const text = outcome.lines.join('\n');
    expect(text).toContain(CROSSHEAD.id);
    expect(text).toContain('crossheadCopy');
  });

  it('parses the documented command line; --apply is off unless given; the usage names the Rev.2 npm script', () => {
    const name = 'Crosshead Displacement ASTM E2309 Rev.2';
    expect(parseArgs(['--recorder-template', name])).toEqual({ recorderTemplateName: name, apply: false });
    expect(parseArgs(['--recorder-template', name, '--apply'])).toEqual({ recorderTemplateName: name, apply: true });
    expect(parseArgs([])).toHaveProperty('error');
    expect(parseArgs(['--recorder-template', '--apply'])).toHaveProperty('error');
    expect(USAGE).toBe('Usage: npm.cmd run create:crosshead-certificate-rev2 -- --recorder-template "<exact name>" [--apply]');
    expect((parseArgs([]) as { error: string }).error).toContain('create:crosshead-certificate-rev2');
  });
});
