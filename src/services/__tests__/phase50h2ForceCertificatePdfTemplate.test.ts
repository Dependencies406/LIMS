/**
 * phase50h2ForceCertificatePdfTemplate.test.ts
 *
 * Phase 50H2: scripts/createForceCertificatePdfTemplate.ts writes the Force
 * certificate PDF template ("Force ISO 7500-1 Certificate", 6 pages, laid out
 * as the Excel Report sheet). Proven here with fakes, no real Firestore:
 *   1. printed with the golden Excel record (49I fixtures, both directions,
 *      Run 3′ done), every page's text equals the list written below, which
 *      is the Excel Report's static text and labels, the EXCEL values and the
 *      50H1 §B sentences, changed ONLY by the deliberate differences listed
 *      under "Deliberate differences";
 *   2. Tension only → 4 pages; Compression only → 4 pages; Run 3′ not done →
 *      "-" in every Run 3′ and v cell; a Draft preview lists exactly Received
 *      Date and Issued Date as missing (owner ruling A, 2026-10-19);
 *   3. 20 calibration points per direction still fit on their own pages;
 *   4. no text element clips: measured with the REAL Sarabun font
 *      (public/fonts, through the real jsPDF), each golden text wraps to no
 *      more lines than its box holds;
 *   5. the template's shape, the read-back through pdfTemplateService and the
 *      script's document = createTemplate's, key for key;
 *   6. the run: report only, --apply writes one document, and the refusals.
 *
 * How the text is captured. The fake jsPDF records every `text()` call with
 * the page it is on. A wrapped text element draws one call per line; the test
 * marks which text element is drawing (a spy around the renderer's own
 * renderTextElement) and joins that element's lines back into one string, so a
 * sentence is compared whole. A clipped sentence would come back shorter. The
 * fake measures every character as half the font size (wider than Sarabun's
 * real Latin average, about 0.41–0.45: test 4 uses the real font).
 *
 * Table numbers: the decimals are the owner's builder setting, reproduced on a
 * COPY of FORCE_CERT_TEMPLATE in this test only (F1, F2, F3, F3R Fixed 2; QM,
 * B, V Fixed 3; A Fixed 4; K, REPU Fixed 2). Each row below is the EXCEL value
 * formatted as the Excel's TEXT(x, "0.00…") would (half away from zero).
 *
 * Deliberate differences from the Excel Report (owner decisions; anything else
 * that differs fails this test):
 *   - dates DD/MM/YYYY (the Excel writes "September 11, 2026"); "Received Date:"
 *     (the Excel says "Recieved"); Issued Date = the approval date (the Excel
 *     prints "-");
 *   - "Reviewed by:" / "Approved by:" with name, Position and signed date, no
 *     "Mr." (the Excel: "Calibrated by:" technician and "Approved by:", "Mr.");
 *   - the header comes from Company settings, left-aligned, phone and website
 *     on separate lines (the Excel: one line "Tel.: … | www…");
 *   - Fₙ / Fᵢ print as Fn / Fi; the "% of Fₙ" and "Mean" columns and the
 *     Calibration Curve (rows 108-125) are not printed;
 *   - the calibration point prints as recorded (the Excel's "#,##0"); no
 *     thousands comma in the tables;
 *   - the 50H1 sentences as §B of phase50h1ForceCertificateText.test.ts (RES
 *     "0.01 N", LLV "0.001 kN", RESID "machine readings … 0.02333 kN", F0
 *     class 1, A103 one sentence, MODE, RANGE and ENV one part per direction,
 *     Compression's OVERALL names its direction);
 *   - Run 3′ cells "-" when not performed;
 *   - the Reference Standards table as 50E prints it: the range from the
 *     frozen equations ("2–20 kN", "10–100 kN"; the Excel's typed overrides say
 *     "20 kN" / "250 kN"), "°C" for "℃", due dates DD/MM/YYYY.
 *
 * `vitest.config` includes only `src/**`, so this test sits next to the 50D1A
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
      text: vi.fn((s: unknown) => {
        if (typeof s === 'string') state.texts.push({ s, page: state.page, el: state.inText });
      }),
      addPage: vi.fn(() => { state.page += 1; }),
      addImage: vi.fn(() => { state.images.push(state.page); }),
      rect: vi.fn(),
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

import * as firestoreMock from 'firebase/firestore';
import { pdfTemplateService } from '../pdfTemplateService';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import { computeSafeLineHeight, layoutTextToLines } from '../pdfTextLayoutService';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds } from '../recorderTemplateValidation';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_CERT_TEMPLATE } from './fixtures/forceIso7500CertificateTemplate';
import {
  CLASS_COLUMNS,
  FORCE_CERTIFICATE_TEMPLATE_NAME,
  RESULTS_COLUMNS,
  buildForceCertificatePdfTemplate,
  buildPdfTemplateDocument,
  createForceCertificatePdfTemplate,
  missingFromRecorderTemplate,
  parseArgs,
  type ScriptDb,
} from '../../../scripts/createForceCertificatePdfTemplate';
import type { PdfElement, PdfTemplate, RecordTableElement } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecordDirectionData, RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';

// ── The characters (String.fromCharCode, so no editor can change them) ─────

const ch = (code: number) => String.fromCharCode(code);
const SUB_N = ch(0x2099); // ₙ
const SUB_0 = ch(0x2080); // ₀
const MACRON = ch(0x0304); // combining macron: q̄ = "q" + MACRON
const PRIME = ch(0x2032); // ′
const TIMES = ch(0x00d7); // ×
const PLUS_MINUS = ch(0x00b1); // ±
const ARROW = ch(0x2192); // →
const DOWN_ARROW = ch(0x2193); // ↓
const DEGREE = ch(0x00b0); // °
const EM_DASH = ch(0x2014); // —
const EN_DASH = ch(0x2013); // –
const APPROX = ch(0x2248); // ≈
const CELSIUS = ch(0x2103); // ℃

// ── The golden record (49I fixtures), as phase50h1/phase50h2a build it ─────

type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

/** The owner's Number formats (PHASE_50_STATUS "Owner action before the 50H2 check"), on a copy. */
const DECIMALS: Record<string, number> = { F1: 2, F2: 2, F3: 2, F3R: 2, QM: 3, B: 3, V: 3, A: 4, K: 2, REPU: 2 };
const TEMPLATE: RecorderTemplate = {
  ...FORCE_CERT_TEMPLATE,
  sections: FORCE_CERT_TEMPLATE.sections.map((section) => ({
    ...section,
    columns: section.columns.map((column) =>
      DECIMALS[column.id] === undefined
        ? column
        : { ...column, numberFormat: { notation: 'fixed' as const, decimals: DECIMALS[column.id] } },
    ),
  })),
};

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

