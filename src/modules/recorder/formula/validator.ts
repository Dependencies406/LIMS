/**
 * validator.ts — the verifier of docs/FORMULA_GRAMMAR.md §7.
 *
 * Validates without executing anything. All nine checks live here:
 *
 *   1. parse, reporting syntax errors with line and column
 *   2. resolve every identifier per §4
 *   3. check arity for every call
 *   4. enforce context restrictions (col_* is summary-only; SUMMARY_* is too,
 *      except a field built only from typed data — Phase 49G)
 *   5. enforce every collision rule of §4
 *   6. validate each ENV_* round index against roundCount
 *   7. topologically sort the custom-function call graph; reject cycles
 *   8. topologically sort the column dependency graph; reject cycles
 *   9. verify function bodies use only their own parameters, builtins, and
 *      other custom functions
 *
 * Nothing here evaluates an expression, so a template can be checked before any
 * data exists.
 */

import type { ExpressionNode, FunctionDefinitionNode } from './ast';
import { walk } from './ast';
import {
  BUILTIN_FUNCTIONS,
  COLUMN_AGGREGATES,
  describeArity,
  isBuiltin,
  isColumnAggregate,
} from './builtins';
import { FormulaSyntaxError } from './errors';
import { isRecordStandardName, parseRecordStandardName } from './evaluator';
import { parseExpression, parseFunctionDefinition } from './parser';
import {
  columnTextFunctionArity,
  columnTextFunctionExample,
  DIR_NAME_WITHOUT_DIRECTIONS,
  isColumnTextFunction,
  isTextFunction,
  isTextPlaceholderName,
  REMARK_WITHOUT_DIRECTIONS,
  textFunctionArity,
  textOnlyMessage,
} from './textFunctions';

/**
 * ADR-017 D4 added 'block' as a THIRD context. Every context check below is
 * written so that adding it is a no-op for 'row' and 'summary' — a check that
 * used to read `context !== 'summary'` became `context === 'row'` rather than
 * gaining an `|| context === 'block'` clause, because the former cannot
 * accidentally relax the row rule while the latter can. `blockContextIsolation.test.ts`
 * is the guard that this stayed true.
 */
export type FormulaContextKind = 'row' | 'summary' | 'block';

export interface ValidationIssue {
  message: string;
  line?: number;
  column?: number;
}

export interface CustomFunctionSignature {
  name: string;
  params: string[];
}

export interface TemplateShape {
  /** Every valid column reference, e.g. ['CAL_NOM', 'CAL_IND']. */
  columns: string[];
  /** Drives the valid ENV_*_R{n} range (ADR-009). */
  roundCount: number;
  /** Summary field ids WITHOUT the SUMMARY_ prefix, e.g. ['MAXDEV']. */
  summaryFieldIds: string[];
  /** Declared custom functions, for call resolution and arity checks. */
  customFunctions: CustomFunctionSignature[];
  /**
   * ADR-017 D4: the columns of the ONE block being validated, e.g.
   * ['BUD_SRC', 'BUD_VAL'] — a block formula sees its own block's columns
   * for its own row, and nothing from any other block (cross-block
   * references are explicitly out of scope, D4).
   *
   * Absent/empty in row and summary context, which is what keeps this field
   * inert for every template authored before ADR-017.
   */
  blockColumns?: string[];
  /**
   * Phase 49D: ids of the template's CHECKBOX record inputs, without the
   * `REC_` prefix, e.g. ['INSP1', 'REV']. `REC_<id>` is valid only for these.
   * Absent for every template authored before 49D, which simply has none.
   */
  recordCheckboxIds?: string[];
  /**
   * Phase 49F: the template's direction ids, without the `DIR_IS_` prefix,
   * e.g. ['T', 'C']. `DIR_IS_<id>` is valid only for these. Absent for every
   * template authored before 49F, which simply has none.
   */
  directionIds?: string[];
  /**
   * Phase 49G2: the template's direction input ids, without the `DIR_IN_`
   * prefix, e.g. ['Z1', 'Z2', 'Z3']. `DIR_IN_<ID>` is valid only for these.
   * Absent for every template authored before 49G2, which simply has none.
   */
  directionInputIds?: string[];
  /**
   * Phase 67B: the template's per-record standard ids (`recordStandards`),
   * e.g. ['SW']. `RSTD_<ID>_K<n>` is valid only for these. Whether the device
   * has constant k<n> is not checked here — it is picked at record entry.
   * Absent for every template authored before 67B, which simply has none.
   */
  recordStandardIds?: string[];
  /**
   * Phase 49G: ids (no `SUMMARY_` prefix) of the summary fields a COLUMN
   * formula may read — those built only from typed data, as computed by
   * `rowVisibleSummaryIds` in services/. Absent, every `SUMMARY_` in a column
   * formula is refused exactly as before 49G.
   */
  rowSummaryIds?: string[];
  /**
   * Phase 49G: for a summary field NOT in `rowSummaryIds`, why not, phrased to
   * follow its name (`reads formula column S_Q1`). Only used to explain the
   * refusal; absent, a general reason is given.
   */
  rowSummaryReasons?: Record<string, string>;
}

