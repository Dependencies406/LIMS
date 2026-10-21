# Phase 50D3B — The Excel's three automatic Remark rules: RESULT

Built 2026-10-16 in `C:\Users\seela\Desktop\LIMS-New` on `feature/trace-ui`. Nothing committed, nothing
stashed, no dev server started, no Firestore, no admin script, no dependency added.

**Outcome:** the new test failed first (40 of 44) and now passes 44/44. All 12 cases give exactly the
expected sentence, or nothing. On the 49I golden data, the Force template gives exactly the Excel's A158
(Tension) and A247 (Compression), checked against the workbook's cached cells as well. Full suite:
**184 files, 3387 tests, 0 failures; tsc 0**. No existing test was edited. The 50D3 files are now in
`docs/completed/`.

---

## 1. Pre-work

```
git branch
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

git worktree list
C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]

git status --porcelain   → 259 entries (saved at 2026-10-16 11:18:30; compared in §8)
```

Node processes:

| PID | Command line |
|---|---|
| 13328 | `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev` |
| 11996 | `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` — listening on `[::1]:5173` |
| 10492, 21544 | `"C:\Program Files\nodejs\\node.exe" "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y" "@modelcontextprotocol/server-pdf" "--stdio"` (PDF viewer plugin) |
| 6528, 8844 | `"node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio` |

The dev server runs from `C:\Users\seela\Desktop\LIMS-New`, and nothing runs from `LIMS-New-Backup`.
It was already running and was not touched.

**Baseline** (before any edit, `npm test`): `Test Files 183 passed (183)`, `Tests 3343 passed (3343)`;
`npx tsc --noEmit` exit 0.

**Search: POINTS_WHERE / CROSSOVER_POINT in src/** — no hit anywhere (no custom function, column, input or
summary id, in code or in any fixture). Nothing to stop on.

**Search: isTextFunction / textFunctionArity / callTextFunction in src/**

| Hit | Use |
|---|---|
| `formula/textFunctions.ts:38` (TEXT_FUNCTION_ARITY), `:67`, `:72`, `:112` | the definitions (line numbers before this phase) |
| `formula/evaluator.ts:37-38` (import), `:652`, `:654` | the text-function branch in evaluateCall |
| `formula/validator.ts:35`, `:38` (import), `:367`, `:369` | the text-function branch in resolveExpression |

No list shown to users (help, autocomplete, the variable list) reads `TEXT_FUNCTION_ARITY` or these
functions. So no user-facing list gains the new names, and none was changed.

## 2. Task 1 — failing first, then passing

`src/services/__tests__/phase50d3bAutomaticRemark.test.ts`, run before any source edit:

```
 Test Files  1 failed (1)
      Tests  40 failed | 4 passed (44)
```

Why the 40 failed:
- A, B, D and E: Verify gave `Unknown function 'CROSSOVER_POINT'.`, and `'M_PT' is a column, which has no
  single value in a report block…` for every bare column argument. At run time every placeholder with one of
  the functions became a marker.
- C: `isColumnTextFunction`, `columnTextFunctionArity`, `pointsWhere`, `crossoverPoint` and
  `standardEquipmentId` were not exported yet (TypeError: … is not a function).
- E: its template also carries the REM block, which used the then-unknown CROSSOVER_POINT.

The 4 that passed before the code existed:
- the string check (en dash U+2013, ASCII apostrophe, no line break in REM, the fixture's CMC formula);
- three invalid-computation checks (FLAG "x"; arguments that are not two names; STD not a key). Before the
  code these passed only because `Unknown function` is also an invalid computation. They now pass through
  the new code.

One correction to the test itself before that run, not to any code: the file tool turned the `\u2013` and
`\u0027` escapes I wrote into literal characters, and the literal `'` broke a string. Those assertions now
build the characters with `String.fromCharCode(0x2013 / 0x27 / 0x2019)`. A byte check confirmed that S1
holds U+2013 (bytes e2 80 93) and that there is no U+2019 anywhere in the file.

After Task 2:
```
 Test Files  1 passed (1)
      Tests  44 passed (44)
```

**The Excel, checked directly** (not just through the prompt): I read `docs/reference/FORCE_RECORD_FINAL.xlsm`
sheet Report with Python's standard `zipfile` (openpyxl is not installed and was not added).
- W142 = W230 = `2`; W143 and W231 have no value (no crossover); W145 = W233 = `0`.
- A158 = A247 = `Remark:  Points within 20–100 % … supplementary information.`
- Compared byte for byte, A158 equals `LINE([S1])` (True; its only non-ASCII character is U+2013).
- W147's formula is the one the prompt describes, part for part.

## 3. Source files changed

Counts are this phase's own lines, compared with the copies taken at session start.

| File | Lines (now) | +/− | Why |
|---|---|---|---|
| `src/modules/recorder/formula/textFunctions.ts` | 18-31 (header), 48 (import), 144-278 | +151 −1 | the two functions, their name test / arity / example, the equipment split |
| `src/modules/recorder/formula/evaluator.ts` | 37-40 (import), 660-672 | +17 −0 | dispatch in evaluateCall, next to the text-function branch |
| `src/modules/recorder/formula/validator.ts` | 34-37 (import), 365-404 | +44 −0 | Verify in resolveExpression: two bare column names in a text placeholder; refused elsewhere |
| `docs/FORMULA_REFERENCE.md` | 791-792 | +2 −0 | one line per function, English and Thai, with an example (appended) |

Both edited code files needed one change outside the function the constraint names: their import list,
because the new names cannot be called without importing them. See §7.

Line endings are kept: validator.ts is still all-CRLF (CR = LF = 982); the other files are LF only.
`evaluator.ts` changes nothing else: the new branch sits after the text-function branch and before the
custom-function lookup, under the same condition (`block` context, `textPlaceholder`, not in a function
body). So outside a text placeholder the two names fall through to the custom functions exactly as
before, and E shows a custom function named POINTS_WHERE still working in a column formula.

The code below is copied from the files as they are now.


### The two functions (textFunctions.ts:144-278)

```ts
// ── Phase 50D3B: POINTS_WHERE and CROSSOVER_POINT ───────────────────────────

/** The two functions that take column names, with example arguments for Verify's message. */
const COLUMN_TEXT_FUNCTION_EXAMPLES: Record<string, [string, string]> = {
  POINTS_WHERE: ['M_PT', 'M_NA'],
  CROSSOVER_POINT: ['M_PT', 'M_STD'],
};

