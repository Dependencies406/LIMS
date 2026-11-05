/**
 * phase61bStandardsManufacturer.test.ts
 *
 * Phase 61B — the Reference Standards table and ASTM E2309 15.1.5:
 *   - certificateStandardsList carries the manufacturer the record froze (61A),
 *     the key ABSENT when nothing was frozen, so older whole-line comparisons
 *     stay as they are;
 *   - the certificate layout prints a Manufacturer column after Standard Name
 *     only when the element's `showManufacturer` is true; absent/false draws
 *     exactly the calls it drew before, even for a record that HAS a
 *     manufacturer (the Force path ignores it);
 *   - the data record's "Unit Conversion Used" is "None" for a length-output
 *     (displacement) standard, whatever reporting unit is known.
 *
 * Mocks and the recording fake jsPDF follow phase54c1StandardsDataRecord.test.ts.
 */

import { describe, it, expect, vi } from 'vitest';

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

import {
  dataRecordStandardsTableCells,
  renderStandardsTable,
  standardsTableCells,
  standardsTableManufacturerCells,
  STANDARDS_TABLE_HEADERS,
  STANDARDS_TABLE_MANUFACTURER_HEADERS,
  STANDARDS_TABLE_MANUFACTURER_PERCENTS,
} from '../renderStandardsTable';
import { certificateStandardsList } from '../../certificateStandards';
import { pdfTemplateRenderer } from '../../pdfTemplateRenderer';
import type { RendererHelpers } from '../rendererHelpers';
import type { StandardsTableElement } from '../../../modules/pdf-template-builder/types';
import type { CalibrationRecord, EnvironmentInstrumentSnapshot, ReferenceStandardSnapshot } from '../../../types';

const helpers = (): RendererHelpers => (pdfTemplateRenderer as any).getRendererHelpers();

// ── Fixtures ───────────────────────────────────────────────────────────────

function thermometer(overrides: Partial<EnvironmentInstrumentSnapshot> = {}): EnvironmentInstrumentSnapshot {
  return {
    equipmentId: 'CAL-TMP-001',
    name: 'Thermo-Hygrometer',
    capacity: '-20 to 70 C',
    serialNumber: 'SMART1704050462A',
    dueDate: new Date(2026, 11, 4),
    traceability: 'NIMT',
    capturedAt: new Date(2026, 9, 20),
    ...overrides,
  } as EnvironmentInstrumentSnapshot;
}

function device(overrides: Partial<ReferenceStandardSnapshot> = {}): ReferenceStandardSnapshot {
  return {
    equipmentId: 'CAL-DMN-001',
    equationId: 'eq-a',
    displayName: 'Dial gauge — 0-200 mm',
    equipmentName: 'Dial gauge',
    equipmentCode: 'CAL-DMN-001',
    coefficients: [0, 1],
    inputUnit: 'mm',
    outputUnit: 'mm',
    rangeMin: 0,
    rangeMax: 200,
    serialNumber: 'DG-1',
    traceability: 'NIMT',
    dueDate: new Date(2026, 11, 16),
    capturedAt: new Date(2026, 9, 20),
    ...overrides,
  } as ReferenceStandardSnapshot;
}

function record(
  instrument: EnvironmentInstrumentSnapshot | undefined,
  snapshots: Record<string, ReferenceStandardSnapshot>,
  overrides: Partial<CalibrationRecord> = {},
): CalibrationRecord {
  return {
    id: 'rec-61b',
    ...(instrument ? { environmentInstrument: instrument } : {}),
    standardSnapshots: snapshots,
    ...overrides,
  } as unknown as CalibrationRecord;
}

/** The same object without its manufacturer key. */
function withoutManufacturer<T extends { manufacturer?: string }>(value: T): T {
  const { manufacturer: _m, ...rest } = value;
  return rest as T;
}

// ── 1. certificateStandardsList ────────────────────────────────────────────