export interface ExpressionValidationResult {
  issues: ValidationIssue[];
  /** Present only when the source parsed. */
  ast?: ExpressionNode;
}

// Phase 49E: temperature only. ENV_RH_R{n} is retired (RH is no longer
// recorded) and gets its own message below rather than the generic one.
const ENV_PATTERN = /^ENV_(TEMP)_R(\d+)$/;
const RETIRED_ENV_RH_PATTERN = /^ENV_RH_R\d+$/;

/** How to name the current context in an error message. */
function contextNoun(context: FormulaContextKind): string {
  if (context === 'summary') return 'a summary field';
  if (context === 'block') return 'a report block';
  return 'a column formula';
}

/**
 * Every valid `STD_*` name (ADR-013 D4). Duplicated here rather than imported
 * from services/ because the formula module is deliberately standalone — it
 * depends on nothing outside itself, so it can be reasoned about and tested in
 * isolation. `referenceStandardVariables.STANDARD_VARIABLE_NAMES` builds the
 * same list; a test asserts the two agree.
 */
export const STANDARD_VARIABLES = [
  'STD_C0', 'STD_C1', 'STD_C2', 'STD_C3', 'STD_C4', 'STD_C5',
  'STD_TO_N',
  'STD_UCAL',
  'STD_RESOLUTION',
];

/**
 * `STD_K{n}` — a named constant of the equipment behind the row's standard
 * (ADR-021). Open-ended, so it is checked by SHAPE here and by EXISTENCE at
 * record entry, where the equipment is finally known.
 *
 * Authoring time genuinely cannot do better: a template says which columns
 * exist, never which device a technician will select for a given row, and two
 * rows of one record routinely use different ones. Rejecting `STD_K9` here
 * would mean rejecting it for every equipment because one lacks a k9.
 *
 * `n` starts at 1 and carries no leading zero, matching
 * `equipmentConstantService.nextKey`, which returns `k{max+1}` and never pads.
 */
const STANDARD_CONSTANT_PATTERN = /^STD_K([1-9]\d*)$/;

/**
 * Names that RESOLVE but may no longer be WRITTEN (ADR-021).
 *
 * A `RecorderTemplateVersion` published before ADR-021 still says `STD_UA`,
 * and ADR-005 pins an issued record to that version — so the evaluator must
 * keep resolving these three or every reprint of an older certificate breaks.
 * Only the OFFER retires. This list is therefore not a spelling mistake to
 * suggest a correction for; it is a rename that already happened, and the
 * message says so.
 *
 * Duplicated from `referenceStandardVariables.RETIRED_STANDARD_VARIABLE_NAMES`
 * for the same module-isolation reason as `STANDARD_VARIABLES` above, and kept
 * honest by the same kind of cross-boundary test.
 */
export const RETIRED_STANDARD_VARIABLES: Record<string, string> = {
  STD_UA: 'STD_K1',
  STD_UB: 'STD_K2',
  STD_UC: 'STD_K3',
};

/**
 * Every valid `REPORT_*` name (ADR-014 D5). Record-scoped, so unlike
 * `STANDARD_VARIABLES` these are legal in a summary field too.
 *
 * Named to pair with `STD_TO_N`: the conversion an author writes reads
 * `polynomial(R) * STD_TO_N / REPORT_TO_N`, and the two halves of that
 * expression are meant to look like each other.
 *
 * Exported (Phase 10 Task 6) so the help/variable-docs module can import it
 * rather than retyping it — the same reasoning that keeps
 * `STANDARD_VARIABLE_NAMES` as the single source for `STD_*`.
 */
export const REPORT_VARIABLES = ['REPORT_TO_N'];

/**
 * Every valid `UUC_*` name (Phase 49B). Record-scoped exactly like
 * `REPORT_VARIABLES`: the unit under calibration is one item per record, so
 * every row and every summary field sees the same value.
 *
 * `UUC_RES` is the item's resolution in its own unit; `UUC_TO_N` converts that
 * unit to newtons, pairing with `STD_TO_N` and `REPORT_TO_N`. Both come from
 * the Job item, never from the template.
 */