/** Rounds d*8 + run*2 + 1 (start) and + 2 (end); `leaveOut` rounds are not recorded. */
function environment(leaveOut: number[] = []): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  (Object.keys(EXCEL.directions) as DirectionName[]).forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds.filter((round) => !leaveOut.includes(round.roundIndex));
}

const CHECKBOX_IDS = recordCheckboxIds(TEMPLATE);
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(CHECKBOX_IDS.map((id) => [id, true]));

interface Variation {
  ticked?: Record<string, boolean>;
  leaveOut?: number[];
  rows?: RecordRow[];
}

/**
 * One direction as commit freezes it: the evaluated rows, the reporting unit
 * and the filled sentences (`reportText`, 50D2), evaluated by the app's own
 * evaluateMockup with the 49I golden inputs.
 */
function committedDirection(direction: DirectionName, variation: Variation = {}): RecordDirectionData {
  const zeros = EXCEL.directions[direction].residualZero;
  const inputs = { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) };
  const env = environmentToEnvMap(
    environment(variation.leaveOut),
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: CHECKBOX_IDS, values: { ...ALL_TICKED, ...variation.ticked } },
    { directionIds: directionIds(TEMPLATE), current: DIRECTION_ID[direction], inputs: { ids: directionInputIds(TEMPLATE), values: inputs } },
  );
  const rawRows = variation.rows ?? rowsOf(direction);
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

