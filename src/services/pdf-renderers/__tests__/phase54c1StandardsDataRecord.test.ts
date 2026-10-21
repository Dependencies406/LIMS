/**
 * phase54c1StandardsDataRecord.test.ts
 *
 * Phase 54C1 Task 5.5 — the Reference Standards element's 'dataRecord'
 * layout: the Excel RawData "Usage Standard Reference" columns, from the same
 * frozen lines the certificate prints, with each cell wrapped to its width.
 *
 * Goldens are the prompt's, from the Force workbook (coefficients from
 * docs/completed/PHASE_49I_GUIDE_FORCE_TEMPLATE.md:765-768), with the owner's
 * decisions: a force device's Capacity is the range(s) used, dates print
 * DD/MM/YYYY, and with no reporting unit known a real output unit prints
 * "<unit> → -" (owner ruling 2026-10-21).
 *
 * The recording fake jsPDF follows phase51StandardsUsedLines.test.ts; the
 * wrap test also runs on the real jsPDF, whose Helvetica widths are real.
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

import { jsPDF } from 'jspdf';
import {
  dataRecordStandardsTableCells,
  renderStandardsTable,
  standardsTableCells,
  STANDARDS_TABLE_DATA_RECORD_HEADERS,
  STANDARDS_TABLE_DATA_RECORD_PERCENTS,
  STANDARDS_TABLE_HEADERS,
} from '../renderStandardsTable';
import { pdfTemplateRenderer } from '../../pdfTemplateRenderer';
import type { RendererHelpers } from '../rendererHelpers';
import type { StandardsTableElement } from '../../../modules/pdf-template-builder/types';
import type { CalibrationRecord, EnvironmentInstrumentSnapshot, ReferenceStandardSnapshot } from '../../../types';

const helpers = (): RendererHelpers => (pdfTemplateRenderer as any).getRendererHelpers();

// ── The golden record: thermometer, CAL-FRC-003 and CAL-FRC-004 ───────────

const THERMOMETER: EnvironmentInstrumentSnapshot = {
  equipmentId: 'CAL-TMP-001',
  name: 'Thermo-Hygrometer',
  capacity: '-20 to 70 ℃',
  serialNumber: 'SMART1704050462A',
  dueDate: new Date(2026, 11, 4),
  capturedAt: new Date(2026, 9, 20),
} as EnvironmentInstrumentSnapshot;

function loadCell(
  equipmentId: string,
  serialNumber: string,
  equation: string,
  range: [number, number],
  coefficients: number[],
  overrides: Partial<ReferenceStandardSnapshot> = {},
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
    ...overrides,
  } as ReferenceStandardSnapshot;
}

const FRC_003 = loadCell('CAL-FRC-003', '66841', 'Tensile 2-20 kN', [2, 20],
  [0, -9.9843932910607, -0.0016699665217, -0.001309719197]);
const FRC_004 = loadCell('CAL-FRC-004', '66782', 'Tensile 10-100 kN', [10, 100],
  [0, -125.01507375942, -0.0013649195817, 0.0138082758396]);

const TEMPLATE = { directions: [{ id: 'C' }, { id: 'T' }] };

function goldenRecord(overrides: Partial<CalibrationRecord> = {}): CalibrationRecord {
  return {
    id: 'rec-54c1',
    environmentInstrument: THERMOMETER,
    standardSnapshots: { 'CAL-FRC-004:t': FRC_004, 'CAL-FRC-003:t': FRC_003 },
    // Only Tension was performed: the record holds no 'C'.
    directions: { T: { rows: [], reportUnit: 'kN' } },
    ...overrides,
  } as unknown as CalibrationRecord;
}

const EQ_003 = 'Tensile 2-20 kN: y=0.000E+00 + -9.984E+00x + -1.670E-03x^2 + -1.310E-03x^3 (mV/V→kN)';
const EQ_004 = 'Tensile 10-100 kN: y=0.000E+00 + -1.250E+02x + -1.365E-03x^2 + 1.381E-02x^3 (mV/V→kN)';

// ── 1. The cells ───────────────────────────────────────────────────────────

describe('dataRecordStandardsTableCells — the golden lines', () => {
  it('headers and percents are the Excel RawData block\'s', () => {
    expect([...STANDARDS_TABLE_DATA_RECORD_HEADERS]).toEqual([
      'Standard ID',
      'Name / Serial No. / Capacity',
      'Conversion Equation Coefficient (Input→Output Unit)',
      'Unit Conversion Used',
      'Due Date (Next Cal.)',
    ]);
    expect([...STANDARDS_TABLE_DATA_RECORD_PERCENTS]).toEqual([13, 18, 43, 13, 13]);
  });

  it('thermometer, CAL-FRC-003 and CAL-FRC-004 give exactly the expected cells', () => {
    expect(dataRecordStandardsTableCells(goldenRecord(), helpers().formatDate, TEMPLATE)).toEqual([
      ['CAL-TMP-001', 'Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 ℃', 'n/a', 'None', '04/12/2026'],
      ['CAL-FRC-003', 'Standard Load Cell / S/N 66841 / 2–20 kN', EQ_003, 'None', '16/12/2026'],
      ['CAL-FRC-004', 'Standard Load Cell / S/N 66782 / 10–100 kN', EQ_004, 'None', '16/12/2026'],
    ]);
  });

  it('one device with two equations: both, in equation-id order, joined "; ", units once', () => {
    const compressive = loadCell('CAL-FRC-004', '66782', 'Compressive 10-100 kN', [10, 100],
      [0, 125.1, 0.0013, -0.0138]);
    const rec = goldenRecord({ standardSnapshots: { x: FRC_004, y: compressive } });
    const [, frc004] = dataRecordStandardsTableCells(rec, helpers().formatDate, TEMPLATE);
    expect(frc004[2]).toBe(
      'Compressive 10-100 kN: y=0.000E+00 + 1.251E+02x + 1.300E-03x^2 + -1.380E-02x^3; '
      + 'Tensile 10-100 kN: y=0.000E+00 + -1.250E+02x + -1.365E-03x^2 + 1.381E-02x^3 (mV/V→kN)',
    );
    // Capacity = the range used, printed once.
    expect(frc004[1]).toBe('Standard Load Cell / S/N 66782 / 10–100 kN');
  });

  it('a snapshot from before 49H (no equipmentName) keeps its whole displayName as the equation name', () => {
    const old = { ...FRC_003, equipmentName: undefined } as ReferenceStandardSnapshot;
    const [row] = dataRecordStandardsTableCells({ standardSnapshots: { a: old } } as unknown as CalibrationRecord, helpers().formatDate);
    expect(row[2].startsWith('Standard Load Cell — Tensile 2-20 kN: y=0.000E+00')).toBe(true);
  });

  it('missing serial, range and due date print "-"', () => {
    const bare = { ...FRC_003, serialNumber: undefined, rangeMin: undefined, dueDate: undefined } as ReferenceStandardSnapshot;
    const [row] = dataRecordStandardsTableCells({ standardSnapshots: { a: bare } } as unknown as CalibrationRecord, helpers().formatDate);
    expect(row[1]).toBe('Standard Load Cell / S/N - / -');
    expect(row[4]).toBe('-');
  });

  it('more than six standards: the certificate\'s refusal', () => {
    const many: Record<string, ReferenceStandardSnapshot> = {};
    for (let i = 0; i < 7; i++) many[`s${i}`] = loadCell(`CAL-FRC-10${i}`, `${i}`, 'Tensile 2-20 kN', [2, 20], [0, 1]);
    expect(() => dataRecordStandardsTableCells({ standardSnapshots: many } as unknown as CalibrationRecord, helpers().formatDate))
      .toThrowError('This record lists 7 reference standards; the certificate has room for 6.');
  });
});

describe('Unit Conversion Used', () => {
  const kgf = loadCell('CAL-FRC-009', '1', 'Tensile 1000 kgF', [100, 1000], [0, 1], { outputUnit: 'kgF' });
  const cell = (rec: Partial<CalibrationRecord>, template?: { directions?: Array<{ id: string }> }) =>
    dataRecordStandardsTableCells({ standardSnapshots: { a: kgf }, ...rec } as unknown as CalibrationRecord, helpers().formatDate, template)[0][3];

  it('a kgF-output standard on a kN record prints "kgF → kN"', () => {
    expect(cell({ directions: { T: { rows: [], reportUnit: 'kN' } } } as never, TEMPLATE)).toBe('kgF → kN');
  });

  it('the FIRST performed direction in template order decides; an unperformed one is skipped', () => {
    const directions = { T: { rows: [], reportUnit: 'kgF' }, C: { rows: [], reportUnit: 'kN' } };
    // Template order C, T: C is first and performed → compare with kN.
    expect(cell({ directions } as never, TEMPLATE)).toBe('kgF → kN');
    // Template order T, C → compare with kgF → no conversion.
    expect(cell({ directions } as never, { directions: [{ id: 'T' }, { id: 'C' }] })).toBe('None');
  });

  it('a template without directions compares with the record\'s reportUnit', () => {
    expect(cell({ reportUnit: 'kgF' } as never)).toBe('None');
    expect(cell({ reportUnit: 'kN' } as never)).toBe('kgF → kN');
  });

  it('no reporting unit known: "kgF → -" (owner ruling); a blank or "-" output unit is "None"', () => {
    expect(cell({})).toBe('kgF → -');
    const blank = { ...kgf, outputUnit: '' };
    const dash = { ...kgf, outputUnit: '-' };
    expect(dataRecordStandardsTableCells({ standardSnapshots: { a: blank } } as unknown as CalibrationRecord, helpers().formatDate)[0][3]).toBe('None');
    expect(dataRecordStandardsTableCells({ standardSnapshots: { a: dash } } as unknown as CalibrationRecord, helpers().formatDate)[0][3]).toBe('None');
  });
});

// ── 2. Drawing ─────────────────────────────────────────────────────────────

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

describe("renderStandardsTable — 'dataRecord'", () => {
  it('draws the RawData header and one row per standard at the RawData widths', () => {
    const pdf = makeFakePdf();
    renderStandardsTable(pdf, { ...ELEMENT, columnsLayout: 'dataRecord' }, { record: goldenRecord(), recordTemplate: TEMPLATE }, helpers());
    const rects = pdf.calls.filter((c: any) => c.op === 'rect').map((c: any) => c.args as number[]);
    // Header + 3 standards, five columns each.
    expect(rects).toHaveLength(4 * 5);
    const widths = rects.slice(0, 5).map((r: number[]) => r[2]);
    widths.forEach((w: number, i: number) => expect(w).toBeCloseTo((770 * STANDARDS_TABLE_DATA_RECORD_PERCENTS[i]) / 100, 9));
    rects.forEach((r: number[]) => expect(r[3]).toBeCloseTo(315 / 7, 9));

    const drawn = pdf.calls.filter((c: any) => c.op === 'text').map((c: any) => String(c.args[0])).join(' ');
    expect(drawn).toContain('Standard ID');
    expect(drawn).toContain('CAL-FRC-003');
    expect(drawn).toContain('16/12/2026');
  });

  it('the long two-equation cell wraps and no text is clipped at 9 pt in a 770 pt-wide element (real jsPDF)', () => {
    const compressive = loadCell('CAL-FRC-004', '66782', 'Compressive 10-100 kN', [10, 100],
      [0, 125.01507375942, 0.0013649195817, -0.0138082758396]);
    const rec = goldenRecord({ standardSnapshots: { a: FRC_003, b: FRC_004, c: compressive } });
    const expected = dataRecordStandardsTableCells(rec, helpers().formatDate, TEMPLATE)[2][2];

    const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
    const drawnText: Array<{ text: string; size: number }> = [];
    const realText = pdf.text.bind(pdf);
    vi.spyOn(pdf, 'text').mockImplementation(((text: string, x: number, y: number, ...rest: unknown[]) => {
      drawnText.push({ text, size: pdf.getFontSize() });
      return (realText as any)(text, x, y, ...rest);
    }) as any);
    const clip = vi.spyOn(pdf as any, 'clip');

    renderStandardsTable(pdf, { ...ELEMENT, columnsLayout: 'dataRecord' }, { record: rec, recordTemplate: TEMPLATE }, helpers());

    expect(clip).not.toHaveBeenCalled();
    // Every line drawn — the long cell included — is at the element's 9 pt.
    expect(drawnText.every((d) => d.size === 9)).toBe(true);
    // The long cell is split over several lines that rejoin to the whole text, nothing lost.
    const start = drawnText.findIndex((d) => expected.startsWith(d.text) && d.text.startsWith('Compressive'));
    expect(start).toBeGreaterThanOrEqual(0);
    const pieces: string[] = [];
    for (let i = start; pieces.join(' ').length < expected.length && i < drawnText.length; i++) pieces.push(drawnText[i].text);
    expect(pieces.length).toBeGreaterThan(1);
    expect(pieces.join(' ')).toBe(expected);
    // Lines break at spaces only: no coefficient is split at its "E-" / "E+".
    for (const piece of pieces) expect(piece).not.toMatch(/E[-+]$/);
    // Each line fits its cell: 43% of 770 less 3 pt padding each side.
    const inner = (770 * 43) / 100 - 6;
    pdf.setFontSize(9);
    for (const piece of pieces) expect(pdf.getTextWidth(piece)).toBeLessThanOrEqual(inner);
  });

  it('a single word wider than its cell is still broken to fit (no text lost)', () => {
    const pdf = makeFakePdf();
    // 200 pt wide: the Name column is 36 pt (30 pt inside the padding).
    const rec = { id: 'r', environmentInstrument: { ...THERMOMETER, name: 'X', capacity: 'Y' } } as unknown as CalibrationRecord;
    renderStandardsTable(pdf, { ...ELEMENT, width: 200, height: 700, columnsLayout: 'dataRecord' }, { record: rec }, helpers());
    // Each text call with the font size it was drawn at.
    const drawn: Array<{ text: string; size: number }> = [];
    let size = 9;
    for (const c of pdf.calls) {
      if (c.op === 'setFontSize') size = c.args[0] as number;
      if (c.op === 'text') drawn.push({ text: String(c.args[0]), size });
    }
    const headerText = STANDARDS_TABLE_DATA_RECORD_HEADERS.join('').replace(/ /g, '');
    const all = drawn.map((d) => d.text).join('').replace(/ /g, '');
    expect(all.startsWith(headerText)).toBe(true);
    // The row, every character there, in order: nothing lost to the narrow cells.
    expect(all.slice(headerText.length)).toBe('CAL-TMP-001X/S/NSMART1704050462A/Yn/aNone04/12/2026');
    // "SMART1704050462A" (72 pt at 9 pt, 48 pt at 6 pt) cannot fit 30 pt whole, so it was broken.
    expect(drawn.some((d) => d.text === 'SMART1704050462A')).toBe(false);
    // And every piece fits the 30 pt inside of the Name column at the size it was drawn.
    const namePieces = drawn.filter((d) => 'X/S/NSMART1704050462A/Y'.includes(d.text.replace(/ /g, '')) && d.text.length > 2);
    for (const d of namePieces) expect(d.text.length * d.size * 0.5).toBeLessThanOrEqual(30);
  });

  it('a cell too long for its row at 6 pt is clipped to the cell, drawn from the top', () => {
    const pdf = makeFakePdf();
    pdf.saveGraphicsState = vi.fn(() => pdf.calls.push({ op: 'save', args: [] }));
    pdf.clip = vi.fn(() => pdf.calls.push({ op: 'clip', args: [] }));
    pdf.discardPath = vi.fn();
    pdf.restoreGraphicsState = vi.fn(() => pdf.calls.push({ op: 'restore', args: [] }));
    // 70 pt high: rows of 10 pt hold one 6 pt line at most.
    renderStandardsTable(pdf, { ...ELEMENT, height: 70, columnsLayout: 'dataRecord' }, { record: goldenRecord(), recordTemplate: TEMPLATE }, helpers());
    expect(pdf.clip).toHaveBeenCalled();
    const sizes = pdf.calls.filter((c: any) => c.op === 'setFontSize').map((c: any) => c.args[0] as number);
    expect(Math.min(...sizes)).toBe(6);
  });
});

describe("renderStandardsTable — 'certificate' and absent are unchanged", () => {
  it("'certificate' draws call-for-call what an element without the field draws", () => {
    const plain = makeFakePdf();
    const certificate = makeFakePdf();
    renderStandardsTable(plain, ELEMENT, { record: goldenRecord(), recordTemplate: TEMPLATE }, helpers());
    renderStandardsTable(certificate, { ...ELEMENT, columnsLayout: 'certificate' }, { record: goldenRecord(), recordTemplate: TEMPLATE }, helpers());
    expect(certificate.calls).toEqual(plain.calls);

    const texts = plain.calls.filter((c: any) => c.op === 'text').map((c: any) => String(c.args[0]));
    const cells = standardsTableCells(goldenRecord(), helpers().formatDate).slice(0, 3).flat();
    expect(texts).toEqual([...STANDARDS_TABLE_HEADERS, ...cells.map((t) => helpers().normalizePdfText(t))]);
  });
});