export const UUC_VARIABLES = ['UUC_RES', 'UUC_TO_N'];

/** The reserved section prefixes an author may not shadow (§4). */
function isReservedPrefix(name: string): boolean {
  return (
    name.startsWith('ENV_') ||
    name.startsWith('SUMMARY_') ||
    name.startsWith('STD_') ||
    name.startsWith('REPORT_') ||
    name.startsWith('UUC_') ||
    name.startsWith('REC_') ||
    name.startsWith('DIR_')
  );
}

/**
 * The reserved-prefix message for a custom function name or parameter. The
 * four original prefixes keep their established wording; `UUC_` (Phase 49B)
 * gets its own sentence rather than a message that would not mention it.
 */
function reservedPrefixMessage(subject: string, name: string): string {
  if (name.startsWith('UUC_')) return `${subject} cannot begin with 'UUC_'.`;
  if (name.startsWith('REC_')) return `${subject} cannot begin with 'REC_'.`;
  if (name.startsWith('DIR_')) return `${subject} cannot begin with 'DIR_'.`;
  return `${subject} cannot begin with 'ENV_', 'SUMMARY_', 'STD_' or 'REPORT_'.`;
}

// ── Suggestions ─────────────────────────────────────────────────────────────

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

/** §4: "suggesting the closest valid name" where one is close enough to help. */
function suggest(name: string, candidates: string[]): string {
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const candidate of candidates) {
    const distance = editDistance(name.toLowerCase(), candidate.toLowerCase());
    if (distance < bestDistance) {
      bestDistance = distance;
      best = candidate;
    }
  }
  const threshold = Math.max(2, Math.floor(name.length / 3));
  return best !== null && bestDistance <= threshold ? ` Did you mean '${best}'?` : '';
}

// ── Shared expression walking ───────────────────────────────────────────────

interface ResolutionOptions {
  context: FormulaContextKind;
  template: TemplateShape;
  /** When set, we are inside a custom function body: only these names resolve as values. */
  params?: string[];
  /** Custom function being validated, so self-reference is reported as a cycle not an unknown. */
  ownName?: string;
  /**
   * Phase 50D2 — the text-placeholder flag on the Verify side: true only while
   * checking one `{…}` of a report TEXT block (block context). FIXED, NUMTEXT,
   * DECIMALS, DIR_NAME, DIR_UNIT and UUC_UNIT are accepted only then.
   */
  textPlaceholder?: boolean;
}

function functionSignatures(template: TemplateShape): Map<string, CustomFunctionSignature> {
  return new Map(template.customFunctions.map((fn) => [fn.name, fn]));
}

/**
 * Steps 2, 3, 4, 6 and 9 for one already-parsed expression.
 */
