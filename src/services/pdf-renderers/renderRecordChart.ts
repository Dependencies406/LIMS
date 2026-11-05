/**
 * Phase 66A — the Record Chart: a chart element with `series` draws a record's
 * rows as lines, one per series entry (direction + X column + Y column).
 *
 * The look follows the Force Excel (docs/reference/FORCE_RECORD_FINAL.xlsm,
 * chart1.xml): straight lines through the points in row order, markers, major
 * gridlines on both axes, an automatic scale, no title unless typed. Black
 * only, so it prints in black and white: line 1 solid with diamonds, line 2
 * dashed with squares, line 3 dotted with triangles, then repeat.
 *
 * The rows come from `recordTableSource`, the helper the record table prints
 * from, and every value is the number the table would print before rounding
 * (the same frozen snapshot or `convertColumnDisplayValue`), so the chart can
 * never plot a point the table does not show.
 *
 * A chart WITHOUT `series` is the old placeholder (pdfTemplateRenderer's
 * renderChartElement) and never reaches this file.
 */

import type jsPDF from 'jspdf';
import type { ChartElement, RecordTableElement } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, ConversionRule, RecordColumn, RecorderTemplate } from '../../types';
import { resolveColumnUnitMap } from '../recordingGridDocument';
import { convertColumnDisplayValue } from '../columnConversion';
import { excelFixedText } from './excelNumberText';
import { recordTableSource } from './renderRecordTable';
import type { RendererHelpers } from './rendererHelpers';

export interface RecordChartPoint {
  x: number;
  y: number;
}

/** One drawn line. `index` = its position in `element.series` (it picks the line style). */
export interface RecordChartLine {
  index: number;
  label: string;
  /** One per source row, in row order; null = no point (the line breaks there). */
  points: Array<RecordChartPoint | null>;
}

export interface RecordChartAxis {
  min: number;
  max: number;
  step: number;
  decimals: number;
  ticks: number[];
}

/** A string the chart reads as a number: a plain decimal, optionally with an exponent. */
const PLAIN_NUMBER = /^[-+]?\d*\.?\d+([eE][-+]?\d+)?$/;

/**
 * The number a record-table cell holds before formatting, or null. Converted
 * exactly as formatRecordValueForPdf converts it: only a formula column with
 * conversionEnabled, only a number value, the frozen snapshot first.
 */
function chartValue(
  raw: unknown,
  column: RecordColumn,
  conversion: { snapshot: { convertedValue: number } | undefined; targetUnit: string | undefined; rules: ConversionRule[] },
): number | null {
  let value: number | null = null;
  if (typeof raw === 'number') {
    value = Number.isFinite(raw) ? raw : null;
  } else if (typeof raw === 'string' && PLAIN_NUMBER.test(raw.trim())) {
    value = Number(raw.trim());
  }
  if (value === null) return null;
  if (column.type === 'formula' && column.conversionEnabled && typeof raw === 'number') {
    if (conversion.snapshot) {
      const converted = conversion.snapshot.convertedValue;
      return typeof converted === 'number' && Number.isFinite(converted) ? converted : null;
    }
    const result = convertColumnDisplayValue({
      rawValue: value,
      column,
      targetUnit: conversion.targetUnit,
      rules: conversion.rules,
    });
    if (result.failure) return null;
    return Number.isFinite(result.displayValue) ? result.displayValue : null;
  }
  return value;
}

/**
 * The lines a record chart draws, in `element.series` order. A line with no
 * point (direction not performed, a column not in the template, no data) is
 * left out; the others keep their series index.
 */
