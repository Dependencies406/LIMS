/**
 * Lab Equipment Table Sub-Renderer (Phase 99A)
 *
 * Draws a 'lab-equipment-table' element: the lab's own equipment, from the
 * Equipment Control module. Modelled on renderTrainingTable.ts:
 *  - ONE layout function (computeLabEquipmentTableLayout) and ONE measuring
 *    function (measureLabEquipmentTableRows), used by both the measure pass
 *    (pdfTemplateRenderer.ts) and the draw pass below, so a table's measured
 *    row heights equal its drawn row heights (Phase 48B);
 *  - fonts sampled from the FULL row list, never from a page's slice.
 *
 * Rows come from equipmentTemplatePrintService's context:
 *   register           → context.equipmentRegister.list        (EquipmentRecord[])
 *   calibrationHistory → context.labEquipment.calibrationEvents (CalibrationEvent[])
 *   usageLogs          → context.usageLogs.list                 (UsageLog[])
 *
 * Cell texts are the ones equipmentExportService prints today (pinned in
 * phase99aEquipmentPdf.test.ts); dates print in the element's dateFormat,
 * 'DD/MM/YYYY' when absent (owner ruling R3).
 */

import type jsPDF from 'jspdf';
import type { LabEquipmentTableElement, LabEquipmentTableSource } from '../../modules/pdf-template-builder/types';
import type { CalibrationEvent, EquipmentRecord, EquipmentStatus, UsageLog } from '../../types';
import { computeSafeLineHeight } from '../pdfTextLayoutService';
import { parseDateStringAsLocal } from '../../utils/dateUtils';
import { linkedJobLines } from '../../utils/usageLogJob';
import { equipmentService } from '../equipmentControlService';
import type { RendererHelpers } from './rendererHelpers';

export const LAB_EQUIPMENT_TABLE_CELL_PADDING = 3;
export const LAB_EQUIPMENT_TABLE_DEFAULT_ROW_HEIGHT = 16;
export const LAB_EQUIPMENT_TABLE_DEFAULT_DATE_FORMAT = 'DD/MM/YYYY';

/** The line printed when the source has no rows. */
export const LAB_EQUIPMENT_TABLE_EMPTY_TEXT: Record<LabEquipmentTableSource, string> = {
  register: 'No equipment.',
  calibrationHistory: 'No calibration events recorded.',
  usageLogs: 'No usage logs.',
};

/** Text colours used today by equipmentExportService. */
export const LAB_EQUIPMENT_GREEN: [number, number, number] = [22, 163, 74];
export const LAB_EQUIPMENT_RED: [number, number, number] = [220, 38, 38];

/** The columns that are coloured today; every other cell uses cellStyle.color. */
const COLOURED_COLUMNS: Record<LabEquipmentTableSource, ReadonlySet<string>> = {
  register: new Set<string>(),
  calibrationHistory: new Set(['result']),
  usageLogs: new Set(['visual', 'functional', 'calDocs', 'condition', 'overall']),
};
const GREEN_TEXTS: ReadonlySet<string> = new Set(['Pass', 'PASS', 'Valid', 'Normal']);
const RED_TEXTS: ReadonlySet<string> = new Set(['Fail', 'FAIL', 'Expired', 'Abnormal']);

/** The rows a lab-equipment-table prints, from the print context. A missing value → []. */
export function labEquipmentRows(element: Pick<LabEquipmentTableElement, 'source'>, context: any): unknown[] {
  let value: unknown;
  switch (element.source) {
    case 'register':
      value = context?.equipmentRegister?.list;
      break;
    case 'calibrationHistory':
      value = context?.labEquipment?.calibrationEvents;
      break;
    case 'usageLogs':
      value = context?.usageLogs?.list;
      break;
    default:
      value = undefined;
  }
  return Array.isArray(value) ? value : [];
}

/** "YYYY-MM-DD" → formatted local date; blank or unreadable → "—". */
function dateCell(value: unknown, formatDate: (date: Date) => string): string {
  if (typeof value !== 'string' || !value) return '—';
  const date = parseDateStringAsLocal(value);
  if (isNaN(date.getTime())) return '—';
  return formatDate(date);
}