function resolveExpression(ast: ExpressionNode, options: ResolutionOptions): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const { context, template, params, textPlaceholder } = options;
  const signatures = functionSignatures(template);
  const insideFunctionBody = params !== undefined;

  // A col_* argument is a bare column NAME, not a value reference, and is
  // checked as part of the call below. `walk` would otherwise visit it a
  // second time and wrongly report it as a column used in a summary field.
  const namesHandledAsAggregateArguments = new Set<ExpressionNode>();

  walk(ast, (node) => {
    // ── Calls ───────────────────────────────────────────────────────────
    if (node.type === 'Call') {
      const { callee } = node;
      const position = { line: node.calleePosition.line, column: node.calleePosition.column };

      if (isColumnAggregate(callee)) {
        if (insideFunctionBody) {
          issues.push({
            message: `Column aggregates cannot be used inside a custom function. A custom function's only inputs are its parameters.`,
            ...position,
          });
          return;
        }
        // ADR-017 D4: aggregates are how a block reaches measurement data, so
        // they are legal in summary AND block context. Written as `=== 'row'`
        // (not `!== 'summary' || ...`) so the ROW rule is stated positively and
        // cannot be loosened by a later context being added.
        if (context === 'row') {
          issues.push({
            message: 'Column aggregates can only be used in summary fields and report blocks, not in column formulas.',
            ...position,
          });
          return;
        }
        if (node.args.length !== 1) {
          issues.push({
            message: `${callee} expects 1 argument, got ${node.args.length}.`,
            ...position,
          });
          return;
        }
        const arg = node.args[0];
        if (arg.type !== 'Identifier') {
          issues.push({
            message: `The argument to ${callee} must be a plain column name, not an expression. Write ${callee}(CAL_IND), not ${callee}(CAL_IND * 2).`,
            ...position,
          });
          return;
        }
        namesHandledAsAggregateArguments.add(arg);
        if (!template.columns.includes(arg.name)) {
          issues.push({
            message: `'${arg.name}' is not a column in this template.${suggest(arg.name, template.columns)}`,
            line: arg.position.line,
            column: arg.position.column,
          });
        }
        return;
      }

      if (isBuiltin(callee)) {
        const fn = BUILTIN_FUNCTIONS[callee];
        if (node.args.length < fn.minArgs || (fn.maxArgs !== null && node.args.length > fn.maxArgs)) {
          issues.push({
            message: `${callee} expects ${describeArity(fn)} argument(s), got ${node.args.length}.`,
            ...position,
          });
        }
        return;
      }

      // Phase 50D3B: POINTS_WHERE and CROSSOVER_POINT are report text only and
      // take two bare column names, like a column aggregate. In a text
      // placeholder the names are marked handled (they are names, not values),
      // then the count, the shape and each name are checked. Anywhere else they
      // are refused by name unless the template declares a custom function of
      // that name, exactly as FIXED below.
      if (isColumnTextFunction(callee)) {
        if (textPlaceholder) {
          for (const arg of node.args) {
            if (arg.type === 'Identifier') namesHandledAsAggregateArguments.add(arg);
          }
          const arity = columnTextFunctionArity(callee);
          if (node.args.length !== arity) {
            issues.push({ message: `${callee} expects ${arity} arguments, got ${node.args.length}.`, ...position });
            return;
          }
          if (node.args.some((arg) => arg.type !== 'Identifier')) {
            const [first, second] = columnTextFunctionExample(callee);
            issues.push({
              message: `The arguments to ${callee} must be plain column names, not expressions. Write ${callee}(${first}, ${second}), not ${callee}(${first} * 2, ${second}).`,
              ...position,
            });
            return;
          }
          for (const arg of node.args) {
            if (arg.type === 'Identifier' && !template.columns.includes(arg.name)) {
              issues.push({
                message: `'${arg.name}' is not a column in this template.${suggest(arg.name, template.columns)}`,
                line: arg.position.line,
                column: arg.position.column,
              });
            }
          }
          return;
        }
        if (!signatures.has(callee)) {
          issues.push({ message: textOnlyMessage(callee), ...position });
          return;
        }
      }

      // Phase 50D2: FIXED, NUMTEXT and DECIMALS are report text only
      // (textFunctions.ts). In a text placeholder their arity is checked like
      // a builtin's; anywhere else they are refused by name, unless the
      // template declares a custom function of that name, which is then
      // checked below exactly as before this phase.
      if (isTextFunction(callee)) {
        if (textPlaceholder) {
          const arity = textFunctionArity(callee);
          if (node.args.length !== arity) {
            issues.push({ message: `${callee} expects ${arity} argument(s), got ${node.args.length}.`, ...position });
          }
          return;
        }
        if (!signatures.has(callee)) {
          issues.push({ message: textOnlyMessage(callee), ...position });
          return;
        }
      }

      const signature = signatures.get(callee);
      if (!signature) {
        const known = [...Object.keys(BUILTIN_FUNCTIONS), ...signatures.keys()];
        issues.push({
          message: `Unknown function '${callee}'.${suggest(callee, known)}`,
          ...position,
        });
        return;
      }
      if (node.args.length !== signature.params.length) {
        issues.push({
          message: `${callee} expects ${signature.params.length} argument(s), got ${node.args.length}.`,
          ...position,
        });
      }
      return;
    }

    if (node.type !== 'Identifier') return;
    if (namesHandledAsAggregateArguments.has(node)) return;

    // ── Values ──────────────────────────────────────────────────────────
    const { name } = node;
    const position = { line: node.position.line, column: node.position.column };

    // Inside a function body: parameters only (§5).
    if (insideFunctionBody) {
      if (params.includes(name)) return;
      issues.push({
        message: isReservedPrefix(name) || template.columns.includes(name)
          ? `A custom function cannot use '${name}' directly. Pass it in as a parameter instead.`
          : `'${name}' is not a parameter of this function.${suggest(name, params)}`,
        ...position,
      });
      return;
    }

    // Phase 50D2: DIR_NAME, DIR_UNIT and UUC_UNIT come from the caller only
    // while a report text block is filled (textFunctions.ts). Ahead of UUC_
    // and DIR_ below, which would refuse them as an unknown unit-under-
    // calibration or direction value. DIR_NAME also needs directions, and so
    // does REMARK (Phase 50D3: a direction's free remark).
    if (isTextPlaceholderName(name)) {
      if (!textPlaceholder) {
        issues.push({ message: textOnlyMessage(name), ...position });
      } else if (name === 'DIR_NAME' && (template.directionIds ?? []).length === 0) {
        issues.push({ message: DIR_NAME_WITHOUT_DIRECTIONS, ...position });
      } else if (name === 'REMARK' && (template.directionIds ?? []).length === 0) {
        issues.push({ message: REMARK_WITHOUT_DIRECTIONS, ...position });
      }
      return;
    }

    if (name.startsWith('ENV_')) {
      if (RETIRED_ENV_RH_PATTERN.test(name)) {
        issues.push({
          message: `'${name}' is no longer available: relative humidity is not recorded. Use ENV_TEMP_R{n}.`,
          ...position,
        });
        return;
      }
      const match = ENV_PATTERN.exec(name);
      if (!match) {
        issues.push({
          message: `'${name}' is not a valid environment value. Use ENV_TEMP_R{n}.`,
          ...position,
        });
        return;
      }
      const round = Number(match[2]);
      if (round < 1 || round > template.roundCount) {
        issues.push({
          message: `'${name}' refers to round ${round}, but this template has ${template.roundCount} round(s).`,
          ...position,
        });
      }
      return;
    }

    // REPORT_* is record-scoped (ADR-014 D5): the unit the certificate reports
    // in. Valid in BOTH contexts, unlike STD_*, because every row and every
    // summary field of one record reports in the same unit.
    if (name.startsWith('REPORT_')) {
      if (!REPORT_VARIABLES.includes(name)) {
        issues.push({
          message: `'${name}' is not a valid report value.${suggest(name, REPORT_VARIABLES)}`,
          ...position,
        });
      }
      return;
    }

    // UUC_* is record-scoped like REPORT_*: the unit under calibration's own
    // resolution and unit, from the Job item (Phase 49B). Valid in every
    // context for the same reason.
    if (name.startsWith('UUC_')) {
      if (!UUC_VARIABLES.includes(name)) {
        issues.push({
          message: `'${name}' is not a valid unit-under-calibration value.${suggest(name, UUC_VARIABLES)}`,
          ...position,
        });
      }
      return;
    }

    // REC_* (Phase 49D) is a record-input checkbox: 1 ticked, 0 not. Record-
    // scoped like UUC_*, so valid in every context. Only a CHECKBOX the
    // template defines may be named; a text field is not a formula value.
    if (name.startsWith('REC_')) {
      const id = name.slice('REC_'.length);
      const checkboxIds = template.recordCheckboxIds ?? [];
      if (!checkboxIds.includes(id)) {
        issues.push({
          message: `'${name}' is not a record-input checkbox in this template.${suggest(
            name,
            checkboxIds.map((checkboxId) => `REC_${checkboxId}`),
          )}`,
          ...position,
        });
      }
      return;
    }

    // DIR_* (Phase 49F): the whole prefix is reserved, and the only value in it
    // is DIR_IS_<ID> — 1 while direction <ID> is being evaluated, 0 for every
    // other direction. The template is evaluated once per direction, so this
    // is one value per evaluation, like REC_*, and valid in every context.
    //
    // Phase 49G2: and DIR_IN_<ID>, the number typed into direction input <ID>
    // for the direction being evaluated — also one value per evaluation, so
    // valid in every context too.
    // RSTD_<ID>_K<n> (Phase 67B): constant k<n> of the device picked once per
    // record for per-record standard <ID>. One value per record, so valid in
    // every context. Only a name with a second underscore, as the evaluator
    // intercepts it: a section 'RSTD' column (one underscore) is a column.
    if (isRecordStandardName(name)) {
      const ids = template.recordStandardIds ?? [];
      const { id, constant } = parseRecordStandardName(name);
      if (!ids.includes(id)) {
        const rest = name.slice(`RSTD_${id}_`.length);
        issues.push({
          message: `'${name}' is not a per-record standard in this template.${suggest(
            name,
            ids.map((standardId) => `RSTD_${standardId}_${rest}`),
          )}`,
          ...position,
        });
      } else if (constant === null) {
        issues.push({
          message: `'${name}' is not a valid per-record standard value. Write RSTD_${id}_K followed by the constant's number, counting from 1.`,
          ...position,
        });
      }
      return;
    }

    if (name.startsWith('DIR_IN_')) {
      const inputIds = template.directionInputIds ?? [];
      if (!inputIds.includes(name.slice('DIR_IN_'.length))) {
        issues.push({
          message: `'${name}' is not a direction input in this template.${suggest(
            name,
            inputIds.map((inputId) => `DIR_IN_${inputId}`),
          )}`,
          ...position,
        });
      }
      return;
    }
    if (name.startsWith('DIR_')) {
      const ids = template.directionIds ?? [];
      const candidates = ids.map((directionId) => `DIR_IS_${directionId}`);
      if (!name.startsWith('DIR_IS_')) {
        issues.push({
          message: `'${name}' is not a valid direction value. Write DIR_IS_ followed by a direction id.${suggest(name, candidates)}`,
          ...position,
        });
      } else if (!ids.includes(name.slice('DIR_IS_'.length))) {
        issues.push({
          message: `'${name}' is not a direction in this template.${suggest(name, candidates)}`,
          ...position,
        });
      }
      return;
    }

    // STD_* is row-scoped (ADR-013 D4): it resolves from the standard selected
    // in the current row, so it has no meaning in a summary field.
    if (name.startsWith('STD_')) {
      const replacement = RETIRED_STANDARD_VARIABLES[name];
      if (replacement) {
        // Deliberately NOT phrased as an unknown name or a typo: the author
        // wrote something that used to be correct, and the fix is a rename,
        // not a correction. `suggest` is not called — its "Did you mean" would
        // frame a retirement as a spelling mistake.
        issues.push({
          message:
            `'${name}' has been replaced by '${replacement}', which reads the same value from the ` +
            `equipment's own constants instead of the conversion equation. Use '${replacement}'. ` +
            `Records already issued keep computing with '${name}' and are unaffected.`,
          ...position,
        });
        return;
      }

      // Shape only — existence is checked at record entry, where the row's
      // equipment is known. See STANDARD_CONSTANT_PATTERN.
      const isConstant = STANDARD_CONSTANT_PATTERN.test(name);
      if (!isConstant && name.startsWith('STD_K')) {
        issues.push({
          message:
            `'${name}' is not a valid equipment constant. Write STD_K followed by the constant's ` +
            `own number, counting from 1 — STD_K1, STD_K2, STD_K3 and so on.`,
          ...position,
        });
        return;
      }
      if (!isConstant && !STANDARD_VARIABLES.includes(name)) {
        issues.push({
          message: `'${name}' is not a valid reference standard value.${suggest(name, STANDARD_VARIABLES)}`,
          ...position,
        });
        return;
      }
      if (context !== 'row') {
        // ADR-017 D4 is explicit that STD_* in a block is a VALIDATION ERROR,
        // not a null: a block row is not a calibration point, so there is no
        // standard to resolve against, and silently yielding empty would let
        // a budget quietly compute from nothing.
        issues.push({
          message: context === 'block'
            ? `'${name}' refers to the reference standard of a single calibration point, which a report block row does not have.`
            : `'${name}' refers to the reference standard of a single row, which has no value in a summary field.`,
          ...position,
        });
      }
      return;
    }

    if (name.startsWith('SUMMARY_')) {
      const id = name.slice('SUMMARY_'.length);
      // ADR-017 D4: a block sees SUMMARY_*. ADR-010's invariant — a ROW formula
      // may not read a summary field that depends on the rows — is what this
      // `=== 'row'` states. Phase 49G narrowed it: a field built only from
      // typed data (`rowSummaryIds`) is computed before the rows, so it cannot
      // depend on a column formula and is allowed. Without `rowSummaryIds`
      // every field is refused, with the wording used before 49G.
      if (context === 'row') {
        const rowIds = template.rowSummaryIds;
        if (rowIds?.includes(id)) return;
        if (rowIds && !template.summaryFieldIds.includes(id)) {
          issues.push({
            message: `'${name}' is not a summary field in this template.${suggest(id, rowIds)}`,
            ...position,
          });
          return;
        }
        const refusal = 'Summary fields can only be used in other summary fields and report blocks, not in column formulas.';
        const reason = template.rowSummaryReasons?.[id] ?? 'is not built only from typed columns';
        issues.push({
          message: rowIds
            ? `${refusal} ${name} ${reason}, so it can't be used in a column formula. Only a summary built from typed columns can.`
            : refusal,
          ...position,
        });
        return;
      }
      if (!template.summaryFieldIds.includes(id)) {
        issues.push({
          message: `'${name}' is not a summary field in this template.${suggest(
            id,
            template.summaryFieldIds,
          )}`,
          ...position,
        });
      }
      return;
    }

    // ADR-017 D4: in block context the block's OWN columns resolve, for its
    // own row — the block's row axis. Checked before the measurement-column
    // lookup below so a block column never falls through to "not a column in
    // this template".
    const blockColumns = template.blockColumns ?? [];
    if (context === 'block' && blockColumns.includes(name)) return;

    // A plain column reference.
    if (!template.columns.includes(name)) {
      // Phase 49G: a column formula is offered only the summary fields it may read.
      const offeredSummaryIds = context !== 'row' ? template.summaryFieldIds : (template.rowSummaryIds ?? []);
      const known = [
        ...template.columns,
        ...offeredSummaryIds.map((id) => `SUMMARY_${id}`),
        ...(context === 'block' ? blockColumns : []),
      ];
      issues.push({
        message: `'${name}' is not a column in this template.${suggest(name, known)}`,
        ...position,
      });
      return;
    }

    // A MEASUREMENT column named directly outside row context has no single
    // value — one per calibration point — in either summary or block context.
    if (context !== 'row') {
      issues.push({
        message: `'${name}' is a column, which has no single value in ${contextNoun(context)}. Use a column aggregate such as col_mean(${name}).`,
        ...position,
      });
    }
  });

  return issues;
}

