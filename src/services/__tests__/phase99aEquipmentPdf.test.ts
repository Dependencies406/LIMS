/**
 * Phase 99A — PDF templates can print Equipment data (engine only).
 *
 * Task 1 (GATE) pins what the three hand-drawn equipment PDFs print today
 * (equipmentExportService: Equipment Register, Equipment Control Record,
 * Equipment Usage Log). Tasks 2-5 check that the new 'lab-equipment-table'
 * element and equipmentTemplatePrintService give the same texts from the
 * same fixture; the only allowed difference is the date format (R3).
 *
 * jsPDF is a recording mock (as in pdfTemplateRenderer.phase48b.test.ts):
 * every text() call is kept with its font, colour and physical page.
 * jspdf-autotable is mocked and keeps the head and body rows it was given.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { CalibrationEvent, EquipmentRecord, UsageLog } from '../../types';

const hoisted = vi.hoisted(() => ({
  page: 0,
  texts: [] as Array<{ s: string; x: number; y: number; font: string; color: string; page: number }>,
  rects: [] as Array<{ x: number; y: number; w: number; h: number; style?: string; page: number }>,
  autoTables: [] as Array<{ head: unknown[][]; body: unknown[][] }>,
  documentList: vi.fn(),
  companyInfo: { companyName: 'Test Lab' } as Record<string, unknown>,
}));

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => {
    let font = 'helvetica';
    let color = '#000000';
    const pdf: Record<string, unknown> = {
      setFontSize: vi.fn(),
      setFont: vi.fn((family: string) => { font = family; }),
      setTextColor: vi.fn((...args: unknown[]) => {
        color = args.length >= 3 && typeof args[0] === 'number'
          ? `rgb(${args[0]},${args[1]},${args[2]})`
          : String(args[0]).toLowerCase();
      }),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      text: vi.fn((s: unknown, x: number, y: number) => {
        if (typeof s === 'string') hoisted.texts.push({ s, x, y, font, color, page: hoisted.page });
      }),
      addPage: vi.fn(() => { hoisted.page += 1; }),
      setPage: vi.fn(),
      rect: vi.fn((x: number, y: number, w: number, h: number, style?: string) => {
        hoisted.rects.push({ x, y, w, h, style, page: hoisted.page });
      }),
      line: vi.fn(),
      addImage: vi.fn(),
      addFileToVFS: vi.fn(),
      addFont: vi.fn(),
      splitTextToSize: vi.fn((s: string) => [s]),
      output: vi.fn(() => new ArrayBuffer(0)),
      getTextWidth: (s: string) => Math.max(4, String(s).length * 4.5),
      internal: { pageSize: { width: 595, height: 842 }, getNumberOfPages: () => 1 },
    };
    return pdf;
  }),
}));

vi.mock('jspdf-autotable', () => ({
  default: vi.fn((pdf: any, opts: any) => {
    const cell = (c: unknown) => (c && typeof c === 'object' && 'content' in (c as any) ? (c as any).content : c);
    hoisted.autoTables.push({
      head: (opts.head || []).map((r: unknown[]) => r.map(cell)),
      body: (opts.body || []).map((r: unknown[]) => r.map(cell)),
    });
    pdf.lastAutoTable = { finalY: 150 };
  }),
}));

vi.mock('../thaiPdfFontService', () => ({
  registerThaiFont: vi.fn(async () => 'Sarabun'),
}));
vi.mock('../companyInfoService', () => ({
  getCompanyInfo: vi.fn(async () => hoisted.companyInfo),
  formatCompanyAddress: vi.fn(() => ''),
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
// Task 5f: every export of the new table module is wrapped in a spy (the real
// code still runs), so a test can see whether the renderer called it at all.
vi.mock('../pdf-renderers/renderLabEquipmentTable', async (importOriginal) => {
  const m = await importOriginal<typeof import('../pdf-renderers/renderLabEquipmentTable')>();
  return {
    ...m,
    labEquipmentRows: vi.fn(m.labEquipmentRows),
    labEquipmentCellText: vi.fn(m.labEquipmentCellText),
    labEquipmentCellColor: vi.fn(m.labEquipmentCellColor),
    computeLabEquipmentTableLayout: vi.fn(m.computeLabEquipmentTableLayout),
    measureLabEquipmentTableRows: vi.fn(m.measureLabEquipmentTableRows),
    renderLabEquipmentTable: vi.fn(m.renderLabEquipmentTable),
  };
});

import jsPDF from 'jspdf';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import { pdfFontManager } from '../pdfFontManager';
import * as labTableModule from '../pdf-renderers/renderLabEquipmentTable';
import { buildContext, validateTemplate, generatePdfBlob } from '../equipmentTemplatePrintService';
import { createPdfElement, getElementLabel } from '../../modules/pdf-template-builder/models/PdfElement';
import {
  LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS,
  type LabEquipmentTableElement,
  type LabEquipmentTableSource,
  type PdfTemplate,
} from '../../modules/pdf-template-builder/types';

// ─── Shared fixture ──────────────────────────────────────────────────────────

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

/** Every optional field blank; the required strings that can be blank are ''. */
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