export function isColumnTextFunction(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(COLUMN_TEXT_FUNCTION_EXAMPLES, name);
}

/** How many column names POINTS_WHERE or CROSSOVER_POINT takes: always 2. */
export function columnTextFunctionArity(_name: string): number {
  return 2;
}

/** Two column names to show in Verify's message, e.g. ['M_PT', 'M_STD']. */
export function columnTextFunctionExample(name: string): [string, string] {
  return COLUMN_TEXT_FUNCTION_EXAMPLES[name];
}

type Rows = ReadonlyArray<Record<string, CellValue>>;

/** POINTS_WHERE or CROSSOVER_POINT over the block context's rows, given the bare column names. */
export function callColumnTextFunction(name: string, rows: Rows, ptColumn: string, otherColumn: string): string {
  if (name === 'POINTS_WHERE') return pointsWhere(rows, ptColumn, otherColumn);
  if (name === 'CROSSOVER_POINT') return crossoverPoint(rows, ptColumn, otherColumn);
  throw invalidComputation(`Unknown function '${name}'.`);
}

/**
 * The PT of every row whose FLAG is the number 1, in row order, each as
 * NUMTEXT writes it, joined with ", ". A FLAG of any other number skips the
 * row (0 is "not flagged"); an empty FLAG is awaiting input and text is an
 * error. PT is read only in a flagged row. "" when no row is flagged.
 */
export function pointsWhere(rows: Rows, ptColumn: string, flagColumn: string): string {
  const call = `POINTS_WHERE(${ptColumn}, ${flagColumn})`;
  requireRowsAndColumns(call, rows, [ptColumn, flagColumn]);
  const points: string[] = [];
  for (const row of rows) {
    const flag = row[flagColumn];
    if (isBlankCell(flag)) {
      throw awaitingInput(`${flagColumn} is not filled in for every row yet.`);
    }
    if (typeof flag !== 'number') {
      throw invalidComputation(`${call} needs a number (1 or 0) in ${flagColumn}, but ${flagColumn} contains text.`);
    }
    if (flag !== 1) continue;
    points.push(numberText(readPoint(call, row, ptColumn)));
  }
  return points.join(', ');
}

/**
 * For rows 2…n in order, the first row whose PT equals the PT of the row
 * before it and whose STD equipment differs from that row's (the Excel's
 * W143: the same point, measured with another load cell). Another equation
 * of the same equipment does not count. Its PT as NUMTEXT writes it, or ""
 * when there is none. STD is read only where two neighbouring points are
 * equal.
 */
export function crossoverPoint(rows: Rows, ptColumn: string, stdColumn: string): string {
  const call = `CROSSOVER_POINT(${ptColumn}, ${stdColumn})`;
  requireRowsAndColumns(call, rows, [ptColumn, stdColumn]);
  for (let i = 1; i < rows.length; i++) {
    const before = readPoint(call, rows[i - 1], ptColumn);
    const point = readPoint(call, rows[i], ptColumn);
    if (point !== before) continue;
    if (readEquipment(call, rows[i], stdColumn) !== readEquipment(call, rows[i - 1], stdColumn)) {
      return numberText(point);
    }
  }
  return '';
}

/**
 * The equipment of a standard cell: the text before the first "::" of
 * "<equipmentId>::<equationId>", or null when the cell is not such a key.
 * Written here because the formula module imports nothing from services/;
 * the same split as referenceStandardVariables.parseStandardKey, which a
 * test asserts.
 */
export function standardEquipmentId(cell: CellValue): string | null {
  if (typeof cell !== 'string') return null;
  const index = cell.indexOf('::');
  if (index <= 0) return null;
  if (cell.slice(index + 2) === '') return null;
  return cell.slice(0, index);
}

function isBlankCell(cell: CellValue): boolean {
  return cell === null || cell === undefined || cell === '';
}

/** As the column aggregates: no rows is awaiting input; a column in no row is an authoring mistake. */
function requireRowsAndColumns(call: string, rows: Rows, columns: string[]): void {
  if (rows.length === 0) {
    throw awaitingInput(`${call} has no rows to work with yet.`);
  }
  for (const column of columns) {
    if (!rows.some((row) => Object.prototype.hasOwnProperty.call(row, column))) {
      throw invalidComputation(`'${column}' is not a known column.`);
    }
  }
}

function readPoint(call: string, row: Record<string, CellValue>, column: string): number {
  const cell = row[column];
  if (isBlankCell(cell)) {
    throw awaitingInput(`${column} is not filled in for every row ${call} reads yet.`);
  }
  if (typeof cell !== 'number' || !Number.isFinite(cell)) {
    throw invalidComputation(`${call} needs a number in ${column}, but ${column} contains ${describe(cell as FormulaValue)}.`);
  }
  return cell;
}

