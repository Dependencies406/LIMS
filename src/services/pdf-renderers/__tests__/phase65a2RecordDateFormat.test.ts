/**
 * phase65a2RecordDateFormat.test.ts
 *
 * Phase 65A2 — the owner may print Recorder PDF dates as "October 5, 2026"
 * (owner rulings 2026-10-26), and NOTHING prints differently until a format
 * is set:
 *   - isRecordDateKey: exactly the five record date keys;
 *   - a text element on each key honours its `dateFormat` ('MMMM D, YYYY'),
 *     from a Date, a Firestore-Timestamp-like and a 'yyyy-mm-dd' string; with
 *     'DD/MM/YYYY' or none it prints dd/mm/yyyy as before;
 *   - 'MMMM D, YYYY' spells all twelve months and drops the day's leading zero;
 *   - the Reference Standards Due Date follows the element's `dueDateFormat`
 *     in all three cell functions and both layouts; absent = dd/mm/yyyy.
 *
 * Full render with a fake jsPDF from phase50eSignaturePrint.test.ts; cells and
 * the recording fake jsPDF from phase61bStandardsManufacturer.test.ts.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

const hoisted = vi.hoisted(() => {
  const state = { texts: [] as string[] };
  function makePdf() {
    let fontSize = 10;
    return {
      setFontSize: vi.fn((s: number) => { fontSize = s; }),
      getFontSize: () => fontSize,
      setFont: vi.fn(),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      text: vi.fn((s: unknown) => {
        if (typeof s === 'string') state.texts.push(s);
      }),
      addImage: vi.fn(),
      addPage: vi.fn(),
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
vi.mock('../../companyInfoService', () => ({
  getCompanyInfo: vi.fn().mockResolvedValue({ companyName: 'Test Co' }),
  formatCompanyAddress: vi.fn(() => ''),
}));
vi.mock('../../customerService', () => ({
  customerService: { getCustomerByCode: vi.fn().mockResolvedValue(null) },
}));
vi.mock('../../userService', () => ({
  userService: { getUserById: vi.fn().mockResolvedValue({ displayName: 'Staff' }) },
}));
vi.mock('../../documentIndexService', () => ({
  documentIndexService: { list: vi.fn().mockResolvedValue([]) },
}));

import { pdfTemplateRenderer } from '../../pdfTemplateRenderer';
import { isRecordDateKey, RECORD_DATE_KEYS } from '../../pdfDataResolver';
import {
  dataRecordStandardsTableCells,
  renderStandardsTable,
  standardsTableCells,
  standardsTableManufacturerCells,
} from '../renderStandardsTable';
import type { RendererHelpers } from '../rendererHelpers';
import type { PdfElement, PdfPage, PdfTemplate, StandardsTableElement } from '../../../modules/pdf-template-builder/types';
import type {
  CalibrationRecord,
  EnvironmentInstrumentSnapshot,
  RecorderTemplate,
  ReferenceStandardSnapshot,
} from '../../../types';

beforeEach(() => {
  hoisted.state.texts = [];
});

const helpers = (): RendererHelpers => (pdfTemplateRenderer as any).getRendererHelpers();

const FIVE_KEYS = [
  'record.contextSnapshot.job.receivedDate',
  'record.contextSnapshot.item.calibrationDate',
  'record.approvedAt',
  'record.reviewerSignature.signedDate',
  'record.approverSignature.signedDate',
];

const LONG = 'MMMM D, YYYY';
const OCT_5 = () => new Date(2026, 9, 5);

// ── 1. isRecordDateKey ─────────────────────────────────────────────────────

describe('isRecordDateKey', () => {
  it('RECORD_DATE_KEYS is exactly the five keys, in order', () => {
    expect([...RECORD_DATE_KEYS]).toEqual(FIVE_KEYS);
  });

  it.each(FIVE_KEYS)('true for %s', (key) => {
    expect(isRecordDateKey(key)).toBe(true);
  });

  it.each([
    ['record.reviewerSignature.signerName'],
    ['record.approverSignature.signerPosition'],
    ['record.approvedAtX'],
    ['record.contextSnapshot.item.calibrationDateText'],
    ['job.startDate'],
    [''],
    [undefined],
  ])('false for %s', (key) => {
    expect(isRecordDateKey(key as string | undefined)).toBe(false);
  });
});

// ── 2. Full render: text elements on the five keys ─────────────────────────

const SIMPLE_TEMPLATE = { id: 'force', name: 'Force', sections: [] } as unknown as RecorderTemplate;

function dateText(key: string, dateFormat: string | undefined): PdfElement {
  return {
    id: 'd',
    type: 'text',
    x: 20,
    y: 100,
    width: 300,
    height: 20,
    fontSize: 10,
    dataSource: { type: 'text', key },
    ...(dateFormat !== undefined ? { dateFormat } : {}),
  } as PdfElement;
}

function template(elements: PdfElement[]): PdfTemplate {
  const page = { id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements } as PdfPage;
  return { name: 'Phase 65A2', description: '', pageSize: 'A4', elements: [], pages: [page] } as unknown as PdfTemplate;
}

/** A record holding `value` at `key` (one of the five) and nothing else of note. */
function recordWith(key: string, value: unknown): CalibrationRecord {
  const signature = (signedDate: unknown) => ({ signatureData: '', signerName: 'Signer', signedDate });
  const base: Record<string, unknown> = {
    id: 'rec-65a2',
    status: 'approved',
    rows: [],
    summary: {},
    conversionSnapshots: {},
    columnUnits: {},
    contextSnapshot: {
      job: { jobId: 'J-1', receivedDate: key.endsWith('receivedDate') ? value : '' },
      item: { name: 'UTM', calibrationDate: key.endsWith('calibrationDate') ? value : '' },
      capturedAt: new Date(2026, 9, 1),
    },
  };
  if (key === 'record.approvedAt') base.approvedAt = value;
  if (key === 'record.reviewerSignature.signedDate') base.reviewerSignature = signature(value);
  if (key === 'record.approverSignature.signedDate') base.approverSignature = signature(value);
  return base as unknown as CalibrationRecord;
}

