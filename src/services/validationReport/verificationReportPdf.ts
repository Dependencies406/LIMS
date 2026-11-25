/**
 * verificationReportPdf.ts
 *
 * Phase 80B - the Verification Report PDF of a Template Validation Record
 * (ADR-018 D11; owner rulings R41-R47, R51, R54, R55). It is drawn from the
 * same ValidationReportContent as the full-results HTML file (80A) and prints
 * that file's name and SHA-256, so the PDF, the file and the screen can be
 * compared (R49).
 *
 * Phase 80E (R57-R63, R68) - written for an ISO/IEC 17025 assessor: the title,
 * a bold identity line (template, version, first issue / correction n, record
 * id), then ten numbered sections in the order of R58: 1 identification,
 * 2 conclusion, 3 scope of the check, 4 Platform Validation Report relied on,
 * 5 results by part of work, 6 failed items, 7 where LIMS deliberately differs
 * from the source, 8 deviations, 9 signature, 10 attached file (the full-results
 * file's name and SHA-256, R62). Nothing about what was not checked is printed
 * (R61). Every key is printed "{readable name} ({key})" and every direction
 * "Label (id)" (R57); relative differences and the acceptance criteria as
 * "8.93 × 10⁻¹¹" with the power drawn smaller and raised (R60), in a paragraph
 * or a table cell. Every string reaches the PDF through the pdf's
 * raised-tone-mark mapping as its last step (R68, pdfThai.ts).
 *
 * The 1116 lines and the traces are NOT printed (R41). Every heading, label and
 * table header is "ไทย / English" (R42); numbers, ids and codes once. No uid is
 * printed (R51). No clock is read here: the generation time is passed in (R54).
 *
 * Loaded by dynamic import when the Download button is clicked (jsPDF is large).
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getCompanyInfo } from '../companyInfoService';
import { registerThaiFont } from '../thaiPdfFontService';
import type { ReferenceCaseSource } from '../referenceCaseComparison';
import {
  bilingual,
  bilingualOnce,
  fillPlaceholders,
  REPORT_LABELS,
  REPORT_TITLE,
  type BilingualLabel,
  type ReportLabelKey,
} from './reportLabels';
import {
  formatBangkok,
  itemText,
  scientificNumber,
  scientificParts,
  type ReportCase,
  type ReportCheck,
  type ReportDefectClass,
  type ReportGroup,
  type ReportLine,
  type ReportRecord,
  type RichPiece,
  type RichText,
  type ValidationReportContent,
} from './reportContent';
import { PDF_LABELS, pdfPageLabel } from './pdfLabels';
import { installRaisedToneMarks, type RaisedToneMarks } from './pdfThai';

// --- Company header -------------------------------------------------------------------

export interface VerificationReportCompany {
  name: string;
  address: string;
  logoDataUrl: string | null;
}

/** A copy of equipmentExportService.ts loadLogoBase64 (private there). */
async function loadLogoBase64(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** R45: logo, name and address from Company settings. No invented name: an empty name prints nothing. */
export async function loadVerificationReportCompany(): Promise<VerificationReportCompany> {
  const company = await getCompanyInfo();
  const address = [company?.address?.street, company?.address?.city, company?.address?.state, company?.address?.postalCode]
    .filter(Boolean)
    .join(', ');
  const logoDataUrl = company?.logoUrl ? await loadLogoBase64(company.logoUrl) : null;
  return { name: company?.companyName || '', address, logoDataUrl };
}

export function verificationReportFileName(recordId: string): string {
  return `${recordId}_verification-report.pdf`;
}

// --- Wrapping -----------------------------------------------------------------------------

/** Thai following vowels and marks (U+0E30-U+0E3A, U+0E45-U+0E4E): never the first character of a line. */
function attachesToPrevious(ch: string): boolean {
  const c = ch.codePointAt(0) ?? 0;
  return (c >= 0x0e30 && c <= 0x0e3a) || (c >= 0x0e45 && c <= 0x0e4e);
}

/** Thai leading vowels (U+0E40-U+0E44): never the last character of a line. */
function isLeadingVowel(ch: string): boolean {
  const c = ch.codePointAt(0) ?? 0;
  return c >= 0x0e40 && c <= 0x0e44;
}

/** The places a word without spaces may be broken: between clusters, never inside one. */
function clusters(word: string): string[] {
  const out: string[] = [];
  let joinNext = false;
  for (const ch of word) {
    if (out.length > 0 && (joinNext || attachesToPrevious(ch))) out[out.length - 1] += ch;
    else out.push(ch);
    joinNext = isLeadingVowel(ch);
  }
  return out;
}

/**
 * Lines of `text` no wider than `maxWidth` in the pdf's current font and size.
 * Breaks at spaces; a word wider than a line (Thai is often written without
 * spaces) is broken between character clusters, so a Thai vowel or tone mark
 * stays with its consonant. Joining the lines with the removed spaces gives the
 * text back. A single cluster wider than the line stays whole.
 */
export function wrapPdfText(pdf: jsPDF, text: string, maxWidth: number): string[] {
  const fits = (s: string): boolean => pdf.getTextWidth(s) <= maxWidth;
  const lines: string[] = [];
  for (const paragraph of text.replace(/\r\n?/g, '\n').split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const candidate = line === '' ? word : `${line} ${word}`;
      if (fits(candidate)) {
        line = candidate;
        continue;
      }
      if (line !== '') {
        lines.push(line);
        line = '';
      }
      if (fits(word)) {
        line = word;
        continue;
      }
      for (const piece of clusters(word)) {
        if (line !== '' && !fits(line + piece)) {
          lines.push(line);
          line = piece;
        } else {
          line += piece;
        }
      }
    }
    lines.push(line);
  }
  return lines;
}

// --- Numbers as m × 10ⁿ (R60) ---------------------------------------------------------------

/** The power of ten is drawn at about 70 % of the text's size, raised about 0.35 em (R60). */
const SUP_SCALE = 0.7;
const SUP_RISE_EM = 0.35;

/** A piece of one line: plain text, or the power of a × 10ⁿ number. */
export interface TextRun {
  text: string;
  sup?: true;
}

