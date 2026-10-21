/**
 * phase50bDirectionRecordTable.test.ts
 *
 * Phase 50B Task 1 (gate): a record table prints ONE direction of a committed
 * record, and its text goes through the Thai font helper.
 *
 * The record is built the way commit stores it (calibrationRecordService.ts
 * evaluateDirectionsForCommit, :494-504): `rows: []`, and under
 * `directions[id]` the evaluated rows (every cell of evaluateMockup's result,
 * input and formula columns alike), `reportUnit`, the frozen UUC values, the
 * direction inputs, the summary and `conversionSnapshots`. The numbers come
 * from the 49I Force fixtures run through the real calculator, so the
 * expected text is the app's own stored value, and the first Tension point is
 * checked against the Excel fixture.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const hoisted = vi.hoisted(() => {
  const state = {
    page: 0,
    texts: [] as Array<{ s: string; page: number }>,
  };
  /**
   * A font-size-AWARE fake jsPDF that also remembers which font was active
   * whenever a width was measured, so a test can tell whether a text was
   * measured in the font that will draw it.
   */
  function makePdf() {
    let fontSize = 10;
    let font = 'helvetica';
    const widthLog: Array<{ s: string; font: string }> = [];
    return {
      __widthLog: widthLog,
      setFontSize: vi.fn((s: number) => { fontSize = s; }),
      getFontSize: () => fontSize,
      setFont: vi.fn((family: string) => { font = String(family).toLowerCase(); }),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      text: vi.fn((s: unknown) => {
        if (typeof s === 'string') state.texts.push({ s, page: state.page });
      }),
      addPage: vi.fn(() => { state.page += 1; }),
      rect: vi.fn(),
      line: vi.fn(),
      addFileToVFS: vi.fn(),
      addFont: vi.fn(),
      output: vi.fn(() => ({ arraybuffer: new ArrayBuffer(0) })),
      getTextWidth: (s: string) => {
        const str = String(s ?? '');
        widthLog.push({ s: str, font });
        return str.length * fontSize * 0.5;
      },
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

import jsPDF from 'jspdf';
import {
  getRecordTableColumns,
  formatRecordValueForPdf,
  renderRecordTable,
} from '../renderRecordTable';
import { pdfTemplateRenderer } from '../../pdfTemplateRenderer';
import { pdfFontManager } from '../../pdfFontManager';
import { layoutTextToLines } from '../../pdfTextLayoutService';
import { recalculateRecord } from '../../recordRecalculation';
import { makeStandardKey } from '../../referenceStandardVariables';
import type { StandardsById } from '../../recorderTemplateMockup';
import { directionIds, directionInputIds, recordCheckboxIds } from '../../recorderTemplateValidation';
import { EXCEL } from '../../__tests__/fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from '../../__tests__/fixtures/forceIso7500Template';
import type { PdfTemplate, RecordTableElement } from '../../../modules/pdf-template-builder/types';
import type {
  CalibrationRecord,
  RecordDirectionData,
  RecorderTemplate,
  RecordRow,
  RoundEnvironment,
} from '../../../types';
import type { RendererHelpers } from '../rendererHelpers';

const THAI = /[฀-๿]/;

// A full render registers the Thai font on the pdf first. Stub the download,
// as pdfTemplateRenderer.phase48b.test.ts does, so no test touches the network.
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

// ── Helpers for renderRecordTable called directly ───────────────────────────

interface FontSampleCall { text: string; family: string | undefined }

/**
 * Mirrors what pdfFontManager.applyFont does for the pdf: Thai text selects
 * Sarabun, anything else the requested family. Every call is recorded, so a
 * test can read which text reached the font helper.
 */
function makeHelpers(calls: FontSampleCall[] = []): RendererHelpers {
  return {
    applyContentFont: (pdf, text, family, _style, size) => {
      calls.push({ text, family });
      pdf.setFont(THAI.test(text) ? 'Sarabun' : (family ?? 'helvetica'));
      pdf.setFontSize(size);
    },
    normalizePdfText: (t: string) => t,
    formatDate: (v: unknown) => String(v ?? ''),
    wrapTextForCell: (text, maxWidth, fontSize, pdf) => {
      const out: string[] = [];
      const paragraphs = String(text ?? '').split(/\r?\n/);
      paragraphs.forEach((p, i) => {
        out.push(...layoutTextToLines({ text: p, maxWidth, pdf, fontSize }));
        if (i < paragraphs.length - 1) out.push('');
      });
      return out.length > 0 ? out : [''];
    },
  };
}

function drawn(pdf: any): string[] {
  return (pdf.text as any).mock.calls.map((c: unknown[]) => String(c[0]));
}

// ── The committed Force record, from the 49I fixtures ───────────────────────

type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_NAMES = Object.keys(EXCEL.directions) as DirectionName[];
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(standard.equipmentId, standard.equation.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
}

const STANDARDS: StandardsById = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    standardKey(name),
    { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
  ]),
);