/** An old log: no job, no notes. */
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

const EVENTS = [EV_PASS, EV_SENT];
const LOGS = [LOG_PASS, LOG_FAIL, LOG_OLD];

// ─── Task 1: values pinned from equipmentExportService (HEAD 53b74df) ────────

const PINNED_REGISTER_HEAD = [
  'No.', 'Equipment ID', 'Name', 'Capacity', 'Category',
  'Serial No.', 'Status', 'Custodian', 'Last Cal.', 'Next Cal.',
];
const PINNED_REGISTER_BODY = [
  ['1', 'CAL-FRC-003', 'Load cell 50 kN', '50 kN', 'FRC', 'SN-12345', 'Due Soon', THAI_CUSTODIAN, '10/01/2025', '10/01/2027'],
  ['2', 'CAL-TMP-001', 'Thermometer', '—', 'TMP', '—', 'Active', 'lab@lab.test', '—', '—'],
];

const PINNED_CAL_HEAD = ['Sent Date', 'Received', 'Lab / Provider', 'Certificate No.', 'Result', 'Notes'];
const PINNED_CAL_BODY = [
  ['20/12/2024', '08/01/2025', 'NIMT', 'C-2025-001', 'PASS', 'Adjusted'],
  ['01/12/2026', '—', 'TISI Lab', '—', '—', ''],
];

const PINNED_USAGE_HEAD = [
  'Date', 'Operator', 'Linked Job',
  'Visual', 'Functional', 'Cal. Docs',
  'Ref. Values', 'Condition', 'Overall',
  'Abnormal Details / Action', 'Notes',
];
const PINNED_USAGE_BODY = [
  ['02/11/2026', 'Operator One', `J2026-0123\n${THAI_JOB_TITLE}\nACME Co`, 'Pass', 'Pass', 'Valid', 'Yes', 'Normal', 'PASS', '—', 'ok'],
  ['15/11/2026', 'op2@lab.test', '—', 'Fail', 'Pass', 'Expired', '—', 'Abnormal', 'FAIL', 'Zero drift · Action: Sent for repair', 'Tagged out'],
  ['30/06/2023', 'Old Op', '—', 'Pass', 'Fail', 'N/A', '—', 'Normal', 'PASS', '—', '—'],
];

/** Equipment Control Record, equipment A: [label, value] pairs as drawn. */
const PINNED_RECORD_A_FIELDS: Array<[string, string]> = [
  ['Equipment Name', 'Load cell 50 kN'], ['Category', 'FRC'],
  ['Manufacturer', 'HBM'], ['Model', 'U10M'],
  ['Serial Number', 'SN-12345'], ['Status', 'Due Soon'],
  ['Capacity', '50 kN'], ['Usage Range', '1-50 kN'],
  ['Usage Criteria', 'Class 1'], ['', '—'],
  ['Location', 'Lab 1'], ['Registration Date', '05 Mar 2024'],
  ['Custodian', THAI_CUSTODIAN], ['External Provider', 'Yes'],
  ['Authorized Users', '2 user(s)'], ['', '—'],
  ['Requires Cal.', 'Yes'], ['Interval', '24 months'],
  ['Procedure', 'WI-CAL-01'], ['Ext. Provider', 'Yes'],
  ['Last Calibrated', '10 Jan 2025'], ['Next Due', '10 Jan 2027'],
];
/** Equipment Control Record, equipment B (every optional field blank). */
const PINNED_RECORD_B_FIELDS: Array<[string, string]> = [
  ['Equipment Name', 'Thermometer'], ['Category', 'TMP'],
  ['Manufacturer', '—'], ['Model', '—'],
  ['Serial Number', '—'], ['Status', 'Active'],
  ['Capacity', '—'], ['Usage Range', '—'],
  ['Usage Criteria', '—'], ['', '—'],
  ['Location', '—'], ['Registration Date', '—'],
  ['Custodian', 'lab@lab.test'], ['External Provider', 'No'],
  ['Authorized Users', '—'], ['', '—'],
  ['Requires Cal.', 'No'], ['Interval', '—'],
  ['Procedure', '—'], ['Ext. Provider', 'No'],
  ['Last Calibrated', '—'], ['Next Due', '—'],
];

/** Usage Log summary + stats, as drawn (value strings). */
const PINNED_USAGE_SUMMARY: Array<[string, string]> = [
  ['Serial No.', 'SN-12345'], ['Category', 'FRC'], ['Location', 'Lab 1'], ['Custodian', THAI_CUSTODIAN],
];
const PINNED_USAGE_STATS: Array<[string, string]> = [
  ['Total Sessions', '3'], ['Pass', '2'], ['Fail', '1'], ['Pass Rate', '67%'], ['Period', 'All dates'],
];