export function recordChartLines(
  element: ChartElement,
  record: CalibrationRecord,
  template: RecorderTemplate,
  conversionRules: ConversionRule[] = [],
): RecordChartLine[] {
  const unitByKey = resolveColumnUnitMap(template, record.columnUnits ?? {});
  const columnByKey = new Map<string, RecordColumn>();
  for (const section of template.sections) {
    for (const column of section.columns) columnByKey.set(`${section.id}_${column.id}`, column);
  }
  const directions = template.directions ?? [];

  const lines: RecordChartLine[] = [];
  (element.series ?? []).forEach((s, index) => {
    const xColumn = s.xColumn ? columnByKey.get(s.xColumn) : undefined;
    const yColumn = s.yColumn ? columnByKey.get(s.yColumn) : undefined;
    if (!xColumn || !yColumn) return;

    const source = recordTableSource(
      { type: 'record-table', id: element.id, x: 0, y: 0, directionId: s.directionId } as RecordTableElement,
      record,
      template,
    );
    const valueOf = (row: Record<string, unknown>, ri: number, key: string, column: RecordColumn) =>
      chartValue(row[key], column, {
        snapshot: source.conversionSnapshots?.[`${ri}:${key}`],
        targetUnit: unitByKey[key],
        rules: conversionRules,
      });
    const points = (source.rows ?? []).map((row, ri) => {
      const x = valueOf(row, ri, s.xColumn, xColumn);
      const y = valueOf(row, ri, s.yColumn, yColumn);
      return x === null || y === null ? null : { x, y };
    });
    if (!points.some((p) => p !== null)) return;

    const directionLabel = s.directionId !== undefined
      ? directions.find((d) => d.id === s.directionId)?.label
      : undefined;
    lines.push({ index, label: s.label?.trim() || directionLabel || yColumn.label || '', points });
  });
  return lines;
}

/** floor / ceil of a quotient that float error may have pushed just past an integer. */
const floorQ = (q: number) => (Math.abs(q - Math.round(q)) < 1e-9 ? Math.round(q) : Math.floor(q));
const ceilQ = (q: number) => (Math.abs(q - Math.round(q)) < 1e-9 ? Math.round(q) : Math.ceil(q));

/** At most this many intervals on an axis. */
const MAX_INTERVALS = 8;

/**
 * An Excel-like automatic axis over [min, max]: from 0 when every value is
 * ≥ 0 and min ≤ 5/6 × max (to 0 for the negative mirror), else the data's
 * ends; the smallest step of 1, 2 or 5 × 10^n giving at most 8 intervals;
 * ends on multiples of the step.
 */
export function recordChartAxis(dataMin: number, dataMax: number): RecordChartAxis {
  let lo = Math.min(dataMin, dataMax);
  let hi = Math.max(dataMin, dataMax);
  if (lo === hi) {
    if (lo === 0) {
      lo = -1;
      hi = 1;
    } else {
      const d = Math.abs(lo) * 0.1;
      lo -= d;
      hi += d;
    }
  }
  if (lo >= 0 && lo <= (5 / 6) * hi) lo = 0;
  else if (hi <= 0 && hi >= (5 / 6) * lo) hi = 0;

  // Every step below 10^(floor(log10(range / 8)) - 1) × 5 gives more than 8 intervals.
  let exponent = Math.floor(Math.log10((hi - lo) / MAX_INTERVALS)) - 1;
  for (;;) {
    for (const m of [1, 2, 5]) {
      const step = Number((m * 10 ** exponent).toPrecision(12));
      const first = floorQ(lo / step);
      const last = ceilQ(hi / step);
      if (last - first <= MAX_INTERVALS) {
        const decimals = Math.min(10, Math.max(0, -exponent));
        const ticks: number[] = [];
        // `+ 0` turns -0 into 0.
        for (let k = first; k <= last; k++) ticks.push(Number((k * step).toFixed(decimals)) + 0);
        return { min: ticks[0], max: ticks[ticks.length - 1], step, decimals, ticks };
      }
    }
    exponent += 1;
  }
}

type MarkerKind = 'diamond' | 'square' | 'triangle';

/** By series index % 3. */
const LINE_STYLES: ReadonlyArray<{ dash: number[]; marker: MarkerKind }> = [
  { dash: [], marker: 'diamond' },
  { dash: [3, 2], marker: 'square' },
  { dash: [1, 1.5], marker: 'triangle' },
];

const BLACK = '#000000';
const GRID = '#bfbfbf';
const PAD = 4;
const LINE_WIDTH = 0.75;
/** Half the marker's width: about 5 pt across. */
const MARKER_R = 2.5;
const LEGEND_SAMPLE = 18;

