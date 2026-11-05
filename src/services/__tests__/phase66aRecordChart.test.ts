/**
 * phase66aRecordChart.test.ts
 *
 * Phase 66A: the Record Chart (pdf-renderers/renderRecordChart.ts) — a chart
 * element with `series` draws a record's rows as black lines (solid / dashed /
 * dotted with diamonds / squares / triangles), with gridlines, tick labels,
 * axis titles and a legend when 2 or more lines are set. A chart without
 * `series` is the old placeholder, unchanged.
 *
 *   1. the lines of the Crosshead record (both directions, one, the other);
 *   2. a template without directions reads `record.rows`;
 *   3. a converted formula column: the frozen snapshot, else the live rule, a
 *      failure is no point, a missing point splits the line;
 *   4. the automatic axis;
 *   5. what is drawn (a fake jsPDF recording every call), and the same chart
 *      through pdfTemplateRenderer.renderTemplateWithContext;
 *   6. nothing drawn without a record or without lines; no `series` = the
 *      old placeholder;
 *   7. a Force-shaped template (T and C), the chart on T only.
 *
 * The record is phase65bCrossheadDataRecordPdfTemplate.test.ts's
 * (`committedDirection`, spec section 9 inputs on CROSSHEAD_REV2_TEMPLATE,
 * directions AS / DS), copied, as test files export nothing. Descending gets
 * its own inputs (every standard reading + 0.01) so the two lines differ.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const hoisted = vi.hoisted(() => ({
  texts: [] as string[],
  rects: [] as unknown[][],
}));

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => ({
    setFontSize: vi.fn(),
    setFont: vi.fn(),
    setTextColor: vi.fn(),
    setDrawColor: vi.fn(),
    setLineWidth: vi.fn(),
    setFillColor: vi.fn(),
    setLineDashPattern: vi.fn(),
    getLineWidth: () => 1,
    getDrawColor: () => '#000000',
    getFillColor: () => '#000000',
    getTextColor: () => '#000000',
    text: vi.fn((s: unknown) => {
      if (typeof s === 'string') hoisted.texts.push(s);
    }),
    addPage: vi.fn(),
    rect: vi.fn((...args: unknown[]) => {
      hoisted.rects.push(args);
    }),
    line: vi.fn(),
    lines: vi.fn(),
    triangle: vi.fn(),
    addFileToVFS: vi.fn(),
    addFont: vi.fn(),
    output: vi.fn(() => ({ arraybuffer: new ArrayBuffer(0) })),
    getTextWidth: (s: string) => Math.max(4, String(s).length * 4.5),
    internal: { pageSize: { width: 595, height: 842 } },
  })),
}));

vi.mock('../firebase', () => ({ db: {} }));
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

import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, recordCheckboxIds } from '../recorderTemplateValidation';
import { convertColumnDisplayValue } from '../columnConversion';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import { formatRecordValueForPdf } from '../pdf-renderers/renderRecordTable';
import { excelFixedText } from '../pdf-renderers/excelNumberText';
import { recordChartAxis, recordChartLines, renderRecordChart } from '../pdf-renderers/renderRecordChart';
import type { RendererHelpers } from '../pdf-renderers/rendererHelpers';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import type { ChartElement, PdfTemplate, RecordChartSeries } from '../../modules/pdf-template-builder/types';
import type {
  CalibrationRecord,
  ConversionRule,
  RecordColumn,
  RecordDirectionData,
  RecorderTemplate,
  RecordRow,
  RoundEnvironment,
} from '../../types';

// ── The record (phase65bCrossheadDataRecordPdfTemplate.test.ts, copied) ─────

const TEMPLATE = CROSSHEAD_REV2_TEMPLATE;
const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');

const STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062 } },
};

/** Spec section 9 row inputs, A: B1, B2, B3 (row 175 reading 2 kept as in the Excel). */
const SPEC_INPUTS: Array<[number, number, number, number]> = [
  [25, 25.0018, 25.0022, 25.00232],
  [50, 49.99736, 49.99778, 49.99784],
  [75, 74.96082, 74.96098, 74.9612],
  [100, 99.92809, 99.92852, 99.92866],
  [125, 124.91779, 124.91833, 124.91866],
  [150, 149.93011, 149.93142, 149.93154],
  [175, 174.94715, 174.974749, 174.94786],
  [200, 199.9436, 199.94444, 199.94462],
  [225, 224.91574, 224.9159, 224.91608],
  [275, 274.86736, 274.86789, 274.8678],
  [300, 299.88228, 299.88244, 299.88326],
];
/** Descending: every standard reading + 0.01, so its line differs from Ascending's. */
const DS_INPUTS: Array<[number, number, number, number]> = SPEC_INPUTS.map(([pt, b1, b2, b3]) => [pt, b1 + 0.01, b2 + 0.01, b3 + 0.01]);

