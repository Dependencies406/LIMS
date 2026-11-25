/**
 * referenceCaseComparison.ts
 *
 * Phase 78 - ADR-018 Tier 2, first piece: a Reference Case (one set of inputs
 * for a Recorder Template version and the values they must give, D6) and the
 * engine that runs it through the template and says, value by value, whether
 * the app's result matches (D5). No screen, no storage, no PDF: Phases 79-80.
 *
 * HOW A VALUE IS COMPUTED. The engine repeats Commit's call sequence for a
 * template with directions (evaluateDirectionsForCommit,
 * calibrationRecordService.ts:457-553) with the SAME functions and nothing of
 * its own: per enabled direction (enabledDirections, template order)
 * effectiveDirectionUuc, environmentToEnvMap, normaliseRemark, then
 * evaluateMockup with DIR_NAME / DIR_UNIT / UUC_UNIT / REMARK. Commit's own
 * function is not exported and this phase edits no existing file, so the
 * sequence is written out here: if Commit's sequence changes, this file does
 * not follow by itself (known limit, owner ruling R9). Commit drops the rows
 * that hold no data; a case may not hold one (it is refused), so every input
 * row is evaluated and row i of the result is row i of the case.
 *
 * HOW A VALUE BECOMES PRINTED TEXT. A column cell: formatColumnValueForDisplay
 * (recordingGridDocument.ts), the formatter the certificate's record table
 * calls for a column its element gives no number format of its own
 * (renderRecordTable.ts formatRecordValueForPdf). A report text block:
 * evaluateMockup(...).texts[id].text, the string Commit freezes
 * (frozenReportText).
 *
 * THE RULES (D5). Stored: a string must be equal (so "-" works both ways); a
 * number must be within the case's own tolerance, or === when `exact`. Printed:
 * an exact string. A failed stored line is a 'calculation' defect. A failed
 * printed column text is 'calculation' when its own cell is wrong (an error, or
 * its stored line failed), otherwise 'reported-text'. A failed text block is
 * 'reported-text'; its detail says so when the same direction also has a
 * calculation failure. Every failed line has a defect class and a detail; no
 * passed line has either.
 *
 * Pure: no Firestore, no React, no dates, no randomness, nothing from a
 * __tests__ folder; a run is plain JSON. No arithmetic, parsing, rounding or
 * number formatting of its own, except the tolerance test
 * (`compareWithTolerance`). A number named in a detail is written with
 * String(), in full, never rounded.
 */

import type { RecordColumn, RecordRow, RecorderTemplate, RoundEnvironment, TemplateDirection } from '../types';
import {
  evaluateMockup,
  isRowEmpty,
  type MockupCellResult,
  type MockupResult,
  type StandardsById,
} from './recorderTemplateMockup';
import { effectiveDirectionUuc, enabledDirections, environmentToEnvMap } from './recordEnvironment';
import { directionIds, directionInputIds, recordCheckboxIds } from './recorderTemplateValidation';
import { formatColumnValueForDisplay } from './recordingGridDocument';
import { normaliseRemark, type InterpolationResult } from './reportBlockText';

// -- The stored shape (Phase 79 keeps these in the Validation Dossier) --------

/** ADR-018 D6. */
export type ReferenceCaseSource = 'hand-calculation' | 'legacy-workbook' | 'published-example' | 'pt-ilc';

export interface ExpectedValue {
  /** The full-precision value (D5, first rule). A string must be equal; a number uses the case tolerance. */
  stored?: number | string;
  /** Compare a stored NUMBER with ===, no tolerance (a class, the CMC, the 2-significant-figure U). */
  exact?: true;
  /** The text as printed (D5, second rule): an exact string. Columns only. */
  reported?: string;
  /** Present when this expected value deliberately differs from the case's source: what differs, whose decision. */
  deviation?: string;
}
export interface ExpectedText { text: string; deviation?: string }