function environment(): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  DIRECTION_NAMES.forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds;
}

function ticks(): Record<string, boolean> {
  const values: Record<string, boolean> = {};
  for (const id of recordCheckboxIds(FORCE_TEMPLATE)) values[id] = true;
  return values;
}

/** One direction as commit freezes it (evaluateDirectionsForCommit :494-504, conversionSnapshots :1293-1301). */
function committedDirection(name: DirectionName): RecordDirectionData {
  const zeros = EXCEL.directions[name].residualZero;
  const rawRows: RecordRow[] = EXCEL.directions[name].rows.map(({ input }) => {
    const row: RecordRow = { M_STD: standardKey(input.STD) };
    for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
    return row;
  });
  const result = recalculateRecord(
    FORCE_TEMPLATE,
    rawRows,
    environment(),
    STANDARDS,
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(FORCE_TEMPLATE), values: ticks() },
    {
      directionIds: directionIds(FORCE_TEMPLATE),
      current: DIRECTION_ID[name],
      inputs: { ids: directionInputIds(FORCE_TEMPLATE), values: { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) } },
    },
  );
  const rows = result.rowResults.map((cells) => {
    const row: RecordRow = {};
    for (const [key, cell] of Object.entries(cells)) {
      if (cell.error) throw new Error(`fixture ${name} ${key}: ${cell.error.message}`);
      row[key] = cell.value as string | number | null;
    }
    return row;
  });
  const summary: Record<string, string | number | null> = {};
  for (const [id, cell] of Object.entries(result.summary)) {
    if (cell.error) throw new Error(`fixture ${name} SUMMARY_${id}: ${cell.error.message}`);
    summary[id] = cell.value as string | number | null;
  }
  return {
    rows,
    reportUnit: 'kN',
    uucResolution: EXCEL.job.uucResolution,
    uucUnit: EXCEL.job.uucUnit,
    inputs: { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) },
    summary,
    conversionSnapshots: {},
  } as RecordDirectionData;
}

const TENSION = committedDirection('Tension');
const COMPRESSION = committedDirection('Compression');

function committedRecord(directions: Record<string, RecordDirectionData>): CalibrationRecord {
  return {
    id: 'rec-50b',
    recordNumber: 'FRC-001',
    status: 'approved',
    rows: [],
    summary: {},
    directions,
    conversionSnapshots: {},
    columnUnits: {},
  } as unknown as CalibrationRecord;
}

const BOTH = committedRecord({ T: TENSION, C: COMPRESSION });
const TENSION_ONLY = committedRecord({ T: TENSION });

/** Wide enough that no cell is ever truncated, so the drawn text is the stored text. */
const TABLE_COLUMNS = ['M_PT', 'M_F1', 'M_F2', 'M_F3', 'M_QM', 'M_K', 'M_REPU', 'M_CLS'];

function forceElement(directionId: string | undefined, overrides: Partial<RecordTableElement> = {}): RecordTableElement {
  return {
    id: `rt-${directionId ?? 'none'}`,
    type: 'record-table',
    x: 20,
    y: 20,
    width: 900,
    recorderTemplateId: FORCE_TEMPLATE.id,
    sections: ['M'],
    columns: TABLE_COLUMNS,
    showSectionHeaders: false,
    ...(directionId !== undefined ? { directionId } : {}),
    ...overrides,
  } as RecordTableElement;
}

function forceJobData(record: CalibrationRecord) {
  return { record, recordTemplate: FORCE_TEMPLATE, conversionRules: [] };
}

/** Header cells first, then the body row by row — the order renderRecordTable draws them in. */
function drawForce(record: CalibrationRecord, element: RecordTableElement) {
  const pdf = hoisted.makePdf();
  renderRecordTable(pdf, element, forceJobData(record), undefined, makeHelpers());
  const texts = drawn(pdf);
  const columnCount = element.columns!.length;
  return { pdf, header: texts.slice(0, columnCount), body: texts.slice(columnCount) };
}

