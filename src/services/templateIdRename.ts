/**
 * templateIdRename.ts
 *
 * Phase 39 / ADR-020 — renaming a template ID without breaking the formulas
 * that reference it.
 *
 * A formula variable name is a TOKEN, not a substring. `READ_RES` occurs
 * inside `READ_RESULT`, and a find-and-replace rename silently corrupts every
 * template that has both — producing formulas that still parse and still
 * compute, just wrongly, on a system that issues calibration certificates.
 * So every rewrite here goes through the project's own lexer
 * (`src/modules/recorder/formula/lexer.ts`) and splices the ORIGINAL source
 * text at the identifier tokens' positions. Nothing in this file uses
 * `String.prototype.replace` or a regular expression on formula text, and
 * nothing reconstructs an expression by concatenating tokens — that would
 * discard the author's spacing, line breaks and comments.
 *
 * Pure logic: no React, no Firestore, no imports from any page or component.
 */

import { KEYWORDS, tokenize } from '../modules/recorder/formula';
import { RESERVED_SECTION_IDS } from './recorderTemplateValidation';
import type {
  RecordSection,
  RecorderTemplate,
  ReportBlock,
  SummaryField,
} from '../types';
import type {
  PdfElement,
  PdfPage,
  PdfTemplate,
  RecordTableElement,
} from '../modules/pdf-template-builder/types';

// ─── §1 The splice ────────────────────────────────────────────────────────

export interface ExpressionRewrite {
  /**
   * The rewritten source. When `replacements` is 0 this is `===` the input —
   * byte-identical, not trimmed, not normalised.
   */
  text: string;
  /** How many whole-token occurrences were replaced. */
  replacements: number;
  /**
   * Set when the expression could NOT be rewritten: it does not tokenize, or
   * a requested new name is not a legal identifier. `text` is then the
   * untouched input.
   *
   * A broken draft formula must neither block a rename nor be silently
   * mangled — the author is told which expression the rename could not
   * follow into, and repairs it themselves.
   */
  error?: string;
}

/** The lexer's own identifier production (`isIdentifierStart`/`isIdentifierPart`). */
const IDENTIFIER_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

const KEYWORD_SET = new Set<string>(KEYWORDS);

/**
 * Byte offset of the start of each line, counted exactly the way `lexer.ts`
 * counts them — advancing ONLY past `\n`.
 *
 * This is the inverse of the lexer's `positionAt(i) = { line, column: i -
 * lineStart + 1 }`, and it is the whole reason a rename can be spliced back
 * into the source at all: `Position` carries no absolute character offset
 * (`ast.ts:13-18`), so line/column has to be mapped back by hand.
 *
 * `\r` is deliberately NOT treated as a line break here, because the lexer
 * does not treat it as one either (it skips the character without touching
 * `line` or `lineStart`). A CRLF source therefore maps identically in both
 * directions; so does a stray lone `\r` mid-line.
 */
function lineStartOffsets(source: string): number[] {
  const starts = [0];
  for (let i = 0; i < source.length; i++) {
    if (source[i] === '\n') starts.push(i + 1);
  }
  return starts;
}

/**
 * Renames several identifiers at once, SIMULTANEOUSLY: every occurrence is
 * decided against the ORIGINAL token, so a set like `{A→B, B→C}` can never
 * chain A through to C. A section rename produces one entry per column in
 * that section, which is precisely why this is the primitive and the
 * single-name form below is the wrapper.
 *
 * Only `identifier` tokens are considered. A `string` token carries the
 * decoded contents of a quoted literal (`lexer.ts:151`), so a name that
 * merely appears inside quoted text is not an identifier and is left alone.
 * Comments (`#` to end of line) are skipped by the lexer entirely and so are
 * never touched.
 */