/** What the report draws: plain text, or a text holding × 10ⁿ numbers. */
export type PdfText = string | RichText;

/** The power's font size, rounded so the PDF writes a short number. */
export function supSize(size: number): number {
  return Math.round(size * SUP_SCALE * 100) / 100;
}

/** How far the power's baseline is raised, in mm, for a text of `size` pt. */
export function supRise(size: number): number {
  return size * PT_TO_MM * SUP_RISE_EM;
}

/** Adds `run` to `runs`, joined to the last run when both are plain. */
function appendRun(runs: TextRun[], run: TextRun): void {
  if (run.text === '') return;
  const last = runs[runs.length - 1];
  if (last && !last.sup && !run.sup) last.text += run.text;
  else runs.push(run.sup ? { text: run.text, sup: true } : { text: run.text });
}

/** A rich text's paragraphs (split at line breaks), each a list of words (split at the plain pieces' spaces); a number is never split. */
function richWords(text: RichText): TextRun[][][] {
  const paragraphs: TextRun[][][] = [[[]]];
  const currentWord = (): TextRun[] => {
    const words = paragraphs[paragraphs.length - 1];
    return words[words.length - 1];
  };
  for (const piece of text) {
    if (typeof piece === 'string') {
      piece
        .replace(/\r\n?/g, '\n')
        .split('\n')
        .forEach((line, lineIndex) => {
          if (lineIndex > 0) paragraphs.push([[]]);
          line.split(' ').forEach((part, partIndex) => {
            if (partIndex > 0) paragraphs[paragraphs.length - 1].push([]);
            appendRun(currentWord(), { text: part });
          });
        });
    } else {
      const { base, exponent } = scientificParts(piece);
      appendRun(currentWord(), { text: base });
      if (exponent !== null) appendRun(currentWord(), { text: exponent, sup: true });
    }
  }
  return paragraphs;
}

/** The width of `runs` at `size` pt in the pdf's current font (the power at its own size). Leaves the size at `size`. */
function runsWidth(pdf: jsPDF, runs: TextRun[], size: number): number {
  let width = 0;
  for (const run of runs) {
    pdf.setFontSize(run.sup ? supSize(size) : size);
    width += pdf.getTextWidth(run.text);
  }
  pdf.setFontSize(size);
  return width;
}

/**
 * Lines of `text` no wider than `maxWidth` at `size` pt in the pdf's current
 * font, as runs. Breaks at the spaces of the plain pieces (wrapPdfText's rule);
 * a plain word wider than a line is broken between clusters by wrapPdfText; a
 * word holding a number is never broken. Leaves the size at `size`.
 */
export function wrapRichText(pdf: jsPDF, text: RichText, maxWidth: number, size: number): TextRun[][] {
  pdf.setFontSize(size);
  const spaceWidth = pdf.getTextWidth(' ');
  const out: TextRun[][] = [];
  for (const words of richWords(text)) {
    let line: TextRun[] = [];
    let width = 0;
    const start = (word: TextRun[], wordWidth: number): void => {
      if (wordWidth > maxWidth && word.length === 1 && !word[0].sup) {
        const pieces = wrapPdfText(pdf, word[0].text, maxWidth);
        for (const piece of pieces.slice(0, -1)) out.push([{ text: piece }]);
        const last = pieces[pieces.length - 1];
        line = last === '' ? [] : [{ text: last }];
        width = runsWidth(pdf, line, size);
        return;
      }
      line = [];
      for (const run of word) appendRun(line, run);
      width = wordWidth;
    };
    for (const word of words) {
      const wordWidth = runsWidth(pdf, word, size);
      if (line.length === 0) {
        start(word, wordWidth);
      } else if (width + spaceWidth + wordWidth <= maxWidth) {
        appendRun(line, { text: ' ' });
        for (const run of word) appendRun(line, run);
        width += spaceWidth + wordWidth;
      } else {
        out.push(line);
        start(word, wordWidth);
      }
    }
    out.push(line);
  }
  return out;
}

/** The text of a line of runs, the power written inline: what a reader (or a test) sees as one string. */
export function runsText(runs: TextRun[]): string {
  return runs.map((run) => run.text).join('');
}

// --- Layout -------------------------------------------------------------------------------

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const HEADER_TOP = 10;
const CONTENT_BOTTOM = 280;
const FOOTER_LINE_Y = 285;
const FOOTER_TEXT_Y = 290;
const CELL_PADDING = 1.2;
/** Wrapped cell lines are kept this much narrower than the cell, so autoTable never breaks them again. */
const CELL_SAFETY = 0.8;
const PT_TO_MM = 25.4 / 72;
/** Thai marks above and below the line need more room than jsPDF's default 1.15 (autoTable reads this factor too). */
const LINE_HEIGHT_FACTOR = 1.3;
/** autoTable puts a cell's first baseline fontSize x (2 - 1.15) below the cell's top padding (autoTableText). */
const AUTOTABLE_FIRST_BASELINE = 2 - 1.15;

type Rgb = [number, number, number];
const BLACK: Rgb = [0, 0, 0];
const GREY_TEXT: Rgb = [90, 90, 90];
const GREY_LINE: Rgb = [170, 170, 170];

const L = (key: ReportLabelKey): string => bilingual(REPORT_LABELS[key]);
const P = (label: BilingualLabel): string => bilingual(label);

/** Section 5: a stored line is compared as a number, a reported line as the text shown in the record (R59). */
const HOW_LABEL: Record<ReportCheck, ReportLabelKey> = { stored: 'howNumbers', reported: 'howText' };
/** R59: the name of each group of section 5 (REPORT_GROUPS order). */
const GROUP_LABEL: Record<ReportGroup, ReportLabelKey> = {
  calibrationResults: 'groupCalibrationResults',
  uncertaintyBudget: 'groupUncertaintyBudget',
  helperValues: 'groupHelperValues',
  notSplit: 'groupNotSplit',
  summaryFields: 'groupSummaryFields',
  reportTexts: 'groupReportTexts',
};
const DEFECT_LABEL: Record<ReportDefectClass, ReportLabelKey> = {
  calculation: 'defectCalculation',
  'reported-text': 'defectReportedText',
};
/** As fullResultsHtml.ts SOURCE_LABEL. */
const SOURCE_LABEL: Record<ReferenceCaseSource, ReportLabelKey> = {
  'legacy-workbook': 'sourceLegacyWorkbook',
  'hand-calculation': 'sourceHandCalc',
  'published-example': 'sourcePublished',
  'pt-ilc': 'sourcePtIlc',
};

