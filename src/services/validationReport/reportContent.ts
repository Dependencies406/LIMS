/**
 * reportContent.ts
 *
 * Phase 80A - what the Template Validation Record's Verification Report says,
 * read from the stored record only (ADR-018 D11; owner rulings R42-R49). The
 * full-results HTML file (fullResultsHtml.ts) and the PDF (Phase 80B) are both
 * drawn from this one content, so they cannot disagree.
 *
 * Phase 80E (R57-R65) adds what an assessor reads: every key's readable name
 * from the stored snapshot, every column line's calibration point, the part of
 * work (R59) each line belongs to, each stored number's relative difference,
 * the "results by part of work" rows, the conclusion, the Platform Validation
 * Report and the issue (first issue / correction n). A key the snapshot cannot
 * name, or a largest difference that is not the engine's own, is refused.
 *
 * Pure and synchronous: no clock, no locale, no time zone. Every row is turned
 * 1-based here (the screen's convention, dossierView.ts refName), so no printer
 * has to remember it. Anything that does not add up is refused, never guessed.
 */

import type { DossierDeviation, DossierStatus, ValidationDossier } from '../../types/validationDossier';
import type { ColumnPartOfWork, TemplateDirection } from '../../types';
import type {
  ComparisonLine,
  ReferenceCase,
  ReferenceCaseRun,
  ReferenceCaseSource,
} from '../referenceCaseComparison';
import { LEGACY_WORKBOOK_STATEMENT } from '../validationDossierBuild';
import { fillPlaceholders, LEGACY_WORKBOOK_STATEMENT_TH, REPORT_LABELS, type BilingualLabel } from './reportLabels';
import { PDF_LABELS } from './pdfLabels';

export type ReportLineKind = ComparisonLine['kind'];
export type ReportCheck = ComparisonLine['check'];
export type ReportOutcome = ComparisonLine['outcome'];
export type ReportDefectClass = NonNullable<ComparisonLine['defectClass']>;

// --- Numbers as m × 10ⁿ (R60) ----------------------------------------------------------

/** U+00D7 and U+2212, written as code points so no editor or tool can swap them for look-alikes. */
export const TIMES_SIGN = String.fromCharCode(0x00d7);
export const MINUS_SIGN = String.fromCharCode(0x2212);

/** A number printed as `mantissa × 10^exponent`. */
export interface ScientificNumber {
  /** "8.93", "1", "0". */
  mantissa: string;
  /** The power of ten; null when the mantissa is printed alone (the value 0, or a power of 0). */
  exponent: number | null;
}

/**
 * R60. 'difference': 3 significant figures (8.928331263018902e-11 -> 8.93, -11).
 * 'criterion': the fewest digits up to 3 significant figures (1e-9 -> 1, -9).
 * 0 -> "0" alone; a power of 0 -> the mantissa alone.
 */