function drawMarker(pdf: jsPDF, kind: MarkerKind, cx: number, cy: number): void {
  if (kind === 'diamond') {
    pdf.lines([[MARKER_R, MARKER_R], [-MARKER_R, MARKER_R], [-MARKER_R, -MARKER_R]], cx, cy - MARKER_R, [1, 1], 'F', true);
  } else if (kind === 'square') {
    pdf.rect(cx - 2, cy - 2, 4, 4, 'F');
  } else {
    pdf.triangle(cx - MARKER_R, cy + 2.2, cx + MARKER_R, cy + 2.2, cx, cy - 2.3, 'F');
  }
}

/**
 * Draws the record chart inside the element's box. Nothing at all without a
 * record and its pinned template on jobData (e.g. a Job PDF), or when no line
 * has a point. Leaves the dash, line width and colours as it found them.
 */
export function renderRecordChart(
  pdf: jsPDF,
  element: ChartElement,
  jobData: any,
  helpers: RendererHelpers,
): void {
  const record: CalibrationRecord | undefined = jobData?.record;
  const template: RecorderTemplate | undefined = jobData?.recordTemplate;
  if (!record || !template) return;
  const conversionRules: ConversionRule[] = jobData?.conversionRules ?? [];
  const lines = recordChartLines(element, record, template, conversionRules);
  if (lines.length === 0) return;

  const points = lines.flatMap((l) => l.points.filter((p): p is RecordChartPoint => p !== null));
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const xAxis = recordChartAxis(Math.min(...xs), Math.max(...xs));
  const yAxis = recordChartAxis(Math.min(...ys), Math.max(...ys));

  const x0 = element.x ?? 0;
  const y0 = element.y ?? 0;
  const w = element.width ?? 400;
  const h = element.height ?? 260;
  const f = element.fontSize ?? 9;
  const family = element.font || 'Helvetica';

  // Every text: normalised, then its font (Thai switches to Sarabun), as the record table.
  const prepare = (text: string, size: number): string => {
    const t = helpers.normalizePdfText(text);
    helpers.applyContentFont(pdf, t, family, 'normal', size);
    return t;
  };
  const widthOf = (text: string, size: number): number => pdf.getTextWidth(prepare(text, size));
  const put = (text: string, size: number, x: number, y: number, options?: { angle: number }) => {
    const t = prepare(text, size);
    if (options) pdf.text(t, x, y, options);
    else pdf.text(t, x, y);
  };

  const title = element.title?.trim() ?? '';
  const xTitle = element.xAxisLabel?.trim() ?? '';
  const yTitle = element.yAxisLabel?.trim() ?? '';
  const xTickTexts = xAxis.ticks.map((t) => excelFixedText(t, xAxis.decimals));
  const yTickTexts = yAxis.ticks.map((t) => excelFixedText(t, yAxis.decimals));

  // Legend rows: [sample][gap][label], items 10 pt apart, centred; a new row only when one does not fit.
  const showLegend = (element.series?.length ?? 0) >= 2;
  const legendRowH = f * 1.4;
  const legendRows: Array<Array<{ line: RecordChartLine; width: number }>> = [];
  if (showLegend) {
    const maxRow = w - PAD * 2;
    let row: Array<{ line: RecordChartLine; width: number }> = [];
    let rowW = 0;
    for (const line of lines) {
      const width = LEGEND_SAMPLE + 3 + widthOf(line.label, f);
      const next = row.length === 0 ? width : rowW + 10 + width;
      if (row.length > 0 && next > maxRow) {
        legendRows.push(row);
        row = [{ line, width }];
        rowW = width;
      } else {
        row.push({ line, width });
        rowW = next;
      }
    }
    if (row.length > 0) legendRows.push(row);
  }

  // ── Layout: top down, then bottom up, then left to right ──
  let top = y0 + PAD;
  const titleBaseline = top + (f + 1) * 0.8;
  if (title) top += (f + 1) * 1.2 + PAD;
  const plotTop = top + f * 0.5;

  let bottom = y0 + h - PAD;
  const legendTop = bottom - legendRows.length * legendRowH;
  if (legendRows.length > 0) bottom = legendTop - PAD;
  const xTitleBaseline = bottom - f * 0.3;
  if (xTitle) bottom -= f * 1.2 + 2;
  bottom -= f * 1.2 + 3;
  const plotBottom = bottom;

  let left = x0 + PAD;
  const yTitleBaseline = left + f * 0.8;
  if (yTitle) left += f * 1.2 + 2;
  const yTickWidth = Math.max(...yTickTexts.map((t) => widthOf(t, f)));
  const plotLeft = left + yTickWidth + 3;
  const plotRight = x0 + w - PAD - widthOf(xTickTexts[xTickTexts.length - 1], f) / 2;

  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;
  if (plotW <= 0 || plotH <= 0) return;

  const px = (v: number) => plotLeft + ((v - xAxis.min) / (xAxis.max - xAxis.min)) * plotW;
  const py = (v: number) => plotBottom - ((v - yAxis.min) / (yAxis.max - yAxis.min)) * plotH;

  const before = {
    lineWidth: pdf.getLineWidth(),
    draw: pdf.getDrawColor(),
    fill: pdf.getFillColor(),
    text: pdf.getTextColor(),
  };
  try {
    pdf.setLineDashPattern([], 0);

    // Major gridlines at every tick, not on the border.
    pdf.setDrawColor(GRID);
    pdf.setLineWidth(0.25);
    for (const t of xAxis.ticks) {
      if (t !== xAxis.min && t !== xAxis.max) pdf.line(px(t), plotTop, px(t), plotBottom);
    }
    for (const t of yAxis.ticks) {
      if (t !== yAxis.min && t !== yAxis.max) pdf.line(plotLeft, py(t), plotRight, py(t));
    }

    pdf.setDrawColor(BLACK);
    pdf.setLineWidth(0.5);
    pdf.rect(plotLeft, plotTop, plotW, plotH, 'S');

    pdf.setTextColor(BLACK);
    if (title) put(title, f + 1, x0 + (w - widthOf(title, f + 1)) / 2, titleBaseline);
    xAxis.ticks.forEach((t, i) => {
      put(xTickTexts[i], f, px(t) - widthOf(xTickTexts[i], f) / 2, plotBottom + 3 + f * 0.8);
    });
    yAxis.ticks.forEach((t, i) => {
      put(yTickTexts[i], f, plotLeft - 3 - widthOf(yTickTexts[i], f), py(t) + f * 0.3);
    });
    if (xTitle) put(xTitle, f, (plotLeft + plotRight) / 2 - widthOf(xTitle, f) / 2, xTitleBaseline);
    // Rotated 90°: the text runs upward, centred on the plot's height.
    if (yTitle) put(yTitle, f, yTitleBaseline, (plotTop + plotBottom) / 2 + widthOf(yTitle, f) / 2, { angle: 90 });

    pdf.setDrawColor(BLACK);
    pdf.setFillColor(BLACK);
    pdf.setLineWidth(LINE_WIDTH);
    for (const line of lines) {
      const style = LINE_STYLES[line.index % LINE_STYLES.length];
      pdf.setLineDashPattern(style.dash, 0);
      for (let i = 1; i < line.points.length; i++) {
        const a = line.points[i - 1];
        const b = line.points[i];
        if (a && b) pdf.line(px(a.x), py(a.y), px(b.x), py(b.y));
      }
      pdf.setLineDashPattern([], 0);
      for (const p of line.points) {
        if (p) drawMarker(pdf, style.marker, px(p.x), py(p.y));
      }
    }

    legendRows.forEach((row, r) => {
      const rowW = row.reduce((sum, item) => sum + item.width, 0) + 10 * (row.length - 1);
      let sx = x0 + (w - rowW) / 2;
      const mid = legendTop + r * legendRowH + legendRowH / 2;
      for (const { line, width } of row) {
        const style = LINE_STYLES[line.index % LINE_STYLES.length];
        pdf.setLineWidth(LINE_WIDTH);
        pdf.setLineDashPattern(style.dash, 0);
        pdf.line(sx, mid, sx + LEGEND_SAMPLE, mid);
        pdf.setLineDashPattern([], 0);
        drawMarker(pdf, style.marker, sx + LEGEND_SAMPLE / 2, mid);
        put(line.label, f, sx + LEGEND_SAMPLE + 3, mid + f * 0.3);
        sx += width + 10;
      }
    });
  } finally {
    pdf.setLineDashPattern([], 0);
    pdf.setLineWidth(before.lineWidth);
    pdf.setDrawColor(before.draw);
    pdf.setFillColor(before.fill);
    pdf.setTextColor(before.text);
  }
}