const rowsOf = (inputs: Array<[number, number, number, number]>): RecordRow[] =>
  inputs.map(([PT, B1, B2, B3]) => ({ M_PT: PT, M_STD: DMN_001, M_B1: B1, M_B2: B2, M_B3: B3 }));

type DirectionId = 'AS' | 'DS';
const DIR_NAME: Record<DirectionId, string> = { AS: 'Ascending', DS: 'Descending' };

const CHECKBOX_IDS = recordCheckboxIds(TEMPLATE);
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(CHECKBOX_IDS.map((id) => [id, true]));
const ROUNDS_26_4 = Array(12).fill(26.4) as number[];

/** One direction as commit freezes it, evaluated by the app's own evaluateMockup. */
function committedDirection(current: DirectionId, inputs = SPEC_INPUTS, rounds = ROUNDS_26_4): RecordDirectionData {
  const environment: RoundEnvironment[] = rounds.map((temperatureC, i) => ({ roundIndex: i + 1, temperatureC }));
  const env = environmentToEnvMap(
    environment,
    null,
    { uucResolution: '0.01', uucUnit: 'mm' },
    { checkboxIds: CHECKBOX_IDS, values: ALL_TICKED },
    { directionIds: directionIds(TEMPLATE), current },
  );
  const rawRows = rowsOf(inputs);
  const result = evaluateMockup(TEMPLATE, rawRows, env, STANDARDS, {}, {
    DIR_NAME: DIR_NAME[current],
    DIR_UNIT: '',
    UUC_UNIT: 'mm',
    REMARK: '',
  });
  const rows = result.rows.map((cells, i) => {
    const row: RecordRow = { ...rawRows[i] };
    for (const [key, cell] of Object.entries(cells)) {
      if (cell.error) throw new Error(`fixture ${current} ${key}: ${cell.error.message}`);
      row[key] = cell.value as string | number | null;
    }
    return row;
  });
  return {
    rows,
    uucResolution: '0.01',
    uucUnit: 'mm',
    inputs: {},
    summary: {},
    conversionSnapshots: {},
    reportText: {},
  } as unknown as RecordDirectionData;
}

const AS = committedDirection('AS');
const DS = committedDirection('DS', DS_INPUTS);

/** A record holding `directions` (only what the chart reads). */
function crossheadRecord(directions: Record<string, RecordDirectionData>): CalibrationRecord {
  return {
    id: 'rec-66a',
    status: 'draft',
    rows: [],
    summary: {},
    directions,
    conversionSnapshots: {},
    columnUnits: {},
  } as unknown as CalibrationRecord;
}

const line = (directionId: string | undefined, label?: string): RecordChartSeries => ({
  ...(directionId ? { directionId } : {}),
  xColumn: 'M_PT',
  yColumn: 'M_BAVG',
  ...(label !== undefined ? { label } : {}),
});

