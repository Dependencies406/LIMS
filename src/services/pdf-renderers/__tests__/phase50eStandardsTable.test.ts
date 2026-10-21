/**
 * phase50eStandardsTable.test.ts
 *
 * Phase 50E Task 4 — the certificate's Reference Standards table.
 *
 * What is proved here: the lines come from what the record froze
 * (certificateStandardsList), the temperature instrument first; a blank field
 * prints "-" and an absent due date too; a due date prints DD/MM/YYYY; the
 * element always draws a header row and SIX line rows, so unused lines stay
 * empty; a record with more than six standards is refused with the owner's
 * sentence instead of losing a device; a Job PDF carrying the element draws
 * nothing; and a Thai standard name is drawn with Sarabun.
 *
 * The fake jsPDF and the Thai-aware helper stub follow
 * phase50bDirectionRecordTable.test.ts.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  renderStandardsTable,
  standardsTableCells,
  tooManyStandardsMessage,
  STANDARDS_TABLE_COLUMN_PERCENTS,
  STANDARDS_TABLE_HEADERS,
  STANDARDS_TABLE_LINE_COUNT,
  STANDARDS_TABLE_ROW_COUNT,
} from '../renderStandardsTable';
import type { RendererHelpers } from '../rendererHelpers';
import type { StandardsTableElement } from '../../../modules/pdf-template-builder/types';
import type {
  CalibrationRecord,
  EnvironmentInstrumentSnapshot,
  ReferenceStandardSnapshot,
} from '../../../types';

const THAI = /[฀-๿]/;

// ── A fake jsPDF that records what was drawn ────────────────────────────────

interface FontCall {
  text: string;
  family: string | undefined;
  style: string;
  size: number;
}

function makePdf() {
  const texts: Array<{ s: string; x: number; y: number }> = [];
  const rects: Array<{ x: number; y: number; w: number; h: number }> = [];
  const fonts: string[] = [];
  let fontSize = 9;
  const pdf = {
    texts,
    rects,
    fonts,
    setFontSize: vi.fn((s: number) => { fontSize = s; }),
    getFontSize: () => fontSize,
    setFont: vi.fn((family: string) => { fonts.push(family); }),
    setTextColor: vi.fn(),
    setDrawColor: vi.fn(),
    setLineWidth: vi.fn(),
    setFillColor: vi.fn(),
    text: vi.fn((s: unknown, x: number, y: number) => {
      if (typeof s === 'string') texts.push({ s, x, y });
    }),
    rect: vi.fn((x: number, y: number, w: number, h: number) => { rects.push({ x, y, w, h }); }),
    line: vi.fn(),
    getTextWidth: (s: string) => String(s ?? '').length * fontSize * 0.5,
    internal: { pageSize: { width: 595, height: 842 } },
  };
  return pdf as any;
}

/** Mirrors pdfFontManager.applyFont: Thai text selects Sarabun. */
function makeHelpers(calls: FontCall[] = []): RendererHelpers {
  return {
    applyContentFont: (pdf, text, family, style, size) => {
      calls.push({ text, family, style, size });
      pdf.setFont(THAI.test(text) ? 'Sarabun' : (family ?? 'helvetica'));
      pdf.setFontSize(size);
    },
    normalizePdfText: (t: string) => t,
    // The renderer's own DD/MM/YYYY formatter, in miniature.
    formatDate: (value: unknown, format?: string) => {
      const date = value as Date;
      if (!(date instanceof Date) || format !== 'DD/MM/YYYY') return String(value ?? '');
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
    },
    wrapTextForCell: (text) => [String(text ?? '')],
  };
}

// ── Fixtures ────────────────────────────────────────────────────────────────

const THERMOMETER: EnvironmentInstrumentSnapshot = {
  equipmentId: 'eq-therm',
  name: 'Thermo-Hygrometer',
  capacity: '0 to 50 C',
  serialNumber: 'TH-1',
  dueDate: new Date(2027, 0, 31),
  traceability: 'NIMT',
  capturedAt: new Date(2026, 9, 1),
};

function standard(partial: Partial<ReferenceStandardSnapshot> & { equipmentId: string; equationId: string }): ReferenceStandardSnapshot {
  return {
    displayName: `${partial.equipmentName ?? 'Device'} — ${partial.equationId}`,
    equipmentCode: 'EQ',
    coefficients: [0, 1],
    inputUnit: 'mV/V',
    outputUnit: 'kN',
    capturedAt: new Date(2026, 9, 1),
    ...partial,
  } as ReferenceStandardSnapshot;
}