describe('certificateStandardsList — manufacturer', () => {
  it('the thermometer line and the device line carry the frozen manufacturer; every other key is unchanged', () => {
    const withIt = certificateStandardsList(record(
      thermometer({ manufacturer: 'Vaisala' }),
      { a: device({ manufacturer: 'Mitutoyo' }) },
    ));
    const without = certificateStandardsList(record(thermometer(), { a: device() }));

    expect(withIt.map((line) => line.manufacturer)).toEqual(['Vaisala', 'Mitutoyo']);
    expect(withIt.map(withoutManufacturer)).toEqual(without);
    // Line order is unchanged: the thermometer first.
    expect(withIt.map((line) => line.equipmentId)).toEqual(['CAL-TMP-001', 'CAL-DMN-001']);
  });

  it('is trimmed, and a device takes it from its first snapshot in equation-id order', () => {
    const [line] = certificateStandardsList(record(undefined, {
      z: device({ equationId: 'eq-b', manufacturer: 'Other' }),
      y: device({ equationId: 'eq-a', manufacturer: '  Mitutoyo  ' }),
    }));
    expect(line.manufacturer).toBe('Mitutoyo');
  });

  it.each([
    ['blank', ''],
    ['whitespace', '   '],
    ['never frozen', undefined],
  ])('%s: the key is ABSENT on both lines', (_label, manufacturer) => {
    const lines = certificateStandardsList(record(
      thermometer({ manufacturer }),
      { a: device({ manufacturer }) },
    ));
    for (const line of lines) expect(line).not.toHaveProperty('manufacturer');
  });
});

// ── 2. standardsTableManufacturerCells ─────────────────────────────────────

describe('standardsTableManufacturerCells', () => {
  it('headers and percents: Manufacturer second, widths sum to 100', () => {
    expect([...STANDARDS_TABLE_MANUFACTURER_HEADERS]).toEqual([
      'Standard Name', 'Manufacturer', 'Calibrated Range', 'Serial Number', 'Due Date', 'Traceability',
    ]);
    expect([...STANDARDS_TABLE_MANUFACTURER_PERCENTS]).toEqual([22, 16, 18, 16, 12, 16]);
    expect(STANDARDS_TABLE_MANUFACTURER_PERCENTS.reduce((a, b) => a + b, 0)).toBe(100);
  });

  it('six columns, the manufacturer second, "-" when none was frozen; the rest are standardsTableCells', () => {
    const rec = record(thermometer(), { a: device({ manufacturer: 'Mitutoyo' }) });
    const cells = standardsTableManufacturerCells(rec, helpers().formatDate);
    expect(cells[0]).toEqual(['Thermo-Hygrometer', '-', '-20 to 70 C', 'SMART1704050462A', '04/12/2026', 'NIMT']);
    expect(cells[1]).toEqual(['Dial gauge', 'Mitutoyo', '0–200 mm', 'DG-1', '16/12/2026', 'NIMT']);
    // Dropping the Manufacturer column gives exactly the five-column cells.
    const fiveColumn = standardsTableCells(rec, helpers().formatDate);
    expect(cells.map((row) => [row[0], ...row.slice(2)])).toEqual(fiveColumn);
  });

  it('pads to six rows of six empty strings', () => {
    const cells = standardsTableManufacturerCells(record(thermometer(), {}), helpers().formatDate);
    expect(cells).toHaveLength(6);
    for (const row of cells.slice(1)) expect(row).toEqual(['', '', '', '', '', '']);
  });

  it('more than six standards: the same refusal', () => {
    const many: Record<string, ReferenceStandardSnapshot> = {};
    for (let i = 0; i < 7; i++) many[`s${i}`] = device({ equipmentId: `CAL-DMN-10${i}` });
    expect(() => standardsTableManufacturerCells(record(undefined, many), helpers().formatDate))
      .toThrowError('This record lists 7 reference standards; the certificate has room for 6.');
  });
});

// ── 3. Drawing ─────────────────────────────────────────────────────────────

/** A fake jsPDF recording every call in order (widths: length × size × 0.5). */
function makeFakePdf() {
  let fontSize = 9;
  const calls: Array<{ op: string; args: unknown[] }> = [];
  const rec = (op: string) => vi.fn((...args: unknown[]) => { calls.push({ op, args }); });
  return {
    calls,
    setFontSize: vi.fn((s: number) => { fontSize = s; calls.push({ op: 'setFontSize', args: [s] }); }),
    getFontSize: () => fontSize,
    setFont: rec('setFont'),
    setTextColor: rec('setTextColor'),
    setDrawColor: rec('setDrawColor'),
    setLineWidth: rec('setLineWidth'),
    setFillColor: rec('setFillColor'),
    text: rec('text'),
    rect: rec('rect'),
    line: rec('line'),
    getTextWidth: (s: string) => String(s ?? '').length * fontSize * 0.5,
    internal: { pageSize: { width: 842, height: 595 } },
  } as any;
}

const ELEMENT = { id: 'st', type: 'standards-table', x: 36, y: 300, width: 770, height: 315, fontSize: 9 } as StandardsTableElement;