const chart = (series: RecordChartSeries[] | undefined, overrides: Partial<ChartElement> = {}): ChartElement =>
  ({
    id: 'chart-1',
    type: 'chart',
    x: 50,
    y: 100,
    width: 400,
    height: 260,
    ...(series ? { series } : {}),
    font: 'Helvetica',
    fontSize: 9,
    xAxisLabel: 'Machine Reading (mm)',
    yAxisLabel: 'Verification Apparatus (mm)',
    ...overrides,
  }) as ChartElement;

const BOTH = [line('AS'), line('DS')];

// ── A fake jsPDF and helpers that record every call ────────────────────────

function fakePdf() {
  const state = { dash: [] as number[], width: 1, draw: '#123456', fill: '#654321', text: '#111111', font: null as null | { family: string; size: number; text: string } };
  const calls = {
    texts: [] as Array<{ s: string; x: number; y: number; options?: unknown; font: typeof state.font }>,
    /** Every line() with the line width and dash in force. */
    segments: [] as Array<{ width: number; dash: number[] }>,
    diamonds: 0,
    squares: 0,
    triangles: 0,
    rects: [] as unknown[][],
    dashes: [] as number[][],
    any: 0,
  };
  const pdf = {
    getLineWidth: () => state.width,
    getDrawColor: () => state.draw,
    getFillColor: () => state.fill,
    getTextColor: () => state.text,
    setLineWidth: (w: number) => { calls.any++; state.width = w; },
    setDrawColor: (c: string) => { calls.any++; state.draw = c; },
    setFillColor: (c: string) => { calls.any++; state.fill = c; },
    setTextColor: (c: string) => { calls.any++; state.text = c; },
    setLineDashPattern: (d: number[]) => { calls.any++; state.dash = d; calls.dashes.push(d); },
    line: () => { calls.any++; calls.segments.push({ width: state.width, dash: state.dash }); },
    lines: (_l: unknown, _x: number, _y: number, _s: unknown, style: string) => {
      calls.any++;
      if (style === 'F') calls.diamonds++;
    },
    rect: (...args: unknown[]) => {
      calls.any++;
      calls.rects.push(args);
      if (args[4] === 'F') calls.squares++;
    },
    triangle: (...args: unknown[]) => {
      calls.any++;
      if (args[6] === 'F') calls.triangles++;
    },
    text: (s: string, x: number, y: number, options?: unknown) => {
      calls.any++;
      calls.texts.push({ s, x, y, options, font: state.font });
    },
    getTextWidth: (s: string) => String(s).length * 4.5,
  };
  const fonts: Array<{ text: string; family: string; style: string; size: number }> = [];
  const helpers: RendererHelpers = {
    applyContentFont: (_pdf, text, family, style, size) => {
      fonts.push({ text, family, style, size });
      state.font = { family, size, text };
    },
    wrapTextForCell: (text) => [text],
    normalizePdfText: (text) => text,
    formatDate: () => '',
  };
  return { pdf: pdf as any, calls, state, fonts, helpers };
}

const context = (record: CalibrationRecord, recordTemplate: RecorderTemplate = TEMPLATE, conversionRules: ConversionRule[] = []) => ({
  record,
  recordTemplate,
  conversionRules,
});

const TICKS_0_300 = ['0', '50', '100', '150', '200', '250', '300'];

beforeEach(() => {
  hoisted.texts = [];
  hoisted.rects = [];
});

describe('Phase 66A — Task 1d gate: the harness record', () => {
  it('M_PT and M_BAVG are numbers on AS rows 1 and 11', () => {
    const rows = crossheadRecord({ AS, DS }).directions!.AS.rows;
    const seen = [0, 10].map((i) => ({
      row: i + 1,
      PT: [typeof rows[i].M_PT, rows[i].M_PT],
      BAVG: [typeof rows[i].M_BAVG, rows[i].M_BAVG],
    }));
    console.log('PHASE66A_GATE_1D', JSON.stringify(seen));
    expect(seen[0].PT).toEqual(['number', 25]);
    expect(seen[1].PT).toEqual(['number', 300]);
    expect(seen[0].BAVG[0]).toBe('number');
    expect(seen[1].BAVG[0]).toBe('number');
  });
});