function lookup<K extends string>(map: Record<K, ReportLabelKey>, value: K, what: string): string {
  const key = map[value];
  if (key === undefined) throw new Error(`Verification Report: unknown ${what} '${String(value)}'.`);
  return L(key);
}

/** A group's name: "ไทย / English", or once when both are the same text ("Uncertainty budget"). */
function groupName(group: ReportGroup): string {
  const key = GROUP_LABEL[group];
  if (key === undefined) throw new Error(`Verification Report: unknown part of work '${String(group)}'.`);
  return bilingualOnce(REPORT_LABELS[key]);
}

/** Expected and actual values as stored (String() for a number); no value as the label. */
function valueText(value: number | string | null): string {
  if (value === null) return L('noValue');
  return typeof value === 'number' ? String(value) : value;
}

/** 'Label (id)', the id alone when label = id (the rule of fullResultsHtml.ts directionName). */
function directionName(content: ValidationReportContent, id: string): string {
  const found = content.directions.find((d) => d.id === id);
  return found && found.label !== id ? `${found.label} (${id})` : id;
}

const EM_DASH = String.fromCharCode(0x2014);

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/**
 * R58, owner ruling 2A: "{template} — เวอร์ชัน {v}, {ฉบับแรก | แก้ไขครั้งที่ n} / version {v},
 * {first issue | correction n} ({record id})", n = correctionNo − 1. The English
 * words are the labels' own, written lower case inside the sentence.
 */
export function identityLine(record: ReportRecord): string {
  const v = String(record.version);
  return (
    `${record.templateName} ${EM_DASH} ${REPORT_LABELS.version.th} ${v}, ${record.issue.th} / ` +
    `${lowerFirst(REPORT_LABELS.version.en)} ${v}, ${lowerFirst(record.issue.en)} (${record.id})`
  );
}

/** R63, over every case's lines: the pass form, or the fail form with the number of failed lines. */
export function conclusionSentence(conclusion: ValidationReportContent['conclusion']): string {
  if (conclusion.failed === 0) {
    return (
      `${fillPlaceholders(PDF_LABELS.conclusionPass.th, { 'ผ่าน': conclusion.passed, 'ทั้งหมด': conclusion.total })} / ` +
      `${fillPlaceholders(PDF_LABELS.conclusionPass.en, { passed: conclusion.passed, total: conclusion.total })}`
    );
  }
  return (
    `${fillPlaceholders(PDF_LABELS.conclusionFail.th, { n: conclusion.failed })} / ` +
    `${fillPlaceholders(PDF_LABELS.conclusionFail.en, { n: conclusion.failed })}`
  );
}

/** `text` with each `{name}` replaced by its piece (a × 10ⁿ number stays a number). Throws when a name is not in the text. */
function fillRich(text: string, values: Record<string, RichPiece>): RichText {
  let pieces: RichText = [text];
  for (const [name, value] of Object.entries(values)) {
    const placeholder = `{${name}}`;
    if (!text.includes(placeholder)) throw new Error(`Report wording: '${placeholder}' is not in "${text}".`);
    pieces = pieces.flatMap((piece): RichText =>
      typeof piece === 'string' ? piece.split(placeholder).flatMap((part, i): RichText => (i === 0 ? [part] : [value, part])) : [piece],
    );
  }
  return pieces.filter((piece) => piece !== '');
}

/** `text` cut at its one `placeholder`: the part before it and the part after it. */
function cutAt(text: string, placeholder: string): [string, string] {
  const parts = text.split(placeholder);
  if (parts.length !== 2) throw new Error(`Report wording: '${placeholder}' must be in "${text}" exactly once.`);
  return [parts[0], parts[1]];
}

/** Section 3: the approved wording, Thai then English, with the case's tolerance in × 10ⁿ form (R60). */
function criteriaText(c: ReportCase): RichText {
  const values = { relative: c.criteria.relative, absolute: c.criteria.absolute };
  return [
    ...fillRich(PDF_LABELS.acceptanceCriteriaText.th, values),
    '\n',
    ...fillRich(PDF_LABELS.acceptanceCriteriaText.en, values),
  ];
}

/** Section 3: one list when every direction has the same points, else one line per direction. */
function pointsText(content: ValidationReportContent, c: ReportCase): string {
  const lists = c.points.map((p) => (p.points.length === 0 ? '-' : p.points.join(', ')));
  if (lists.length === 0) return '-';
  if (lists.every((list) => list === lists[0])) return lists[0];
  return c.points.map((p, i) => `${directionName(content, p.directionId)}: ${lists[i]}`).join('\n');
}

/** A relative difference as "8.93 × 10⁻¹¹" (R60), drawn by the table's hook; "-" when there is none. */
function differenceCell(value: number | null): Cell {
  return value === null ? '-' : { content: [scientificNumber(value, 'difference')] };
}

/** Section 6: the case note (if any), then the defect class and the engine's detail, as stored. */
function noteText(line: ReportLine): string {
  return [
    ...(line.deviation === null ? [] : [line.deviation]),
    `${line.defectClass === null ? '' : `${lookup(DEFECT_LABEL, line.defectClass, 'defect class')}: `}${line.detail ?? ''}`,
  ].join('\n');
}

/** An image format jsPDF knows, from a data URL's prefix. */
function imageFormat(dataUrl: string): 'PNG' | 'JPEG' {
  return /^data:image\/jpe?g/i.test(dataUrl) ? 'JPEG' : 'PNG';
}

