/**
 * recorderTemplateValidation.ts
 *
 * The "verifier" surface for RecorderTemplate authoring (Task 3's Verify
 * button) and the hard gate `recorderTemplateService.publishTemplate` runs
 * before freezing a version.
 *
 * This does NOT reimplement any part of the expression language — it only
 * adapts a RecorderTemplate's structured fields (sections/columns/
 * customFunctions/summaryFields) into calls against the Phase 3 interpreter's
 * public API (src/modules/recorder/formula/index.ts). All parsing, name
 * resolution, arity checking, cycle detection, and context rules live there.
 *
 * Pure logic, no Firestore — so it is independently unit-testable and callable
 * from the browser before any data exists.
 */

import type { CustomFunction, RecordColumn, RecordSection, RecorderTemplate } from '../types';
import {
  isColumnAggregate,
  parseExpression,
  validateColumnFormulas,
  validateCustomFunctions,
  validateExpression,
  walk,
  type ColumnFormula,
  type ExpressionNode,
  type TemplateShape,
  type ValidationIssue,
} from '../modules/recorder/formula';
import { TEXT_PLACEHOLDER_NAMES } from '../modules/recorder/formula/textFunctions';
import { isRecordStandardName } from '../modules/recorder/formula/evaluator';

/**
 * Reserved by the formula language (ADR-009, ADR-010, ADR-013, Phase 49B,
 * Phase 49D, Phase 49F); an author may not reuse them. `UUC` because a section
 * `UUC` with a column `RES` would otherwise be named `UUC_RES`, the same as the
 * Job item's resolution. `REC` for the same reason: section `REC` + column
 * `REV` would collide with the record-input checkbox `REC_REV`. `DIR` because
 * `DIR_` is the prefix of the direction variables (`DIR_IS_<id>`, and
 * `DIR_IN_<id>` since Phase 49G2).
 */
export const RESERVED_SECTION_IDS = ['ENV', 'SUMMARY', 'STD', 'UUC', 'REC', 'DIR'] as const;

/** Shared by section ids, column ids, and summary field ids (domain model §2). */
import { extractPlaceholders } from './reportBlockText';

const ID_PATTERN = /^[A-Z][A-Z0-9]*$/;

function idIssue(kind: string, id: string): ValidationIssue {
  return { message: `${kind} id '${id}' must be uppercase letters/digits, starting with a letter (e.g. 'CAL', 'R1').` };
}

/** `def name(params): return expression` — the source shape Phase 3's parser expects. */
export function customFunctionToSource(fn: CustomFunction): string {
  return `def ${fn.name}(${fn.params.join(', ')}):\n    return ${fn.expression}`;
}

function formulaColumnName(section: RecordSection, column: RecordColumn): string {
  return `${section.id}_${column.id}`;
}

/**
 * Structural checks that don't need the interpreter at all: reserved ids,
 * id shape, and duplicate ids. Runs before anything is handed to Phase 3.
 */