export function renameIdentifiersInExpression(
  source: string,
  renames: ReadonlyMap<string, string>,
): ExpressionRewrite {
  if (renames.size === 0) return { text: source, replacements: 0 };

  for (const [, newName] of renames) {
    if (!IDENTIFIER_PATTERN.test(newName)) {
      return { text: source, replacements: 0, error: `'${newName}' is not a valid name.` };
    }
    if (KEYWORD_SET.has(newName)) {
      return { text: source, replacements: 0, error: `'${newName}' is a reserved word in the formula language.` };
    }
  }

  let tokens;
  try {
    tokens = tokenize(source);
  } catch (e: any) {
    return { text: source, replacements: 0, error: e?.message || 'This formula could not be read.' };
  }

  const starts = lineStartOffsets(source);
  const out: string[] = [];
  let cursor = 0;
  let replacements = 0;

  for (const token of tokens) {
    if (token.type !== 'identifier') continue;
    const newName = renames.get(token.value);
    if (newName === undefined) continue;

    const lineStart = starts[token.position.line - 1];
    if (lineStart === undefined) {
      return { text: source, replacements: 0, error: 'This formula could not be rewritten safely.' };
    }
    const offset = lineStart + token.position.column - 1;

    // Belt and braces. If the position map and the source ever disagree, the
    // failure mode of splicing anyway is a formula that still parses and
    // computes the wrong number — exactly what this module exists to prevent.
    // So a mismatch abandons the whole rewrite rather than producing one.
    if (source.slice(offset, offset + token.value.length) !== token.value) {
      return { text: source, replacements: 0, error: 'This formula could not be rewritten safely.' };
    }

    out.push(source.slice(cursor, offset), newName);
    cursor = offset + token.value.length;
    replacements += 1;
  }

  if (replacements === 0) return { text: source, replacements: 0 };

  out.push(source.slice(cursor));
  return { text: out.join(''), replacements };
}

/** One old identifier to one new one. See `renameIdentifiersInExpression`. */
export function renameIdentifierInExpression(
  source: string,
  oldName: string,
  newName: string,
): ExpressionRewrite {
  return renameIdentifiersInExpression(source, new Map([[oldName, newName]]));
}

// ─── §2 What a rename touches ─────────────────────────────────────────────

/** The five ID kinds the builder exposes, and the only things this module renames. */
export type TemplateIdKind =
  | 'section'
  | 'column'
  | 'summaryField'
  | 'reportBlock'
  | 'reportBlockColumn';

export interface TemplateIdRename {
  kind: TemplateIdKind;
  /** Owning section id for 'column'; owning block id for 'reportBlockColumn'. Ignored otherwise. */
  parentId?: string;
  oldId: string;
  newId: string;
}

/**
 * The template fields a rename can reach — deliberately a `Pick`, not the
 * whole `RecorderTemplate`, so this works directly on the builder's own
 * in-memory draft and can never be handed a published version snapshot or a
 * saved record to rewrite.
 */
export type RenameableTemplate = Pick<RecorderTemplate, 'sections' | 'summaryFields' | 'reportBlocks'>;

export interface ResolvedRename {
  /**
   * Old formula-variable name → new name, applied SIMULTANEOUSLY. One entry
   * for a column/summary/block-column rename; one entry per column of the
   * section or block when the container itself is renamed.
   */
  variableRenames: Map<string, string>;
  /**
   * The subset that names a SECTION column. These `${sectionId}_${columnId}`
   * keys are the ones that also appear outside any formula — in a column's
   * `unitSourceColumn`, and in a certificate layout's `columns` list.
   */
  columnKeyRenames: Map<string, string>;
  /** Only set for a section rename: a certificate layout's `sections` list holds bare section ids. */
  sectionIdRename?: { before: string; after: string };
}

