/**
 * phase88eExtensometerCertificate.test.ts
 *
 * Phase 88E: scripts/createExtensometerCertificatePdfTemplate.ts writes the
 * Extensometer certificate PDF template ("Extensometer ISO 9513 Certificate",
 * 5 pages): page 1 and 2 always, one 12-column results page per range (page 3
 * Range 1, page 4 Range 2, page 5 Range 3), "- End of Certificate -" under the
 * results of the last range printed (ruling E9). Written before the script, as
 * the gate. Proven here with fakes, no real Firestore:
 *   1. Range 1 only, spec §6 inputs: 3 pages, every table cell as
 *      PHASE_88E_PROMPT Task 1 lists it, page 1 / 2 texts;
 *   2. three ranges (88D case b inputs): 5 pages, page-1 sentences once;
 *   3. Ranges 1 + 2: 4 pages; Ranges 1 + 3: 4 pages, End of Certificate twice (E9);
 *   4. NC and ASLEFT ticked: Non-contact, As-left;
 *   5. 20 points in Range 1: still 3 pages;
 *   6. the real Sarabun font: no text clips, the µ / ± / ° glyphs exist, the
 *      results table keeps its font above 6 pt and every cell in its column;
 *   7. the template's shape, the read-back and the script's document;
 *   8. the run: report only, --apply, the refusals, parseArgs.
 *
 * The harness is phase67gCrossheadSpeedCertificate.test.ts's (fake jsPDF,
 * render, pageTexts, drawnByElement, HEADER / FOOTER, real Sarabun, the run)
 * and phase88dExtensometerTexts.test.ts's inputs (DMN_001, GL_DMN,
 * SPEC_INPUTS, synthetic, rowsOf, temperatures, BASE_RECORD, BASE_DIRECTION,
 * case b), copied: test files export nothing.
 *
 * Owner ruling 2026-12-06 (88E STOP, option A): when the gauge-length
 * instrument (GL) and the row standard are the same device, the Reference
 * Standards table lists it twice (one line as the per-record standard, one as
 * the row-standard device, certificateStandards.ts). Accepted, not filtered;
 * case 1 pins the three lines.
 *
 * Every expected table string is PHASE_88E_PROMPT Task 1's (the planner's
 * figures from the spec §6 inputs), never copied from a render.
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
      rect: vi.fn(),
      line: vi.fn(),
      lines: vi.fn(),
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
import { environmentToEnvMap, withRecordNumberInputs, type RecordStandardEnv } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds, recordNumberInputIds } from '../recorderTemplateValidation';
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
import { EXTENSOMETER_CERT_TEMPLATE } from './fixtures/extensometerIso9513CertificateTemplate';
import {
  EXTENSOMETER_CERTIFICATE_TEMPLATE_NAME,
  USAGE,
  buildExtensometerCertificatePdfTemplate,
  createExtensometerCertificatePdfTemplate,
  missingFromRecorderTemplate,
  parseArgs,
} from '../../../scripts/createExtensometerCertificatePdfTemplate';
import { buildPdfTemplateDocument, type ScriptDb } from '../../../scripts/createCrossheadCertificatePdfTemplate';
import type { PdfElement, PdfTemplate, RecordTableElement } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecordDirectionData, RecordRow, RoundEnvironment } from '../../types';

// -- The characters (String.fromCharCode, so no editor can change them) ------

const ch = (code: number) => String.fromCharCode(code);
const PLUS_MINUS = ch(0x00b1); // plus-minus
const DEGREE = ch(0x00b0); // degree
const MICRO = ch(0x00b5); // micro sign
const EN_DASH = ch(0x2013); // en dash
const CELSIUS = ch(0x2103); // degree Celsius (one character)
const ELLIPSIS = ch(0x2026); // horizontal ellipsis

// -- The record (88D inputs) -----------------------------------------------------

const TEMPLATE = EXTENSOMETER_CERT_TEMPLATE;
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

/** Spec §6 inputs. */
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

/** Case 5: the 8 spec rows and 12 synthetic rows (li 0.01 mm above the nominal) = 20 points. */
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

/** INS1-8 ticked, Range 1 only, digital last digit 0.001 mm (r 1 µm). */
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
 * One range as commit freezes it: the evaluated rows and the filled sentences
 * (`reportText`, 50D2), evaluated by the app's own evaluateMockup with the
 * gauge-length instrument picked (as 88D's evaluate).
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
  } as unknown as RecordDirectionData;
}

/** A 1 x 1 PNG: the logo and the approver's signature. */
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