describe('Phase 66A — 1. the lines of the Crosshead record', () => {
  it('both directions: 2 lines of 11 points, each the row\'s own M_PT / M_BAVG', () => {
    const lines = recordChartLines(chart(BOTH), crossheadRecord({ AS, DS }), TEMPLATE);
    expect(lines.map((l) => [l.index, l.label, l.points.length])).toEqual([
      [0, 'Ascending', 11],
      [1, 'Descending', 11],
    ]);
    for (const [l, data] of [[lines[0], AS], [lines[1], DS]] as const) {
      l.points.forEach((p, i) => {
        expect(Object.is(p!.x, data.rows[i].M_PT)).toBe(true);
        expect(Object.is(p!.y, data.rows[i].M_BAVG)).toBe(true);
      });
    }
    // The two lines differ (Descending's readings are 0.01 higher).
    expect(lines[1].points[0]!.y).not.toBe(lines[0].points[0]!.y);
  });

  it('a typed legend text wins over the direction name; blank falls back to it', () => {
    const lines = recordChartLines(chart([line('AS', '  Up  '), line('DS', '   ')]), crossheadRecord({ AS, DS }), TEMPLATE);
    expect(lines.map((l) => l.label)).toEqual(['Up', 'Descending']);
  });

  it('Ascending only: 1 line, index 0 (the Descending line is dropped)', () => {
    const lines = recordChartLines(chart(BOTH), crossheadRecord({ AS }), TEMPLATE);
    expect(lines.map((l) => [l.index, l.label])).toEqual([[0, 'Ascending']]);
  });

  it('Descending only: 1 line, keeping index 1', () => {
    const lines = recordChartLines(chart(BOTH), crossheadRecord({ DS }), TEMPLATE);
    expect(lines.map((l) => [l.index, l.label])).toEqual([[1, 'Descending']]);
  });

  it('no direction, an unknown or blank column: no line', () => {
    const record = crossheadRecord({ AS, DS });
    expect(recordChartLines(chart([line(undefined)]), record, TEMPLATE)).toEqual([]);
    expect(recordChartLines(chart([{ directionId: 'AS', xColumn: 'M_NOPE', yColumn: 'M_BAVG' }]), record, TEMPLATE)).toEqual([]);
    expect(recordChartLines(chart([{ directionId: 'AS', xColumn: '', yColumn: 'M_BAVG' }]), record, TEMPLATE)).toEqual([]);
  });
});

// ── A small template without directions, and one with a converted column ──

const column = (id: string, label: string, extra: Partial<RecordColumn> = {}): RecordColumn =>
  ({ id, label, order: 0, type: 'number', ...extra }) as RecordColumn;

const PLAIN: RecorderTemplate = {
  id: 'plain',
  name: 'Plain',
  sections: [{ id: 'S', label: 'Data', order: 0, columns: [column('A', 'A value'), column('B', 'B value')] }],
  summaryFields: [],
} as unknown as RecorderTemplate;

const plainRecord = (rows: RecordRow[], extra: Record<string, unknown> = {}): CalibrationRecord =>
  ({ id: 'rec-plain', status: 'draft', rows, summary: {}, columnUnits: {}, conversionSnapshots: {}, ...extra }) as unknown as CalibrationRecord;

describe('Phase 66A — 2. a template without directions', () => {
  it('reads record.rows; plain-number strings count, anything else is no point', () => {
    const record = plainRecord([
      { S_A: 1, S_B: 2 },
      { S_A: '3', S_B: ' 4.5 ' },
      { S_A: 'abc', S_B: 1 },
      { S_A: 5, S_B: null },
      { S_A: '-1e2', S_B: '+.5' },
    ]);
    // A direction on the line is ignored here, as the record table ignores it.
    const lines = recordChartLines(chart([{ directionId: 'AS', xColumn: 'S_A', yColumn: 'S_B' }]), record, PLAIN);
    expect(lines).toEqual([
      { index: 0, label: 'B value', points: [{ x: 1, y: 2 }, { x: 3, y: 4.5 }, null, null, { x: -100, y: 0.5 }] },
    ]);
  });
});

