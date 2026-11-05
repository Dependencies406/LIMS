/**
 * phase67cRecordStandardsTables.test.ts
 *
 * Phase 67C — per-record standards (the stopwatch, frozen by 67A in
 * `recordStandardSnapshots`) in the Reference Standards tables:
 *   a. certificateStandardsEntries / certificateStandardsList: thermometer →
 *      per-record standards (by id) → devices; a record standard prints like
 *      the thermometer, Capacity as Calibrated Range; each entry's kind.
 *   b–e. the three cell builders print the stopwatch; the data record gives it
 *      "n/a" / "None" by its kind, also when it is line 1 (no thermometer).
 *   f. the six-line limit counts it.
 *   g. Force- and Displacement-shaped records (no record standards) print
 *      exactly as before, absent and `{}` alike, cells and jsPDF calls.
 *
 * The kind travels BESIDE the line (owner ruling 2026-10-30, Option A), so
 * every line object stays as phase49h compares it.
 *
 * Mocks and the recording fake jsPDF follow phase54c1StandardsDataRecord.test.ts.
 */

import { describe, it, expect, vi } from 'vitest';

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

import { certificateStandardsEntries, certificateStandardsList } from '../certificateStandards';
import {
  dataRecordStandardsTableCells,
  renderStandardsTable,
  standardsTableCells,
  standardsTableManufacturerCells,
  tooManyStandardsMessage,
} from '../pdf-renderers/renderStandardsTable';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import type { RendererHelpers } from '../pdf-renderers/rendererHelpers';
import type { StandardsTableElement } from '../../modules/pdf-template-builder/types';
import type {
  CalibrationRecord,
  EnvironmentInstrumentSnapshot,
  RecordStandardSnapshot,
  ReferenceStandardSnapshot,
} from '../../types';

const helpers = (): RendererHelpers => (pdfTemplateRenderer as any).getRendererHelpers();
const formatDate = (date: Date, format?: string) => helpers().formatDate(date, format);

// ── Fixtures ───────────────────────────────────────────────────────────────

function thermometer(overrides: Partial<EnvironmentInstrumentSnapshot> = {}): EnvironmentInstrumentSnapshot {
  return {
    equipmentId: 'CAL-TMP-001',
    name: 'Thermo-Hygrometer',
    capacity: '-20 to 70 C',
    serialNumber: 'SMART1704050462A',
    dueDate: new Date(2026, 11, 4),
    traceability: 'NIMT',
    manufacturer: 'Vaisala',
    capturedAt: new Date(2026, 9, 20),
    ...overrides,
  } as EnvironmentInstrumentSnapshot;
}

function stopwatch(overrides: Partial<RecordStandardSnapshot> = {}): RecordStandardSnapshot {
  return {
    equipmentId: 'CAL-ELC-001',
    name: 'Digital Stopwatch',
    capacity: '10 h',
    serialNumber: '2O0140',
    manufacturer: 'SEIKO',
    dueDate: new Date(2027, 2, 15),
    traceability: 'NIMT',
    capturedAt: new Date(2026, 9, 20),
    constants: { k1: 1.0001 },
    ...overrides,
  } as RecordStandardSnapshot;
}

function dialGauge(equipmentId: string, serialNumber: string, overrides: Partial<ReferenceStandardSnapshot> = {}): ReferenceStandardSnapshot {
  return {
    equipmentId,
    equationId: 'eq-a',
    displayName: 'Dial gauge — 0-200 mm',
    equipmentName: 'Dial gauge',
    equipmentCode: equipmentId,
    coefficients: [0, 1],
    inputUnit: 'mm',
    outputUnit: 'mm',
    rangeMin: 0,
    rangeMax: 200,
    serialNumber,
    traceability: 'NIMT',
    manufacturer: 'Mitutoyo',
    dueDate: new Date(2026, 11, 16),
    capturedAt: new Date(2026, 9, 20),
    ...overrides,
  } as ReferenceStandardSnapshot;
}

function loadCell(
  equipmentId: string,
  serialNumber: string,
  equation: string,
  range: [number, number],
  coefficients: number[],
): ReferenceStandardSnapshot {
  return {
    equipmentId,
    equationId: `${equipmentId}:${equation}`,
    displayName: `Standard Load Cell — ${equation}`,
    equipmentName: 'Standard Load Cell',
    equipmentCode: equipmentId,
    coefficients,
    inputUnit: 'mV/V',
    outputUnit: 'kN',
    rangeMin: range[0],
    rangeMax: range[1],
    serialNumber,
    traceability: 'NIMT',
    dueDate: new Date(2026, 11, 16),
    capturedAt: new Date(2026, 9, 20),
  } as ReferenceStandardSnapshot;
}