function validateStructure(template: RecorderTemplate): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const seenSectionIds = new Set<string>();

  for (const section of template.sections) {
    if ((RESERVED_SECTION_IDS as readonly string[]).includes(section.id)) {
      issues.push({
        message: `Section id '${section.id}' is reserved by the formula language and cannot be used for an author-defined section.`,
      });
      continue;
    }
    if (!ID_PATTERN.test(section.id)) {
      issues.push(idIssue('Section', section.id));
    }
    if (seenSectionIds.has(section.id)) {
      issues.push({ message: `Section id '${section.id}' is used more than once.` });
    }
    seenSectionIds.add(section.id);

    const seenColumnIds = new Set<string>();
    for (const column of section.columns) {
      if (!ID_PATTERN.test(column.id)) {
        issues.push(idIssue(`Column (in section '${section.id}')`, column.id));
      }
      if (seenColumnIds.has(column.id)) {
        issues.push({ message: `Column id '${column.id}' is used more than once in section '${section.id}'.` });
      }
      seenColumnIds.add(column.id);

      if (column.type === 'formula' && !column.expression?.trim()) {
        issues.push({ message: `Formula column '${formulaColumnName(section, column)}' has no expression.` });
      }
      if (column.type === 'selection' && (!column.choices || column.choices.length === 0)) {
        issues.push({ message: `Selection column '${formulaColumnName(section, column)}' has no choices.` });
      }
      // Phase 15 Task 1 (superseded): a 'selectable' unit with fewer than 2
      // allowed units gives the technician nothing to pick — either 0 (they
      // pick from an empty list) or 1 (the choice is a foregone conclusion,
      // which is what 'fixed' mode is for).
      if (column.unitMode === 'selectable' && (!column.unitChoices || column.unitChoices.length < 2)) {
        issues.push({
          message: `Column '${formulaColumnName(section, column)}' has selectable units but fewer than 2 allowed units — add at least 2, or switch to Fixed.`,
        });
      }
      if (column.unitMode === 'sameAs' && !column.unitSourceColumn) {
        issues.push({
          message: `Column '${formulaColumnName(section, column)}' inherits its unit from another column but none is selected — pick one, or change its Unit mode.`,
        });
      }
    }
  }

  const seenSummaryIds = new Set<string>();
  for (const field of template.summaryFields) {
    if (!ID_PATTERN.test(field.id)) {
      issues.push(idIssue('Summary field', field.id));
    }
    if (seenSummaryIds.has(field.id)) {
      issues.push({ message: `Summary field id '${field.id}' is used more than once.` });
    }
    seenSummaryIds.add(field.id);
    if (!field.expression?.trim()) {
      issues.push({ message: `Summary field 'SUMMARY_${field.id}' has no expression.` });
    }
  }

  if (template.roundCount < 1) {
    issues.push({ message: 'roundCount must be at least 1.' });
  }

  // Phase 49B: STD_* resolves from ONE standard column (findStandardColumnKey
  // takes the first). A second one would be silently ignored for STD_*, so it
  // is refused here, counted across every section.
  const standardColumns = template.sections.flatMap((section) =>
    section.columns.filter((column) => column.type === 'standard').map((column) => `${section.id}.${column.id}`),
  );
  if (standardColumns.length > 1) {
    const listed = `${standardColumns.slice(0, -1).join(', ')} and ${standardColumns[standardColumns.length - 1]}`;
    issues.push({
      message: `Only one 'standard' column is allowed per template; found ${listed}.`,
    });
  }

  issues.push(...validateUnitReferences(template));
  issues.push(...validateRecordInputs(template));
  issues.push(...validateEnvironmentRounds(template));
  issues.push(...validateDirections(template));
  issues.push(...validateDirectionInputs(template));
  issues.push(...validateRecordStandards(template));
  issues.push(...validateDirectionInputTable(template));

  return issues;
}

/**
 * Phase 88C2 — the optional table that lays out some direction inputs. Only
 * checked when present: at least one column and one row, no blank heading or
 * row label, every row has one id per column, every id names a direction
 * input of this template, and no id is placed twice.
 */
function validateDirectionInputTable(template: RecorderTemplate): ValidationIssue[] {
  const table = template.directionInputTable;
  if (table === undefined) return [];
  const issues: ValidationIssue[] = [];
  const columns = table.columns ?? [];
  const rows = table.rows ?? [];
  if (columns.length === 0) {
    issues.push({ message: 'Direction input table has no columns.' });
  }
  if (rows.length === 0) {
    issues.push({ message: 'Direction input table has no rows.' });
  }
  columns.forEach((heading, i) => {
    if (typeof heading !== 'string' || heading.trim() === '') {
      issues.push({ message: `Direction input table column ${i + 1} has no heading.` });
    }
  });
  const known = new Set(directionInputIds(template));
  const placed = new Set<string>();
  rows.forEach((row, i) => {
    const rowName = row.label?.trim() ? `'${row.label.trim()}'` : `${i + 1}`;
    if (!row.label?.trim()) {
      issues.push({ message: `Direction input table row ${i + 1} has no label.` });
    }
    const ids = row.inputIds ?? [];
    if (ids.length !== columns.length) {
      issues.push({
        message: `Direction input table row ${rowName} has ${ids.length} input(s) but the table has ${columns.length} column(s).`,
      });
    }
    for (const id of ids) {
      if (!known.has(id)) {
        issues.push({ message: `Direction input table row ${rowName}: '${id}' is not a direction input.` });
      }
      if (placed.has(id)) {
        issues.push({ message: `Direction input table: '${id}' is placed more than once.` });
      }
      placed.add(id);
    }
  });
  return issues;
}

/**
 * Phase 67A — the template's per-record standards. Ids share ID_PATTERN and
 * must be unique (each keys the record's pick and its frozen snapshot), every
 * entry needs a label the technician can read, and at least one Equipment
 * Control category, or its picker would list nothing.
 */