/** The thermometer, then two load cells: the three-line case. */
function threeLineRecord(): CalibrationRecord {
  return {
    id: 'rec-50e',
    environmentInstrument: THERMOMETER,
    standardSnapshots: {
      'eq-a:e1': standard({
        equipmentId: 'eq-a', equationId: 'e1', equipmentName: 'Load Cell A',
        rangeMin: 2, rangeMax: 20, outputUnit: 'kN',
        serialNumber: 'A-1', dueDate: new Date(2027, 1, 28), traceability: 'NIMT',
      }),
      // Nothing but the device: every printable field blank, no range, no due date.
      'eq-b:e1': standard({ equipmentId: 'eq-b', equationId: 'e1', equipmentName: 'Load Cell B' }),
    },
  } as unknown as CalibrationRecord;
}

function element(overrides: Partial<StandardsTableElement> = {}): StandardsTableElement {
  return {
    id: 'st', type: 'standards-table', x: 40, y: 500, width: 500, height: 112, fontSize: 9,
    ...overrides,
  } as StandardsTableElement;
}

const helpers = makeHelpers();

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

// ── The lines ───────────────────────────────────────────────────────────────

describe('standardsTableCells — what the six rows hold', () => {
  it('thermometer first, then the load cells by equipment id; blanks are "-"; due date DD/MM/YYYY', () => {
    const cells = standardsTableCells(threeLineRecord(), helpers.formatDate);
    expect(cells).toHaveLength(STANDARDS_TABLE_LINE_COUNT);
    expect(cells[0]).toEqual(['Thermo-Hygrometer', '0 to 50 C', 'TH-1', '31/01/2027', 'NIMT']);
    expect(cells[1]).toEqual(['Load Cell A', '2–20 kN', 'A-1', '28/02/2027', 'NIMT']);
    expect(cells[2]).toEqual(['Load Cell B', '-', '-', '-', '-']);
  });

  it('the lines a record does not fill stay empty — three standards leave three empty rows', () => {
    const cells = standardsTableCells(threeLineRecord(), helpers.formatDate);
    expect(cells.slice(3)).toEqual([
      ['', '', '', '', ''],
      ['', '', '', '', ''],
      ['', '', '', '', ''],
    ]);
  });

  it('a record with no standards at all gives six empty rows', () => {
    const cells = standardsTableCells({} as CalibrationRecord, helpers.formatDate);
    expect(cells).toHaveLength(STANDARDS_TABLE_LINE_COUNT);
    expect(cells.every((row) => row.every((cell) => cell === ''))).toBe(true);
  });

  it('a seventh standard is refused with the owner sentence, naming the count', () => {
    const snapshots: Record<string, ReferenceStandardSnapshot> = {};
    for (let i = 0; i < 7; i++) {
      snapshots[`eq-${i}:e1`] = standard({ equipmentId: `eq-${i}`, equationId: 'e1', equipmentName: `Device ${i}` });
    }
    const record = { standardSnapshots: snapshots } as unknown as CalibrationRecord;
    expect(() => standardsTableCells(record, helpers.formatDate)).toThrowError(
      'This record lists 7 reference standards; the certificate has room for 6.',
    );
    expect(tooManyStandardsMessage(7)).toBe('This record lists 7 reference standards; the certificate has room for 6.');
  });

  it('exactly six standards still print (the seventh is the first refusal)', () => {
    const snapshots: Record<string, ReferenceStandardSnapshot> = {};
    for (let i = 0; i < 6; i++) {
      snapshots[`eq-${i}:e1`] = standard({ equipmentId: `eq-${i}`, equationId: 'e1', equipmentName: `Device ${i}` });
    }
    const record = { standardSnapshots: snapshots } as unknown as CalibrationRecord;
    const cells = standardsTableCells(record, helpers.formatDate);
    expect(cells.map((row) => row[0])).toEqual(['Device 0', 'Device 1', 'Device 2', 'Device 3', 'Device 4', 'Device 5']);
  });
});

// ── The drawing ─────────────────────────────────────────────────────────────