/** Every formula-variable name a rename changes, derived from the template's own shape. */
export function resolveRename(template: RenameableTemplate, rename: TemplateIdRename): ResolvedRename {
  const variableRenames = new Map<string, string>();
  const columnKeyRenames = new Map<string, string>();
  let sectionIdRename: ResolvedRename['sectionIdRename'];

  const { kind, parentId, oldId, newId } = rename;

  if (kind === 'column') {
    const section = template.sections.find((s) => s.id === parentId);
    if (section?.columns.some((c) => c.id === oldId)) {
      variableRenames.set(`${parentId}_${oldId}`, `${parentId}_${newId}`);
      columnKeyRenames.set(`${parentId}_${oldId}`, `${parentId}_${newId}`);
    }
  } else if (kind === 'section') {
    const section = template.sections.find((s) => s.id === oldId);
    sectionIdRename = { before: oldId, after: newId };
    // Renaming the section changes the FIRST half of every one of its column
    // keys — the consequential renames that make a section rename the
    // dangerous case, and the reason the preview lists them individually.
    for (const column of section?.columns ?? []) {
      if (!column.id) continue; // a column the author is still adding has no key yet
      variableRenames.set(`${oldId}_${column.id}`, `${newId}_${column.id}`);
      columnKeyRenames.set(`${oldId}_${column.id}`, `${newId}_${column.id}`);
    }
  } else if (kind === 'summaryField') {
    if (template.summaryFields.some((f) => f.id === oldId)) {
      variableRenames.set(`SUMMARY_${oldId}`, `SUMMARY_${newId}`);
    }
  } else if (kind === 'reportBlock') {
    const block = (template.reportBlocks ?? []).find((b) => b.id === oldId);
    // A block key never reaches `unitSourceColumn` or a certificate layout:
    // both hold measurement-table keys, and a block has its own row axis
    // (ADR-017 D1). So these go to `variableRenames` only.
    for (const column of block?.columns ?? []) {
      if (!column.id) continue;
      variableRenames.set(`${oldId}_${column.id}`, `${newId}_${column.id}`);
    }
  } else {
    const block = (template.reportBlocks ?? []).find((b) => b.id === parentId);
    if (block?.columns.some((c) => c.id === oldId)) {
      variableRenames.set(`${parentId}_${oldId}`, `${parentId}_${newId}`);
    }
  }

  return { variableRenames, columnKeyRenames, sectionIdRename };
}

/** Which kind of place a change was found in. */
export type ReferenceSite =
  | 'id'
  | 'column-expression'
  | 'summary-expression'
  | 'block-column-expression'
  | 'block-text'
  | 'summary-warning'
  | 'unit-source';

export interface TemplateReferenceChange {
  site: ReferenceSite;
  /** Where it is, in the author's own terms — section/column/field label. */
  where: string;
  before: string;
  after: string;
  /**
   * Set when the text could NOT be rewritten. `after` then equals `before`:
   * the author is told which formula the rename could not follow into rather
   * than having it silently mangled or silently skipped.
   */
  error?: string;
}

export interface TemplateRenamePlan {
  /** Every place that changes, in template order — the preview the owner reads. */
  changes: TemplateReferenceChange[];
  /** The rewritten arrays, ready to spread over the builder's draft. */
  sections: RecordSection[];
  summaryFields: SummaryField[];
  /** `undefined` is preserved as `undefined` — ADR-017 D2 forbids distinguishing it from `[]`. */
  reportBlocks?: ReportBlock[];
  resolved: ResolvedRename;
}

/**
 * Rewrites the expression inside each `{...}` placeholder of a text block,
 * leaving the prose around them byte-identical.
 *
 * This site is NOT in the Phase 39 prompt's list of places a name can be
 * referenced, but `recorderTemplateValidation.ts:305-317` validates every
 * placeholder as an expression in block context (ADR-017 D6). A rename that
 * skipped them would leave an unknown-variable error behind at Verify — the
 * exact failure this phase exists to remove.
 *
 * Placeholder SPANS are located the way `reportBlockText.ts:61` locates them
 * (no nesting, ending at the first closing brace), scanned by hand so that no
 * regular expression is ever applied to formula text: only the source BETWEEN
 * the braces reaches the lexer, and only that is spliced. The author's spacing
 * inside the braces survives, because the inner source is passed through
 * untrimmed.
 */