function validateRecordStandards(template: RecorderTemplate): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const seen = new Set<string>();
  for (const entry of template.recordStandards ?? []) {
    if (!ID_PATTERN.test(entry.id)) {
      issues.push(idIssue('Record standard', entry.id));
    }
    if (seen.has(entry.id)) {
      issues.push({ message: `Record standard id '${entry.id}' is used more than once.` });
    }
    seen.add(entry.id);
    if (!entry.label?.trim()) {
      issues.push({ message: `Record standard '${entry.id}' has no label.` });
    }
    if (!(entry.categories ?? []).some((code) => typeof code === 'string' && code.trim() !== '')) {
      issues.push({ message: `Record standard '${entry.id}' has no Equipment Control category.` });
    }
  }
  return issues;
}

/**
 * Phase 49F — the template's directions. Ids share ID_PATTERN and must be
 * unique (each becomes `DIR_IS_<id>`), every direction needs a label the
 * technician can read, and each is turned on by one of this template's
 * CHECKBOX record inputs. A stale id there would make the direction silently
 * never used, so it is refused here rather than discovered at commit.
 */
function validateDirections(template: RecorderTemplate): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const checkboxIds = new Set(recordCheckboxIds(template));
  const seen = new Set<string>();
  for (const direction of template.directions ?? []) {
    if (!ID_PATTERN.test(direction.id)) {
      issues.push(idIssue('Direction', direction.id));
    }
    if (seen.has(direction.id)) {
      issues.push({ message: `Direction id '${direction.id}' is used more than once.` });
    }
    seen.add(direction.id);
    if (!direction.label?.trim()) {
      issues.push({ message: `Direction '${direction.id}' has no label.` });
    }
    if (!direction.enabledBy) {
      issues.push({ message: `Direction '${direction.id}' needs the checkbox record input that turns it on.` });
    } else if (!checkboxIds.has(direction.enabledBy)) {
      issues.push({ message: `Direction '${direction.id}': '${direction.enabledBy}' is not a checkbox record input.` });
    }
  }
  return issues;
}

/** Phase 49F: the template's direction ids, in template order — what `DIR_IS_<id>` may name. */
export function directionIds(template: Pick<RecorderTemplate, 'directions'>): string[] {
  return (template.directions ?? []).map((direction) => direction.id);
}

/**
 * Phase 49G2 — the values typed once per direction (e.g. the residual zero
 * after each run). Ids share ID_PATTERN and must be unique (each becomes
 * `DIR_IN_<id>`), and each needs a label: commit names a blank box by it. The
 * list is shown in every direction, so without a direction it could never be
 * filled in — one issue for the whole list, not one per input.
 */
function validateDirectionInputs(template: RecorderTemplate): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const inputs = template.directionInputs ?? [];
  const seen = new Set<string>();
  for (const input of inputs) {
    if (!ID_PATTERN.test(input.id)) {
      issues.push(idIssue('Direction input', input.id));
    }
    if (seen.has(input.id)) {
      issues.push({ message: `Direction input id '${input.id}' is used more than once.` });
    }
    seen.add(input.id);
    if (!input.label?.trim()) {
      issues.push({ message: `Direction input '${input.id}' has no label.` });
    }
  }
  if (inputs.length > 0 && (template.directions ?? []).length === 0) {
    issues.push({ message: 'Direction inputs need at least one direction.' });
  }
  return issues;
}

/** Phase 49G2: the template's direction input ids, in template order — what `DIR_IN_<id>` may name. */
export function directionInputIds(template: Pick<RecorderTemplate, 'directionInputs'>): string[] {
  return (template.directionInputs ?? []).map((input) => input.id);
}

// ── Phase 49G: summary fields a column formula may read ─────────────────────

type SummaryTemplate = Pick<RecorderTemplate, 'sections' | 'summaryFields'>;

/**
 * Record-scoped names a row-visible summary field may read. Each is one value
 * for the whole evaluation (one direction), known before any row is computed.
 * `DIR_IS_` rather than `DIR_`, exactly as the evaluator intercepts it.
 * Phase 49G2: `DIR_IN_` too — one typed value per direction, from the same map.
 */
const RECORD_SCOPED_PREFIXES = ['ENV_', 'REPORT_', 'UUC_', 'REC_', 'DIR_IS_', 'DIR_IN_'];

interface SummaryRowAnalysis {
  /** Row-visible field ids, in template order. */
  ids: string[];
  /** Why each other field is not row-visible, phrased to follow `SUMMARY_<id>`. */
  reasons: Record<string, string>;
}