const FORCE_COL = column('F', 'Force', {
  type: 'formula',
  expression: 'S_A',
  conversionEnabled: true,
  conversionSourceUnit: 'N',
  unitMode: 'selectable',
  unitChoices: ['N', 'kN'],
} as Partial<RecordColumn>);

const CONVERTED: RecorderTemplate = {
  id: 'converted',
  name: 'Converted',
  sections: [{ id: 'S', label: 'Data', order: 0, columns: [column('A', 'Reading'), FORCE_COL] }],
  summaryFields: [],
} as unknown as RecorderTemplate;

const N_TO_KN: ConversionRule = {
  id: 'r1', name: 'N to kN', fromUnit: 'N', toUnit: 'kN', expression: 'VALUE / 1000', active: true,
  createdAt: new Date(0), updatedAt: new Date(0), createdBy: 'u1',
};

describe('Phase 66A — 3. a converted formula column', () => {
  const series = [{ xColumn: 'S_A', yColumn: 'S_F' }];
  const rows: RecordRow[] = [{ S_A: 1, S_F: 1000 }, { S_A: 2, S_F: 2500 }, { S_A: 3, S_F: 3700 }];

  it('a frozen snapshot is used as it is; without one, convertColumnDisplayValue gives the number', () => {
    const record = plainRecord(rows, {
      columnUnits: { S_F: 'kN' },
      conversionSnapshots: { '0:S_F': { convertedValue: 1.25, rawValue: 1000 } },
    });
    const [l] = recordChartLines(chart(series), record, CONVERTED, [N_TO_KN]);
    const live = convertColumnDisplayValue({ rawValue: 2500, column: FORCE_COL, targetUnit: 'kN', rules: [N_TO_KN] });
    expect(live.failure).toBeUndefined();
    expect(l.points).toEqual([{ x: 1, y: 1.25 }, { x: 2, y: live.displayValue }, { x: 3, y: 3.7 }]);
    expect(live.displayValue).toBe(2.5);
  });

  it('a failed conversion (no rule) is no point', () => {
    const record = plainRecord(rows, { columnUnits: { S_F: 'kN' } });
    expect(recordChartLines(chart(series), record, CONVERTED, [])).toEqual([]);
    const middle = plainRecord(rows, { columnUnits: { S_F: 'kN' }, conversionSnapshots: { '0:S_F': { convertedValue: 1 }, '2:S_F': { convertedValue: 3.7 } } });
    expect(recordChartLines(chart(series), middle, CONVERTED, [])[0].points).toEqual([{ x: 1, y: 1 }, null, { x: 3, y: 3.7 }]);
  });

  it('a string in a converted column is not converted, exactly as the table prints it', () => {
    const record = plainRecord([{ S_A: 1, S_F: '2500' }], { columnUnits: { S_F: 'kN' } });
    expect(formatRecordValueForPdf('2500', FORCE_COL, { targetUnit: 'kN', rules: [N_TO_KN] })).toBe('2500');
    expect(recordChartLines(chart(series), record, CONVERTED, [N_TO_KN])[0].points).toEqual([{ x: 1, y: 2500 }]);
  });

  it('a missing point in the middle splits the line: no segment touches it', () => {
    const record = plainRecord(rows, { columnUnits: { S_F: 'kN' }, conversionSnapshots: { '0:S_F': { convertedValue: 1 }, '2:S_F': { convertedValue: 3.7 } } });
    const f = fakePdf();
    renderRecordChart(f.pdf, chart(series), context(record, CONVERTED, []), f.helpers);
    expect(f.calls.segments.filter((s) => s.width === 0.75)).toHaveLength(0);
    expect(f.calls.diamonds).toBe(2);
  });
});