function renameInBlockText(text: string, renames: ReadonlyMap<string, string>): ExpressionRewrite {
  if (renames.size === 0 || !text) return { text, replacements: 0 };

  const out: string[] = [];
  let cursor = 0;
  let replacements = 0;
  let error: string | undefined;
  let i = 0;

  while (i < text.length) {
    if (text[i] !== '{') {
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < text.length && text[j] !== '{' && text[j] !== '}') j += 1;
    if (j >= text.length) break; // no closing brace at all — nothing is a placeholder
    if (text[j] === '{') {
      i = j; // an inner open brace restarts the candidate, exactly as the pattern does
      continue;
    }

    const inner = text.slice(i + 1, j);
    const rewrite = renameIdentifiersInExpression(inner, renames);
    if (rewrite.error && error === undefined) error = rewrite.error;
    if (rewrite.replacements > 0) {
      out.push(text.slice(cursor, i + 1), rewrite.text);
      cursor = j;
      replacements += rewrite.replacements;
    }
    i = j + 1;
  }

  if (replacements === 0) return { text, replacements: 0, error };
  out.push(text.slice(cursor));
  return { text: out.join(''), replacements, error };
}

/**
 * Whether an expression that would not tokenize is worth warning about.
 *
 * A template can hold several half-typed draft formulas at once, and warning
 * about every one of them on every rename would train the author to ignore
 * the warning. A plain containment check narrows it to the ones that plausibly
 * mention the name being renamed. This decides only whether to SHOW a
 * warning — it never modifies formula text, which is only ever rewritten
 * through the lexer.
 */
function mightMention(source: string, renames: ReadonlyMap<string, string>): boolean {
  for (const oldName of renames.keys()) {
    if (source.includes(oldName)) return true;
  }
  return false;
}

/** Runs one expression through the splice and records it if anything changed or failed. */
function noteExpression(
  changes: TemplateReferenceChange[],
  site: ReferenceSite,
  where: string,
  source: string,
  renames: ReadonlyMap<string, string>,
  rewriteFn: (s: string, r: ReadonlyMap<string, string>) => ExpressionRewrite = renameIdentifiersInExpression,
): string {
  const rewrite = rewriteFn(source, renames);
  if (rewrite.replacements > 0) {
    changes.push({ site, where, before: source, after: rewrite.text, error: rewrite.error });
  } else if (rewrite.error && mightMention(source, renames)) {
    changes.push({ site, where, before: source, after: source, error: rewrite.error });
  }
  return rewrite.text;
}

/**
 * The single walk that produces BOTH the preview and the rewritten template.
 *
 * One walk on purpose: two — one to show the owner what will change and one
 * to change it — could drift apart, and a preview that does not match what is
 * applied is worse than no preview at all.
 */