/**
 * The one analysis behind `rowVisibleSummaryIds` and `rowSummaryReasons`.
 *
 * A field is row-visible when it reads only typed data: every `col_*` names an
 * input (non-formula) column of a section, every `SUMMARY_` it reads is itself
 * row-visible, and every other name is record-scoped (`ENV_`, `REPORT_`,
 * `UUC_`, `REC_`, `DIR_IS_`, `DIR_IN_`). Custom functions are allowed: a body sees only
 * its parameters, and the arguments are walked here like any expression.
 *
 * The set is built as a LEAST fixpoint: it starts empty, and a field joins only
 * once every field it reads has already joined. A field on a loop of summary
 * fields therefore never joins (the other member would have to join first), and
 * the loop below ends because the set only grows and has at most one entry per
 * field. By construction nothing in the set depends, through any chain, on a
 * formula column — so no column formula can read a value built from itself.
 */
function analyseSummaryRowVisibility(template: SummaryTemplate): SummaryRowAnalysis {
  const inputColumns = new Set<string>();
  const formulaColumns = new Set<string>();
  for (const section of template.sections) {
    for (const column of section.columns) {
      const key = formulaColumnName(section, column);
      if (column.type === 'formula') formulaColumns.add(key);
      else inputColumns.add(key);
    }
  }
  const fieldIds = new Set(template.summaryFields.map((field) => field.id));

  const reasons: Record<string, string> = {};
  const summaryDeps = new Map<string, string[]>();
  for (const field of template.summaryFields) {
    // A duplicate id is a Verify error of its own; the first definition wins here.
    if (reasons[field.id] !== undefined || summaryDeps.has(field.id)) continue;
    let ast: ExpressionNode;
    try {
      ast = parseExpression(field.expression ?? '');
    } catch {
      reasons[field.id] = 'has a formula error';
      continue;
    }

    // Typed through `as` so the assignments inside `walk`'s callback are not
    // narrowed away: TypeScript would otherwise treat it as always null below.
    let blocker = null as string | null;
    const deps: string[] = [];
    const aggregateArguments = new Set<ExpressionNode>();
    walk(ast, (node) => {
      if (blocker) return;
      if (node.type === 'Call' && isColumnAggregate(node.callee)) {
        const arg = node.args.length === 1 ? node.args[0] : null;
        if (!arg || arg.type !== 'Identifier') {
          blocker = `has a ${node.callee} that does not name one plain column`;
          return;
        }
        aggregateArguments.add(arg);
        if (formulaColumns.has(arg.name)) blocker = `reads formula column ${arg.name}`;
        else if (!inputColumns.has(arg.name)) blocker = `reads '${arg.name}', which is not a column of this template`;
        return;
      }
      if (node.type !== 'Identifier' || aggregateArguments.has(node)) return;
      const { name } = node;
      if (name.startsWith('SUMMARY_')) {
        const depId = name.slice('SUMMARY_'.length);
        if (fieldIds.has(depId)) deps.push(depId);
        else blocker = `reads ${name}, which is not a summary field of this template`;
        return;
      }
      if (RECORD_SCOPED_PREFIXES.some((prefix) => name.startsWith(prefix))) return;
      // Phase 67B: RSTD_<ID>_K<n> is one value per record too — the two-underscore
      // rule, as the evaluator intercepts it, never a bare 'RSTD_' prefix.
      if (isRecordStandardName(name)) return;
      blocker = formulaColumns.has(name)
        ? `reads formula column ${name}`
        : `reads '${name}', which is not a typed column or a record value`;
    });

    if (blocker) reasons[field.id] = blocker;
    else summaryDeps.set(field.id, deps);
  }

  const visible = new Set<string>();
  let grew = true;
  while (grew) {
    grew = false;
    for (const [id, deps] of summaryDeps) {
      if (visible.has(id)) continue;
      if (deps.every((dep) => visible.has(dep))) {
        visible.add(id);
        grew = true;
      }
    }
  }

  // Every field left out without a reason of its own is blocked by a field it
  // reads — on a loop of summary fields, or reading one that is not row-visible.
  for (const [id, deps] of summaryDeps) {
    if (visible.has(id)) continue;
    const onLoop = reachesItself(id, summaryDeps);
    const dep = deps.find((d) => !visible.has(d));
    reasons[id] = onLoop
      ? 'is part of a loop of summary fields that read each other'
      : `reads SUMMARY_${dep}, which is not built only from typed columns`;
  }

  return {
    ids: template.summaryFields.map((field) => field.id).filter((id, i, all) => visible.has(id) && all.indexOf(id) === i),
    reasons,
  };
}

/** True when `start` can reach itself by following `deps`. Visits each id once, so it always ends. */
function reachesItself(start: string, deps: Map<string, string[]>): boolean {
  const seen = new Set<string>();
  const stack = [...(deps.get(start) ?? [])];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (id === start) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...(deps.get(id) ?? []));
  }
  return false;
}