function readEquipment(call: string, row: Record<string, CellValue>, column: string): string {
  const cell = row[column];
  if (isBlankCell(cell)) {
    throw awaitingInput(`No reference standard has been selected for every row ${call} compares yet.`);
  }
  const equipment = standardEquipmentId(cell);
  if (equipment === null) {
    throw invalidComputation(`${call} needs a reference standard in ${column}, but a row holds '${String(cell)}'.`);
  }
  return equipment;
}

/** A number as NUMTEXT writes it. */
function numberText(x: number): string {
  return writeDecimal(asRecorded(x));
}
```

### The evaluator branch (evaluator.ts:660-672, in evaluateCall)

```ts
  // Phase 50D3B: POINTS_WHERE and CROSSOVER_POINT, under the same condition.
  // Their arguments are bare COLUMN names, as for a column aggregate, read
  // over the block context's rows — never evaluated as values. No event.
  if (context.kind === 'block' && context.textPlaceholder && !locals && isColumnTextFunction(callee)) {
    const [first, second] = node.args;
    if (node.args.length !== 2 || first.type !== 'Identifier' || second.type !== 'Identifier') {
      const [ptExample, otherExample] = columnTextFunctionExample(callee);
      throw invalidComputation(
        `${callee} takes exactly two column names, for example ${callee}(${ptExample}, ${otherExample}).`,
      );
    }
    return callColumnTextFunction(callee, context.rows, first.name, second.name);
  }
```

### The validator branch (validator.ts:365-404, in resolveExpression)

```ts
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
```

## 4. The REM block text, exactly as used in the test (one line, for 50H to paste)

Text block id `REM`, kind text. 1185 characters, no line break:

```text
{"Remark: " if (col_sum(M_B20) >= 1 and col_sum(M_B20) < 5) or (CROSSOVER_POINT(M_PT, M_STD) != "") or (col_sum(M_NA) > 0) or REMARK != "" else ""}{" Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information." if col_sum(M_B20) >= 1 and col_sum(M_B20) < 5 else ""}{" In accordance with ISO 7500-1 multi-range verification, the two " if CROSSOVER_POINT(M_PT, M_STD) != "" else ""}{CROSSOVER_POINT(M_PT, M_STD)}{" " if CROSSOVER_POINT(M_PT, M_STD) != "" else ""}{DIR_UNIT if CROSSOVER_POINT(M_PT, M_STD) != "" else ""}{" calibration points define the crossover between the low-capacity and high-capacity load cells." if CROSSOVER_POINT(M_PT, M_STD) != "" else ""}{" Measurement results at the " if col_sum(M_NA) > 0 else ""}{POINTS_WHERE(M_PT, M_NA)}{" " if col_sum(M_NA) > 0 else ""}{DIR_UNIT if col_sum(M_NA) > 0 else ""}{" point" if col_sum(M_NA) > 0 else ""}{"s" if col_sum(M_NA) > 1 else ""}{" lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results." if col_sum(M_NA) > 0 else ""}{" " if REMARK != "" else ""}{REMARK}
```

It needs the two helper columns at the END of section M (as in the test):

| id | type | expression |
|---|---|---|
| `B20` | formula | `1 if M_PT > 0 and M_PT < 0.2 * SUMMARY_FN else 0` |
| `NA` | formula | `1 if M_PT > 0 and M_CMC == "-" else 0` |

How it reads, part by part: one placeholder writes "Remark: " when any rule applies or there is a free
remark. Each sentence then starts with one space, so the line is "Remark:  " + the sentences joined by
single spaces, with no trailing space — the Excel's A158 after TRIM. The 12 cases and the golden data prove
this string, and only this string. If 50H changes any character, the test must be run again on the new text.

## 5. git diff --stat, and the new test file

`git diff --stat` for the tracked files this phase edited. It compares against HEAD, so it also counts the
earlier uncommitted phases in those files. This phase's own lines are in §3.

```
 docs/FORMULA_REFERENCE.md                 | 114 ++++++++++--
 src/modules/recorder/formula/evaluator.ts | 134 +++++++++++++-
 src/modules/recorder/formula/validator.ts | 285 ++++++++++++++++++++++++++++--
 3 files changed, 496 insertions(+), 37 deletions(-)
```

`textFunctions.ts` is untracked (from Phase 50D2), so it is not in the stat. The whole working tree is
`77 files changed, 7535 insertions(+), 1591 deletions(-)` against HEAD, almost all of it from earlier phases.

The new test file, `src/services/__tests__/phase50d3bAutomaticRemark.test.ts` (44 tests), is in full at the
end of this file.

## 6. Totals after

```
npm test
 Test Files  184 passed (184)
      Tests  3387 passed (3387)        (3343 + 44)
npx tsc --noEmit  → exit 0
```

Task 3, run unedited and passing in that same run:
```
 ✓ src/services/__tests__/blockContextIsolation.test.ts (40 tests)
 ✓ src/services/__tests__/standardNamespaceIsolation.test.ts (20 tests)
 ✓ src/services/__tests__/phase50d2CertificateText.test.ts (63 tests)
 ✓ src/services/__tests__/phase50d3FreeRemark.test.ts (34 tests)
 ✓ src/services/__tests__/phase49iForceTemplate.test.ts (38 tests)
