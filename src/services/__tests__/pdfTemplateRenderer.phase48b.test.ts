/**
 * Phase 48B — Thai text and tables in Job, Staff and Document PDFs.
 *
 * The mock jsPDF records every text()/rect() call with the font that was
 * active and the physical page it landed on, so these tests read the drawn
 * geometry back and compare it with what the measure pass planned.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { PdfTemplate, EquipmentTableElement, DocumentsTableElement } from '../../modules/pdf-template-builder/types';
import { EQUIPMENT_TABLE_DEFAULT_COLUMNS, DOCUMENTS_TABLE_DEFAULT_COLUMNS } from '../../modules/pdf-template-builder/types';

const hoisted = vi.hoisted(() => ({
  page: 0,
  texts: [] as Array<{ s: string; x: number; y: number; font: string; page: number }>,
  rects: [] as Array<{ x: number; y: number; w: number; h: number; style?: string; page: number }>,
  documentList: vi.fn(),
}));

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => {
    let font = 'helvetica';
    return {
      setFontSize: vi.fn(),
      setFont: vi.fn((family: string) => { font = family; }),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      text: vi.fn((s: unknown, x: number, y: number) => {
        if (typeof s === 'string') hoisted.texts.push({ s, x, y, font, page: hoisted.page });
      }),
      addPage: vi.fn(() => { hoisted.page += 1; }),
      rect: vi.fn((x: number, y: number, w: number, h: number, style?: string) => {
        hoisted.rects.push({ x, y, w, h, style, page: hoisted.page });
      }),
      line: vi.fn(),
      addFileToVFS: vi.fn(),
      addFont: vi.fn(),
      output: vi.fn(() => ({ arraybuffer: new ArrayBuffer(0) })),
      getTextWidth: (s: string) => Math.max(4, String(s).length * 4.5),
      internal: { pageSize: { width: 595, height: 842 } },
    };
  }),
}));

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
  documentIndexService: { list: () => hoisted.documentList() },
}));

import jsPDF from 'jspdf';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import { pdfFontManager } from '../pdfFontManager';

const THAI = /[฀-๿]/;

function template(elements: any[]): PdfTemplate {
  return {
    name: 'Phase 48B',
    description: '',
    pageSize: 'A4',
    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements }],
    elements: [],
  } as PdfTemplate;
}

async function render(elements: any[], data: Record<string, unknown>) {
  hoisted.page = 0;
  hoisted.texts = [];
  hoisted.rects = [];
  return pdfTemplateRenderer.renderTemplateWithContext(template(elements), data as any);
}

/** A fresh mock jsPDF with Sarabun registered, for calling a measure pass directly. */
async function measurePdf() {
  const pdf = new (jsPDF as any)();
  await pdfFontManager.ensureFontsReadyForPdf(pdf);
  return pdf;
}

/** Fill rects whose left edge is the table's left edge, grouped by page: [header, ...rows]. */
function firstColumnFillRects(x: number, minY: number, maxY: number) {
  const byPage = new Map<number, Array<{ y: number; h: number }>>();
  for (const r of hoisted.rects) {
    if (r.style !== 'F' || Math.abs(r.x - x) > 1e-9 || r.y < minY || r.y > maxY) continue;
    if (!byPage.has(r.page)) byPage.set(r.page, []);
    byPage.get(r.page)!.push({ y: r.y, h: r.h });
  }
  return [...byPage.entries()].sort((a, b) => a[0] - b[0]).map(([, rs]) => rs);
}

function equipmentColumns(ids: string[], widths: Record<string, number> = {}) {
  return EQUIPMENT_TABLE_DEFAULT_COLUMNS.map((def, idx) => ({
    id: def.id,
    label: def.label,
    visible: ids.includes(def.id),
    width: widths[def.id] ?? def.defaultWidth,
    align: 'left' as const,
    order: idx,
  }));
}

function documentColumns(ids: string[] | 'all') {
  return DOCUMENTS_TABLE_DEFAULT_COLUMNS.map((def, idx) => ({
    id: def.id,
    label: def.label,
    visible: ids === 'all' || ids.includes(def.id),
    width: def.defaultWidth,
    align: 'left' as const,
    order: idx,
  }));
}