/**
 * Phase 49G — the summary fields a COLUMN formula may read: those built only
 * from typed data (see `analyseSummaryRowVisibility`). Ids without the
 * `SUMMARY_` prefix, in template order. ADR-010 as amended by Phase 49G.
 */
export function rowVisibleSummaryIds(template: SummaryTemplate): string[] {
  return analyseSummaryRowVisibility(template).ids;
}

/**
 * Phase 49G — for each summary field that is NOT row-visible, why not, phrased
 * to follow its name: `SUMMARY_X reads formula column S_Q1`. Feeds the Verify
 * message for a column formula that reads such a field.
 */
export function rowSummaryReasons(template: SummaryTemplate): Record<string, string> {
  return analyseSummaryRowVisibility(template).reasons;
}

/**
 * Phase 49G — the row-visible fields some section formula column reads,
 * directly or through another summary field. These are evaluated BEFORE the
 * rows (over the rows that hold data) by `evaluateMockup` and `traceRecord`.
 * Every other summary field is evaluated after the rows, exactly as before.
 * Ids in template order; empty for every template written before 49G.
 */
export function preRowSummaryIds(template: SummaryTemplate): string[] {
  const visible = rowVisibleSummaryIds(template);
  if (visible.length === 0) return [];
  const visibleSet = new Set(visible);

  const depsOf = new Map<string, string[]>();
  for (const field of template.summaryFields) {
    if (visibleSet.has(field.id) && !depsOf.has(field.id)) depsOf.set(field.id, summaryNamesIn(field.expression));
  }

  const needed = new Set<string>();
  const stack: string[] = [];
  for (const section of template.sections) {
    for (const column of section.columns) {
      if (column.type !== 'formula' || !column.expression) continue;
      for (const id of summaryNamesIn(column.expression)) if (visibleSet.has(id)) stack.push(id);
    }
  }
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (needed.has(id)) continue;
    needed.add(id);
    // A row-visible field reads only row-visible fields, so this stays inside the set.
    stack.push(...(depsOf.get(id) ?? []).filter((dep) => visibleSet.has(dep)));
  }
  return visible.filter((id) => needed.has(id));
}

/** The `SUMMARY_` ids an expression names (no prefix); none when it does not parse. */
function summaryNamesIn(expression: string | undefined): string[] {
  const ids: string[] = [];
  try {
    walk(parseExpression(expression ?? ''), (node) => {
      if (node.type === 'Identifier' && node.name.startsWith('SUMMARY_')) ids.push(node.name.slice('SUMMARY_'.length));
    });
  } catch {
    // A formula error is reported by Verify; it reads nothing here.
  }
  return ids;
}

/**
 * Phase 49E — "needed only when ticked" may name only this template's checkbox
 * record inputs. A stale id (the input was deleted, renamed or made a text
 * field) would otherwise make the round silently never required. Only rounds
 * 1..roundCount are checked; entries beyond it are kept but unused.
 */
function validateEnvironmentRounds(template: RecorderTemplate): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const checkboxIds = new Set(recordCheckboxIds(template));
  const settings = template.environmentRounds ?? [];
  for (let i = 0; i < Math.min(settings.length, template.roundCount); i++) {
    for (const id of settings[i]?.requiredWhen ?? []) {
      if (!checkboxIds.has(id)) {
        issues.push({ message: `Round ${i + 1}: '${id}' is not a checkbox record input.` });
      }
    }
  }
  return issues;
}

/**
 * Phase 49D — the template's record-level inputs. Ids share ID_PATTERN and must
 * be unique (a checkbox id becomes `REC_<id>`), every field needs a label the
 * technician can read, and "must be ticked" only means something on a checkbox.
 */
function validateRecordInputs(template: RecorderTemplate): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const seen = new Set<string>();
  for (const field of template.recordInputs ?? []) {
    if (!ID_PATTERN.test(field.id)) {
      issues.push(idIssue('Record input', field.id));
    }
    if (seen.has(field.id)) {
      issues.push({ message: `Record input id '${field.id}' is used more than once.` });
    }
    seen.add(field.id);
    if (!field.label?.trim()) {
      issues.push({ message: `Record input '${field.id}' has no label.` });
    }
    if (field.mustBeTicked && field.type !== 'checkbox') {
      issues.push({
        message: `Record input '${field.id}' is a ${field.type} field; only a checkbox can be marked "must be ticked to commit".`,
      });
    }
  }
  return issues;
}

/** Phase 49D: the ids of the template's checkbox record inputs — what `REC_<id>` may name. */
export function recordCheckboxIds(template: Pick<RecorderTemplate, 'recordInputs'>): string[] {
  return (template.recordInputs ?? []).filter((field) => field.type === 'checkbox').map((field) => field.id);
}

