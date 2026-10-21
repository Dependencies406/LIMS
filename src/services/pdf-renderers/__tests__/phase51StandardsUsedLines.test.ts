/**
 * phase51StandardsUsedLines.test.ts
 *
 * Phase 51 Task 5 — the Reference Standards table draws the header and only
 * the lines that hold a standard. Row height stays height ÷ 7, so the drawn
 * rows sit exactly where they always did and the space below is blank (no
 * border, no empty rows). The limit of six and its refusal stay.
 *
 * The fake jsPDF and the helper stub follow phase50eStandardsTable.test.ts.
 */

import { describe, it, expect, vi } from 'vitest';
import {
  renderStandardsTable,
  standardsTableCells,
  STANDARDS_TABLE_HEADERS,
  STANDARDS_TABLE_LINE_COUNT,
  STANDARDS_TABLE_ROW_COUNT,
} from '../renderStandardsTable';
import type { RendererHelpers } from '../rendererHelpers';
import type { StandardsTableElement } from '../../../modules/pdf-template-builder/types';
import type { CalibrationRecord, ReferenceStandardSnapshot } from '../../../types';

function makePdf() {
  const texts: string[] = [];
  const rects: Array<{ x: number; y: number; w: number; h: number }> = [];
  let fontSize = 9;
  return {
    texts,
    rects,
    setFontSize: vi.fn((s: number) => { fontSize = s; }),
    getFontSize: () => fontSize,
    setFont: vi.fn(),
    setTextColor: vi.fn(),
    setDrawColor: vi.fn(),
    setLineWidth: vi.fn(),
    setFillColor: vi.fn(),
    text: vi.fn((s: unknown) => { if (typeof s === 'string') texts.push(s); }),
    rect: vi.fn((x: number, y: number, w: number, h: number) => { rects.push({ x, y, w, h }); }),
    line: vi.fn(),
    getTextWidth: (s: string) => String(s ?? '').length * fontSize * 0.5,
    internal: { pageSize: { width: 595, height: 842 } },
  } as any;
}

const helpers: RendererHelpers = {
  applyContentFont: (pdf, _text, family, _style, size) => {
    pdf.setFont(family ?? 'helvetica');
    pdf.setFontSize(size);
  },
  normalizePdfText: (t: string) => t,
  formatDate: (value: unknown) => String(value ?? ''),
  wrapTextForCell: (text) => [String(text ?? '')],
};

function standard(i: number): ReferenceStandardSnapshot {
  return {
    equipmentId: `eq-${i}`,
    equationId: 'e1',
    equipmentName: `Device ${i}`,
    displayName: `Device ${i} — e1`,
    equipmentCode: 'EQ',
    coefficients: [0, 1],
    inputUnit: 'mV/V',
    outputUnit: 'kN',
    serialNumber: `sn-${i}`,
    capturedAt: new Date(2026, 9, 1),
  } as ReferenceStandardSnapshot;
}

function recordWith(count: number): CalibrationRecord {
  const standardSnapshots: Record<string, ReferenceStandardSnapshot> = {};
  for (let i = 0; i < count; i++) standardSnapshots[`eq-${i}:e1`] = standard(i);
  return { id: 'rec-51', standardSnapshots } as unknown as CalibrationRecord;
}

const ELEMENT = { id: 'st', type: 'standards-table', x: 40, y: 500, width: 500, height: 112, fontSize: 9 } as StandardsTableElement;
const ROW_HEIGHT = 112 / 7;
const COLUMNS = STANDARDS_TABLE_HEADERS.length;

function draw(count: number) {
  const pdf = makePdf();
  renderStandardsTable(pdf, ELEMENT, { record: recordWith(count) }, helpers);
  return pdf;
}

describe('Reference Standards: header + only the used lines (Phase 51)', () => {
  it('row height is still height ÷ 7', () => {
    expect(STANDARDS_TABLE_ROW_COUNT).toBe(7);
  });

  it('2 standards → 15 rects (3 rows × 5) at row height 112/7, from the element top down', () => {
    const pdf = draw(2);
    expect(pdf.rects).toHaveLength(3 * COLUMNS);
    expect(pdf.rects.every((r: { h: number }) => Math.abs(r.h - ROW_HEIGHT) < 1e-9)).toBe(true);
    const tops = [...new Set(pdf.rects.map((r: { y: number }) => r.y))];
    expect(tops).toHaveLength(3);
    tops.forEach((top, i) => expect(top).toBeCloseTo(500 + ROW_HEIGHT * i, 9));
    // Nothing is drawn below the last used line.
    expect(Math.max(...pdf.rects.map((r: { y: number; h: number }) => r.y + r.h))).toBeCloseTo(500 + 3 * ROW_HEIGHT, 9);
    expect(pdf.texts).toEqual([
      ...STANDARDS_TABLE_HEADERS,
      'Device 0', '-', 'sn-0', '-', '-',
      'Device 1', '-', 'sn-1', '-', '-',
    ]);
  });

  it('6 standards → 35 rects (the full seven rows)', () => {
    const pdf = draw(6);
    expect(pdf.rects).toHaveLength(7 * COLUMNS);
    expect(Math.max(...pdf.rects.map((r: { y: number; h: number }) => r.y + r.h))).toBeCloseTo(500 + 112, 9);
  });

  it('no standards → the header row only', () => {
    const pdf = draw(0);
    expect(pdf.rects).toHaveLength(COLUMNS);
    expect(pdf.texts).toEqual([...STANDARDS_TABLE_HEADERS]);
  });

  it('7 standards → the existing refusal, nothing drawn', () => {
    const pdf = makePdf();
    expect(() => renderStandardsTable(pdf, ELEMENT, { record: recordWith(7) }, helpers)).toThrowError(
      'This record lists 7 reference standards; the certificate has room for 6.',
    );
    expect(pdf.rects).toHaveLength(0);
  });

  it('standardsTableCells still pads to six rows (other callers read it)', () => {
    expect(standardsTableCells(recordWith(2), helpers.formatDate)).toHaveLength(STANDARDS_TABLE_LINE_COUNT);
  });
});