```
`phase50d2CertificateText.test.ts` still matches its two SHA-256 values for committed documents, so a
template that does not use the new functions still commits exactly the same document.

**Test files changed:** only the new one. Listing every file under `src/`, `docs/`, `scripts/`,
`firestore.rules` and `package.json` modified after 2026-10-16 11:18:30 gives exactly `textFunctions.ts`,
`evaluator.ts`, `validator.ts`, `docs/FORMULA_REFERENCE.md` and the new test file. (The two moved 50D3 files
keep their old dates.)

## 7. What in the prompt proved wrong, or differs

1. **Constraints:** "evaluator.ts (evaluateCall only), validator.ts (resolveExpression only)". Both files
   also needed their import list changed (evaluator.ts:37-40, validator.ts:34-37). The task cannot be done
   without that. Nothing else outside those two functions changed. I did not stop over it: it is the same
   kind of import addition you approved in 50D3, and it changes no behaviour by itself.
2. **The design vs the Excel, when the reporting unit is blank.** The Excel writes the unit as
   `IF(RawData!F13="",""," "&F13)`, so a blank unit drops both the space and the unit. The design's
   `{" " if CX else ""}{DIR_UNIT if CX else ""}` gives `[unresolved: …]` instead, which blocks Approve. That
   only matters for a direction with no reporting unit. I think the marker is the safer of the two; it is
   your call for 50H. The 12 cases and the golden data all have a unit.
3. **Q3 vs the Excel.** The Excel's W145/W146 count only points BELOW the accredited minimum
   (`< W144`, W144 = 1). The app (Q3) also counts points above 247,000 N (case 10). That is your decision,
   not a mistake; it is noted because the Excel has no such sentence for an upper limit.
4. Every line reference in "Verified by the planner" matched the files: evaluator :379-387, :418, :537-546,
   :583, :613, :622-632, :652, :705-757; validator :289, :298, :306-347, :361-379, :400, :423, :133-139;
   textFunctions :38, :67, :72, :81, :112, :186, :191; mockup :421, :481-485, :575-598;
   referenceStandardVariables :222-240; the fixture's PT/STD, CMC, FN and cmc. The cached Excel values in
   "Context" are right (§2). Numbers such as 0.2 × 100 = 20 come out exact in JavaScript (checked), so
   case 4's "20 is not below 20 % of 100" holds.

Behaviour to know (as designed):
- `POINTS_WHERE` counts a row only when FLAG is exactly the number 1; any other number skips it, and text
  is an error.
- `CROSSOVER_POINT` reads PT for every neighbouring pair up to the first crossover, but reads STD only where
  the two points are equal. A wrong or empty standard on a row that is never compared does not show here;
  the row's own STD_* formulas still report it.
- Both read `rows` as evaluateMockup gives them: the rows that hold data, in order. A blank row left
  between two points therefore does not break a crossover pair.
- Points print as NUMTEXT does, not as the Excel's `#,##0.###`. They differ only with more than 3 decimals,
  e.g. 0.0005 prints `0.0005` (Excel: `0.001`) — the agreed default, and case 11.

## 8. git status compared with the start

Before: 259 entries. After (before this file): 260. Diffing the two `git status --porcelain` lists:

```
< ?? docs/PHASE_50D3_PROMPT_FREE_REMARK.md
< ?? docs/PHASE_50D3_RESULT.md
> ?? docs/completed/PHASE_50D3_PROMPT_FREE_REMARK.md
> ?? docs/completed/PHASE_50D3_RESULT.md
> ?? src/services/__tests__/phase50d3bAutomaticRemark.test.ts
```
plus this file, `?? docs/PHASE_50D3B_RESULT.md`. evaluator.ts, validator.ts and FORMULA_REFERENCE.md were
already ` M`, and textFunctions.ts already `??`, so their status lines did not change.

**Files moved in Task 4:** `docs/PHASE_50D3_PROMPT_FREE_REMARK.md` and `docs/PHASE_50D3_RESULT.md` →
`docs/completed/` (both untracked, so a plain move; no file of that name was there before). No other
closed-phase file was in the `docs/` root. It now holds only `FORMULA_REFERENCE.md`, `PHASE_50_STATUS.md`,
`PHASE_50D3B_PROMPT_AUTOMATIC_REMARK.md` and this file.

---

## Appendix — src/services/__tests__/phase50d3bAutomaticRemark.test.ts