/** The text the renderer must draw for a stored cell: formatRecordValueForPdf of that cell. */
function expectedBody(direction: RecordDirectionData, element: RecordTableElement): string[] {
  const plans = getRecordTableColumns(element, FORCE_TEMPLATE, {});
  return direction.rows.flatMap((row) =>
    plans.map((plan) => formatRecordValueForPdf(row[plan.key], plan.column, { targetUnit: plan.unit, rules: [], snapshot: undefined })),
  );
}

function column(texts: string[], index: number, columnCount: number): string[] {
  return texts.filter((_, i) => i % columnCount === index);
}

// ── 1 and 2. One table per direction ────────────────────────────────────────

describe.each([
  ['T', 'Tension', TENSION, COMPRESSION],
  ['C', 'Compression', COMPRESSION, TENSION],
] as const)('direction %s (%s) — the table prints that direction\'s committed rows', (id, name, own, other) => {
  const element = forceElement(id);
  const ncols = TABLE_COLUMNS.length;

  it('draws, row by row in order, the formatted stored values of its own rows', () => {
    const { header, body } = drawForce(BOTH, element);
    expect(header).toEqual(getRecordTableColumns(element, FORCE_TEMPLATE, {}).map((c) => c.label));
    expect(body.length).toBe(own.rows.length * ncols);
    expect(body).toEqual(expectedBody(own, element));
  });

  it('draws exactly as many rows as the direction holds', () => {
    const { body } = drawForce(BOTH, element);
    expect(body.length / ncols).toBe(EXCEL.directions[name].rows.length);
  });

  it('the Cal. point column is the Excel fixture\'s points, first row first', () => {
    const { body } = drawForce(BOTH, element);
    const points = column(body, 0, ncols);
    expect(points).toEqual(EXCEL.directions[name].rows.map((r) => String(r.input.PT)));
    expect(points[0]).toBe(String(EXCEL.directions[name].rows[0].input.PT));
    expect(points[1]).toBe(String(EXCEL.directions[name].rows[1].input.PT));
  });

  it('draws nothing that exists only in the other direction', () => {
    const plans = getRecordTableColumns(element, FORCE_TEMPLATE, {});
    const f1 = plans.findIndex((p) => p.key === 'M_F1');
    const ownF1 = column(expectedBody(own, element), f1, ncols);
    const otherF1 = column(expectedBody(other, element), f1, ncols);
    // A reference force that appears in this direction and not in the other:
    // both directions share the same 10 cal points but use different standards.
    const onlyOwn = ownF1.filter((t) => !otherF1.includes(t));
    const onlyOther = otherF1.filter((t) => !ownF1.includes(t));
    expect(onlyOwn.length).toBeGreaterThan(0);
    expect(onlyOther.length).toBeGreaterThan(0);

    const { body } = drawForce(BOTH, element);
    for (const text of onlyOwn) expect(body).toContain(text);
    for (const text of onlyOther) expect(body).not.toContain(text);
  });
});

// ── 3 and 4. Absent or unchosen: nothing printed ────────────────────────────

describe('a direction that is absent or not chosen prints nothing', () => {
  it('a record whose `directions` holds only T: the T element draws, the C element draws nothing (no header, no grid)', () => {
    const t = drawForce(TENSION_ONLY, forceElement('T'));
    expect(t.body.length).toBeGreaterThan(0); // control: the same record does print T

    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, forceElement('C'), forceJobData(TENSION_ONLY), undefined, makeHelpers());
    expect(pdf.text).not.toHaveBeenCalled();
    expect(pdf.rect).not.toHaveBeenCalled();
  });

  it('a template with directions and an element with NO direction chosen draws nothing', () => {
    const control = drawForce(BOTH, forceElement('T'));
    expect(control.body.length).toBeGreaterThan(0); // control: choosing one prints

    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, forceElement(undefined), forceJobData(BOTH), undefined, makeHelpers());
    expect(pdf.text).not.toHaveBeenCalled();
    expect(pdf.rect).not.toHaveBeenCalled();
  });

  it('a direction id the template does not have draws nothing', () => {
    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, forceElement('X'), forceJobData(BOTH), undefined, makeHelpers());
    expect(pdf.text).not.toHaveBeenCalled();
  });
});

// ── 5. Measure reads the same rows as draw ──────────────────────────────────