function syntaxIssue(error: unknown): ValidationIssue {
  if (error instanceof FormulaSyntaxError) {
    return { message: error.message, line: error.line, column: error.column };
  }
  return { message: error instanceof Error ? error.message : String(error) };
}

// ── Public: single expression ───────────────────────────────────────────────

/**
 * Validates one formula-bar expression (a formula column or a summary field).
 * Steps 1, 2, 3, 4 and 6.
 *
 * Phase 50D2: `textPlaceholder` marks one `{…}` of a report text block
 * (block context), the only place the report-text names are accepted.
 */
export function validateExpression(
  source: string,
  options: { context: FormulaContextKind; template: TemplateShape; textPlaceholder?: boolean },
): ExpressionValidationResult {
  let ast: ExpressionNode;
  try {
    ast = parseExpression(source);
  } catch (error) {
    return { issues: [syntaxIssue(error)] };
  }
  return {
    issues: resolveExpression(ast, {
      context: options.context,
      template: options.template,
      textPlaceholder: options.textPlaceholder,
    }),
    ast,
  };
}

// ── Public: custom functions ────────────────────────────────────────────────

export interface CustomFunctionValidationResult {
  issues: ValidationIssue[];
  /** Parsed definitions, in a safe evaluation order. Empty when any issue was found. */
  definitions: FunctionDefinitionNode[];
  /** Function names in dependency order (callees before callers). */
  evaluationOrder: string[];
}