const DMN_001 = dialGauge('CAL-DMN-001', 'DG-1');
const DMN_002 = dialGauge('CAL-DMN-002', 'DG-2');
const EQ_DMN = '0-200 mm: y=0.000E+00 + 1.000E+00x (mm→mm)';

/** Thermometer + stopwatch (SW) + two dial gauges, keys in reverse order. */
function speedRecord(overrides: Partial<CalibrationRecord> = {}): CalibrationRecord {
  return {
    id: 'rec-67c',
    environmentInstrument: thermometer(),
    recordStandardSnapshots: { SW: stopwatch() },
    standardSnapshots: { 'CAL-DMN-002::eq-a': DMN_002, 'CAL-DMN-001::eq-a': DMN_001 },
    ...overrides,
  } as unknown as CalibrationRecord;
}

// ── a. The list and its kinds ──────────────────────────────────────────────

describe('a. certificateStandardsList with a per-record standard', () => {
  it('thermometer → stopwatch → devices, every field; Calibrated Range = Capacity', () => {
    expect(certificateStandardsList(speedRecord())).toEqual([
      {
        equipmentId: 'CAL-TMP-001',
        name: 'Thermo-Hygrometer',
        calibratedRange: '-20 to 70 C',
        serialNumber: 'SMART1704050462A',
        dueDate: new Date(2026, 11, 4),
        traceability: 'NIMT',
        manufacturer: 'Vaisala',
      },
      {
        equipmentId: 'CAL-ELC-001',
        name: 'Digital Stopwatch',
        calibratedRange: '10 h',
        serialNumber: '2O0140',
        dueDate: new Date(2027, 2, 15),
        traceability: 'NIMT',
        manufacturer: 'SEIKO',
      },
      {
        equipmentId: 'CAL-DMN-001',
        name: 'Dial gauge',
        calibratedRange: '0–200 mm',
        serialNumber: 'DG-1',
        dueDate: new Date(2026, 11, 16),
        traceability: 'NIMT',
        manufacturer: 'Mitutoyo',
      },
      {
        equipmentId: 'CAL-DMN-002',
        name: 'Dial gauge',
        calibratedRange: '0–200 mm',
        serialNumber: 'DG-2',
        dueDate: new Date(2026, 11, 16),
        traceability: 'NIMT',
        manufacturer: 'Mitutoyo',
      },
    ]);
  });

  it('the stopwatch line carries no constants and no kind key', () => {
    const [, line] = certificateStandardsList(speedRecord());
    expect(line).not.toHaveProperty('constants');
    expect(line).not.toHaveProperty('kind');
    expect(line).not.toHaveProperty('capacity');
  });

  it('certificateStandardsEntries: the kinds, and the same lines as the list', () => {
    const entries = certificateStandardsEntries(speedRecord());
    expect(entries.map((entry) => entry.kind)).toEqual(['environment', 'recordStandard', 'device', 'device']);
    expect(entries.map((entry) => entry.line)).toEqual(certificateStandardsList(speedRecord()));
  });
});

// ── b. The three cell builders ─────────────────────────────────────────────

describe('b. the cell builders print the stopwatch', () => {
  it('standardsTableCells', () => {
    expect(standardsTableCells(speedRecord(), formatDate)).toEqual([
      ['Thermo-Hygrometer', '-20 to 70 C', 'SMART1704050462A', '04/12/2026', 'NIMT'],
      ['Digital Stopwatch', '10 h', '2O0140', '15/03/2027', 'NIMT'],
      ['Dial gauge', '0–200 mm', 'DG-1', '16/12/2026', 'NIMT'],
      ['Dial gauge', '0–200 mm', 'DG-2', '16/12/2026', 'NIMT'],
      ['', '', '', '', ''],
      ['', '', '', '', ''],
    ]);
  });

  it('standardsTableManufacturerCells', () => {
    expect(standardsTableManufacturerCells(speedRecord(), formatDate)).toEqual([
      ['Thermo-Hygrometer', 'Vaisala', '-20 to 70 C', 'SMART1704050462A', '04/12/2026', 'NIMT'],
      ['Digital Stopwatch', 'SEIKO', '10 h', '2O0140', '15/03/2027', 'NIMT'],
      ['Dial gauge', 'Mitutoyo', '0–200 mm', 'DG-1', '16/12/2026', 'NIMT'],
      ['Dial gauge', 'Mitutoyo', '0–200 mm', 'DG-2', '16/12/2026', 'NIMT'],
      ['', '', '', '', '', ''],
      ['', '', '', '', '', ''],
    ]);
  });

  it('dataRecordStandardsTableCells: the stopwatch is "n/a" / "None", as the thermometer', () => {
    expect(dataRecordStandardsTableCells(speedRecord(), formatDate)).toEqual([
      ['CAL-TMP-001', 'Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 C', 'n/a', 'None', '04/12/2026'],
      ['CAL-ELC-001', 'Digital Stopwatch / S/N 2O0140 / 10 h', 'n/a', 'None', '15/03/2027'],
      ['CAL-DMN-001', 'Dial gauge / S/N DG-1 / 0–200 mm', EQ_DMN, 'None', '16/12/2026'],
      ['CAL-DMN-002', 'Dial gauge / S/N DG-2 / 0–200 mm', EQ_DMN, 'None', '16/12/2026'],
    ]);
  });
});