export interface ReferenceCaseDirectionInput {
  rows: RecordRow[];                    // every row must hold data
  reportUnit: string;
  inputs?: Record<string, string>;      // direction input boxes, as typed
  uucResolution?: string;               // override of the Job item's value, as RecordDirectionData
  uucUnit?: string;
  remark?: string;
}
export interface ReferenceCase {
  id: string;
  title: string;
  source: ReferenceCaseSource;
  sourceNote: string;
  /** D5: declared per case. A stored number passes when |app - expected| <= absolute OR <= relative x |expected|. */
  tolerance: { relative: number; absolute: number };
  inputs: {
    uucResolution: string;                    // the Job item's resolution text
    uucUnit: string;                          // the Job item's unit text
    recordInputs: Record<string, boolean>;    // checkbox record inputs; only true counts as ticked
    environment: RoundEnvironment[];
    standards: StandardsById;
    directions: Record<string, ReferenceCaseDirectionInput>;   // keyed by direction id
  };
  expected: Record<string, {                  // keyed by direction id
    rows: Array<Record<string, ExpectedValue>>;                // rows[i] = input row i; keys like 'M_F1'
    summary: Record<string, Pick<ExpectedValue, 'stored' | 'exact' | 'deviation'>>;   // keys like 'FN'
    texts: Record<string, ExpectedText>;                       // keys = text block ids
  }>;
}

export interface ComparisonLine {
  direction: string;
  kind: 'column' | 'summary' | 'text';
  row?: number;                         // kind 'column' only: index into the case's rows
  key: string;                          // 'M_F1', 'FN', 'OVERALL'
  check: 'stored' | 'reported';
  expected: number | string;
  actual: number | string | null;       // null when the app gave no value
  outcome: 'pass' | 'fail';
  defectClass?: 'calculation' | 'reported-text';   // failed lines only
  detail?: string;                      // failed lines only: why, with both values
  deviation?: string;                   // copied from the case
}
export interface NotCheckedEntry {
  direction: string;
  kind: 'column' | 'summary' | 'text';
  key: string;
  rows?: number[];                      // kind 'column' only: the rows with no stored expected value
}
export interface ReferenceCaseRun {
  caseId: string;
  templateId: string;
  templateName: string;
  templateVersion: number;
  source: ReferenceCaseSource;
  tolerance: { relative: number; absolute: number };
  lines: ComparisonLine[];
  notChecked: NotCheckedEntry[];
  counts: { stored: { pass: number; fail: number }; reported: { pass: number; fail: number } };
  /** Largest |app - expected| / |expected| among stored numbers compared with the tolerance; null when none. */
  worstRelativeDifference: { value: number; direction: string; row?: number; key: string } | null;
  passed: boolean;                      // true when no line failed (notChecked does not change it)
}

// -- Running a case -------------------------------------------------------------

type Tolerance = ReferenceCase['tolerance'];
type ExpectedDirection = ReferenceCase['expected'][string];
type ExpectedStored = Pick<ExpectedValue, 'stored' | 'exact' | 'deviation'>;
type DefectClass = NonNullable<ComparisonLine['defectClass']>;
type WorstRelative = NonNullable<ReferenceCaseRun['worstRelativeDifference']>;

/**
 * Runs `referenceCase` through `template` (Commit's sequence, see the file
 * header) and compares every expected value with what the app gives.
 *
 * Lines come in a fixed order: directions in template order; within one, the
 * rows in order and, per row, the expected keys in the template's column order
 * (a key the template does not have goes last), `stored` before `reported`;
 * then the summary fields in template order; then the text blocks in the
 * template's reportBlocks order (again, an id the template does not have goes
 * last). `notChecked` lists, per enabled direction, every formula column with
 * a row that has no `stored` expected value, every summary field with none,
 * and every text block with no expected text.
 *
 * Throws an Error, before comparing anything, when the template or the case is
 * outside what this engine handles (`refuseUnsupported`).
 */
export function runReferenceCase(template: RecorderTemplate, referenceCase: ReferenceCase): ReferenceCaseRun {
  const enabled = refuseUnsupported(template, referenceCase);
  const columns = templateColumns(template);
  const worst: { current: WorstRelative | null } = { current: null };
  const lines: ComparisonLine[] = [];
  const notChecked: NotCheckedEntry[] = [];

  for (const direction of enabled) {
    const result = evaluateDirection(template, referenceCase.inputs, direction);
    const expected = referenceCase.expected[direction.id];
    lines.push(...compareDirection(template, columns, direction.id, expected, result, referenceCase.tolerance, worst));
    notChecked.push(...notCheckedOf(template, columns, direction.id, expected));
  }

  return {
    caseId: referenceCase.id,
    templateId: template.id,
    templateName: template.name,
    templateVersion: template.version,
    source: referenceCase.source,
    tolerance: { relative: referenceCase.tolerance.relative, absolute: referenceCase.tolerance.absolute },
    lines,
    notChecked,
    counts: { stored: countOf(lines, 'stored'), reported: countOf(lines, 'reported') },
    worstRelativeDifference: worst.current,
    passed: lines.every((line) => line.outcome === 'pass'),
  };
}