function resetRecorder() {
  hoisted.page = 0;
  hoisted.texts = [];
  hoisted.rects = [];
  hoisted.autoTables = [];
}

/** All drawn strings except the time-dependent "Generated: …" footer. */
function drawnStrings(): string[] {
  return hoisted.texts.map((t) => t.s).filter((s) => !s.startsWith('Generated: '));
}

/** [label, value] pairs drawn after `start` up to `end` (exclusive), two strings per field. */
function pairsBetween(strings: string[], start: string, end: string): Array<[string, string]> {
  const from = strings.indexOf(start) + 1;
  const to = strings.indexOf(end);
  const out: Array<[string, string]> = [];
  for (let i = from; i + 1 < to; i += 2) out.push([strings[i], strings[i + 1]]);
  return out;
}

function recordFields(strings: string[]): Array<[string, string]> {
  return [
    ...pairsBetween(strings, '1. IDENTITY & CLASSIFICATION', '2. LOCATION & CUSTODIANSHIP'),
    ...pairsBetween(strings, '2. LOCATION & CUSTODIANSHIP', '3. CALIBRATION INFORMATION'),
    ...pairsBetween(strings, '3. CALIBRATION INFORMATION', '4. CALIBRATION HISTORY'),
  ];
}

beforeEach(() => {
  resetRecorder();
  hoisted.companyInfo = { companyName: 'Test Lab' };
  hoisted.documentList.mockReset();
  hoisted.documentList.mockResolvedValue([]);
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
});

// ─── Tasks 2-5: the template engine ──────────────────────────────────────────

const GREEN = 'rgb(22,163,74)';
const RED = 'rgb(220,38,38)';
const DEFAULT_CELL_COLOR = '#111827';

function template(elements: any[], orientation: 'portrait' | 'landscape' = 'landscape'): PdfTemplate {
  return {
    name: 'Phase 99A',
    description: '',
    pageSize: 'A4',
    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation, elements }],
    elements: [],
  } as unknown as PdfTemplate;
}

async function render(elements: any[], context: unknown, orientation: 'portrait' | 'landscape' = 'landscape') {
  resetRecorder();
  return pdfTemplateRenderer.renderTemplateWithContext(template(elements, orientation), context as any);
}

/** A fresh mock jsPDF with Sarabun registered, for calling a measure pass directly. */
async function measurePdf() {
  const pdf = new (jsPDF as any)();
  await pdfFontManager.ensureFontsReadyForPdf(pdf);
  return pdf;
}

/** A lab-equipment-table from createPdfElement (the Builder's defaults), placed at (40, 60). */
function labTable(source: LabEquipmentTableSource, overrides: Partial<LabEquipmentTableElement> = {}): LabEquipmentTableElement {
  const el = createPdfElement('lab-equipment-table', 40, 60, { source } as any) as LabEquipmentTableElement;
  return { ...el, id: `lab-${source}`, ...overrides } as LabEquipmentTableElement;
}

/** Head labels then every cell, one string per drawn line — the order the table draws them. */
function asDrawn(head: string[], body: string[][]): string[] {
  return [...head, ...body.flatMap((row) => row.flatMap((cell) => cell.split('\n')))];
}

function textEl(id: string, key: string, y: number) {
  return { id, type: 'text', x: 40, y, width: 400, fontSize: 9, dataSource: { type: 'text', key } };
}

/** Old Control Record label → labEquipment key (the '' filler fields are left out). */
const RECORD_LABEL_TO_KEY: Record<string, string> = {
  'Equipment Name': 'name', Category: 'category', Manufacturer: 'manufacturer', Model: 'model',
  'Serial Number': 'serialNumber', Status: 'status', Capacity: 'capacity', 'Usage Range': 'usageRange',
  'Usage Criteria': 'usageCriteria', Location: 'location', 'Registration Date': 'registrationDate',
  Custodian: 'custodian', 'External Provider': 'externalProvider', 'Authorized Users': 'authorizedUsers',
  'Requires Cal.': 'requiresCalibration', Interval: 'calibrationInterval', Procedure: 'calibrationProcedure',
  'Ext. Provider': 'externalProvider', 'Last Calibrated': 'lastCalibrationDate', 'Next Due': 'nextCalibrationDate',
};