const WITH_MANUFACTURER = record(
  thermometer({ manufacturer: 'Vaisala' }),
  { a: device({ manufacturer: 'Mitutoyo' }), b: device({ equipmentId: 'CAL-DMN-002', serialNumber: 'DG-2' }) },
);
const STRIPPED = record(
  thermometer(),
  { a: device(), b: device({ equipmentId: 'CAL-DMN-002', serialNumber: 'DG-2' }) },
);

function drawCalls(element: StandardsTableElement, rec: CalibrationRecord) {
  const pdf = makeFakePdf();
  renderStandardsTable(pdf, element, { record: rec }, helpers());
  return pdf.calls;
}

const texts = (calls: Array<{ op: string; args: unknown[] }>) =>
  calls.filter((c) => c.op === 'text').map((c) => String(c.args[0]));

describe('renderStandardsTable — certificate layout and showManufacturer', () => {
  it('without showManufacturer, a record WITH manufacturers draws exactly the calls of the same record without', () => {
    const calls = drawCalls(ELEMENT, WITH_MANUFACTURER);
    expect(calls).toEqual(drawCalls(ELEMENT, STRIPPED));
    expect(texts(calls).slice(0, 5)).toEqual([...STANDARDS_TABLE_HEADERS]);
    expect(texts(calls)).not.toContain('Vaisala');
    expect(texts(calls)).not.toContain('Mitutoyo');
  });

  it('showManufacturer: false is the same as absent', () => {
    expect(drawCalls({ ...ELEMENT, showManufacturer: false }, WITH_MANUFACTURER)).toEqual(drawCalls(ELEMENT, WITH_MANUFACTURER));
  });

  it('showManufacturer: true draws six headers in the new order at the new widths, and the manufacturers', () => {
    const calls = drawCalls({ ...ELEMENT, showManufacturer: true }, WITH_MANUFACTURER);
    expect(texts(calls).slice(0, 6)).toEqual([...STANDARDS_TABLE_MANUFACTURER_HEADERS]);

    const rects = calls.filter((c) => c.op === 'rect').map((c) => c.args as number[]);
    // Header + 3 standards, six columns each; row height unchanged (height ÷ 7).
    expect(rects).toHaveLength(4 * 6);
    rects.slice(0, 6).forEach((r, i) => expect(r[2]).toBeCloseTo((770 * STANDARDS_TABLE_MANUFACTURER_PERCENTS[i]) / 100, 9));
    rects.forEach((r) => expect(r[3]).toBeCloseTo(315 / 7, 9));

    const drawn = texts(calls);
    expect(drawn).toContain('Vaisala');
    expect(drawn).toContain('Mitutoyo');
    // The second device froze none: its Manufacturer cell is "-".
    const dg2 = drawn.indexOf('Dial gauge', drawn.indexOf('Mitutoyo'));
    expect(drawn[dg2 + 1]).toBe('-');
  });

  it("the 'dataRecord' layout ignores showManufacturer", () => {
    const dataRecord = { ...ELEMENT, columnsLayout: 'dataRecord' } as StandardsTableElement;
    expect(drawCalls({ ...dataRecord, showManufacturer: true }, WITH_MANUFACTURER))
      .toEqual(drawCalls(dataRecord, WITH_MANUFACTURER));
  });
});

// ── 4. Data record: "None" for a length unit ───────────────────────────────

describe('dataRecordStandardsTableCells — Unit Conversion Used for a displacement standard', () => {
  const unitCell = (snapshot: ReferenceStandardSnapshot, overrides: Partial<CalibrationRecord> = {}, template?: { directions?: Array<{ id: string }> }) =>
    dataRecordStandardsTableCells(record(undefined, { a: snapshot }, overrides), helpers().formatDate, template)[0][3];

  it('an mm standard with no reporting unit prints "None"', () => {
    expect(unitCell(device())).toBe('None');
  });

  it('an mm standard with a reporting unit "kN" still prints "None"', () => {
    expect(unitCell(device(), { directions: { T: { rows: [], reportUnit: 'kN' } } } as never, { directions: [{ id: 'T' }] })).toBe('None');
    expect(unitCell(device(), { reportUnit: 'kN' } as never)).toBe('None');
  });

  it('a kgF standard with no reporting unit still prints "kgF → -"', () => {
    expect(unitCell(device({ equipmentId: 'CAL-FRC-009', inputUnit: 'mV/V', outputUnit: 'kgF' }))).toBe('kgF → -');
  });
});