// -- Refusals ---------------------------------------------------------------------

/**
 * The enabled directions, in template order - or an Error naming why the
 * engine will not run this template or this case. Phase 78 handles templates
 * WITH directions, without per-record standards and without table blocks
 * (planner choice in docs/PHASE_78_STATUS.md); they are added when such a
 * template gets a Reference Case.
 */
function refuseUnsupported(template: RecorderTemplate, referenceCase: ReferenceCase): TemplateDirection[] {
  const templateName = `Template '${template.name}'`;
  const caseName = `Reference case '${referenceCase.id}'`;
  const directions = template.directions ?? [];
  if (directions.length === 0) {
    throw new Error(`${templateName} has no directions. A reference case runs only on a template with directions.`);
  }
  const recordStandards = template.recordStandards ?? [];
  if (recordStandards.length > 0) {
    throw new Error(
      `${templateName} declares per-record standards (recordStandards: ${recordStandards.map((s) => s.id).join(', ')}). ` +
        'A reference case cannot run on such a template yet.',
    );
  }
  const tableBlocks = (template.reportBlocks ?? []).filter((block) => block.kind === 'table');
  if (tableBlocks.length > 0) {
    throw new Error(
      `${templateName} has a report block of kind 'table' (${tableBlocks.map((b) => b.id).join(', ')}). ` +
        'A reference case cannot run on such a template yet.',
    );
  }

  const enabled = enabledDirections(template, referenceCase.inputs.recordInputs);
  if (enabled.length === 0) {
    const boxes = directions.map((direction) => `'${direction.enabledBy}' (${direction.label})`).join(', ');
    throw new Error(`${caseName} enables no direction: none of ${boxes} is ticked in its record inputs.`);
  }
  for (const direction of enabled) {
    const name = `'${direction.label}' (${direction.id})`;
    if (own(referenceCase.inputs.directions, direction.id) === undefined) {
      throw new Error(`${caseName} enables direction ${name} but has no inputs for it.`);
    }
    if (own(referenceCase.expected, direction.id) === undefined) {
      throw new Error(`${caseName} enables direction ${name} but has no expected values for it.`);
    }
  }
  const enabledIds = new Set(enabled.map((direction) => direction.id));
  for (const id of Object.keys(referenceCase.expected)) {
    if (!enabledIds.has(id)) {
      throw new Error(`${caseName} has expected values for direction '${id}', which the case does not enable.`);
    }
  }
  for (const direction of enabled) {
    const name = `'${direction.label}' (${direction.id})`;
    const rows = referenceCase.inputs.directions[direction.id].rows;
    const expectedRows = referenceCase.expected[direction.id].rows;
    if (rows.length === 0) {
      throw new Error(
        `${caseName}, direction ${name}: no input rows. Every enabled direction of a case must hold at least one row.`,
      );
    }
    if (expectedRows.length !== rows.length) {
      throw new Error(
        `${caseName}, direction ${name}: ${expectedRows.length} expected rows but ${rows.length} input rows; they must be the same rows.`,
      );
    }
    rows.forEach((row, index) => {
      if (isRowEmpty(template, row)) {
        throw new Error(
          `${caseName}, direction ${name}: input row ${index} is empty (no input column holds a value). Every row of a case must hold data.`,
        );
      }
    });
  }
  return enabled;
}

// -- Evaluation: Commit's sequence (calibrationRecordService.ts:503-553) ---------

function evaluateDirection(
  template: RecorderTemplate,
  inputs: ReferenceCase['inputs'],
  direction: TemplateDirection,
): MockupResult {
  const data = inputs.directions[direction.id];
  const uuc = effectiveDirectionUuc({ uucResolution: inputs.uucResolution, uucUnit: inputs.uucUnit }, data);
  const env = environmentToEnvMap(
    inputs.environment,
    data.reportUnit,
    uuc,
    { checkboxIds: recordCheckboxIds(template), values: inputs.recordInputs },
    {
      directionIds: directionIds(template),
      current: direction.id,
      inputs: { ids: directionInputIds(template), values: data.inputs },
    },
  );
  return evaluateMockup(template, data.rows, env, inputs.standards, {}, {
    DIR_NAME: direction.label,
    DIR_UNIT: data.reportUnit ?? null,
    UUC_UNIT: uuc.uucUnit,
    REMARK: normaliseRemark(data.remark ?? ''),
  });
}