// ── c. No thermometer ──────────────────────────────────────────────────────

describe('c. no thermometer: the stopwatch is line 1', () => {
  const rec = () => speedRecord({ environmentInstrument: undefined, standardSnapshots: { a: DMN_001 } });

  it('kinds and order', () => {
    expect(certificateStandardsEntries(rec()).map((e) => [e.kind, e.line.equipmentId])).toEqual([
      ['recordStandard', 'CAL-ELC-001'],
      ['device', 'CAL-DMN-001'],
    ]);
  });

  it('data record: the stopwatch still "n/a" / "None"; the DMN keeps its equation', () => {
    expect(dataRecordStandardsTableCells(rec(), formatDate)).toEqual([
      ['CAL-ELC-001', 'Digital Stopwatch / S/N 2O0140 / 10 h', 'n/a', 'None', '15/03/2027'],
      ['CAL-DMN-001', 'Dial gauge / S/N DG-1 / 0–200 mm', EQ_DMN, 'None', '16/12/2026'],
    ]);
  });

  it('the KIND decides, not the equipment id: a record standard sharing a device\'s id is still "n/a"', () => {
    // A position/id rule would give the record-standard line the device's equation.
    const shared = speedRecord({
      environmentInstrument: undefined,
      recordStandardSnapshots: { SW: stopwatch({ equipmentId: 'CAL-DMN-001' }) },
      standardSnapshots: { a: DMN_001 },
    });
    expect(dataRecordStandardsTableCells(shared, formatDate).map((row) => [row[0], row[2], row[3]])).toEqual([
      ['CAL-DMN-001', 'n/a', 'None'],
      ['CAL-DMN-001', EQ_DMN, 'None'],
    ]);
  });

  it('a device as line 1 (no thermometer, no record standard) keeps its equation, as before', () => {
    const [row] = dataRecordStandardsTableCells(
      { standardSnapshots: { a: DMN_001 } } as unknown as CalibrationRecord,
      formatDate,
    );
    expect(row[2]).toBe(EQ_DMN);
  });
});

// ── d. A blank stopwatch snapshot ──────────────────────────────────────────

describe('d. a stopwatch snapshot with nothing but its id and name', () => {
  const bare = stopwatch({
    capacity: undefined,
    serialNumber: undefined,
    traceability: undefined,
    manufacturer: undefined,
    dueDate: undefined,
  });
  const rec = () => speedRecord({ recordStandardSnapshots: { SW: bare } });

  it('the line has "-" exactly where the thermometer would, and no manufacturer/dueDate keys', () => {
    const [thermo] = certificateStandardsList({
      environmentInstrument: thermometer({
        capacity: undefined, serialNumber: undefined, traceability: undefined, manufacturer: undefined, dueDate: undefined,
      }),
    });
    const [, line] = certificateStandardsList(rec());
    expect(line).toEqual({
      equipmentId: 'CAL-ELC-001',
      name: 'Digital Stopwatch',
      calibratedRange: '-',
      serialNumber: '-',
      traceability: '-',
    });
    expect({ ...line, equipmentId: thermo.equipmentId, name: thermo.name }).toEqual(thermo);
  });

  it('cells: "-" in every blank column, manufacturer "-"', () => {
    expect(standardsTableCells(rec(), formatDate)[1]).toEqual(['Digital Stopwatch', '-', '-', '-', '-']);
    expect(standardsTableManufacturerCells(rec(), formatDate)[1]).toEqual(['Digital Stopwatch', '-', '-', '-', '-', '-']);
    expect(dataRecordStandardsTableCells(rec(), formatDate)[1]).toEqual([
      'CAL-ELC-001', 'Digital Stopwatch / S/N - / -', 'n/a', 'None', '-',
    ]);
  });
});