/** A 1 x 1 PNG: the logo and both signature images. */
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/** The Job (JobSetup B2:B33), the Report's reference standards (A66:Q68), both signatures with Position. */
function goldenRecord(directions: Record<string, RecordDirectionData>, overrides: Record<string, unknown> = {}): CalibrationRecord {
  const snapshot = (name: string) => {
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
    }];
  };
  return {
    id: 'rec-50h2',
    recordNumber: 'FRC-001',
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
        customerContact: 'K.Somkid',
        customerEmail: '',
        customerPhone: '0867996592',
        assignedStaff: 'Nattawat Rooplor',
        receivedDate: '2026-09-11',
      },
      item: {
        name: 'Universal Testing Machine',
        manufacturer: 'Zwick/Roell',
        model: 'Z050',
        serialNumber: 'DO748487',
        assetTag: '-',
        accessories: 'Load Cell 50 kN, Model: Xforce K, Serial No.:834479',
        machineLocation: 'QC Laboratory',
        resolution: '0.01',
        unit: 'N',
        certificateNumber: 'SCS-UTM-26084',
        calibrationDate: '2026-09-11',
        calibrationMethods: 'SCS-CP-01',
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
    standardSnapshots: Object.fromEntries(Object.keys(EXCEL.standards).map(snapshot)),
    reviewerSignature: { signatureData: PNG, signerName: 'Nattawat Rooplor', signerPosition: 'Technician', signedDate: new Date(2026, 8, 12) },
    approverSignature: { signatureData: PNG, signerName: 'Surasit Tangtaweekiat', signerPosition: 'Laboratory Manager', signedDate: new Date(2026, 8, 14) },
    approvedAt: new Date(2026, 8, 14),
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
const FORCE = { id: 'force-iso-7500-1-rev2', name: 'Force ISO 7500-1 Rev.2', directions: TEMPLATE.directions };
const CERTIFICATE = buildForceCertificatePdfTemplate(FORCE);

const BOTH = () => ({ T: committedDirection('Tension'), C: committedDirection('Compression') });

// ── The harness ─────────────────────────────────────────────────────────────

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

// ── The expected text ───────────────────────────────────────────────────────

/** Report header (logo, then the right-hand column) and rows 1-2, every page. */
const HEADER = (page: number, of: number) => [
  '178/57 Soi Buddhamonthon Sai 2 Soi 33, Salathammasop,Thawiwatthana, Bangkok 10170, Thailand',
  'Tel.:',
  '+66 (0) 2 024 8471',
  'www.scsinstruments.co.th',
  `Page ${page} of ${of}`,
  'Request No.:',
  'SCS-CAL-26040',
  'Certificate No.:',
  'SCS-UTM-26084',
];

/** Report page footer, every page. */
const FOOTER = [
  'Reproduction of this certificate, except in full, requires prior written approval from the laboratory.',
  'Results relate only to the items calibrated.',
  'LAB-FM-CP-01-002 Rev.02 Eff. 10-03-2026',
];

const ENV = (name: string, mean: string, spread: string) =>
  `${name}: Temperature ${mean} ${PLUS_MINUS} ${spread} ${DEGREE}C`;

const PAGE_1 = (of: number, mode: string, range: string, env: string) => [
  ...HEADER(1, of),
  '- CERTIFICATE OF CALIBRATION -',
  '- Customer Information -',
  "Customer's Name:", 'SIAM FIBRE CEMENT GROUP COMPANY LIMITED',
  "Customer's Address:", '11 Moo 1 Nong Khae Industrial Estate, Nong Khai Nam, Nong Khae, Saraburi 18140',
  '- Equipment Information -',
  "Equipment's Name:", 'Universal Testing Machine',
  'Manufacturer:', 'Zwick/Roell',
  'Model/Type:', 'Z050',
  'Serial Number:', 'DO748487',
  'ID:', '-',
  'Accessories:', 'Load Cell 50 kN, Model: Xforce K, Serial No.:834479',
  'Mode of Calibration:', mode,
  'Calibration Range:', range,
  'Condition of Machine:', 'Normal',
  'Location of Machine:', 'QC Laboratory',
  '- Calibration Details -',
  'Received Date:', '11/09/2026',
  'Calibration Date:', '11/09/2026',
  'Issued Date:', '14/09/2026',
  'Environmental Condition:', env,
  'Reviewed by:', 'Nattawat Rooplor', 'Technician', '12/09/2026',
  'Approved by:', 'Surasit Tangtaweekiat', 'Laboratory Manager', '14/09/2026',
  ...FOOTER,
];

const PAGE_2 = (of: number) => [
  ...HEADER(2, of),
  '- Methodology Description -',
  'Calibration Method:',
  'This device was calibrated using reference standards traceable to the SI unit system. The process follows ' +
    'internal procedure SCS-CP-01 and complies with ISO 7500-1:2018 requirements.',
  'Measurement Uncertainty:',
  `The reported expanded uncertainty is based on a standard uncertainty multiplied by a coverage factor k ${APPROX} 2, ` +
    'providing a confidence level of approximately 95.45%. Calculations follow EURAMET Calibration Guide No. 4.',
  'Machine Classification Basis:',
  'In accordance with ISO 7500-1:2018 (E), the machine class is assigned based on the maximum permissible limits ' +
    'as shown in the reference table below.',
  // Report D53:O58.
  'Class of range', 'Maximum permissible value (%)', 'Relative resolution (%)',
  'q', 'b', 'v', 'f0',
  '0.5', `${PLUS_MINUS}0.5`, `${PLUS_MINUS}0.5`, `${PLUS_MINUS}0.75`, `${PLUS_MINUS}0.05`, '0.25',
  '1', `${PLUS_MINUS}1`, `${PLUS_MINUS}1`, `${PLUS_MINUS}1.5`, `${PLUS_MINUS}0.1`, '0.50',
  '2', `${PLUS_MINUS}2`, `${PLUS_MINUS}2`, `${PLUS_MINUS}3`, `${PLUS_MINUS}0.2`, '1.00',
  '3', `${PLUS_MINUS}3`, `${PLUS_MINUS}3`, `${PLUS_MINUS}4.5`, `${PLUS_MINUS}0.3`, '1.50',
  // Report A60:M62.
  'Where ', 'q: Relative indication error', 'f0: Relative zero error',
  'b: Relative repeatability error', 'a: Relative resolution',
  'v: Relative reversibility error',
  // Report A64:Q68, as 50E prints it.
  'Reference Standards:',
  'Standard Name', 'Calibrated Range', 'Serial Number', 'Due Date', 'Traceability',
  'Thermo-Hygrometer', `-20 to 70 ${DEGREE}C`, 'SMART1704050462A', '04/12/2026', 'NIMT',
  'Standard Load Cell', `2${EN_DASH}20 kN`, '66841', '16/12/2026', 'NIMT',
  'Standard Load Cell', `10${EN_DASH}100 kN`, '66782', '16/12/2026', 'NIMT',
  ...FOOTER,
];

/** Report rows 79-81 as printed (Fₙ → Fn, the unit row in kN). */
const RESULTS_HEADER = [
  'Machine Indication, Fi', 'Reference Force from Standard, F', 'Coverage Factor, k', 'Expanded Uncertainty, U',
  'Fn', 'Run 1', 'Run 2', 'Run 3', 'Run 3', '(Decreasing)',
  'kN', 'kN', 'kN', 'kN', 'kN', 'C.F. 95.45%', '%',
];
/** Report rows 128-130 as printed. */
const CLASS_HEADER = [
  'Nominal Force', 'Relative Error', 'Relative Resolution', 'Class of Machine',
  'Fn', 'q (mean)', 'b', 'v',
  'kN', '%', '%', '%', '%', '-',
];

/** Point, Run 1, Run 2, Run 3, Run 3′, k, U — the EXCEL values at the owner's decimals. */
const RESULTS_ROWS: Record<DirectionName, string[][]> = {
  Tension: [
    ['0', '0.00', '0.00', '0.00', '-', '-', '-'],
    ['2', '2.00', '2.00', '2.00', '2.00', '2.00', '0.21'],
    ['5', '5.00', '5.00', '5.00', '5.00', '2.00', '0.26'],
    ['10', '10.00', '10.00', '10.00', '9.99', '2.00', '0.26'],
    ['15', '15.00', '15.00', '15.00', '14.99', '2.00', '0.26'],
    ['20', '20.00', '20.00', '20.00', '19.99', '2.00', '0.26'],
    ['25', '25.00', '25.00', '25.01', '24.99', '2.00', '0.26'],
    ['30', '29.99', '30.00', '30.01', '29.98', '2.00', '0.26'],
    ['40', '39.99', '40.00', '40.01', '39.98', '2.00', '0.26'],
    ['50', '49.99', '50.00', '50.01', '49.97', '2.00', '0.26'],
  ],
  Compression: [
    ['0', '0.00', '0.00', '0.00', '-', '-', '-'],
    ['2', '2.00', '2.00', '2.00', '2.00', '2.00', '0.59'],
    ['5', '5.00', '5.00', '5.00', '5.00', '2.00', '0.29'],
    ['10', '10.00', '10.00', '10.00', '9.99', '2.00', '0.29'],
    ['15', '15.00', '15.00', '15.00', '14.99', '2.00', '0.29'],
    ['20', '20.00', '20.00', '20.00', '19.99', '2.00', '0.29'],
    ['25', '25.00', '25.00', '25.01', '24.99', '2.00', '0.29'],
    ['30', '29.99', '30.00', '30.01', '29.98', '2.00', '0.29'],
    ['40', '39.99', '40.00', '40.01', '39.98', '2.00', '0.29'],
    ['50', '49.99', '50.00', '50.01', '49.97', '2.00', '0.29'],
  ],
};

/** Point, q̄, b, v, a, class — the EXCEL values at the owner's decimals. */
const CLASS_ROWS: Record<DirectionName, string[][]> = {
  Tension: [
    ['0', '-', '-', '-', '-', '-'],
    ['2', '-0.001', '0.040', '0.060', '0.0005', '0.5'],
    ['5', '0.199', '0.040', '0.060', '0.0002', '0.5'],
    ['10', '0.233', '0.080', '0.060', '0.0001', '0.5'],
    ['15', '0.355', '0.047', '0.060', '0.0001', '0.5'],
    ['20', '0.451', '0.038', '0.056', '0.0001', '0.5'],
    ['25', '0.545', '0.020', '0.060', '0.0000', '1'],
    ['30', '0.744', '0.017', '0.060', '0.0000', '1'],
    ['40', '0.950', '0.009', '0.061', '0.0000', '1'],
    ['50', '1.600', '0.001', '0.060', '0.0000', '2'],
  ],
  Compression: [
    ['0', '-', '-', '-', '-', '-'],
    ['2', '0.002', '0.040', '0.060', '0.0005', '0.5'],
    ['5', '0.201', '0.040', '0.060', '0.0002', '0.5'],
    ['10', '0.233', '0.080', '0.060', '0.0001', '0.5'],
    ['15', '0.356', '0.047', '0.060', '0.0001', '0.5'],
    ['20', '0.452', '0.038', '0.056', '0.0001', '0.5'],
    ['25', '0.544', '0.020', '0.060', '0.0000', '1'],
    ['30', '0.743', '0.021', '0.063', '0.0000', '1'],
    ['40', '0.950', '0.009', '0.060', '0.0000', '1'],
    ['50', '1.600', '0.001', '0.060', '0.0000', '2'],
  ],
};

// The 50H1 §B sentences (phase50h1ForceCertificateText.test.ts), as printed.
const RES = 'Machine Resolution, r:   0.01 N';
const LLV = `The Lower Limit of Verification = r ${TIMES} 100 = 0.001 kN for class 2`;
const FN_PRINTED = 'Fn = maximum force of the calibrated range = 50 kN.'; // Fₙ → Fn
const RESID = 'Residual force after unloading (mean of machine readings) = 0.02333 kN';
const F0 = `Relative zero error, f${SUB_0} = 0.0600 % (maximum permissible for class 1 = ${PLUS_MINUS}0.1 %)  ${ARROW}  Class 1`;
const REV_YES = `Reversibility error, v:  determined from the decreasing-force series (Run 3${PRIME}); values listed in the table above.`;
const REV_NO = `Reversibility error, v:  not determined ${EM_DASH} no decreasing-force series was performed.`;
const WORST = `Worst-case point class (q${MACRON}, b, v, a) = 2`;
const F0CLS = `Zero error class (f${SUB_0}) = 1`;
const OVERALL = (name: string) => `Overall class of the calibrated range (${name}) = 2`;
const REM = `Remark:  Points within 20${EN_DASH}100 % of the calibrated range are assessed for classification in accordance ` +
  'with ISO 7500-1; results below 20 % are reported as supplementary information.';

/** Report rows 74-106 (Tension) / 162-195 (Compression). */
const RESULTS_PAGE = (page: number, of: number, name: DirectionName) => [
  ...HEADER(page, of),
  '- Measurement Results -',
  RES,
  `Mode of Calibration:   ${name}`,
  LLV,
  ...RESULTS_HEADER,
  ...RESULTS_ROWS[name].flat(),
  FN_PRINTED,
  // A104 (Fᵢ → Fi), A105, A106.
  `Fi is the force indicated by the testing machine at each calibration point. F (Run 1${EN_DASH}3) are the reference ` +
    'forces measured by the standard load cell for the corresponding measurement series; ' +
    `Run 3${PRIME} ${DOWN_ARROW} is the decreasing-force series, reported where performed.`,
  'U is the expanded relative uncertainty of the reference force at each calibration point, using the coverage ' +
    'factor k listed for that point (confidence level approx. 95.45%).',
  "Where the calculated expanded uncertainty was smaller than the laboratory's accredited calibration and " +
    'measurement capability (CMC), the CMC value is reported instead.',
  ...FOOTER,
];

/** Report rows 127-159 (Tension) / 216-248 (Compression). */
const CLASS_PAGE = (page: number, of: number, name: DirectionName, end: boolean) => [
  ...HEADER(page, of),
  '- Machine Classification -',
  ...CLASS_HEADER,
  ...CLASS_ROWS[name].flat(),
  RESID,
  F0,
  REV_YES,
  WORST,
  F0CLS,
  OVERALL(name),
  REM,
  ...(end ? ['- End of Certificate -'] : []),
  ...FOOTER,
];

// ── 1. The golden record ────────────────────────────────────────────────────

describe('1. the golden Excel record, both directions', () => {
  it('6 pages; each page prints exactly the Excel Report text, changed only by the deliberate differences', async () => {
    const result = await render(goldenRecord(BOTH()));

    expect(result.pageCount).toBe(6);
    expect(result.missingData).toEqual([]);
    expect(pageTexts(1)).toEqual(PAGE_1(
      6,
      'Tension and Compression',
      'Tension: 2-50 kN; Compression: 2-50 kN',
      `${ENV('Tension', '25.2', '0.2')}; ${ENV('Compression', '25.5', '0.2')}`,
    ));
    expect(pageTexts(2)).toEqual(PAGE_2(6));
    expect(pageTexts(3)).toEqual(RESULTS_PAGE(3, 6, 'Tension'));
    expect(pageTexts(4)).toEqual(CLASS_PAGE(4, 6, 'Tension', false));
    expect(pageTexts(5)).toEqual(RESULTS_PAGE(5, 6, 'Compression'));
    expect(pageTexts(6)).toEqual(CLASS_PAGE(6, 6, 'Compression', true));
  });

  it('every text is drawn in Sarabun; the logo prints on every page, the two signatures on page 1', async () => {
    await render(goldenRecord(BOTH()));
    expect(hoisted.state.fonts.length).toBeGreaterThan(0);
    expect(new Set(hoisted.state.fonts)).toEqual(new Set(['Sarabun']));
    // One image per page (the logo) plus the reviewer's and approver's signatures on page 1.
    expect(hoisted.state.images).toEqual([0, 0, 0, 1, 2, 3, 4, 5]);
  });

  it('no printed text keeps a subscript n or i (they print as "n" / "i")', async () => {
    await render(goldenRecord(BOTH()));
    const all = hoisted.state.texts.map((t) => t.s).join('');
    expect(all).not.toContain(SUB_N);
    expect(all).not.toContain(ch(0x1d62));
  });
});

// ── 2. One direction, Run 3′ not done, a Draft ──────────────────────────────

describe('2. one direction, Run 3′ not done, a Draft preview', () => {
  it('Tension only: 4 pages, "Page 4 of 4", End of Certificate on page 4', async () => {
    const tension = committedDirection('Tension', { ticked: { COMP: false } });
    const result = await render(goldenRecord({ T: tension }));

    expect(result.pageCount).toBe(4);
    expect(pageTexts(1)).toEqual(PAGE_1(4, 'Tension', 'Tension: 2-50 kN', ENV('Tension', '25.2', '0.2')));
    expect(pageTexts(2)).toEqual(PAGE_2(4));
    expect(pageTexts(3)).toEqual(RESULTS_PAGE(3, 4, 'Tension'));
    expect(pageTexts(4)).toEqual(CLASS_PAGE(4, 4, 'Tension', true));
    expect(pageTexts(4)).toContain('Page 4 of 4');
  });

  it('Compression only: 4 pages, pages 1 and 2, then Compression', async () => {
    const compression = committedDirection('Compression', { ticked: { TENS: false } });
    const result = await render(goldenRecord({ C: compression }));

    expect(result.pageCount).toBe(4);
    expect(pageTexts(1)).toEqual(PAGE_1(4, 'Compression', 'Compression: 2-50 kN', ENV('Compression', '25.5', '0.2')));
    expect(pageTexts(2)).toEqual(PAGE_2(4));
    expect(pageTexts(3)).toEqual(RESULTS_PAGE(3, 4, 'Compression'));
    expect(pageTexts(4)).toEqual(CLASS_PAGE(4, 4, 'Compression', true));
  });

  it('Run 3′ not done: every Run 3′ cell and every v cell prints "-", and the reversibility sentence says so', async () => {
    const variation: Variation = { ticked: { REV: false }, leaveOut: [7, 8, 15, 16] };
    await render(goldenRecord({ T: committedDirection('Tension', variation), C: committedDirection('Compression', variation) }));

    for (const [page, name] of [[3, 'Tension'], [5, 'Compression']] as const) {
      const texts = pageTexts(page);
      const start = texts.indexOf('%') + 1; // after the results header's last cell
      const cells = texts.slice(start, start + 7 * RESULTS_ROWS[name].length);
      const rows = Array.from({ length: RESULTS_ROWS[name].length }, (_, i) => cells.slice(i * 7, i * 7 + 7));
      expect(rows.map((row) => row[0])).toEqual(RESULTS_ROWS[name].map((row) => row[0]));
      expect(rows.map((row) => row[4])).toEqual(RESULTS_ROWS[name].map(() => '-'));
    }
    for (const page of [4, 6]) {
      const texts = pageTexts(page);
      const start = texts.indexOf('-', CLASS_HEADER.length) + 1; // after the header's "-" cell
      const rows = Array.from({ length: 10 }, (_, i) => texts.slice(start + i * 6, start + i * 6 + 6));
      expect(rows.map((row) => row[3])).toEqual(Array(10).fill('-'));
      expect(texts).toContain(REV_NO);
      expect(texts).not.toContain(REV_YES);
    }
  });

  it('a Draft preview lists exactly Received Date and Issued Date as missing (owner ruling A, 2026-10-19)', async () => {
    const draft = goldenRecord(BOTH(), {
      status: 'draft',
      approvedAt: undefined,
      reviewerSignature: undefined,
      approverSignature: undefined,
    });
    (draft as any).contextSnapshot.job.receivedDate = '';
    const result = await render(draft);

    expect(result.missingData.map((m) => m.dataSource).sort()).toEqual(['record.approvedAt', 'record.contextSnapshot.job.receivedDate']);
    // Without Continue both print nothing; the unsigned signatures print nothing and are not missing.
    const page1 = pageTexts(1);
    expect(page1.slice(page1.indexOf('Received Date:'), page1.indexOf('Environmental Condition:'))).toEqual([
      'Received Date:', 'Calibration Date:', '11/09/2026', 'Issued Date:',
    ]);
    expect(page1.slice(page1.indexOf('Reviewed by:'), page1.indexOf(FOOTER[0]))).toEqual(['Reviewed by:', 'Approved by:']);
  });
});

// ── 3. Twenty calibration points ────────────────────────────────────────────

describe('3. a direction with 20 calibration points', () => {
  it('its results and classification still fit on their own pages: 6 pages, every point printed', async () => {
    const twenty = (name: DirectionName) => committedDirection(name, { rows: [...rowsOf(name), ...rowsOf(name)] });
    const result = await render(goldenRecord({ T: twenty('Tension'), C: twenty('Compression') }));

    expect(result.pageCount).toBe(6);
    const points = RESULTS_ROWS.Tension.map((row) => row[0]);
    for (const page of [3, 5]) {
      const texts = pageTexts(page);
      const start = texts.indexOf('%') + 1;
      const firstColumn = Array.from({ length: 20 }, (_, i) => texts[start + i * 7]);
      expect(firstColumn).toEqual([...points, ...points]);
      expect(texts).toContain(FN_PRINTED);
      expect(texts).toContain(`Page ${page} of 6`);
    }
    for (const page of [4, 6]) {
      const texts = pageTexts(page);
      const start = texts.indexOf('-', CLASS_HEADER.length) + 1;
      const firstColumn = Array.from({ length: 20 }, (_, i) => texts[start + i * 6]);
      expect(firstColumn).toEqual([...points, ...points]);
      expect(texts).toContain(`Page ${page} of 6`);
    }
  });
});

// ── 4. No text element clips ────────────────────────────────────────────────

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

  /** How many lines `text` takes in `el`, and how many its height holds (the renderer's rule, pdfTemplateRenderer :852-865). */
  function fit(pdf: any, el: PdfElement, text: string) {
    const fontSize = el.fontSize ?? 12;
    pdf.setFont('Sarabun', el.bold ? 'bold' : 'normal');
    pdf.setFontSize(fontSize);
    const lines = layoutTextToLines({ text, maxWidth: el.width ?? 150, pdf, fontSize });
    const lineHeight = computeSafeLineHeight({ fontSize, text });
    return { lines: lines.length, holds: Math.max(1, Math.floor((el.height ?? 0) / lineHeight)) };
  }

  it('every golden text fits its box, in both the fake and the real font', async () => {
    await render(goldenRecord(BOTH()));
    const drawn = drawnByElement();
    const pdf = await realSarabunPdf();
    const textElements = CERTIFICATE.pages!.flatMap((p) => p.elements).filter((el) => el.type === 'text');

    let checked = 0;
    for (const el of textElements) {
      const text = hoisted.state.resolved.get(el.id);
      if (text === undefined) continue; // End of Certificate on page 4 does not print with both directions
      // Fake font (what the renderer wrapped here): every line was drawn, nothing clipped.
      expect({ id: el.id, drawn: drawn.get(el.id) }).toEqual({ id: el.id, drawn: text });
      // Real Sarabun: the text wraps to no more lines than the box holds.
      const { lines, holds } = fit(pdf, el, text);
      expect({ id: el.id, text, lines: Math.min(lines, holds) }).toEqual({ id: el.id, text, lines });
      checked += 1;
    }
    // Every text element of the 6 pages printed something, except page 4's End of Certificate.
    expect(checked).toBe(textElements.length - 1);
  });

  it('the Remark box holds the longest remark: all three automatic remarks and a free remark', async () => {
    const pdf = await realSarabunPdf();
    const rem = CERTIFICATE.pages![3].elements.find((el) => el.id === 'fc-p4-rem')!;
    const longest =
      `Remark:  Points within 20${EN_DASH}100 % of the calibrated range are assessed for classification in accordance with ` +
      'ISO 7500-1; results below 20 % are reported as supplementary information. In accordance with ISO 7500-1 ' +
      'multi-range verification, the two 20 kN calibration points define the crossover between the low-capacity and ' +
      'high-capacity load cells. Measurement results at the 0.5, 1 kN points lie outside the laboratory\'s scope of ' +
      'accreditation and are therefore reported as non-accredited results. ' +
      'The machine was adjusted by the customer before calibration; readings were taken after a warm-up of 30 minutes.';
    const { lines, holds } = fit(pdf, rem, longest);
    expect(lines).toBeLessThanOrEqual(holds);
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

const allElements = (t: Omit<PdfTemplate, 'id'>) => t.pages!.flatMap((p) => p.elements);

describe('5. the template', () => {
  it.each([
    ['T / C', FORCE, 'T', 'C'],
    ['other ids, other order', ODD_IDS, 'TEN7', 'CMP9'],
  ] as const)('%s: name, scope, A4, 6 pages, the page rules and End of Certificate rule', (_name, rt, tension, compression) => {
    const t = buildForceCertificatePdfTemplate(rt);
    expect(t.name).toBe(FORCE_CERTIFICATE_TEMPLATE_NAME);
    expect(t.name).toBe('Force ISO 7500-1 Certificate');
    expect(t.scope).toBe('calibrationRecords');
    expect(t.pageSize).toBe('A4');
    expect(t.orientation).toBe('portrait');
    expect(t.pages!.map((p) => [p.pageNumber, p.pageSize, p.orientation])).toEqual(
      [1, 2, 3, 4, 5, 6].map((n) => [n, 'A4', 'portrait']),
    );
    expect(t.pages!.map((p) => p.directionRule)).toEqual([
      undefined,
      undefined,
      { directionId: tension, when: 'performed' },
      { directionId: tension, when: 'performed' },
      { directionId: compression, when: 'performed' },
      { directionId: compression, when: 'performed' },
    ]);
    const ruled = allElements(t).filter((el) => el.directionRule);
    expect(ruled.map((el) => [el.id, el.staticText, el.directionRule])).toEqual([
      ['fc-p4-end', '- End of Certificate -', { directionId: compression, when: 'notPerformed' }],
    ]);
    expect(t.elements).toEqual(t.pages![0].elements);
  });

  it('the tables: direction, recorder template, the 50H2A columns and header rows', () => {
    const t = buildForceCertificatePdfTemplate(ODD_IDS);
    const tables = allElements(t).filter((el) => el.type === 'record-table') as RecordTableElement[];
    expect(tables.map((el) => [el.id, el.directionId, el.recorderTemplateId, el.sections, el.columns])).toEqual([
      ['fc-p3-results', 'TEN7', 'otherTplId', ['M'], RESULTS_COLUMNS],
      ['fc-p4-classification', 'TEN7', 'otherTplId', ['M'], CLASS_COLUMNS],
      ['fc-p5-results', 'CMP9', 'otherTplId', ['M'], RESULTS_COLUMNS],
      ['fc-p6-classification', 'CMP9', 'otherTplId', ['M'], CLASS_COLUMNS],
    ]);
    expect(RESULTS_COLUMNS).toEqual(['M_PT', 'M_F1', 'M_F2', 'M_F3', 'M_F3R', 'M_K', 'M_REPU']);
    expect(CLASS_COLUMNS).toEqual(['M_PT', 'M_QM', 'M_B', 'M_V', 'M_A', 'M_CLS']);
    // The header rows exactly as PHASE_50H2A_PROMPT "The Excel headers this phase must be able to reproduce".
    expect(tables[0].headerRows).toEqual([
      { cells: [
        { text: 'Machine Indication, Fi' },
        { text: 'Reference Force from Standard, F', colSpan: 4 },
        { text: 'Coverage Factor, k', rowSpan: 2 },
        { text: 'Expanded Uncertainty, U', rowSpan: 2 },
      ] },
      { cells: [{ text: `F${SUB_N}` }, { text: 'Run 1' }, { text: 'Run 2' }, { text: 'Run 3' }, { text: 'Run 3\n(Decreasing)' }] },
      { cells: ['{DIR_UNIT}', '{DIR_UNIT}', '{DIR_UNIT}', '{DIR_UNIT}', '{DIR_UNIT}', 'C.F. 95.45%', '%'].map((text) => ({ text })) },
    ]);
    expect(tables[1].headerRows).toEqual([
      { cells: [
        { text: 'Nominal Force' },
        { text: 'Relative Error', colSpan: 3 },
        { text: 'Relative Resolution', rowSpan: 2 },
        { text: 'Class of Machine', rowSpan: 2 },
      ] },
      { cells: [{ text: `F${SUB_N}` }, { text: 'q (mean)' }, { text: 'b' }, { text: 'v' }] },
      { cells: ['{DIR_UNIT}', '%', '%', '%', '%', '-'].map((text) => ({ text })) },
    ]);
    expect(tables[2].headerRows).toEqual(tables[0].headerRows);
    expect(tables[3].headerRows).toEqual(tables[1].headerRows);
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

  it('element ids and page ids are unique', () => {
    const ids = allElements(CERTIFICATE).map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(CERTIFICATE.pages!.map((p) => p.id)).size).toBe(6);
  });

  it('every font is Sarabun: text elements, every record-table style, the standards table', () => {
    const els = allElements(CERTIFICATE);
    for (const el of els.filter((e) => e.type === 'text')) expect([el.id, el.font]).toEqual([el.id, 'Sarabun']);
    for (const el of els.filter((e) => e.type === 'record-table')) {
      expect([el.headerStyle?.font, el.cellStyle?.font, el.sectionHeaderStyle?.font]).toEqual(['Sarabun', 'Sarabun', 'Sarabun']);
    }
    const standards = els.filter((e) => e.type === 'standards-table');
    expect(standards.map((el) => el.font)).toEqual(['Sarabun']);
  });

  it('no checkbox, chart or treb-table (they still print Helvetica); only the listed element types', () => {
    const types = new Set(allElements(CERTIFICATE).map((el) => el.type));
    expect([...types].sort()).toEqual(['image', 'line', 'record-table', 'standards-table', 'text']);
  });

  it('the header logo, address, phone and website are read from Company settings, never typed in', () => {
    const els = allElements(CERTIFICATE);
    for (const key of ['company.logo', 'company.address', 'company.phone', 'company.website', 'page.counter']) {
      expect(els.filter((el) => el.dataSource?.key === key)).toHaveLength(6);
    }
    const typed = els.map((el) => el.staticText ?? '').join('\n');
    expect(typed).not.toContain('Buddhamonthon');
    expect(typed).not.toContain('024 8471');
    expect(typed).not.toContain('scsinstruments');
    expect(els.filter((el) => el.type === 'image').every((el) => el.dataSource?.key !== undefined && !el.imageUrl && !el.imagePath)).toBe(true);
  });

  it('a certificate-text element names its sentence; page 1 joins the directions, pages 3-6 name theirs', () => {
    const t = buildForceCertificatePdfTemplate(ODD_IDS);
    const sentences = allElements(t).filter((el) => el.certificateText).map((el) => [el.id, el.certificateText]);
    expect(sentences.slice(0, 3)).toEqual([
      ['fc-p1-mode', { blockId: 'MODE' }],
      ['fc-p1-range', { blockId: 'RANGE' }],
      ['fc-p1-environment', { blockId: 'ENV' }],
    ]);
    const perDirection = (p: number, dir: string) => [
      ...(p % 2 === 1 ? ['RES', 'LLV', 'FN'] : ['RESID', 'F0', 'REV', 'WORST', 'F0CLS', 'OVERALL', 'REM']),
    ].map((blockId) => [blockId, dir]);
    expect(sentences.slice(3).map(([, ct]: any) => [ct.blockId, ct.directionId])).toEqual([
      ...perDirection(3, 'TEN7'), ...perDirection(4, 'TEN7'), ...perDirection(5, 'CMP9'), ...perDirection(6, 'CMP9'),
    ]);
    for (const el of allElements(t).filter((e) => e.certificateText)) {
      expect(el.staticText).toBeUndefined();
      expect(el.dataSource).toBeUndefined();
    }
  });

  it('wrong directions throw', () => {
    const dir = (id: string, label: string) => ({ id, label, enabledBy: id });
    for (const directions of [undefined, [dir('T', 'Tension')], [dir('T', 'Tension'), dir('S', 'Shear')], [dir('T', 'Tension'), dir('T2', 'Tension')]]) {
      expect(() => buildForceCertificatePdfTemplate({ id: 'x', name: 'X', directions } as any))
        .toThrow(/exactly two directions, labelled "Tension" and "Compression"/);
    }
  });

  describe('read back through pdfTemplateService', () => {
    beforeEach(() => {
      store().clear();
      setDocSpy().mockClear();
    });

    it('createTemplate → getTemplate keeps every page, element, rule, header row and font', async () => {
      const built = buildForceCertificatePdfTemplate(ODD_IDS);
      const id = await pdfTemplateService.createTemplate(built);
      const read = (await pdfTemplateService.getTemplate(id))!;

      expect(read.name).toBe(FORCE_CERTIFICATE_TEMPLATE_NAME);
      expect(read.scope).toBe('calibrationRecords');
      expect(read.pages!.map((p) => p.directionRule)).toEqual(built.pages!.map((p) => p.directionRule));
      const readEls = allElements(read);
      const builtEls = allElements(built);
      expect(readEls.map((el) => el.id)).toEqual(builtEls.map((el) => el.id));
      for (const [i, el] of builtEls.entries()) {
        const back = readEls[i];
        expect([back.id, back.directionRule, back.directionId, back.recorderTemplateId, back.headerRows, back.certificateText, back.font])
          .toEqual([el.id, el.directionRule, el.directionId, el.recorderTemplateId, el.headerRows, el.certificateText, el.font]);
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

// ── 6. The run ─────────────────────────────────────────────────────────────

describe('6. createForceCertificatePdfTemplate (the run)', () => {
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
    name: FORCE.name,
    status: 'published',
    version: 1,
    directions: FORCE.directions,
    sections: TEMPLATE.sections,
    reportBlocks: TEMPLATE.reportBlocks,
  };
  const elementCount = allElements(CERTIFICATE).length;

  beforeEach(() => {
    store().clear();
    writes = [];
    seed(`recorderTemplates/${FORCE.id}`, REV2);
    seed('recorderTemplates/utm', { name: 'UTM', status: 'active', version: 1 });
    seed('pdf_templates/existing', { name: 'Calibration certificate', scope: 'calibrationRecords' });
  });

  it('report only by default: the ids, the pages with their element counts, and nothing written', async () => {
    const before = snapshot();
    const outcome = await createForceCertificatePdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: false });
    expect(outcome.kind).toBe('report');
    expect(outcome.lines).toEqual([
      'Recorder template: Force ISO 7500-1 Rev.2 (id force-iso-7500-1-rev2)',
      'Tension:           id T',
      'Compression:       id C',
      'PDF template:      Force ISO 7500-1 Certificate (scope calibrationRecords, A4 portrait)',
      'Pages:             6',
      `Elements:          ${elementCount}`,
      ...CERTIFICATE.pages!.map((p, i) => `  page ${i + 1}: ${p.elements.length} elements, ${[
        'always - customer, equipment and calibration details, Reviewed by / Approved by',
        'always - methodology, class table, reference standards',
        'only when Tension (T) was performed - measurement results (Tension)',
        'only when Tension (T) was performed - machine classification (Tension), End of Certificate only when Compression (C) was NOT performed',
        'only when Compression (C) was performed - measurement results (Compression)',
        'only when Compression (C) was performed - machine classification (Compression), End of Certificate',
      ][i]}`),
      'Report only - nothing written. Add --apply to write.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('--apply writes ONE document, to pdf_templates, and reports its id', async () => {
    const outcome = await createForceCertificatePdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    expect(outcome.kind).toBe('written');
    expect(writes).toHaveLength(1);
    expect(writes[0].collection).toBe('pdf_templates');
    expect(writes[0].data.name).toBe('Force ISO 7500-1 Certificate');
    expect(writes[0].data.pages).toHaveLength(6);
    expect(writes[0].data.pages[2].directionRule).toEqual({ directionId: 'T', when: 'performed' });
    expect(outcome.lines).toContain(`Written: pdf_templates/${writes[0].id}`);
    // The other documents are untouched.
    expect(store().get('pdf_templates/existing')!.data).toEqual({ name: 'Calibration certificate', scope: 'calibrationRecords' });
    expect(store().get(`recorderTemplates/${FORCE.id}`)!.data).toEqual(REV2);
  });

  it('a second --apply stops on the name it just wrote', async () => {
    await createForceCertificatePdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    const again = await createForceCertificatePdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    expect(again.kind).toBe('stopped');
    expect(again.lines.join('\n')).toContain('already exists');
    expect(writes).toHaveLength(1);
  });

  it.each([
    ['no recorder template has the name', 'Force', /0 match/],
    ['two recorder templates have the name', FORCE.name, /2 match/],
    ['the recorder template has one direction', 'UTM', /exactly two directions/],
  ])('stops, writes nothing: %s', async (name, given, message) => {
    if (name.startsWith('two')) seed('recorderTemplates/forceCopy', { ...REV2, status: 'draft', version: 0 });
    const before = snapshot();
    const outcome = await createForceCertificatePdfTemplate(adminDb(), { recorderTemplateName: given, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines.join('\n')).toMatch(message);
    expect(outcome.lines[outcome.lines.length - 1]).toBe('STOPPED - nothing written.');
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('stops, writes nothing: a sentence block or a table column is missing (the old 49I template)', async () => {
    const noRemark = (TEMPLATE.reportBlocks ?? []).filter((b) => b.id !== 'REM');
    const noK = TEMPLATE.sections.map((s) => ({ ...s, columns: s.columns.filter((c) => c.id !== 'K') }));
    seed(`recorderTemplates/${FORCE.id}`, { ...REV2, reportBlocks: noRemark, sections: noK });
    const before = snapshot();
    const outcome = await createForceCertificatePdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines).toEqual([
      "Recorder template 'Force ISO 7500-1 Rev.2' does not hold everything this certificate prints:",
      '  - text blocks missing: REM',
      '  - columns missing: M_K',
      'Use the recorder template "Force ISO 7500-1 Rev.2" (Phase 50H1).',
      'STOPPED - nothing written.',
    ]);
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('missingFromRecorderTemplate: Rev.2 holds everything; no blocks or sections = all of them', () => {
    expect(missingFromRecorderTemplate({ sections: TEMPLATE.sections, reportBlocks: TEMPLATE.reportBlocks })).toEqual({ blocks: [], columns: [] });
    expect(missingFromRecorderTemplate({})).toEqual({
      blocks: ['MODE', 'RANGE', 'ENV', 'RES', 'LLV', 'FN', 'RESID', 'F0', 'REV', 'WORST', 'F0CLS', 'OVERALL', 'REM'],
      columns: ['M_PT', 'M_F1', 'M_F2', 'M_F3', 'M_F3R', 'M_K', 'M_REPU', 'M_QM', 'M_B', 'M_V', 'M_A', 'M_CLS'],
    });
  });

  it('the stop for two matches lists what was found', async () => {
    seed('recorderTemplates/forceCopy', { ...REV2, status: 'draft', version: 0 });
    const outcome = await createForceCertificatePdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: false });
    const text = outcome.lines.join('\n');
    expect(text).toContain(FORCE.id);
    expect(text).toContain('forceCopy');
  });

  it('parses the documented command line; --apply is off unless given', () => {
    expect(parseArgs(['--recorder-template', 'Force ISO 7500-1 Rev.2'])).toEqual({ recorderTemplateName: 'Force ISO 7500-1 Rev.2', apply: false });
    expect(parseArgs(['--recorder-template', 'Force ISO 7500-1 Rev.2', '--apply'])).toEqual({ recorderTemplateName: 'Force ISO 7500-1 Rev.2', apply: true });
    expect(parseArgs([])).toHaveProperty('error');
    expect(parseArgs(['--recorder-template', '--apply'])).toHaveProperty('error');
  });
});