// -- Comparison -------------------------------------------------------------------

/** Everything a line holds before its outcome. */
interface LineHead {
  direction: string;
  kind: ComparisonLine['kind'];
  row?: number;
  key: string;
  check: ComparisonLine['check'];
  expected: number | string;
  deviation?: string;
}

/** A text line's head: what it expects is the block's text. */
type TextHead = LineHead & { expected: string };

type Verdict = { outcome: 'pass' } | { outcome: 'fail'; defectClass: DefectClass; detail: string };

const PASS: Verdict = { outcome: 'pass' };

function fail(defectClass: DefectClass, detail: string): Verdict {
  return { outcome: 'fail', defectClass, detail };
}

/** A line with a fixed key order and no key holding undefined, so it is plain JSON. */
function lineOf(head: LineHead, actual: number | string | null, verdict: Verdict): ComparisonLine {
  return {
    direction: head.direction,
    kind: head.kind,
    ...(head.row !== undefined ? { row: head.row } : {}),
    key: head.key,
    check: head.check,
    expected: head.expected,
    actual,
    outcome: verdict.outcome,
    ...(verdict.outcome === 'fail' ? { defectClass: verdict.defectClass, detail: verdict.detail } : {}),
    ...(head.deviation !== undefined ? { deviation: head.deviation } : {}),
  };
}

function compareDirection(
  template: RecorderTemplate,
  columns: Map<string, RecordColumn>,
  direction: string,
  expected: ExpectedDirection,
  result: MockupResult,
  tolerance: Tolerance,
  worst: { current: WorstRelative | null },
): ComparisonLine[] {
  const lines: ComparisonLine[] = [];
  const columnKeys = [...columns.keys()];

  expected.rows.forEach((expectedRow, row) => {
    const cells = result.rows[row] ?? {};
    for (const key of inTemplateOrder(Object.keys(expectedRow), columnKeys)) {
      const value = expectedRow[key];
      const column = columns.get(key);
      // A key the template does not have is no cell of the template's, even
      // when the input row happens to carry it.
      const cell = column ? own(cells, key) : undefined;
      const where = column ? `row ${row} has no value for ${key}` : `the template has no column ${key}`;
      const base = { direction, kind: 'column' as const, row, key, ...withDeviation(value.deviation) };
      let storedFailed = false;
      if (value.stored !== undefined) {
        const line = storedLine({ ...base, check: 'stored', expected: value.stored }, cell, value, where, tolerance, worst);
        storedFailed = line.outcome === 'fail';
        lines.push(line);
      }
      if (value.reported !== undefined) {
        lines.push(reportedLine({ ...base, check: 'reported', expected: value.reported }, column, cell, storedFailed));
      }
    }
  });

  const summaryIds = template.summaryFields.map((field) => field.id);
  for (const key of inTemplateOrder(Object.keys(expected.summary), summaryIds)) {
    const value = expected.summary[key];
    if (value.stored === undefined) continue;
    const known = summaryIds.includes(key);
    const cell = known ? own(result.summary, key) : undefined;
    const where = known ? `the summary field ${key} has no result` : `the template has no summary field ${key}`;
    const head: LineHead = {
      direction,
      kind: 'summary',
      key,
      check: 'stored',
      expected: value.stored,
      ...withDeviation(value.deviation),
    };
    lines.push(storedLine(head, cell, value, where, tolerance, worst));
  }

  const calculationFailed = lines.some((line) => line.defectClass === 'calculation');
  const textIds = (template.reportBlocks ?? []).filter((block) => block.kind === 'text').map((block) => block.id);
  for (const key of inTemplateOrder(Object.keys(expected.texts), textIds)) {
    const value = expected.texts[key];
    const known = textIds.includes(key);
    const filled = known ? own(result.texts ?? {}, key) : undefined;
    const where = known ? `the app gave no text for block ${key}` : `the template has no text block ${key}`;
    const head: TextHead = {
      direction,
      kind: 'text',
      key,
      check: 'reported',
      expected: value.text,
      ...withDeviation(value.deviation),
    };
    lines.push(textLine(head, filled, where, calculationFailed));
  }
  return lines;
}