/**
 * Validates the whole set of custom functions for a template: collisions (§4),
 * body isolation (§5, step 9), arity, and the call graph (step 7).
 */
export function validateCustomFunctions(
  sources: string[],
  template: Omit<TemplateShape, 'customFunctions'>,
): CustomFunctionValidationResult {
  const issues: ValidationIssue[] = [];
  const definitions: FunctionDefinitionNode[] = [];

  // ── 1. Parse each definition ──────────────────────────────────────────
  for (const source of sources) {
    try {
      definitions.push(parseFunctionDefinition(source));
    } catch (error) {
      issues.push(syntaxIssue(error));
    }
  }

  // ── 2. Collision rules (§4) ───────────────────────────────────────────
  const seen = new Set<string>();
  for (const def of definitions) {
    const position = { line: def.namePosition.line, column: def.namePosition.column };
    const { name } = def;

    if (isBuiltin(name)) {
      issues.push({ message: `'${name}' is a built-in function name and cannot be reused.`, ...position });
    } else if (isColumnAggregate(name)) {
      issues.push({ message: `'${name}' is a column aggregate name and cannot be reused.`, ...position });
    } else if (template.columns.includes(name)) {
      issues.push({ message: `'${name}' is already a column in this template and cannot be reused as a function name.`, ...position });
    } else if (isReservedPrefix(name)) {
      issues.push({ message: reservedPrefixMessage('A custom function name', name), ...position });
    } else if (seen.has(name)) {
      issues.push({ message: `A custom function named '${name}' is already defined.`, ...position });
    }
    seen.add(name);

    // Parameter collisions (§4).
    const seenParams = new Set<string>();
    def.params.forEach((param, i) => {
      const paramPosition = {
        line: def.paramPositions[i].line,
        column: def.paramPositions[i].column,
      };
      if (template.columns.includes(param)) {
        issues.push({ message: `Parameter '${param}' is already a column in this template. Choose a different name.`, ...paramPosition });
      } else if (isReservedPrefix(param)) {
        issues.push({ message: reservedPrefixMessage('A parameter name', param), ...paramPosition });
      } else if (seenParams.has(param)) {
        issues.push({ message: `Parameter '${param}' is listed more than once.`, ...paramPosition });
      }
      seenParams.add(param);
    });
  }

  // ── 3. Body isolation and call resolution (step 9) ────────────────────
  const shape: TemplateShape = {
    ...template,
    customFunctions: definitions.map((def) => ({ name: def.name, params: def.params })),
  };

  for (const def of definitions) {
    issues.push(
      ...resolveExpression(def.body, {
        context: 'row',
        template: shape,
        params: def.params,
        ownName: def.name,
      }),
    );
  }

  // ── 4. Call graph, topologically sorted; cycles rejected (step 7) ─────
  const edges = new Map<string, string[]>();
  for (const def of definitions) {
    const calls: string[] = [];
    walk(def.body, (node) => {
      if (node.type === 'Call' && definitions.some((d) => d.name === node.callee)) {
        calls.push(node.callee);
      }
    });
    edges.set(def.name, calls);
  }

  const sorted = topologicalSort(
    definitions.map((d) => d.name),
    edges,
  );
  if (sorted.cycle) {
    issues.push({
      message: `Custom functions call each other in a loop: ${sorted.cycle.join(' → ')}. Break the loop so each function only uses functions defined before it.`,
    });
  }

  return {
    issues,
    definitions: issues.length === 0 ? definitions : [],
    evaluationOrder: sorted.order,
  };
}