async function printed(key: string, value: unknown, dateFormat: string | undefined): Promise<string[]> {
  hoisted.state.texts = [];
  const ctx = {
    record: recordWith(key, value),
    recordTemplate: SIMPLE_TEMPLATE,
    conversionRules: [],
    company: { name: 'Test Co', address: '', phone: '', email: '', website: '', fax: '', logo: '', taxId: '', registrationNumber: '', businessLicense: '' },
    footer: { text: '', page_number: 1, total_pages: 1 },
  };
  await pdfTemplateRenderer.renderTemplateWithContext(template([dateText(key, dateFormat)]), ctx as any, {} as any);
  return [...hoisted.state.texts];
}

const VALUE_FORMS: Array<[string, () => unknown]> = [
  ['a Date', OCT_5],
  ['a Timestamp-like', () => ({ toDate: OCT_5 })],
  ["'2026-10-05'", () => '2026-10-05'],
];

describe('text elements on the five record date keys', () => {
  for (const key of FIVE_KEYS) {
    for (const [label, make] of VALUE_FORMS) {
      it(`${key} from ${label}: 'MMMM D, YYYY' prints "October 5, 2026"`, async () => {
        expect(await printed(key, make(), LONG)).toEqual(['October 5, 2026']);
      });

      it(`${key} from ${label}: 'DD/MM/YYYY' and no dateFormat print "05/10/2026" (unchanged)`, async () => {
        expect(await printed(key, make(), 'DD/MM/YYYY')).toEqual(['05/10/2026']);
        expect(await printed(key, make(), undefined)).toEqual(['05/10/2026']);
      });
    }
  }
});

// ── 3. 'MMMM D, YYYY' for every month ──────────────────────────────────────

describe("'MMMM D, YYYY' spells every month", () => {
  const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  it.each(MONTHS.map((name, index) => [name, index] as const))('1 %s 2026', async (name, index) => {
    expect(await printed('record.approvedAt', new Date(2026, index, 1), LONG)).toEqual([`${name} 1, 2026`]);
  });

  it('25 Dec 2026 prints "December 25, 2026"', async () => {
    expect(await printed('record.approvedAt', new Date(2026, 11, 25), LONG)).toEqual(['December 25, 2026']);
  });
});

// ── 4. Reference Standards: the three cell functions ───────────────────────

function thermometer(): EnvironmentInstrumentSnapshot {
  return {
    equipmentId: 'CAL-TMP-001',
    name: 'Thermo-Hygrometer',
    capacity: '-20 to 70 C',
    serialNumber: 'SMART1704050462A',
    dueDate: OCT_5(),
    traceability: 'NIMT',
    capturedAt: new Date(2026, 9, 1),
  } as EnvironmentInstrumentSnapshot;
}

function device(): ReferenceStandardSnapshot {
  return {
    equipmentId: 'CAL-DMN-001',
    equationId: 'eq-a',
    displayName: 'Dial gauge — 0-200 mm',
    equipmentName: 'Dial gauge',
    equipmentCode: 'CAL-DMN-001',
    manufacturer: 'Mitutoyo',
    coefficients: [0, 1],
    inputUnit: 'mm',
    outputUnit: 'mm',
    rangeMin: 0,
    rangeMax: 200,
    serialNumber: 'DG-1',
    traceability: 'NIMT',
    dueDate: OCT_5(),
    capturedAt: new Date(2026, 9, 1),
  } as ReferenceStandardSnapshot;
}

