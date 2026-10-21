/**
 * Training Records Table Sub-Renderer
 *
 * Renders a single training-table element to jsPDF.
 * Data is supplied by staffPdfService as staffData.training.records.
 *
 * Column IDs map directly to TrainingRecord field names:
 *   staffName | courseName | trainingFormat | duration | organizer | status | completionDate | remarks
 */

import type jsPDF from 'jspdf';
import type { TrainingTableElement } from '../../modules/pdf-template-builder/types';
import type { TrainingRecord } from '../../types';
import { computeSafeLineHeight } from '../pdfTextLayoutService';
import type { RendererHelpers } from './rendererHelpers';

/** Format a completion date ISO string (YYYY-MM-DD) for display. */
function fmtDate(iso: string | undefined): string {
  if (!iso) return '—';
  try {
    return new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  } catch {
    return iso;
  }
}

/** Get display text for a cell in the training records table. */
function getCellText(record: TrainingRecord, colId: string): string {
  switch (colId) {
    case 'staffName':      return record.staffName || '—';
    case 'courseName':     return record.courseName || '—';
    case 'trainingFormat': return record.trainingFormat || '—';
    case 'duration':       return record.duration || '—';
    case 'organizer':      return record.organizer || '—';
    case 'status':         return record.status || '—';
    case 'completionDate': return fmtDate(record.completionDate);
    case 'certificateUrl': return record.certificateUrl ? 'Yes' : '—';
    case 'remarks':        return record.remarks || '—';
    default:               return '—';
  }
}

export const TRAINING_TABLE_CELL_PADDING = 3;
export const TRAINING_TABLE_DEFAULT_ROW_HEIGHT = 16;

/** Layout values shared by the draw pass and `measureTrainingTableHeights`. */
export interface TrainingTableLayout {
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
  /** All cells of the FULL record list (never a slice). */
  bodySample: string;
  lineHeight: number;
  headerLineHeight: number;
}

/**
 * Phase 48B: the ONE place the training table's layout is decided, so the
 * measure pass (pdfTemplateRenderer.ts) and the draw pass cannot drift.
 * Samples come from the FULL record list so every page picks the same font.
 */
export function computeTrainingTableLayout(
  element: TrainingTableElement,
  allRecords: TrainingRecord[],
  helpers: Pick<RendererHelpers, 'normalizePdfText'>,
): TrainingTableLayout {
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

  const headerLabels: string[] = columns.map((c: any) => helpers.normalizePdfText(c.label || c.id));
  const headerSample = headerLabels.join(' ');
  const bodySample = allRecords
    .map((r) => columns.map((c: any) => helpers.normalizePdfText(getCellText(r, c.id))).join(' '))
    .join(' ');

  return {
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
    bodySample,
    lineHeight: computeSafeLineHeight({ fontSize, text: bodySample }),
    headerLineHeight: computeSafeLineHeight({ fontSize: headerFontSize, text: headerSample }),
  };
}

/**
 * Wraps the header and the given records exactly as they will be drawn and
 * returns the heights plus the wrapped lines (the draw pass draws these lines).
 * Height = max(default row height, lines × lineHeight + 2 × padding); line
 * heights are already in pt.
 */
export function measureTrainingTableRows(
  pdf: jsPDF,
  layout: TrainingTableLayout,
  records: TrainingRecord[],
  helpers: RendererHelpers,
): { headerHeight: number; rowHeights: number[]; headerLines: string[][]; rowLines: string[][][] } {
  const { columns, colWidths } = layout;
  const cellPadding = TRAINING_TABLE_CELL_PADDING;

  helpers.applyContentFont(pdf, layout.headerSample, layout.headerFont, layout.headerBold ? 'bold' : 'normal', layout.headerFontSize);
  let headerHeight = TRAINING_TABLE_DEFAULT_ROW_HEIGHT;
  const headerLines = columns.map((_c: any, i: number) => {
    const lines = helpers.wrapTextForCell(
      layout.headerLabels[i],
      Math.max(1, colWidths[i] - cellPadding * 2),
      layout.headerFontSize,
      pdf,
    );
    headerHeight = Math.max(headerHeight, lines.length * layout.headerLineHeight + cellPadding * 2);
    return lines;
  });

  helpers.applyContentFont(pdf, layout.bodySample, layout.cellFont, layout.cellBold ? 'bold' : 'normal', layout.fontSize);
  const rowHeights: number[] = [];
  const rowLines = records.map((record) => {
    let rowHeight = TRAINING_TABLE_DEFAULT_ROW_HEIGHT;
    const cells = columns.map((col: any, i: number) => {
      const text = helpers.normalizePdfText(getCellText(record, col.id));
      const lines = helpers.wrapTextForCell(text, Math.max(1, colWidths[i] - cellPadding * 2), layout.fontSize, pdf);
      rowHeight = Math.max(rowHeight, lines.length * layout.lineHeight + cellPadding * 2);
      return lines;
    });
    rowHeights.push(rowHeight);
    return cells;
  });

  return { headerHeight, rowHeights, headerLines, rowLines };
}

