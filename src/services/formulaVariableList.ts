/**
 * formulaVariableList.ts
 *
 * Phase 10 Task 7: pure logic behind the in-context "Variables you can use"
 * disclosure — what names are actually insertable at a given formula input,
 * given the template the author is looking at RIGHT NOW.
 *
 * Deliberately separate from the disclosure's rendering (FormulaVariableDisclosure.tsx):
 * this file only computes WHICH names apply and WHAT each one means; the
 * component only draws them and handles clicks. That split is what makes
 * "assert against a fixture template" (Task 7's test requirement) possible
 * without mounting the whole template builder page.
 *
 * Real names only — never a pattern like SECTIONID_COLUMNID. The author is
 * looking at their own template; these are ITS actual column names, built
 * from the section and column IDs as typed so far.
 */

import type { RecordColumn, RecordSection, RecorderTemplate, SummaryField } from '../types';
import {
  STD_DOCS,
  REPORT_DOCS,
  ENV_PATTERN_DOCS,
  STD_CONSTANT_PATTERN_DOC,
} from '../modules/recorder/formula/variableDocs';
import { constantIndex, standardConstantName } from './referenceStandardVariables';

export interface FormulaVariableEntry {
  name: string;
  /** One-line hover meaning. From Task 6 docs for built-ins; the column/field's own label for author-defined names. */
  title: string;
  /** Column formula's own name — a formula cannot reference itself (rejected by Verify as a dependency loop). */
  disabled?: boolean;
}

export interface FormulaVariableGroup {
  label: string;
  entries: FormulaVariableEntry[];
}

function envGroup(roundCount: number): FormulaVariableGroup {
  const entries: FormulaVariableEntry[] = [];
  for (let round = 1; round <= roundCount; round += 1) {
    for (const doc of ENV_PATTERN_DOCS) {
      // ENV_PATTERN_DOCS' `pattern` is literally "ENV_TEMP_R{n}" — substitute the real round number.
      entries.push({ name: doc.pattern.replace('{n}', String(round)), title: doc.summary.en.replace('{n}', String(round)) });
    }
  }
  return { label: 'Environment', entries };
}

/**
 * One equipment constant as the author needs to see it (ADR-021).
 *
 * `description` and `unit` are the EquipmentConstant fields of the same name —
 * that is what they are for, and the hover text is where they finally reach
 * the person writing the formula.
 */
export interface EquipmentConstantHint {
  /** The constant's own key as stored: 'k1', 'k2', … (legacy 'c1' accepted). */
  key: string;
  description?: string;
  unit?: string;
}

/**
 * The equipment constants insertable at a formula input, as `STD_K{n}`.
 *
 * ── WHEN THE REAL CONSTANTS ARE KNOWN ──────────────────────────────────────
 * Each one is listed under its own number, with its own description and unit
 * as hover text, and a gap stays a gap: an equipment with k1, k2 and k7 offers
 * STD_K1, STD_K2 and STD_K7, and never a STD_K3 that does not exist.
 *
 * ── WHEN THEY ARE NOT ──────────────────────────────────────────────────────
 * A recorder template does not determine one equipment. It is bound to an
 * equipment TYPE, while the reference standard is chosen per ROW at record
 * entry, and two rows of one record routinely use different devices — so
 * there is usually no single set of constants to read. The names are then
 * listed generically, with hover text saying so. No VALUE is ever shown here
 * either way: this list says what an author may type, not what it will
 * evaluate to.
 */
function constantEntries(constants?: readonly EquipmentConstantHint[]): FormulaVariableEntry[] {
  if (constants && constants.length > 0) {
    const entries: FormulaVariableEntry[] = [];
    const seen = new Set<number>();
    for (const constant of constants) {
      const index = constantIndex(constant.key ?? '');
      if (index === null || seen.has(index)) continue;
      seen.add(index);
      const described = constant.description?.trim() || `Constant ${constant.key} of this row's equipment`;
      entries.push({
        name: standardConstantName(index),
        title: constant.unit?.trim() ? `${described} (${constant.unit.trim()})` : described,
      });
    }
    if (entries.length > 0) return entries.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  }

  // The generic case. STD_K1..STD_K3 are listed because they are what the
  // retired STD_UA/STD_UB/STD_UC became (ADR-021) and are present on this
  // laboratory's reference load cells — but the hover text says plainly that
  // the real set belongs to whichever equipment the row selects, so nothing
  // here is presented as a fact about a specific device.
  return [1, 2, 3].map((index) => ({
    name: standardConstantName(index),
    title:
      `Constant k${index} of the equipment chosen in this row. ` +
      `Which constants exist depends on that equipment — see its Constants tab. ` +
      `This template can be used with more than one equipment, so the actual set is not listed here.`,
  }));
}