// ── e. Two record standards ────────────────────────────────────────────────

describe('e. two record standards are ordered by record-standard id', () => {
  it('AB before SW, whatever the key order', () => {
    const other = stopwatch({ equipmentId: 'CAL-ELC-009', name: 'Timer' });
    const rec = speedRecord({ recordStandardSnapshots: { SW: stopwatch(), AB: other } });
    expect(certificateStandardsEntries(rec).map((e) => [e.kind, e.line.equipmentId])).toEqual([
      ['environment', 'CAL-TMP-001'],
      ['recordStandard', 'CAL-ELC-009'],
      ['recordStandard', 'CAL-ELC-001'],
      ['device', 'CAL-DMN-001'],
      ['device', 'CAL-DMN-002'],
    ]);
    const data = dataRecordStandardsTableCells(rec, formatDate);
    expect(data.slice(1, 3).map((row) => [row[0], row[2], row[3]])).toEqual([
      ['CAL-ELC-009', 'n/a', 'None'],
      ['CAL-ELC-001', 'n/a', 'None'],
    ]);
  });
});

// ── f. The six-line limit ──────────────────────────────────────────────────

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
const LAYOUTS: Array<[string, StandardsTableElement]> = [
  ['certificate', ELEMENT],
  ['certificate with manufacturer', { ...ELEMENT, showManufacturer: true }],
  ['data record', { ...ELEMENT, columnsLayout: 'dataRecord' }],
];

function devices(count: number): Record<string, ReferenceStandardSnapshot> {
  const map: Record<string, ReferenceStandardSnapshot> = {};
  for (let i = 0; i < count; i++) map[`d${i}`] = dialGauge(`CAL-DMN-00${i + 1}`, `DG-${i + 1}`);
  return map;
}

describe('f. the six-line limit counts the stopwatch', () => {
  it('thermometer + stopwatch + 5 devices: refused with tooManyStandardsMessage(7)', () => {
    const rec = speedRecord({ standardSnapshots: devices(5) });
    const message = tooManyStandardsMessage(7);
    expect(() => standardsTableCells(rec, formatDate)).toThrowError(message);
    expect(() => standardsTableManufacturerCells(rec, formatDate)).toThrowError(message);
    expect(() => dataRecordStandardsTableCells(rec, formatDate)).toThrowError(message);
    for (const [, element] of LAYOUTS) {
      expect(() => renderStandardsTable(makeFakePdf(), element, { record: rec }, helpers())).toThrowError(message);
    }
  });

  it('thermometer + stopwatch + 4 devices: six lines, every layout draws header + 6 rows', () => {
    const rec = speedRecord({ standardSnapshots: devices(4) });
    expect(standardsTableCells(rec, formatDate).every((row) => row[0] !== '')).toBe(true);
    expect(dataRecordStandardsTableCells(rec, formatDate)).toHaveLength(6);
    const columns = [5, 6, 5];
    LAYOUTS.forEach(([, element], i) => {
      const pdf = makeFakePdf();
      renderStandardsTable(pdf, element, { record: rec }, helpers());
      expect(pdf.calls.filter((c: any) => c.op === 'rect')).toHaveLength(7 * columns[i]);
    });
  });
});

// ── g. Force and Displacement records are unchanged ────────────────────────

const THERMO_FORCE: EnvironmentInstrumentSnapshot = {
  equipmentId: 'CAL-TMP-001',
  name: 'Thermo-Hygrometer',
  capacity: '-20 to 70 ℃',
  serialNumber: 'SMART1704050462A',
  dueDate: new Date(2026, 11, 4),
  capturedAt: new Date(2026, 9, 20),
} as EnvironmentInstrumentSnapshot;
const FRC_003 = loadCell('CAL-FRC-003', '66841', 'Tensile 2-20 kN', [2, 20],
  [0, -9.9843932910607, -0.0016699665217, -0.001309719197]);
const FRC_004 = loadCell('CAL-FRC-004', '66782', 'Tensile 10-100 kN', [10, 100],
  [0, -125.01507375942, -0.0013649195817, 0.0138082758396]);
const TEMPLATE = { directions: [{ id: 'C' }, { id: 'T' }] };