function orDash(value: unknown): string {
  return typeof value === 'string' && value ? value : '—';
}

/**
 * The text of one cell. `rowIndex` is the row's index in the FULL list, so
 * `no` keeps counting on later pages. A blank value is "—", except a blank
 * calibration-history `notes`, which is "" as today. An unknown column → "—".
 * A linked job keeps its separate lines ("\n"-joined).
 */
export function labEquipmentCellText(
  source: LabEquipmentTableSource,
  row: unknown,
  columnId: string,
  rowIndex: number,
  formatDate: (date: Date) => string,
): string {
  if (source === 'register') {
    const e = (row ?? {}) as Partial<EquipmentRecord>;
    switch (columnId) {
      case 'no': return String(rowIndex + 1);
      case 'id': return orDash(e.id);
      case 'name': return orDash(e.name);
      case 'capacity': return orDash(e.capacity);
      case 'category': return orDash(e.category);
      case 'serialNumber': return orDash(e.serialNumber);
      case 'status': return e.status ? orDash(equipmentService.getStatusLabel(e.status as EquipmentStatus)) : '—';
      case 'custodian': return orDash(e.custodianName || e.custodian);
      case 'lastCalibrationDate': return dateCell(e.lastCalibrationDate, formatDate);
      case 'nextCalibrationDate': return dateCell(e.nextCalibrationDate, formatDate);
      case 'manufacturer': return orDash(e.manufacturer);
      case 'model': return orDash(e.model);
      case 'location': return orDash(e.location);
      default: return '—';
    }
  }

  if (source === 'calibrationHistory') {
    const ev = (row ?? {}) as Partial<CalibrationEvent>;
    switch (columnId) {
      case 'sentDate': return dateCell(ev.sentDate, formatDate);
      case 'receivedDate': return dateCell(ev.receivedDate, formatDate);
      case 'calibrationLab': return orDash(ev.calibrationLab);
      case 'certificateNumber': return orDash(ev.certificateNumber);
      case 'result': return ev.result ? String(ev.result).toUpperCase() : '—';
      case 'notes': return typeof ev.notes === 'string' ? ev.notes : '';
      case 'calibrationDate': return dateCell(ev.calibrationDate, formatDate);
      case 'conditionBeforeSend': return orDash(ev.conditionBeforeSend);
      case 'conditionAfterReceive': return orDash(ev.conditionAfterReceive);
      default: return '—';
    }
  }

  if (source === 'usageLogs') {
    const log = (row ?? {}) as Partial<UsageLog>;
    switch (columnId) {
      case 'date': return dateCell(log.date, formatDate);
      case 'operator': return orDash(log.operatorName || log.operator);
      case 'linkedJob': {
        const lines = linkedJobLines(log as UsageLog);
        return lines.length === 0 ? '—' : lines.join('\n');
      }
      case 'visual': return log.visualInspection === 'pass' ? 'Pass' : 'Fail';
      case 'functional': return log.functionalCheck === 'pass' ? 'Pass' : 'Fail';
      case 'calDocs':
        return log.documentCheck === 'valid' ? 'Valid'
          : log.documentCheck === 'expired' ? 'Expired' : 'N/A';
      case 'refValues': return log.refValuesVerified ? 'Yes' : '—';
      case 'condition': return log.equipmentCondition === 'normal' ? 'Normal' : 'Abnormal';
      case 'overall': return log.overallResult ? String(log.overallResult).toUpperCase() : '—';
      case 'abnormal':
        return [log.abnormalDetails, log.actionTaken ? `Action: ${log.actionTaken}` : '']
          .filter(Boolean).join(' · ') || '—';
      case 'notes': return orDash(log.notes);
      default: return '—';
    }
  }

  return '—';
}

/** Green / red for the columns coloured today; null = use cellStyle.color. */
export function labEquipmentCellColor(
  source: LabEquipmentTableSource,
  columnId: string,
  text: string,
): [number, number, number] | null {
  if (!COLOURED_COLUMNS[source]?.has(columnId)) return null;
  if (GREEN_TEXTS.has(text)) return LAB_EQUIPMENT_GREEN;
  if (RED_TEXTS.has(text)) return LAB_EQUIPMENT_RED;
  return null;
}