/** R3: the old Control Record's "05 Mar 2024" is "05/03/2024" now; nothing else changes. */
function toDdMmYyyy(value: string): string {
  const m = value.match(/^(\d{2}) ([A-Z][a-z]{2}) (\d{4})$/);
  if (!m) return value;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${m[1]}/${String(months.indexOf(m[2]) + 1).padStart(2, '0')}/${m[3]}`;
}

describe('Phase 99A Task 5a — each source draws the pinned cell texts, dates DD/MM/YYYY', () => {
  it('register', async () => {
    const ctx = await buildContext({ kind: 'register', equipment: [EQ_A, EQ_B] });
    // Wide enough that no cell wraps, so each drawn string is one whole cell line.
    await render([labTable('register', { width: 3000 })], ctx);
    expect(drawnStrings()).toEqual(asDrawn(PINNED_REGISTER_HEAD, PINNED_REGISTER_BODY));
  });

  it('calibrationHistory', async () => {
    const ctx = await buildContext({ kind: 'record', equipment: EQ_A, calibrationEvents: EVENTS });
    await render([labTable('calibrationHistory', { width: 3000 })], ctx, 'portrait');
    expect(drawnStrings()).toEqual(asDrawn(PINNED_CAL_HEAD, PINNED_CAL_BODY));
  });

  it('usageLogs (a linked job keeps its three lines, no blank line between them)', async () => {
    const ctx = await buildContext({ kind: 'usageLog', equipment: EQ_A, logs: LOGS });
    await render([labTable('usageLogs', { width: 3000 })], ctx);
    expect(drawnStrings()).toEqual(asDrawn(PINNED_USAGE_HEAD, PINNED_USAGE_BODY));
  });

  it("the element's dateFormat is used when set", async () => {
    const ctx = await buildContext({ kind: 'register', equipment: [EQ_A] });
    await render([labTable('register', { width: 3000, dateFormat: 'D MMM YYYY' })], ctx);
    expect(drawnStrings()).toContain('10 Jan 2025');
    expect(drawnStrings()).toContain('10 Jan 2027');
  });

  it('hidden-by-default columns, when shown, print their values ("—" when blank)', async () => {
    const regCtx = await buildContext({ kind: 'register', equipment: [EQ_A, EQ_B] });
    const regCols = LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS.register
      .filter((c) => !c.visible)
      .map((c, i) => ({ id: c.id, label: c.label, visible: true, width: c.defaultWidth, align: c.align, order: i }));
    await render([labTable('register', { width: 3000, columns: regCols })], regCtx);
    expect(drawnStrings()).toEqual(['Manufacturer', 'Model', 'Location', 'HBM', 'U10M', 'Lab 1', '—', '—', '—']);

    const calCtx = await buildContext({ kind: 'record', equipment: EQ_A, calibrationEvents: EVENTS });
    const calCols = LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS.calibrationHistory
      .filter((c) => !c.visible)
      .map((c, i) => ({ id: c.id, label: c.label, visible: true, width: c.defaultWidth, align: c.align, order: i }));
    await render([labTable('calibrationHistory', { width: 3000, columns: calCols })], calCtx, 'portrait');
    expect(drawnStrings()).toEqual([
      'Calibration Date', 'Condition Before Send', 'Condition After Receive',
      '06/01/2025', 'Good', 'Good',
      '—', '—', '—',
    ]);
  });

  it('an unknown column id prints "—"', () => {
    const fmt = (d: Date) => d.toISOString();
    expect(labTableModule.labEquipmentCellText('register', EQ_A, 'nope', 0, fmt)).toBe('—');
    expect(labTableModule.labEquipmentCellText('calibrationHistory', EV_PASS, 'nope', 0, fmt)).toBe('—');
    expect(labTableModule.labEquipmentCellText('usageLogs', LOG_PASS, 'nope', 0, fmt)).toBe('—');
  });

  it('Control Record fields: the old values, dates now DD/MM/YYYY', async () => {
    for (const [eq, pinned] of [[EQ_A, PINNED_RECORD_A_FIELDS], [EQ_B, PINNED_RECORD_B_FIELDS]] as const) {
      const fields = pinned.filter(([label]) => label !== '');
      const ctx = await buildContext({ kind: 'record', equipment: eq, calibrationEvents: [] });
      await render(fields.map(([label], i) => textEl(`t${i}`, `labEquipment.${RECORD_LABEL_TO_KEY[label]}`, 40 + i * 20)), ctx, 'portrait');
      expect(drawnStrings()).toEqual(fields.map(([, value]) => toDdMmYyyy(value)));
    }
  });

  it('Usage Log summary and stats: the old values', async () => {
    const ctx = await buildContext({ kind: 'usageLog', equipment: EQ_A, logs: LOGS });
    const keys = [
      'labEquipment.serialNumber', 'labEquipment.category', 'labEquipment.location', 'labEquipment.custodian',
      'usageLogs.total', 'usageLogs.pass', 'usageLogs.fail', 'usageLogs.passRate', 'usageLogs.period',
    ];
    await render(keys.map((k, i) => textEl(`t${i}`, k, 40 + i * 20)), ctx);
    expect(drawnStrings()).toEqual([
      ...PINNED_USAGE_SUMMARY.map(([, v]) => v),
      ...PINNED_USAGE_STATS.map(([, v]) => v),
    ]);

    const open = await buildContext({ kind: 'usageLog', equipment: EQ_B, logs: [], dateFrom: '2026-11-01' });
    expect(open.usageLogs).toMatchObject({ total: '0', pass: '0', fail: '0', passRate: '0%', period: '01/11/2026 – —' });
  });
});

describe('Phase 99A Task 5b — page breaks', () => {
  function manyLogs(n: number): UsageLog[] {
    return Array.from({ length: n }, (_, i) => ({
      ...LOG_PASS,
      id: `log${i}`,
      notes: `Log-${String(i).padStart(2, '0')}`,
      linkedJobTitle: i % 3 === 0 ? `${THAI_JOB_TITLE}และแรงอัดสำหรับห้องปฏิบัติการ ${i}` : `${THAI_JOB_TITLE} ${i}`,
    }));
  }

  /** A dynamic table with no paginationMode / overflowRole: dynamic by default. */
  function defaultDynamic(source: LabEquipmentTableSource, overrides: Partial<LabEquipmentTableElement> = {}) {
    const el: any = labTable(source, { width: 762, height: 400, ...overrides });
    delete el.paginationMode;
    delete el.overflowRole;
    return el as LabEquipmentTableElement;
  }

  it('60 usage logs with Thai titles: every row drawn exactly once, header on every page', async () => {
    const ctx = await buildContext({ kind: 'usageLog', equipment: EQ_A, logs: manyLogs(60) });
    await render([defaultDynamic('usageLogs')], ctx);

    expect(hoisted.page).toBeGreaterThan(0);
    for (let i = 0; i < 60; i++) {
      expect(hoisted.texts.filter((t) => t.s === `Log-${String(i).padStart(2, '0')}`)).toHaveLength(1);
    }
    for (let p = 0; p <= hoisted.page; p++) {
      expect(hoisted.texts.filter((t) => t.page === p && t.s === 'Overall')).toHaveLength(1);
    }
    // Thai titles are drawn with the Thai font.
    const thai = hoisted.texts.filter((t) => /[฀-๿]/.test(t.s));
    expect(thai.length).toBeGreaterThan(0);
    for (const t of thai) expect(t.font.toLowerCase()).toContain('sarabun');
    // Nothing drawn below the table's box on any page.
    for (const r of hoisted.rects) expect(r.y + r.h).toBeLessThanOrEqual(60 + 400 + 1e-9);
  });

  it('measured row heights equal drawn row heights (header and rows, every page)', async () => {
    const el = defaultDynamic('usageLogs');
    const ctx = await buildContext({ kind: 'usageLog', equipment: EQ_A, logs: manyLogs(60) });
    const measured = (pdfTemplateRenderer as any).measureLabEquipmentTableHeights(await measurePdf(), el, ctx);
    await render([el], ctx);

    const fillsByPage = new Map<number, number[]>();
    for (const r of hoisted.rects) {
      if (r.style !== 'F' || r.x !== 40 || Math.abs(r.w - 762) > 1e-9) continue;
      if (!fillsByPage.has(r.page)) fillsByPage.set(r.page, []);
      fillsByPage.get(r.page)!.push(r.h);
    }
    expect(fillsByPage.size).toBeGreaterThan(1);
    const drawnRows: number[] = [];
    for (const [, [header, ...rows]] of [...fillsByPage.entries()].sort((a, b) => a[0] - b[0])) {
      expect(header).toBeCloseTo(measured.headerHeight, 9);
      drawnRows.push(...rows);
    }
    expect(drawnRows).toHaveLength(60);
    drawnRows.forEach((h, i) => expect(h).toBeCloseTo(measured.rowHeights[i], 9));
    // Some rows are taller than others (the wrapped Thai titles).
    expect(new Set(measured.rowHeights).size).toBeGreaterThan(1);
  });

  it('60 register rows: `no` counts 1..60 across the pages', async () => {
    const equipment = Array.from({ length: 60 }, (_, i) => ({ ...EQ_A, id: `CAL-FRC-${String(i + 1).padStart(3, '0')}` }));
    const ctx = await buildContext({ kind: 'register', equipment });
    const el = defaultDynamic('register');
    await render([el], ctx);

    expect(hoisted.page).toBeGreaterThan(0);
    const cols = el.columns.filter((c) => c.visible !== false);
    const total = cols.reduce((s, c) => s + (c.width ?? 60), 0);
    const noX = 40 + ((cols[0].width ?? 60) * 762) / total / 2; // 'no' is centred
    const numbers = hoisted.texts.filter((t) => Math.abs(t.x - noX) < 1e-9).map((t) => t.s);
    expect(numbers).toEqual(Array.from({ length: 60 }, (_, i) => String(i + 1)));
    for (let i = 1; i <= 60; i++) {
      expect(hoisted.texts.filter((t) => t.s === `CAL-FRC-${String(i).padStart(3, '0')}`)).toHaveLength(1);
    }
  });

  it('Thai only on a late row: every page draws its rows in the same (Thai) font, measured = drawn', async () => {
    const equipment = Array.from({ length: 60 }, (_, i) => ({
      ...EQ_A,
      id: `CAL-FRC-${String(i + 1).padStart(3, '0')}`,
      custodianName: i === 55 ? THAI_CUSTODIAN : 'Somchai',
    }));
    const ctx = await buildContext({ kind: 'register', equipment });
    const el = defaultDynamic('register');
    const measured = (pdfTemplateRenderer as any).measureLabEquipmentTableHeights(await measurePdf(), el, ctx);
    await render([el], ctx);

    expect(hoisted.page).toBeGreaterThan(0);
    const idTexts = hoisted.texts.filter((t) => /^CAL-FRC-\d{3}$/.test(t.s));
    expect(idTexts).toHaveLength(60);
    expect(new Set(idTexts.map((t) => t.page)).size).toBe(hoisted.page + 1);
    const thaiFont = hoisted.texts.find((t) => t.s === THAI_CUSTODIAN)!.font;
    expect(thaiFont.toLowerCase()).toContain('sarabun');
    for (const t of idTexts) expect(t.font).toBe(thaiFont);

    const drawnRows: number[] = [];
    const fillsByPage = new Map<number, number[]>();
    for (const r of hoisted.rects) {
      if (r.style !== 'F' || r.x !== 40 || Math.abs(r.w - 762) > 1e-9) continue;
      if (!fillsByPage.has(r.page)) fillsByPage.set(r.page, []);
      fillsByPage.get(r.page)!.push(r.h);
    }
    for (const [, [header, ...rows]] of [...fillsByPage.entries()].sort((a, b) => a[0] - b[0])) {
      expect(header).toBeCloseTo(measured.headerHeight, 9);
      drawnRows.push(...rows);
    }
    expect(drawnRows).toHaveLength(60);
    drawnRows.forEach((h, i) => expect(h).toBeCloseTo(measured.rowHeights[i], 9));
  });

  it("an explicit paginationMode: 'static' does not paginate", async () => {
    const ctx = await buildContext({ kind: 'usageLog', equipment: EQ_A, logs: manyLogs(60) });
    await render([labTable('usageLogs', { width: 762, height: 400, paginationMode: 'static' })], ctx);
    expect(hoisted.page).toBe(0);
  });
});

describe('Phase 99A Task 5c — colours and empty lists', () => {
  function colourOf(s: string) {
    return hoisted.texts.filter((t) => t.s === s).map((t) => t.color);
  }

  it('usage logs: Pass/PASS/Valid/Normal green, Fail/FAIL/Expired/Abnormal red, the rest cellStyle.color', async () => {
    const ctx = await buildContext({ kind: 'usageLog', equipment: EQ_A, logs: LOGS });
    await render([labTable('usageLogs', { width: 3000 })], ctx);
    expect(colourOf('Pass')).toEqual(Array(4).fill(GREEN));
    expect(colourOf('Fail')).toEqual(Array(2).fill(RED));
    expect(colourOf('PASS')).toEqual([GREEN, GREEN]);
    expect(colourOf('FAIL')).toEqual([RED]);
    expect(colourOf('Valid')).toEqual([GREEN]);
    expect(colourOf('Expired')).toEqual([RED]);
    expect(colourOf('N/A')).toEqual([DEFAULT_CELL_COLOR]);
    expect(colourOf('Normal')).toEqual([GREEN, GREEN]);
    expect(colourOf('Abnormal')).toEqual([RED]);
    for (const s of ['02/11/2026', 'Operator One', 'J2026-0123', 'Yes', 'Zero drift · Action: Sent for repair', 'ok']) {
      expect(colourOf(s)).toEqual([DEFAULT_CELL_COLOR]);
    }
  });

  it('calibration history: only Result is coloured; a "FAIL" note keeps cellStyle.color', async () => {
    const failed: CalibrationEvent = { ...EV_PASS, id: 'ev3', result: 'fail', notes: 'FAIL' };
    const ctx = await buildContext({ kind: 'record', equipment: EQ_A, calibrationEvents: [EV_PASS, failed] });
    await render([labTable('calibrationHistory', { width: 3000, cellStyle: { color: '#333333' } })], ctx, 'portrait');
    expect(colourOf('PASS')).toEqual([GREEN]);
    expect(colourOf('FAIL')).toEqual([RED, '#333333']);
    expect(colourOf('NIMT')).toEqual(['#333333', '#333333']);
  });

  it('register: nothing is coloured', async () => {
    const ctx = await buildContext({ kind: 'register', equipment: [EQ_A, EQ_B] });
    await render([labTable('register', { width: 3000 })], ctx);
    const body = hoisted.texts.slice(PINNED_REGISTER_HEAD.length);
    expect(body.length).toBeGreaterThan(0);
    for (const t of body) expect(t.color).toBe(DEFAULT_CELL_COLOR);
  });

  it.each([
    ['register', { kind: 'register', equipment: [] }, 'No equipment.'],
    ['calibrationHistory', { kind: 'record', equipment: EQ_A, calibrationEvents: [] }, 'No calibration events recorded.'],
    ['usageLogs', { kind: 'usageLog', equipment: EQ_A, logs: [] }, 'No usage logs.'],
  ] as const)('an empty %s list prints its line', async (source, data, line) => {
    const ctx = await buildContext(data as any);
    await render([labTable(source as LabEquipmentTableSource)], ctx);
    expect(drawnStrings().filter((s) => s === line)).toHaveLength(1);
  });

  it('a context without the list draws the empty line, not an error', async () => {
    await render([labTable('usageLogs')], { company: {}, footer: { text: '', page_number: 1, total_pages: 1 } });
    expect(drawnStrings()).toContain('No usage logs.');
  });
});

describe('Phase 99A Task 5d — missing data', () => {
  const ALL_LAB_KEYS = [
    'id', 'name', 'category', 'manufacturer', 'model', 'serialNumber', 'status', 'capacity', 'traceability',
    'usageRange', 'usageCriteria', 'location', 'registrationDate', 'custodian', 'externalProvider',
    'authorizedUsers', 'requiresCalibration', 'calibrationInterval', 'calibrationProcedure',
    'lastCalibrationDate', 'nextCalibrationDate', 'notes',
  ];

  it('equipment B (all blank): nothing reported for labEquipment.*; every field is "—" or a value', async () => {
    const elements = ALL_LAB_KEYS.map((k, i) => textEl(`t${i}`, `labEquipment.${k}`, 40 + i * 15));
    for (const data of [
      { kind: 'record', equipment: EQ_B, calibrationEvents: [] },
      { kind: 'usageLog', equipment: EQ_B, logs: [] },
    ] as const) {
      const missing = await validateTemplate(template(elements), data as any);
      expect(missing.filter((m) => m.dataSource.startsWith('labEquipment.'))).toEqual([]);
      const ctx = await buildContext(data as any);
      for (const k of ALL_LAB_KEYS) {
        const v = (ctx.labEquipment as any)[k];
        expect(v === '—' || (typeof v === 'string' && v !== '') || v instanceof Date).toBe(true);
      }
    }
    const ctx = await buildContext({ kind: 'record', equipment: EQ_B, calibrationEvents: [] });
    expect(ctx.labEquipment).toMatchObject({
      manufacturer: '—', traceability: '—', registrationDate: '—', lastCalibrationDate: '—',
      authorizedUsers: '—', calibrationInterval: '—', externalProvider: 'No', requiresCalibration: 'No',
      custodian: 'lab@lab.test', status: 'Active',
    });
  });

  it('dates are local Dates; an unreadable date is "—"', async () => {
    const ctx = await buildContext({ kind: 'record', equipment: { ...EQ_A, nextCalibrationDate: '10/01/2027' }, calibrationEvents: [] });
    expect(ctx.labEquipment!.registrationDate).toEqual(new Date(2024, 2, 5));
    expect(ctx.labEquipment!.lastCalibrationDate).toEqual(new Date(2025, 0, 10));
    expect(ctx.labEquipment!.nextCalibrationDate).toBe('—');
    expect(ctx.equipmentForm.printDate).toBeInstanceOf(Date);
  });

  it('a company logo that fails to load is still reported', async () => {
    hoisted.companyInfo = { companyName: 'Test Lab', logoUrl: 'https://example.test/logo.png' };
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404 })) as any);
    const logo = { id: 'logo', type: 'image', x: 40, y: 20, width: 60, height: 30, dataSource: { type: 'image', key: 'company.logo' } };
    const missing = await validateTemplate(template([logo]), { kind: 'register', equipment: [EQ_A] });
    expect(missing.map((m) => m.dataSource)).toEqual(['company.logo']);
  });

  it('context keys: none starts with equipment. or measurements.; the Document index is never read (R2)', async () => {
    const ctx = await buildContext({ kind: 'usageLog', equipment: EQ_A, logs: LOGS });
    expect(Object.keys(ctx).sort()).toEqual(['company', 'documentIndexItems', 'equipmentForm', 'footer', 'labEquipment', 'usageLogs']);
    expect(Object.keys(ctx).some((k) => k === 'equipment' || k === 'measurements')).toBe(false);
    const reg = await buildContext({ kind: 'register', equipment: [EQ_A] });
    expect(reg.equipmentRegister).toEqual({ list: [EQ_A], count: '1' });
    expect(reg.labEquipment).toBeUndefined();
    const rec = await buildContext({ kind: 'record', equipment: EQ_A, calibrationEvents: EVENTS });
    expect(rec.labEquipment!.calibrationEvents).toEqual(EVENTS);
    expect(rec.usageLogs).toBeUndefined();

    hoisted.documentList.mockClear();
    const { missingData } = await generatePdfBlob(template([labTable('usageLogs')]), { kind: 'usageLog', equipment: EQ_A, logs: LOGS });
    expect(missingData).toEqual([]);
    expect(hoisted.documentList).not.toHaveBeenCalled();
  });
});

describe('Phase 99A Task 5e — Builder element defaults', () => {
  it.each(['register', 'calibrationHistory', 'usageLogs'] as const)('createPdfElement(%s) gives that source\'s columns', (source) => {
    const el = createPdfElement('lab-equipment-table', 10, 20, { source } as any) as LabEquipmentTableElement;
    expect(el.type).toBe('lab-equipment-table');
    expect(el.source).toBe(source);
    expect(el.paginationMode).toBe('dynamic');
    expect(el.dateFormat).toBeUndefined();
    expect(el.dataSource).toBeUndefined();
    expect(el.columns).toEqual(LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS[source].map((d, i) => ({
      id: d.id, label: d.label, visible: d.visible, width: d.defaultWidth, align: d.align, order: i,
    })));
  });

  it('no source → register', () => {
    const el = createPdfElement('lab-equipment-table', 0, 0) as LabEquipmentTableElement;
    expect(el.source).toBe('register');
    expect(el.columns.map((c) => c.id)).toEqual(LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS.register.map((c) => c.id));
  });

  it('visible default labels are today\'s heads, word for word', () => {
    const visibleLabels = (s: LabEquipmentTableSource) =>
      LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS[s].filter((c) => c.visible).map((c) => c.label);
    expect(visibleLabels('register')).toEqual(PINNED_REGISTER_HEAD);
    expect(visibleLabels('calibrationHistory')).toEqual(PINNED_CAL_HEAD);
    expect(visibleLabels('usageLogs')).toEqual(PINNED_USAGE_HEAD);
  });

  it('getElementLabel names the table', () => {
    const label = (source: LabEquipmentTableSource) =>
      getElementLabel(createPdfElement('lab-equipment-table', 0, 0, { source } as any));
    expect(label('register')).toContain('Equipment Register Table');
    expect(label('calibrationHistory')).toContain('Calibration History Table');
    expect(label('usageLogs')).toContain('Usage Log Table');
    expect(label('register')).toContain('(10 columns)');
  });
});

describe('Phase 99A Task 5f — a template without the new element runs none of the new code', () => {
  const spies = () => [
    labTableModule.labEquipmentRows,
    labTableModule.labEquipmentCellText,
    labTableModule.labEquipmentCellColor,
    labTableModule.computeLabEquipmentTableLayout,
    labTableModule.measureLabEquipmentTableRows,
    labTableModule.renderLabEquipmentTable,
  ] as unknown as Array<ReturnType<typeof vi.fn>>;

  it('training table + text + equipment table: no new function is called', async () => {
    for (const s of spies()) s.mockClear();
    const training = {
      id: 'tt', type: 'training-table', x: 40, y: 100, width: 500, height: 200, fontSize: 9, headerFontSize: 9,
      columns: [{ id: 'courseName', label: 'Course', visible: true, width: 140, align: 'left', order: 0 }],
    };
    const equipmentTable = {
      id: 'et', type: 'equipment-table', x: 40, y: 400, width: 500, height: 200,
      columns: [{ id: 'name', label: 'Name', visible: true, width: 80, align: 'left', order: 0 }],
    };
    await render(
      [training, equipmentTable, textEl('t', 'company.name', 40)],
      { company: { name: 'Test Lab' }, training: { records: [{ id: 'r', courseName: 'C1' }] }, equipment: [{ name: 'E1' }] },
      'portrait',
    );
    expect(drawnStrings()).toContain('C1');
    expect(drawnStrings()).toContain('E1');
    for (const s of spies()) expect(s).not.toHaveBeenCalled();
  });

  it('the same spies do see a template WITH the new element', async () => {
    for (const s of spies()) s.mockClear();
    const ctx = await buildContext({ kind: 'register', equipment: [EQ_A] });
    await render([labTable('register')], ctx);
    expect(labTableModule.renderLabEquipmentTable).toHaveBeenCalled();
    expect(labTableModule.measureLabEquipmentTableRows).toHaveBeenCalled();
  });
});