function forceRecord(extra: Partial<CalibrationRecord> = {}): CalibrationRecord {
  return {
    id: 'rec-force',
    environmentInstrument: THERMO_FORCE,
    standardSnapshots: { 'CAL-FRC-004:t': FRC_004, 'CAL-FRC-003:t': FRC_003 },
    directions: { T: { rows: [], reportUnit: 'kN' } },
    ...extra,
  } as unknown as CalibrationRecord;
}

function displacementRecord(extra: Partial<CalibrationRecord> = {}): CalibrationRecord {
  return {
    id: 'rec-displacement',
    environmentInstrument: thermometer(),
    standardSnapshots: { b: DMN_002, a: DMN_001 },
    reportUnit: 'mm',
    ...extra,
  } as unknown as CalibrationRecord;
}

describe('g. records without record standards print exactly as before', () => {
  it('Force: the data-record golden of phase54c1 (thermometer "n/a" at index 0, devices with equations)', () => {
    expect(dataRecordStandardsTableCells(forceRecord(), formatDate, TEMPLATE)).toEqual([
      ['CAL-TMP-001', 'Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 ℃', 'n/a', 'None', '04/12/2026'],
      ['CAL-FRC-003', 'Standard Load Cell / S/N 66841 / 2–20 kN',
        'Tensile 2-20 kN: y=0.000E+00 + -9.984E+00x + -1.670E-03x^2 + -1.310E-03x^3 (mV/V→kN)', 'None', '16/12/2026'],
      ['CAL-FRC-004', 'Standard Load Cell / S/N 66782 / 10–100 kN',
        'Tensile 10-100 kN: y=0.000E+00 + -1.250E+02x + -1.365E-03x^2 + 1.381E-02x^3 (mV/V→kN)', 'None', '16/12/2026'],
    ]);
  });

  it('kinds without record standards: environment, then devices only', () => {
    expect(certificateStandardsEntries(forceRecord()).map((e) => e.kind)).toEqual(['environment', 'device', 'device']);
    expect(certificateStandardsEntries(displacementRecord()).map((e) => e.kind)).toEqual(['environment', 'device', 'device']);
  });

  describe.each([
    ['Force', forceRecord],
    ['Displacement', displacementRecord],
  ])('%s', (_name, build) => {
    it('recordStandardSnapshots {} gives the same list and cells as the field absent', () => {
      const absent = build();
      const empty = build({ recordStandardSnapshots: {} });
      expect(certificateStandardsList(empty)).toEqual(certificateStandardsList(absent));
      expect(standardsTableCells(empty, formatDate)).toEqual(standardsTableCells(absent, formatDate));
      expect(standardsTableManufacturerCells(empty, formatDate)).toEqual(standardsTableManufacturerCells(absent, formatDate));
      expect(dataRecordStandardsTableCells(empty, formatDate, TEMPLATE))
        .toEqual(dataRecordStandardsTableCells(absent, formatDate, TEMPLATE));
    });

    it.each(LAYOUTS)('renderStandardsTable (%s): the same jsPDF calls, absent and {}', (_layout, element) => {
      const absentPdf = makeFakePdf();
      const emptyPdf = makeFakePdf();
      renderStandardsTable(absentPdf, element, { record: build(), recordTemplate: TEMPLATE }, helpers());
      renderStandardsTable(emptyPdf, element, { record: build({ recordStandardSnapshots: {} }), recordTemplate: TEMPLATE }, helpers());
      expect(emptyPdf.calls.length).toBeGreaterThan(0);
      expect(emptyPdf.calls).toEqual(absentPdf.calls);
    });
  });

  it('Displacement: the exact certificate and data-record cells', () => {
    expect(standardsTableCells(displacementRecord(), formatDate).slice(0, 3)).toEqual([
      ['Thermo-Hygrometer', '-20 to 70 C', 'SMART1704050462A', '04/12/2026', 'NIMT'],
      ['Dial gauge', '0–200 mm', 'DG-1', '16/12/2026', 'NIMT'],
      ['Dial gauge', '0–200 mm', 'DG-2', '16/12/2026', 'NIMT'],
    ]);
    expect(dataRecordStandardsTableCells(displacementRecord(), formatDate)).toEqual([
      ['CAL-TMP-001', 'Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 C', 'n/a', 'None', '04/12/2026'],
      ['CAL-DMN-001', 'Dial gauge / S/N DG-1 / 0–200 mm', EQ_DMN, 'None', '16/12/2026'],
      ['CAL-DMN-002', 'Dial gauge / S/N DG-2 / 0–200 mm', EQ_DMN, 'None', '16/12/2026'],
    ]);
  });
});