// ── Public: column dependency graph ─────────────────────────────────────────

export interface ColumnFormula {
  /** The column this formula produces, e.g. 'CAL_ERR'. */
  column: string;
  source: string;
}

export interface ColumnGraphValidationResult {
  issues: ValidationIssue[];
  /** Formula columns in dependency order (dependencies before dependents). */
  evaluationOrder: string[];
}

/**
 * Validates every formula column and the dependency graph between them
 * (step 8). A formula column referencing another formula column is legitimate;
 * a cycle is not.
 */
export function validateColumnFormulas(
  formulas: ColumnFormula[],
  template: TemplateShape,
): ColumnGraphValidationResult {
  const issues: ValidationIssue[] = [];
  const edges = new Map<string, string[]>();
  const formulaColumns = new Set(formulas.map((f) => f.column));

  for (const formula of formulas) {
    const result = validateExpression(formula.source, { context: 'row', template });
    issues.push(
      ...result.issues.map((issue) => ({
        ...issue,
        message: `${formula.column}: ${issue.message}`,
      })),
    );

    const dependencies: string[] = [];
    if (result.ast) {
      walk(result.ast, (node) => {
        if (node.type === 'Identifier' && formulaColumns.has(node.name)) {
          dependencies.push(node.name);
        }
      });
    }
    edges.set(formula.column, dependencies);
  }

  const sorted = topologicalSort(
    formulas.map((f) => f.column),
    edges,
  );
  if (sorted.cycle) {
    issues.push({
      message: `Column formulas depend on each other in a loop: ${sorted.cycle.join(' → ')}. Break the loop so each formula only uses values computed before it.`,
    });
  }

  return { issues, evaluationOrder: sorted.order };
}