/**
 * Phase 88A: the ids of the template's number record inputs, in template
 * order — also `REC_<id>` (the number typed). A checkbox-only list stays
 * `recordCheckboxIds`, which "needed only when ticked" and a direction's
 * `enabledBy` keep using, so a number id there is still an error.
 */
export function recordNumberInputIds(template: Pick<RecorderTemplate, 'recordInputs'>): string[] {
  return (template.recordInputs ?? []).filter((field) => field.type === 'number').map((field) => field.id);
}

/** Phase 88A: every id `REC_<id>` may name in a formula — checkboxes and number inputs, in template order. */
function recordFormulaInputIds(template: Pick<RecorderTemplate, 'recordInputs'>): string[] {
  return (template.recordInputs ?? [])
    .filter((field) => field.type === 'checkbox' || field.type === 'number')
    .map((field) => field.id);
}

/**
 * `sameAs` unit references, checked across the whole template rather than one
 * column at a time: a reference must name a column that EXISTS, and the
 * reference graph must be acyclic.
 *
 * `resolveColumnUnitMap` already degrades safely (a dangling or cyclic
 * reference renders no unit rather than crashing), so these are reported as
 * author errors HERE — at Verify, where they can be fixed — instead of
 * silently showing a header with a missing unit forever.
 */
function validateUnitReferences(template: RecorderTemplate): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const keyOf = new Map<string, { section: RecordSection; column: RecordColumn }>();
  for (const section of template.sections) {
    for (const column of section.columns) {
      keyOf.set(formulaColumnName(section, column), { section, column });
    }
  }

  for (const [key, { column }] of keyOf) {
    if (column.unitMode !== 'sameAs' || !column.unitSourceColumn) continue;

    if (!keyOf.has(column.unitSourceColumn)) {
      issues.push({
        message: `Column '${key}' inherits its unit from '${column.unitSourceColumn}', which is not a column in this template.`,
      });
      continue;
    }

    // Walk the chain from this column; a key seen twice is a cycle.
    const seen = new Set<string>([key]);
    let cursor: string | undefined = column.unitSourceColumn;
    while (cursor) {
      if (seen.has(cursor)) {
        issues.push({
          message: `Column '${key}' has a circular unit reference (${[...seen, cursor].join(' → ')}) — one column in the loop must define its own unit.`,
        });
        break;
      }
      seen.add(cursor);
      const next: RecordColumn | undefined = keyOf.get(cursor)?.column;
      cursor = next?.unitMode === 'sameAs' ? next.unitSourceColumn : undefined;
    }
  }

  return issues;
}

function buildTemplateShape(template: RecorderTemplate): TemplateShape {
  const columns: string[] = [];
  for (const section of template.sections) {
    for (const column of section.columns) {
      columns.push(formulaColumnName(section, column));
    }
  }
  return {
    columns,
    roundCount: template.roundCount,
    summaryFieldIds: template.summaryFields.map((f) => f.id),
    customFunctions: template.customFunctions.map((fn) => ({ name: fn.name, params: fn.params })),
    // Phase 88A: number inputs are REC_<id> too; without any, this is recordCheckboxIds exactly.
    recordCheckboxIds: recordFormulaInputIds(template),
    directionIds: directionIds(template),
    directionInputIds: directionInputIds(template),
    // Phase 67B: a template without recordStandards gets no key, so its shape is unchanged.
    ...((template.recordStandards ?? []).length > 0
      ? { recordStandardIds: (template.recordStandards ?? []).map((entry) => entry.id) }
      : {}),
    rowSummaryIds: rowVisibleSummaryIds(template),
    rowSummaryReasons: rowSummaryReasons(template),
  };
}

/**
 * Runs the full verifier over a template: structural checks, then every
 * custom function, every formula column (with cycle detection), and every
 * summary field, via the Phase 3 validator. Returns every issue found —
 * an empty array means the template is publishable.
 */