function docItem(i: number, overrides: Record<string, unknown> = {}) {
  return {
    id: `d${i}`,
    documentCode: `DOC-${String(i).padStart(3, '0')}`,
    type: 'Quality Procedure',
    revisionNumber: '01',
    documentName: `Document ${i}`,
    tags: [],
    effectiveDate: new Date('2024-06-01'),
    source: { kind: 'pdf', storagePath: '/p/a.pdf', url: 'https://x/a.pdf', fileName: `File${i}.pdf` },
    ...overrides,
  };
}

function trainingRecord(i: number, overrides: Record<string, unknown> = {}) {
  return {
    id: `t${i}`,
    staffId: 's1',
    staffName: 'Staff One',
    courseName: `Course-${String(i).padStart(2, '0')}`,
    trainingFormat: 'Internal',
    duration: '1 day',
    organizer: 'Lab',
    status: 'Completed',
    completionDate: '2024-01-15',
    ...overrides,
  };
}

function trainingTable(overrides: Record<string, unknown> = {}) {
  return {
    id: 'tt',
    type: 'training-table',
    x: 40,
    y: 100,
    width: 500,
    height: 200,
    fontSize: 9,
    headerFontSize: 9,
    columns: [
      { id: 'courseName', label: 'Course', visible: true, width: 140, align: 'left', order: 0 },
      { id: 'status', label: 'Status', visible: true, width: 55, align: 'left', order: 1 },
    ],
    ...overrides,
  };
}

