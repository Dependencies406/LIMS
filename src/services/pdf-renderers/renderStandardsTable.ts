/**
 * renderStandardsTable.ts
 *
 * Phase 50E. The certificate's "Reference Standards" table (Excel Report
 * A65:Q71): the devices the calibration was traced to, as the record froze
 * them at commit (`certificateStandards.certificateStandardsList`) — never
 * live equipment, so a later edit in Equipment Control cannot change an
 * issued certificate.
 *
 * Fixed row height, unlike the record table: the element's height is split
 * into seven (a header row and room for six lines), and only the header and
 * the lines that hold a standard are drawn (Phase 51) — the space below them
 * is left blank, with no border. A record with more than six standards is
 * REFUSED (an Error that
 * reaches the screen through the same path 50D1's "No page of this PDF
 * template applies to this record." takes: out of renderTemplateWithContext,
 * through recordTemplatePrintService.generatePdfBlob, into
 * useTemplatePdfWorkflow's catch, shown in the generator's error box) rather
 * than silently dropping a device from an accredited certificate.
 *
 * Phase 54C1: `columnsLayout: 'dataRecord'` prints the data record's columns
 * instead (Excel RawData "Usage Standard Reference"), from the same lines,
 * with each cell wrapped to its width. Absent or 'certificate' draws exactly
 * as before.
 *
 * Phase 61B: `showManufacturer: true` adds Manufacturer after Standard Name in
 * the certificate layout (ASTM E2309 15.1.5). Absent/false draws exactly as
 * before; the data record layout ignores it.
 */

import type jsPDF from 'jspdf';
import type { StandardsTableElement } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, ReferenceStandardSnapshot } from '../../types';
import { certificateStandardsEntries, certificateStandardsList } from '../certificateStandards';
import { isLengthUnit } from '../forceUnits';
import { computeSafeLineHeight, layoutTextToLines } from '../pdfTextLayoutService';
import { excelScientificText } from './excelNumberText';
import { equationName } from './recordStandardLabel';
import type { RendererHelpers } from './rendererHelpers';

/** Column headers, exactly the Excel's A65:Q65. */
export const STANDARDS_TABLE_HEADERS = [
  'Standard Name',
  'Calibrated Range',
  'Serial Number',
  'Due Date',
  'Traceability',
] as const;

/** Each column's share of the element's width, in the header order above. */
export const STANDARDS_TABLE_COLUMN_PERCENTS = [28, 20, 18, 16, 18] as const;

/** The Excel's six lines (A66:A71). More than this is refused. */
export const STANDARDS_TABLE_LINE_COUNT = 6;

/** Header row + the six line rows: the element's height is split into these. */
export const STANDARDS_TABLE_ROW_COUNT = STANDARDS_TABLE_LINE_COUNT + 1;

const MISSING = '-';
const DUE_DATE_FORMAT = 'DD/MM/YYYY';
const FONT_SHRINK_STEP = 0.5;
const MIN_FONT_SIZE = 6;
const CELL_PADDING = 3;

/** What a record with too many standards is refused with. */
export function tooManyStandardsMessage(count: number): string {
  return `This record lists ${count} reference standards; the certificate has room for ${STANDARDS_TABLE_LINE_COUNT}.`;
}

/**
 * The six line rows' cells, in header order — one row per standard, then
 * empty rows to six (`renderStandardsTable` draws only the standards' rows).
 * Throws for more than six standards.
 */
export function standardsTableCells(
  record: Pick<CalibrationRecord, 'environmentInstrument' | 'standardSnapshots' | 'recordStandardSnapshots'>,
  formatDate: RendererHelpers['formatDate'],
  dueDateFormat: string = DUE_DATE_FORMAT,
): string[][] {
  const lines = certificateStandardsList(record);
  if (lines.length > STANDARDS_TABLE_LINE_COUNT) {
    throw new Error(tooManyStandardsMessage(lines.length));
  }

  const rows = lines.map((line) => [
    line.name,
    line.calibratedRange,
    line.serialNumber,
    line.dueDate ? formatDate(line.dueDate, dueDateFormat) : MISSING,
    line.traceability,
  ]);
  while (rows.length < STANDARDS_TABLE_LINE_COUNT) {
    rows.push(['', '', '', '', '']);
  }
  return rows;
}

/** Column widths (pt) from the element's own width, in header order. */
function columnWidths(totalWidth: number): number[] {
  return STANDARDS_TABLE_COLUMN_PERCENTS.map((percent) => (totalWidth * percent) / 100);
}