export function verifyTemplate(template: RecorderTemplate): ValidationIssue[] {
  const issues = validateStructure(template);

  // Structural problems (bad ids, reserved names) make the rest of validation
  // unreliable — e.g. a formula column can't be resolved by a malformed id.
  if (issues.length > 0) return issues;

  const shape = buildTemplateShape(template);

  const functionResult = validateCustomFunctions(
    template.customFunctions.map(customFunctionToSource),
    {
      columns: shape.columns,
      roundCount: shape.roundCount,
      summaryFieldIds: shape.summaryFieldIds,
      recordCheckboxIds: shape.recordCheckboxIds,
      directionIds: shape.directionIds,
      directionInputIds: shape.directionInputIds,
      recordStandardIds: shape.recordStandardIds,
    },
  );
  issues.push(...functionResult.issues);

  const columnFormulas: ColumnFormula[] = [];
  for (const section of template.sections) {
    for (const column of section.columns) {
      if (column.type === 'formula' && column.expression) {
        columnFormulas.push({ column: formulaColumnName(section, column), source: column.expression });
      }
    }
  }
  const columnResult = validateColumnFormulas(columnFormulas, shape);
  issues.push(...columnResult.issues);

  for (const field of template.summaryFields) {
    const result = validateExpression(field.expression, { context: 'summary', template: shape });
    issues.push(
      ...result.issues.map((issue) => ({ ...issue, message: `SUMMARY_${field.id}: ${issue.message}` })),
    );
  }

  issues.push(...verifySummaryWarnings(template, shape));

  issues.push(...verifyReportBlocks(template, shape));

  return issues;
}

/**
 * Phase 62 — Verify-time checking for summary-field warnings.
 *
 * A warning shows when its field is exactly 1, so the field must be a number.
 * Each placeholder is checked as a text-block placeholder is (block context,
 * marked as a text placeholder, no block columns of its own). DIR_NAME,
 * DIR_UNIT, UUC_UNIT and REMARK are refused: the record page supplies none of
 * them to a warning, and puts the direction label in front itself.
 */
function verifySummaryWarnings(template: RecorderTemplate, shape: TemplateShape): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const warningShape: TemplateShape = { ...shape, blockColumns: [] };

  for (const field of template.summaryFields) {
    if (!field.warning?.trim()) continue;
    const label = `SUMMARY_${field.id}`;
    if (field.type !== 'number') {
      issues.push({ message: `${label}: a warning needs a number field (it shows when the value is 1)` });
    }
    for (const placeholder of extractPlaceholders(field.warning)) {
      const prefix = `${label} warning, placeholder ${placeholder.raw}: `;
      if (!placeholder.expression) {
        issues.push({ message: `${prefix}an empty placeholder {} has nothing to resolve.` });
        continue;
      }
      const result = validateExpression(placeholder.expression, {
        context: 'block',
        template: warningShape,
        textPlaceholder: true,
      });
      issues.push(...result.issues.map((issue) => ({ ...issue, message: `${prefix}${issue.message}` })));
      for (const name of TEXT_PLACEHOLDER_NAMES) {
        if (new RegExp(`\\b${name}\\b`).test(placeholder.expression)) {
          issues.push({
            message: `${prefix}${name} is not available in a warning; the direction name is added in front automatically.`,
          });
        }
      }
    }
  }

  return issues;
}

/**
 * ADR-017 D4/D6 — Verify-time checking for report blocks.
 *
 * Two things surface here that would otherwise only appear at render time:
 *
 *   - block FORMULA columns, validated in block context, so `STD_*` in a
 *     budget formula is an authoring error the author sees at Verify rather
 *     than an error cell on a live record (D4 is explicit that this is an
 *     error, not a null); and
 *   - text-block PLACEHOLDERS, validated as expressions in the same context,
 *     because D6 requires the verifier to check them "the same way it checks
 *     column formulas — an unknown name is an authoring error and must
 *     surface at Verify, not on a certificate".
 *
 * The D7 divergence (an unresolved placeholder does not block COMMIT) is a
 * RUNTIME rule about a record whose data happens to be incomplete. It is not
 * a licence to publish a template with a misspelt name in it, which is what
 * this catches.
 */