const STANDARDS_RECORD = {
  id: 'rec-65a2-st',
  environmentInstrument: thermometer(),
  standardSnapshots: { a: device() },
} as unknown as CalibrationRecord;

/** [name, cells(format?), index of the Due Date column] */
const CELL_FUNCTIONS: Array<[string, (format?: string) => string[][], number]> = [
  [
    'standardsTableCells',
    (format) => (standardsTableCells as any)(STANDARDS_RECORD, helpers().formatDate, ...(format ? [format] : [])),
    3,
  ],
  [
    'standardsTableManufacturerCells',
    (format) => (standardsTableManufacturerCells as any)(STANDARDS_RECORD, helpers().formatDate, ...(format ? [format] : [])),
    4,
  ],
  [
    'dataRecordStandardsTableCells',
    (format) => (dataRecordStandardsTableCells as any)(STANDARDS_RECORD, helpers().formatDate, undefined, ...(format ? [format] : [])),
    4,
  ],
];

describe('Reference Standards cell functions: Due Date format', () => {
  it.each(CELL_FUNCTIONS)('%s: no format prints "05/10/2026" on both lines', (_name, cells, dueIndex) => {
    const rows = cells();
    expect(rows[0][dueIndex]).toBe('05/10/2026');
    expect(rows[1][dueIndex]).toBe('05/10/2026');
  });

  it.each(CELL_FUNCTIONS)("%s: 'MMMM D, YYYY' prints \"October 5, 2026\" on both lines", (_name, cells, dueIndex) => {
    const rows = cells(LONG);
    expect(rows[0][dueIndex]).toBe('October 5, 2026');
    expect(rows[1][dueIndex]).toBe('October 5, 2026');
  });

  it.each(CELL_FUNCTIONS)('%s: every other cell is identical with and without the format', (_name, cells, dueIndex) => {
    const without = cells();
    const withIt = cells(LONG);
    expect(withIt).toHaveLength(without.length);
    withIt.forEach((row, r) => {
      expect(row.filter((_, i) => i !== dueIndex)).toEqual(without[r].filter((_, i) => i !== dueIndex));
    });
  });
});

// ── 5. renderStandardsTable: both layouts ──────────────────────────────────

function makeFakePdf() {
  let fontSize = 9;
  const texts: string[] = [];
  return {
    texts,
    setFontSize: vi.fn((s: number) => { fontSize = s; }),
    getFontSize: () => fontSize,
    setFont: vi.fn(),
    setTextColor: vi.fn(),
    setDrawColor: vi.fn(),
    setLineWidth: vi.fn(),
    setFillColor: vi.fn(),
    text: vi.fn((s: unknown) => { texts.push(String(s)); }),
    rect: vi.fn(),
    line: vi.fn(),
    getTextWidth: (s: string) => String(s ?? '').length * fontSize * 0.5,
    internal: { pageSize: { width: 842, height: 595 } },
  } as any;
}

const ELEMENT = { id: 'st', type: 'standards-table', x: 36, y: 300, width: 770, height: 315, fontSize: 9 } as StandardsTableElement;

function drawnTexts(element: StandardsTableElement): string[] {
  const pdf = makeFakePdf();
  renderStandardsTable(pdf, element, { record: STANDARDS_RECORD }, helpers());
  return pdf.texts;
}

describe('renderStandardsTable: dueDateFormat', () => {
  const LAYOUTS: Array<[string, Partial<StandardsTableElement>]> = [
    ['certificate', {}],
    ['certificate with Manufacturer', { showManufacturer: true }],
    ['data record', { columnsLayout: 'dataRecord' }],
  ];

  it.each(LAYOUTS)('%s: absent draws the Due Date "05/10/2026"', (_name, extra) => {
    const texts = drawnTexts({ ...ELEMENT, ...extra } as StandardsTableElement);
    expect(texts.filter((t) => t === '05/10/2026')).toHaveLength(2);
    expect(texts).not.toContain('October 5, 2026');
  });

  it.each(LAYOUTS)("%s: 'MMMM D, YYYY' draws \"October 5, 2026\"", (_name, extra) => {
    const texts = drawnTexts({ ...ELEMENT, ...extra, dueDateFormat: LONG } as StandardsTableElement);
    expect(texts.filter((t) => t === 'October 5, 2026')).toHaveLength(2);
    expect(texts).not.toContain('05/10/2026');
  });
});