// ── Phase 61B: the certificate with Manufacturer (ASTM E2309 15.1.5) ──────

/** The certificate's headers with Manufacturer straight after Standard Name. */
export const STANDARDS_TABLE_MANUFACTURER_HEADERS = [
  'Standard Name',
  'Manufacturer',
  'Calibrated Range',
  'Serial Number',
  'Due Date',
  'Traceability',
] as const;

/** Each column's share of the width, in the header order above (sum 100). */
export const STANDARDS_TABLE_MANUFACTURER_PERCENTS = [22, 16, 18, 16, 12, 16] as const;

/**
 * `standardsTableCells` with the manufacturer as the second cell ("-" when the
 * record froze none). Same padding to six and the same refusal above six.
 */
export function standardsTableManufacturerCells(
  record: Pick<CalibrationRecord, 'environmentInstrument' | 'standardSnapshots' | 'recordStandardSnapshots'>,
  formatDate: RendererHelpers['formatDate'],
  dueDateFormat: string = DUE_DATE_FORMAT,
): string[][] {
  const lines = certificateStandardsList(record);
  if (lines.length > STANDARDS_TABLE_LINE_COUNT) {
    throw new Error(tooManyStandardsMessage(lines.length));
  }

  const rows = lines.map((line) => [
    line.name,
    line.manufacturer ?? MISSING,
    line.calibratedRange,
    line.serialNumber,
    line.dueDate ? formatDate(line.dueDate, dueDateFormat) : MISSING,
    line.traceability,
  ]);
  while (rows.length < STANDARDS_TABLE_LINE_COUNT) {
    rows.push(['', '', '', '', '', '']);
  }
  return rows;
}

// ── Phase 54C1: the data record's columns (Excel RawData) ─────────────────

/** Column headers of the data record's "Usage Standard Reference" block. */
export const STANDARDS_TABLE_DATA_RECORD_HEADERS = [
  'Standard ID',
  'Name / Serial No. / Capacity',
  'Conversion Equation Coefficient (Input→Output Unit)',
  'Unit Conversion Used',
  'Due Date (Next Cal.)',
] as const;

/** Each column's share of the width: the Excel's column widths 13 | 17.6 | 43.8 | 13 | 13. */
export const STANDARDS_TABLE_DATA_RECORD_PERCENTS = [13, 18, 43, 13, 13] as const;

/** The record fields and pinned-template directions the data-record cells read. */
type DataRecordStandardsRecord = Pick<
  CalibrationRecord,
  'environmentInstrument' | 'standardSnapshots' | 'recordStandardSnapshots' | 'directions' | 'reportUnit'
>;
type DataRecordStandardsTemplate = { directions?: Array<{ id: string }> } | null | undefined;

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * The unit a standard's output is compared with: the reporting unit of the
 * record's first performed direction — template order, "performed" as in
 * directionRule.ts (the record holds the id) — else the record's own
 * `reportUnit`. Undefined when neither is known.
 */
function dataRecordReportingUnit(
  record: DataRecordStandardsRecord,
  recordTemplate: DataRecordStandardsTemplate,
): string | undefined {
  const directions = record.directions ?? {};
  const firstPerformed = (recordTemplate?.directions ?? []).find(({ id }) => Object.hasOwn(directions, id));
  const directionUnit = firstPerformed ? directions[firstPerformed.id]?.reportUnit?.trim() : undefined;
  if (directionUnit) return directionUnit;
  return record.reportUnit?.trim() || undefined;
}

/** "<name>: y=c0 + c1x + c2x^2 + …", every coefficient as Excel TEXT(c, "0.000E+00"). */
function equationTerm(snapshot: ReferenceStandardSnapshot): string {
  const coefficients = snapshot.coefficients ?? [];
  const terms = coefficients.map((c, i) => {
    const text = excelScientificText(c, 3);
    if (i === 0) return `y=${text}`;
    return ` + ${text}x${i === 1 ? '' : `^${i}`}`;
  });
  return `${equationName(snapshot)}: ${terms.length > 0 ? terms.join('') : `y=${MISSING}`}`;
}

/**
 * The data record's rows, in header order — one per certificateStandardsList
 * line, in its order (the thermometer first, then the per-record standards,
 * then the force devices by equipment id). Throws for more than six standards,
 * as the certificate does.
 * `recordTemplate` is the record's pinned template, read only for its
 * direction order.
 */