/** autoTable's own option types, read from its signature (its named type exports do not resolve here). */
type TableOptions = Parameters<typeof autoTable>[1];
type RowInput = NonNullable<TableOptions['body']>[number];
type CellStyles = NonNullable<TableOptions['styles']>;
type CellHook = NonNullable<TableOptions['didDrawCell']>;
type HookCell = Parameters<CellHook>[0]['cell'];

export interface CellDef {
  content: PdfText;
  colSpan?: number;
  rowSpan?: number;
  styles?: CellStyles;
}
export type Cell = string | CellDef;

export interface TableSpec {
  head?: Cell[][];
  body: Cell[][];
  /** Every column's width in mm (they add up to the table width). */
  widths: number[];
  fontSize?: number;
  columnStyles?: Record<number, CellStyles>;
}

/** A cell input as handed to autoTable: a rich cell carries its lines, drawn by didDrawCell. */
interface TableCellInput {
  content: string;
  colSpan?: number;
  rowSpan?: number;
  styles?: CellStyles;
  richLines?: TextRun[][];
}

export interface ParagraphOptions {
  size?: number;
  style?: 'normal' | 'bold';
  color?: Rgb;
  align?: 'left' | 'center';
  after?: number;
}

/**
 * The report's drawing helpers on one pdf, with a cursor `y` (mm from the top
 * of the page). Every string reaches the pdf through `thai.text` (R68) as its
 * last step, after wrapping; × 10ⁿ numbers are drawn by `drawRuns` (R60).
 */
export interface PdfWriter {
  readonly pdf: jsPDF;
  readonly font: string;
  readonly thai: RaisedToneMarks;
  y: number;
  readonly contentTop: number;
  setFont(size: number, style?: 'normal' | 'bold', color?: Rgb): void;
  lineHeight(size: number): number;
  /** pdf.text with the tone-mark mapping as the last step. */
  text(text: string, x: number, y: number, options?: { align?: 'center'; angle?: number }): void;
  /** One line of runs at baseline `y`; x is its left, centre or right end. */
  drawRuns(runs: TextRun[], x: number, y: number, size: number, align?: 'left' | 'center' | 'right'): void;
  newPage(): void;
  ensureSpace(height: number): void;
  paragraph(text: PdfText, options?: ParagraphOptions): void;
  /** A bold heading kept on one page with the next `keepWith` mm (default 14). */
  heading(text: string, size?: number, keepWith?: number): void;
  table(spec: TableSpec): void;
  /** The height in mm of the table's head and first body row: what must fit before the table starts on a page. */
  tableStartHeight(spec: TableSpec): number;
  /** The height in mm of the whole table, as autoTable will lay it out (row-spanning cells not counted). */
  tableHeight(spec: TableSpec): number;
  keyValueSpec(rows: Array<[string, PdfText]>): TableSpec;
  keyValue(rows: Array<[string, PdfText]>): void;
  /** The raised marks' ToUnicode entries restored, then the pdf's bytes. */
  output(): Uint8Array;
}