/** Layout values shared by the draw pass and `measureLabEquipmentTableRows`. */
export interface LabEquipmentTableLayout {
  source: LabEquipmentTableSource;
  /** Visible columns, sorted by `order`. */
  columns: any[];
  /** Column widths scaled to the table width. */
  colWidths: number[];
  tableWidth: number;
  fontSize: number;
  headerFontSize: number;
  headerBold: boolean;
  cellBold: boolean;
  headerFont: string;
  cellFont: string;
  /** Normalized header label per column (what is drawn). */
  headerLabels: string[];
  headerSample: string;
  /** Raw cell texts of the FULL row list, [row][column] (colour is decided on these). */
  cellTexts: string[][];
  /** All cells of the FULL row list (never a slice). */
  bodySample: string;
  lineHeight: number;
  headerLineHeight: number;
}

/**
 * The ONE place a lab-equipment-table's layout is decided, so the measure
 * pass and the draw pass cannot drift. Every cell text of the full list is
 * worked out here, so `no` counts on and every page picks the same font.
 */
export function computeLabEquipmentTableLayout(
  element: LabEquipmentTableElement,
  allRows: unknown[],
  helpers: Pick<RendererHelpers, 'normalizePdfText' | 'formatDate'>,
): LabEquipmentTableLayout {
  const source: LabEquipmentTableSource = element.source ?? 'register';
  const columns = (element.columns || [])
    .filter((c: any) => c.visible !== false)
    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));

  const headerStyle = element.headerStyle || {};
  const cellStyle = element.cellStyle || {};
  const fontSize = element.fontSize ?? element.cellStyle?.fontSize ?? 9;
  const headerFontSize = element.headerFontSize ?? element.headerStyle?.fontSize ?? 9;

  // Columns are always scaled to the table width (up or down).
  const totalColWidth = columns.reduce((sum: number, c: any) => sum + (c.width ?? 60), 0);
  const tableWidth = element.width ?? totalColWidth;
  const scale = totalColWidth > 0 ? tableWidth / totalColWidth : 1;
  const colWidths = columns.map((c: any) => (c.width ?? 60) * scale);

  const dateFormat = element.dateFormat || LAB_EQUIPMENT_TABLE_DEFAULT_DATE_FORMAT;
  const formatDate = (date: Date) => helpers.formatDate(date, dateFormat);

  const headerLabels: string[] = columns.map((c: any) => helpers.normalizePdfText(c.label || c.id));
  const headerSample = headerLabels.join(' ');
  const cellTexts = allRows.map((row, rowIndex) =>
    columns.map((c: any) => labEquipmentCellText(source, row, c.id, rowIndex, formatDate)));
  const bodySample = cellTexts
    .map((cells) => cells.map((t) => helpers.normalizePdfText(t)).join(' '))
    .join(' ');

  return {
    source,
    columns,
    colWidths,
    tableWidth,
    fontSize,
    headerFontSize,
    headerBold: headerStyle.bold ?? true,
    cellBold: cellStyle.bold ?? false,
    headerFont: headerStyle.font ?? 'Helvetica',
    cellFont: cellStyle.font ?? 'Helvetica',
    headerLabels,
    headerSample,
    cellTexts,
    bodySample,
    lineHeight: computeSafeLineHeight({ fontSize, text: bodySample }),
    headerLineHeight: computeSafeLineHeight({ fontSize: headerFontSize, text: headerSample }),
  };
}

/**
 * Wraps a cell. Each "\n"-line is wrapped on its own and the results joined:
 * wrapTextForCell puts an EMPTY line between "\n"-separated paragraphs, which
 * a linked job (number / title / customer) must not get.
 */
function wrapCellLines(
  text: string,
  maxWidth: number,
  fontSize: number,
  pdf: jsPDF,
  helpers: Pick<RendererHelpers, 'wrapTextForCell'>,
): string[] {
  const out: string[] = [];
  for (const line of String(text ?? '').split(/\r?\n/)) {
    out.push(...helpers.wrapTextForCell(line, maxWidth, fontSize, pdf));
  }
  return out.length > 0 ? out : [''];
}