export function dataRecordStandardsTableCells(
  record: DataRecordStandardsRecord,
  formatDate: RendererHelpers['formatDate'],
  recordTemplate?: DataRecordStandardsTemplate,
  dueDateFormat: string = DUE_DATE_FORMAT,
): string[][] {
  const entries = certificateStandardsEntries(record);
  if (entries.length > STANDARDS_TABLE_LINE_COUNT) {
    throw new Error(tooManyStandardsMessage(entries.length));
  }

  const reportingUnit = dataRecordReportingUnit(record, recordTemplate);
  const snapshots = Object.values(record.standardSnapshots ?? {});

  return entries.map(({ kind, line }) => {
    // Phase 67C: decided by what the line is, not its position. The
    // thermometer and a per-record standard (e.g. the stopwatch) have no
    // conversion equation.
    let equation = 'n/a';
    let unitConversion = 'None';
    if (kind === 'device') {
      const own = snapshots
        .filter((snapshot) => snapshot.equipmentId === line.equipmentId)
        .sort((a, b) => compareText(a.equationId, b.equationId));
      const first = own[0];
      if (first) {
        equation = `${own.map(equationTerm).join('; ')} (${first.inputUnit ?? ''}→${first.outputUnit ?? ''})`;
        const outputUnit = (first.outputUnit ?? '').trim();
        // Phase 61B: displacement standards (a length output) have no conversion: "None".
        if (outputUnit && outputUnit !== MISSING && outputUnit !== reportingUnit && !isLengthUnit(outputUnit)) {
          // Owner ruling 2026-10-21: no reporting unit known prints "<unit> → -".
          unitConversion = `${outputUnit} → ${reportingUnit ?? MISSING}`;
        }
      }
    }
    return [
      line.equipmentId,
      `${line.name} / S/N ${line.serialNumber} / ${line.calibratedRange}`,
      equation,
      unitConversion,
      line.dueDate ? formatDate(line.dueDate, dueDateFormat) : MISSING,
    ];
  });
}

/**
 * Lines of one cell, broken at spaces only, so a coefficient such as
 * "-1.381E-02x^3" is never split at its "-" (layoutTextToLines' word
 * segments break there). A word wider than the cell on its own — or Thai text,
 * which has no spaces — is broken by layoutTextToLines, and any piece of it
 * still too wide (layoutTextToLines keeps its first segment whole) is broken
 * between characters, so no text runs into the next column.
 */