/** 67G's golden record, the item an extensometer; CAL-DMN-001 the row standard AND the GL instrument. */
function goldenRecord(directions: Record<string, RecordDirectionData>, overrides: Record<string, unknown> = {}): CalibrationRecord {
  return {
    id: 'rec-88e',
    recordNumber: 'EXT-001',
    status: 'approved',
    rows: [],
    summary: {},
    directions,
    conversionSnapshots: {},
    columnUnits: {},
    contextSnapshot: {
      job: {
        jobId: 'SCS-CAL-26026',
        title: 'CAL EXTENSOMETER',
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
        name: 'Clip-on Extensometer',
        manufacturer: 'Epsilon',
        model: '3542-050M-025-ST',
        serialNumber: 'E88001',
        assetTag: '',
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
const EXT = { id: 'extensometer-iso-9513', name: 'Extensometer ISO 9513', directions: TEMPLATE.directions };
const CERTIFICATE = buildExtensometerCertificatePdfTemplate(EXT);

/** 88D case b: R2 Decreasing (2 synthetic rows, class 2), R3 Increasing (3 spec rows, its own Le 50). */
const THREE: Record<string, boolean | string> = { R2: true, R3: true, R2DEC: true };
const RANGE2_ROWS: ExtInput[] = [synthetic(10, 10.15), synthetic(40, 40.6)];
const RANGE3_ROWS = specRows(100, 200, 300);
const RANGE3_DIRECTION = { LEU: '50', LE1: '50', G1A: '50.01', G1B: '50.01', G1C: '50.01' };

const R1_ONLY = () => ({ R1: committedDirection('R1') });
const ALL_THREE = () => ({
  R1: committedDirection('R1', { temperatures: ALL_TEMPS, record: THREE }),
  R2: committedDirection('R2', { temperatures: ALL_TEMPS, record: THREE, rows: RANGE2_ROWS }),
  R3: committedDirection('R3', { temperatures: ALL_TEMPS, record: THREE, rows: RANGE3_ROWS, direction: RANGE3_DIRECTION }),
});

// -- The harness --------------------------------------------------------------

const renderer = pdfTemplateRenderer as any;
const originalRenderText = renderer.renderTextElement;
let textSpy: { mockRestore(): void } | undefined;

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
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
});
afterEach(() => {
  vi.unstubAllGlobals();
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

/** The pages (1-based) on which "- End of Certificate -" was drawn. */
const endPages = () => hoisted.state.texts.filter((t) => t.s === '- End of Certificate -').map((t) => t.page + 1);

// -- The expected text (PHASE_88E_PROMPT) -----------------------------------------

const HEADER = (page: number, of: number) => [
  '178/57 Soi Buddhamonthon Sai 2 Soi 33, Salathammasop,Thawiwatthana, Bangkok 10170, Thailand',
  'Tel.:',
  '+66 (0) 2 024 8471',
  'www.scsinstruments.co.th',
  `Page ${page} of ${of}`,
  'Request No.:',
  'SCS-CAL-26026',
  'Certificate No.:',
  'SCS-EXT-26001',
];

/** The page footer, every page, with the CP-02 form number (ruling E5). */
const FOOTER = [
  'Reproduction of this certificate, except in full, requires prior written approval from the laboratory.',
  'Results relate only to the items calibrated.',
  'LAB-FM-CP-02-002 Rev.00',
];

const LONG_DATE = 'September 11, 2026';

/** 88D sentences. */
const ENV_R1 = `Range 1: Temperature 22.2 ${PLUS_MINUS} 0.5 ${DEGREE}C`;
const ENV_R2 = `Range 2: Temperature 25.2 ${PLUS_MINUS} 0.4 ${DEGREE}C`;
const ENV_R3 = `Range 3: Temperature 20.1 ${PLUS_MINUS} 0.5 ${DEGREE}C`;
const CLS_R1 = 'Range 1 (Increasing, 50 to 700 mm): meets class 1 of ISO 9513:2012';
const CLS_R2 = 'Range 2 (Decreasing, 10 to 40 mm): meets class 2 of ISO 9513:2012';
const CLS_R3 = 'Range 3 (Increasing, 100 to 300 mm): meets class 0.2 of ISO 9513:2012';

const PAGE_1 = (of: number, type: string, direction: string, condition: string, env: string) => [
  ...HEADER(1, of),
  '- CERTIFICATE OF CALIBRATION -',
  '- Customer Information -',
  "Customer's Name:", 'SIAM FIBRE CEMENT GROUP COMPANY LIMITED',
  "Customer's Address:", '11 Moo 1 Nong Khae Industrial Estate, Nong Khai Nam, Nong Khae, Saraburi 18140',
  '- Equipment Information -',
  "Equipment's Name:", 'Clip-on Extensometer',
  'Manufacturer:', 'Epsilon',
  'Model/Type:', '3542-050M-025-ST',
  'Serial Number:', 'E88001',
  'Accessories:', '-',
  'Extensometer Type:', type,
  'Direction:', direction,
  'Condition of Equipment:', condition,
  'Location of Equipment:', 'QC Laboratory',
  '- Calibration Details -',
  'Received Date:', LONG_DATE,
  'Calibration Date:', LONG_DATE,
  'Issued Date:', LONG_DATE,
  'Environmental Condition:', env,
  'Calibrated by:', 'Nattawat Rooplor',
  'Approved by:', 'Surasit Tungtaweekiat', 'Laboratory Manager', LONG_DATE,
  ...FOOTER,
];

/** PHASE_88E_PROMPT Task 3, the method paragraph. */
const METHOD =
  'The extensometer system was calibrated by comparison with reference length standards in accordance with ' +
  'ISO 9513:2012 and the in-house calibration procedure SCS-CP-02. Three series of measurements were performed ' +
  'in each calibration range in the stated direction. The uncertainty of measurement was evaluated in accordance ' +
  'with the GUM (JCGM 100:2008). The reported expanded uncertainty is the combined standard uncertainty ' +
  'multiplied by the coverage factor k, obtained from the t-distribution for the effective degrees of freedom, ' +
  'corresponding to a coverage probability of approximately 95.45 %. Classification is based on ISO 9513:2012 ' +
  'Table 2; the measurement uncertainty has not been subtracted when stating the class.';

/** PHASE_88E_PROMPT Task 3, the class table: Class spans the two header rows. */
const CLASS_TABLE_TEXTS = [
  'Class', 'Gauge-length error', 'Rel. resolution', 'Resolution', 'Rel. bias', 'Bias',
  'qLe (%)', 'ares (%)', `r (${MICRO}m)`, 'qrb (%)', `qb (${MICRO}m)`,
  '0.2', `${PLUS_MINUS} 0.2`, '0.1', '0.2', `${PLUS_MINUS} 0.2`, `${PLUS_MINUS} 0.6`,
  '0.5', `${PLUS_MINUS} 0.5`, '0.25', '0.5', `${PLUS_MINUS} 0.5`, `${PLUS_MINUS} 1.5`,
  '1', `${PLUS_MINUS} 1.0`, '0.5', '1.0', `${PLUS_MINUS} 1.0`, `${PLUS_MINUS} 3.0`,
  '2', `${PLUS_MINUS} 2.0`, '1.0', '2.0', `${PLUS_MINUS} 2.0`, `${PLUS_MINUS} 6.0`,
];

const FOOTNOTE = 'For resolution and bias, the relative or the absolute value, whichever is greater, applies.';

/**
 * Owner ruling 2026-12-06 (option A): CAL-DMN-001 twice - first as the GL
 * per-record standard (its Equipment Control capacity), then as the row-standard
 * device (its range from the conversion snapshot).
 */
const STANDARDS_ROWS = [
  'Standard Name', 'Manufacturer', 'Calibrated Range', 'Serial Number', 'Due Date', 'Traceability',
  'Thermo-Hygrometer', '-', `-20 to 70 ${DEGREE}C`, 'SMART1704050462A', 'December 4, 2026', 'NIMT',
  'Digital Indicator', 'Mitutoyo', '0-300 mm', 'DMN-SN-001', 'December 16, 2026', 'NIMT',
  'Digital Indicator', 'Mitutoyo', `0${EN_DASH}300 mm`, 'DMN-SN-001', 'December 16, 2026', 'NIMT',
];

const PAGE_2 = (of: number) => [
  ...HEADER(2, of),
  '- Methodology Description -',
  'Calibration Method:',
  METHOD,
  'Classification Criteria (ISO 9513:2012, Table 2):',
  ...CLASS_TABLE_TEXTS,
  FOOTNOTE,
  'Reference Standards:',
  ...STANDARDS_ROWS,
  ...FOOTER,
];

/** PHASE_88E_PROMPT Task 3 header rows, as printed (grid order); the last cell is empty. */
const TABLE_HEADER = [
  'Nominal', 'Standard', 'Extensometer Reading li', 'Mean Rel.', 'Rel. Bias', 'Largest', 'Rel.', 'Coverage', 'Expanded', 'Point',
  'Length', 'Mean lt', 'Run 1', 'Run 2', 'Run 3', 'Bias q', 'Spread', 'Bias qb', 'Resolution', 'Factor-k', 'Uncertainty-U', 'Class',
  'mm', 'mm', 'mm', 'mm', 'mm', '%', '%', `${MICRO}m`, '%', 'C.F. 95.45%', '%', '',
];

/** PHASE_88E_PROMPT Task 1, the 8 rows of Range 1. */
const TABLE_ROWS: string[][] = [
  '50.000 | 49.97310 | 50.00200 | 49.99500 | 49.99500 | 0.048 | 0.017 | 29.700 | 0.0020 | 2.00 | 0.078 | 0.2',
  '100.000 | 99.90203 | 100.00800 | 99.99300 | 99.99700 | 0.097 | 0.013 | 105.900 | 0.0010 | 2.00 | 0.078 | 0.2',
  '200.000 | 199.90572 | 200.00800 | 199.98000 | 199.99200 | 0.044 | 0.013 | 102.840 | 0.00050 | 2.00 | 0.078 | 0.2',
  '300.000 | 299.84633 | 300.02600 | 299.97600 | 299.99900 | 0.051 | 0.017 | 180.000 | 0.00033 | 2.00 | 0.078 | 0.2',
  '400.000 | 399.79511 | 400.06400 | 400.00700 | 400.01500 | 0.058 | 0.015 | 266.680 | 0.00025 | 2.00 | 0.078 | 0.2',
  '500.000 | 499.80087 | 499.99700 | 499.94000 | 499.94100 | 0.032 | 0.014 | 202.380 | 0.00020 | 2.00 | 0.078 | 0.2',
  '600.000 | 599.75067 | 599.95200 | 599.91200 | 599.91000 | 0.029 | 0.011 | 216.000 | 0.00017 | 2.00 | 0.077 | 0.2',
  '700.000 | 699.70814 | 699.97300 | 699.94400 | 699.95200 | 0.035 | 0.009 | 283.580 | 0.00014 | 2.00 | 0.077 | 0.2',
].map((row) => row.split(' | '));

/** PHASE_88E_PROMPT Task 3, the notes paragraph under the table. */
const NOTES =
  'Mean Rel. Bias q = mean relative bias of the 3 runs; Rel. Bias Spread = largest minus smallest relative bias ' +
  'of the 3 runs; Largest Bias qb = the absolute bias of largest magnitude; Rel. Resolution = r / li x 100; ' +
  'U = expanded uncertainty, k from the effective degrees of freedom (coverage probability approximately ' +
  '95.45 %). The class is valid only for the stated direction; the uncertainty has not been subtracted.';

const END = '- End of Certificate -';

/**
 * Where the printed header of the results table on page n starts and ends.
 * A header cell may wrap onto two drawn lines (the fake font is wider than
 * Sarabun: a narrow column wraps "Uncertainty-U" as "Uncertainty-" + "U"), so
 * the header ends at its last, empty cell and is compared joined.
 */
function tableHeaderSpan(texts: string[]): { start: number; end: number } {
  const start = texts.indexOf('Nominal');
  const end = texts.indexOf('', start) + 1;
  expect(texts.slice(start, end).join('|').replace(/-\|U\|/, '-U|')).toBe(TABLE_HEADER.join('|'));
  return { start, end };
}

/** Body cells of the results table on page n, sliced after the header. */
function tableBody(n: number, rowCount: number): string[][] {
  const texts = pageTexts(n);
  const { end } = tableHeaderSpan(texts);
  return Array.from({ length: rowCount }, (_, r) => texts.slice(end + r * 12, end + (r + 1) * 12));
}

/** The texts of a results page around the table (the table's own texts left out). */
function resultsFrame(n: number, rowCount: number): { before: string[]; after: string[] } {
  const texts = pageTexts(n);
  const { start, end } = tableHeaderSpan(texts);
  return { before: texts.slice(0, start), after: texts.slice(end + rowCount * 12) };
}

const RESULTS_BEFORE = (page: number, of: number, range: 1 | 2 | 3, cls: string, glt: string) => [
  ...HEADER(page, of),
  `- Displacement Results - Range ${range} -`,
  cls,
  'Gauge-length type:', glt,
];

const RESULTS_AFTER = (end: boolean, remark?: string) => [
  NOTES,
  ...(remark ? [remark] : []),
  ...(end ? [END] : []),
  ...FOOTER,
];

// -- 1. Range 1 only ----------------------------------------------------------------

describe('1. Range 1 only, spec §6 inputs', () => {
  it('3 pages; page 1, page 2, page 3 (every table cell as the prompt), "Page n of 3", no missing data', async () => {
    const result = await render(goldenRecord(R1_ONLY()));

    expect(result.pageCount).toBe(3);
    expect(result.missingData).toEqual([]);
    expect(pageTexts(1)).toEqual(PAGE_1(3, 'Contact', 'Range 1: Increasing', 'As-found; Normal', ENV_R1));
    expect(pageTexts(2)).toEqual(PAGE_2(3));
    expect(pageTexts(3)).toEqual([
      ...RESULTS_BEFORE(3, 3, 1, CLS_R1, 'Fixed (Le = 25 mm)'),
      ...TABLE_HEADER,
      ...TABLE_ROWS.flat(),
      ...RESULTS_AFTER(true),
    ]);
    for (const n of [1, 2, 3]) expect(pageTexts(n)).toContain(`Page ${n} of 3`);
  });

  it('the table body alone, row by row: the 8 rows of the prompt', async () => {
    await render(goldenRecord(R1_ONLY()));
    const body = tableBody(3, 8);
    body.forEach((row, r) => expect({ r, row }).toEqual({ r, row: TABLE_ROWS[r] }));
    expect(resultsFrame(3, 8).after).toEqual(RESULTS_AFTER(true));
  });

  it('End of Certificate on page 3 only; no ellipsis; no "Reviewed by" or "Classified by" anywhere; footer form number on every page', async () => {
    await render(goldenRecord(R1_ONLY()));
    expect(endPages()).toEqual([3]);
    expect(hoisted.state.texts.filter((t) => t.s.includes(ELLIPSIS))).toEqual([]);
    const all = hoisted.state.texts.map((t) => t.s).join('\n');
    expect(all).not.toContain('Reviewed by');
    expect(all).not.toContain('Classified by');
    for (const n of [1, 2, 3]) expect(pageTexts(n).slice(-3)).toEqual(FOOTER);
  });

  it('every text is drawn in Sarabun; the logo on every page, the approver signature on page 1', async () => {
    await render(goldenRecord(R1_ONLY()));
    expect(hoisted.state.fonts.length).toBeGreaterThan(0);
    expect(new Set(hoisted.state.fonts)).toEqual(new Set(['Sarabun']));
    expect(hoisted.state.images).toEqual([0, 0, 1, 2]);
  });

  it('the Reference Standards rows printed (for the RESULT)', async () => {
    await render(goldenRecord(R1_ONLY()));
    const page2 = pageTexts(2);
    const start = page2.indexOf('Standard Name');
    const rows = page2.slice(start, page2.indexOf(FOOTER[0]));
    console.log(`[88E standards] ${JSON.stringify(rows)}`);
    expect(rows).toEqual(STANDARDS_ROWS);
  });
});

// -- 2. Three ranges ----------------------------------------------------------------

describe('2. three ranges (88D case b inputs)', () => {
  it('5 pages; pages 3, 4, 5 = Range 1, 2, 3; End of Certificate on page 5 only; page-1 sentences once', async () => {
    const result = await render(goldenRecord(ALL_THREE()));

    expect(result.pageCount).toBe(5);
    expect(result.missingData).toEqual([]);
    expect(pageTexts(1)).toEqual(PAGE_1(
      5,
      'Contact',
      'Range 1: Increasing; Range 2: Decreasing; Range 3: Increasing',
      'As-found; Normal',
      `${ENV_R1}; ${ENV_R2}; ${ENV_R3}`,
    ));
    expect(pageTexts(1).filter((s) => s === 'Contact')).toHaveLength(1);
    expect(pageTexts(1).filter((s) => s === 'As-found; Normal')).toHaveLength(1);
    expect(pageTexts(2)).toEqual(PAGE_2(5));

    expect(resultsFrame(3, 8)).toEqual({ before: RESULTS_BEFORE(3, 5, 1, CLS_R1, 'Fixed (Le = 25 mm)'), after: RESULTS_AFTER(false) });
    expect(tableBody(3, 8)).toEqual(TABLE_ROWS);
    expect(resultsFrame(4, 2)).toEqual({ before: RESULTS_BEFORE(4, 5, 2, CLS_R2, 'Fixed (Le = 25 mm)'), after: RESULTS_AFTER(false) });
    expect(tableBody(4, 2).map((row) => row[0])).toEqual(['10.000', '40.000']);
    expect(resultsFrame(5, 3)).toEqual({ before: RESULTS_BEFORE(5, 5, 3, CLS_R3, 'Fixed (Le = 50 mm)'), after: RESULTS_AFTER(true) });
    expect(tableBody(5, 3).map((row) => row[0])).toEqual(['100.000', '200.000', '300.000']);
    expect(endPages()).toEqual([5]);
  });
});

// -- 3. Two ranges ------------------------------------------------------------------

describe('3. two ranges', () => {
  it('Ranges 1 + 2: 4 pages, End of Certificate on page 4 only', async () => {
    const record = { R2: true };
    const result = await render(goldenRecord({
      R1: committedDirection('R1', { temperatures: ALL_TEMPS, record }),
      R2: committedDirection('R2', { temperatures: ALL_TEMPS, record, rows: RANGE2_ROWS }),
    }));
    expect(result.pageCount).toBe(4);
    expect(endPages()).toEqual([4]);
    expect(pageTexts(3)).toContain('- Displacement Results - Range 1 -');
    expect(pageTexts(4)).toContain('- Displacement Results - Range 2 -');
    expect(pageTexts(4)).toContain('Page 4 of 4');
  });

  it('Ranges 1 + 3 (no Range 2): 4 pages, End of Certificate on page 3 AND page 4 (ruling E9, accepted)', async () => {
    const record = { R3: true };
    const result = await render(goldenRecord({
      R1: committedDirection('R1', { temperatures: ALL_TEMPS, record }),
      R3: committedDirection('R3', { temperatures: ALL_TEMPS, record, rows: RANGE3_ROWS, direction: RANGE3_DIRECTION }),
    }));
    expect(result.pageCount).toBe(4);
    expect(endPages()).toEqual([3, 4]);
    expect(pageTexts(3)).toContain('- Displacement Results - Range 1 -');
    expect(pageTexts(4)).toContain('- Displacement Results - Range 3 -');
    expect(pageTexts(1)).toContain('Range 1: Increasing; Range 3: Increasing');
  });
});

// -- 4. NC and ASLEFT ---------------------------------------------------------------

describe('4. NC and ASLEFT ticked', () => {
  it('page 1: "Non-contact" and "As-left; Normal"', async () => {
    await render(goldenRecord({ R1: committedDirection('R1', { record: { NC: true, ASLEFT: true } }) }));
    expect(pageTexts(1)).toEqual(PAGE_1(3, 'Non-contact', 'Range 1: Increasing', 'As-left; Normal', ENV_R1));
  });
});

// -- 5. Twenty calibration points ---------------------------------------------------

describe('5. Range 1 with 20 calibration points', () => {
  it('still 3 pages, all 20 Nominals printed in order; the first 8 rows are the prompt\'s', async () => {
    expect(TWENTY).toHaveLength(20);
    const result = await render(goldenRecord({ R1: committedDirection('R1', { rows: TWENTY }) }));
    expect(result.pageCount).toBe(3);
    const body = tableBody(3, 20);
    expect(body.map((row) => row[0])).toEqual(TWENTY.map(([n]) => n.toFixed(3)));
    expect(body.slice(0, 8)).toEqual(TABLE_ROWS);
    expect(resultsFrame(3, 20).after).toEqual(RESULTS_AFTER(true));
    expect(hoisted.state.texts.filter((t) => t.s.includes(ELLIPSIS))).toEqual([]);
  });
});

// -- 6. The real Sarabun font -------------------------------------------------------

describe('6. no text clips, measured with the real Sarabun font', () => {
  async function realSarabunPdf() {
    const { jsPDF } = await vi.importActual<typeof import('jspdf')>('jspdf');
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    for (const [file, style] of [['Sarabun-Regular.ttf', 'normal'], ['Sarabun-Bold.ttf', 'bold']] as const) {
      const bytes = readFileSync(resolve(__dirname, '../../../public/fonts', file));
      pdf.addFileToVFS(file, bytes.toString('base64'));
      pdf.addFont(file, 'Sarabun', style);
    }
    pdf.setFont('Sarabun', 'normal');
    expect(pdf.getFont().fontName).toBe('Sarabun');
    return pdf;
  }

  function fit(pdf: any, el: PdfElement, text: string) {
    const fontSize = el.fontSize ?? 12;
    pdf.setFont('Sarabun', el.bold ? 'bold' : 'normal');
    pdf.setFontSize(fontSize);
    const lines = layoutTextToLines({ text, maxWidth: el.width ?? 150, pdf, fontSize });
    const lineHeight = computeSafeLineHeight({ fontSize, text });
    return { lines: lines.length, holds: Math.max(1, Math.floor((el.height ?? 0) / lineHeight)) };
  }

  it.each([
    ['Range 1 only', R1_ONLY, ['ex-p3-rem']],
    ['three ranges', ALL_THREE, ['ex-p3-rem', 'ex-p3-end', 'ex-p4-rem', 'ex-p4-end', 'ex-p5-rem']],
  ] as const)('%s: every printed text element fits its box, in the fake and the real font', async (_name, directions, silentIds) => {
    await render(goldenRecord(directions()));
    const drawn = drawnByElement();
    const pdf = await realSarabunPdf();
    const visiblePages = new Set(hoisted.state.texts.map((t) => t.page));
    const textElements = allElements(CERTIFICATE).filter((el) => el.type === 'text');

    let checked = 0;
    for (const el of textElements) {
      const text = hoisted.state.resolved.get(el.id);
      if (text === undefined) continue;
      expect({ id: el.id, drawn: drawn.get(el.id) }).toEqual({ id: el.id, drawn: text });
      const { lines, holds } = fit(pdf, el, text);
      expect({ id: el.id, text, lines: Math.min(lines, holds) }).toEqual({ id: el.id, text, lines });
      checked += 1;
    }
    // Pages 4 and 5 are left out when only Range 1 was performed.
    const printedPages = visiblePages.size;
    const onPrintedPages = CERTIFICATE.pages!.slice(0, printedPages).flatMap((p) => p.elements).filter((el) => el.type === 'text');
    const silent = onPrintedPages.filter((el) => !hoisted.state.resolved.has(el.id)).map((el) => el.id);
    expect(silent).toEqual([...silentIds]);
    expect(checked).toBe(onPrintedPages.length - silentIds.length);
  });

  const THREE_LINE_REMARK =
    'The extensometer was mounted on the calibrator with its knife edges at mid-length of the arms and was ' +
    'zeroed before each series. Readings were taken after a warm-up of 30 minutes with the cable supported, in ' +
    'the increasing direction only, at the mounting position shown in the photograph of the job record.';

  it('the Remark box is at least 4 lines and holds a 3-line free remark, drawn whole', async () => {
    const pdf = await realSarabunPdf();
    const remark = `Remark: ${THREE_LINE_REMARK}`;
    for (const id of ['ex-p3-rem', 'ex-p4-rem', 'ex-p5-rem']) {
      const rem = allElements(CERTIFICATE).find((el) => el.id === id)!;
      const { lines, holds } = fit(pdf, rem, remark);
      expect({ id, lines }).toEqual({ id, lines: 3 });
      expect(holds).toBeGreaterThanOrEqual(4);
    }
    await render(goldenRecord({ R1: committedDirection('R1', { remark: THREE_LINE_REMARK }) }));
    expect(drawnByElement().get('ex-p3-rem')).toBe(remark);
    expect(resultsFrame(3, 8).after).toEqual(RESULTS_AFTER(true, remark));
  });

  it('the real Sarabun (regular and bold) has a glyph for micro, plus-minus and degree', async () => {
    const pdf = await realSarabunPdf();
    for (const style of ['normal', 'bold']) {
      pdf.setFont('Sarabun', style);
      const cmap = (pdf.getFont() as any).metadata.cmap.unicode.codeMap as Record<number, number>;
      for (const c of [MICRO, PLUS_MINUS, DEGREE]) {
        expect({ style, c, glyph: (cmap[c.charCodeAt(0)] ?? 0) > 0 }).toEqual({ style, c, glyph: true });
      }
    }
  });

  /** The results table laid out as renderRecordTable lays it out (renderRecordTable.ts :1160-1202). */
  async function tableLayout(tableId: string, directions: Record<string, RecordDirectionData>) {
    const pdf = await realSarabunPdf();
    (pdfFontManager as any).registeredPdfInstances.add(pdf);
    const helpers = renderer.getRendererHelpers();
    const element = allElements(CERTIFICATE).find((el) => el.id === tableId) as RecordTableElement;
    const record = goldenRecord(directions);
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
    const tooWide: string[] = [];
    source.rows.forEach((row, ri) => columns.forEach((col, ci) => {
      const text = helpers.normalizePdfText(formatRecordValueForPdf(row[col.key], col.column, {
        targetUnit: col.unit, rules: [], snapshot: undefined,
      }, col.numberFormat, standardLabels, resolutionDecimals));
      const w = widthOf(text, cellBold, layout.cellFontSize);
      if (w > layout.colWidths[ci] - cellPadding * 2) tooWide.push(`body r${ri} ${col.key} "${text}" ${w} > ${layout.colWidths[ci] - cellPadding * 2}`);
    }));
    // shrinkFontToFit (renderRecordTable.ts :542-562) sets the header font to base x width / textWidth, so the
    // widest header cell fits its column EXACTLY and may measure up to ~1e-14 pt wider (a floating-point tie):
    // that is not "wider than its column" (TIE). The draw pass wraps such a cell rather than clipping it, so
    // the cells the renderer's own wrap rule (helpers.wrapTextForCell, as the header layout calls it) puts on
    // more than one line are returned too, for the RESULT.
    const TIE = 1e-9;
    const wrappedHeaders: string[] = [];
    for (const cell of headerGrid.cells) {
      const width = layout.colWidths.slice(cell.col, cell.col + cell.colSpan).reduce((a, b) => a + b, 0) - cellPadding * 2;
      const w = widthOf(cell.text, headerBold, layout.headerFontSize);
      if (w > width + TIE) tooWide.push(`header "${cell.text}" ${w} > ${width}`);
      if (cell.text && helpers.wrapTextForCell(cell.text, Math.max(1, width), layout.headerFontSize, pdf).length > 1) {
        wrappedHeaders.push(cell.text);
      }
    }
    return { layout, tooWide, wrappedHeaders, columns, rowCount: source.rows.length };
  }

  it.each([
    ['Range 1, 8 rows', 'ex-p3-results', () => ({ R1: committedDirection('R1') }), 8, []],
    ['Range 1, 20 rows', 'ex-p3-results', () => ({ R1: committedDirection('R1', { rows: TWENTY }) }), 20, []],
    // 88D case b: the narrow tables of Range 2 (2 rows) and Range 3 (3 rows), beyond the prompt.
    ['Range 2, 2 rows', 'ex-p4-results', ALL_THREE, 2, ['Uncertainty-U']],
    ['Range 3, 3 rows', 'ex-p5-results', ALL_THREE, 3, []],
  ] as const)('the results table with the real Sarabun, %s: cell font > 6 pt, nothing wider than its column', async (name, tableId, directions, count, wrapped) => {
    const { layout, tooWide, wrappedHeaders, columns, rowCount } = await tableLayout(tableId, directions());
    console.log(`[88E layout] ${tableId} ${name}: colWidths ${JSON.stringify(layout.colWidths.map((w) => Number(w.toFixed(2))))}` +
      ` (sum ${layout.colWidths.reduce((a, b) => a + b, 0).toFixed(2)}), cellFontSize ${layout.cellFontSize.toFixed(3)},` +
      ` headerFontSize ${layout.headerFontSize.toFixed(3)}, header cells wrapped ${JSON.stringify(wrappedHeaders)}`);
    expect(rowCount).toBe(count);
    expect(columns.map((c) => c.key)).toEqual(COLUMNS);
    expect(layout.cellFontSize).toBeGreaterThan(6);
    expect(layout.headerFontSize).toBeGreaterThan(6);
    expect(tooWide).toEqual([]);
    expect(wrappedHeaders).toEqual([...wrapped]);
    expect(layout.colWidths.reduce((a, b) => a + b, 0)).toBeCloseTo(539, 6);
  });
});

// -- 7. The template's shape --------------------------------------------------------

type Store = Map<string, { data: Record<string, any>; version: number }>;
const fake = firestoreMock as any;
const store = () => fake.store as Store;
const setDocSpy = () => fake.setDoc as ReturnType<typeof vi.fn>;

const COLUMNS = ['M_NOM', 'M_X', 'M_LI1', 'M_LI2', 'M_LI3', 'M_QAVG', 'M_DQ', 'M_QBP', 'M_ARES', 'M_K', 'M_REPU', 'M_CPT'];

const HEADER_ROWS = [
  {
    cells: [
      { text: 'Nominal' },
      { text: 'Standard' },
      { text: 'Extensometer Reading li', colSpan: 3 },
      { text: 'Mean Rel.' },
      { text: 'Rel. Bias' },
      { text: 'Largest' },
      { text: 'Rel.' },
      { text: 'Coverage' },
      { text: 'Expanded' },
      { text: 'Point' },
    ],
  },
  {
    cells: ['Length', 'Mean lt', 'Run 1', 'Run 2', 'Run 3', 'Bias q', 'Spread', 'Bias qb', 'Resolution', 'Factor-k', 'Uncertainty-U', 'Class']
      .map((text) => ({ text })),
  },
  {
    cells: ['mm', 'mm', 'mm', 'mm', 'mm', '%', '%', `${MICRO}m`, '%', 'C.F. 95.45%', '%', ''].map((text) => ({ text })),
  },
];

const SIG2 = { decimals: 0, mode: 'significant2' };
const FIX5 = { decimals: 5 };
const FIX3 = { decimals: 3 };
const NUMBER_FORMAT = {
  M_NOM: FIX3,
  M_X: FIX5,
  M_LI1: FIX5,
  M_LI2: FIX5,
  M_LI3: FIX5,
  M_QAVG: FIX3,
  M_DQ: FIX3,
  M_QBP: FIX3,
  M_ARES: SIG2,
  M_K: { decimals: 2 },
  M_REPU: SIG2,
};

/** Other template id: nothing may be hard-coded. */
const OTHER = { id: 'otherTplId', name: 'Other', directions: TEMPLATE.directions };

describe('7. the template', () => {
  it('name, scope, A4 portrait, 5 pages; page rules 3/4/5 = performed R1/R2/R3; element rules on End of Certificate only', () => {
    const t = CERTIFICATE;
    expect(t.name).toBe(EXTENSOMETER_CERTIFICATE_TEMPLATE_NAME);
    expect(t.name).toBe('Extensometer ISO 9513 Certificate');
    expect(t.scope).toBe('calibrationRecords');
    expect(t.pageSize).toBe('A4');
    expect(t.orientation).toBe('portrait');
    expect(t.pages!.map((p) => [p.id, p.pageNumber, p.pageSize, p.orientation])).toEqual(
      [1, 2, 3, 4, 5].map((n) => [`ex-page-${n}`, n, 'A4', 'portrait']),
    );
    expect(t.pages!.map((p) => p.directionRule)).toEqual([
      undefined,
      undefined,
      { directionId: 'R1', when: 'performed' },
      { directionId: 'R2', when: 'performed' },
      { directionId: 'R3', when: 'performed' },
    ]);
    expect(allElements(t).filter((el) => el.directionRule).map((el) => [el.id, el.directionRule])).toEqual([
      ['ex-p3-end', { directionId: 'R2', when: 'notPerformed' }],
      ['ex-p4-end', { directionId: 'R3', when: 'notPerformed' }],
    ]);
    expect(allElements(t).filter((el) => el.staticText === END).map((el) => el.id)).toEqual(['ex-p3-end', 'ex-p4-end', 'ex-p5-end']);
    // Page 1: header 10, title, 3 headings, 16 labelled rows (32), approver 5, footer 3;
    // page 2: header 10, heading, 3 labels, method, 35 class cells, 14 lines, footnote, standards table, footer 3;
    // pages 3-5: header 10, heading, CLS, GLT label + value, table, notes, REM, End, footer 3.
    expect(t.pages!.map((p) => p.elements.length)).toEqual([54, 69, 21, 21, 21]);
    expect(t.elements).toEqual(t.pages![0].elements);
  });

  it('page 1: TYPE and COND have directionId R1, DIRN and ENV none; Calibrated by = the Job Staff name; one Approved by block', () => {
    const page1 = CERTIFICATE.pages![0].elements;
    const byId = (id: string) => page1.find((el) => el.id === id)!;
    expect(byId('ex-p1-type').certificateText).toEqual({ blockId: 'TYPE', directionId: 'R1' });
    expect(byId('ex-p1-condition').certificateText).toEqual({ blockId: 'COND', directionId: 'R1' });
    expect(byId('ex-p1-direction').certificateText).toEqual({ blockId: 'DIRN' });
    expect(byId('ex-p1-environment').certificateText).toEqual({ blockId: 'ENV' });
    expect(byId('ex-p1-location').dataSource).toEqual({ type: 'text', key: 'record.contextSnapshot.item.machineLocation' });
    expect(byId('ex-p1-calibrated-by').dataSource).toEqual({ type: 'text', key: 'record.contextSnapshot.job.assignedStaffName' });
    expect(byId('ex-p1-approver-label')).toMatchObject({ x: 28, staticText: 'Approved by:' });
    expect(byId('ex-p1-approver-signature').dataSource).toEqual({ type: 'image', key: 'record.approverSignature' });
    expect(page1.filter((el) => el.id.includes('reviewer'))).toEqual([]);
    expect(JSON.stringify(CERTIFICATE)).not.toMatch(/reviewer|Reviewed by|Classified by/);
    // DIRN 2 lines, ENV 3 lines of 9 pt (line height 11).
    expect([byId('ex-p1-direction').height, byId('ex-p1-environment').height]).toEqual([26, 40]);
    const long = allElements(CERTIFICATE).filter((el) => el.dateFormat === 'MMMM D, YYYY').map((el) => el.id);
    expect(long).toEqual(['ex-p1-received', 'ex-p1-calibrated', 'ex-p1-issued', 'ex-p1-approver-date']);
    const others = allElements(CERTIFICATE).filter((el) => el.dateFormat && el.dateFormat !== 'MMMM D, YYYY');
    expect(new Set(others.map((el) => el.dateFormat))).toEqual(new Set(['DD/MM/YYYY']));
  });

  it('page 2: the method paragraph, the class table texts, the footnote, Reference Standards as 67G', () => {
    const page2 = CERTIFICATE.pages![1].elements;
    const byId = (id: string) => page2.find((el) => el.id === id)!;
    expect(byId('ex-p2-method').staticText).toBe(METHOD);
    expect(byId('ex-p2-footnote').staticText).toBe(FOOTNOTE);
    const cells = page2.filter((el) => /^ex-p2-class-[hr]\d+c\d+$/.test(el.id));
    expect(cells.map((el) => el.staticText)).toEqual(CLASS_TABLE_TEXTS);
    expect(page2.filter((el) => el.type === 'line')).toHaveLength(14);
    expect(byId('ex-p2-standards')).toMatchObject({
      type: 'standards-table', x: 28, width: 539, height: 126, font: 'Sarabun', fontSize: 9,
      showManufacturer: true, dueDateFormat: 'MMMM D, YYYY',
    });
  });

  it('the results tables: columns, header rows and number formats exactly as Task 3; one per range', () => {
    const t = buildExtensometerCertificatePdfTemplate(OTHER);
    const tables = allElements(t).filter((el) => el.type === 'record-table') as RecordTableElement[];
    expect(tables.map((el) => [el.id, el.directionId])).toEqual([['ex-p3-results', 'R1'], ['ex-p4-results', 'R2'], ['ex-p5-results', 'R3']]);
    for (const table of tables) {
      expect(table).toEqual({
        ...table,
        x: 28,
        y: 176,
        width: 539,
        height: 430,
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
      expect(table.columnNumberFormat).not.toHaveProperty('M_CPT');
      expect(table.overflowMode).toBeUndefined();
    }
  });

  it('pages 3-5: heading at 116, CLS full width at 138, GLT at 154, notes 8 pt, REM 56 high, End of Certificate; sentences bound to their range', () => {
    for (const [index, n, dir] of [[2, 3, 'R1'], [3, 4, 'R2'], [4, 5, 'R3']] as const) {
      const els = CERTIFICATE.pages![index].elements;
      const p = `ex-p${n}`;
      const byId = (id: string) => els.find((el) => el.id === id)!;
      expect(byId(`${p}-heading`)).toMatchObject({ y: 116, staticText: `- Displacement Results - Range ${n - 2} -`, bold: true, align: 'center' });
      expect(byId(`${p}-cls`)).toMatchObject({ x: 28, y: 138, width: 539, certificateText: { blockId: 'CLS', directionId: dir } });
      expect(byId(`${p}-glt-label`)).toMatchObject({ x: 28, y: 154, staticText: 'Gauge-length type:' });
      expect(byId(`${p}-glt`)).toMatchObject({ y: 154, certificateText: { blockId: 'GLT', directionId: dir } });
      expect(byId(`${p}-notes`)).toMatchObject({ staticText: NOTES, fontSize: 8, width: 539 });
      expect(byId(`${p}-rem`)).toMatchObject({ x: 28, width: 539, height: 56, certificateText: { blockId: 'REM', directionId: dir } });
      expect(byId(`${p}-end`)).toMatchObject({ staticText: END, bold: true, align: 'center' });
      expect(byId(`${p}-results`).y + byId(`${p}-results`).height!).toBeLessThanOrEqual(byId(`${p}-notes`).y);
      expect(byId(`${p}-end`).y + byId(`${p}-end`).height!).toBeLessThanOrEqual(806);
    }
  });

  it('only the listed element types; no chart', () => {
    const types = new Set(allElements(CERTIFICATE).map((el) => el.type));
    expect([...types].sort()).toEqual(['image', 'line', 'record-table', 'standards-table', 'text']);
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

  it('element ids are unique; every element id is ex-p<page>-<name> on its own page', () => {
    const ids = allElements(CERTIFICATE).map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const page of CERTIFICATE.pages!) {
      for (const el of page.elements) expect(el.id.startsWith(`ex-p${page.pageNumber}-`)).toBe(true);
    }
  });

  it('every font is Sarabun: text elements, every record-table style, the standards table', () => {
    const els = allElements(CERTIFICATE);
    for (const el of els.filter((e) => e.type === 'text')) expect([el.id, el.font]).toEqual([el.id, 'Sarabun']);
    for (const el of els.filter((e) => e.type === 'record-table')) {
      expect([el.headerStyle?.font, el.cellStyle?.font, el.sectionHeaderStyle?.font]).toEqual(['Sarabun', 'Sarabun', 'Sarabun']);
    }
    expect(els.filter((e) => e.type === 'standards-table').map((el) => el.font)).toEqual(['Sarabun']);
  });

  it('the header and page counter are read from Company settings on all 5 pages', () => {
    const els = allElements(CERTIFICATE);
    for (const key of ['company.logo', 'company.address', 'company.phone', 'company.website', 'page.counter']) {
      expect(els.filter((el) => el.dataSource?.key === key)).toHaveLength(5);
    }
  });

  it('no "{DIR_UNIT}"; every non-ASCII character is one of plus-minus, degree, micro', () => {
    const json = JSON.stringify(CERTIFICATE);
    expect(json).not.toContain('DIR_UNIT');
    const nonAscii = new Set([...json].filter((c) => c.charCodeAt(0) > 127));
    // The template itself holds only plus-minus and micro; the degree sign comes with the ENV sentence on the record.
    expect([...nonAscii].filter((c) => ![PLUS_MINUS, DEGREE, MICRO].includes(c))).toEqual([]);
    expect([...nonAscii].sort()).toEqual([PLUS_MINUS, MICRO].sort());
  });

  it('wrong directions throw, naming what was found', () => {
    const dir = (id: string, label: string) => ({ id, label, enabledBy: id });
    for (const [directions, found] of [
      [undefined, 'none'],
      [[dir('R1', 'Range 1'), dir('R2', 'Range 2')], 'R1 "Range 1", R2 "Range 2"'],
      [[dir('R1', 'Range 1'), dir('R3', 'Range 3'), dir('R2', 'Range 2')], 'R1 "Range 1", R3 "Range 3", R2 "Range 2"'],
      [[dir('T', 'Tension'), dir('C', 'Compression')], 'T "Tension", C "Compression"'],
    ] as const) {
      expect(() => buildExtensometerCertificatePdfTemplate({ id: 'x', name: 'X', directions } as any))
        .toThrow(`exactly three directions with the ids R1, R2, R3, in that order. Found: ${found}.`);
    }
  });

  describe('read back through pdfTemplateService', () => {
    beforeEach(() => {
      store().clear();
      setDocSpy().mockClear();
    });

    it('createTemplate -> getTemplate keeps every page, element, rule and the formats', async () => {
      const built = buildExtensometerCertificatePdfTemplate(OTHER);
      const id = await pdfTemplateService.createTemplate(built);
      const read = (await pdfTemplateService.getTemplate(id))!;

      expect(read.name).toBe(EXTENSOMETER_CERTIFICATE_TEMPLATE_NAME);
      expect(read.scope).toBe('calibrationRecords');
      expect(read.pages!.map((p) => p.directionRule)).toEqual(built.pages!.map((p) => p.directionRule));
      const readEls = allElements(read);
      const builtEls = allElements(built);
      expect(readEls.map((el) => el.id)).toEqual(builtEls.map((el) => el.id));
      for (const [i, el] of builtEls.entries()) {
        const back = readEls[i] as any;
        const want = el as any;
        expect([back.id, back.directionRule, back.certificateText, back.directionId, back.recorderTemplateId,
          back.dateFormat, back.dueDateFormat, back.font, back.columns, back.headerRows, back.columnNumberFormat])
          .toEqual([want.id, want.directionRule, want.certificateText, want.directionId, want.recorderTemplateId,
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

// -- 8. The run ---------------------------------------------------------------------

describe('8. createExtensometerCertificatePdfTemplate (the run)', () => {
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
  /** As the owner imports it: still a DRAFT, so the run must not need it published. */
  const IMPORTED = {
    name: EXT.name,
    status: 'draft',
    version: 0,
    directions: EXT.directions,
    sections: TEMPLATE.sections,
    reportBlocks: TEMPLATE.reportBlocks,
  };

  beforeEach(() => {
    store().clear();
    writes = [];
    seed(`recorderTemplates/${EXT.id}`, IMPORTED);
    seed('recorderTemplates/utm', { name: 'UTM', status: 'active', version: 1 });
    seed('pdf_templates/existing', { name: 'Crosshead Speed ASTM E2658 Certificate', scope: 'calibrationRecords' });
  });

  it('report only by default: the ranges, the 5 pages with their element counts, and nothing written', async () => {
    const before = snapshot();
    const outcome = await createExtensometerCertificatePdfTemplate(adminDb(), { recorderTemplateName: EXT.name, apply: false });
    expect(outcome.kind).toBe('report');
    expect(outcome.lines).toEqual([
      'Recorder template: Extensometer ISO 9513 (id extensometer-iso-9513)',
      'Ranges:            R1 "Range 1", R2 "Range 2", R3 "Range 3"',
      'PDF template:      Extensometer ISO 9513 Certificate (scope calibrationRecords, A4 portrait)',
      'Pages:             5',
      'Elements:          186',
      '  page 1: 54 elements, always - customer, equipment and calibration details, Calibrated by, Approved by',
      '  page 2: 69 elements, always - methodology, classification criteria (ISO 9513 Table 2), reference standards',
      '  page 3: 21 elements, only when Range 1 (R1) was performed - results (Range 1); End of Certificate when Range 2 (R2) was not performed',
      '  page 4: 21 elements, only when Range 2 (R2) was performed - results (Range 2); End of Certificate when Range 3 (R3) was not performed',
      '  page 5: 21 elements, only when Range 3 (R3) was performed - results (Range 3), End of Certificate',
      'Report only - nothing written. Add --apply to write.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('--apply writes ONE document, to pdf_templates, and reports its id; the other documents are untouched', async () => {
    const outcome = await createExtensometerCertificatePdfTemplate(adminDb(), { recorderTemplateName: EXT.name, apply: true });
    expect(outcome.kind).toBe('written');
    expect(writes).toHaveLength(1);
    expect(writes[0].collection).toBe('pdf_templates');
    expect(writes[0].data.name).toBe('Extensometer ISO 9513 Certificate');
    expect(writes[0].data.pages).toHaveLength(5);
    expect(writes[0].data.pages.map((p: any) => p.directionRule)).toEqual([
      undefined,
      undefined,
      { directionId: 'R1', when: 'performed' },
      { directionId: 'R2', when: 'performed' },
      { directionId: 'R3', when: 'performed' },
    ]);
    expect(outcome.lines[outcome.lines.length - 1]).toBe(`Written: pdf_templates/${writes[0].id}`);
    expect(store().get('pdf_templates/existing')!.data).toEqual({ name: 'Crosshead Speed ASTM E2658 Certificate', scope: 'calibrationRecords' });
    expect(store().get(`recorderTemplates/${EXT.id}`)!.data).toEqual(IMPORTED);
  });

  it('a second --apply stops on the name it just wrote', async () => {
    await createExtensometerCertificatePdfTemplate(adminDb(), { recorderTemplateName: EXT.name, apply: true });
    const again = await createExtensometerCertificatePdfTemplate(adminDb(), { recorderTemplateName: EXT.name, apply: true });
    expect(again.kind).toBe('stopped');
    expect(again.lines.join('\n')).toContain("A PDF template named 'Extensometer ISO 9513 Certificate' already exists");
    expect(writes).toHaveLength(1);
  });

  it.each([
    ['no recorder template has the name', 'Extensometer', /0 match/],
    ['two recorder templates have the name', EXT.name, /2 match/],
    ['the recorder template has no directions', 'UTM', /exactly three directions with the ids R1, R2, R3, in that order\. Found: none\./],
  ])('stops, writes nothing: %s', async (name, given, message) => {
    if (name.startsWith('two')) seed('recorderTemplates/extCopy', { ...IMPORTED, version: 1 });
    const before = snapshot();
    const outcome = await createExtensometerCertificatePdfTemplate(adminDb(), { recorderTemplateName: given, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines.join('\n')).toMatch(message);
    expect(outcome.lines[outcome.lines.length - 1]).toBe('STOPPED - nothing written.');
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('the stop for two matches lists what was found', async () => {
    seed('recorderTemplates/extCopy', { ...IMPORTED, version: 1 });
    const outcome = await createExtensometerCertificatePdfTemplate(adminDb(), { recorderTemplateName: EXT.name, apply: false });
    const text = outcome.lines.join('\n');
    expect(text).toContain(EXT.id);
    expect(text).toContain('extCopy');
  });

  it('stops, writes nothing: the directions are Tension and Compression (the Force template)', async () => {
    seed(`recorderTemplates/${EXT.id}`, {
      ...IMPORTED,
      directions: [{ id: 'T', label: 'Tension', enabledBy: 'TENS' }, { id: 'C', label: 'Compression', enabledBy: 'COMP' }],
    });
    const outcome = await createExtensometerCertificatePdfTemplate(adminDb(), { recorderTemplateName: EXT.name, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines.join('\n')).toContain('Found: T "Tension", C "Compression".');
    expect(writes).toEqual([]);
  });

  it('stops, writes nothing: a sentence block (TYPE) or a table column (M_CPT) is missing, naming it', async () => {
    const noType = (TEMPLATE.reportBlocks ?? []).filter((b) => b.id !== 'TYPE');
    const noCpt = TEMPLATE.sections.map((s) => ({ ...s, columns: s.columns.filter((c) => c.id !== 'CPT') }));
    seed(`recorderTemplates/${EXT.id}`, { ...IMPORTED, reportBlocks: noType, sections: noCpt });
    const before = snapshot();
    const outcome = await createExtensometerCertificatePdfTemplate(adminDb(), { recorderTemplateName: EXT.name, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines).toEqual([
      "Recorder template 'Extensometer ISO 9513' does not hold everything this certificate prints:",
      '  - text blocks missing: TYPE',
      '  - columns missing: M_CPT',
      'Use the recorder template "Extensometer ISO 9513" with its seven certificate text blocks (Phases 88D and 88E).',
      'STOPPED - nothing written.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('missingFromRecorderTemplate: EXTENSOMETER_CERT_TEMPLATE holds every block and column', () => {
    expect(missingFromRecorderTemplate({ sections: TEMPLATE.sections, reportBlocks: TEMPLATE.reportBlocks })).toEqual({ blocks: [], columns: [] });
  });

  it('parses the documented command line; --apply is off unless given; the usage names the Extensometer npm script', () => {
    const name = 'Extensometer ISO 9513';
    expect(parseArgs(['--recorder-template', name])).toEqual({ recorderTemplateName: name, apply: false });
    expect(parseArgs(['--recorder-template', name, '--apply'])).toEqual({ recorderTemplateName: name, apply: true });
    expect(parseArgs([])).toHaveProperty('error');
    expect(parseArgs(['--recorder-template', '--apply'])).toHaveProperty('error');
    expect(USAGE).toBe('Usage: npm.cmd run create:extensometer-certificate -- --recorder-template "<exact name>" [--apply]');
    expect((parseArgs([]) as { error: string }).error).toContain('create:extensometer-certificate');
  });
});