describe('Phase 66A — 4. the automatic axis', () => {
  const text = (a: ReturnType<typeof recordChartAxis>) => a.ticks.map((t) => excelFixedText(t, a.decimals));

  it('(25, 300) -> 0..300 step 50', () => {
    const a = recordChartAxis(25, 300);
    expect(a).toEqual({ min: 0, max: 300, step: 50, decimals: 0, ticks: [0, 50, 100, 150, 200, 250, 300] });
    expect(text(a)).toEqual(TICKS_0_300);
  });

  it('the spec section 9 Average range -> the same', () => {
    const ys = AS.rows.map((r) => r.M_BAVG as number);
    expect(Math.min(...ys)).toBeCloseTo(25.0021, 4);
    expect(Math.max(...ys)).toBeCloseTo(299.8827, 4);
    expect(recordChartAxis(Math.min(...ys), Math.max(...ys))).toEqual(recordChartAxis(25, 300));
  });

  it('(1000, 1010) does not start at 0: 1000..1010 step 2', () => {
    expect(recordChartAxis(1000, 1010)).toEqual({ min: 1000, max: 1010, step: 2, decimals: 0, ticks: [1000, 1002, 1004, 1006, 1008, 1010] });
  });

  it('all negative (-300, -25) -> -300..0 step 50', () => {
    expect(recordChartAxis(-300, -25)).toEqual({ min: -300, max: 0, step: 50, decimals: 0, ticks: [-300, -250, -200, -150, -100, -50, 0] });
  });

  it('a single value: 5 -> 0..6 step 1; 0 -> -1..1 step 0.5', () => {
    expect(recordChartAxis(5, 5)).toEqual({ min: 0, max: 6, step: 1, decimals: 0, ticks: [0, 1, 2, 3, 4, 5, 6] });
    expect(recordChartAxis(0, 0)).toEqual({ min: -1, max: 1, step: 0.5, decimals: 1, ticks: [-1, -0.5, 0, 0.5, 1] });
    expect(text(recordChartAxis(0, 0))).toEqual(['-1.0', '-0.5', '0.0', '0.5', '1.0']);
    expect(recordChartAxis(-5, -5)).toEqual({ min: -6, max: 0, step: 1, decimals: 0, ticks: [-6, -5, -4, -3, -2, -1, 0] });
  });

  it('(0.012, 0.048) -> 0..0.05 step 0.01, 2 decimals', () => {
    const a = recordChartAxis(0.012, 0.048);
    expect(a).toEqual({ min: 0, max: 0.05, step: 0.01, decimals: 2, ticks: [0, 0.01, 0.02, 0.03, 0.04, 0.05] });
    expect(text(a)).toEqual(['0.00', '0.01', '0.02', '0.03', '0.04', '0.05']);
  });

  it('float error does not add a tick: (0.1, 0.1 + 0.2) -> 0..0.3 step 0.05', () => {
    expect(recordChartAxis(0.1, 0.1 + 0.2)).toEqual({ min: 0, max: 0.3, step: 0.05, decimals: 2, ticks: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3] });
  });
});