describe('measureRecordTableHeights and the plan read the chosen direction', () => {
  const measure = (element: RecordTableElement, record: CalibrationRecord) =>
    (pdfTemplateRenderer as any).measureRecordTableHeights(new (jsPDF as any)(), element, forceJobData(record));

  it('returns one row height per row of the chosen direction', () => {
    const t = measure(forceElement('T'), BOTH);
    const c = measure(forceElement('C'), BOTH);
    expect(t.rowHeights).toHaveLength(TENSION.rows.length);
    expect(c.rowHeights).toHaveLength(COMPRESSION.rows.length);
    expect(t.rowHeights.every((h: number) => h >= 18)).toBe(true);
  });

  it('returns zero rows for an absent direction, and for no direction chosen', () => {
    expect(measure(forceElement('C'), TENSION_ONLY).rowHeights).toHaveLength(0);
    expect(measure(forceElement(undefined), BOTH).rowHeights).toHaveLength(0);
  });

  it('a full render paginates the chosen direction\'s rows, every one drawn once and in order', async () => {
    hoisted.state.page = 0;
    hoisted.state.texts = [];
    const element = forceElement('T', { id: 'rt-pages', columns: ['M_PT'], height: 100, paginationMode: 'dynamic' } as any);
    const pdfTemplate = {
      name: 'Phase 50B',
      description: '',
      pageSize: 'A4',
      pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements: [element] }],
      elements: [],
    } as unknown as PdfTemplate;

    await pdfTemplateRenderer.renderTemplateWithContext(pdfTemplate, forceJobData(BOTH) as any);

    const pointTexts = hoisted.state.texts.filter((t) => t.s !== 'Cal. point');
    expect(Math.max(...hoisted.state.texts.map((t) => t.page))).toBeGreaterThan(0); // it did split
    expect(pointTexts.map((t) => t.s)).toEqual(EXCEL.directions.Tension.rows.map((r) => String(r.input.PT)));
  });
});

// ── 6. A template WITHOUT directions renders as before ──────────────────────

function plainTemplate(overrides: Partial<{ calLabel: string }> = {}): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'UTM',
    equipmentTypeId: 'eqtype1',
    roundCount: 3,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['UTM'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'CAL', label: 'Calibration', order: 0,
        columns: [
          { id: 'R1', label: overrides.calLabel ?? 'Round 1', order: 0, type: 'number' },
          { id: 'R2', label: 'Round 2', order: 1, type: 'number' },
        ],
      },
      { id: 'NOTE', label: 'Notes', order: 1, columns: [{ id: 'REM', label: 'Remark', order: 0, type: 'text' }] },
    ],
    summaryFields: [],
    customFunctions: [],
    status: 'active',
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  } as RecorderTemplate;
}

describe('a template WITHOUT directions renders exactly as before', () => {
  const record = {
    id: 'rec1',
    rows: [
      { CAL_R1: 1, CAL_R2: 2, NOTE_REM: 'first' },
      { CAL_R1: 3, CAL_R2: 4, NOTE_REM: 'second' },
    ],
    conversionSnapshots: {},
    columnUnits: {},
  } as unknown as CalibrationRecord;
  const base = { id: 'rt', type: 'record-table', x: 0, y: 0, width: 500 };

  function run(element: RecordTableElement) {
    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, element, { record, recordTemplate: plainTemplate(), conversionRules: [] }, undefined, makeHelpers());
    return { texts: drawn(pdf), rects: (pdf.rect as any).mock.calls };
  }

  it('draws record.rows, with or without a direction id on the element', () => {
    const without = run(base as RecordTableElement);
    const withId = run({ ...base, directionId: 'T' } as RecordTableElement);
    expect(without.texts).toEqual(['Calibration', 'Notes', 'Round 1', 'Round 2', 'Remark', '1', '2', 'first', '3', '4', 'second']);
    expect(withId.texts).toEqual(without.texts);
    expect(withId.rects).toEqual(without.rects);
  });

  it('measures record.rows, with or without a direction id on the element', () => {
    const measure = (element: RecordTableElement) =>
      (pdfTemplateRenderer as any).measureRecordTableHeights(new (jsPDF as any)(), element, { record, recordTemplate: plainTemplate(), conversionRules: [] });
    const without = measure(base as RecordTableElement);
    expect(without.rowHeights).toHaveLength(2);
    expect(measure({ ...base, directionId: 'T' } as RecordTableElement)).toEqual(without);
  });
});

// ── 7. Thai through the font helper ─────────────────────────────────────────

