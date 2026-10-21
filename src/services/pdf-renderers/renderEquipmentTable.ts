import type jsPDF from 'jspdf';
import type { EquipmentTableElement } from '../../modules/pdf-template-builder/types';
import { computeSafeLineHeight } from '../pdfTextLayoutService';
import type { RendererHelpers } from './rendererHelpers';

/**
 * Resolves one equipment-table cell's display text (Phase 30 Task 1).
 *
 * The `no` column (`EQUIPMENT_TABLE_DEFAULT_COLUMNS`, types.ts) is a
 * computed ROW ORDINAL, never a data lookup — `equipment.no` does not
 * exist, so looking it up (the pre-Phase-30 behaviour) rendered every row
 * blank. `rowNumberOffset` is the slice's starting row index
 * (`slice.rowStart`, or 0 when unsliced) so numbering continues correctly
 * across continuation pages instead of restarting at 1 on every sub-page.
 *
 * Every other column reads `equipment[col.id]` — exported so
 * `measureEquipmentTableHeights` (pdfTemplateRenderer.ts) resolves the
 * IDENTICAL text this draw pass does; measuring a different string than
 * what gets drawn is exactly the seam Phase 27 hit on record-table.
 */
export function resolveEquipmentCellText(
  eq: any,
  col: { id: string },
  rowIndex: number,
  rowNumberOffset: number,
): string {
  if (col.id === 'no') return String(rowNumberOffset + rowIndex + 1);
  const raw = eq?.[col.id];
  return raw === undefined || raw === null ? '' : String(raw);
}

/**
 * Column-width rule shared by the equipment and documents tables (Phase 48B).
 * If the widths add up to MORE than the table width, scale them all down in
 * proportion so they total the table width; otherwise return them unchanged.
 * No table width (undefined / non-positive) → unchanged.
 */
export function fitColumnWidths(widths: number[], tableWidth: number | undefined): number[] {
  if (typeof tableWidth !== 'number' || !(tableWidth > 0)) return widths;
  const sum = widths.reduce((s, w) => s + w, 0);
  if (!(sum > tableWidth)) return widths;
  const scale = tableWidth / sum;
  return widths.map((w) => w * scale);
}

export const EQUIPMENT_TABLE_CELL_PADDING = 4;
export const EQUIPMENT_TABLE_MIN_ROW_HEIGHT = 18;

/** Layout values shared by the draw pass and `measureEquipmentTableHeights`. */
export interface EquipmentTableLayout {
  /** Visible columns, sorted by `order`. */
  columns: any[];
  colWidths: number[];
  fontSize: number;
  headerFontSize: number;
  headerBold: boolean;
  cellBold: boolean;
  /** Normalized header label per column (what is drawn). */
  headerLabels: string[];
  /** All header labels — font choice is driven by this. */
  headerSample: string;
  /** All cells of the FULL equipment list (never a slice) — font choice is driven by this. */
  bodySample: string;
  headerLineHeight: number;
  bodyLineHeight: number;
}

/**
 * Phase 48B: the ONE place the equipment table's layout is decided, so the
 * measure pass (pdfTemplateRenderer.ts) and the draw pass cannot drift. The
 * samples come from the FULL list so every page picks the same font and line
 * height (a Thai name on page 2 must not change page 1's row heights).
 */
export function computeEquipmentTableLayout(
  element: EquipmentTableElement,
  equipment: any[],
  helpers: Pick<RendererHelpers, 'normalizePdfText'>,
): EquipmentTableLayout {
  const columns = ((element as any).columns ?? [])
    .filter((c: any) => c.visible !== false)
    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));

  const fontSize = (element as any).fontSize ?? (element as any).cellStyle?.fontSize ?? 9;
  const headerFontSize = (element as any).headerFontSize ?? (element as any).headerStyle?.fontSize ?? fontSize;
  const cellBold = !!((element as any).cellStyle?.bold);
  const headerBold = !!((element as any).headerStyle?.bold ?? true);

  const totalWidth = element.width ?? 100;
  const equalW = columns.length > 0 ? totalWidth / columns.length : 0;
  const colWidths = fitColumnWidths(
    columns.map((c: any) => c.width ?? equalW),
    element.width,
  );

  const headerLabels: string[] = columns.map((c: any) => helpers.normalizePdfText(c.label ?? c.id ?? ''));
  const headerSample = headerLabels.join(' ');
  const bodySample = equipment
    .map((eq, i) => columns.map((c: any) => helpers.normalizePdfText(resolveEquipmentCellText(eq, c, i, 0))).join(' '))
    .join(' ');

  return {
    columns,
    colWidths,
    fontSize,
    headerFontSize,
    headerBold,
    cellBold,
    headerLabels,
    headerSample,
    bodySample,
    headerLineHeight: computeSafeLineHeight({ fontSize: headerFontSize, text: headerSample }),
    bodyLineHeight: computeSafeLineHeight({ fontSize, text: bodySample }),
  };
}

/**
 * Wraps the header and the given rows exactly as they will be drawn and
 * returns the heights plus the wrapped lines. The draw pass draws these very
 * lines; `measureEquipmentTableHeights` calls this with the full list and
 * offset 0 (same absolute ordinals as a slice with `rowStart` offset).
 */