/** After registerThaiFont: installs the raised tone marks on this pdf (R68) and returns the drawing helpers. */
export function createPdfWriter(pdf: jsPDF, font: string, contentTop: number): PdfWriter {
  (pdf as unknown as { setLineHeightFactor?: (factor: number) => void }).setLineHeightFactor?.(LINE_HEIGHT_FACTOR);
  const thai = installRaisedToneMarks(pdf, font);
  let y = contentTop;

  const setFont = (size: number, style: 'normal' | 'bold' = 'normal', color: Rgb = BLACK): void => {
    pdf.setFont(font, style);
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
  };
  const lineHeight = (size: number): number => size * PT_TO_MM * 1.35;

  const text = (s: string, x: number, at: number, options?: { align?: 'center'; angle?: number }): void => {
    if (options) pdf.text(thai.text(s), x, at, options);
    else pdf.text(thai.text(s), x, at);
  };

  /** The current font's style and colour stay; only the size changes for the power and comes back. */
  const drawRuns = (runs: TextRun[], x: number, at: number, size: number, align: 'left' | 'center' | 'right' = 'left'): void => {
    let cx = x;
    if (align !== 'left') {
      const width = runsWidth(pdf, runs, size);
      cx = align === 'center' ? x - width / 2 : x - width;
    }
    for (const run of runs) {
      const runSize = run.sup ? supSize(size) : size;
      pdf.setFontSize(runSize);
      pdf.text(thai.text(run.text), cx, run.sup ? at - supRise(size) : at);
      cx += pdf.getTextWidth(run.text);
    }
    pdf.setFontSize(size);
  };

  const newPage = (): void => {
    pdf.addPage();
    y = contentTop;
  };
  const ensureSpace = (height: number): void => {
    if (y + height > CONTENT_BOTTOM) newPage();
  };

  /** Wrapped text at the cursor. */
  const paragraph = (value: PdfText, options: ParagraphOptions = {}): void => {
    const size = options.size ?? 9;
    const style = options.style ?? 'normal';
    const color = options.color ?? BLACK;
    setFont(size, style, color);
    const lh = lineHeight(size);
    if (typeof value === 'string') {
      for (const line of wrapPdfText(pdf, value, CONTENT_W)) {
        ensureSpace(lh);
        setFont(size, style, color);
        y += lh;
        if (options.align === 'center') text(line, PAGE_W / 2, y - lh * 0.25, { align: 'center' });
        else text(line, MARGIN, y - lh * 0.25);
      }
    } else {
      for (const runs of wrapRichText(pdf, value, CONTENT_W, size)) {
        ensureSpace(lh);
        setFont(size, style, color);
        y += lh;
        if (options.align === 'center') drawRuns(runs, PAGE_W / 2, y - lh * 0.25, size, 'center');
        else drawRuns(runs, MARGIN, y - lh * 0.25, size);
      }
    }
    y += options.after ?? 1.5;
  };

  const heading = (value: string, size = 11, keepWith = 14): void => {
    ensureSpace(lineHeight(size) + 3 + keepWith); // keep a heading with the start of what follows
    y += 2;
    paragraph(value, { size, style: 'bold', after: 1 });
  };

  /** A rich cell's lines, drawn where autoTable would have drawn its text (autoTableText's placement). */
  const drawRichCell = (cell: HookCell, lines: TextRun[][]): void => {
    const size = cell.styles.fontSize;
    setFont(size, cell.styles.fontStyle === 'bold' ? 'bold' : 'normal');
    const sizeMm = size * PT_TO_MM;
    const right = cell.styles.halign === 'right';
    const x = right ? cell.x + cell.width - cell.padding('right') : cell.x + cell.padding('left');
    let baseline = cell.y + cell.padding('top') + sizeMm * AUTOTABLE_FIRST_BASELINE;
    for (const runs of lines) {
      drawRuns(runs, x, baseline, size, right ? 'right' : 'left');
      baseline += sizeMm * LINE_HEIGHT_FACTOR;
    }
  };
  const richLinesOf = (cell: HookCell): TextRun[][] | undefined => {
    const raw = cell.raw as TableCellInput | null | undefined;
    return raw && typeof raw === 'object' && Array.isArray(raw.richLines) ? raw.richLines : undefined;
  };

  /**
   * Every cell pre-wrapped to its column (spans counted) and every line mapped
   * (R68), and each row's height as autoTable will lay it out: its most lines x
   * the line height, plus the padding (a row-spanning cell is not counted).
   */
  const prepare = (
    spec: TableSpec,
  ): { head?: RowInput[]; body: RowInput[]; rich: boolean; headHeights: number[]; bodyHeights: number[] } => {
    const fontSize = spec.fontSize ?? 8;
    const lineMm = fontSize * PT_TO_MM * LINE_HEIGHT_FACTOR;
    const heightOf = (row: RowInput): number => {
      const cells = (row as unknown as TableCellInput[]).filter((cell) => (cell.rowSpan ?? 1) <= 1);
      return Math.max(1, ...cells.map((cell) => cell.content.split('\n').length)) * lineMm + 2 * CELL_PADDING;
    };
    let rich = false;
    const wrapRows = (rows: Cell[][], style: 'normal' | 'bold'): RowInput[] => {
      setFont(fontSize, style);
      const occupied = spec.widths.map(() => 0);
      return rows.map((row) => {
        let col = 0;
        const out = row.map((cell): TableCellInput => {
          while (col < occupied.length && occupied[col] > 0) col += 1;
          const def = typeof cell === 'string' ? { content: cell } : cell;
          const span = def.colSpan ?? 1;
          const width = spec.widths.slice(col, col + span).reduce((a, b) => a + b, 0);
          const maxWidth = width - 2 * CELL_PADDING - CELL_SAFETY;
          if ((def.rowSpan ?? 1) > 1) for (let k = col; k < col + span; k += 1) occupied[k] = def.rowSpan ?? 1;
          col += span;
          if (typeof def.content === 'string') {
            const wrapped = wrapPdfText(pdf, def.content, maxWidth).map((line) => thai.text(line));
            return { ...def, content: wrapped.join('\n') };
          }
          rich = true;
          const lines = wrapRichText(pdf, def.content, maxWidth, fontSize);
          setFont(fontSize, style);
          return {
            ...def,
            content: lines.map(runsText).join('\n'),
            styles: { ...(def.styles ?? {}), overflow: 'visible' },
            richLines: lines,
          };
        });
        for (let k = 0; k < occupied.length; k += 1) if (occupied[k] > 0) occupied[k] -= 1;
        return out as unknown as RowInput;
      });
    };
    const head = spec.head ? wrapRows(spec.head, 'bold') : undefined;
    const body = wrapRows(spec.body, 'normal');
    return { head, body, rich, headHeights: (head ?? []).map(heightOf), bodyHeights: body.map(heightOf) };
  };
  const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0);
  const tableStartHeight = (spec: TableSpec): number => {
    const p = prepare(spec);
    return sum(p.headHeights) + (p.bodyHeights[0] ?? 0);
  };
  const tableHeight = (spec: TableSpec): number => {
    const p = prepare(spec);
    return sum(p.headHeights) + sum(p.bodyHeights);
  };

  /**
   * Draws the prepared table. A rich cell's text is blanked before autoTable
   * draws it and drawn by didDrawCell instead; its line count still sets the row
   * height. The head never stands alone at the foot of a page: the head and the
   * first row start on one page (autoTable checks the head only).
   */
  const table = (spec: TableSpec): void => {
    const fontSize = spec.fontSize ?? 8;
    const { head, body, rich, headHeights, bodyHeights } = prepare(spec);
    const columnStyles: Record<number, CellStyles> = {};
    spec.widths.forEach((w, i) => {
      columnStyles[i] = { cellWidth: w, ...(spec.columnStyles?.[i] ?? {}) };
    });
    ensureSpace(Math.max(10, sum(headHeights) + (bodyHeights[0] ?? 0)));
    autoTable(pdf, {
      startY: y,
      theme: 'grid',
      ...(head ? { head } : {}),
      body,
      showHead: 'everyPage',
      margin: { top: contentTop, bottom: PAGE_H - CONTENT_BOTTOM, left: MARGIN, right: MARGIN },
      tableWidth: spec.widths.reduce((a, b) => a + b, 0),
      styles: {
        font,
        fontStyle: 'normal',
        fontSize,
        cellPadding: CELL_PADDING,
        textColor: BLACK,
        lineColor: GREY_LINE,
        lineWidth: 0.2,
        overflow: 'linebreak',
        valign: 'top',
      },
      headStyles: { font, fontStyle: 'bold', fillColor: [238, 238, 238], textColor: BLACK },
      columnStyles,
      ...(rich
        ? {
            // A row with drawn lines is never split over two pages: its lines are drawn whole.
            rowPageBreak: 'avoid' as const,
            willDrawCell: (data: Parameters<CellHook>[0]) => {
              if (richLinesOf(data.cell)) data.cell.text = [];
            },
            didDrawCell: (data: Parameters<CellHook>[0]) => {
              const lines = richLinesOf(data.cell);
              if (lines) drawRichCell(data.cell, lines);
            },
          }
        : {}),
    });
    const finalY = (pdf as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY;
    y = (typeof finalY === 'number' ? finalY : y) + 3;
  };

  /** A two-column label / value table. */
  const keyValueSpec = (rows: Array<[string, PdfText]>): TableSpec => ({
    body: rows.map(([k, v]) => [k, { content: v }]),
    widths: [62, CONTENT_W - 62],
    columnStyles: { 0: { fillColor: [248, 248, 248] } },
  });
  const keyValue = (rows: Array<[string, PdfText]>): void => table(keyValueSpec(rows));

  return {
    pdf,
    font,
    thai,
    get y() {
      return y;
    },
    set y(value: number) {
      y = value;
    },
    contentTop,
    setFont,
    lineHeight,
    text,
    drawRuns,
    newPage,
    ensureSpace,
    paragraph,
    heading,
    table,
    tableStartHeight,
    tableHeight,
    keyValueSpec,
    keyValue,
    output: () => {
      thai.restoreUnicode();
      return new Uint8Array(pdf.output('arraybuffer'));
    },
  };
}