describe('Thai text in the record table reaches the font helper', () => {
  const THAI_LABEL = 'จุดสอบเทียบ';
  const THAI_CELL = 'ทดสอบผ่าน';
  const base = { id: 'rt', type: 'record-table', x: 0, y: 0, width: 600 } as RecordTableElement;

  function thaiRecord(): CalibrationRecord {
    return {
      id: 'rec-thai',
      rows: [{ CAL_R1: 1, CAL_R2: 2, NOTE_REM: THAI_CELL }, { CAL_R1: 3, CAL_R2: 4, NOTE_REM: 'plain' }],
      conversionSnapshots: {},
      columnUnits: {},
    } as unknown as CalibrationRecord;
  }

  it('a column label containing Thai is the text handed to the font helper, so the Thai font is selected', () => {
    const calls: FontSampleCall[] = [];
    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, base, { record: thaiRecord(), recordTemplate: plainTemplate({ calLabel: THAI_LABEL }), conversionRules: [] }, undefined, makeHelpers(calls));

    expect(calls.some((c) => c.text.includes(THAI_LABEL))).toBe(true);
    // And the pdf really was in the Thai font when that label was measured.
    const widths = (pdf.__widthLog as Array<{ s: string; font: string }>).filter((w) => THAI.test(w.s));
    expect(widths.length).toBeGreaterThan(0);
    expect(widths.every((w) => w.font === 'sarabun')).toBe(true);
  });

  it('a cell containing Thai is measured and drawn in the Thai font, and the Latin cell after it is back in Helvetica', () => {
    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, base, { record: thaiRecord(), recordTemplate: plainTemplate(), conversionRules: [] }, undefined, makeHelpers());

    const log = pdf.__widthLog as Array<{ s: string; font: string }>;
    const thai = log.filter((w) => THAI.test(w.s));
    expect(thai.length).toBeGreaterThan(0);
    expect(thai.every((w) => w.font === 'sarabun')).toBe(true);
    const latin = log.filter((w) => w.s.length > 0 && !THAI.test(w.s));
    expect(latin.length).toBeGreaterThan(0);
    expect(latin.every((w) => w.font === 'helvetica')).toBe(true);
  });

  it('a Latin-only table never selects the Thai font: every font call is Helvetica with a Latin sample', () => {
    const calls: FontSampleCall[] = [];
    const pdf = hoisted.makePdf();
    const latinRecord = { id: 'r', rows: [{ CAL_R1: 1, CAL_R2: 2, NOTE_REM: 'plain' }], conversionSnapshots: {}, columnUnits: {} } as unknown as CalibrationRecord;
    renderRecordTable(pdf, base, { record: latinRecord, recordTemplate: plainTemplate(), conversionRules: [] }, undefined, makeHelpers(calls));

    expect(calls.length).toBeGreaterThan(0);
    expect(calls.every((c) => c.family === 'Helvetica' && !THAI.test(c.text))).toBe(true);
    expect((pdf.__widthLog as Array<{ s: string; font: string }>).every((w) => w.font === 'helvetica')).toBe(true);
  });

  describe('the measure pass', () => {
    let applyFont: ReturnType<typeof vi.spyOn>;
    const samples: string[] = [];
    beforeEach(() => {
      samples.length = 0;
      applyFont = vi.spyOn(pdfFontManager, 'applyFont').mockImplementation((pdf: any, params: any) => {
        samples.push(params.textSample);
        pdf.setFont(THAI.test(params.textSample) ? 'Sarabun' : 'helvetica');
        return { family: 'x', style: 'normal', usedThaiFont: false, containsThai: false, registeredForCurrentPdf: true } as any;
      });
    });
    afterEach(() => applyFont.mockRestore());

    it('hands the real label and the real cell text to the font manager, not an empty sample', () => {
      const pdf = new (jsPDF as any)();
      (pdfTemplateRenderer as any).measureRecordTableHeights(
        pdf, base, { record: thaiRecord(), recordTemplate: plainTemplate({ calLabel: THAI_LABEL }), conversionRules: [] },
      );
      expect(samples.some((s) => s.includes(THAI_LABEL))).toBe(true);
      expect(samples.some((s) => s.includes(THAI_CELL))).toBe(true);
      const widths = (pdf.__widthLog as Array<{ s: string; font: string }>).filter((w) => THAI.test(w.s));
      expect(widths.length).toBeGreaterThan(0);
      expect(widths.every((w) => w.font === 'sarabun')).toBe(true);
    });
  });
});
