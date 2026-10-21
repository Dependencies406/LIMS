import type jsPDF from 'jspdf';
import type { DocumentsTableElement } from '../../modules/pdf-template-builder/types';
import type { DocumentIndexItem, DocumentSource } from '../../types';
import { computeSafeLineHeight } from '../pdfTextLayoutService';
import type { RendererHelpers } from './rendererHelpers';
import { fitColumnWidths } from './renderEquipmentTable';

/**
 * Renders the documents index table element onto a jsPDF document.
 * This function was extracted from PdfTemplateRenderer for maintainability.
 *
 * Rows come from jobData.documentIndexItems (populated from
 * documentIndexService.list by ensureDocumentIndexItems in the renderer).
 * Layout metrics must match measureDocumentsTableHeights in
 * pdfTemplateRenderer.ts so overflow slice plans line up with what is drawn.
 */

function formatSource(source: DocumentSource | undefined, helpers: RendererHelpers): string {
  if (!source || typeof source !== 'object') return '—';
  if (source.kind === 'pdf') {
    const name = (source as any).fileName || '';
    if (name) return `PDF: ${helpers.normalizePdfText(String(name))}`;
    const path = (source as any).storagePath || '';
    if (path) return `PDF: ${helpers.normalizePdfText(String(path))}`;
    return helpers.normalizePdfText(String((source as any).url || '—'));
  }
  return helpers.normalizePdfText(String((source as any).url || '—'));
}

function getCellText(item: DocumentIndexItem, colId: string, helpers: RendererHelpers): string {
  switch (colId) {
    case 'documentCode':
      return item.documentCode || '-';
    case 'type':
      return item.type || '-';
    case 'revisionNumber':
      return item.revisionNumber || '-';
    case 'documentName':
      return item.documentName || '-';
    case 'effectiveDate':
      return item.effectiveDate ? helpers.formatDate(item.effectiveDate, 'DD/MM/YYYY') : '-';
    case 'darNumber':
      return item.darNumber || '—';
    case 'source':
      return formatSource(item.source, helpers);
    case 'darSource':
      return item.darSource ? formatSource(item.darSource, helpers) : '—';
    default:
      return '-';
  }
}

export const DOCUMENTS_TABLE_CELL_PADDING = 4;
export const DOCUMENTS_TABLE_DEFAULT_ROW_HEIGHT = 18;

/** Layout values shared by the draw pass and `measureDocumentsTableHeights`. */
export interface DocumentsTableLayout {
  /** Visible columns, sorted by `order`. */
  columns: any[];
  colWidths: number[];
  fontSize: number;
  headerFontSize: number;
  headerBold: boolean;
  cellBold: boolean;
  headerFont: string;
  cellFont: string;
  /** Normalized header label per column (what is drawn). */
  headerLabels: string[];
  headerSample: string;
  /** All cells of the FULL item list (never a slice). */
  bodySample: string;
  lineHeight: number;
  headerLineHeight: number;
}

/**
 * Phase 48B: the ONE place the documents table's layout is decided, so the
 * measure pass (pdfTemplateRenderer.ts) and the draw pass cannot drift —
 * before this, the measure defaulted the header to normal weight while the
 * draw defaulted it to bold, and the draw took its font sample from the slice.
 */