export function renderTrainingTable(
  pdf: jsPDF,
  element: TrainingTableElement,
  staffData: { training?: { records?: TrainingRecord[] } },
  slice: { rowStart: number; rowEnd: number } | undefined,
  helpers: RendererHelpers,
): void {
  const allRecords: TrainingRecord[] = Array.isArray(staffData.training?.records)
    ? staffData.training!.records
    : [];
  const rowStart = slice ? Math.max(0, slice.rowStart) : 0;
  const rowEnd   = slice ? Math.max(rowStart, slice.rowEnd) : allRecords.length;
  const records  = allRecords.slice(rowStart, rowEnd);

  const layout = computeTrainingTableLayout(element, allRecords, helpers);
  const { columns, colWidths, tableWidth, fontSize, headerFontSize, headerBold, cellBold, lineHeight, headerLineHeight } = layout;
  if (columns.length === 0) return;

  const borderColor   = element.borderColor  || '#000000';
  const borderWidth   = element.borderWidth  ?? 0.5;
  const headerStyle   = element.headerStyle  || {};
  const cellStyle     = element.cellStyle    || {};
  const cellPadding      = TRAINING_TABLE_CELL_PADDING;
  const defaultRowHeight = TRAINING_TABLE_DEFAULT_ROW_HEIGHT;

  const { headerHeight, rowHeights, headerLines, rowLines } =
    measureTrainingTableRows(pdf, layout, records, helpers);

  let currentY = element.y;

  // ── Header row ──────────────────────────────────────────────────────────
  const headerBgColor = headerStyle.backgroundColor || '#e5e7eb'; // gray-200
  const headerTextColor = headerStyle.color || '#111827';

  pdf.setFillColor(headerBgColor);
  pdf.rect(element.x, currentY, tableWidth, headerHeight, 'F');
  pdf.setDrawColor(borderColor);
  pdf.setLineWidth(borderWidth);
  pdf.rect(element.x, currentY, tableWidth, headerHeight, 'S');

  helpers.applyContentFont(pdf, layout.headerSample, layout.headerFont, headerBold ? 'bold' : 'normal', headerFontSize);
  pdf.setTextColor(headerTextColor);

  let xPos = element.x;
  for (let c = 0; c < columns.length; c++) {
    const colWidth = colWidths[c];

    // Wrapped lines, one per line — never jsPDF's own maxWidth wrapping,
    // which cannot split Thai (no spaces between words).
    let lineY = currentY + cellPadding + headerFontSize;
    for (const line of headerLines[c]) {
      pdf.text(line, xPos + cellPadding, lineY);
      lineY += headerLineHeight;
    }

    // Vertical separator
    pdf.setDrawColor(borderColor);
    pdf.setLineWidth(borderWidth);
    pdf.line(xPos, currentY, xPos, currentY + headerHeight);
    xPos += colWidth;
  }
  // Final right border
  pdf.line(xPos, currentY, xPos, currentY + headerHeight);
  currentY += headerHeight;

  // ── Data rows ───────────────────────────────────────────────────────────
  const rowBg       = cellStyle.backgroundColor || '#ffffff';
  const altBg       = '#f9fafb'; // gray-50
  const textColor   = cellStyle.color || '#111827';

  helpers.applyContentFont(pdf, layout.bodySample, layout.cellFont, cellBold ? 'bold' : 'normal', fontSize);

  for (let i = 0; i < records.length; i++) {
    const rowHeight = rowHeights[i];

    // Row background
    const bg = i % 2 === 0 ? rowBg : altBg;
    pdf.setFillColor(bg);
    pdf.rect(element.x, currentY, tableWidth, rowHeight, 'F');
    pdf.setDrawColor(borderColor);
    pdf.setLineWidth(borderWidth);
    pdf.rect(element.x, currentY, tableWidth, rowHeight, 'S');

    xPos = element.x;
    for (let c = 0; c < columns.length; c++) {
      const col = columns[c];
      const colWidth = colWidths[c];

      pdf.setTextColor(textColor);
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

      // Vertical separator
      pdf.setDrawColor(borderColor);
      pdf.setLineWidth(borderWidth);
      pdf.line(xPos, currentY, xPos, currentY + rowHeight);
      xPos += colWidth;
    }
    // Final right border
    pdf.line(xPos, currentY, xPos, currentY + rowHeight);
    currentY += rowHeight;
  }

  // ── Empty-state ─────────────────────────────────────────────────────────
  if (records.length === 0) {
    const emptyHeight = defaultRowHeight;
    pdf.setFillColor('#ffffff');
    pdf.rect(element.x, currentY, tableWidth, emptyHeight, 'F');
    pdf.setDrawColor(borderColor);
    pdf.setLineWidth(borderWidth);
    pdf.rect(element.x, currentY, tableWidth, emptyHeight, 'S');
    helpers.applyContentFont(pdf, 'No training records.', 'Helvetica', 'normal', fontSize);
    pdf.setTextColor('#6b7280');
    pdf.text('No training records.', element.x + cellPadding, currentY + cellPadding + fontSize);
  }
}