/** A stored line (a column cell or a summary field). A failed one is always 'calculation'. */
function storedLine(
  head: LineHead,
  cell: MockupCellResult | undefined,
  expected: ExpectedStored,
  where: string,
  tolerance: Tolerance,
  worst: { current: WorstRelative | null },
): ComparisonLine {
  const want = show(head.expected);
  if (!cell) return lineOf(head, null, fail('calculation', `No value from the app: ${where}. Expected ${want}.`));
  if (cell.error) {
    return lineOf(
      head,
      null,
      fail('calculation', `No value from the app: ${cell.error.kind}, "${cell.error.message}". Expected ${want}.`),
    );
  }
  const value = cell.value;
  const actual = heldValue(value);
  if (typeof head.expected === 'string') {
    return value === head.expected
      ? lineOf(head, actual, PASS)
      : lineOf(head, actual, fail('calculation', `The app gave ${show(value)}, expected ${want}.`));
  }
  if (typeof value !== 'number') {
    return lineOf(head, actual, fail('calculation', `The app gave ${show(value)}, which is not a number. Expected ${want}.`));
  }
  if (expected.exact) {
    return value === head.expected
      ? lineOf(head, actual, PASS)
      : lineOf(head, actual, fail('calculation', `The app gave ${show(value)}, expected exactly ${want} (===, no tolerance).`));
  }
  const compared = compareWithTolerance(value, head.expected, tolerance);
  noteRelative(worst, compared.relative, head);
  return compared.pass
    ? lineOf(head, actual, PASS)
    : lineOf(
        head,
        actual,
        fail(
          'calculation',
          `The app gave ${show(value)}, expected ${want}: the difference ${show(compared.difference)} is more than ` +
            `the absolute tolerance ${show(tolerance.absolute)} and more than ${show(tolerance.relative)} x |expected|.`,
        ),
      );
}

/**
 * A printed column text: formatColumnValueForDisplay of the cell's value with
 * the template's column, compared as an exact string. 'calculation' when the
 * same cell has an error or its own stored line failed (the text is wrong
 * because the number is wrong), otherwise 'reported-text'.
 */
function reportedLine(
  head: LineHead,
  column: RecordColumn | undefined,
  cell: MockupCellResult | undefined,
  storedFailed: boolean,
): ComparisonLine {
  const want = show(head.expected);
  const defectClass: DefectClass = cell?.error || storedFailed ? 'calculation' : 'reported-text';
  if (!column) {
    return lineOf(head, null, fail(defectClass, `Nothing is printed: the template has no column ${head.key}. Expected ${want}.`));
  }
  if (cell?.error) {
    return lineOf(
      head,
      null,
      fail(defectClass, `Nothing is printed: the cell has ${cell.error.kind}, "${cell.error.message}". Expected ${want}.`),
    );
  }
  if (typeof cell?.value === 'boolean') {
    return lineOf(
      head,
      null,
      fail(defectClass, `The cell holds the boolean ${show(cell.value)}, which has no printed text here. Expected ${want}.`),
    );
  }
  const printed = formatColumnValueForDisplay(cell?.value, column);
  if (printed === head.expected) return lineOf(head, printed, PASS);
  const because = storedFailed ? ' Its stored value failed too.' : '';
  return lineOf(head, printed, fail(defectClass, `Printed ${show(printed)}, expected ${want}.${because}`));
}

/** A report text block: its filled text, exact, and nothing unresolved. Always 'reported-text'. */
function textLine(
  head: TextHead,
  filled: InterpolationResult | undefined,
  where: string,
  calculationFailed: boolean,
): ComparisonLine {
  const want = show(head.expected);
  const tail = calculationFailed ? ' May follow from the calculation failures in this direction.' : '';
  if (!filled) return lineOf(head, null, fail('reported-text', `No text from the app: ${where}. Expected ${want}.${tail}`));
  if (filled.text === head.expected && filled.unresolved.length === 0) return lineOf(head, filled.text, PASS);
  const reasons: string[] = [];
  if (filled.unresolved.length > 0) {
    reasons.push(`Unresolved: ${filled.unresolved.map((expression) => `{${expression}}`).join(', ')}.`);
  }
  if (filled.text !== head.expected) {
    reasons.push(
      `Printed ${show(filled.text)}, expected ${want} (first difference at index ${firstDifference(filled.text, head.expected)}).`,
    );
  }
  return lineOf(head, filled.text, fail('reported-text', `${reasons.join(' ')}${tail}`));
}