describe('renderStandardsTable — the grid', () => {
  it('draws the Excel headers then the three filled lines, leaving the rest blank', () => {
    const pdf = makePdf();
    renderStandardsTable(pdf, element(), { record: threeLineRecord() }, helpers);

    expect(pdf.texts.map((t: { s: string }) => t.s)).toEqual([
      ...STANDARDS_TABLE_HEADERS,
      'Thermo-Hygrometer', '0 to 50 C', 'TH-1', '31/01/2027', 'NIMT',
      'Load Cell A', '2–20 kN', 'A-1', '28/02/2027', 'NIMT',
      'Load Cell B', '-', '-', '-', '-',
    ]);
  });

  it('header + the three used lines, five cells each, at height ÷ 7; no rows below them (Phase 51)', () => {
    const el = element({ x: 40, y: 500, width: 500, height: 112 });
    const pdf = makePdf();
    renderStandardsTable(pdf, el, { record: threeLineRecord() }, helpers);

    expect(pdf.rects).toHaveLength((1 + 3) * STANDARDS_TABLE_HEADERS.length);
    const rowHeight = 112 / STANDARDS_TABLE_ROW_COUNT;
    expect(pdf.rects.every((r: { h: number }) => Math.abs(r.h - rowHeight) < 1e-9)).toBe(true);

    // Rows run down from the element's own top, one after another.
    const rowTops = [...new Set(pdf.rects.map((r: { y: number }) => r.y))];
    expect(rowTops).toHaveLength(1 + 3);
    rowTops.forEach((top, i) => expect(top).toBeCloseTo(500 + rowHeight * i, 6));

    // Column widths are the fixed percentages of the element's width.
    const firstRow = pdf.rects.slice(0, 5);
    expect(firstRow.map((r: { w: number }) => r.w)).toEqual(
      STANDARDS_TABLE_COLUMN_PERCENTS.map((p) => (500 * p) / 100),
    );
    expect(firstRow[0].x).toBe(40);
    expect(firstRow[1].x).toBe(40 + (500 * 28) / 100);
  });

  it('a context with no record draws nothing at all (a Job PDF carrying the element)', () => {
    const pdf = makePdf();
    renderStandardsTable(pdf, element(), { jobNumber: 'J-1' }, helpers);
    expect(pdf.texts).toHaveLength(0);
    expect(pdf.rects).toHaveLength(0);
  });

  it('the header is bold and the lines are not', () => {
    const calls: FontCall[] = [];
    const pdf = makePdf();
    renderStandardsTable(pdf, element(), { record: threeLineRecord() }, makeHelpers(calls));

    const header = calls.filter((c) => (STANDARDS_TABLE_HEADERS as readonly string[]).includes(c.text));
    expect(header).toHaveLength(STANDARDS_TABLE_HEADERS.length);
    expect(header.every((c) => c.style === 'bold')).toBe(true);
    expect(calls.filter((c) => c.text === 'Thermo-Hygrometer').every((c) => c.style === 'normal')).toBe(true);
  });

  it('a Thai standard name is drawn with Sarabun; the Latin cells are not', () => {
    const thaiName = 'เครื่องวัดแรง';
    const record = {
      standardSnapshots: {
        'eq-a:e1': standard({ equipmentId: 'eq-a', equationId: 'e1', equipmentName: thaiName, serialNumber: 'A-1' }),
      },
    } as unknown as CalibrationRecord;

    const calls: FontCall[] = [];
    const pdf = makePdf();
    renderStandardsTable(pdf, element(), { record }, makeHelpers(calls));

    expect(calls.some((c) => c.text === thaiName)).toBe(true);
    expect(pdf.fonts).toContain('Sarabun');
    expect(pdf.fonts.filter((f: string) => f === 'Sarabun')).toHaveLength(1);
  });

  it('text wider than its column is shrunk toward 6 pt rather than wrapped', () => {
    const long = 'A traceability statement far too long for its column';
    const record = {
      standardSnapshots: {
        'eq-a:e1': standard({ equipmentId: 'eq-a', equationId: 'e1', equipmentName: 'Load Cell A', traceability: long }),
      },
    } as unknown as CalibrationRecord;

    const calls: FontCall[] = [];
    const pdf = makePdf();
    renderStandardsTable(pdf, element(), { record }, makeHelpers(calls));

    const sizes = calls.filter((c) => c.text === long).map((c) => c.size);
    expect(sizes[0]).toBe(9);
    expect(Math.min(...sizes)).toBe(6);
    // One line, once: never split across lines.
    expect(pdf.texts.filter((t: { s: string }) => t.s === long)).toHaveLength(1);
  });
});