describe('Phase 66A — 5. what is drawn', () => {
  it('axis titles, every tick label and the legend; 10 segments and 11 markers per line', () => {
    const f = fakePdf();
    renderRecordChart(f.pdf, chart(BOTH), context(crossheadRecord({ AS, DS })), f.helpers);
    expect(f.calls.texts.map((t) => t.s).sort()).toEqual(
      [...TICKS_0_300, ...TICKS_0_300, 'Machine Reading (mm)', 'Verification Apparatus (mm)', 'Ascending', 'Descending'].sort(),
    );
    // The Y axis title is rotated.
    expect(f.calls.texts.find((t) => t.s === 'Verification Apparatus (mm)')!.options).toEqual({ angle: 90 });

    // Data lines are 0.75 pt: per line 10 segments + its legend sample.
    const data = f.calls.segments.filter((s) => s.width === 0.75);
    expect(data.filter((s) => s.dash.length === 0)).toHaveLength(10 + 1);
    expect(data.filter((s) => s.dash.join() === '3,2')).toHaveLength(10 + 1);
    // Markers: 11 per line + 1 in the legend; line 1 diamonds, line 2 squares.
    expect(f.calls.diamonds).toBe(11 + 1);
    expect(f.calls.squares).toBe(11 + 1);
    expect(f.calls.triangles).toBe(0);
    // Gridlines 0.25 pt at the 5 inner ticks of each axis.
    expect(f.calls.segments.filter((s) => s.width === 0.25)).toHaveLength(5 + 5);
    // The plot border, stroked.
    expect(f.calls.rects.filter((r) => r[4] === 'S')).toHaveLength(1);
  });

  it('the dash is set for line 2 and reset to [] after; width and colours restored', () => {
    const f = fakePdf();
    renderRecordChart(f.pdf, chart(BOTH), context(crossheadRecord({ AS, DS })), f.helpers);
    expect(f.calls.dashes.some((d) => d.join() === '3,2')).toBe(true);
    expect(f.calls.dashes[f.calls.dashes.length - 1]).toEqual([]);
    expect(f.state.dash).toEqual([]);
    expect(f.state.width).toBe(1);
    expect(f.state.draw).toBe('#123456');
    expect(f.state.fill).toBe('#654321');
    expect(f.state.text).toBe('#111111');
  });

  it('line 3 is dotted with triangles; the style follows the series index', () => {
    const f = fakePdf();
    renderRecordChart(f.pdf, chart([line('AS'), line('NOT_HELD'), line('DS')]), context(crossheadRecord({ AS, DS })), f.helpers);
    expect(f.calls.texts.map((t) => t.s)).toEqual(expect.arrayContaining(['Ascending', 'Descending']));
    expect(f.calls.squares).toBe(0);
    expect(f.calls.diamonds).toBe(11 + 1);
    expect(f.calls.triangles).toBe(11 + 1);
    expect(f.calls.segments.filter((s) => s.width === 0.75 && s.dash.join() === '1,1.5')).toHaveLength(10 + 1);
  });

  it('every text goes through applyContentFont with the element font, Sarabun included', () => {
    for (const font of ['Helvetica', 'Sarabun']) {
      const f = fakePdf();
      renderRecordChart(f.pdf, chart(BOTH, { font, title: 'Chart A' }), context(crossheadRecord({ AS, DS })), f.helpers);
      expect(f.fonts.length).toBeGreaterThan(0);
      expect(new Set(f.fonts.map((x) => x.family))).toEqual(new Set([font]));
      for (const t of f.calls.texts) {
        expect(t.font).toEqual({ family: font, size: t.s === 'Chart A' ? 10 : 9, text: t.s });
      }
    }
  });

  it('one line set: no legend', () => {
    const f = fakePdf();
    renderRecordChart(f.pdf, chart([line('AS')]), context(crossheadRecord({ AS, DS })), f.helpers);
    expect(f.calls.texts.map((t) => t.s)).not.toContain('Ascending');
    expect(f.calls.diamonds).toBe(11);
  });

  it('through pdfTemplateRenderer: the chart prints on a record PDF', async () => {
    const template = {
      name: 'Phase 66A',
      pageSize: 'A4',
      elements: [],
      pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements: [chart(BOTH)] }],
    } as unknown as PdfTemplate;
    await pdfTemplateRenderer.renderTemplateWithContext(template, {
      ...context(crossheadRecord({ AS, DS })),
      company: { name: 'Test Co', logo: '' },
      footer: { text: '', page_number: 1, total_pages: 1 },
    } as any);
    expect([...hoisted.texts].sort()).toEqual(
      [...TICKS_0_300, ...TICKS_0_300, 'Machine Reading (mm)', 'Verification Apparatus (mm)', 'Ascending', 'Descending'].sort(),
    );
  });
});