/**
 * Wraps the header and rows [rowStart, rowEnd) of the full list exactly as
 * they will be drawn and returns the heights plus the wrapped lines (the draw
 * pass draws these lines). Height = max(default row height, lines ×
 * lineHeight + 2 × padding); line heights are already in pt.
 */
export function measureLabEquipmentTableRows(
  pdf: jsPDF,
  layout: LabEquipmentTableLayout,
  rowStart: number,
  rowEnd: number,
  helpers: RendererHelpers,
): { headerHeight: number; rowHeights: number[]; headerLines: string[][]; rowLines: string[][][] } {
  const { columns, colWidths } = layout;
  const cellPadding = LAB_EQUIPMENT_TABLE_CELL_PADDING;

  helpers.applyContentFont(pdf, layout.headerSample, layout.headerFont, layout.headerBold ? 'bold' : 'normal', layout.headerFontSize);
  let headerHeight = LAB_EQUIPMENT_TABLE_DEFAULT_ROW_HEIGHT;
  const headerLines = columns.map((_c: any, i: number) => {
    const lines = wrapCellLines(
      layout.headerLabels[i],
      Math.max(1, colWidths[i] - cellPadding * 2),
      layout.headerFontSize,
      pdf,
      helpers,
    );
    headerHeight = Math.max(headerHeight, lines.length * layout.headerLineHeight + cellPadding * 2);
    return lines;
  });

  helpers.applyContentFont(pdf, layout.bodySample, layout.cellFont, layout.cellBold ? 'bold' : 'normal', layout.fontSize);
  const rowHeights: number[] = [];
  const rowLines = layout.cellTexts.slice(rowStart, rowEnd).map((cells) => {
    let rowHeight = LAB_EQUIPMENT_TABLE_DEFAULT_ROW_HEIGHT;
    const wrapped = columns.map((_col: any, i: number) => {
      const text = helpers.normalizePdfText(cells[i]);
      const lines = wrapCellLines(text, Math.max(1, colWidths[i] - cellPadding * 2), layout.fontSize, pdf, helpers);
      rowHeight = Math.max(rowHeight, lines.length * layout.lineHeight + cellPadding * 2);
      return lines;
    });
    rowHeights.push(rowHeight);
    return wrapped;
  });

  return { headerHeight, rowHeights, headerLines, rowLines };
}