export function scientificNumber(value: number, kind: 'difference' | 'criterion'): ScientificNumber {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Report number: ${String(value)} is not a finite number.`);
  }
  if (value === 0) return { mantissa: '0', exponent: null };
  const [digits, power] = value.toExponential(2).split('e');
  const mantissa = kind === 'criterion' ? digits.replace(/\.?0+$/, '') : digits;
  const exponent = Number(power);
  return { mantissa, exponent: exponent === 0 ? null : exponent };
}

/** "8.93 × 10" and its power "−11" (U+2212, normal digits); the mantissa alone and null when there is no power. */
export function scientificParts(n: ScientificNumber): { base: string; exponent: string | null } {
  if (n.exponent === null) return { base: n.mantissa, exponent: null };
  const power = n.exponent < 0 ? `${MINUS_SIGN}${-n.exponent}` : String(n.exponent);
  return { base: `${n.mantissa} ${TIMES_SIGN} 10`, exponent: power };
}

/** A text with numbers in × 10ⁿ form: the PDF draws the power raised and smaller, the HTML file writes <sup>. */
export type RichPiece = string | ScientificNumber;
export type RichText = RichPiece[];

/** R57: a key as the PDF and the HTML file print it, "{readable name} ({key})" ("U expanded (%) (M_U)"). */
export function itemText(item: { name: string; key: string }): string {
  return `${item.name} (${item.key})`;
}

// --- Parts of work (R59) -----------------------------------------------------------------

/** A line's group: its column's part of work, or not split; every summary line; every text line. */
export type ReportGroup = ColumnPartOfWork | 'notSplit' | 'summaryFields' | 'reportTexts';

/** The order of section 5 of the PDF and of the groups in the HTML file. */
export const REPORT_GROUPS: readonly ReportGroup[] = [
  'calibrationResults',
  'uncertaintyBudget',
  'helperValues',
  'notSplit',
  'summaryFields',
  'reportTexts',
];

const PARTS_OF_WORK: readonly string[] = ['calibrationResults', 'uncertaintyBudget', 'helperValues'];

// --- The content -----------------------------------------------------------------------------

/** A comparison line as printed: `row` 1-based (null for a summary or text line), absent fields null. */
export interface ReportLine {
  direction: string;
  kind: ReportLineKind;
  row: number | null;
  key: string;
  check: ReportCheck;
  expected: number | string;
  actual: number | string | null;
  outcome: ReportOutcome;
  defectClass: ReportDefectClass | null;
  detail: string | null;
  deviation: string | null;
  /** The snapshot's label of the key: column label, summary field label or text block label. */
  name: string;
  /** Column lines: the calibration point ("40 kN"; "แถว 9 / Row 9" when blank). Summary and text lines: null. */
  point: string | null;
  group: ReportGroup;
  /** A stored number the case compares with === (ExpectedValue.exact); false for every other line. */
  exact: boolean;
  /** |actual − expected| / |expected| of a stored number compared with the tolerance (the engine's rule); else null. */
  relativeDifference: number | null;
}

export interface ReportNotChecked {
  direction: string;
  kind: ReportLineKind;
  key: string;
  /** 1-based; null when the stored entry has no rows (summary and text entries). */
  rows: number[] | null;
  name: string;
  /** The calibration point of each of `rows`; null when `rows` is null. */
  points: string[] | null;
}

export interface ReportCaseNotePlace {
  direction: string;
  kind: ReportLineKind;
  key: string;
  row: number | null;
  name: string;
  point: string | null;
}

export interface ReportCaseNote {
  /** The line's `deviation`, English, as stored (R43). */
  text: string;
  appliesTo: ReportCaseNotePlace[];
}

export interface ReportDirectionCounts {
  directionId: string;
  label: string;
  storedPass: number;
  storedFail: number;
  reportedPass: number;
  reportedFail: number;
  total: number;
}

export interface ReportWorst {
  value: number;
  direction: string;
  /** 1-based; null when the stored worst has no row. */
  row: number | null;
  key: string;
  name: string;
  point: string | null;
}

/** One direction's count in a section 5 row; total 0 when the direction has no line there. */
export interface ReportGroupCount {
  directionId: string;
  pass: number;
  total: number;
}

/** A section 5 row: one group and one check. */
export interface ReportGroupRow {
  group: ReportGroup;
  check: ReportCheck;
  /** One per case direction, in ReportCase.directions order. */
  perDirection: ReportGroupCount[];
  /** The largest relativeDifference of the row's lines; null when none has one (every 'reported' row). */
  largestRelativeDifference: number | null;
}

export interface ReportDirectionPoints {
  directionId: string;
  /** The calibration point of every input row of the case, in row order. */
  points: string[];
}

export interface ReportCase {
  caseId: string;
  caseTitle: string;
  source: ReferenceCaseSource;
  sourceNote: string;
  tolerance: { relative: number; absolute: number };
  /** The tolerance in × 10ⁿ form (R60, criterion digits). */
  criteria: { relative: ScientificNumber; absolute: ScientificNumber };
  /** Stored, English. */
  sourceStatement: string | null;
  /** LEGACY_WORKBOOK_STATEMENT_TH when sourceStatement is LEGACY_WORKBOOK_STATEMENT exactly; else null. */
  sourceStatementTh: string | null;
  passed: boolean;
  counts: ReferenceCaseRun['counts'];
  worst: ReportWorst | null;
  perDirection: ReportDirectionCounts[];
  /** The directions this case's lines name, in the report's direction order. */
  directions: ReportDirection[];
  /** Per direction of `directions`: the calibration points of the case's input rows. */
  points: ReportDirectionPoints[];
  /** Section 5: one row per group and check present, in REPORT_GROUPS order, 'stored' before 'reported'. */
  groups: ReportGroupRow[];
  failedLines: ReportLine[];
  notChecked: ReportNotChecked[];
  caseNotes: ReportCaseNote[];
  /** Every line, run order (the HTML file only). */
  lines: ReportLine[];
  /** The stored text, verbatim. */
  referenceCaseJson: string;
}

export interface ReportSignature {
  signerName: string;
  signerPosition: string;
  signedDate: string;
  signedByUid: string;
  /** signatureData when it is a PNG/JPEG base64 data URL; else null (the image is not shown). */
  signatureImage: string | null;
}

export interface ReportRecord {
  id: string;
  templateId: string;
  templateName: string;
  version: number;
  correctionNo: number;
  supersedes: string | null;
  correctionReason: string | null;
  status: DossierStatus;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  deviations: DossierDeviation[];
  /** Phase 80D's field, as stored; null when absent or blank. */
  platformValidationReport: string | null;
  /** "ฉบับแรก / First issue" (correctionNo 1) or "แก้ไขครั้งที่ n / Correction n" (n = correctionNo − 1). */
  issue: BilingualLabel;
}

export interface ReportDirection {
  id: string;
  label: string;
}

export interface ValidationReportContent {
  record: ReportRecord;
  signature: ReportSignature | null;
  /** The snapshot's directions in its order, then ids used by a line but absent from it (label = id). */
  directions: ReportDirection[];
  cases: ReportCase[];
  /** R63: over every case's lines. */
  conclusion: { passed: number; total: number; failed: number };
  /** The stored text, verbatim. */
  snapshotJson: string;
}

const SIGNATURE_IMAGE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

/**
 * 'YYYY-MM-DD HH:mm:ss (UTC+07:00)'. Computed from the instant alone (Thailand
 * keeps no daylight saving), so the machine's time zone cannot change it.
 */
export function formatBangkok(date: Date): string {
  const ms = date.getTime();
  if (!Number.isFinite(ms)) throw new Error('formatBangkok: the date is not a valid date.');
  const t = new Date(ms + BANGKOK_OFFSET_MS);
  return (
    `${pad(t.getUTCFullYear(), 4)}-${pad(t.getUTCMonth() + 1, 2)}-${pad(t.getUTCDate(), 2)} ` +
    `${pad(t.getUTCHours(), 2)}:${pad(t.getUTCMinutes(), 2)}:${pad(t.getUTCSeconds(), 2)} (UTC+07:00)`
  );
}

function refuse(dossierId: string, what: string): never {
  throw new Error(`Validation record '${dossierId}': ${what}`);
}

function parseJson<T>(dossierId: string, what: string, text: string): T {
  try {
    return JSON.parse(text) as T;
  } catch (error) {
    throw new Error(`Validation record '${dossierId}': ${what} is not valid JSON (${(error as Error).message}).`);
  }
}

/** A record's own entry, never one inherited from Object.prototype. */
function own<T>(record: unknown, key: string): T | undefined {
  if (record === null || typeof record !== 'object') return undefined;
  return Object.prototype.hasOwnProperty.call(record, key) ? (record as Record<string, T>)[key] : undefined;
}

type SnapshotObject = Record<string, unknown>;

function parseSnapshot(dossierId: string, snapshotJson: string): SnapshotObject {
  const snapshot = parseJson<unknown>(dossierId, 'snapshotJson', snapshotJson);
  if (snapshot === null || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
    refuse(dossierId, 'snapshotJson is not a template object.');
  }
  return snapshot as SnapshotObject;
}

function snapshotDirections(dossierId: string, snapshot: SnapshotObject): ReportDirection[] {
  const directions = snapshot.directions;
  if (directions === undefined) return [];
  if (!Array.isArray(directions)) refuse(dossierId, "snapshotJson 'directions' is not a list.");
  return directions.map((entry: Partial<TemplateDirection>, index) => {
    if (typeof entry?.id !== 'string' || typeof entry?.label !== 'string') {
      refuse(dossierId, `snapshotJson direction ${index + 1} has no text id and label.`);
    }
    return { id: entry.id, label: entry.label };
  });
}

/** A list of the snapshot ([] when absent). */
function snapshotList(dossierId: string, snapshot: SnapshotObject, name: string): Array<Record<string, unknown>> {
  const list = snapshot[name];
  if (list === undefined) return [];
  if (!Array.isArray(list)) refuse(dossierId, `snapshotJson '${name}' is not a list.`);
  return list.map((entry) => (entry !== null && typeof entry === 'object' ? (entry as Record<string, unknown>) : {}));
}

/** The snapshot's readable names: what a line key, a not-checked key and the worst key are printed as. */
interface SnapshotNames {
  /** `${sectionId}_${columnId}` (the engine's templateColumns key; a later duplicate wins, as there). */
  columns: Map<string, { label: unknown; partOfWork: unknown }>;
  summary: Map<string, unknown>;
  /** Text report blocks only (kind 'text'). */
  texts: Map<string, unknown>;
  /** The key of the first column (by order) of the first section (by order): the calibration point. Null when none. */
  pointKey: string | null;
}

const byOrder = (a: Record<string, unknown>, b: Record<string, unknown>): number => {
  const ka = typeof a.order === 'number' ? a.order : Number.POSITIVE_INFINITY;
  const kb = typeof b.order === 'number' ? b.order : Number.POSITIVE_INFINITY;
  return ka === kb ? 0 : ka < kb ? -1 : 1;
};

function snapshotNames(dossierId: string, snapshot: SnapshotObject): SnapshotNames {
  const sections = snapshotList(dossierId, snapshot, 'sections');
  const columns = new Map<string, { label: unknown; partOfWork: unknown }>();
  for (const section of sections) {
    const list = Array.isArray(section.columns) ? (section.columns as Array<Record<string, unknown>>) : [];
    for (const column of list) columns.set(`${String(section.id)}_${String(column?.id)}`, { label: column?.label, partOfWork: column?.partOfWork });
  }
  const summary = new Map<string, unknown>();
  for (const field of snapshotList(dossierId, snapshot, 'summaryFields')) summary.set(String(field.id), field.label);
  const texts = new Map<string, unknown>();
  for (const block of snapshotList(dossierId, snapshot, 'reportBlocks')) {
    if (block.kind === 'text') texts.set(String(block.id), block.label);
  }
  let pointKey: string | null = null;
  const firstSection = [...sections].sort(byOrder)[0];
  if (firstSection && Array.isArray(firstSection.columns)) {
    const firstColumn = [...(firstSection.columns as Array<Record<string, unknown>>)].sort(byOrder)[0];
    if (firstColumn) pointKey = `${String(firstSection.id)}_${String(firstColumn.id)}`;
  }
  return { columns, summary, texts, pointKey };
}

const WHAT_BY_KIND: Record<ReportLineKind, string> = { column: 'column', summary: 'summary field', text: 'text report block' };

/** The readable name of `key`, or a refusal naming the key. */
function readableName(dossierId: string, names: SnapshotNames, kind: ReportLineKind, key: string, where: string): string {
  const label =
    kind === 'column' ? names.columns.get(key)?.label : kind === 'summary' ? names.summary.get(key) : names.texts.get(key);
  if (typeof label !== 'string' || label.trim() === '') {
    refuse(dossierId, `${where}: the key '${key}' has no readable name in the template snapshot (no ${WHAT_BY_KIND[kind]} '${key}' with a label).`);
  }
  return label;
}

/** A column line's group: its column's part of work (R59), absent = not split; refused when unknown. */
function groupOf(dossierId: string, names: SnapshotNames, kind: ReportLineKind, key: string, where: string): ReportGroup {
  if (kind === 'summary') return 'summaryFields';
  if (kind === 'text') return 'reportTexts';
  const part = names.columns.get(key)?.partOfWork;
  if (part === undefined) return 'notSplit';
  if (typeof part !== 'string' || !PARTS_OF_WORK.includes(part)) {
    refuse(dossierId, `${where}: the column '${key}' has the part of work '${String(part)}', which is not one of ${PARTS_OF_WORK.join(', ')}.`);
  }
  return part as ColumnPartOfWork;
}

/** "แถว n / Row n": a calibration point that is blank in the case. */
function rowLabel(row: number): string {
  return `${REPORT_LABELS.colRow.th} ${row} / ${REPORT_LABELS.colRow.en} ${row}`;
}

/** The point of input row `row` (1-based): the point column's value, a space, the report unit; "แถว n / Row n" when blank. */
function pointText(value: unknown, unit: string, row: number): string {
  let text: string | null = null;
  if (typeof value === 'number' && Number.isFinite(value)) text = String(value);
  else if (typeof value === 'string' && value.trim() !== '') text = value.trim();
  if (text === null) return rowLabel(row);
  return unit === '' ? text : `${text} ${unit}`;
}

function oneBased(row: number | undefined): number | null {
  return row === undefined ? null : row + 1;
}

type BaseLine = Omit<ReportLine, 'name' | 'point' | 'group' | 'exact' | 'relativeDifference'>;

function reportLine(dossierId: string, caseId: string, line: ComparisonLine, index: number): BaseLine {
  const where = `case '${caseId}' line ${index + 1} (${line.direction} ${line.key})`;
  if (line.check !== 'stored' && line.check !== 'reported') {
    refuse(dossierId, `${where} has check '${String(line.check)}', neither 'stored' nor 'reported'.`);
  }
  if (line.outcome !== 'pass' && line.outcome !== 'fail') {
    refuse(dossierId, `${where} has outcome '${String(line.outcome)}', neither 'pass' nor 'fail'.`);
  }
  if (line.kind !== 'column' && line.kind !== 'summary' && line.kind !== 'text') {
    refuse(dossierId, `${where} has kind '${String(line.kind)}', not 'column', 'summary' or 'text'.`);
  }
  return {
    direction: line.direction,
    kind: line.kind,
    row: oneBased(line.row),
    key: line.key,
    check: line.check,
    expected: line.expected,
    actual: line.actual,
    outcome: line.outcome,
    defectClass: line.defectClass ?? null,
    detail: line.detail ?? null,
    deviation: line.deviation ?? null,
  };
}

function sameCounts(a: ReferenceCaseRun['counts'], b: ReferenceCaseRun['counts']): boolean {
  return (
    a.stored.pass === b.stored.pass &&
    a.stored.fail === b.stored.fail &&
    a.reported.pass === b.reported.pass &&
    a.reported.fail === b.reported.fail
  );
}

function countsText(c: ReferenceCaseRun['counts']): string {
  return `stored ${c.stored.pass} pass / ${c.stored.fail} fail, reported ${c.reported.pass} pass / ${c.reported.fail} fail`;
}

/** First issue, or correction n − 1 (owner ruling 2026-11-12, 2A). */
function issueOf(dossierId: string, correctionNo: number): BilingualLabel {
  if (!Number.isInteger(correctionNo) || correctionNo < 1) {
    refuse(dossierId, `correctionNo ${String(correctionNo)} is not a whole number of at least 1.`);
  }
  if (correctionNo === 1) return { th: PDF_LABELS.firstIssue.th, en: PDF_LABELS.firstIssue.en };
  const n = correctionNo - 1;
  return {
    th: fillPlaceholders(PDF_LABELS.correctionN.th, { n }),
    en: fillPlaceholders(PDF_LABELS.correctionN.en, { n }),
  };
}

/**
 * Reads the stored record into the report's content. Throws (naming the record)
 * when a stored JSON text does not parse, when a line's check is neither
 * 'stored' nor 'reported' (or its outcome / kind is unknown), when the run's
 * lines do not add up to the run's counts, when the case's stored counts or
 * result differ from its run's, when a line, not-checked or worst key has no
 * readable name in the snapshot, when a column's part of work is unknown, when
 * a column line's row has no input row in the case, or when the largest
 * relative difference of the lines is not the run's stored worst value.
 */
export function buildValidationReportContent(dossier: ValidationDossier): ValidationReportContent {
  const id = dossier.id;
  const snapshot = parseSnapshot(id, dossier.snapshotJson);
  const fromSnapshot = snapshotDirections(id, snapshot);
  const labels = new Map<string, string>();
  const directions: ReportDirection[] = [];
  for (const direction of fromSnapshot) {
    if (labels.has(direction.id)) continue;
    labels.set(direction.id, direction.label);
    directions.push(direction);
  }
  const noteDirection = (directionId: string): void => {
    if (labels.has(directionId)) return;
    labels.set(directionId, directionId);
    directions.push({ id: directionId, label: directionId });
  };
  const names = snapshotNames(id, snapshot);
  const issue = issueOf(id, dossier.correctionNo);

  const cases: ReportCase[] = dossier.cases.map((evidence) => {
    const reference = parseJson<ReferenceCase>(id, `case '${evidence.caseId}' referenceCaseJson`, evidence.referenceCaseJson);
    const run = parseJson<ReferenceCaseRun>(id, `case '${evidence.caseId}' runJson`, evidence.runJson);
    if (!Array.isArray(run?.lines) || !Array.isArray(run.notChecked) || typeof run.counts !== 'object' || run.counts === null) {
      refuse(id, `case '${evidence.caseId}' runJson holds no lines, notChecked and counts.`);
    }
    if (reference === null || typeof reference !== 'object' || typeof reference.tolerance !== 'object' || reference.tolerance === null) {
      refuse(id, `case '${evidence.caseId}' referenceCaseJson holds no tolerance.`);
    }

    const baseLines = run.lines.map((line, index) => reportLine(id, evidence.caseId, line, index));
    baseLines.forEach((line) => noteDirection(line.direction));
    run.notChecked.forEach((entry) => noteDirection(entry.direction));

    // Per direction, in the order the run's lines first name it.
    const tally = new Map<string, ReportDirectionCounts>();
    for (const line of baseLines) {
      let entry = tally.get(line.direction);
      if (!entry) {
        entry = {
          directionId: line.direction,
          label: labels.get(line.direction) ?? line.direction,
          storedPass: 0,
          storedFail: 0,
          reportedPass: 0,
          reportedFail: 0,
          total: 0,
        };
        tally.set(line.direction, entry);
      }
      if (line.check === 'stored') {
        if (line.outcome === 'pass') entry.storedPass += 1;
        else entry.storedFail += 1;
      } else if (line.outcome === 'pass') entry.reportedPass += 1;
      else entry.reportedFail += 1;
      entry.total += 1;
    }
    // Printed in the report's direction order (snapshot first).
    const perDirection = directions.filter((d) => tally.has(d.id)).map((d) => tally.get(d.id)!);

    const sums = {
      stored: { pass: 0, fail: 0 },
      reported: { pass: 0, fail: 0 },
    };
    for (const entry of perDirection) {
      sums.stored.pass += entry.storedPass;
      sums.stored.fail += entry.storedFail;
      sums.reported.pass += entry.reportedPass;
      sums.reported.fail += entry.reportedFail;
    }
    if (!sameCounts(sums, run.counts)) {
      refuse(
        id,
        `case '${evidence.caseId}': the run's lines add up to ${countsText(sums)}, ` +
          `but the run's counts say ${countsText(run.counts)}.`,
      );
    }
    if (!sameCounts(evidence.counts, run.counts)) {
      refuse(
        id,
        `case '${evidence.caseId}': the stored counts (${countsText(evidence.counts)}) differ from the run's ` +
          `(${countsText(run.counts)}).`,
      );
    }
    if (evidence.passed !== run.passed) {
      refuse(id, `case '${evidence.caseId}': the stored result (passed ${evidence.passed}) differs from the run's (passed ${run.passed}).`);
    }

    // Calibration points: per direction, one per input row of the case.
    const unitOf = (directionId: string): string => {
      const unit = own<{ reportUnit?: unknown }>(reference.inputs?.directions, directionId)?.reportUnit;
      return typeof unit === 'string' ? unit.trim() : '';
    };
    const pointsCache = new Map<string, string[]>();
    const pointsOf = (directionId: string): string[] => {
      let points = pointsCache.get(directionId);
      if (!points) {
        const rows = own<{ rows?: unknown }>(reference.inputs?.directions, directionId)?.rows;
        const unit = unitOf(directionId);
        points = Array.isArray(rows)
          ? rows.map((row, index) =>
              pointText(names.pointKey === null ? undefined : own(row, names.pointKey), unit, index + 1),
            )
          : [];
        pointsCache.set(directionId, points);
      }
      return points;
    };
    const pointAt = (directionId: string, row: number, where: string): string => {
      const points = pointsOf(directionId);
      if (row < 1 || row > points.length) {
        refuse(id, `${where}: row ${row} has no input row in the case (direction '${directionId}' has ${points.length}).`);
      }
      return points[row - 1];
    };

    const expectedOf = (directionId: string) => own<ReferenceCase['expected'][string]>(reference.expected, directionId);
    const lines: ReportLine[] = baseLines.map((line, index) => {
      const where = `case '${evidence.caseId}' line ${index + 1} (${line.direction} ${line.key})`;
      const name = readableName(id, names, line.kind, line.key, where);
      const group = groupOf(id, names, line.kind, line.key, where);
      const point = line.kind === 'column' && line.row !== null ? pointAt(line.direction, line.row, where) : null;
      let exact = false;
      if (line.check === 'stored') {
        const expected = expectedOf(line.direction);
        const value =
          line.kind === 'column' && line.row !== null
            ? own<{ exact?: unknown }>(expected?.rows?.[line.row - 1], line.key)
            : line.kind === 'summary'
              ? own<{ exact?: unknown }>(expected?.summary, line.key)
              : undefined;
        exact = value?.exact === true;
      }
      // The engine's rule (referenceCaseComparison.ts compareWithTolerance / noteRelative), the same arithmetic.
      let relativeDifference: number | null = null;
      if (line.check === 'stored' && !exact && typeof line.actual === 'number' && typeof line.expected === 'number' && line.expected !== 0) {
        const relative = Math.abs(line.actual - line.expected) / Math.abs(line.expected);
        if (Number.isFinite(relative)) relativeDifference = relative;
      }
      return { ...line, name, point, group, exact, relativeDifference };
    });

    const notChecked: ReportNotChecked[] = run.notChecked.map((entry, index) => {
      const where = `case '${evidence.caseId}' not-checked entry ${index + 1} (${entry.direction} ${entry.key})`;
      const rows = entry.rows === undefined ? null : entry.rows.map((row) => row + 1);
      return {
        direction: entry.direction,
        kind: entry.kind,
        key: entry.key,
        rows,
        name: readableName(id, names, entry.kind, entry.key, where),
        points: rows === null ? null : rows.map((row) => pointAt(entry.direction, row, where)),
      };
    });

    const notes = new Map<string, ReportCaseNote>();
    for (const line of lines) {
      if (line.deviation === null) continue;
      let note = notes.get(line.deviation);
      if (!note) {
        note = { text: line.deviation, appliesTo: [] };
        notes.set(line.deviation, note);
      }
      note.appliesTo.push({
        direction: line.direction,
        kind: line.kind,
        key: line.key,
        row: line.row,
        name: line.name,
        point: line.point,
      });
    }

    const storedWorst = run.worstRelativeDifference;
    let worst: ReportWorst | null = null;
    if (storedWorst !== null && storedWorst !== undefined) {
      const where = `case '${evidence.caseId}' worst relative difference (${storedWorst.direction} ${storedWorst.key})`;
      const row = oneBased(storedWorst.row);
      worst = {
        value: storedWorst.value,
        direction: storedWorst.direction,
        row,
        key: storedWorst.key,
        name: readableName(id, names, row === null ? 'summary' : 'column', storedWorst.key, where),
        point: row === null ? null : pointAt(storedWorst.direction, row, where),
      };
    }

    // Section 5: one row per group and check, counts per direction, and the row's largest difference.
    const caseDirections = perDirection.map((d) => ({ id: d.directionId, label: d.label }));
    const rowsById = new Map<string, { group: ReportGroup; check: ReportCheck; counts: Map<string, ReportGroupCount>; largest: number | null }>();
    for (const line of lines) {
      const rowId = `${line.group}|${line.check}`;
      let row = rowsById.get(rowId);
      if (!row) {
        row = { group: line.group, check: line.check, counts: new Map(), largest: null };
        rowsById.set(rowId, row);
      }
      let count = row.counts.get(line.direction);
      if (!count) {
        count = { directionId: line.direction, pass: 0, total: 0 };
        row.counts.set(line.direction, count);
      }
      count.total += 1;
      if (line.outcome === 'pass') count.pass += 1;
      if (line.relativeDifference !== null && (row.largest === null || line.relativeDifference > row.largest)) {
        row.largest = line.relativeDifference;
      }
    }
    const groups: ReportGroupRow[] = [...rowsById.values()]
      .sort((a, b) => {
        const byGroup = REPORT_GROUPS.indexOf(a.group) - REPORT_GROUPS.indexOf(b.group);
        if (byGroup !== 0) return byGroup;
        return (a.check === 'stored' ? 0 : 1) - (b.check === 'stored' ? 0 : 1);
      })
      .map((row) => ({
        group: row.group,
        check: row.check,
        perDirection: caseDirections.map((d) => {
          const count = row.counts.get(d.id);
          return { directionId: d.id, pass: count?.pass ?? 0, total: count?.total ?? 0 };
        }),
        largestRelativeDifference: row.largest,
      }));
    let largest: number | null = null;
    for (const row of groups) {
      const value = row.largestRelativeDifference;
      if (value !== null && (largest === null || value > largest)) largest = value;
    }
    const storedValue = storedWorst === null || storedWorst === undefined ? null : storedWorst.value;
    if (largest !== storedValue) {
      refuse(
        id,
        `case '${evidence.caseId}': the largest relative difference of the lines (${String(largest)}) is not the run's ` +
          `stored worst (${String(storedValue)}).`,
      );
    }

    const { relative, absolute } = reference.tolerance;
    if (typeof relative !== 'number' || !Number.isFinite(relative) || typeof absolute !== 'number' || !Number.isFinite(absolute)) {
      refuse(id, `case '${evidence.caseId}' referenceCaseJson: the tolerance is not two finite numbers.`);
    }

    const sourceStatement = evidence.sourceStatement ?? null;
    return {
      caseId: evidence.caseId,
      caseTitle: evidence.caseTitle,
      source: evidence.source,
      sourceNote: reference.sourceNote,
      tolerance: { relative, absolute },
      criteria: { relative: scientificNumber(relative, 'criterion'), absolute: scientificNumber(absolute, 'criterion') },
      sourceStatement,
      sourceStatementTh: sourceStatement === LEGACY_WORKBOOK_STATEMENT ? LEGACY_WORKBOOK_STATEMENT_TH : null,
      passed: evidence.passed,
      counts: {
        stored: { pass: run.counts.stored.pass, fail: run.counts.stored.fail },
        reported: { pass: run.counts.reported.pass, fail: run.counts.reported.fail },
      },
      worst,
      perDirection,
      directions: caseDirections,
      points: caseDirections.map((d) => ({ directionId: d.id, points: pointsOf(d.id) })),
      groups,
      failedLines: lines.filter((line) => line.outcome === 'fail'),
      notChecked,
      caseNotes: [...notes.values()],
      lines,
      referenceCaseJson: evidence.referenceCaseJson,
    };
  });

  let passedLines = 0;
  let totalLines = 0;
  for (const c of cases) {
    totalLines += c.lines.length;
    passedLines += c.lines.filter((line) => line.outcome === 'pass').length;
  }

  const platform = dossier.platformValidationReport;
  const signature = dossier.signature;
  return {
    record: {
      id,
      templateId: dossier.templateId,
      templateName: dossier.templateName,
      version: dossier.version,
      correctionNo: dossier.correctionNo,
      supersedes: dossier.supersedes,
      correctionReason: dossier.correctionReason ?? null,
      status: dossier.status,
      createdAt: formatBangkok(dossier.createdAt),
      createdBy: dossier.createdBy,
      updatedAt: formatBangkok(dossier.updatedAt),
      updatedBy: dossier.updatedBy,
      deviations: dossier.deviations.map((d) => ({ id: d.id, text: d.text, appliesTo: d.appliesTo })),
      platformValidationReport: typeof platform === 'string' && platform.trim() !== '' ? platform : null,
      issue,
    },
    signature:
      signature === null
        ? null
        : {
            signerName: signature.signerName,
            signerPosition: signature.signerPosition ?? '',
            signedDate: formatBangkok(signature.signedDate),
            signedByUid: signature.signedByUid,
            signatureImage: SIGNATURE_IMAGE.test(signature.signatureData) ? signature.signatureData : null,
          },
    directions,
    cases,
    conclusion: { passed: passedLines, total: totalLines, failed: totalLines - passedLines },
    snapshotJson: dossier.snapshotJson,
  };
}
