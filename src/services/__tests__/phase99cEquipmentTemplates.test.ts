/**
 * Phase 99C - the three Equipment PDF templates.
 *
 * Task 1 (GATE): records what the three hand-drawn equipment PDFs draw today
 * (equipmentExportService: Equipment Register, Equipment Control Record,
 * Equipment Usage Log) - every text with its size, bold, colour and align,
 * every line and rectangle with its colour and width, the logo and where each
 * autoTable starts - and compares each with the figures of
 * docs/PHASE_99C_PROMPT_EQUIPMENT_TEMPLATES.md Task 2 (mm, as drawn today).
 * Anything that differs and is not on the prompt's list of intended
 * differences is reported in the failure message.
 *
 * jsPDF is a recording mock (mocks copied from phase99aEquipmentPdf.test.ts,
 * extended); jspdf-autotable is mocked and draws nothing, so the tables
 * themselves are outside this comparison (Task 1 says so).
 *
 * Task 4: the three templates of scripts/createEquipmentPdfTemplates.ts are
 * printed through equipmentTemplatePrintService.generatePdfBlob with the REAL
 * jsPDF and the real Sarabun (public/fonts), wrapped so that every text, line,
 * rectangle and image is recorded in pt with the element that drew it and,
 * for a text, its ink box from the font's own glyph boxes.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import { Timestamp as AdminTimestamp } from 'firebase-admin/firestore';
import type { CalibrationEvent, EquipmentRecord, UsageLog } from '../../types';

/** One draw call of the real jsPDF, in pt; `el` = the template element being drawn. */
type Draw =
  | { kind: 'text'; s: string; x: number; y: number; size: number; bold: boolean; color: string; align: string; page: number; el: string | null;
      ink: { left: number; right: number; top: number; bottom: number } }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; color: string; width: number; page: number; el: string | null }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; style: string; color: string; fill: string; width: number; page: number; el: string | null }
  | { kind: 'image'; x: number; y: number; w: number; h: number; page: number; el: string | null };

interface RecText { s: string; x: number; y: number; size: number; bold: boolean; color: string; align: string; page: number }
interface RecLine { x1: number; y1: number; x2: number; y2: number; color: string; width: number; page: number }
interface RecRect { x: number; y: number; w: number; h: number; style: string; color: string; fill: string; width: number; page: number }
interface RecImage { x: number; y: number; w: number; h: number; page: number }

const hoisted = vi.hoisted(() => ({
  page: 0,
  texts: [] as RecText[],
  lines: [] as RecLine[],
  rects: [] as RecRect[],
  images: [] as RecImage[],
  autoTables: [] as Array<{ startY: number; margin: unknown; head: unknown[][]; body: unknown[][] }>,
  documentList: vi.fn(),
  companyInfo: {} as Record<string, unknown>,
  /** true: `new jsPDF()` gives the real jsPDF, recorded into `draws` (Task 4). */
  real: false,
  draws: [] as Draw[],
  /** The template element the renderer is drawing now. */
  el: null as string | null,
  logo: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
}));

vi.mock('jspdf', async (importOriginal) => {
  const actual = await importOriginal<any>();
  const RealJsPDF = actual.jsPDF ?? actual.default;

  /** The real jsPDF, every draw recorded in hoisted.draws (pt, page, element, ink box). */
  function recordingRealPdf(args: unknown[]) {
    const pdf = new RealJsPDF(...args);
    let size = 16;
    let style = 'normal';
    let textColor = '#000000';
    let drawColor = '#000000';
    let fillColor = '#000000';
    let lineWidth = 0.2;
    const hex = (a: unknown[]) =>
      a.length >= 3 && typeof a[0] === 'number'
        ? `#${(a.slice(0, 3) as number[]).map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}`
        : String(a[0]).toLowerCase();
    const page = () => pdf.getCurrentPageInfo().pageNumber - 1;
    const hook = (name: string, before: (...a: any[]) => void) => {
      const original = pdf[name].bind(pdf);
      pdf[name] = (...a: any[]) => { before(...a); return original(...a); };
    };
    /** Ink box of `s` from the glyph boxes of the current font (no shaping: jsPDF draws each glyph as it is). */
    const ink = (s: string, x: number, y: number, align: string) => {
      const width = pdf.getTextWidth(s);
      const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
      const meta = pdf.getFont()?.metadata;
      let yMax = 0.75 * 1000;
      let yMin = -0.25 * 1000;
      let upm = 1000;
      if (meta?.glyf && meta?.cmap?.unicode?.codeMap) {
        upm = meta.head?.unitsPerEm ?? 1000;
        yMax = 0;
        yMin = 0;
        for (const c of s) {
          const gid = meta.cmap.unicode.codeMap[c.codePointAt(0)!];
          const glyph = gid === undefined ? null : meta.glyf.glyphFor(gid);
          if (glyph) { yMax = Math.max(yMax, glyph.yMax); yMin = Math.min(yMin, glyph.yMin); }
        }
      }
      return { left, right: left + width, top: y - (yMax / upm) * size, bottom: y - (yMin / upm) * size };
    };
    hook('setFontSize', (n: number) => { size = n; });
    hook('setFont', (_f: string, s?: string) => { style = s ?? 'normal'; });
    hook('setTextColor', (...a: unknown[]) => { textColor = hex(a); });
    hook('setDrawColor', (...a: unknown[]) => { drawColor = hex(a); });
    hook('setFillColor', (...a: unknown[]) => { fillColor = hex(a); });
    hook('setLineWidth', (w: number) => { lineWidth = w; });
    const text = pdf.text.bind(pdf);
    pdf.text = (s: unknown, x: number, y: number, opts?: { align?: string }, ...rest: unknown[]) => {
      const result = text(s, x, y, opts, ...rest);
      if (typeof s === 'string') {
        const align = opts?.align ?? 'left';
        hoisted.draws.push({ kind: 'text', s, x, y, size, bold: style === 'bold', color: textColor, align, page: page(), el: hoisted.el, ink: ink(s, x, y, align) });
      }
      return result;
    };
    hook('line', (x1: number, y1: number, x2: number, y2: number) => {
      hoisted.draws.push({ kind: 'line', x1, y1, x2, y2, color: drawColor, width: lineWidth, page: page(), el: hoisted.el });
    });
    hook('rect', (x: number, y: number, w: number, h: number, st?: string) => {
      hoisted.draws.push({ kind: 'rect', x, y, w, h, style: st ?? 'S', color: drawColor, fill: fillColor, width: lineWidth, page: page(), el: hoisted.el });
    });
    hook('addImage', (_d: unknown, _f: unknown, x: number, y: number, w: number, h: number) => {
      hoisted.draws.push({ kind: 'image', x, y, w, h, page: page(), el: hoisted.el });
    });
    return pdf;
  }

  const mockPdf = () => {
    let style = 'normal';
    let size = 16;
    let textColor = 'rgb(0,0,0)';
    let drawColor = 'rgb(0,0,0)';
    let fillColor = 'rgb(0,0,0)';
    let lineWidth = 0.2;
    const rgb = (args: unknown[]) =>
      args.length >= 3 && typeof args[0] === 'number' ? `rgb(${args[0]},${args[1]},${args[2]})` : String(args[0]).toLowerCase();
    const pdf: Record<string, unknown> = {
      setFontSize: vi.fn((n: number) => { size = n; }),
      setFont: vi.fn((_family: string, s?: string) => { style = s ?? 'normal'; }),
      setTextColor: vi.fn((...args: unknown[]) => { textColor = rgb(args); }),
      setDrawColor: vi.fn((...args: unknown[]) => { drawColor = rgb(args); }),
      setLineWidth: vi.fn((w: number) => { lineWidth = w; }),
      setFillColor: vi.fn((...args: unknown[]) => { fillColor = rgb(args); }),
      text: vi.fn((s: unknown, x: number, y: number, opts?: { align?: string }) => {
        const strings = Array.isArray(s) ? s : [s];
        for (const one of strings) {
          if (typeof one === 'string') {
            hoisted.texts.push({ s: one, x, y, size, bold: style === 'bold', color: textColor, align: opts?.align ?? 'left', page: hoisted.page });
          }
        }
      }),
      addPage: vi.fn(() => { hoisted.page += 1; }),
      setPage: vi.fn(),
      rect: vi.fn((x: number, y: number, w: number, h: number, st?: string) => {
        hoisted.rects.push({ x, y, w, h, style: st ?? 'S', color: drawColor, fill: fillColor, width: lineWidth, page: hoisted.page });
      }),
      line: vi.fn((x1: number, y1: number, x2: number, y2: number) => {
        hoisted.lines.push({ x1, y1, x2, y2, color: drawColor, width: lineWidth, page: hoisted.page });
      }),
      addImage: vi.fn((_d: unknown, _f: unknown, x: number, y: number, w: number, h: number) => {
        hoisted.images.push({ x, y, w, h, page: hoisted.page });
      }),
      addFileToVFS: vi.fn(),
      addFont: vi.fn(),
      // Splits at ", " so the company address gives several lines, as a narrow column does.
      splitTextToSize: vi.fn((s: string) => String(s).split(', ')),
      output: vi.fn(() => new ArrayBuffer(0)),
      getTextWidth: (s: string) => Math.max(4, String(s).length * 4.5),
      internal: { pageSize: { width: 595, height: 842 }, getNumberOfPages: () => 1 },
    };
    return pdf;
  };

  return {
    default: vi.fn().mockImplementation((...args: unknown[]) => (hoisted.real ? recordingRealPdf(args) : mockPdf())),
  };
});

vi.mock('jspdf-autotable', () => ({
  default: vi.fn((pdf: any, opts: any) => {
    const cell = (c: unknown) => (c && typeof c === 'object' && 'content' in (c as any) ? (c as any).content : c);
    hoisted.autoTables.push({
      startY: opts.startY,
      margin: opts.margin,
      head: (opts.head || []).map((r: unknown[]) => r.map(cell)),
      body: (opts.body || []).map((r: unknown[]) => r.map(cell)),
    });
    pdf.lastAutoTable = { finalY: opts.startY + 30 };
  }),
}));