export function measureEquipmentTableRows(
  pdf: jsPDF,
  layout: EquipmentTableLayout,
  rows: any[],
  rowNumberOffset: number,
  helpers: RendererHelpers,
): { headerHeight: number; rowHeights: number[]; headerLines: string[][]; rowLines: string[][][] } {
  const { columns, colWidths } = layout;
  const cellPadding = EQUIPMENT_TABLE_CELL_PADDING;

  helpers.applyContentFont(pdf, layout.headerSample, 'Helvetica', layout.headerBold ? 'bold' : 'normal', layout.headerFontSize);
  let headerHeight = EQUIPMENT_TABLE_MIN_ROW_HEIGHT;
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

  helpers.applyContentFont(pdf, layout.bodySample, 'Helvetica', layout.cellBold ? 'bold' : 'normal', layout.fontSize);
  const rowHeights: number[] = [];
  const rowLines = rows.map((eq, ri) => {
    let rh = EQUIPMENT_TABLE_MIN_ROW_HEIGHT;
    const cells = columns.map((col: any, i: number) => {
      const text = helpers.normalizePdfText(resolveEquipmentCellText(eq, col, ri, rowNumberOffset));
      const lines = helpers.wrapTextForCell(
        text,
        Math.max(1, colWidths[i] - cellPadding * 2),
        layout.fontSize,
        pdf
      );
      const needed = lines.length * layout.bodyLineHeight + cellPadding * 2;
      if (needed > rh) rh = needed;
      return lines;
    });
    rowHeights.push(rh);
    return cells;
  });

  return { headerHeight, rowHeights, headerLines, rowLines };
}

/**
 * Renders the equipment table element onto a jsPDF document.
 * This function was extracted from PdfTemplateRenderer for maintainability.
 *
 * Row heights are computed dynamically from the actual wrapped-text content so
 * the table expands to fit multi-line values (e.g. long calibration point lists).
 */
export function renderEquipmentTable(
  pdf: jsPDF,
  element: EquipmentTableElement,
  jobData: any,
  slice: { rowStart: number; rowEnd: number } | undefined,
  helpers: RendererHelpers
): void {
  const equipment: any[] = jobData?.equipment ?? [];
  const items = slice
    ? equipment.slice(slice.rowStart, slice.rowEnd)
    : equipment;

  const x = element.x ?? 0;
  const y = element.y ?? 0;
  const totalWidth = element.width ?? 100;

  // Task 3/4 (Phase 30): an honest empty state instead of a silently blank
  // box — `jobData.equipment` itself has no rows (checked against the FULL
  // array, not `items`: an empty slice on a later sub-page is a pagination
  // detail, not "no data", and must stay silent like before).
  if (equipment.length === 0) {
    const emptyHeight = 18;
    const message = 'No equipment records.';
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

  // Task 1 (Phase 30): the `no` column's ordinal base — so row numbering
  // continues correctly across continuation pages rather than restarting.
  const rowNumberOffset = slice?.rowStart ?? 0;

  // Phase 48B: layout comes from the helper `measureEquipmentTableHeights`
  // (pdfTemplateRenderer.ts) also uses — samples from the FULL list.
  const layout = computeEquipmentTableLayout(element, equipment, helpers);
  const { columns, colWidths, fontSize, headerFontSize, headerBold, cellBold, headerLineHeight, bodyLineHeight } = layout;

  if (columns.length === 0) return;

  const cellPadding = EQUIPMENT_TABLE_CELL_PADDING;
  const minRowHeight = EQUIPMENT_TABLE_MIN_ROW_HEIGHT;

  const headerBg = (element as any).headerStyle?.backgroundColor
    ?? (element as any).headerBackgroundColor
    ?? '#e5e7eb';
  const borderColor = (element as any).borderColor ?? '#d1d5db';
  const borderWidth = (element as any).borderWidth ?? 0.5;

  // ── Pass 1: header + row heights and their wrapped lines ─────────
  const { headerHeight, rowHeights, headerLines, rowLines } =
    measureEquipmentTableRows(pdf, layout, items, rowNumberOffset, helpers);

  // ── Pass 2: render header row ─────────────────────────────────────
  helpers.applyContentFont(pdf, layout.headerSample, 'Helvetica', headerBold ? 'bold' : 'normal', headerFontSize);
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

    pdf.setTextColor('#111827');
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

  // ── Pass 2: render data rows ──────────────────────────────────────
  helpers.applyContentFont(pdf, layout.bodySample, 'Helvetica', cellBold ? 'bold' : 'normal', fontSize);
  pdf.setFontSize(fontSize);

  // Hard clip: never render past element.y + element.height so we never
  // paint over sibling elements positioned below this table in the template.
  // Only enforced when height is explicitly set (> 0) — if the template omits
  // height, we render without a boundary (backward-compatible behaviour).
  // The proper fix for users whose table overlaps siblings is to set a Table
  // Height in the Properties Panel equal to the allocated space on the page.
  const bottomBoundary = (typeof element.height === 'number' && element.height > minRowHeight)
    ? y + element.height
    : Infinity;

  let curY = y + headerHeight;
  for (let ri = 0; ri < items.length; ri++) {
    if (curY >= bottomBoundary) break; // stop — remaining rows belong on the next sub-page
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

      pdf.setTextColor('#374151');
      const lines = rowLines[ri][i];
      let lineY = curY + cellPadding + fontSize;
      for (const line of lines) {
        pdf.text(line, textX, lineY, { align, maxWidth: cw - cellPadding * 2 });
        lineY += bodyLineHeight;
      }

      curX += cw;
    }
    curY += rowHeight;
  }
}