// ── Topological sort ────────────────────────────────────────────────────────

export interface TopologicalSortResult {
  /** Dependencies first. Partial when a cycle was found. */
  order: string[];
  /** The names forming the first cycle found, closing back on the first entry. */
  cycle: string[] | null;
}

/**
 * Depth-first topological sort. `edges.get(x)` lists what `x` depends on, so
 * dependencies land ahead of dependents in `order`.
 *
 * Shared by the custom-function call graph (step 7) and the column dependency
 * graph (step 8) — the same machinery, as §5 anticipated.
 */
export function topologicalSort(
  nodes: string[],
  edges: Map<string, string[]>,
): TopologicalSortResult {
  const order: string[] = [];
  const state = new Map<string, 'visiting' | 'done'>();
  const stack: string[] = [];
  let cycle: string[] | null = null;

  const visit = (node: string): void => {
    if (cycle) return;
    const current = state.get(node);
    if (current === 'done') return;
    if (current === 'visiting') {
      const start = stack.indexOf(node);
      cycle = [...stack.slice(start), node];
      return;
    }

    state.set(node, 'visiting');
    stack.push(node);
    for (const dependency of edges.get(node) ?? []) {
      visit(dependency);
      if (cycle) return;
    }
    stack.pop();
    state.set(node, 'done');
    order.push(node);
  };

  for (const node of nodes) {
    visit(node);
    if (cycle) break;
  }

  return { order, cycle };
}

/** Every name the author may not reuse — useful for authoring-UI autocomplete. */
export const RESERVED_FUNCTION_NAMES = [
  ...Object.keys(BUILTIN_FUNCTIONS),
  ...COLUMN_AGGREGATES,
];