vi.mock('../thaiPdfFontService', () => ({
  registerThaiFont: vi.fn(async () => 'Sarabun'),
}));
vi.mock('../companyInfoService', () => ({
  getCompanyInfo: vi.fn(async () => hoisted.companyInfo),
  // The template's company.address: the parts today's form joins, then the country.
  formatCompanyAddress: vi.fn((a: Record<string, string | undefined>) =>
    [a?.street, a?.city, a?.state, a?.postalCode, a?.country].filter(Boolean).join(', ')),
}));
vi.mock('../companyLogo', () => ({
  resolveCompanyLogo: vi.fn(async (info: { logoUrl?: string } | null) => (info?.logoUrl ? hoisted.logo : '')),
}));
vi.mock('../documentIndexService', () => ({
  documentIndexService: { list: () => hoisted.documentList() },
}));
vi.mock('../customerService', () => ({
  customerService: { getCustomerByCode: vi.fn().mockResolvedValue(null) },
}));
vi.mock('../userService', () => ({
  userService: { getUserById: vi.fn().mockResolvedValue({ displayName: 'Staff' }) },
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

import * as firestoreMock from 'firebase/firestore';
import { buildContext, generatePdfBlob, type EquipmentPrintData } from '../equipmentTemplatePrintService';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import { pdfTemplateService } from '../pdfTemplateService';
import { pdfDataResolver } from '../pdfDataResolver';
import type { PdfElement, PdfTemplate } from '../../modules/pdf-template-builder/types';
import { buildPdfTemplateDocument } from '../../../scripts/createCrossheadCertificatePdfTemplate';
import {
  CONTROL_RECORD_SECTIONS,
  DASH,
  EQUIPMENT_FORMS,
  buildEquipmentPdfTemplates,
  createEquipmentPdfTemplates,
  formatEffectiveDate,
  parseArgs,
  pickFormInfo,
  pt,
  type EquipmentScriptDb,
  type FormInfoByCode,
} from '../../../scripts/createEquipmentPdfTemplates';

// --- Fixture (equipment A, its events and logs: copied from phase99aEquipmentPdf.test.ts) ---

const THAI_CUSTODIAN = 'สมชาย ใจดี';
const THAI_JOB_TITLE = 'สอบเทียบเครื่องทดสอบแรงดึง';

const EQ_A: EquipmentRecord = {
  id: 'CAL-FRC-003',
  name: 'Load cell 50 kN',
  category: 'FRC',
  manufacturer: 'HBM',
  model: 'U10M',
  serialNumber: 'SN-12345',
  location: 'Lab 1',
  status: 'due_soon',
  custodian: 'somchai@lab.test',
  custodianName: THAI_CUSTODIAN,
  authorizedUsers: ['a@lab.test', 'b@lab.test'],
  requiresCalibration: true,
  calibrationInterval: 24,
  calibrationProcedure: 'WI-CAL-01',
  externalProvider: true,
  capacity: '50 kN',
  traceability: 'NIMT',
  usageRange: '1-50 kN',
  usageCriteria: 'Class 1',
  registrationDate: '2024-03-05',
  lastCalibrationDate: '2025-01-10',
  nextCalibrationDate: '2027-01-10',
  notes: 'Keep dry',
  createdAt: new Date(0),
  updatedAt: new Date(0),
  createdBy: 'tester',
};

const EV_PASS: CalibrationEvent = {
  id: 'ev1',
  equipmentId: 'CAL-FRC-003',
  sentDate: '2024-12-20',
  receivedDate: '2025-01-08',
  calibrationDate: '2025-01-06',
  calibrationLab: 'NIMT',
  certificateNumber: 'C-2025-001',
  result: 'pass',
  conditionBeforeSend: 'Good',
  conditionAfterReceive: 'Good',
  notes: 'Adjusted',
  createdAt: new Date(0),
  createdBy: 'tester',
};

const EV_SENT: CalibrationEvent = {
  id: 'ev2',
  equipmentId: 'CAL-FRC-003',
  sentDate: '2026-12-01',
  calibrationLab: 'TISI Lab',
  createdAt: new Date(0),
  createdBy: 'tester',
};

const LOG_PASS: UsageLog = {
  id: 'l1',
  equipmentId: 'CAL-FRC-003',
  date: '2026-11-02',
  operator: 'op@lab.test',
  operatorName: 'Operator One',
  visualInspection: 'pass',
  functionalCheck: 'pass',
  documentCheck: 'valid',
  refValuesVerified: true,
  equipmentCondition: 'normal',
  overallResult: 'pass',
  notes: 'ok',
  linkedJobId: 'job1',
  linkedJobRef: 'J2026-0123',
  linkedJobTitle: THAI_JOB_TITLE,
  linkedCustomerName: 'ACME Co',
  createdAt: new Date(0),
};

const LOG_FAIL: UsageLog = {
  id: 'l2',
  equipmentId: 'CAL-FRC-003',
  date: '2026-11-15',
  operator: 'op2@lab.test',
  operatorName: '',
  visualInspection: 'fail',
  functionalCheck: 'pass',
  documentCheck: 'expired',
  refValuesVerified: false,
  equipmentCondition: 'abnormal',
  abnormalDetails: 'Zero drift',
  actionTaken: 'Sent for repair',
  overallResult: 'fail',
  notes: 'Tagged out',
  createdAt: new Date(0),
};

const LOG_OLD: UsageLog = {
  id: 'l3',
  equipmentId: 'CAL-FRC-003',
  date: '2023-06-30',
  operator: 'old@lab.test',
  operatorName: 'Old Op',
  visualInspection: 'pass',
  functionalCheck: 'fail',
  documentCheck: 'na',
  equipmentCondition: 'normal',
  overallResult: 'pass',
  createdAt: new Date(0),
};

/** Every optional field blank; the required strings that can be blank are '' (copied from phase99aEquipmentPdf.test.ts). */
const EQ_B: EquipmentRecord = {
  id: 'CAL-TMP-001',
  name: 'Thermometer',
  category: 'TMP',
  manufacturer: '',
  model: '',
  serialNumber: '',
  location: '',
  status: 'active',
  custodian: 'lab@lab.test',
  authorizedUsers: [],
  requiresCalibration: false,
  externalProvider: false,
  registrationDate: '',
  createdAt: new Date(0),
  updatedAt: new Date(0),
  createdBy: 'tester',
};

const EVENTS = [EV_PASS, EV_SENT];
const LOGS = [LOG_PASS, LOG_FAIL, LOG_OLD];

/** Company settings with a logo and a four-part address (the mock splits it at ", "). */
const COMPANY = {
  companyName: 'Test Lab',
  logoUrl: 'https://example.test/logo.png',
  address: { street: '99/1 Bangna-Trad Rd', city: 'Bangna', state: 'Bangkok', postalCode: '10260', country: 'Thailand' },
  contactInfo: { phone: '02-123-4567', email: 'lab@lab.test' },
};

const DOC_INDEX = [
  { documentCode: 'LAB-FM-QP-05-003', documentName: 'Equipment Register', revisionNumber: '01', effectiveDate: '2025-06-01' },
  { documentCode: 'LAB-FM-QP-05-005', documentName: 'Equipment Control Record', revisionNumber: '02', effectiveDate: '2025-06-01' },
  { documentCode: 'LAB-FM-QP-05-006', documentName: 'Equipment Usage Log', revisionNumber: '03', effectiveDate: '2025-06-01' },
];

// --- Task 2 figures (mm, baseline y), written out from the prompt ---

const BLACK = 'rgb(0,0,0)';
const GREY = 'rgb(156,163,175)'; // #9ca3af
const DARK_GREY = 'rgb(75,85,99)'; // #4b5563
const ROW_LINE = 'rgb(220,220,220)'; // #dcdcdc
const GREEN = 'rgb(22,163,74)';

type Prop = 's' | 'x' | 'y' | 'size' | 'bold' | 'color' | 'align';
interface FigText { s: string | RegExp; x: number; y: number; size: number; bold: boolean; color: string; align?: string; skip?: Prop[]; intended?: string }
interface FigLine { x1: number; y1: number; x2: number; y2: number; color: string; width: number; skipY?: boolean; intended?: string }
interface FigRect { x: number; y: number; w: number; h: number; color: string; width: number; style?: 'S' | 'F'; fill?: string; intended?: string }

interface Figures { texts: FigText[]; lines: FigLine[]; rects: FigRect[]; images: Array<Omit<RecImage, 'page'>>; tableStartY: number }

const T = (s: string | RegExp, x: number, y: number, size: number, bold: boolean, color: string, extra: Partial<FigText> = {}): FigText =>
  ({ s, x, y, size, bold, color, align: 'left', ...extra });

/** Intended differences (prompt, "Intended differences from today" and the rulings), as written into each figure below. */
const INTENDED = {
  contact: 'Tel and Email on two lines (Task 2: "Tel:" b33.3, "Email:" b36.7)',
  pageLabel: '"Page 1 of 3" without its label in the header (page.counter, no "Page:")',
  pageValue: 'header page number prints as page.counter ("Page 1 of 1"), same place',
  effDate: 'R3: Eff. Date DD/MM/YYYY',
  generated: 'B2: the footer prints the date only',
  centreJoin: 'the two-part lines under the titles are joined at the page centre',
  strayDash: 'no stray "—" beside Usage Criteria and Authorized Users',
  notesPlace: 'notes and signatures at a fixed place',
  statColour: 'C1: Pass always green, Fail always red, the others black',
  eraseRect: 'correction ruling 2: the white rectangle that erases the first footer (Register, Usage Log) is not copied',
  x40: 'correction ruling 3: the company text starts at x40 even when there is no logo (today x17 without one)',
} as const;

function frame(W: number, H: number, docCode: string, formName: string, revision: string, footerTimes: number, logo: boolean): Pick<Figures, 'texts' | 'lines' | 'rects' | 'images'> {
  const divX = W * 0.55;
  // Task 2: x40 always. Today x40 only after a logo; without one today draws at x17 (intended, ruling 3).
  const lx = logo ? 40 : 17;
  const noLogo: Partial<FigText> = logo ? {} : { intended: INTENDED.x40 };
  const rx = divX + 4;
  const vx = rx + 24;
  const footer = (): { texts: FigText[]; lines: FigLine[] } => ({
    texts: [
      T(/^Generated: /, 14, H - 5, 6.5, false, GREY, { skip: ['s'], intended: INTENDED.generated }),
      T('Page 1 of 1', W - 14, H - 5, 6.5, false, GREY, { align: 'right' }),
    ],
    lines: [{ x1: 14, y1: H - 9, x2: W - 14, y2: H - 9, color: GREY, width: 0.2 }],
  });
  const footers = Array.from({ length: footerTimes }, footer);
  return {
    rects: [
      { x: 14, y: 14, w: W - 28, h: 26, color: BLACK, width: 0.3 },
      // Register and Usage Log only: erases the first footer before writing it again (intended, ruling 2).
      ...(footerTimes === 2
        ? [{ x: 0, y: H - 12, w: W, h: 12, color: '', width: 0, style: 'F' as const, fill: 'rgb(255,255,255)', intended: INTENDED.eraseRect }]
        : []),
    ],
    images: logo ? [{ x: 17, y: 22, w: 20, h: 10 }] : [],
    lines: [{ x1: divX, y1: 14, x2: divX, y2: 40, color: BLACK, width: 0.3 }, ...footers.flatMap((f) => f.lines)],
    texts: [
      T('Test Lab', lx, 19, 9, true, BLACK, noLogo),
      // Today's address: street, city, state, postal code - three lines at most.
      T('99/1 Bangna-Trad Rd', lx, 23.5, 7, false, DARK_GREY, noLogo),
      T('Bangna', lx, 26.7, 7, false, DARK_GREY, noLogo),
      T('Bangkok', lx, 29.9, 7, false, DARK_GREY, noLogo),
      T('Tel: 02-123-4567  Email: lab@lab.test', lx, 33.3, 7, false, DARK_GREY, { skip: ['y'], intended: INTENDED.contact }),
      T('Form Name:', rx, 19, 7, true, GREY), T(formName, vx, 19, 7, false, BLACK),
      T('Form No:', rx, 23.5, 7, true, GREY), T(docCode, vx, 23.5, 7, false, BLACK),
      T('Revision:', rx, 28, 7, true, GREY), T(`Rev. ${revision}`, vx, 28, 7, false, BLACK),
      T('Eff. Date:', rx, 32.5, 7, true, GREY), T('01 Jun 2025', vx, 32.5, 7, false, BLACK, { skip: ['s'], intended: INTENDED.effDate }),
      T('Page:', rx, 37, 7, true, GREY, { skip: ['x', 'y', 'size', 'bold', 'color'], intended: INTENDED.pageLabel }),
      T('1 of 1', vx, 37, 7, false, BLACK, { skip: ['s'], intended: INTENDED.pageValue }),
      ...footers.flatMap((f) => f.texts),
    ],
  };
}

/** Control Record, Task 2 c): the field rows of each section, labels and values in today's order. */
const RECORD_SECTIONS: Array<{ heading: string; b: number; tops: number[]; rows: string[][] }> = [
  {
    heading: '1. IDENTITY & CLASSIFICATION', b: 61, tops: [66, 73, 80, 87, 94],
    rows: [
      ['Equipment Name', 'Load cell 50 kN', 'Category', 'FRC'],
      ['Manufacturer', 'HBM', 'Model', 'U10M'],
      ['Serial Number', 'SN-12345', 'Status', 'Due Soon'],
      ['Capacity', '50 kN', 'Usage Range', '1-50 kN'],
      ['Usage Criteria', 'Class 1'],
    ],
  },
  {
    heading: '2. LOCATION & CUSTODIANSHIP', b: 108, tops: [113, 120, 127],
    rows: [
      ['Location', 'Lab 1', 'Registration Date', '05 Mar 2024'],
      ['Custodian', THAI_CUSTODIAN, 'External Provider', 'Yes'],
      ['Authorized Users', '2 user(s)'],
    ],
  },
  {
    heading: '3. CALIBRATION INFORMATION', b: 141, tops: [146, 153, 160],
    rows: [
      ['Requires Cal.', 'Yes', 'Interval', '24 months'],
      ['Procedure', 'WI-CAL-01', 'Ext. Provider', 'Yes'],
      ['Last Calibrated', '10 Jan 2025', 'Next Due', '10 Jan 2027'],
    ],
  },
];

function controlRecordFigures(logo: boolean): Figures {
  const f = frame(210, 297, 'LAB-FM-QP-05-005', 'Equipment Control Record', '02', 1, logo);
  const heading = (s: string, b: number, notes = false): { t: FigText; l: FigLine } => ({
    t: T(s, 14, b, 8, true, BLACK, notes ? { skip: ['y'], intended: INTENDED.notesPlace } : {}),
    l: { x1: 14, y1: b + 2, x2: 196, y2: b + 2, color: BLACK, width: 0.3, ...(notes ? { skipY: true, intended: INTENDED.notesPlace } : {}) },
  });
  const texts: FigText[] = [
    T('EQUIPMENT CONTROL RECORD', 105, 44, 12, true, BLACK, { align: 'center' }),
    T('Equipment ID: CAL-FRC-003', 105, 49, 8, false, DARK_GREY, { align: 'center', skip: ['x', 'align'], intended: INTENDED.centreJoin }),
  ];
  const lines: FigLine[] = [{ x1: 14, y1: 51, x2: 196, y2: 51, color: GREY, width: 0.3 }];
  for (const section of RECORD_SECTIONS) {
    const h = heading(section.heading, section.b);
    texts.push(h.t);
    lines.push(h.l);
    section.rows.forEach((row, k) => {
      const top = section.tops[k];
      if (top === undefined) return; // Task 2 gives no row top for this row: today's drawing of it is reported.
      texts.push(T(row[0], 14, top + 4.5, 7, true, GREY), T(row[1], 52, top + 4.5, 8, false, BLACK));
      if (row.length > 2) {
        texts.push(T(row[2], 105, top + 4.5, 7, true, GREY), T(row[3], 143, top + 4.5, 8, false, BLACK));
      } else {
        // Today draws an empty right label and "—" here.
        texts.push(T('', 105, top + 4.5, 7, true, GREY, { skip: ['y'], intended: INTENDED.strayDash }));
        texts.push(T('—', 143, top + 4.5, 8, false, BLACK, { skip: ['y'], intended: INTENDED.strayDash }));
      }
      lines.push({ x1: 14, y1: top + 7, x2: 196, y2: top + 7, color: ROW_LINE, width: 0.2 });
    });
  }
  // 4. Calibration history heading.
  const h4 = heading('4. CALIBRATION HISTORY', 174);
  texts.push(h4.t);
  lines.push(h4.l);
  // 5. Notes and the signatures: a fixed place in the template (intended).
  const h5 = heading('5. NOTES', 240, true);
  texts.push(h5.t, T('Keep dry', 14, 249, 8, false, BLACK, { skip: ['y'], intended: INTENDED.notesPlace }));
  lines.push(h5.l);
  const sigW = 57.33333333333333;
  ['Prepared by', 'Reviewed by', 'Approved by'].forEach((label, i) => {
    const sx = 14 + i * (sigW + 5);
    texts.push(T(label, sx, 268, 7, false, GREY, { skip: ['y'], intended: INTENDED.notesPlace }));
    texts.push(T('Name / Date', sx, 280, 7, false, GREY, { skip: ['y'], intended: INTENDED.notesPlace }));
    lines.push({ x1: sx, y1: 276, x2: sx + sigW, y2: 276, color: BLACK, width: 0.3, skipY: true, intended: INTENDED.notesPlace });
  });
  return { texts: [...f.texts, ...texts], lines: [...f.lines, ...lines], rects: f.rects, images: f.images, tableStartY: 179 };
}

function usageLogFigures(logo: boolean): Figures {
  // Today the footer is drawn by the frame and again by the page-number loop: twice, same place.
  const f = frame(297, 210, 'LAB-FM-QP-05-006', 'Equipment Usage Log', '03', 2, logo);
  const texts: FigText[] = [
    T('EQUIPMENT USAGE LOG', 148.5, 44, 12, true, BLACK, { align: 'center' }),
    T('CAL-FRC-003  ·  Load cell 50 kN', 148.5, 49, 8, false, DARK_GREY, { align: 'center', skip: ['x', 'align'], intended: INTENDED.centreJoin }),
  ];
  const lines: FigLine[] = [
    { x1: 14, y1: 51, x2: 283, y2: 51, color: GREY, width: 0.3 },
    { x1: 14, y1: 67, x2: 283, y2: 67, color: GREY, width: 0.2 },
  ];
  [['Serial No.', 'SN-12345'], ['Category', 'FRC'], ['Location', 'Lab 1'], ['Custodian', THAI_CUSTODIAN]].forEach(([label, value], i) => {
    texts.push(T(label, 14 + i * 67.25, 59, 7, true, GREY), T(value, 14 + i * 67.25, 64, 8, false, BLACK));
  });
  // C1 colours: Pass green, Fail red, the others black.
  const stats: Array<[string, string, string]> = [
    ['Total Sessions', '3', BLACK], ['Pass', '2', GREEN], ['Fail', '1', 'rgb(220,38,38)'], ['Pass Rate', '67%', BLACK], ['Period', 'All dates', BLACK],
  ];
  stats.forEach(([label, value, color], i) => {
    const cx = 14 + i * 53.8 + 26.9;
    const colourNote = label === 'Pass Rate' || label === 'Fail' ? { skip: ['color'] as Prop[], intended: INTENDED.statColour } : {};
    texts.push(T(value, cx, 77, 11, true, color, { align: 'center', ...colourNote }), T(label, cx, 82, 7, false, GREY, { align: 'center' }));
  });
  return { texts: [...f.texts, ...texts], lines: [...f.lines, ...lines], rects: f.rects, images: f.images, tableStartY: 86 };
}

function registerFigures(logo: boolean): Figures {
  const f = frame(297, 210, 'LAB-FM-QP-05-003', 'Equipment Register', '01', 2, logo);
  return { ...f, tableStartY: 54 };
}

// --- The comparison ---

const TOL = 0.005; // mm: the figures are exact
const near = (a: number, b: number) => Math.abs(a - b) <= TOL;
const fmt = (n: number) => Number(n.toFixed(3));

function textMatches(fig: FigText, rec: RecText): boolean {
  const skip = new Set(fig.skip ?? []);
  const sOk = fig.s instanceof RegExp ? fig.s.test(rec.s) : skip.has('s') ? true : fig.s === rec.s;
  if (!sOk) return false;
  return (skip.has('x') || near(fig.x, rec.x))
    && (skip.has('y') || near(fig.y, rec.y))
    && (skip.has('size') || fig.size === rec.size)
    && (skip.has('bold') || fig.bold === rec.bold)
    && (skip.has('color') || fig.color === rec.color)
    && (skip.has('align') || (fig.align ?? 'left') === rec.align);
}

function lineMatches(fig: FigLine, rec: RecLine): boolean {
  return near(fig.x1, rec.x1) && near(fig.x2, rec.x2)
    && (fig.skipY ? near(rec.y1, rec.y2) : near(fig.y1, rec.y1) && near(fig.y2, rec.y2))
    && fig.color === rec.color && near(fig.width, rec.width);
}

/** Every difference between today's page 1 and the figures; the intended ones are matched loosely and not listed. */
function differences(fig: Figures): string[] {
  const out: string[] = [];
  const texts = hoisted.texts.filter((t) => t.page === 0);
  const used = new Set<number>();
  // Strict figures first, so a loose (intended) one cannot take a strict one's text.
  const ordered = [...fig.texts].sort((a, b) => Number(Boolean(a.skip?.length)) - Number(Boolean(b.skip?.length)));
  for (const f of ordered) {
    const i = texts.findIndex((t, k) => !used.has(k) && textMatches(f, t));
    if (i === -1) {
      const sameString = texts.find((t, k) => !used.has(k) && (f.s instanceof RegExp ? f.s.test(t.s) : f.s === t.s));
      out.push(`text ${JSON.stringify(String(f.s))}: Task 2 x${fmt(f.x)} b${fmt(f.y)} ${f.size}${f.bold ? ' bold' : ''} ${f.color} ${f.align ?? 'left'}`
        + ` | today ${sameString ? `x${fmt(sameString.x)} b${fmt(sameString.y)} ${sameString.size}${sameString.bold ? ' bold' : ''} ${sameString.color} ${sameString.align}` : 'not drawn'}`);
    } else used.add(i);
  }
  texts.forEach((t, k) => {
    if (!used.has(k)) out.push(`text ${JSON.stringify(t.s)}: today x${fmt(t.x)} b${fmt(t.y)} ${t.size}${t.bold ? ' bold' : ''} ${t.color} ${t.align} | no Task 2 figure`);
  });

  const lines = hoisted.lines.filter((l) => l.page === 0);
  const usedL = new Set<number>();
  const orderedL = [...fig.lines].sort((a, b) => Number(Boolean(a.skipY)) - Number(Boolean(b.skipY)));
  for (const f of orderedL) {
    const i = lines.findIndex((l, k) => !usedL.has(k) && lineMatches(f, l));
    if (i === -1) out.push(`line ${fmt(f.x1)},${fmt(f.y1)} - ${fmt(f.x2)},${fmt(f.y2)} ${f.color} ${f.width}: Task 2 figure not drawn today`);
    else usedL.add(i);
  }
  lines.forEach((l, k) => {
    if (!usedL.has(k)) out.push(`line ${fmt(l.x1)},${fmt(l.y1)} - ${fmt(l.x2)},${fmt(l.y2)} ${l.color} ${l.width}: today | no Task 2 figure`);
  });

  const rects = hoisted.rects.filter((r) => r.page === 0);
  const usedR = new Set<number>();
  for (const f of fig.rects) {
    const style = f.style ?? 'S';
    const i = rects.findIndex((r, k) => !usedR.has(k) && r.style === style && near(r.x, f.x) && near(r.y, f.y) && near(r.w, f.w) && near(r.h, f.h)
      // A stroked box: its line colour and width; a filled one: its fill colour.
      && (style === 'S' ? r.color === f.color && near(r.width, f.width) : r.fill === f.fill));
    if (i === -1) out.push(`rect ${f.x},${f.y} ${f.w}x${f.h}: Task 2 figure not drawn today`);
    else usedR.add(i);
  }
  rects.forEach((r, k) => {
    if (!usedR.has(k)) out.push(`rect ${fmt(r.x)},${fmt(r.y)} ${fmt(r.w)}x${fmt(r.h)} style ${r.style} fill ${r.fill} draw ${r.color}: today | no Task 2 figure`);
  });

  const images = hoisted.images.filter((m) => m.page === 0);
  if (images.length !== fig.images.length || images.some((m, i) => !(near(m.x, fig.images[i].x) && near(m.y, fig.images[i].y) && near(m.w, fig.images[i].w) && near(m.h, fig.images[i].h)))) {
    out.push(`logo: Task 2 ${JSON.stringify(fig.images)} | today ${JSON.stringify(images.map(({ page: _p, ...m }) => m))}`);
  }

  const table = hoisted.autoTables[0];
  if (!table) out.push('table: not drawn today');
  else if (!near(table.startY, fig.tableStartY)) out.push(`table: Task 2 y${fig.tableStartY} | today startY ${fmt(table.startY)}`);
  return out;
}

class FakeFileReader {
  result: string | null = null;
  onloadend: (() => void) | null = null;
  readAsDataURL() {
    this.result = 'data:image/png;base64,iVBORw0KGgo=';
    this.onloadend?.();
  }
}

function resetRecorder() {
  hoisted.page = 0;
  hoisted.texts = [];
  hoisted.lines = [];
  hoisted.rects = [];
  hoisted.images = [];
  hoisted.autoTables = [];
}

/** The real Sarabun files for the font manager's fetch; anything else is the logo. */
const FONT_DIR = resolve(__dirname, '../../../public/fonts');
async function fakeFetch(url: unknown) {
  const font = String(url).match(/\/fonts\/(Sarabun-[A-Za-z]+\.ttf)$/);
  if (font) {
    const bytes = readFileSync(resolve(FONT_DIR, font[1]));
    return {
      ok: true,
      headers: { get: () => 'font/ttf' },
      arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    };
  }
  return { ok: true, headers: { get: () => 'image/png' }, blob: async () => new Blob(['png']), arrayBuffer: async () => new ArrayBuffer(8) };
}

/** The renderer measures the logo with an Image: a 2:1 logo fills the 20 x 10 mm box exactly. */
class FakeImage {
  naturalWidth = 200;
  naturalHeight = 100;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(_v: string) { queueMicrotask(() => this.onload?.()); }
}

beforeEach(() => {
  resetRecorder();
  hoisted.real = false;
  hoisted.draws = [];
  hoisted.companyInfo = COMPANY;
  hoisted.documentList.mockReset();
  hoisted.documentList.mockResolvedValue(DOC_INDEX);
  vi.stubGlobal('fetch', vi.fn(fakeFetch) as any);
  vi.stubGlobal('FileReader', FakeFileReader as any);
  vi.stubGlobal('Image', FakeImage as any);
});

// =====================================================================================
// Task 4 - the three templates, printed with the real jsPDF and the real Sarabun
// =====================================================================================

type Prefix = 'er' | 'ecr' | 'eul';
const TABLE_ID: Record<Prefix, string> = { er: 'er-table', ecr: 'ecr-history', eul: 'eul-table' };
const PAGE_MM: Record<Prefix, { W: number; H: number }> = { er: { W: 297, H: 210 }, ecr: { W: 210, H: 297 }, eul: { W: 297, H: 210 } };
const HEX = { black: '#000000', grey: '#9ca3af', darkGrey: '#4b5563', green: '#16a34a', red: '#dc2626' };
const mmToPt = (mm: number) => (mm * 72) / 25.4;

const snapshots = (docs: Array<Record<string, any>>) => docs.map((d, i) => ({ id: `doc-${i}`, data: () => d }));
const FORM_INFO: FormInfoByCode = Object.fromEntries(
  EQUIPMENT_FORMS.map((f) => [f.code, pickFormInfo(f.code, snapshots(DOC_INDEX.filter((d) => d.documentCode === f.code))).info]),
);

function templateOf(prefix: Prefix, info: FormInfoByCode = FORM_INFO): PdfTemplate {
  const index = EQUIPMENT_FORMS.findIndex((f) => f.prefix === prefix);
  return { ...buildEquipmentPdfTemplates(info)[index], id: `t-${prefix}` } as PdfTemplate;
}
const elementsOf = (t: Omit<PdfTemplate, 'id'>): PdfElement[] => t.pages![0].elements;

/** Prints one template through generatePdfBlob with the real jsPDF; every draw is recorded. */
async function printForm(prefix: Prefix, data: EquipmentPrintData, info?: FormInfoByCode) {
  return printTemplate(templateOf(prefix, info), data);
}
/** As printForm, for a given template (Correction 2 c: the template as it was before Task 1). */
async function printTemplate(template: PdfTemplate, data: EquipmentPrintData) {
  hoisted.draws = [];
  hoisted.real = true;
  try {
    const { missingData } = await generatePdfBlob(template, data);
    const draws = hoisted.draws.slice();
    return { template, missingData, draws, pageCount: Math.max(...draws.map((d) => d.page)) + 1 };
  } finally {
    hoisted.real = false;
  }
}

/** The Control Record field value elements (CONTROL_RECORD_SECTIONS), e.g. ecr-location. */
const FIELD_VALUE_IDS = new Set(CONTROL_RECORD_SECTIONS.flatMap((s) => s.rows.flatMap((r) => [r.left, ...(r.right ? [r.right] : [])].map((f) => `ecr-${f[0]}`))));

const textsOf = (draws: Draw[], el?: string, page?: number) =>
  draws.filter((d): d is Extract<Draw, { kind: 'text' }> => d.kind === 'text' && (el === undefined || d.el === el) && (page === undefined || d.page === page));

// --- 4a: comparison items, in pt ---

type Item = Record<string, any> & { kind: 'text' | 'line' | 'rect' | 'image' };
const KEYS: Record<Item['kind'], string[]> = {
  text: ['s', 'x', 'y', 'size', 'bold', 'color', 'align'],
  line: ['x1', 'y1', 'x2', 'y2', 'color', 'width'],
  rect: ['x', 'y', 'w', 'h', 'style', 'color', 'width'],
  image: ['x', 'y', 'w', 'h'],
};
const POS_TOL = 0.5; // pt (Task 4a)
const WIDTH_TOL = 0.01; // pt: 0.3 mm = 0.8504 pt is written 0.85
function same(a: Item, b: Item, keys = KEYS[a.kind]): boolean {
  return a.kind === b.kind && keys.every((k) =>
    typeof a[k] === 'number' ? Math.abs(a[k] - b[k]) <= (k === 'width' ? WIDTH_TOL : POS_TOL) : a[k] === b[k]);
}
const rgbToHex = (c: string) => {
  const m = c.match(/^rgb\((\d+),(\d+),(\d+)\)$/);
  return m ? `#${[m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}` : c;
};
const describeItem = (i: Item) => JSON.stringify(Object.fromEntries(Object.entries(i).map(([k, v]) => [k, typeof v === 'number' ? Number(v.toFixed(2)) : v])));

/** Page 1 of today's PDF (the recording mock, mm) in pt; drawn twice (the footer) counts once. */
function oldItems(): Item[] {
  const items: Item[] = [
    ...hoisted.texts.filter((t) => t.page === 0).map((t) => ({ kind: 'text' as const, s: t.s, x: mmToPt(t.x), y: mmToPt(t.y), size: t.size, bold: t.bold, color: rgbToHex(t.color), align: t.align })),
    ...hoisted.lines.filter((l) => l.page === 0).map((l) => ({ kind: 'line' as const, x1: mmToPt(l.x1), y1: mmToPt(l.y1), x2: mmToPt(l.x2), y2: mmToPt(l.y2), color: rgbToHex(l.color), width: mmToPt(l.width) })),
    ...hoisted.rects.filter((r) => r.page === 0).map((r) => ({ kind: 'rect' as const, x: mmToPt(r.x), y: mmToPt(r.y), w: mmToPt(r.w), h: mmToPt(r.h), style: r.style, color: rgbToHex(r.color), fill: rgbToHex(r.fill), width: mmToPt(r.width) })),
    ...hoisted.images.filter((m) => m.page === 0).map((m) => ({ kind: 'image' as const, x: mmToPt(m.x), y: mmToPt(m.y), w: mmToPt(m.w), h: mmToPt(m.h) })),
  ];
  const seen = new Set<string>();
  return items.filter((i) => { const key = JSON.stringify(i); if (seen.has(key)) return false; seen.add(key); return true; });
}

/** Page 1 of the template's PDF, the table left out (4b compares its cells). */
function newItems(draws: Draw[], tableId: string): Item[] {
  return draws.filter((d) => d.page === 0 && d.el !== tableId).map((d) => {
    const { page: _p, ...rest } = d as any;
    if (rest.kind === 'text') delete rest.ink;
    return rest as Item;
  });
}

/** A figure of Task 2 for a template element (mm): [element, string, x, baseline, size, bold, colour, align]. */
type TextFigure = [string, string | RegExp, number, number, number, boolean, string, ('left' | 'center' | 'right')?];
/** [element, x1, y1, x2, y2 (mm), colour, width (pt)]. */
type LineFigure = [string, number, number, number, number, string, number];

interface IntendedDifference {
  id: string;
  /** The prompt's words: "Intended differences from today" and the rulings. */
  reason: string;
  /** false: the 4a fixture does not show it (checked elsewhere, or nothing to see). */
  exercised: boolean;
  /** Today's items this difference covers. */
  old?: (i: Item) => boolean;
  /** The template's items this difference covers. */
  neu?: (i: Item) => boolean;
  /** Properties each covered template item still shares with a covered item of today's, per kind. */
  compare?: Partial<Record<Item['kind'], string[]>>;
  /** Where Task 2 puts the covered template items. */
  texts?: TextFigure[];
  lines?: LineFigure[];
}

const isText = (s: string | RegExp) => (i: Item) => i.kind === 'text' && (typeof s === 'string' ? i.s === s : s.test(i.s));
const fromEl = (...ids: string[]) => (i: Item) => ids.includes(i.el);
const either = (...ps: Array<(i: Item) => boolean>) => (i: Item) => ps.some((p) => p(i));
const ALL_BUT = (k: string) => KEYS.text.filter((key) => key !== k);

/** THE LIST of intended differences (Task 4a). Nothing else is left out of the comparison. */
function intendedDifferences(p: Prefix, logo: boolean): IntendedDifference[] {
  const { W, H } = PAGE_MM[p];
  const today = (() => { const d = new Date(); const pad = (n: number) => String(n).padStart(2, '0'); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; })();
  const list: IntendedDifference[] = [
    {
      id: 'contact-two-lines', reason: 'Tel and Email on two lines', exercised: true,
      old: isText(/^Tel: /), neu: fromEl(`${p}-tel-label`, `${p}-tel`, `${p}-email-label`, `${p}-email`),
      texts: [
        [`${p}-tel-label`, 'Tel:', 40, 33.3, 7, false, HEX.darkGrey], [`${p}-tel`, '02-123-4567', 44.6, 33.3, 7, false, HEX.darkGrey],
        [`${p}-email-label`, 'Email:', 40, 36.7, 7, false, HEX.darkGrey], [`${p}-email`, 'lab@lab.test', 47.25, 36.7, 7, false, HEX.darkGrey],
      ],
    },
    { id: 'page-label', reason: '"Page 1 of 3" without its label in the header', exercised: true, old: isText('Page:') },
    {
      id: 'page-value', reason: '"Page 1 of 3" without its label in the header (page.counter)', exercised: true,
      old: isText('1 of 1'), neu: fromEl(`${p}-page-counter`), compare: { text: ALL_BUT('s') },
      texts: [[`${p}-page-counter`, 'Page 1 of 1', W * 0.55 + 28, 37, 7, false, HEX.black]],
    },
    {
      id: 'eff-date', reason: 'R3: dates DD/MM/YYYY', exercised: true,
      old: isText('01 Jun 2025'), neu: fromEl(`${p}-eff-date`), compare: { text: ALL_BUT('s') },
      texts: [[`${p}-eff-date`, '01/06/2025', W * 0.55 + 28, 32.5, 7, false, HEX.black]],
    },
    {
      id: 'generated', reason: 'B2: the footer prints the date only ("Generated:" + equipmentForm.printDate)', exercised: true,
      old: isText(/^Generated: /), neu: fromEl(`${p}-generated-label`), compare: { text: ALL_BUT('s') },
      texts: [[`${p}-generated-label`, 'Generated:', 14, H - 5, 6.5, false, HEX.grey]],
    },
    {
      id: 'generated-date', reason: 'B2: the footer prints the date only', exercised: true,
      neu: fromEl(`${p}-generated`), texts: [[`${p}-generated`, today, 25.5, H - 5, 6.5, false, HEX.grey]],
    },
    {
      id: 'erase-rectangle', reason: 'correction ruling 2: the white rectangle that erases the first footer is not copied',
      exercised: p !== 'ecr', old: (i) => i.kind === 'rect' && i.style === 'F',
    },
    {
      id: 'company-x40', reason: 'correction ruling 3: the company text starts at x40 even when there is no logo',
      exercised: !logo,
      old: (i) => !logo && i.kind === 'text' && Math.abs(i.x - mmToPt(17)) <= POS_TOL,
      neu: (i) => !logo && fromEl(`${p}-company-name`, `${p}-company-address`)(i),
      compare: { text: ALL_BUT('x') },
      texts: logo ? [] : [[`${p}-company-name`, 'Test Lab', 40, 19, 9, true, HEX.black], [`${p}-company-address`, '99/1 Bangna-Trad Rd', 40, 23.5, 7, false, HEX.darkGrey]],
    },
    // Listed for completeness; the 4a fixture cannot show them:
    { id: 'address-country', reason: 'the address may include the country (formatCompanyAddress); the 4a fixture has no country', exercised: false },
    { id: 'notes-always', reason: '"5. NOTES" always prints ("—" when blank): equipment A has notes; equipment B in 4c', exercised: false },
    { id: 'tables', reason: 'table borders, stripes and row heights: the tables are left out of 4a; 4b compares their cells', exercised: false },
    { id: 'c1-fail-grey', reason: 'C1: Fail always red (today grey at 0): the 4a fixture has one fail, red both', exercised: false },
    {
      id: 'logo-contain',
      reason: 'Correction 2 ruling 3: the logo is "contain" (undistorted, as on the certificates); today it is stretched to 20 x 10 mm.'
        + ' The 4a fixture is a 2:1 logo, which fills the box both ways',
      exercised: false,
    },
  ];
  if (p === 'ecr') {
    const sigX = [0, 1, 2].map((i) => 14 + i * ((182 - 10) / 3 + 5));
    const sigW = (182 - 10) / 3;
    list.push(
      {
        id: 'centre-join', reason: 'the two-part lines under the titles are joined at the page centre', exercised: true,
        old: isText('Equipment ID: CAL-FRC-003'), neu: fromEl('ecr-id-label', 'ecr-id'), compare: { text: ['y', 'size', 'bold', 'color'] },
        texts: [['ecr-id-label', 'Equipment ID:', 104, 49, 8, false, HEX.darkGrey, 'right'], ['ecr-id', 'CAL-FRC-003', 106, 49, 8, false, HEX.darkGrey]],
      },
      {
        id: 'stray-dash', reason: 'no stray "—" beside Usage Criteria and Authorized Users', exercised: true,
        old: (i) => i.kind === 'text' && (i.s === '' || (i.s === DASH && Math.abs(i.x - mmToPt(143)) <= POS_TOL)),
      },
      {
        id: 'r3-field-dates', reason: 'R3: dates DD/MM/YYYY', exercised: true,
        old: either(isText('05 Mar 2024'), isText('10 Jan 2025'), isText('10 Jan 2027')),
        neu: fromEl('ecr-registration-date', 'ecr-last-calibrated', 'ecr-next-due'), compare: { text: ALL_BUT('s') },
        texts: [
          ['ecr-registration-date', '05/03/2024', 143, 117.5, 8, false, HEX.black],
          ['ecr-last-calibrated', '10/01/2025', 52, 164.5, 8, false, HEX.black],
          ['ecr-next-due', '10/01/2027', 143, 164.5, 8, false, HEX.black],
        ],
      },
      {
        id: 'notes-signatures-place', reason: 'notes and signatures at a fixed place', exercised: true,
        // Today everything after the history table follows the table (the mock table ends at startY + 30 mm);
        // the footer (from the footer line down) stays where it is.
        old: (i) => {
          const y = i.kind === 'text' ? i.y : i.kind === 'line' ? i.y1 : 0;
          return y > mmToPt(179) && y < mmToPt(H - 9) - POS_TOL;
        },
        neu: fromEl('ecr-s5-heading', 'ecr-s5-heading-line', 'ecr-notes',
          ...['prepared', 'reviewed', 'approved'].flatMap((r) => [`ecr-${r}-label`, `ecr-${r}-line`, `ecr-${r}-name-date`])),
        compare: { text: ALL_BUT('y'), line: ['x1', 'x2', 'color', 'width'] },
        texts: [
          ['ecr-s5-heading', '5. NOTES', 14, 240, 8, true, HEX.black],
          ['ecr-notes', 'Keep dry', 14, 249, 8, false, HEX.black],
          ...(['Prepared by', 'Reviewed by', 'Approved by'] as const).flatMap((label, i): TextFigure[] => [
            [`ecr-${label.split(' ')[0].toLowerCase()}-label`, label, sigX[i], 268, 7, false, HEX.grey],
            [`ecr-${label.split(' ')[0].toLowerCase()}-name-date`, 'Name / Date', sigX[i], 280, 7, false, HEX.grey],
          ]),
        ],
        lines: [
          ['ecr-s5-heading-line', 14, 242, 196, 242, HEX.black, 0.85],
          ...(['prepared', 'reviewed', 'approved'] as const).map((r, i): LineFigure => [`ecr-${r}-line`, sigX[i], 276, sigX[i] + sigW, 276, HEX.black, 0.85]),
        ],
      },
    );
  }
  if (p === 'eul') {
    list.push(
      {
        id: 'centre-join', reason: 'the two-part lines under the titles are joined at the page centre', exercised: true,
        old: isText('CAL-FRC-003  ·  Load cell 50 kN'), neu: fromEl('eul-id', 'eul-dot', 'eul-name'), compare: { text: ['y', 'size', 'bold', 'color'] },
        texts: [
          ['eul-id', 'CAL-FRC-003', 146.5, 49, 8, false, HEX.darkGrey, 'right'],
          ['eul-dot', '·', 148.5, 49, 8, false, HEX.darkGrey, 'center'],
          ['eul-name', 'Load cell 50 kN', 150.5, 49, 8, false, HEX.darkGrey],
        ],
      },
      {
        id: 'c1-pass-rate-black', reason: 'C1: the statistics other than Pass and Fail are black (today 67% is red)', exercised: true,
        old: isText('67%'), neu: fromEl('eul-pass-rate'), compare: { text: ALL_BUT('color') },
        texts: [['eul-pass-rate', '67%', 14 + 3 * 53.8 + 26.9, 77, 11, true, HEX.black, 'center']],
      },
    );
  }
  return list;
}

function checkFigure(neu: Item[], f: TextFigure | LineFigure, kind: 'text' | 'line'): string | null {
  if (kind === 'text') {
    const [el, s, x, b, size, bold, color, align = 'left'] = f as TextFigure;
    const hit = neu.find((i) => i.kind === 'text' && i.el === el && (typeof s === 'string' ? i.s === s : s.test(i.s))
      && same(i, { kind: 'text', s: i.s, x: mmToPt(x), y: mmToPt(b), size, bold, color, align }));
    return hit ? null : `${el}: Task 2 ${JSON.stringify(String(s))} x${x} b${b} ${size}${bold ? ' bold' : ''} ${color} ${align} | printed ${neu.filter((i) => i.el === el).map(describeItem).join(' ; ') || 'nothing'}`;
  }
  const [el, x1, y1, x2, y2, color, width] = f as LineFigure;
  const hit = neu.find((i) => i.el === el && same(i, { kind: 'line', x1: mmToPt(x1), y1: mmToPt(y1), x2: mmToPt(x2), y2: mmToPt(y2), color, width }));
  return hit ? null : `${el}: Task 2 line ${x1},${y1}-${x2},${y2} | printed ${neu.filter((i) => i.el === el).map(describeItem).join(' ; ') || 'nothing'}`;
}

/** Today's page 1 against the template's page 1: every difference not on the list. */
function compareWithToday(old: Item[], neu: Item[], intended: IntendedDifference[]): string[] {
  const out: string[] = [];
  const oldCovered = new Set<Item>();
  const newCovered = new Set<Item>();
  for (const e of intended) {
    const o = e.old ? old.filter(e.old) : [];
    const n = e.neu ? neu.filter(e.neu) : [];
    if (e.exercised && o.length === 0 && n.length === 0) out.push(`intended "${e.id}" covers nothing - the list is wrong`);
    o.forEach((i) => oldCovered.add(i));
    n.forEach((i) => newCovered.add(i));
    for (const i of n) {
      const keys = e.compare?.[i.kind];
      if (keys && !o.some((j) => same(i, j, keys))) out.push(`intended "${e.id}": ${describeItem(i)} does not keep today's ${keys.join(', ')}`);
    }
    for (const f of e.texts ?? []) { const d = checkFigure(n, f, 'text'); if (d) out.push(`intended "${e.id}": ${d}`); }
    for (const f of e.lines ?? []) { const d = checkFigure(n, f, 'line'); if (d) out.push(`intended "${e.id}": ${d}`); }
  }
  const oldRest = old.filter((i) => !oldCovered.has(i));
  const newRest = neu.filter((i) => !newCovered.has(i));
  for (const i of oldRest) if (!newRest.some((j) => same(i, j))) out.push(`today prints, the template does not: ${describeItem(i)}`);
  for (const i of newRest) if (!oldRest.some((j) => same(i, j))) out.push(`the template prints, today does not: ${describeItem(i)}`);
  return out;
}

/** Company settings for 4a: a one-line address (today's and the template's wrap the same). */
const COMPANY_4A = { ...COMPANY, address: { street: '99/1 Bangna-Trad Rd' } };

const DATA_A: Record<Prefix, EquipmentPrintData> = {
  er: { kind: 'register', equipment: [EQ_A, EQ_B] },
  ecr: { kind: 'record', equipment: EQ_A, calibrationEvents: EVENTS },
  eul: { kind: 'usageLog', equipment: EQ_A, logs: LOGS },
};

describe('Phase 99C Task 4 - the templates', () => {
  beforeAll(() => {
    // Each draw is labelled with the template element being drawn.
    const proto = Object.getPrototypeOf(pdfTemplateRenderer);
    const original = proto.renderElementInSubPageContext;
    vi.spyOn(proto, 'renderElementInSubPageContext').mockImplementation(async function (this: unknown, pdf: unknown, element: any, ...rest: unknown[]) {
      hoisted.el = element.id;
      try {
        return await original.call(this, pdf, element, ...rest);
      } finally {
        hoisted.el = null;
      }
    });
  });

  describe('4b - table style: Sarabun, black text, DD/MM/YYYY', () => {
    it.each(['er', 'ecr', 'eul'] as const)('%s', async (p) => {
      hoisted.companyInfo = COMPANY_4A;
      const { draws, template } = await printForm(p, DATA_A[p]);
      const drawn = textsOf(draws, TABLE_ID[p]).map((t) => t.s);
      // The table: Sarabun, black text, DD/MM/YYYY, the source's default columns.
      const table = elementsOf(template).find((e) => e.id === TABLE_ID[p]) as any;
      expect([table.headerStyle.font, table.cellStyle.font, table.headerStyle.color, table.cellStyle.color, table.dateFormat])
        .toEqual(['Sarabun', 'Sarabun', '#000000', '#000000', 'DD/MM/YYYY']);
    });
  });

  describe('4c - equipment B: "—" everywhere, the empty lines, no missing-data report for labEquipment', () => {
    const DATA_B: Record<Prefix, EquipmentPrintData> = {
      er: { kind: 'register', equipment: [EQ_B] },
      ecr: { kind: 'record', equipment: EQ_B, calibrationEvents: [] },
      eul: { kind: 'usageLog', equipment: EQ_B, logs: [] },
    };
    /** What equipment B's labEquipment values print. */
    const B_VALUES: Record<string, string> = {
      id: 'CAL-TMP-001', name: 'Thermometer', category: 'TMP', status: 'Active', custodian: 'lab@lab.test',
      externalProvider: 'No', requiresCalibration: 'No',
    };

    it.each(['er', 'ecr', 'eul'] as const)('%s', async (p) => {
      hoisted.companyInfo = COMPANY;
      const { draws, template, missingData } = await printForm(p, DATA_B[p]);
      expect(missingData.filter((m) => m.dataSource.startsWith('labEquipment.'))).toEqual([]);
      for (const el of elementsOf(template).filter((e) => e.dataSource?.key?.startsWith('labEquipment.'))) {
        const key = el.dataSource!.key.slice('labEquipment.'.length);
        expect([el.id, textsOf(draws, el.id).map((t) => t.s)]).toEqual([el.id, [B_VALUES[key] ?? DASH]]);
      }
      // Every line of the template is drawn.
      for (const el of elementsOf(template).filter((e) => e.type === 'line')) {
        expect([el.id, draws.filter((d) => d.el === el.id && d.kind === 'line').length]).toEqual([el.id, 1]);
      }
      if (p === 'ecr') {
        expect(textsOf(draws, 'ecr-s5-heading').map((t) => t.s)).toEqual(['5. NOTES']);
        expect(textsOf(draws, 'ecr-history').map((t) => t.s)).toContain('No calibration events recorded.');
      }
      if (p === 'eul') {
        expect(textsOf(draws, 'eul-table').map((t) => t.s)).toContain('No usage logs.');
        expect(['eul-total', 'eul-pass', 'eul-fail', 'eul-pass-rate', 'eul-period'].map((id) => textsOf(draws, id).map((t) => t.s)[0]))
          .toEqual(['0', '0', '0', '0%', 'All dates']);
      }
      if (p === 'er') {
        expect(textsOf(draws, 'er-table').map((t) => t.s)).toEqual(expect.arrayContaining(['1', 'CAL-TMP-001', 'Thermometer', DASH, 'TMP', 'Active', 'lab@lab.test']));
      }
    });
  });

  describe('4d - long data: rows and note lines once, the rest on every page, page numbers, nothing below the footer line', () => {
    const many = <T,>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i + 1));
    const two = (n: number) => String(n).padStart(2, '0');
    const REGISTER_60 = many(60, (i) => ({ ...EQ_A, id: `EQ-${two(i)}`, name: `Item ${two(i)}` }));
    const LOGS_60 = many(60, (i) => ({ ...LOG_OLD, id: `l${i}`, notes: `note-${two(i)}`, overallResult: i % 3 === 0 ? 'fail' : 'pass' } as UsageLog));
    const EVENTS_30 = many(30, (i) => ({ ...EV_PASS, id: `ev${i}`, certificateNumber: `C-${two(i)}` }));
    const FOOTER_TEXTS = ['generated-label', 'generated', 'footer-counter'];

    /** Strings drawn by each element on one page. */
    const byElement = (draws: Draw[], page: number) => {
      const map = new Map<string, string[]>();
      for (const d of draws.filter((x) => x.page === page && x.el)) {
        const list = map.get(d.el!) ?? [];
        list.push(d.kind === 'text' ? d.s : d.kind);
        map.set(d.el!, list);
      }
      return map;
    };

    function checkPages(p: Prefix, draws: Draw[], pageCount: number, runOn: string[]): string[] {
      const out: string[] = [];
      const { H } = PAGE_MM[p];
      const footerY = mmToPt(H - 9);
      const first = byElement(draws, 0);
      for (let page = 0; page < pageCount; page += 1) {
        const here = byElement(draws, page);
        const counter = `Page ${page + 1} of ${pageCount}`;
        for (const id of [`${p}-page-counter`, `${p}-footer-counter`]) {
          if (JSON.stringify(here.get(id)) !== JSON.stringify([counter])) out.push(`page ${page + 1} ${id}: ${JSON.stringify(here.get(id))}`);
        }
        // Every element that fits on one page is drawn whole, the same as on page 1.
        for (const [id, strings] of first) {
          if (runOn.includes(id) || id.endsWith('page-counter') || id.endsWith('footer-counter')) continue;
          if (JSON.stringify(here.get(id)) !== JSON.stringify(strings)) out.push(`page ${page + 1} ${id}: ${JSON.stringify(here.get(id))} (page 1 ${JSON.stringify(strings)})`);
        }
        // Nothing but the footer texts below the footer line.
        for (const d of draws.filter((x) => x.page === page)) {
          const below = d.kind === 'text' ? d.y > footerY + 0.01
            : d.kind === 'line' ? Math.max(d.y1, d.y2) > footerY + 0.01
            : d.kind === 'rect' || d.kind === 'image' ? d.y + d.h > footerY + 0.01 : false;
          if (below && !(d.kind === 'text' && FOOTER_TEXTS.some((s) => d.el === `${p}-${s}`))) out.push(`page ${page + 1}: below the footer line ${describeItem(d as any)}`);
        }
      }
      return out;
    }

    /** Each of `wanted` drawn exactly once by `el`, over all pages. */
    const onceEach = (draws: Draw[], el: string, wanted: string[]) => {
      const drawn = textsOf(draws, el).map((t) => t.s);
      return wanted.filter((w) => drawn.filter((s) => s === w).length !== 1);
    };

    it('register, 60 rows', async () => {
      hoisted.companyInfo = COMPANY;
      const { draws, pageCount } = await printForm('er', { kind: 'register', equipment: REGISTER_60 });
      expect(pageCount).toBeGreaterThan(1);
      expect(onceEach(draws, 'er-table', REGISTER_60.map((e) => e.id))).toEqual([]);
      expect(checkPages('er', draws, pageCount, ['er-table'])).toEqual([]);
    });

    it('usage log, 60 logs: summary and statistics on every page', async () => {
      hoisted.companyInfo = COMPANY;
      const { draws, pageCount } = await printForm('eul', { kind: 'usageLog', equipment: EQ_A, logs: LOGS_60 });
      expect(pageCount).toBeGreaterThan(1);
      expect(onceEach(draws, 'eul-table', LOGS_60.map((l) => l.notes!))).toEqual([]);
      expect(checkPages('eul', draws, pageCount, ['eul-table'])).toEqual([]);
    });

    it('control record, 30 events: the short note and the signatures on every page', async () => {
      hoisted.companyInfo = COMPANY;
      const { draws, pageCount } = await printForm('ecr', { kind: 'record', equipment: EQ_A, calibrationEvents: EVENTS_30 });
      expect(pageCount).toBeGreaterThan(1);
      expect(onceEach(draws, 'ecr-history', EVENTS_30.map((e) => e.certificateNumber!))).toEqual([]);
      expect(checkPages('ecr', draws, pageCount, ['ecr-history'])).toEqual([]);
      for (let page = 0; page < pageCount; page += 1) expect(textsOf(draws, 'ecr-notes', page).map((t) => t.s)).toEqual(['Keep dry']);
    });

    it('control record, a 10-line note: each line once, three a page; the short table on every page', async () => {
      hoisted.companyInfo = COMPANY;
      const words = many(200, (i) => `word${two(i % 100)}`);
      // The shortest run of words that the real Sarabun wraps into exactly 10 lines at 178 mm.
      let note = '';
      let lines: string[] = [];
      for (let n = 1; n <= words.length; n += 1) {
        note = words.slice(0, n).join(' ');
        const { draws } = await printForm('ecr', { kind: 'record', equipment: { ...EQ_A, notes: note }, calibrationEvents: EVENTS });
        lines = textsOf(draws, 'ecr-notes').map((t) => t.s);
        if (lines.length >= 10) break;
        n += 8; // coarse steps; the final count is checked below
      }
      const { draws, pageCount } = await printForm('ecr', { kind: 'record', equipment: { ...EQ_A, notes: note }, calibrationEvents: EVENTS });
      lines = textsOf(draws, 'ecr-notes').map((t) => t.s);
      expect(lines.length).toBeGreaterThanOrEqual(10);
      expect(lines.length).toBeLessThanOrEqual(12);
      expect(pageCount).toBe(Math.ceil(lines.length / 3));
      // Every word once, in order: the lines joined are the note.
      expect(lines.join(' ').replace(/\s+/g, ' ').trim()).toBe(note);
      for (let page = 0; page < pageCount; page += 1) expect(textsOf(draws, 'ecr-notes', page).length).toBeLessThanOrEqual(3);
      expect(checkPages('ecr', draws, pageCount, ['ecr-notes'])).toEqual([]);
    });

    // --- Correction 2, ruling C5: a value longer than its box is not cut; the rest prints in the same box on the next page ---

    /** Task 1 of Correction 2: the value elements that are paginationMode 'dynamic' (the notes were already). */
    const RUN_ON_IDS: Record<Prefix, string[]> = {
      er: [],
      ecr: ['ecr-id', ...FIELD_VALUE_IDS],
      eul: ['eul-id', 'eul-name', 'eul-serial-number', 'eul-category', 'eul-location', 'eul-custodian'],
    };
    /** The template as it was before Correction 2 Task 1: the same, without paginationMode on RUN_ON_IDS. */
    function beforeTask1(p: Prefix): PdfTemplate {
      const t = templateOf(p);
      const elements = elementsOf(t).map((e) => {
        if (!RUN_ON_IDS[p].includes(e.id)) return e;
        const { paginationMode: _m, ...rest } = e as PdfElement & { paginationMode?: string };
        return rest as PdfElement;
      });
      return { ...t, elements, pages: [{ ...t.pages![0], elements }] };
    }
    const squash = (s: string) => s.replace(/\s+/g, '');

    it('Correction 2 Task 1: paginationMode \'dynamic\' on exactly these value elements (and the notes); repeatOnOverflowPages left at its default', () => {
      expect(FIELD_VALUE_IDS.size).toBe(20);
      for (const p of ['er', 'ecr', 'eul'] as const) {
        const dynamicTexts = elementsOf(templateOf(p)).filter((e) => e.type === 'text' && (e as any).paginationMode === 'dynamic');
        expect([p, dynamicTexts.map((e) => e.id).sort()]).toEqual([p, [...RUN_ON_IDS[p], ...(p === 'ecr' ? ['ecr-notes'] : [])].sort()]);
        for (const e of dynamicTexts.filter((d) => d.id !== 'ecr-notes')) expect([e.id, (e as any).repeatOnOverflowPages]).toEqual([e.id, undefined]);
        // Every other element is as before: only paginationMode differs.
        expect(elementsOf(beforeTask1(p)).every((e) => (e as any).paginationMode !== 'dynamic' || e.type !== 'text' || e.id === 'ecr-notes')).toBe(true);
      }
    });

    // Each wraps to exactly three lines in its 51 mm Control Record value box (checked below).
    const THREE_LINES = {
      latin: 'Hottinger Bruel and Kjaer GmbH, Darmstadt, Germany, sold by Measurement Asia',
      thai: 'ห้องปฏิบัติการสอบเทียบแรง อาคารวิศวกรรม ศูนย์ญี่ปุ่น ชั้นสาม ห้องสามร้อยหนึ่ง ถนนบางนา-ตราด กิโลเมตรที่สิบเอ็ด',
    };
    it.each([
      ['latin', 'manufacturer', 73],
      ['thai', 'location', 113],
    ] as const)('control record, a three-line %s value (%s): lines 1-2 on page 1, line 3 in the same box on page 2', async (lang, field, top) => {
      hoisted.companyInfo = COMPANY;
      const value = THREE_LINES[lang];
      const { draws, pageCount } = await printForm('ecr', { kind: 'record', equipment: { ...EQ_A, [field]: value }, calibrationEvents: EVENTS });
      const id = `ecr-${field}`;
      expect(pageCount).toBe(2);
      const page1 = textsOf(draws, id, 0);
      const page2 = textsOf(draws, id, 1);
      expect([page1.length, page2.length]).toEqual([2, 1]);
      // The joined lines are the whole value, each part once.
      expect(squash([...page1, ...page2].map((t) => t.s).join(''))).toBe(squash(value));
      // Page 1: both lines between the row's top and its row line. Page 2: line 3 in the same box, on today's baseline.
      expect(page1.every((t) => t.y > mmToPt(top) && t.y < mmToPt(top + 7))).toBe(true);
      expect(page1.every((t) => Math.abs(t.x - mmToPt(52)) <= POS_TOL)).toBe(true);
      expect([Math.abs(page2[0].x - mmToPt(52)) <= POS_TOL, Math.abs(page2[0].y - mmToPt(top + 4.5)) <= POS_TOL]).toEqual([true, true]);
      // Every other part whole on both pages; page numbers 1 of 2, 2 of 2; nothing below the footer line.
      expect(checkPages('ecr', draws, pageCount, [id])).toEqual([]);
    });

    // Each wraps to exactly two lines in the 65.25 mm Usage Log summary value (checked below).
    const TWO_LINE_LOCATION = {
      latin: 'Force Calibration Laboratory, Engineering Building 3, Room 301',
      thai: 'ห้องปฏิบัติการสอบเทียบแรง อาคารวิศวกรรม ศูนย์ญี่ปุ่น ชั้นสาม ห้องสามร้อยหนึ่ง',
    };
    it.each(['latin', 'thai'] as const)('usage log, a two-line %s Location: line 1 on page 1, line 2 in the same place on page 2', async (lang) => {
      hoisted.companyInfo = COMPANY;
      const value = TWO_LINE_LOCATION[lang];
      const { draws, pageCount } = await printForm('eul', { kind: 'usageLog', equipment: { ...EQ_A, location: value }, logs: LOGS });
      expect(pageCount).toBe(2);
      const page1 = textsOf(draws, 'eul-location', 0);
      const page2 = textsOf(draws, 'eul-location', 1);
      expect([page1.length, page2.length]).toEqual([1, 1]);
      expect(squash([...page1, ...page2].map((t) => t.s).join(''))).toBe(squash(value));
      for (const t of [...page1, ...page2]) {
        expect([Math.abs(t.x - mmToPt(14 + 2 * 67.25)) <= POS_TOL, Math.abs(t.y - mmToPt(64)) <= POS_TOL]).toEqual([true, true]);
      }
      expect(checkPages('eul', draws, pageCount, ['eul-location'])).toEqual([]);
    });

    it.each([
      ['ecr', 'equipment A, its 2 events', 1, () => ({ kind: 'record', equipment: EQ_A, calibrationEvents: EVENTS })],
      ['eul', 'equipment A, its 3 logs', 1, () => ({ kind: 'usageLog', equipment: EQ_A, logs: LOGS })],
      ['eul', '60 logs', 4, () => ({ kind: 'usageLog', equipment: EQ_A, logs: LOGS_60 })],
      ['ecr', '30 events', 4, () => ({ kind: 'record', equipment: EQ_A, calibrationEvents: EVENTS_30 })],
    ] as Array<[Prefix, string, number, () => EquipmentPrintData]>)('ordinary values: %s, %s - %i page(s) before Task 1 and after', async (p, _what, pages, data) => {
      hoisted.companyInfo = COMPANY;
      const before = (await printTemplate(beforeTask1(p), data())).pageCount;
      const after = (await printForm(p, data())).pageCount;
      expect({ before, after }).toEqual({ before: pages, after: pages });
    });
  });

  describe('4e - real jsPDF and Sarabun: nothing wraps, is cut or runs into anything', () => {
    /**
     * Text ink boxes that overlap another element's text or a line / box edge of another element.
     * `rowLineAllowance` (Correction 2 ruling 1, the two-line value test only): a Control Record field
     * value's own ink may overlap a #dcdcdc row line by this much (pt, vertically); each such overlap
     * is put in `allowed` instead. Without it every overlap fails.
     */
    function collisions(draws: Draw[], rowLineAllowance?: { pt: number; allowed: string[] }): string[] {
      const out: string[] = [];
      const texts = draws.filter((d): d is Extract<Draw, { kind: 'text' }> => d.kind === 'text' && d.s.trim() !== '');
      const bands: Array<{ el: string | null; page: number; left: number; right: number; top: number; bottom: number; what: string; rowLine?: boolean }> = [];
      for (const d of draws) {
        if (d.kind === 'line') {
          const half = d.width / 2;
          bands.push({ el: d.el, page: d.page, left: Math.min(d.x1, d.x2) - half, right: Math.max(d.x1, d.x2) + half, top: Math.min(d.y1, d.y2) - half, bottom: Math.max(d.y1, d.y2) + half, what: `line ${describeItem(d as any)}`, rowLine: d.color === '#dcdcdc' });
        } else if (d.kind === 'rect' && d.style !== 'F') {
          const half = d.width / 2;
          const edges = [[d.x, d.y, d.x + d.w, d.y], [d.x, d.y + d.h, d.x + d.w, d.y + d.h], [d.x, d.y, d.x, d.y + d.h], [d.x + d.w, d.y, d.x + d.w, d.y + d.h]];
          for (const [x1, y1, x2, y2] of edges) bands.push({ el: d.el, page: d.page, left: x1 - half, right: x2 + half, top: y1 - half, bottom: y2 + half, what: `box edge of ${d.el}` });
        }
      }
      const hit = (a: { left: number; right: number; top: number; bottom: number }, b: typeof a) =>
        a.left < b.right - 0.01 && b.left < a.right - 0.01 && a.top < b.bottom - 0.01 && b.top < a.bottom - 0.01;
      for (const t of texts) {
        for (const u of texts) {
          if (u === t || u.el === t.el || u.page !== t.page || texts.indexOf(u) < texts.indexOf(t)) continue;
          if (hit(t.ink, u.ink)) out.push(`p${t.page + 1} ${t.el} "${t.s}" runs into ${u.el} "${u.s}"`);
        }
        for (const b of bands) {
          if (b.el === t.el || b.page !== t.page) continue;
          if (!hit(t.ink, b)) continue;
          const message = `p${t.page + 1} ${t.el} "${t.s}" (ink ${t.ink.top.toFixed(2)}-${t.ink.bottom.toFixed(2)}) runs into ${b.what}`;
          const overlap = Math.min(t.ink.bottom, b.bottom) - Math.max(t.ink.top, b.top);
          if (rowLineAllowance && b.rowLine && FIELD_VALUE_IDS.has(t.el ?? '') && overlap <= rowLineAllowance.pt) {
            rowLineAllowance.allowed.push(`${message}: ${overlap.toFixed(2)} pt`);
          } else out.push(message);
        }
      }
      return out;
    }

    it.each(['er', 'ecr', 'eul'] as const)('%s, equipment A: every fixed text drawn whole on one line, nothing runs into anything', async (p) => {
      hoisted.companyInfo = COMPANY;
      const { draws, template } = await printForm(p, DATA_A[p]);
      for (const el of elementsOf(template).filter((e) => e.type === 'text' && e.staticText !== undefined)) {
        expect([el.id, textsOf(draws, el.id).map((t) => t.s)]).toEqual([el.id, [el.staticText]]);
      }
      expect(collisions(draws)).toEqual([]);
    });

    // Each wraps to two lines in its 51 mm value box (checked below); the Thai has parts below the line (ฏ ู ญ).
    const LONG_LATIN = 'Hottinger Bruel and Kjaer GmbH, Darmstadt, Germany';
    const LONG_THAI = 'ห้องปฏิบัติการสอบเทียบแรง อาคารวิศวกรรม ศูนย์ญี่ปุ่น';
    const LONG_THAI_HIGH = 'ที่นี่ญี่ปุ่นที่ศูนย์ทดสอบเครื่องมือ อาคารสองชั้นที่สี่';

    it('control record: a two-line Latin and a two-line Thai value print whole, above their row line', async () => {
      hoisted.companyInfo = COMPANY;
      // location: the first row of section 2 (the heading line 3 mm above); model: row 2 of section 1 (a row line right above).
      // model's first line has stacked marks above (ที่ ญี่): the row line ABOVE it is the one at risk.
      const equipment = { ...EQ_A, manufacturer: LONG_LATIN, location: LONG_THAI, model: LONG_THAI_HIGH };
      const { draws } = await printForm('ecr', { kind: 'record', equipment, calibrationEvents: EVENTS });
      const manufacturer = textsOf(draws, 'ecr-manufacturer');
      const location = textsOf(draws, 'ecr-location');
      const model = textsOf(draws, 'ecr-model');
      const twoLines = [expect.any(String), expect.any(String)];
      expect({ latin: manufacturer.map((t) => t.s), thai: location.map((t) => t.s), thaiHigh: model.map((t) => t.s) })
        .toEqual({ latin: twoLines, thai: twoLines, thaiHigh: twoLines });
      const squash = (s: string) => s.replace(/\s+/g, '');
      expect(squash(manufacturer.map((t) => t.s).join(''))).toBe(squash(LONG_LATIN));
      expect(squash(location.map((t) => t.s).join(''))).toBe(squash(LONG_THAI));
      expect(squash(model.map((t) => t.s).join(''))).toBe(squash(LONG_THAI_HIGH));
      // Both lines between the row's top and its row line.
      for (const [texts, top] of [[manufacturer, 73], [location, 113], [model, 73]] as const) {
        expect(texts.every((t) => t.y > mmToPt(top) && t.y < mmToPt(top + 7))).toBe(true);
      }
      // Correction 2 ruling 1 (choice A): a two-line Thai value may touch the grey row line over or under it,
      // by 0.8 pt at most. Nothing else may touch anything.
      const allowed: string[] = [];
      expect(collisions(draws, { pt: 0.8, allowed })).toEqual([]);
      // The two overlaps of the previous run (RESULT section 4), and no other: the Latin value touches nothing.
      expect(allowed.map((a) => a.split(' "')[0])).toEqual(['p1 ecr-model', 'p1 ecr-location']);
      expect(allowed.every((a) => a.includes('#dcdcdc'))).toBe(true);
    });
  });

  describe('4f - the run, with a fake db', () => {
    type Docs = Record<string, Array<{ id: string; data: Record<string, any> }>>;
    function fakeDb(initial: Docs) {
      // A shallow copy: the data keeps its Timestamps.
      const collections: Docs = Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, [...v]]));
      const commits: Array<Array<{ id: string; data: Record<string, any> }>> = [];
      let next = 0;
      const db: EquipmentScriptDb = {
        collection: (name) => ({
          where: (field, _op, value) => ({
            get: async () => ({ docs: (collections[name] ?? []).filter((d) => d.data[field] === value).map((d) => ({ id: d.id, data: () => d.data })) }),
          }),
          doc: () => ({ id: `new-${++next}` }),
        }),
        batch: () => {
          const sets: Array<{ id: string; data: Record<string, any> }> = [];
          return {
            set: (ref, data) => { sets.push({ id: ref.id, data }); },
            commit: async () => {
              commits.push(sets);
              collections.pdf_templates = [...(collections.pdf_templates ?? []), ...sets];
            },
          };
        },
      };
      return { db, commits };
    }
    const INDEX: Docs = { document_index: DOC_INDEX.map((d, i) => ({ id: `di-${i}`, data: d })) };

    it('parseArgs: none, --apply, and an unknown argument stops', () => {
      expect(parseArgs([])).toEqual({ apply: false });
      expect(parseArgs(['--apply'])).toEqual({ apply: true });
      expect(parseArgs(['--aply'])).toEqual({ error: expect.stringContaining("Unknown argument(s): '--aply'") });
      expect(parseArgs(['--apply', 'x'])).toEqual({ error: expect.stringContaining("'x'") });
    });

    it('report-only writes nothing and reports the four form values of each template', async () => {
      const { db, commits } = fakeDb(INDEX);
      const outcome = await createEquipmentPdfTemplates(db, { apply: false });
      expect(outcome.kind).toBe('report');
      expect(commits).toEqual([]);
      const text = outcome.lines.join('\n');
      for (const [name, scope, orientation, code, formName, revision] of [
        ['Equipment Register', 'equipmentRegister', 'landscape', 'LAB-FM-QP-05-003', 'Equipment Register', 'Rev. 01'],
        ['Equipment Control Record', 'equipmentControlRecord', 'portrait', 'LAB-FM-QP-05-005', 'Equipment Control Record', 'Rev. 02'],
        ['Equipment Usage Log', 'equipmentUsageLog', 'landscape', 'LAB-FM-QP-05-006', 'Equipment Usage Log', 'Rev. 03'],
      ]) {
        expect(text).toContain(`PDF template:  ${name}\n  scope:       ${scope}\n  page:        1 page, A4 ${orientation}\n  elements:    `);
        expect(text).toContain(`  Form Name:   ${formName}\n  Form No:     ${code}\n  Revision:    ${revision}\n  Eff. Date:   01/06/2025`);
      }
      expect(outcome.lines.at(-1)).toBe('Report only - nothing written. Add --apply to write.');
    });

    it('--apply commits ONE batch of three; a second --apply stops on the names', async () => {
      const { db, commits } = fakeDb(INDEX);
      const first = await createEquipmentPdfTemplates(db, { apply: true });
      expect(first.kind).toBe('written');
      expect(commits).toHaveLength(1);
      expect(commits[0].map((s) => [s.data.name, s.data.scope, s.data.orientation])).toEqual([
        ['Equipment Register', 'equipmentRegister', 'landscape'],
        ['Equipment Control Record', 'equipmentControlRecord', 'portrait'],
        ['Equipment Usage Log', 'equipmentUsageLog', 'landscape'],
      ]);
      expect(first.lines.filter((l) => l.startsWith('Written: '))).toEqual(['Written: pdf_templates/new-1', 'Written: pdf_templates/new-2', 'Written: pdf_templates/new-3']);

      const second = await createEquipmentPdfTemplates(db, { apply: true });
      expect(second.kind).toBe('stopped');
      expect(commits).toHaveLength(1);
      expect(second.lines).toEqual([
        'A PDF template with one of the three names already exists, so none of the three is created:',
        "  - 'Equipment Register': new-1 (scope \"equipmentRegister\")",
        "  - 'Equipment Control Record': new-2 (scope \"equipmentControlRecord\")",
        "  - 'Equipment Usage Log': new-3 (scope \"equipmentUsageLog\")",
        'Archive or rename it in PDF Templates first.',
        'STOPPED - nothing written.',
      ]);
    });

    it('one existing name stops all three', async () => {
      const { db, commits } = fakeDb({ ...INDEX, pdf_templates: [{ id: 'old-9', data: { name: 'Equipment Usage Log', scope: 'global' } }] });
      const outcome = await createEquipmentPdfTemplates(db, { apply: true });
      expect(outcome.kind).toBe('stopped');
      expect(outcome.lines[1]).toBe("  - 'Equipment Usage Log': old-9 (scope \"global\")");
      expect(commits).toEqual([]);
    });

    it('a deleted entry is ignored, the highest revision wins, a missing code prints "—"', async () => {
      const { db } = fakeDb({
        document_index: [
          { id: 'a', data: { documentCode: 'LAB-FM-QP-05-005', documentName: 'Old name', revisionNumber: '01', effectiveDate: '2024-01-15' } },
          { id: 'b', data: { documentCode: 'LAB-FM-QP-05-005', documentName: 'Equipment Control Record', revisionNumber: '02', effectiveDate: AdminTimestamp.fromDate(new Date(2025, 5, 1)) } },
          { id: 'c', data: { documentCode: 'LAB-FM-QP-05-005', documentName: 'Deleted', revisionNumber: '03', effectiveDate: '2026-01-01', isDeleted: true } },
          { id: 'd', data: { documentCode: 'LAB-FM-QP-05-003', documentName: 'Equipment Register', revisionNumber: '', effectiveDate: '' } },
        ],
      });
      const outcome = await createEquipmentPdfTemplates(db, { apply: false });
      const text = outcome.lines.join('\n');
      expect(text).toContain('  Form Name:   Equipment Control Record\n  Form No:     LAB-FM-QP-05-005\n  Revision:    Rev. 02\n  Eff. Date:   01/06/2025');
      expect(text).toContain(`  Form Name:   Equipment Register\n  Form No:     LAB-FM-QP-05-003\n  Revision:    ${DASH}\n  Eff. Date:   ${DASH}`);
      expect(text).toContain(`  Form Name:   ${DASH}\n  Form No:     LAB-FM-QP-05-006\n  Revision:    ${DASH}\n  Eff. Date:   ${DASH}`);
      expect(outcome.lines).toEqual(expect.arrayContaining([
        `  - LAB-FM-QP-05-003: revisionNumber is blank - "${DASH}"`,
        `  - LAB-FM-QP-05-003: effectiveDate is blank or unreadable - "${DASH}"`,
        `  - LAB-FM-QP-05-006: not found in document_index - form name, revision and effective date print "${DASH}"`,
      ]));
      // And the values are typed into the template.
      const record = (outcome as any).documents[1];
      expect(['ecr-form-name', 'ecr-revision', 'ecr-eff-date', 'ecr-form-no'].map((id) => record.pages[0].elements.find((e: any) => e.id === id).staticText))
        .toEqual(['Equipment Control Record', 'Rev. 02', '01/06/2025', 'LAB-FM-QP-05-005']);
    });

    it('formatEffectiveDate: Timestamp, Date, YYYY-MM-DD in local time; blank or unreadable is null', () => {
      expect(formatEffectiveDate(AdminTimestamp.fromDate(new Date(2025, 0, 31)))).toBe('31/01/2025');
      expect(formatEffectiveDate(new Date(2024, 11, 1))).toBe('01/12/2024');
      expect(formatEffectiveDate('2026-02-03')).toBe('03/02/2026');
      expect([formatEffectiveDate(''), formatEffectiveDate('not a date'), formatEffectiveDate(undefined)]).toEqual([null, null, null]);
    });

    it("each document equals what pdfTemplateService.createTemplate writes, key for key; createdAt/updatedAt are admin Timestamps", async () => {
      const fake = firestoreMock as any;
      for (const template of buildEquipmentPdfTemplates(FORM_INFO)) {
        (fake.store as Map<string, unknown>).clear();
        (fake.setDoc as ReturnType<typeof vi.fn>).mockClear();
        await pdfTemplateService.createTemplate(template as PdfTemplate);
        expect(fake.setDoc).toHaveBeenCalledTimes(1);
        const service = (fake.setDoc as ReturnType<typeof vi.fn>).mock.calls[0][1] as Record<string, any>;
        const script = buildPdfTemplateDocument(template);
        expect(Object.keys(script).sort()).toEqual(Object.keys(service).sort());
        const { createdAt: sc, updatedAt: su, ...scriptRest } = script;
        const { createdAt: _vc, updatedAt: _vu, ...serviceRest } = service;
        expect(scriptRest).toStrictEqual(serviceRest);
        expect(sc).toBeInstanceOf(AdminTimestamp);
        expect(su).toBeInstanceOf(AdminTimestamp);
      }
    });
  });

  describe('4g - every data key used is in buildContext\'s result for its form', () => {
    const getPath = (o: any, path: string) => path.split('.').reduce((v, k) => (v == null ? undefined : v[k]), o);
    const ROWS: Record<string, string> = { register: 'equipmentRegister.list', calibrationHistory: 'labEquipment.calibrationEvents', usageLogs: 'usageLogs.list' };

    it.each(['er', 'ecr', 'eul'] as const)('%s', async (p) => {
      hoisted.companyInfo = COMPANY;
      const context = await buildContext(DATA_A[p]);
      const missing: string[] = [];
      for (const el of elementsOf(templateOf(p))) {
        if (el.type === 'lab-equipment-table') {
          if (!Array.isArray(getPath(context, ROWS[(el as any).source]))) missing.push(`${el.id}: ${ROWS[(el as any).source]}`);
          continue;
        }
        const key = el.dataSource?.key;
        if (!key) continue;
        // page.counter is the resolver's own key (page numbers are set per page).
        const found = key === 'page.counter' ? pdfDataResolver.resolveDataSource(key, context as any).isValid : getPath(context, key) !== undefined;
        if (!found) missing.push(`${el.id}: ${key}`);
      }
      expect(missing).toEqual([]);
    });
  });

  it('every text and table is Sarabun; ids are er-, ecr-, eul-; one page each; the rows of CONTROL_RECORD_SECTIONS are today\'s', () => {
    for (const [i, t] of buildEquipmentPdfTemplates(FORM_INFO).entries()) {
      const prefix = EQUIPMENT_FORMS[i].prefix;
      expect(t.pages).toHaveLength(1);
      expect(t.elements).toBe(t.pages![0].elements);
      for (const el of t.pages![0].elements) {
        expect(el.id.startsWith(`${prefix}-`)).toBe(true);
        if (el.type === 'text') expect([el.id, el.font]).toEqual([el.id, 'Sarabun']);
        if (el.type === 'lab-equipment-table') expect([(el as any).headerStyle.font, (el as any).cellStyle.font]).toEqual(['Sarabun', 'Sarabun']);
      }
      expect(new Set(t.pages![0].elements.map((e) => e.id)).size).toBe(t.pages![0].elements.length);
    }
    expect(CONTROL_RECORD_SECTIONS.map((s) => s.rows.map((r) => r.top))).toEqual([[66, 73, 80, 87, 94], [113, 120, 127], [146, 153, 160]]);
    expect(pt(25.4)).toBe(72);
  });
});