function wrapAtSpaces(pdf: jsPDF, text: string, maxWidth: number, fontSize: number): string[] {
  const breakWord = (word: string): string[] => {
    const pieces: string[] = [];
    for (const piece of layoutTextToLines({ text: word, maxWidth, pdf, fontSize })) {
      if (pdf.getTextWidth(piece) <= maxWidth) {
        pieces.push(piece);
        continue;
      }
      let chunk = '';
      for (const char of Array.from(piece)) {
        if (chunk && pdf.getTextWidth(chunk + char) > maxWidth) {
          pieces.push(chunk);
          chunk = char;
        } else {
          chunk += char;
        }
      }
      if (chunk) pieces.push(chunk);
    }
    return pieces;
  };

  const lines: string[] = [];
  let current = '';
  for (const word of text.split(' ').filter((w) => w !== '')) {
    const candidate = current ? `${current} ${word}` : word;
    if (pdf.getTextWidth(candidate) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    if (pdf.getTextWidth(word) <= maxWidth) {
      current = word;
      continue;
    }
    const pieces = breakWord(word);
    lines.push(...pieces.slice(0, -1));
    current = pieces[pieces.length - 1] ?? '';
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

/**
 * The data record's cell text: wrapped to the cell's width at the element's
 * font size, drawn smaller in 0.5 pt steps down to 6 pt until every line fits
 * the row height, then clipped to the cell only if 6 pt still does not fit.
 * Each cell finds its own size, so a short cell keeps the element's size.
 */
function drawWrappedCellText(
  pdf: jsPDF,
  helpers: RendererHelpers,
  rawText: string,
  bold: boolean,
  baseFontSize: number,
  x: number,
  y: number,
  width: number,
  height: number,
  family: string,
): void {
  const text = helpers.normalizePdfText(rawText);
  if (!text) return;

  const innerWidth = Math.max(1, width - CELL_PADDING * 2);
  const innerHeight = Math.max(1, height - CELL_PADDING * 2);
  const style = bold ? 'bold' : 'normal';
  const linesAt = (size: number): string[] => {
    helpers.applyContentFont(pdf, text, family, style, size);
    return wrapAtSpaces(pdf, text, innerWidth, size);
  };
  const lineHeightAt = (size: number) => computeSafeLineHeight({ fontSize: size, text });

  let fontSize = baseFontSize;
  let lines = linesAt(fontSize);
  while (fontSize > MIN_FONT_SIZE && lines.length * lineHeightAt(fontSize) > innerHeight) {
    fontSize = Math.max(MIN_FONT_SIZE, fontSize - FONT_SHRINK_STEP);
    lines = linesAt(fontSize);
  }
  pdf.setFontSize(fontSize);
  pdf.setTextColor('#111827');

  const lineHeight = lineHeightAt(fontSize);
  const blockHeight = lines.length * lineHeight;
  const fits = blockHeight <= innerHeight;
  // Centred in the row when it fits (one line sits where drawCellText puts
  // it); from the top when it is clipped, so the first lines stay readable.
  const top = fits ? y + (height - blockHeight) / 2 : y + CELL_PADDING;
  const drawLines = () => {
    lines.forEach((line, i) => {
      pdf.text(line, x + CELL_PADDING, top + lineHeight * i + lineHeight / 2 + fontSize / 3);
    });
  };

  const anyPdf = pdf as any;
  const canClip =
    !fits &&
    typeof anyPdf.saveGraphicsState === 'function' &&
    typeof anyPdf.clip === 'function' &&
    typeof anyPdf.discardPath === 'function' &&
    typeof anyPdf.restoreGraphicsState === 'function';
  if (canClip) {
    anyPdf.saveGraphicsState();
    pdf.rect(x, y, width, height, null as unknown as string);
    anyPdf.clip();
    anyPdf.discardPath();
    drawLines();
    anyPdf.restoreGraphicsState();
    return;
  }
  // Lines are already wrapped to the cell: no maxWidth, or jsPDF re-wraps them.
  drawLines();
}

/** The 'dataRecord' layout: header row, then one row per standard, row height = height ÷ 7. */
function renderDataRecordStandardsTable(
  pdf: jsPDF,
  element: StandardsTableElement,
  record: CalibrationRecord,
  recordTemplate: DataRecordStandardsTemplate,
  helpers: RendererHelpers,
): void {
  const cells = dataRecordStandardsTableCells(record, helpers.formatDate, recordTemplate, element.dueDateFormat);

  const x = element.x ?? 0;
  const y = element.y ?? 0;
  const totalWidth = element.width ?? 500;
  const totalHeight = element.height ?? 112;
  const fontSize = element.fontSize ?? 9;
  const family = element.font || 'Helvetica';

  const widths = STANDARDS_TABLE_DATA_RECORD_PERCENTS.map((percent) => (totalWidth * percent) / 100);
  const colX: number[] = [];
  {
    let acc = x;
    for (const width of widths) {
      colX.push(acc);
      acc += width;
    }
  }
  const rowHeight = totalHeight / STANDARDS_TABLE_ROW_COUNT;

  const drawRow = (rowIndex: number, texts: readonly string[], bold: boolean) => {
    const rowY = y + rowHeight * rowIndex;
    for (let i = 0; i < widths.length; i++) {
      pdf.setDrawColor('#000000');
      pdf.setLineWidth(0.5);
      pdf.rect(colX[i], rowY, widths[i], rowHeight);
      drawWrappedCellText(pdf, helpers, texts[i] ?? '', bold, fontSize, colX[i], rowY, widths[i], rowHeight, family);
    }
  };

  drawRow(0, STANDARDS_TABLE_DATA_RECORD_HEADERS, true);
  cells.forEach((row, line) => drawRow(line + 1, row, false));
}

/**
 * One line per cell, never wrapped: the text is drawn smaller in 0.5 pt steps
 * down to 6 pt until it fits, and whatever still does not fit is clipped to
 * the cell (when the PDF supports clipping) rather than running into the next
 * column. The font itself is chosen from the cell's REAL text through the same
 * helper text elements use, so a Thai name gets Sarabun.
 */
function drawCellText(
  pdf: jsPDF,
  helpers: RendererHelpers,
  rawText: string,
  bold: boolean,
  baseFontSize: number,
  x: number,
  y: number,
  width: number,
  height: number,
  family: string,
): void {
  const text = helpers.normalizePdfText(rawText);
  if (!text) return;

  const innerWidth = Math.max(1, width - CELL_PADDING * 2);
  const style = bold ? 'bold' : 'normal';

  let fontSize = baseFontSize;
  helpers.applyContentFont(pdf, text, family, style, fontSize);
  while (fontSize > MIN_FONT_SIZE && pdf.getTextWidth(text) > innerWidth) {
    fontSize = Math.max(MIN_FONT_SIZE, fontSize - FONT_SHRINK_STEP);
    helpers.applyContentFont(pdf, text, family, style, fontSize);
  }
  pdf.setFontSize(fontSize);
  pdf.setTextColor('#111827');

  const baselineY = y + height / 2 + fontSize / 3;
  const overflows = pdf.getTextWidth(text) > innerWidth;
  const anyPdf = pdf as any;
  const canClip =
    overflows &&
    typeof anyPdf.saveGraphicsState === 'function' &&
    typeof anyPdf.clip === 'function' &&
    typeof anyPdf.discardPath === 'function' &&
    typeof anyPdf.restoreGraphicsState === 'function';

  if (canClip) {
    anyPdf.saveGraphicsState();
    // style null adds the path without painting it — jsPDF's clipping recipe.
    pdf.rect(x, y, width, height, null as unknown as string);
    anyPdf.clip();
    anyPdf.discardPath();
    pdf.text(text, x + CELL_PADDING, baselineY);
    anyPdf.restoreGraphicsState();
    return;
  }
  // No maxWidth: jsPDF would WRAP the line, and these rows never wrap.
  pdf.text(text, x + CELL_PADDING, baselineY);
}

/**
 * Draws the element: header row, then one row per standard the record lists
 * (Phase 51: not the empty padding rows). Row height stays height ÷ 7, so the
 * rows sit where they always did and the rest of the box stays blank. Nothing
 * at all when the context holds no record (a Job PDF carrying this element by
 * mistake).
 */
export function renderStandardsTable(
  pdf: jsPDF,
  element: StandardsTableElement,
  jobData: any,
  helpers: RendererHelpers,
): void {
  const record: CalibrationRecord | undefined = jobData?.record;
  if (!record) return;

  // Phase 54C1: the data record's columns; the certificate path below is unchanged.
  if (element.columnsLayout === 'dataRecord') {
    renderDataRecordStandardsTable(pdf, element, record, jobData?.recordTemplate, helpers);
    return;
  }

  // Phase 61B: Manufacturer only when the author switched it on; otherwise exactly as before.
  const withManufacturer = element.showManufacturer === true;
  const headers: readonly string[] = withManufacturer ? STANDARDS_TABLE_MANUFACTURER_HEADERS : STANDARDS_TABLE_HEADERS;
  const cells = withManufacturer
    ? standardsTableManufacturerCells(record, helpers.formatDate, element.dueDateFormat)
    : standardsTableCells(record, helpers.formatDate, element.dueDateFormat);
  // Phase 51: the lines that hold a standard (standardsTableCells has already refused more than six).
  const usedLineCount = certificateStandardsList(record).length;

  const x = element.x ?? 0;
  const y = element.y ?? 0;
  const totalWidth = element.width ?? 500;
  const totalHeight = element.height ?? 112;
  const fontSize = element.fontSize ?? 9;
  // Phase 50H2A: one family for every cell; absent = 'Helvetica', as before.
  const family = element.font || 'Helvetica';

  const widths = withManufacturer
    ? STANDARDS_TABLE_MANUFACTURER_PERCENTS.map((percent) => (totalWidth * percent) / 100)
    : columnWidths(totalWidth);
  const colX: number[] = [];
  {
    let acc = x;
    for (const width of widths) {
      colX.push(acc);
      acc += width;
    }
  }
  const rowHeight = totalHeight / STANDARDS_TABLE_ROW_COUNT;

  const drawRow = (rowIndex: number, texts: readonly string[], bold: boolean) => {
    const rowY = y + rowHeight * rowIndex;
    for (let i = 0; i < widths.length; i++) {
      pdf.setDrawColor('#000000');
      pdf.setLineWidth(0.5);
      pdf.rect(colX[i], rowY, widths[i], rowHeight);
      drawCellText(pdf, helpers, texts[i] ?? '', bold, fontSize, colX[i], rowY, widths[i], rowHeight, family);
    }
  };

  drawRow(0, headers, true);
  for (let line = 0; line < usedLineCount; line++) {
    drawRow(line + 1, cells[line], false);
  }
}