function verifyReportBlocks(template: RecorderTemplate, shape: TemplateShape): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const seenBlockIds = new Set<string>();

  for (const block of template.reportBlocks ?? []) {
    const label = block.id || block.label || '(unnamed block)';

    if (!ID_PATTERN.test(block.id)) {
      issues.push({ message: `Report block '${label}': id must be uppercase letters and digits, starting with a letter.` });
      continue;
    }
    if (seenBlockIds.has(block.id)) {
      issues.push({ message: `Report block '${label}': another report block already uses this id.` });
    }
    seenBlockIds.add(block.id);
    // A block shares the section-id namespace, so a collision would make
    // BLOCKID_COLUMNID ambiguous with SECTIONID_COLUMNID.
    if (template.sections.some((section) => section.id === block.id)) {
      issues.push({ message: `Report block '${label}': a section already uses this id, which would make its column names ambiguous.` });
    }

    const blockColumns = block.columns.map((c) => `${block.id}_${c.id}`);
    const blockShape: TemplateShape = { ...shape, blockColumns };

    if (block.kind === 'table') {
      const seenColumnIds = new Set<string>();
      for (const column of block.columns) {
        if (!ID_PATTERN.test(column.id)) {
          issues.push({ message: `Report block '${label}': column id '${column.id}' must be uppercase letters and digits, starting with a letter.` });
          continue;
        }
        if (seenColumnIds.has(column.id)) {
          issues.push({ message: `Report block '${label}': column id '${column.id}' is used more than once.` });
        }
        seenColumnIds.add(column.id);

        if (column.type === 'formula') {
          if (!column.expression) {
            issues.push({ message: `Report block '${label}', column '${column.id}': a formula column needs a formula.` });
            continue;
          }
          const result = validateExpression(column.expression, { context: 'block', template: blockShape });
          issues.push(
            ...result.issues.map((issue) => ({ ...issue, message: `${block.id}_${column.id}: ${issue.message}` })),
          );
        }
        if (column.type === 'selection' && (column.choices ?? []).length === 0) {
          issues.push({ message: `Report block '${label}', column '${column.id}': a selection column needs at least one choice.` });
        }
      }
    } else {
      for (const placeholder of extractPlaceholders(block.text ?? '')) {
        if (!placeholder.expression) {
          issues.push({ message: `Report block '${label}': an empty placeholder {} has nothing to resolve.` });
          continue;
        }
        // Phase 50D2: marked as a text placeholder, the one place FIXED,
        // NUMTEXT, DECIMALS, DIR_NAME, DIR_UNIT and UUC_UNIT are accepted.
        const result = validateExpression(placeholder.expression, {
          context: 'block',
          template: blockShape,
          textPlaceholder: true,
        });
        issues.push(
          ...result.issues.map((issue) => ({
            ...issue,
            message: `Report block '${label}', placeholder ${placeholder.raw}: ${issue.message}`,
          })),
        );
      }
    }
  }

  return issues;
}

/** Convenience for the authoring UI: true only when publish would be allowed. */
export function isTemplatePublishable(template: RecorderTemplate): boolean {
  return verifyTemplate(template).length === 0;
}

export interface ConversionFactorWarning {
  message: string;
}

// Deliberately scoped to STD_C0..STD_C5 only — the polynomial coefficients
// that need a unit conversion to become a force. STD_UCAL/STD_UA/STD_UB/
// STD_UC are percentages and STD_RESOLUTION is already in-unit; warning on
// those would be noise that trains an author to ignore this warning.
const STD_COEFFICIENT_PATTERN = /\bSTD_C[0-5]\b/;
const STD_TO_N_PATTERN = /\bSTD_TO_N\b/;
const REPORT_TO_N_PATTERN = /\bREPORT_TO_N\b/;

/**
 * Phase 15 Task 3 — "the most valuable task in the phase." At template
 * VERIFY time (not record time), warns when a formula column references
 * any `STD_C0`..`STD_C5` but does not reference BOTH `STD_TO_N` and
 * `REPORT_TO_N` in that SAME expression — the canonical unit-conversion
 * pattern `polynomial(R) * STD_TO_N / REPORT_TO_N` (ADR-013 D5).
 *
 * Warn only — never auto-inserts or rewrites the author's formula, and is
 * kept OUT of `verifyTemplate`'s blocking `ValidationIssue[]` on purpose:
 * a column that intentionally reports in the standard's own calibrated
 * unit (no conversion needed) is a legitimate author choice, not an error.
 *
 * When both `STD_TO_N` and `REPORT_TO_N` are present, no further warning
 * about which unit PAIR is used is needed — newton-normalization handles
 * any pair.
 */
export function findMissingConversionFactorWarnings(template: RecorderTemplate): ConversionFactorWarning[] {
  const warnings: ConversionFactorWarning[] = [];
  for (const section of template.sections) {
    for (const column of section.columns) {
      if (column.type !== 'formula' || !column.expression) continue;
      const expr = column.expression;
      if (!STD_COEFFICIENT_PATTERN.test(expr)) continue;
      if (STD_TO_N_PATTERN.test(expr) && REPORT_TO_N_PATTERN.test(expr)) continue;

      const name = formulaColumnName(section, column);
      warnings.push({
        message: `Column '${name}' uses a STD_C coefficient but does not multiply by STD_TO_N and divide by REPORT_TO_N — add "* STD_TO_N / REPORT_TO_N" to convert the result to the record's reporting unit. If the units already match, the factor is 1 and costs nothing to add.`,
      });
    }
  }
  return warnings;
}