export function planTemplateRename(
  template: RenameableTemplate,
  rename: TemplateIdRename,
): TemplateRenamePlan {
  const resolved = resolveRename(template, rename);
  const { variableRenames, columnKeyRenames } = resolved;
  const changes: TemplateReferenceChange[] = [];

  // The ID field itself.
  if (rename.kind === 'section') {
    changes.push({ site: 'id', where: 'Section ID', before: rename.oldId, after: rename.newId });
  } else if (rename.kind === 'column') {
    changes.push({ site: 'id', where: `Column ID (in section ${rename.parentId})`, before: rename.oldId, after: rename.newId });
  } else if (rename.kind === 'summaryField') {
    changes.push({ site: 'id', where: 'Summary field ID', before: `SUMMARY_${rename.oldId}`, after: `SUMMARY_${rename.newId}` });
  } else if (rename.kind === 'reportBlock') {
    changes.push({ site: 'id', where: 'Report block ID', before: rename.oldId, after: rename.newId });
  } else {
    changes.push({ site: 'id', where: `Column ID (in report block ${rename.parentId})`, before: rename.oldId, after: rename.newId });
  }

  // Renaming a container changes the first half of every one of its column
  // keys. Those consequential renames are what make a section rename the
  // dangerous case, so the preview lists them individually.
  if (rename.kind === 'section' || rename.kind === 'reportBlock') {
    for (const [before, after] of variableRenames) {
      changes.push({ site: 'id', where: 'Column key changed by this rename', before, after });
    }
  }

  const sections = template.sections.map((section) => {
    let sectionChanged = rename.kind === 'section' && section.id === rename.oldId;

    const columns = section.columns.map((column) => {
      let next = column;
      const oldKey = `${section.id}_${column.id}`;

      if (rename.kind === 'column' && section.id === rename.parentId && column.id === rename.oldId) {
        next = { ...next, id: rename.newId };
        sectionChanged = true;
      }

      if (next.type === 'formula' && next.expression) {
        const label = column.label ? ` (${column.label})` : '';
        const after = noteExpression(changes, 'column-expression', `Formula column ${oldKey}${label}`, next.expression, variableRenames);
        if (after !== next.expression) {
          next = { ...next, expression: after };
          sectionChanged = true;
        }
      }

      // NOT a formula, and so missed by anything that only walks expressions:
      // an exact section_column key held in a column property.
      if (next.unitMode === 'sameAs' && next.unitSourceColumn) {
        const replacement = columnKeyRenames.get(next.unitSourceColumn);
        if (replacement) {
          changes.push({
            site: 'unit-source',
            where: `Column ${oldKey} — unit "same as"`,
            before: next.unitSourceColumn,
            after: replacement,
          });
          next = { ...next, unitSourceColumn: replacement };
          sectionChanged = true;
        }
      }

      return next;
    });

    if (!sectionChanged) return section;
    return rename.kind === 'section' && section.id === rename.oldId
      ? { ...section, id: rename.newId, columns }
      : { ...section, columns };
  });

  const summaryFields = template.summaryFields.map((field) => {
    let next = field;
    if (rename.kind === 'summaryField' && field.id === rename.oldId) {
      next = { ...next, id: rename.newId };
    }
    if (next.expression) {
      const label = field.label ? ` (${field.label})` : '';
      const after = noteExpression(changes, 'summary-expression', `SUMMARY_${field.id}${label}`, next.expression, variableRenames);
      if (after !== next.expression) next = { ...next, expression: after };
    }
    // Phase 62: a warning's `{…}` placeholders, rewritten as block text is.
    if (next.warning?.trim()) {
      const label = field.label ? ` (${field.label})` : '';
      const after = noteExpression(changes, 'summary-warning', `SUMMARY_${field.id}${label} — warning`, next.warning, variableRenames, renameInBlockText);
      if (after !== next.warning) next = { ...next, warning: after };
    }
    return next;
  });

  const reportBlocks = template.reportBlocks?.map((block) => {
    let next = block;
    if (rename.kind === 'reportBlock' && block.id === rename.oldId) {
      next = { ...next, id: rename.newId };
    }

    const columns = block.columns.map((column) => {
      let nextColumn = column;
      if (rename.kind === 'reportBlockColumn' && block.id === rename.parentId && column.id === rename.oldId) {
        nextColumn = { ...nextColumn, id: rename.newId };
      }
      if (nextColumn.type === 'formula' && nextColumn.expression) {
        const label = column.label ? ` (${column.label})` : '';
        const where = `Report block ${block.id}, column ${column.id}${label}`;
        const after = noteExpression(changes, 'block-column-expression', where, nextColumn.expression, variableRenames);
        if (after !== nextColumn.expression) nextColumn = { ...nextColumn, expression: after };
      }
      return nextColumn;
    });
    if (columns.some((c, i) => c !== block.columns[i])) next = { ...next, columns };

    if (block.kind === 'text' && block.text) {
      const label = block.label ? ` (${block.label})` : '';
      const where = `Report block ${block.id}${label} — default text`;
      const after = noteExpression(changes, 'block-text', where, block.text, variableRenames, renameInBlockText);
      if (after !== block.text) next = { ...next, text: after };
    }

    return next;
  });

  return { changes, sections, summaryFields, reportBlocks, resolved };
}

// ─── §3 Certificate layouts (read-only scan, then an opt-in write) ────────