export function renderLabEquipmentTable(
  pdf: jsPDF,
  element: LabEquipmentTableElement,
  context: any,
  slice: { rowStart: number; rowEnd: number } | undefined,
  helpers: RendererHelpers,
): void {
  const allRows = labEquipmentRows(element, context);
  const rowStart = slice ? Math.max(0, slice.rowStart) : 0;
  const rowEnd   = slice ? Math.min(allRows.length, Math.max(rowStart, slice.rowEnd)) : allRows.length;

  const layout = computeLabEquipmentTableLayout(element, allRows, helpers);
  const { source, columns, colWidths, tableWidth, fontSize, headerFontSize, headerBold, cellBold, lineHeight, headerLineHeight } = layout;
  if (columns.length === 0) return;

  const borderColor   = element.borderColor  || '#000000';
  const borderWidth   = element.borderWidth  ?? 0.5;
  const headerStyle   = element.headerStyle  || {};
  const cellStyle     = element.cellStyle    || {};
  const cellPadding      = LAB_EQUIPMENT_TABLE_CELL_PADDING;
  const defaultRowHeight = LAB_EQUIPMENT_TABLE_DEFAULT_ROW_HEIGHT;

  const { headerHeight, rowHeights, headerLines, rowLines } =
    measureLabEquipmentTableRows(pdf, layout, rowStart, rowEnd, helpers);

  let currentY = element.y;

  // ── Header row ──────────────────────────────────────────────────────────
  const headerBgColor = headerStyle.backgroundColor || '#e5e7eb';
  const headerTextColor = headerStyle.color || '#111827';

  pdf.setFillColor(headerBgColor);
  pdf.rect(element.x, currentY, tableWidth, headerHeight, 'F');
  pdf.setDrawColor(borderColor);
  pdf.setLineWidth(borderWidth);
  pdf.rect(element.x, currentY, tableWidth, headerHeight, 'S');

  helpers.applyContentFont(pdf, layout.headerSample, layout.headerFont, headerBold ? 'bold' : 'normal', headerFontSize);
  pdf.setTextColor(headerTextColor);

  // Phase 99B (owner ruling B1): heads follow headerStyle.align with the body
  // cells' x rule; absent or 'left' makes exactly the call it always made.
  const headerAlign = headerStyle.align === 'center' || headerStyle.align === 'right' ? headerStyle.align : 'left';

  let xPos = element.x;
  for (let c = 0; c < columns.length; c++) {
    const colWidth = colWidths[c];
    // One line per text() call — never jsPDF's own maxWidth wrapping, which
    // cannot split Thai (no spaces between words).
    let lineY = currentY + cellPadding + headerFontSize;
    for (const line of headerLines[c]) {
      if (headerAlign === 'left') {
        pdf.text(line, xPos + cellPadding, lineY);
      } else {
        const headX = headerAlign === 'right' ? xPos + colWidth - cellPadding : xPos + colWidth / 2;
        pdf.text(line, headX, lineY, { align: headerAlign });
      }
      lineY += headerLineHeight;
    }
    pdf.setDrawColor(borderColor);
    pdf.setLineWidth(borderWidth);
    pdf.line(xPos, currentY, xPos, currentY + headerHeight);
    xPos += colWidth;
  }
  pdf.line(xPos, currentY, xPos, currentY + headerHeight);
  currentY += headerHeight;

  // ── Data rows ───────────────────────────────────────────────────────────
  const rowBg     = cellStyle.backgroundColor || '#ffffff';
  const altBg     = '#f9fafb';
  const textColor = cellStyle.color || '#111827';

  helpers.applyContentFont(pdf, layout.bodySample, layout.cellFont, cellBold ? 'bold' : 'normal', fontSize);

  for (let i = 0; i < rowLines.length; i++) {
    const rowHeight = rowHeights[i];
    const fullIndex = rowStart + i;

    const bg = fullIndex % 2 === 0 ? rowBg : altBg;
    pdf.setFillColor(bg);
    pdf.rect(element.x, currentY, tableWidth, rowHeight, 'F');
    pdf.setDrawColor(borderColor);
    pdf.setLineWidth(borderWidth);
    pdf.rect(element.x, currentY, tableWidth, rowHeight, 'S');

    xPos = element.x;
    for (let c = 0; c < columns.length; c++) {
      const col = columns[c];
      const colWidth = colWidths[c];

      const colour = labEquipmentCellColor(source, col.id, layout.cellTexts[fullIndex][c]);
      if (colour) pdf.setTextColor(colour[0], colour[1], colour[2]);
      else pdf.setTextColor(textColor);

      const align = col.align ?? 'left';
      const textX =
        align === 'right'  ? xPos + colWidth - cellPadding :
        align === 'center' ? xPos + colWidth / 2           :
        xPos + cellPadding;

      let lineY = currentY + cellPadding + fontSize;
      for (const line of rowLines[i][c]) {
        pdf.text(line, textX, lineY, { align });
        lineY += lineHeight;
      }

      pdf.setDrawColor(borderColor);
      pdf.setLineWidth(borderWidth);
      pdf.line(xPos, currentY, xPos, currentY + rowHeight);
      xPos += colWidth;
    }
    pdf.line(xPos, currentY, xPos, currentY + rowHeight);
    currentY += rowHeight;
  }

  // ── Empty-state ─────────────────────────────────────────────────────────
  if (allRows.length === 0) {
    const emptyText = LAB_EQUIPMENT_TABLE_EMPTY_TEXT[source] ?? LAB_EQUIPMENT_TABLE_EMPTY_TEXT.register;
    pdf.setFillColor('#ffffff');
    pdf.rect(element.x, currentY, tableWidth, defaultRowHeight, 'F');
    pdf.setDrawColor(borderColor);
    pdf.setLineWidth(borderWidth);
    pdf.rect(element.x, currentY, tableWidth, defaultRowHeight, 'S');
    helpers.applyContentFont(pdf, emptyText, 'Helvetica', 'normal', fontSize);
    pdf.setTextColor('#6b7280');
    pdf.text(emptyText, element.x + cellPadding, currentY + cellPadding + fontSize);
  }
}