describe('Phase 48B — PDF tables and Thai text', () => {
  beforeEach(() => {
    hoisted.documentList.mockReset();
    hoisted.documentList.mockResolvedValue([]);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
  });

  describe('equipment table', () => {
    it('a Thai name draws with Sarabun', async () => {
      const el = {
        id: 'eq', type: 'equipment-table', x: 40, y: 100, width: 500, height: 300,
        columns: equipmentColumns(['no', 'name', 'model']), paginationMode: 'dynamic',
      } as unknown as EquipmentTableElement;
      await render([el], { equipment: [{ name: 'เครื่องทดสอบแรงดึง', model: 'UTM-100' }] });

      const thai = hoisted.texts.filter((t) => THAI.test(t.s));
      expect(thai.length).toBeGreaterThan(0);
      expect(thai.every((t) => t.font === 'Sarabun')).toBe(true);
      expect(thai.map((t) => t.s).join('')).toBe('เครื่องทดสอบแรงดึง');
    });

    it('default columns in a 500pt table: every cell ends at or before x + 500', async () => {
      const el = {
        id: 'eq', type: 'equipment-table', x: 40, y: 100, width: 500, height: 300,
        columns: equipmentColumns(EQUIPMENT_TABLE_DEFAULT_COLUMNS.map((c) => c.id)), paginationMode: 'dynamic',
      } as unknown as EquipmentTableElement;
      await render([el], { equipment: [{ name: 'Load cell', model: 'LC-5', serialNumber: 'SN-1' }] });

      expect(hoisted.rects.length).toBeGreaterThan(0);
      for (const r of hoisted.rects) {
        expect(r.x + r.w).toBeLessThanOrEqual(540 + 1e-6);
      }
      for (const t of hoisted.texts) {
        expect(t.x).toBeLessThanOrEqual(540);
      }
      // All 11 columns are still drawn (scaled, not dropped).
      const headerCells = hoisted.rects.filter((r) => r.style === 'F' && r.y === 100);
      expect(headerCells).toHaveLength(11);
      expect(headerCells.reduce((s, r) => s + r.w, 0)).toBeCloseTo(500, 6);
    });

    it('columns that already fit keep their widths', async () => {
      const el = {
        id: 'eq', type: 'equipment-table', x: 40, y: 100, width: 500, height: 300,
        columns: equipmentColumns(['no', 'name', 'model'], { no: 30, name: 150, model: 120 }), paginationMode: 'dynamic',
      } as unknown as EquipmentTableElement;
      await render([el], { equipment: [{ name: 'Load cell', model: 'LC-5' }] });

      const headerCells = hoisted.rects.filter((r) => r.style === 'F' && r.y === 100);
      expect(headerCells.map((r) => r.w)).toEqual([30, 150, 120]);
    });

    it('measured row heights equal drawn row heights, header and rows, Thai and non-Thai', async () => {
      // No headerFontSize and no headerStyle.bold: before Phase 48B the measure
      // pass used 10pt/normal while the draw used 9pt/bold. Thai only appears
      // in rows that land on a LATER page, so a slice-based font sample would
      // give page 1 different line heights from the plan.
      const el = {
        id: 'eq', type: 'equipment-table', x: 40, y: 100, width: 400, height: 150,
        fontSize: 9, headerStyle: { backgroundColor: '#eeeeee' },
        columns: equipmentColumns(['no', 'name', 'model'], { no: 28, name: 160, model: 120 }),
        paginationMode: 'dynamic',
      } as unknown as EquipmentTableElement;
      const equipment = Array.from({ length: 20 }, (_, i) => ({
        name: i >= 12 && i <= 14
          ? 'เครื่องทดสอบแรงดึงและแรงอัดสำหรับห้องปฏิบัติการสอบเทียบ'
          : i % 4 === 0 ? `Universal testing machine number ${i} with a long description` : `EQ-${i}`,
        model: `M-${i}`,
      }));

      const measured = (pdfTemplateRenderer as any).measureEquipmentTableHeights(await measurePdf(), el, { equipment });
      await render([el], { equipment });

      const pages = firstColumnFillRects(40, 100, 100 + 150);
      expect(pages.length).toBeGreaterThan(1);
      const drawnRows: number[] = [];
      for (const rects of pages) {
        const [header, ...rows] = rects;
        expect(header.y).toBe(100);
        expect(header.h).toBeCloseTo(measured.headerHeight, 9);
        drawnRows.push(...rows.map((r) => r.h));
        // Each page's drawn content fits the planned viewport.
        expect(header.h + rows.reduce((s, r) => s + r.h, 0)).toBeLessThanOrEqual(150 + 1e-9);
      }
      expect(drawnRows).toHaveLength(20);
      drawnRows.forEach((h, i) => expect(h).toBeCloseTo(measured.rowHeights[i], 9));
      // Every equipment row drawn exactly once, ordinals continuous.
      for (let i = 0; i < 20; i++) {
        expect(hoisted.texts.filter((t) => t.s === `M-${i}`)).toHaveLength(1);
        expect(hoisted.texts.filter((t) => t.s === String(i + 1) && t.x === 44)).toHaveLength(1);
      }
    });
  });

  describe('documents table', () => {
    it('default columns fit inside the table width', async () => {
      const el = {
        id: 'docs', type: 'documents-table', x: 40, y: 100, width: 500, height: 300,
        columns: documentColumns('all'), paginationMode: 'dynamic',
        dataSource: { type: 'documentIndex', key: 'documentIndex.list' },
      } as unknown as DocumentsTableElement;
      await render([el], { documentIndexItems: [docItem(1)] });

      expect(hoisted.rects.length).toBeGreaterThan(0);
      for (const r of hoisted.rects) {
        expect(r.x + r.w).toBeLessThanOrEqual(540 + 1e-6);
      }
      const headerCells = hoisted.rects.filter((r) => r.style === 'F' && r.y === 100);
      expect(headerCells).toHaveLength(8);
      expect(headerCells.reduce((s, r) => s + r.w, 0)).toBeCloseTo(500, 6);
    });

    it('measured row heights equal drawn row heights when Thai only appears on a later page', async () => {
      const el = {
        id: 'docs', type: 'documents-table', x: 40, y: 100, width: 400, height: 120,
        columns: documentColumns(['documentCode', 'documentName']), paginationMode: 'dynamic',
        dataSource: { type: 'documentIndex', key: 'documentIndex.list' },
      } as unknown as DocumentsTableElement;
      const items = Array.from({ length: 15 }, (_, i) =>
        docItem(i, i >= 10 ? { documentName: 'ขั้นตอนการปฏิบัติงานสอบเทียบเครื่องมือวัด' } : {}));

      const measured = (pdfTemplateRenderer as any).measureDocumentsTableHeights(await measurePdf(), el, { documentIndexItems: items });
      await render([el], { documentIndexItems: items });

      const pages = firstColumnFillRects(40, 100, 220);
      expect(pages.length).toBeGreaterThan(1);
      const drawnRows: number[] = [];
      for (const [header, ...rows] of pages) {
        expect(header.h).toBeCloseTo(measured.headerHeight, 9);
        drawnRows.push(...rows.map((r) => r.h));
      }
      expect(drawnRows).toHaveLength(15);
      drawnRows.forEach((h, i) => expect(h).toBeCloseTo(measured.rowHeights[i], 9));
    });
  });

  describe('training table', () => {
    it('a one-line row is 2 × padding + one line height tall, not ~3× that', async () => {
      await render([trainingTable()], { training: { records: [trainingRecord(1)] } });

      // Full-width fills: header first, then the row.
      const fills = hoisted.rects.filter((r) => r.style === 'F' && r.x === 40 && r.w === 500);
      expect(fills).toHaveLength(2);
      const row = fills[1];
      // 9pt non-Thai: line height max(9 × 1.2, 9 + 2) = 11; padding 3.
      expect(row.h).toBeCloseTo(3 * 2 + 11, 9);
      // Text baseline sits inside the cell, one font size below the padding.
      const text = hoisted.texts.find((t) => t.s === 'Course-01')!;
      expect(text.y).toBeCloseTo(row.y + 3 + 9, 9);
    });

    it('a long Thai course name wraps onto several drawn lines inside the cell', async () => {
      const course = 'การสอบเทียบเครื่องมือวัดแรงดึงและแรงอัดตามมาตรฐานสำหรับห้องปฏิบัติการทดสอบและสอบเทียบของบริษัท';
      const el = trainingTable({
        width: 300,
        columns: [
          { id: 'courseName', label: 'Course', visible: true, width: 140, align: 'left', order: 0 },
          { id: 'status', label: 'Status', visible: true, width: 55, align: 'left', order: 1 },
          { id: 'completionDate', label: 'Done', visible: true, width: 70, align: 'left', order: 2 },
        ],
      });
      await render([el], { training: { records: [trainingRecord(1, { courseName: course })] } });

      const courseWidth = 140 * (300 / 265);
      const lines = hoisted.texts.filter((t) => THAI.test(t.s));
      expect(lines.length).toBeGreaterThan(2);
      expect(lines.map((t) => t.s).join('')).toBe(course);
      expect(lines.every((t) => t.font === 'Sarabun')).toBe(true);

      const row = hoisted.rects.filter((r) => r.style === 'F' && r.x === 40 && r.w === 300)[1];
      for (let i = 0; i < lines.length; i++) {
        const t = lines[i];
        expect(t.x).toBe(40 + 3);
        expect(t.s.length * 4.5).toBeLessThanOrEqual(courseWidth - 6);
        if (i > 0) expect(t.y).toBeGreaterThan(lines[i - 1].y);
        expect(t.y).toBeGreaterThan(row.y);
        expect(t.y).toBeLessThanOrEqual(row.y + row.h);
      }
      // Thai line height: 9 × 1.45 = 13.05.
      expect(row.h).toBeCloseTo(lines.length * 13.05 + 6, 9);
    });

    it('40 records with no paginationMode → more than one page, every record drawn exactly once', async () => {
      const records = Array.from({ length: 40 }, (_, i) => trainingRecord(i));
      await render([trainingTable()], { training: { records } });

      expect(hoisted.page).toBeGreaterThan(0);
      for (let i = 0; i < 40; i++) {
        expect(hoisted.texts.filter((t) => t.s === `Course-${String(i).padStart(2, '0')}`)).toHaveLength(1);
      }
      // Nothing drawn below the table's box on any page.
      for (const r of hoisted.rects) {
        expect(r.y + r.h).toBeLessThanOrEqual(100 + 200 + 1e-9);
      }
    });

    it('measured row heights equal drawn row heights', async () => {
      const el = trainingTable();
      const records = Array.from({ length: 25 }, (_, i) =>
        trainingRecord(i, i === 20 ? { courseName: 'หลักสูตรการสอบเทียบเครื่องมือวัดแรงดึงและแรงอัดสำหรับห้องปฏิบัติการ' } : {}));
      const measured = (pdfTemplateRenderer as any).measureTrainingTableHeights(await measurePdf(), el, { training: { records } });
      await render([el], { training: { records } });

      const fillsByPage = new Map<number, number[]>();
      for (const r of hoisted.rects) {
        if (r.style !== 'F' || r.x !== 40 || r.w !== 500) continue;
        if (!fillsByPage.has(r.page)) fillsByPage.set(r.page, []);
        fillsByPage.get(r.page)!.push(r.h);
      }
      const drawnRows: number[] = [];
      for (const [, [header, ...rows]] of [...fillsByPage.entries()].sort((a, b) => a[0] - b[0])) {
        expect(header).toBeCloseTo(measured.headerHeight, 9);
        drawnRows.push(...rows);
      }
      expect(drawnRows).toHaveLength(25);
      drawnRows.forEach((h, i) => expect(h).toBeCloseTo(measured.rowHeights[i], 9));
    });

    it("an explicit paginationMode: 'static' still does not paginate", async () => {
      const records = Array.from({ length: 40 }, (_, i) => trainingRecord(i));
      await render([trainingTable({ paginationMode: 'static' })], { training: { records } });
      expect(hoisted.page).toBe(0);
    });
  });

  describe('continuation pages', () => {
    it('a long equipment table next to a longer documents table: each equipment row drawn exactly once', async () => {
      const eq = {
        id: 'eq', type: 'equipment-table', x: 40, y: 60, width: 400, height: 80,
        columns: equipmentColumns(['name']), paginationMode: 'dynamic', repeatOnOverflowPages: true,
      } as unknown as EquipmentTableElement;
      const docs = {
        id: 'docs', type: 'documents-table', x: 40, y: 300, width: 400, height: 100,
        columns: documentColumns(['documentCode']), paginationMode: 'dynamic', repeatOnOverflowPages: true,
        dataSource: { type: 'documentIndex', key: 'documentIndex.list' },
      } as unknown as DocumentsTableElement;
      const equipment = Array.from({ length: 6 }, (_, i) => ({ name: `EQUIP-${i}` }));
      const documentIndexItems = Array.from({ length: 30 }, (_, i) => docItem(i));

      await render([eq, docs], { equipment, documentIndexItems });

      // The documents table needs more pages than the equipment table.
      expect(hoisted.page).toBeGreaterThanOrEqual(3);
      for (let i = 0; i < 6; i++) {
        expect(hoisted.texts.filter((t) => t.s === `EQUIP-${i}`)).toHaveLength(1);
      }
      for (let i = 0; i < 30; i++) {
        expect(hoisted.texts.filter((t) => t.s === `DOC-${String(i).padStart(3, '0')}`)).toHaveLength(1);
      }
    });
  });

  describe('checkbox', () => {
    it('a Thai label draws with Sarabun', async () => {
      await render([
        { id: 'cb', type: 'checkbox', x: 40, y: 40, size: 10, checked: true, label: 'ผ่านการตรวจสอบ' },
      ], {});
      const label = hoisted.texts.find((t) => t.s === 'ผ่านการตรวจสอบ');
      expect(label).toBeDefined();
      expect(label!.font).toBe('Sarabun');
    });

    it('a non-Thai label still draws in Helvetica', async () => {
      await render([
        { id: 'cb', type: 'checkbox', x: 40, y: 40, size: 10, checked: false, label: 'Passed', labelBold: true },
      ], {});
      const label = hoisted.texts.find((t) => t.s === 'Passed');
      expect(label!.font).toBe('helvetica');
    });
  });
});