export interface PdfLayoutElementChange {
  elementId: string;
  /**
   * `null` for an element in the layout's own top-level `elements` array;
   * otherwise the `pageNumber` of the page holding it. A layout keeps
   * elements in BOTH places (`PdfTemplate.elements` and `PdfPage.elements`),
   * so scanning only the first would silently miss a reference.
   */
  pageNumber: number | null;
  /** Phase 51 / 54C1: for the per-column maps, `before` / `after` list the map's keys. */
  field: 'sections' | 'columns' | 'columnWidthPercents' | 'columnAlign' | 'columnNumberFormat';
  before: string[];
  after: string[];
}

export interface PdfLayoutImpact {
  layoutId: string;
  layoutName: string;
  changes: PdfLayoutElementChange[];
}

/**
 * Rewrites one element's key lists, and reports what changed.
 *
 * `undefined` and `[]` are NOT the same value on either field (Phase 29:
 * conflating them was the reported bug where deselecting the last section
 * silently re-selected every section), so an absent field stays absent.
 */
function rewriteRecordTableElement(
  element: PdfElement,
  resolved: ResolvedRename,
): { element: PdfElement; changes: Array<Omit<PdfLayoutElementChange, 'pageNumber'>> } {
  const changes: Array<Omit<PdfLayoutElementChange, 'pageNumber'>> = [];
  if (element.type !== 'record-table') return { element, changes };

  const table = element as RecordTableElement;
  let next = element;

  const { sectionIdRename, columnKeyRenames } = resolved;

  if (sectionIdRename && Array.isArray(table.sections)) {
    const after = table.sections.map((id) => (id === sectionIdRename.before ? sectionIdRename.after : id));
    if (after.some((id, i) => id !== table.sections![i])) {
      changes.push({ elementId: element.id, field: 'sections', before: table.sections, after });
      next = { ...next, sections: after };
    }
  }

  if (columnKeyRenames.size > 0 && Array.isArray(table.columns)) {
    const after = table.columns.map((key) => columnKeyRenames.get(key) ?? key);
    if (after.some((key, i) => key !== table.columns![i])) {
      changes.push({ elementId: element.id, field: 'columns', before: table.columns, after });
      next = { ...next, columns: after };
    }
  }

  // Phase 51 (54C1 adds columnNumberFormat): the per-column maps are keyed like `columns`, so their keys move too.
  for (const field of ['columnWidthPercents', 'columnAlign', 'columnNumberFormat'] as const) {
    const map = table[field] as Record<string, unknown> | undefined;
    if (columnKeyRenames.size === 0 || !map) continue;
    const before = Object.keys(map);
    const after = before.map((key) => columnKeyRenames.get(key) ?? key);
    if (after.some((key, i) => key !== before[i])) {
      changes.push({ elementId: element.id, field, before, after });
      next = { ...next, [field]: Object.fromEntries(after.map((key, i) => [key, map[before[i]]])) };
    }
  }

  return { element: next, changes };
}

/** Walks every element of a layout — top level and every page — in one place. */
function walkLayout(
  layout: PdfTemplate,
  resolved: ResolvedRename,
): { elements: PdfElement[]; pages?: PdfPage[]; changes: PdfLayoutElementChange[] } {
  const changes: PdfLayoutElementChange[] = [];

  const elements = (layout.elements ?? []).map((element) => {
    const result = rewriteRecordTableElement(element, resolved);
    for (const change of result.changes) changes.push({ ...change, pageNumber: null });
    return result.element;
  });

  const pages = layout.pages?.map((page) => {
    const pageElements = (page.elements ?? []).map((element) => {
      const result = rewriteRecordTableElement(element, resolved);
      for (const change of result.changes) changes.push({ ...change, pageNumber: page.pageNumber });
      return result.element;
    });
    return pageElements.some((e, i) => e !== page.elements[i]) ? { ...page, elements: pageElements } : page;
  });

  return { elements, pages, changes };
}