interface PdfInput {
  content: ValidationReportContent;
  fullResults: { fileName: string; sha256: string };
  company: VerificationReportCompany;
  generatedAt: Date;
}

/** The Verification Report PDF, as bytes. */
export async function buildVerificationReportPdf(input: PdfInput): Promise<Uint8Array> {
  const { content, fullResults, company, generatedAt } = input;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const font = await registerThaiFont(pdf);
  const draft = content.record.status !== 'signed';

  const measureFont = (size: number, style: 'normal' | 'bold' = 'normal'): void => {
    pdf.setFont(font, style);
    pdf.setFontSize(size);
  };
  const lineHeight = (size: number): number => size * PT_TO_MM * 1.35;

  // -- The header, measured once: every page has the same one (R45). -------------------
  const logo = company.logoDataUrl;
  let logoW = 0;
  let logoH = 0;
  if (logo) {
    let aspect = 2;
    try {
      const props = (pdf as unknown as { getImageProperties?: (d: string) => { width: number; height: number } })
        .getImageProperties?.(logo);
      if (props && props.width > 0 && props.height > 0) aspect = props.width / props.height;
    } catch {
      /* the default aspect */
    }
    logoH = 16;
    logoW = logoH * aspect;
    if (logoW > 36) {
      logoW = 36;
      logoH = logoW / aspect;
    }
  }
  const headerTextX = logo ? MARGIN + logoW + 4 : MARGIN;
  const headerTextW = PAGE_W - MARGIN - headerTextX;
  measureFont(11, 'bold');
  const nameLines = company.name ? wrapPdfText(pdf, company.name, headerTextW) : [];
  measureFont(8);
  const addressLines = company.address ? wrapPdfText(pdf, company.address, headerTextW) : [];
  const textBottom = HEADER_TOP + 1 + nameLines.length * lineHeight(11) + addressLines.length * lineHeight(8);
  const headerBottom = Math.max(HEADER_TOP + logoH, textBottom) + 2;
  const contentTop = headerBottom + 5;

  const w = createPdfWriter(pdf, font, contentTop);
  const { setFont, paragraph, heading, table, tableStartHeight, tableHeight, keyValueSpec, ensureSpace } = w;

  const drawHeader = (): void => {
    if (logo) {
      try {
        pdf.addImage(logo, imageFormat(logo), MARGIN, HEADER_TOP, logoW, logoH);
      } catch {
        /* an image jsPDF cannot read is left out */
      }
    }
    let hy = HEADER_TOP + 1;
    setFont(11, 'bold');
    for (const line of nameLines) {
      hy += lineHeight(11);
      w.text(line, headerTextX, hy - 1);
    }
    setFont(8, 'normal', GREY_TEXT);
    for (const line of addressLines) {
      hy += lineHeight(8);
      w.text(line, headerTextX, hy - 1);
    }
    pdf.setDrawColor(...GREY_LINE);
    pdf.setLineWidth(0.3);
    pdf.line(MARGIN, headerBottom, PAGE_W - MARGIN, headerBottom);
  };

  const drawFooter = (page: number, total: number): void => {
    pdf.setDrawColor(...GREY_LINE);
    pdf.setLineWidth(0.2);
    pdf.line(MARGIN, FOOTER_LINE_Y, PAGE_W - MARGIN, FOOTER_LINE_Y);
    setFont(8, 'normal', GREY_TEXT);
    w.text(pdfPageLabel(page, total), PAGE_W / 2, FOOTER_TEXT_Y, { align: 'center' });
  };

  /** 80A choice 6: the draft watermark, diagonal and light grey (see-through where the PDF allows it). */
  const drawWatermark = (): void => {
    const text = L('draftBanner');
    let size = 40;
    setFont(size, 'bold');
    while (pdf.getTextWidth(text) > 230 && size > 12) {
      size -= 2;
      pdf.setFontSize(size);
    }
    const tw = pdf.getTextWidth(text);
    const angle = Math.PI / 4;
    const x = PAGE_W / 2 - (tw / 2) * Math.cos(angle);
    const y = PAGE_H / 2 + (tw / 2) * Math.sin(angle);
    const g = pdf as unknown as {
      GState?: new (options: { opacity: number }) => unknown;
      setGState?: (state: unknown) => void;
      saveGraphicsState?: () => void;
      restoreGraphicsState?: () => void;
    };
    const transparent =
      typeof g.GState === 'function' &&
      typeof g.setGState === 'function' &&
      typeof g.saveGraphicsState === 'function' &&
      typeof g.restoreGraphicsState === 'function';
    if (transparent) {
      g.saveGraphicsState!();
      g.setGState!(new g.GState!({ opacity: 0.18 }));
      pdf.setTextColor(120, 120, 120);
    } else {
      pdf.setTextColor(215, 215, 215);
    }
    w.text(text, x, y, { angle: 45 });
    if (transparent) g.restoreGraphicsState!();
  };

  // -- The sections (R58) ----------------------------------------------------------------------
  const r = content.record;
  const many = content.cases.length > 1;
  let sectionNo = 0;
  /** Every section heading is numbered, so "see section 6" (R63) can be found; kept with the next `keepWith` mm. */
  const section = (label: string, keepWith?: number): void => {
    sectionNo += 1;
    heading(`${sectionNo}. ${label}`, 11, keepWith);
  };
  /** The room a case heading takes (more than one case only). */
  const CASE_HEADING_ROOM = 12;
  /** With more than one case, a case's part of a section starts with the case's name. */
  const caseHeading = (c: ReportCase, keepWith?: number): void => {
    if (many) heading(`${L('referenceCase')}: ${c.caseTitle} (${c.caseId})`, 10, keepWith);
  };
  /** What a section heading is kept with when a table follows: the first case heading, the table's head and first row. */
  const startOf = (spec: TableSpec | undefined): number | undefined =>
    spec === undefined ? undefined : (many ? CASE_HEADING_ROOM : 0) + tableStartHeight(spec);

  // Title (R47), then the identity line, bold (R58).
  paragraph(bilingual(REPORT_TITLE), { size: 14, style: 'bold', align: 'center', after: 2 });
  paragraph(identityLine(r), { size: 10.5, style: 'bold', align: 'center', after: 3 });

  // 1. Identification. No uid (R51): no createdBy / updatedBy.
  const identification: Array<[string, PdfText]> = [
    [L('recordId'), r.id],
    [L('template'), r.templateName],
    [L('templateId'), r.templateId],
    [L('version'), String(r.version)],
  ];
  if (r.supersedes !== null) identification.push([L('supersedes'), r.supersedes]);
  if (r.correctionNo >= 2) {
    identification.push([L('correctionReason'), r.correctionReason === null ? L('none') : r.correctionReason]);
  }
  identification.push(
    [L('status'), r.status === 'signed' ? L('statusSigned') : L('statusDraft')],
    [L('createdAt'), r.createdAt],
    [L('updatedAt'), r.updatedAt],
    [P(PDF_LABELS.pdfGenerated), formatBangkok(generatedAt)],
  );
  const identificationSpec = keyValueSpec(identification);
  section(P(PDF_LABELS.sectionIdentification), tableStartHeight(identificationSpec));
  table(identificationSpec);

  // 2. Conclusion (R63), then what each case shows: the stored English, then the approved Thai (R43).
  section(P(PDF_LABELS.sectionConclusion));
  paragraph(conclusionSentence(content.conclusion), { size: 10, style: 'bold', after: 2 });
  for (const c of content.cases) {
    if (c.sourceStatement === null) continue;
    heading(many ? `${L('sourceStatement')}: ${c.caseTitle} (${c.caseId})` : L('sourceStatement'), 10);
    paragraph(c.sourceStatement);
    if (c.sourceStatementTh !== null) paragraph(c.sourceStatementTh, { after: 2 });
  }

  // 3. Scope of the check, per case (each table starts with the case's name).
  const scopeSpecs = content.cases.map((c) =>
    keyValueSpec([
      [L('referenceCase'), `${c.caseTitle} (${c.caseId})`],
      [L('source'), lookup(SOURCE_LABEL, c.source, 'case source')],
      [L('sourceNote'), c.sourceNote],
      [L('direction'), c.directions.length === 0 ? '-' : c.directions.map((d) => directionName(content, d.id)).join(', ')],
      [L('calibrationPoints'), pointsText(content, c)],
      [P(PDF_LABELS.acceptanceCriteria), criteriaText(c)],
    ]),
  );
  section(P(PDF_LABELS.sectionScope), scopeSpecs.length === 0 ? undefined : tableStartHeight(scopeSpecs[0]));
  for (const spec of scopeSpecs) table(spec);

  // 4. Platform Validation Report relied on (R64): as stored; none on a signed record (R72) or a draft.
  section(P(PDF_LABELS.sectionPlatform));
  paragraph(
    r.platformValidationReport !== null
      ? r.platformValidationReport
      : P(r.status === 'signed' ? PDF_LABELS.platformNotStated : PDF_LABELS.platformNotFilled),
    { after: 2 },
  );

  // 5. Results by part of work (R59): one row per group and check, "pass / total" per direction.
  // The table is short: it is kept whole, on one page with its heading.
  const groupSpecs = content.cases.map((c): TableSpec => {
    const worstW = 40;
    const dirW = c.directions.length === 0 ? 0 : Math.min(22, (CONTENT_W - worstW - 80) / c.directions.length);
    const rest = CONTENT_W - worstW - dirW * c.directions.length;
    const partW = Math.round(rest * 0.42 * 100) / 100;
    const columnStyles: Record<number, CellStyles> = {};
    for (let i = 0; i <= c.directions.length; i += 1) columnStyles[2 + i] = { halign: 'right' };
    return {
      head: [[P(PDF_LABELS.colPartOfWork), L('colHowCompared'), ...c.directions.map((d) => directionName(content, d.id)), L('worst')]],
      body: c.groups.map((g): Cell[] => [
        groupName(g.group),
        lookup(HOW_LABEL, g.check, 'check'),
        ...g.perDirection.map((d) => (d.total === 0 ? '-' : `${d.pass} / ${d.total}`)),
        differenceCell(g.largestRelativeDifference),
      ]),
      widths: [partW, rest - partW, ...c.directions.map(() => dirW), worstW],
      columnStyles,
    };
  });
  section(
    P(PDF_LABELS.sectionResultsByPart),
    groupSpecs.length === 0 ? undefined : (many ? CASE_HEADING_ROOM : 0) + tableHeight(groupSpecs[0]),
  );
  content.cases.forEach((c, i) => {
    caseHeading(c, tableHeight(groupSpecs[i]));
    table(groupSpecs[i]);
  });

  // 6. Failed items: "{name} ({key})", the point ("-" for summary and text lines), values as stored.
  const failedSpecs = content.cases.map((c): TableSpec | undefined =>
    c.failedLines.length === 0
      ? undefined
      : {
          head: [[L('colItem'), L('direction'), L('colPoint'), L('colExpected'), L('colActual'), L('colRelativeDifference'), L('colNote')]],
          body: c.failedLines.map((line): Cell[] => [
            itemText(line),
            directionName(content, line.direction),
            line.point ?? '-',
            valueText(line.expected),
            valueText(line.actual),
            differenceCell(line.relativeDifference),
            noteText(line),
          ]),
          widths: [34, 20, 18, 30, 30, 20, 30],
          fontSize: 7,
        },
  );
  if (failedSpecs.every((spec) => spec === undefined)) {
    section(P(PDF_LABELS.sectionFailedItems));
    paragraph(L('none'));
  } else {
    section(P(PDF_LABELS.sectionFailedItems), startOf(failedSpecs[0]));
    content.cases.forEach((c, i) => {
      const spec = failedSpecs[i];
      caseHeading(c, spec === undefined ? undefined : tableStartHeight(spec));
      if (spec === undefined) paragraph(L('none'));
      else table(spec);
    });
  }

  // 7. Where LIMS deliberately differs from the source: each case note numbered, English as stored (R43), with its places.
  const noteSpecs = content.cases.map((c): TableSpec | undefined => {
    if (c.caseNotes.length === 0) return undefined;
    const body: Cell[][] = [];
    c.caseNotes.forEach((note, index) => {
      note.appliesTo.forEach((place, i) => {
        const placeCells = [itemText(place), directionName(content, place.direction), place.point ?? '-'];
        body.push(i === 0 ? [{ content: `${index + 1}. ${note.text}`, rowSpan: note.appliesTo.length }, ...placeCells] : placeCells);
      });
    });
    return {
      head: [
        [{ content: L('colNote'), rowSpan: 2 }, { content: L('appliesTo'), colSpan: 3 }],
        [L('colItem'), L('direction'), L('colPoint')],
      ],
      body,
      widths: [88, 46, 26, 22],
      fontSize: 7.5,
    };
  });
  section(L('caseNotes'), startOf(noteSpecs[0]));
  content.cases.forEach((c, i) => {
    const spec = noteSpecs[i];
    caseHeading(c, spec === undefined ? undefined : tableStartHeight(spec));
    if (spec === undefined) paragraph(L('none'));
    else table(spec);
  });

  // 8. The record's deviations.
  if (r.deviations.length === 0) {
    section(L('deviations'));
    paragraph(L('none'));
  } else {
    const deviationSpec: TableSpec = {
      head: [[L('deviations'), L('appliesTo')]],
      body: r.deviations.map((d) => [d.text, d.appliesTo === null ? L('wholeRecord') : d.appliesTo]),
      widths: [122, 60],
    };
    section(L('deviations'), tableStartHeight(deviationSpec));
    table(deviationSpec);
  }

  // 9. The signature: the image, then the signer's table, kept with the heading.
  const s = content.signature;
  if (s === null) {
    section(L('signature'));
    paragraph(L('notSigned'));
  } else {
    const signerSpec = keyValueSpec([
      [L('signerName'), s.signerName],
      [L('signerPosition'), s.signerPosition],
      [L('signedDate'), s.signedDate],
    ]);
    let imageW = 0;
    let imageH = 0;
    if (s.signatureImage !== null) {
      let aspect = 2;
      try {
        const props = (pdf as unknown as { getImageProperties?: (d: string) => { width: number; height: number } })
          .getImageProperties?.(s.signatureImage);
        if (props && props.width > 0 && props.height > 0) aspect = props.width / props.height;
      } catch {
        /* the default aspect */
      }
      imageH = 25;
      imageW = imageH * aspect;
      if (imageW > 70) {
        imageW = 70;
        imageH = imageW / aspect;
      }
    }
    section(L('signature'), (s.signatureImage !== null ? imageH + 2 : 8) + tableStartHeight(signerSpec));
    if (s.signatureImage !== null) {
      ensureSpace(imageH + 2);
      pdf.addImage(s.signatureImage, imageFormat(s.signatureImage), MARGIN, w.y, imageW, imageH);
      w.y += imageH + 2;
    } else {
      paragraph(L('signatureNotShown'));
    }
    table(signerSpec);
  }

  // 10. Attached file (R62): where the evidence is, then the approved text, Thai then English, cut where the
  // SHA-256 stands; the SHA-256 once, between them, on its own bold line (one text() call, all 64 characters).
  section(P(PDF_LABELS.sectionAttachedFile));
  paragraph(L('whereEvidence'), { after: 2 });
  const [thBefore, thAfter] = cutAt(PDF_LABELS.attachedFileText.th, '{ค่า}');
  const [enBefore, enAfter] = cutAt(PDF_LABELS.attachedFileText.en, '{value}');
  const withFileTh = (part: string): string => fillPlaceholders(part, { 'ชื่อไฟล์': fullResults.fileName }).trim();
  const withFileEn = (part: string): string => fillPlaceholders(part, { name: fullResults.fileName }).trim();
  paragraph(withFileTh(thBefore), { after: 0.5 });
  paragraph(withFileEn(enBefore), { after: 1 });
  let shaSize = 11;
  setFont(shaSize, 'bold');
  while (pdf.getTextWidth(fullResults.sha256) > CONTENT_W && shaSize > 6) {
    shaSize -= 0.5;
    pdf.setFontSize(shaSize);
  }
  ensureSpace(lineHeight(shaSize));
  setFont(shaSize, 'bold');
  w.y += lineHeight(shaSize);
  w.text(fullResults.sha256, MARGIN, w.y - lineHeight(shaSize) * 0.25);
  w.y += 1.5;
  paragraph(withFileTh(thAfter), { after: 0.5 });
  // The English sentence after the value starts ". If the file ...": its full stop closes the line above.
  paragraph(withFileEn(enAfter).replace(/^\.\s*/, ''), { after: 2 });

  // Every page: header, footer, and on a draft the watermark.
  const total = pdf.getNumberOfPages();
  for (let page = 1; page <= total; page += 1) {
    pdf.setPage(page);
    drawHeader();
    drawFooter(page, total);
    if (draft) drawWatermark();
  }

  return w.output();
}