function standardGroup(constants?: readonly EquipmentConstantHint[]): FormulaVariableGroup {
  return {
    label: 'Reference standard',
    entries: [
      ...Object.entries(STD_DOCS).map(([name, doc]) => ({ name, title: doc.summary.en })),
      ...constantEntries(constants),
    ],
  };
}

/** Re-exported so a caller rendering the group's own note does not re-import variableDocs. */
export const CONSTANT_PATTERN_DOC = STD_CONSTANT_PATTERN_DOC;

function reportGroup(): FormulaVariableGroup {
  return {
    label: 'Reporting',
    entries: Object.entries(REPORT_DOCS).map(([name, doc]) => ({ name, title: doc.summary.en })),
  };
}

/** Every column across every section, flattened, with its formula-variable name. */
function flattenColumns(sections: RecordSection[]): Array<{ name: string; column: RecordColumn }> {
  return sections.flatMap((s) =>
    s.columns
      .filter((c) => c.id) // an author mid-typing a new column has no id yet — nothing to insert
      .map((c) => ({ name: `${s.id}_${c.id}`, column: c })),
  );
}

/**
 * Variables available at a COLUMN FORMULA input (row context), for the
 * column identified by (sectionId, columnId).
 *
 * `hasStandardColumn`: the Reference standard group is included only when
 * the template actually has a `standard` column — otherwise every STD_*
 * would resolve to awaiting-input regardless of what is typed, per ADR-013 D4.
 */
export function buildRowFormulaVariables(
  template: Pick<RecorderTemplate, 'sections' | 'roundCount'>,
  sectionId: string,
  columnId: string,
  hasStandardColumn: boolean,
  /**
   * ADR-021: the real constants to list, when the caller knows of exactly one
   * equipment this template will use. Omitted — the usual case, since the
   * standard is chosen per row — the constants are listed generically instead.
   * See `constantEntries`.
   */
  equipmentConstants?: readonly EquipmentConstantHint[],
): FormulaVariableGroup[] {
  const selfName = `${sectionId}_${columnId}`;
  const columnEntries: FormulaVariableEntry[] = flattenColumns(template.sections).map(({ name, column }) => ({
    name,
    title: column.label || name,
    disabled: name === selfName,
  }));

  const groups: FormulaVariableGroup[] = [
    { label: "This row's columns", entries: columnEntries },
    envGroup(template.roundCount),
  ];
  if (hasStandardColumn) groups.push(standardGroup(equipmentConstants));
  groups.push(reportGroup());
  return groups;
}

/**
 * Variables available at a SUMMARY FIELD input (summary context), for the
 * field identified by `fieldId`.
 *
 * No plain columns and no STD_* here — neither resolves in summary context
 * (FORMULA_GRAMMAR §4/§6). Column aggregates (col_mean, …) are functions, not
 * variables, and are covered by the Help modal's Functions tab, not this list.
 */
export function buildSummaryFormulaVariables(
  template: Pick<RecorderTemplate, 'summaryFields' | 'roundCount'>,
  fieldId: string,
): FormulaVariableGroup[] {
  const summaryEntries: FormulaVariableEntry[] = template.summaryFields
    .filter((f: SummaryField) => f.id)
    .map((f) => ({
      name: `SUMMARY_${f.id}`,
      title: f.label || f.id,
      disabled: f.id === fieldId,
    }));

  return [
    envGroup(template.roundCount),
    reportGroup(),
    { label: 'Summary fields', entries: summaryEntries },
  ];
}