/**
 * Which certificate layouts print the keys this rename changes — READING ONLY.
 *
 * A `PdfTemplate` has no `equipmentTypeId` and no link back to a recorder
 * template, so the only way to find them is to scan. That is also why they are
 * opt-in per layout at the UI: one layout may serve more than one equipment
 * type, so updating it for this template can break it for another.
 */
export function findPdfLayoutImpacts(
  layouts: readonly PdfTemplate[],
  resolved: ResolvedRename,
): PdfLayoutImpact[] {
  const impacts: PdfLayoutImpact[] = [];
  for (const layout of layouts) {
    if (!layout.id) continue;
    const { changes } = walkLayout(layout, resolved);
    if (changes.length > 0) {
      impacts.push({ layoutId: layout.id, layoutName: layout.name, changes });
    }
  }
  return impacts;
}

/**
 * The rewritten element arrays for one layout, ready to hand to
 * `pdfTemplateService.updateTemplate`. Pure — it writes nothing itself.
 */
export function applyRenameToPdfLayout(
  layout: PdfTemplate,
  resolved: ResolvedRename,
): { elements: PdfElement[]; pages?: PdfPage[] } {
  const { elements, pages } = walkLayout(layout, resolved);
  return pages === undefined ? { elements } : { elements, pages };
}

// ─── §4 Is this new name allowed? ─────────────────────────────────────────

/**
 * The same rule `recorderTemplateValidation.ts:34` enforces, restated here
 * because that module does not export it and Phase 39 must not modify it.
 * `templateIdRename.test.ts` pins the two against each other.
 */
export const TEMPLATE_ID_PATTERN = /^[A-Z][A-Z0-9]*$/;

export interface RenameValidation {
  ok: boolean;
  /** Why not, in the author's terms. Present only when `ok` is false. */
  message?: string;
}

/**
 * Whether a rename may go ahead, checked against the same rules Verify
 * applies — so a rename can never be the thing that makes a template
 * unpublishable.
 */
export function validateRename(template: RenameableTemplate, rename: TemplateIdRename): RenameValidation {
  const { kind, parentId, oldId, newId } = rename;

  if (!newId) return { ok: false, message: 'Enter a new ID.' };
  if (!TEMPLATE_ID_PATTERN.test(newId)) {
    return {
      ok: false,
      message: `'${newId}' must be uppercase letters and digits, starting with a letter (e.g. 'CAL', 'R1').`,
    };
  }
  if (newId === oldId) return { ok: false, message: 'That is already its ID.' };

  const blocks = template.reportBlocks ?? [];

  if (kind === 'section' || kind === 'reportBlock') {
    if ((RESERVED_SECTION_IDS as readonly string[]).includes(newId)) {
      return { ok: false, message: `'${newId}' is reserved by the formula language and cannot be used here.` };
    }
    // Sections and report blocks share one id namespace: a collision would
    // make BLOCKID_COLUMNID ambiguous with SECTIONID_COLUMNID.
    if (template.sections.some((s) => s.id === newId && s.id !== oldId)) {
      return { ok: false, message: `Section '${newId}' already exists — its column names would become ambiguous.` };
    }
    if (blocks.some((b) => b.id === newId && b.id !== oldId)) {
      return { ok: false, message: `Report block '${newId}' already exists — its column names would become ambiguous.` };
    }
    return { ok: true };
  }

  if (kind === 'column') {
    const section = template.sections.find((s) => s.id === parentId);
    if (section?.columns.some((c) => c.id === newId)) {
      return { ok: false, message: `Section '${parentId}' already has a column '${newId}'.` };
    }
    return { ok: true };
  }

  if (kind === 'summaryField') {
    if (template.summaryFields.some((f) => f.id === newId)) {
      return { ok: false, message: `A summary field 'SUMMARY_${newId}' already exists.` };
    }
    return { ok: true };
  }

  const block = blocks.find((b) => b.id === parentId);
  if (block?.columns.some((c) => c.id === newId)) {
    return { ok: false, message: `Report block '${parentId}' already has a column '${newId}'.` };
  }
  return { ok: true };
}