/**
 * THE tolerance test (D5, first rule; phase49iForceTemplate.test.ts:136-137):
 * a stored number passes when |app - expected| <= absolute, or
 * <= relative x |expected|. Also gives |app - expected| / |expected|, the
 * relative difference a run reports as its worst; null when the expected
 * value is 0, where it is not defined (such a value is judged by `absolute`).
 * The only arithmetic on a compared value in this file.
 */
function compareWithTolerance(
  app: number,
  expected: number,
  tolerance: Tolerance,
): { pass: boolean; difference: number; relative: number | null } {
  const difference = Math.abs(app - expected);
  const pass = difference <= tolerance.absolute || difference <= tolerance.relative * Math.abs(expected);
  return { pass, difference, relative: expected === 0 ? null : difference / Math.abs(expected) };
}

/** Keeps the largest relative difference seen; the first one wins a tie. */
function noteRelative(worst: { current: WorstRelative | null }, relative: number | null, head: LineHead): void {
  if (relative === null || !Number.isFinite(relative)) return;
  if (worst.current !== null && !(relative > worst.current.value)) return;
  worst.current = {
    value: relative,
    direction: head.direction,
    ...(head.row !== undefined ? { row: head.row } : {}),
    key: head.key,
  };
}

// -- Not checked --------------------------------------------------------------------

function notCheckedOf(
  template: RecorderTemplate,
  columns: Map<string, RecordColumn>,
  direction: string,
  expected: ExpectedDirection,
): NotCheckedEntry[] {
  const entries: NotCheckedEntry[] = [];
  for (const [key, column] of columns) {
    if (column.type !== 'formula' || !column.expression) continue;
    const rows: number[] = [];
    expected.rows.forEach((expectedRow, row) => {
      if (own(expectedRow, key)?.stored === undefined) rows.push(row);
    });
    if (rows.length > 0) entries.push({ direction, kind: 'column', key, rows });
  }
  for (const field of template.summaryFields) {
    if (own(expected.summary, field.id)?.stored === undefined) entries.push({ direction, kind: 'summary', key: field.id });
  }
  for (const block of template.reportBlocks ?? []) {
    if (block.kind === 'text' && own(expected.texts, block.id) === undefined) {
      entries.push({ direction, kind: 'text', key: block.id });
    }
  }
  return entries;
}

// -- Small helpers ------------------------------------------------------------------

/** The template's section columns, in template order, keyed `${sectionId}_${columnId}` as a row is. */
function templateColumns(template: RecorderTemplate): Map<string, RecordColumn> {
  const columns = new Map<string, RecordColumn>();
  for (const section of template.sections) {
    for (const column of section.columns) columns.set(`${section.id}_${column.id}`, column);
  }
  return columns;
}

/** `present`, the template's keys first in the template's order, then the others in their own order. */
function inTemplateOrder(present: string[], templateOrder: string[]): string[] {
  const presentSet = new Set(present);
  const templateSet = new Set(templateOrder);
  return [...templateOrder.filter((key) => presentSet.has(key)), ...present.filter((key) => !templateSet.has(key))];
}

/** A record's own entry, never one inherited from Object.prototype. */
function own<T>(record: Record<string, T>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

function withDeviation(deviation: string | undefined): { deviation?: string } {
  return deviation !== undefined ? { deviation } : {};
}

/**
 * What a line can hold as `actual`: a number or a text as the app gave it;
 * null for a boolean, which `actual` cannot hold - that line always fails,
 * and its detail names the boolean.
 */
function heldValue(value: MockupCellResult['value']): number | string | null {
  return typeof value === 'number' || typeof value === 'string' ? value : null;
}

/** A value as a detail names it: a text in double quotes, anything else with String() - in full, never rounded. */
function show(value: unknown): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (value === null || value === undefined) return 'no value';
  return String(value);
}

/** The index of the first character where two texts differ (the shorter one's length when one starts the other). */
function firstDifference(a: string, b: string): number {
  let index = 0;
  while (index < a.length && index < b.length && a[index] === b[index]) index++;
  return index;
}

function countOf(lines: ComparisonLine[], check: ComparisonLine['check']): { pass: number; fail: number } {
  const mine = lines.filter((line) => line.check === check);
  return {
    pass: mine.filter((line) => line.outcome === 'pass').length,
    fail: mine.filter((line) => line.outcome === 'fail').length,
  };
}