```ts
/**
 * phase50d3bAutomaticRemark.test.ts
 *
 * Phase 50D3B Task 1 — the gate, written before the code. The Excel's three
 * automatic Remark sentences (sheet Report, W142–W147 → A158 / A247), written
 * as one report text block with two new report-text-only functions that take
 * bare column names:
 *
 *   POINTS_WHERE(PT, FLAG)     the PT of every row whose FLAG is 1, as NUMTEXT
 *                              writes it, joined with ", "
 *   CROSSOVER_POINT(PT, STD)   the first PT equal to the row before's, measured
 *                              with another piece of equipment, as NUMTEXT
 *
 *   A. twelve cases on a small one-direction template, each sentence exact
 *   B. the Force template on the 49I golden inputs = the Excel's A158 / A247
 *   C. the two functions on their own: "" and the errors
 *   D. Verify
 *   E. a custom function of the same name still works in a column formula
 *
 * Everything goes through evaluateMockup / evaluate (block context),
 * verifyTemplate and the exported functions. The Force set-up is
 * phase50d2CertificateText.test.ts's.
 */

import { describe, it, expect } from 'vitest';
import type { RecordColumn, RecordRow, RecorderTemplate, ReportBlock, RoundEnvironment } from '../../types';
import { evaluate, parseExpression, FormulaEvaluationError, type CellValue } from '../../modules/recorder/formula';
import {
  columnTextFunctionArity,
  crossoverPoint,
  isColumnTextFunction,
  pointsWhere,
  standardEquipmentId,
} from '../../modules/recorder/formula/textFunctions';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey, parseStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_COLUMNS, FORCE_CUSTOM_FUNCTIONS, FORCE_TEMPLATE } from './fixtures/forceIso7500Template';

// ── The sentences (exact, from the prompt) ──────────────────────────────────

const S1 =
  'Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.';
const S2 = (p: string, u: string) =>
  'In accordance with ISO 7500-1 multi-range verification, the two ' + p + ' ' + u +
  ' calibration points define the crossover between the low-capacity and high-capacity load cells.';
const S3 = (list: string, u: string, s: string) =>
  'Measurement results at the ' + list + ' ' + u + ' point' + s +
  " lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results.";
const LINE = (parts: string[]) => (parts.length === 0 ? '' : 'Remark:  ' + parts.join(' '));

/** The Excel's cached A158 = A247 for the 49I golden data. */
const EXCEL_A158 = LINE([S1]);

// ── The REM block of "The design", one line ─────────────────────────────────

const C20 = 'col_sum(M_B20) >= 1 and col_sum(M_B20) < 5';
const CX = 'CROSSOVER_POINT(M_PT, M_STD) != ""';
const NA = 'col_sum(M_NA) > 0';

const REM_TEXT =
  `{"Remark: " if (${C20}) or (${CX}) or (${NA}) or REMARK != "" else ""}` +
  `{" ${S1}" if ${C20} else ""}` +
  `{" In accordance with ISO 7500-1 multi-range verification, the two " if ${CX} else ""}` +
  `{CROSSOVER_POINT(M_PT, M_STD)}` +
  `{" " if ${CX} else ""}` +
  `{DIR_UNIT if ${CX} else ""}` +
  `{" calibration points define the crossover between the low-capacity and high-capacity load cells." if ${CX} else ""}` +
  `{" Measurement results at the " if ${NA} else ""}` +
  `{POINTS_WHERE(M_PT, M_NA)}` +
  `{" " if ${NA} else ""}` +
  `{DIR_UNIT if ${NA} else ""}` +
  `{" point" if ${NA} else ""}` +
  `{"s" if col_sum(M_NA) > 1 else ""}` +
  `{" lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results." if ${NA} else ""}` +
  `{" " if REMARK != "" else ""}{REMARK}`;

const textBlock = (text: string, id = 'REM'): ReportBlock => ({
  id,
  label: 'Remark',
  order: 0,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
});
const REM_BLOCK = textBlock(REM_TEXT);

/** The two helper columns of "The design", added at the end of section M. */
const helperColumns = (firstOrder: number): RecordColumn[] => [
  { id: 'B20', label: 'Below 20 %', order: firstOrder, type: 'formula', expression: '1 if M_PT > 0 and M_PT < 0.2 * SUMMARY_FN else 0' },
  { id: 'NA', label: 'Not accredited', order: firstOrder + 1, type: 'formula', expression: '1 if M_PT > 0 and M_CMC == "-" else 0' },
];

const CMC_FUNCTION = FORCE_CUSTOM_FUNCTIONS.find((fn) => fn.name === 'cmc')!;
const CMC_EXPRESSION = FORCE_COLUMNS.find((column) => column.id === 'CMC')!.expression!;

it('the sentences use U+2013 EN DASH and the plain ASCII apostrophe; the REM text has no line break', () => {
  const EN_DASH = String.fromCharCode(0x2013);
  const APOSTROPHE = String.fromCharCode(0x27);
  const RIGHT_QUOTE = String.fromCharCode(0x2019);
  expect(S1).toContain(`20${EN_DASH}100`);
  expect([...S1].filter((ch) => ch === EN_DASH)).toHaveLength(1);
  expect(S3('x', 'u', '')).toContain(`laboratory${APOSTROPHE}s`);
  expect(S3('x', 'u', '')).not.toContain(RIGHT_QUOTE);
  expect(REM_TEXT).toContain(`20${EN_DASH}100`);
  expect(REM_TEXT).not.toContain(RIGHT_QUOTE);
  expect(REM_TEXT).not.toMatch(/[\r\n]/);
  // The fixture's CMC column, as the prompt quotes it.
  expect(CMC_EXPRESSION).toBe('"-" if M_PT == 0 else cmc(DIR_IS_T, M_PT * REPORT_TO_N)');
});

// ── A. The twelve cases ─────────────────────────────────────────────────────

const A = makeStandardKey('CAL-FRC-003', 'eq1');
const A2 = makeStandardKey('CAL-FRC-003', 'eq2');
const B = makeStandardKey('CAL-FRC-004', 'eq1');
const C = makeStandardKey('CAL-FRC-005', 'eq1');

function smallTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 'tpl50d3b',
    name: 'Remark rules',
    equipmentTypeId: 'e',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['T'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'M',
        label: 'Measurement',
        order: 0,
        columns: [
          { id: 'PT', label: 'Cal. point', order: 0, type: 'number' },
          { id: 'STD', label: 'Standard', order: 1, type: 'standard' },
          { id: 'CMC', label: 'CMC (%)', order: 2, type: 'formula', expression: CMC_EXPRESSION },
          ...helperColumns(3),
        ],
      },
    ],
    summaryFields: [{ id: 'FN', label: 'Highest point F_N', type: 'number', expression: 'col_max(M_PT)' }],
    customFunctions: [CMC_FUNCTION],
    recordInputs: [{ id: 'TENS', label: 'Tension performed', type: 'checkbox' }],
    directions: [{ id: 'T', label: 'Tension', enabledBy: 'TENS' }],
    reportBlocks: [REM_BLOCK],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u',
    updatedBy: 'u',
    ...overrides,
  } as RecorderTemplate;
}

type Unit = 'kN' | 'N';

function smallEnv(unit: Unit) {
  return environmentToEnvMap(
    [],
    unit,
    { uucResolution: '0.01', uucUnit: 'N' },
    { checkboxIds: ['TENS'], values: { TENS: true } },
    { directionIds: ['T'], current: 'T' },
  );
}

const rowsOfPoints = (points: Array<[number, string]>): RecordRow[] => points.map(([pt, std]) => ({ M_PT: pt, M_STD: std }));

function remText(template: RecorderTemplate, unit: Unit, points: Array<[number, string]>, remark: string) {
  const result = evaluateMockup(template, rowsOfPoints(points), smallEnv(unit), {}, {}, {
    DIR_NAME: 'Tension',
    DIR_UNIT: unit,
    UUC_UNIT: 'N',
    REMARK: remark,
  });
  return result.texts!.REM;
}

const CASE_1: Array<[number, string]> = [[0, A], [20, A], [40, A], [60, A], [80, A], [100, A]];

const CASES: Array<[string, Unit, Array<[number, string]>, string, string]> = [
  ['1. no rule applies', 'kN', CASE_1, '', ''],
  ['2. two points below 20 %', 'kN', [[0, A], [5, A], [10, A], [20, A], [50, A], [100, A]], '', LINE([S1])],
  ['3. five points below 20 %: no sentence', 'kN', [[0, A], [2, A], [4, A], [6, A], [8, A], [10, A], [50, A], [100, A]], '', ''],
  ['4. 20 is not below 20 % of 100', 'kN', [[0, A], [20, A], [50, A], [100, A]], '', ''],
  ['5. crossover at 50', 'kN', [[0, A], [20, A], [50, A], [50, B], [100, B]], '', LINE([S2('50', 'kN')])],
  ['6. same equipment, another equation: no crossover', 'kN', [[0, A], [20, A], [50, A], [50, A2], [100, A2]], '', ''],
  ['7. only the first crossover is named', 'kN', [[0, A], [20, A], [50, A], [50, B], [80, B], [80, C], [100, C]], '', LINE([S2('50', 'kN')])],
  ['8. N, thousands comma', 'N', [[0, A], [1000, A], [2000, A], [2000, B], [5000, B]], '', LINE([S2('2,000', 'N')])],
  ['9. one point below 1 N: not accredited', 'N', [[0, A], [0.9, A], [1, A], [2, A], [3, A], [4, A]], '', LINE([S3('0.9', 'N', '')])],
  ['10. two points above 247,000 N', 'kN', [[0, A], [100, A], [200, A], [250, A], [300, A]], '', LINE([S3('250, 300', 'kN', 's')])],
  [
    '11. all three rules and a free remark',
    'kN',
    [[0, A], [0.0005, A], [2, A], [50, A], [50, B], [100, B], [250, B]],
    'Grip replaced.',
    LINE([S1, S2('50', 'kN'), S3('0.0005, 250', 'kN', 's'), 'Grip replaced.']),
  ],
  ['12. only the free remark', 'kN', CASE_1, 'Grip replaced.', 'Remark:  Grip replaced.'],
];

describe('A. the three rules on a small one-direction template', () => {
  it('the template verifies clean', () => {
    expect(verifyTemplate(smallTemplate())).toEqual([]);
  });

  it.each(CASES)('%s', (_name, unit, points, remark, expected) => {
    expect(remText(smallTemplate(), unit, points, remark)).toEqual({ text: expected, unresolved: [] });
  });
});

// ── B. The Force template on the 49I golden inputs ──────────────────────────

type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function equationIdOf(equation: string): string {
  return equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(standard.equipmentId, equationIdOf(standard.equation));
}

const STANDARDS: StandardsById = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    standardKey(name),
    { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
  ]),
);

function rowsOf(direction: DirectionName): RecordRow[] {
  return EXCEL.directions[direction].rows.map(({ input }) => {
    const row: RecordRow = { M_STD: standardKey(input.STD) };
    for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
    return row;
  });
}

function environment(): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  (Object.keys(EXCEL.directions) as DirectionName[]).forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds;
}

const ALL_TICKED: Record<string, boolean> = Object.fromEntries(recordCheckboxIds(FORCE_TEMPLATE).map((id) => [id, true]));

function zerosOf(direction: DirectionName): Record<string, string> {
  const zeros = EXCEL.directions[direction].residualZero;
  return { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) };
}

function forceEnv(direction: DirectionName) {
  return environmentToEnvMap(
    environment(),
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(FORCE_TEMPLATE), values: ALL_TICKED },
    {
      directionIds: directionIds(FORCE_TEMPLATE),
      current: DIRECTION_ID[direction],
      inputs: { ids: directionInputIds(FORCE_TEMPLATE), values: zerosOf(direction) },
    },
  );
}

/** The Force fixture with B20 and NA appended to section M and the REM block — in the test only. */
const FORCE_WITH_REM: RecorderTemplate = {
  ...FORCE_TEMPLATE,
  sections: [{ ...FORCE_TEMPLATE.sections[0], columns: [...FORCE_COLUMNS, ...helperColumns(FORCE_COLUMNS.length)] }],
  reportBlocks: [REM_BLOCK],
};

describe("B. the Force template on the 49I golden inputs gives the Excel's A158 / A247", () => {
  it('Verify accepts it', () => {
    expect(verifyTemplate(FORCE_WITH_REM)).toEqual([]);
  });

  it.each(['Tension', 'Compression'] as DirectionName[])('%s', (direction) => {
    const result = evaluateMockup(FORCE_WITH_REM, rowsOf(direction), forceEnv(direction), STANDARDS, {}, {
      DIR_NAME: direction,
      DIR_UNIT: EXCEL.job.reportUnit,
      UUC_UNIT: EXCEL.job.uucUnit,
      REMARK: '',
    });
    // The Excel's W142 = W230 = 2, no crossover, no non-accredited point.
    expect(result.summary.FN).toEqual({ value: 50 });
    expect(result.rows.map((row) => row.M_B20.value)).toEqual([0, 1, 1, 0, 0, 0, 0, 0, 0, 0]);
    expect(result.rows.map((row) => row.M_NA.value)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(result.texts).toEqual({ REM: { text: EXCEL_A158, unresolved: [] } });
    expect(EXCEL_A158).toBe(
      'Remark:  Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.',
    );
  });
});

// ── C. The functions on their own ───────────────────────────────────────────

function run(expression: string, rows: Array<Record<string, CellValue>>) {
  return evaluate(parseExpression(expression), {
    kind: 'block',
    block: {},
    rows,
    env: {},
    summary: {},
    customFunctions: {},
    textPlaceholder: {},
  });
}

function errorOf(action: () => unknown): FormulaEvaluationError {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(FormulaEvaluationError);
    return error as FormulaEvaluationError;
  }
  throw new Error('expected an error');
}

describe('C. POINTS_WHERE', () => {
  it('names, arity 2', () => {
    expect(isColumnTextFunction('POINTS_WHERE')).toBe(true);
    expect(isColumnTextFunction('CROSSOVER_POINT')).toBe(true);
    expect(isColumnTextFunction('FIXED')).toBe(false);
    expect(isColumnTextFunction('col_sum')).toBe(false);
    expect(columnTextFunctionArity('POINTS_WHERE')).toBe(2);
    expect(columnTextFunctionArity('CROSSOVER_POINT')).toBe(2);
  });

  it('the flagged points in row order, as NUMTEXT writes them; 0 is skipped', () => {
    const rows = [
      { M_PT: 1, M_F: 1 },
      { M_PT: 2, M_F: 0 },
      { M_PT: 2.5, M_F: 1 },
      { M_PT: 1234.5, M_F: 1 },
    ];
    expect(run('POINTS_WHERE(M_PT, M_F)', rows)).toBe('1, 2.5, 1,234.5');
    expect(pointsWhere(rows, 'M_PT', 'M_F')).toBe('1, 2.5, 1,234.5');
  });

  it('no flagged row → ""', () => {
    expect(run('POINTS_WHERE(M_PT, M_F)', [{ M_PT: 1, M_F: 0 }, { M_PT: 2, M_F: 0 }])).toBe('');
  });

  it('FLAG empty in a row → awaiting input', () => {
    expect(errorOf(() => run('POINTS_WHERE(M_PT, M_F)', [{ M_PT: 1, M_F: 1 }, { M_PT: 2, M_F: null }])).kind).toBe('awaiting-input');
  });

  it('FLAG "x" → invalid computation', () => {
    expect(errorOf(() => run('POINTS_WHERE(M_PT, M_F)', [{ M_PT: 1, M_F: 'x' }])).kind).toBe('invalid-computation');
  });

  it('PT empty or text in a flagged row → awaiting input / invalid computation; in an unflagged row it is not read', () => {
    expect(errorOf(() => run('POINTS_WHERE(M_PT, M_F)', [{ M_PT: null, M_F: 1 }])).kind).toBe('awaiting-input');
    expect(errorOf(() => run('POINTS_WHERE(M_PT, M_F)', [{ M_PT: '-', M_F: 1 }])).kind).toBe('invalid-computation');
    expect(run('POINTS_WHERE(M_PT, M_F)', [{ M_PT: null, M_F: 0 }, { M_PT: 3, M_F: 1 }])).toBe('3');
  });

  it('no rows → awaiting input; a column in no row → invalid computation', () => {
    expect(errorOf(() => run('POINTS_WHERE(M_PT, M_F)', [])).kind).toBe('awaiting-input');
    const unknown = errorOf(() => run('POINTS_WHERE(M_PT, M_ZZ)', [{ M_PT: 1, M_F: 1 }]));
    expect(unknown.kind).toBe('invalid-computation');
    expect(unknown.message).toBe("'M_ZZ' is not a known column.");
  });

  it('arguments that are not two column names → invalid computation', () => {
    expect(errorOf(() => run('POINTS_WHERE(M_PT)', [{ M_PT: 1, M_F: 1 }])).kind).toBe('invalid-computation');
    expect(errorOf(() => run('POINTS_WHERE(M_PT * 2, M_F)', [{ M_PT: 1, M_F: 1 }])).kind).toBe('invalid-computation');
  });
});

describe('C. CROSSOVER_POINT', () => {
  it('no equal neighbours → ""; one row → ""', () => {
    expect(run('CROSSOVER_POINT(M_PT, M_STD)', rowsOfPoints([[0, A], [10, A], [20, B]]))).toBe('');
    expect(run('CROSSOVER_POINT(M_PT, M_STD)', rowsOfPoints([[10, A]]))).toBe('');
  });

  it('the first equal pair measured with other equipment, as NUMTEXT writes it', () => {
    const rows = rowsOfPoints([[0, A], [1500, A], [1500, A2], [1500, B], [3000, B], [3000, C]]);
    expect(run('CROSSOVER_POINT(M_PT, M_STD)', rows)).toBe('1,500');
    expect(crossoverPoint(rows, 'M_PT', 'M_STD')).toBe('1,500');
  });

  it('equal PT with STD empty → awaiting input', () => {
    const error = errorOf(() => run('CROSSOVER_POINT(M_PT, M_STD)', [{ M_PT: 5, M_STD: A }, { M_PT: 5, M_STD: '' }]));
    expect(error.kind).toBe('awaiting-input');
    expect(error.message).toMatch(/^No reference standard has been selected/);
  });

  it('STD that is not a key in a compared pair → invalid computation ("no-key", "::eq")', () => {
    expect(errorOf(() => run('CROSSOVER_POINT(M_PT, M_STD)', [{ M_PT: 5, M_STD: A }, { M_PT: 5, M_STD: 'no-key' }])).kind).toBe(
      'invalid-computation',
    );
    expect(errorOf(() => run('CROSSOVER_POINT(M_PT, M_STD)', [{ M_PT: 5, M_STD: '::eq' }, { M_PT: 5, M_STD: A }])).kind).toBe(
      'invalid-computation',
    );
  });

  it('PT empty in a compared pair → awaiting input', () => {
    expect(errorOf(() => run('CROSSOVER_POINT(M_PT, M_STD)', [{ M_PT: 5, M_STD: A }, { M_PT: null, M_STD: B }])).kind).toBe(
      'awaiting-input',
    );
  });

  it('no rows → awaiting input; a column in no row → invalid computation', () => {
    expect(errorOf(() => run('CROSSOVER_POINT(M_PT, M_STD)', [])).kind).toBe('awaiting-input');
    const unknown = errorOf(() => run('CROSSOVER_POINT(M_PT, M_ZZ)', rowsOfPoints([[5, A]])));
    expect(unknown.kind).toBe('invalid-computation');
    expect(unknown.message).toBe("'M_ZZ' is not a known column.");
  });

  it.each(['CAL-FRC-003::eq1', 'X::a::b', '::eq', 'X::', 'no-key', '', 'CAL-FRC-004 - Tensile::x'])(
    'the local equipment split agrees with parseStandardKey for %j',
    (key) => {
      expect(standardEquipmentId(key)).toBe(parseStandardKey(key)?.equipmentId ?? null);
    },
  );

  it('"X::a::b" and "X::c" are the same equipment; "X::a::b" and "Y::a" are not', () => {
    expect(run('CROSSOVER_POINT(M_PT, M_STD)', [{ M_PT: 5, M_STD: 'X::a::b' }, { M_PT: 5, M_STD: 'X::c' }])).toBe('');
    expect(run('CROSSOVER_POINT(M_PT, M_STD)', [{ M_PT: 5, M_STD: 'X::a::b' }, { M_PT: 5, M_STD: 'Y::a' }])).toBe('5');
  });
});

// ── D. Verify ───────────────────────────────────────────────────────────────

const messagesOf = (template: RecorderTemplate) => verifyTemplate(template).map((issue) => issue.message);
const NAMES = ['POINTS_WHERE', 'CROSSOVER_POINT'] as const;

describe('D. Verify', () => {
  it('REM in a text block: no issue', () => {
    expect(messagesOf(smallTemplate())).toEqual([]);
  });

  it.each(NAMES)('%s in a column formula, a summary field and a table block: report text only', (name) => {
    const base = smallTemplate();
    const template = smallTemplate({
      sections: [
        {
          ...base.sections[0],
          columns: [
            ...base.sections[0].columns,
            { id: 'X', label: 'X', order: 9, type: 'formula', expression: `${name}(M_PT, M_NA)` },
          ],
        },
      ],
      summaryFields: [...base.summaryFields, { id: 'S', label: 'S', type: 'number', expression: `${name}(1, 2)` }],
      reportBlocks: [
        REM_BLOCK,
        {
          id: 'BUD',
          label: 'Budget',
          order: 1,
          kind: 'table',
          defaultRowCount: 1,
          columns: [{ id: 'X', label: 'X', order: 0, type: 'formula', expression: `${name}(1, 2)` }],
        },
      ],
    });
    expect(messagesOf(template)).toEqual([
      `M_X: '${name}' can only be used inside report text.`,
      `SUMMARY_S: '${name}' can only be used inside report text.`,
      `BUD_X: '${name}' can only be used inside report text.`,
    ]);
  });

  it('in a text block: one argument, an expression argument, a name that is not a column — an issue each', () => {
    const template = smallTemplate({
      reportBlocks: [
        textBlock('{POINTS_WHERE(M_PT)}', 'BAD1'),
        textBlock('{POINTS_WHERE(M_PT * 2, M_NA)}', 'BAD2'),
        textBlock('{CROSSOVER_POINT(M_PT, M_NOPE)}', 'BAD3'),
      ],
    });
    expect(messagesOf(template)).toEqual([
      "Report block 'BAD1', placeholder {POINTS_WHERE(M_PT)}: POINTS_WHERE expects 2 arguments, got 1.",
      "Report block 'BAD2', placeholder {POINTS_WHERE(M_PT * 2, M_NA)}: The arguments to POINTS_WHERE must be plain column names, not expressions. Write POINTS_WHERE(M_PT, M_NA), not POINTS_WHERE(M_PT * 2, M_NA).",
      "Report block 'BAD2', placeholder {POINTS_WHERE(M_PT * 2, M_NA)}: 'M_PT' is a column, which has no single value in a report block. Use a column aggregate such as col_mean(M_PT).",
      "Report block 'BAD3', placeholder {CROSSOVER_POINT(M_PT, M_NOPE)}: 'M_NOPE' is not a column in this template.",
    ]);
  });
});

// ── E. Isolation ────────────────────────────────────────────────────────────

describe('E. a custom function named POINTS_WHERE', () => {
  it('in a column formula still verifies and evaluates as the custom function', () => {
    const base = smallTemplate();
    const template = smallTemplate({
      sections: [
        {
          ...base.sections[0],
          columns: [...base.sections[0].columns, { id: 'X', label: 'X', order: 9, type: 'formula', expression: 'POINTS_WHERE(M_PT, 1)' }],
        },
      ],
      customFunctions: [...base.customFunctions, { name: 'POINTS_WHERE', params: ['a', 'b'], expression: 'a + b' }],
    });
    expect(messagesOf(template)).toEqual([]);
    const result = evaluateMockup(template, rowsOfPoints([[5, A]]), smallEnv('kN'), {}, {}, {
      DIR_NAME: 'Tension',
      DIR_UNIT: 'kN',
      UUC_UNIT: 'N',
      REMARK: '',
    });
    expect(result.rows[0].M_X).toEqual({ value: 6 });
  });
});
```