describe('Phase 66A — 6. nothing drawn, or the old placeholder', () => {
  it('no record on jobData (a Job PDF): nothing at all', () => {
    const f = fakePdf();
    renderRecordChart(f.pdf, chart(BOTH), { job: { id: 'j1' } }, f.helpers);
    renderRecordChart(f.pdf, chart(BOTH), undefined, f.helpers);
    renderRecordChart(f.pdf, chart(BOTH), { record: crossheadRecord({ AS }) }, f.helpers);
    expect(f.calls.any).toBe(0);
    expect(f.fonts).toEqual([]);
  });

  it('series: [] draws nothing', () => {
    const f = fakePdf();
    renderRecordChart(f.pdf, chart([]), context(crossheadRecord({ AS, DS })), f.helpers);
    expect(f.calls.any).toBe(0);
  });

  it('series: [] through the renderer draws nothing either', async () => {
    const template = {
      name: 'Phase 66A', pageSize: 'A4', elements: [],
      pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements: [chart([])] }],
    } as unknown as PdfTemplate;
    await pdfTemplateRenderer.renderTemplateWithContext(template, context(crossheadRecord({ AS, DS })) as any);
    expect(hoisted.texts).toEqual([]);
    expect(hoisted.rects).toEqual([]);
  });

  it('a chart without series is exactly the old placeholder, on a record PDF too', async () => {
    const old = { id: 'ch1', type: 'chart', x: 100, y: 200, width: 300, height: 200, title: 'Monthly results' };
    const template = {
      name: 'Phase 66A', pageSize: 'A4', elements: [],
      pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements: [old] }],
    } as unknown as PdfTemplate;
    await pdfTemplateRenderer.renderTemplateWithContext(template, context(crossheadRecord({ AS, DS })) as any);
    expect(hoisted.texts).toEqual(['Monthly results']);
    expect(hoisted.rects).toEqual([
      [100, 200, 300, 200],
      [100, 200, 300, 200, 'FD'],
    ]);
  });
});

describe('Phase 66A — 7. a Force-shaped template', () => {
  const FORCE: RecorderTemplate = {
    id: 'force',
    name: 'Force',
    sections: [{ id: 'M', label: 'Calibration', order: 0, columns: [column('R', 'Machine reading'), column('F', 'Standard force')] }],
    summaryFields: [],
    directions: [
      { id: 'T', label: 'Tension', enabledBy: 'TENS' },
      { id: 'C', label: 'Compression', enabledBy: 'COMP' },
    ],
  } as unknown as RecorderTemplate;
  const record = {
    id: 'rec-force', status: 'draft', rows: [], summary: {}, columnUnits: {}, conversionSnapshots: {},
    directions: {
      T: { rows: [{ M_R: 10, M_F: 10.1 }, { M_R: 20, M_F: 20.2 }, { M_R: 50, M_F: 50.4 }] },
      C: { rows: [{ M_R: 10, M_F: 9.9 }, { M_R: 40, M_F: 39.8 }] },
    },
  } as unknown as CalibrationRecord;

  it('series on T only prints only T\'s rows', () => {
    const el = chart([{ directionId: 'T', xColumn: 'M_R', yColumn: 'M_F' }], { xAxisLabel: 'R (kN)', yAxisLabel: 'F (kN)' });
    expect(recordChartLines(el, record, FORCE)).toEqual([
      { index: 0, label: 'Tension', points: [{ x: 10, y: 10.1 }, { x: 20, y: 20.2 }, { x: 50, y: 50.4 }] },
    ]);
    const f = fakePdf();
    renderRecordChart(f.pdf, el, context(record, FORCE), f.helpers);
    expect(f.calls.diamonds).toBe(3);
    expect(f.calls.segments.filter((s) => s.width === 0.75)).toHaveLength(2);
    expect(f.calls.texts.map((t) => t.s)).not.toContain('Tension');
  });
});