export function computeDocumentsTableLayout(
  element: DocumentsTableElement,
  allItems: DocumentIndexItem[],
  helpers: Pick<RendererHelpers, 'normalizePdfText' | 'formatDate'>,
): DocumentsTableLayout {
  const columns = ((element as any).columns ?? [])
    .filter((c: any) => c.visible !== false)
    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));

  const headerStyle = (element as any).headerStyle || {};
  const cellStyle = (element as any).cellStyle || {};
  const fontSize = (element as any).fontSize ?? cellStyle.fontSize ?? 9;
  const headerFontSize = (element as any).headerFontSize ?? headerStyle.fontSize ?? 10;

  const colWidths = fitColumnWidths(
    columns.map((c: any) => c.width ?? 60),
    element.width,
  );

  const headerLabels: string[] = columns.map((c: any) => helpers.normalizePdfText(c.label ?? c.id ?? ''));
  const headerSample = headerLabels.join(' ');
  const bodySample = allItems
    .map((it) => columns.map((c: any) => helpers.normalizePdfText(getCellText(it, c.id, helpers as RendererHelpers))).join(' '))
    .join(' ');

  return {
    columns,
    colWidths,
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
 * Wraps the header and the given rows exactly as they will be drawn and
 * returns the heights plus the wrapped lines (the draw pass draws these lines).
 */
export function measureDocumentsTableRows(
  pdf: jsPDF,
  layout: DocumentsTableLayout,
  items: DocumentIndexItem[],
  helpers: RendererHelpers,
): { headerHeight: number; rowHeights: number[]; headerLines: string[][]; rowLines: string[][][] } {
  const { columns, colWidths } = layout;
  const cellPadding = DOCUMENTS_TABLE_CELL_PADDING;

  helpers.applyContentFont(pdf, layout.headerSample, layout.headerFont, layout.headerBold ? 'bold' : 'normal', layout.headerFontSize);
  let headerHeight = DOCUMENTS_TABLE_DEFAULT_ROW_HEIGHT;
  const headerLines = columns.map((_c: any, i: number) => {
    const lines = helpers.wrapTextForCell(
      layout.headerLabels[i],
      Math.max(1, colWidths[i] - cellPadding * 2),
      layout.headerFontSize,
      pdf
    );
    const needed = lines.length * layout.headerLineHeight + cellPadding * 2;
    if (needed > headerHeight) headerHeight = needed;
    return lines;
  });

  helpers.applyContentFont(pdf, layout.bodySample, layout.cellFont, layout.cellBold ? 'bold' : 'normal', layout.fontSize);
  const rowHeights: number[] = [];
  const rowLines = items.map((item) => {
    let rowHeight = DOCUMENTS_TABLE_DEFAULT_ROW_HEIGHT;
    const cells = columns.map((col: any, i: number) => {
      const text = helpers.normalizePdfText(getCellText(item, col.id, helpers));
      const lines = helpers.wrapTextForCell(text, Math.max(1, colWidths[i] - cellPadding * 2), layout.fontSize, pdf);
      const needed = lines.length * layout.lineHeight + cellPadding * 2;
      if (needed > rowHeight) rowHeight = needed;
      return lines;
    });
    rowHeights.push(rowHeight);
    return cells;
  });

  return { headerHeight, rowHeights, headerLines, rowLines };
}

export function renderDocumentsTable(
  pdf: jsPDF,
  element: DocumentsTableElement,
  jobData: { documentIndexItems?: DocumentIndexItem[] },
  slice: { rowStart: number; rowEnd: number } | undefined,
  helpers: RendererHelpers
): void {
  const allItems: DocumentIndexItem[] = Array.isArray(jobData?.documentIndexItems)
    ? jobData.documentIndexItems
    : [];
  const items = slice
    ? allItems.slice(slice.rowStart, slice.rowEnd)
    : allItems;

  const x = element.x ?? 0;
  const y = element.y ?? 0;

  // Task 3/4 (Phase 30): an honest empty state instead of a silently blank
  // box — checked against the FULL list, not `items`: an empty slice on a
  // later sub-page is a pagination detail, not "no data".
  if (allItems.length === 0) {
    const totalWidth = element.width ?? 100;
    const emptyHeight = 18;
    const message = 'No documents.';
    pdf.setFillColor('#ffffff');
    pdf.rect(x, y, totalWidth, emptyHeight, 'F');
    pdf.setDrawColor((element as any).borderColor ?? '#d1d5db');
    pdf.setLineWidth((element as any).borderWidth ?? 0.5);
    pdf.rect(x, y, totalWidth, emptyHeight, 'S');
    helpers.applyContentFont(pdf, message, 'Helvetica', 'normal', 9);
    pdf.setFontSize(9);
    pdf.setTextColor('#6b7280');
    pdf.text(helpers.normalizePdfText(message), x + 4, y + 13);
    return;
  }
  if (items.length === 0) return;

  // Phase 48B: the same layout + measuring helpers measureDocumentsTableHeights
  // uses — samples from the FULL list, so every page picks the same font.
  const layout = computeDocumentsTableLayout(element, allItems, helpers);
  const { columns, colWidths, fontSize, headerFontSize, headerBold, cellBold, lineHeight, headerLineHeight } = layout;

  if (columns.length === 0) return;

  const headerStyle = (element as any).headerStyle || {};
  const cellStyle = (element as any).cellStyle || {};
  const cellPadding = DOCUMENTS_TABLE_CELL_PADDING;
  const defaultRowHeight = DOCUMENTS_TABLE_DEFAULT_ROW_HEIGHT;

  const headerBg = headerStyle.backgroundColor ?? '#e5e7eb';
  const headerTextColor = headerStyle.color ?? '#111827';
  const textColor = cellStyle.color ?? '#374151';
  const borderColor = (element as any).borderColor ?? '#d1d5db';
  const borderWidth = (element as any).borderWidth ?? 0.5;

  // ── Pass 1: header + row heights and their wrapped lines ──────────────────
  const { headerHeight, rowHeights, headerLines, rowLines } =
    measureDocumentsTableRows(pdf, layout, items, helpers);

  // ── Pass 2: render header row ──────────────────────────────────────────────
  helpers.applyContentFont(pdf, layout.headerSample, layout.headerFont, headerBold ? 'bold' : 'normal', headerFontSize);
  pdf.setFontSize(headerFontSize);

  let curX = x;
  for (let i = 0; i < columns.length; i++) {
    const col = columns[i];
    const cw = colWidths[i];

    pdf.setFillColor(headerBg);
    pdf.rect(curX, y, cw, headerHeight, 'F');
    pdf.setDrawColor(borderColor);
    pdf.setLineWidth(borderWidth);
    pdf.rect(curX, y, cw, headerHeight);

    pdf.setTextColor(headerTextColor);
    const align: 'left' | 'center' | 'right' = col.align ?? 'left';
    const textX = align === 'center'
      ? curX + cw / 2
      : align === 'right'
        ? curX + cw - cellPadding
        : curX + cellPadding;

    const lines = headerLines[i];
    let lineY = y + cellPadding + headerFontSize;
    for (const line of lines) {
      pdf.text(line, textX, lineY, { align, maxWidth: cw - cellPadding * 2 });
      lineY += headerLineHeight;
    }

    curX += cw;
  }

  // ── Pass 2: render data rows ───────────────────────────────────────────────
  helpers.applyContentFont(pdf, layout.bodySample, layout.cellFont, cellBold ? 'bold' : 'normal', fontSize);
  pdf.setFontSize(fontSize);

  // Hard clip: never render past element.y + element.height so we never paint
  // over sibling elements below this table (matches renderEquipmentTable).
  const bottomBoundary = (typeof element.height === 'number' && element.height > defaultRowHeight)
    ? y + element.height
    : Infinity;

  let curY = y + headerHeight;
  for (let ri = 0; ri < items.length; ri++) {
    if (curY >= bottomBoundary) break; // remaining rows belong on the next sub-page
    const rowHeight = rowHeights[ri];
    curX = x;

    for (let i = 0; i < columns.length; i++) {
      const col = columns[i];
      const cw = colWidths[i];

      pdf.setFillColor('#ffffff');
      pdf.rect(curX, curY, cw, rowHeight, 'F');
      pdf.setDrawColor(borderColor);
      pdf.setLineWidth(borderWidth);
      pdf.rect(curX, curY, cw, rowHeight);

      const align: 'left' | 'center' | 'right' = col.align ?? 'left';
      const textX = align === 'center'
        ? curX + cw / 2
        : align === 'right'
          ? curX + cw - cellPadding
          : curX + cellPadding;

      pdf.setTextColor(textColor);
      const lines = rowLines[ri][i];
      let lineY = curY + cellPadding + fontSize;
      for (const line of lines) {
        pdf.text(line, textX, lineY, { align, maxWidth: cw - cellPadding * 2 });
        lineY += lineHeight;
      }

      curX += cw;
    }
    curY += rowHeight;
  }
}
