# Phase 49G result: whole-direction values (e.g. F_N) in column formulas

Date: 2026-10-10 · Branch `feature/trace-ui` · HEAD 53d04b2 plus uncommitted work.
Nothing was committed, pushed or deployed. Firestore was not touched.

**Outcome:** done. Tests 2793 → **2831 passing, 0 failing** (+38 new, in 2 new
test files). `tsc --noEmit` **0 errors** before and after. Task 1 gate green.
No existing test was edited.

---

## Stop gate and pre-work

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` |
| `git merge-base --is-ancestor 53d04b2 HEAD` | exit 0 (is an ancestor) |
| `docs/completed/PHASE_49F2_RESULT.md` | present |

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

git status --short | Measure-Object -Line
Lines : 143          (not clean, as expected)

node.exe processes (relevant one)
ProcessId 17072: "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
  (started by PID 9104 "npm run dev"). The other node processes are the PDF MCP server.
```

The dev server runs from this same folder, so edits here are what it serves. It was
not started or stopped.

## Tests and tsc, before and after

| | Before | After |
|---|---|---|
| Test files | 151 passed | 153 passed |
| Tests | **2793 passed, 0 failing** | **2831 passed, 0 failing** |
| `npx tsc --noEmit` | 0 errors | 0 errors |

2831 = 2793 + 13 (Task 1 gate file) + 25 (Task 5 file). Tests were run with
`npx vitest run` (the same suite `npm test` runs, without writing
`test-results/vitest-report.json`).

## Task 1 (gate): `rowVisibleSummaryIds` and the cycle proof — GREEN

`src/services/__tests__/phase49gRowVisibleSummary.test.ts`, 13 tests, all passing:

- a field reading `col_max` of an input column is row-visible;
- a field reading a formula column is not (reason: `reads formula column S_Q1`);
- a field reading a row-visible `SUMMARY_` is row-visible;
- a field reading a non-row-visible `SUMMARY_` is not;
- a summary cycle (`A ↔ B`, and `SELF` reading itself) never loops: the helper ends
  and returns neither field;
- record-scoped names and custom function calls are allowed; `STD_*`, a bare column,
  an unknown column, an expression argument to `col_*`, a syntax error and an unknown
  `SUMMARY_` are not;
- `preRowSummaryIds` picks the fields a column reads directly or through another field;
- **the proof:** a dependency graph with only the edges the language allows after 49G,
  checked for the documented example, for the two ways a column formula could close a
  loop through a summary field (directly and through a second field), and for **2000
  generated templates** (deterministic seeds): no row-visible field reaches a formula
  column or itself, so every chain out of a column formula that passes through a summary
  field ends in typed data. The generator produced well over 100 row-visible fields, so
  the case is actually exercised.

Why it holds by construction: the set is built as a least fixpoint. It starts empty
and a field joins only once every field it reads has joined, so a field on a loop can
never join, and the loop ends because the set only grows (at most one entry per field).

**Mutation check (done, then reverted):** making the helper treat a formula column as
typed data turns 5 of the 13 gate tests red, including the 2000-template proof.

## What was built

- **Helper** (`recorderTemplateValidation.ts`): `rowVisibleSummaryIds(template)`, with
  `rowSummaryReasons(template)` from the same single analysis, and
  `preRowSummaryIds(template)` (row-visible fields some section formula column reads,
  directly or through another summary field).
- **Validator:** in row context `SUMMARY_X` is accepted when X is in
  `shape.rowSummaryIds`. Otherwise today's message plus why, e.g.
  `Summary fields can only be used in other summary fields and report blocks, not in column formulas. SUMMARY_FN reads formula column M_A, so it can't be used in a column formula. Only a summary built from typed columns can.`
  An unknown `SUMMARY_X` in a column formula now says it is not a summary field and
  suggests only row-visible ones. Without `rowSummaryIds` in the shape, the message is
  exactly today's (the existing validator test still passes unedited). Suggestions in
  row context offer only row-visible `SUMMARY_` names.
- **Evaluator:** `RowEvaluationContext.summary?` (optional). In row context `SUMMARY_X`
  reads it when the key is present; otherwise today's message, unchanged.
- **evaluateMockup:** pre-row fields are evaluated first, in their own topological
  order, over the non-empty rows (`isRowEmpty`), with summary context; every row's
  context gets their values; then the rows; then the summary pass, which reuses each
  pre-row result instead of evaluating it again. Block evaluation is unchanged.
- **traceRecord:** the same pre-row step. A row cell reading `SUMMARY_FN` shows FN's
  value and its leaf is spliced with FN's own trace. FN's aggregate inputs keep their
  row numbers in the record (see "Prompt items" 5).
- Commit, live recalculation and Test Data all call `evaluateMockup`, and the two
  View-calculation screens call `traceRecord`, so all get the change without edits.
  Verified by reading every caller (`calibrationRecordService.ts:430`, `:1145`;
  `recordRecalculation.ts:77`; `RecorderTemplateBuilderPage.tsx:2906`;
  `DirectionPanel.tsx:202`; `RecordEntryPage.tsx:514`) and by the new commit and
  recalculation tests. No other `TemplateShape` builder exists for templates
  (`conversionRuleValidation.ts:35` builds one for conversion rules, which have no
  summary fields).

## Task 5 tests

`src/services/__tests__/phase49gSummaryInRowFormulas.test.ts`, 25 tests, all passing:

- `M_U1 / SUMMARY_FN * 100` with `FN = col_max(M_PT)` gives the right value in every
  row; blank rows (first, middle, last) do not block FN; the owner's `M_PT / SUMMARY_FN * 100`
  check gives 20, 40, 100.
- The summary pass reuses FN's pre-row value (over all rows it would be waiting on the
  blank row), while a field no row reads (`col_min(M_PT)`) still counts every row, as
  before 49G.
- A chain: `HALF = SUMMARY_FN / 2` read by a column, and a post-row field reading both.
- Error kinds through `resolveRowError`: FN awaiting-input (no rows yet; an unset
  `UUC_TO_N`) makes the row cell awaiting-input; FN invalid (`/ 0`) makes it
  invalid-computation, and a column reading THAT column cascades with the same kind.
- A row reading a summary field that reads a formula column still fails with today's
  message; a report block still sees FN.
- Evaluator unit tests for the row context with and without a summary map, and a null.
- Verify: no issues for the valid template; the exact issue for a SUMMARY that reads a
  formula column; an unknown `SUMMARY_FX` suggesting only row-visible `FN`.
- Directions: `recalculateRecord` gives FN = 20 for Tension and 40 for Compression,
  and each direction's rows use their own FN.
- Commit: record path stores the right row values and `summary: { FN: 50 }` with the
  blank row dropped; a point with no reading is refused with exactly
  `Row 1, M_A: M_U1 has no value yet.`; directions path stores each direction's rows
  from its own FN and `summary: { FN: 20 }` / `{ FN: 40 }`.
- **Byte-identical:** four templates where no row reads a row-visible `SUMMARY_`
  (a calibration template with custom function, text column and a broken field; summary
  fields on a loop; a row reading a non-row-visible SUMMARY with a cascade; a report
  block), each over 5 row sets × 3 environments, give `JSON.stringify`-identical
  rows, summary and blocks to a **frozen copy of `evaluateMockup` as it was at HEAD
  53d04b2** (`phase49gPre49GMockup.ts`; `git diff HEAD` showed that file had no
  uncommitted changes before this phase, so HEAD = the pre-49G version). Commit issue
  lists are built from exactly these results. A control test proves the comparison can
  tell 49G apart. Verify issue lists: the 49G shape fields change nothing for such a
  template (`validateColumnFormulas` and summary `validateExpression` compared with and
  without them, on a template that has several issues).
- Trace: the row cell reading `SUMMARY_FN` has the same value as evaluation; its FN
  leaf carries FN's expression, origin and the very same inputs as `trace.summary.FN`;
  FN's inputs are numbered 0 and 2 (their places in the record, a blank row between);
  a failing FN shows in the row cell and its own trace says why.

## Every file changed (all uncommitted)

| File:line | Reason |
|---|---|
| `src/services/recorderTemplateValidation.ts:19-30` | import parser, walk, `isColumnAggregate` for the helper |
| `src/services/recorderTemplateValidation.ts:191-394` | the helper: `analyseSummaryRowVisibility` (:225), `rowVisibleSummaryIds` (:335), `rowSummaryReasons` (:344), `preRowSummaryIds` (:355) |
| `src/services/recorderTemplateValidation.ts:511-512` | `buildTemplateShape` fills `rowSummaryIds` and `rowSummaryReasons` |
| `src/modules/recorder/formula/validator.ts:9-10` | header: step 4 states the narrowed rule |
| `src/modules/recorder/formula/validator.ts:86-98` | `TemplateShape.rowSummaryIds?` and `rowSummaryReasons?` |
| `src/modules/recorder/formula/validator.ts:523-561` | row context accepts row-visible `SUMMARY_X`; clearer refusal; unknown-field message (:536) |
| `src/modules/recorder/formula/validator.ts:572-576` | row-context suggestions offer only row-visible `SUMMARY_` names |
| `src/modules/recorder/formula/evaluator.ts:8-11` | header: row context may see handed-in `SUMMARY_*` |
| `src/modules/recorder/formula/evaluator.ts:65-71` | `RowEvaluationContext.summary?` |
| `src/modules/recorder/formula/evaluator.ts:479-487` | row context reads `SUMMARY_X` when the key is present, else today's message |
| `src/services/recorderTemplateMockup.ts:8-10, :30` | header note; import the helpers |
| `src/services/recorderTemplateMockup.ts:122` | mockup `buildShape` fills `rowSummaryIds` |
| `src/services/recorderTemplateMockup.ts:165-192` | `resolveRowError` maps a failed pre-row field to its own error kind |
| `src/services/recorderTemplateMockup.ts:235-297` | summary order computed before the rows (moved, unchanged); the pre-row step |
| `src/services/recorderTemplateMockup.ts:327-339` | rows get the pre-row values (`summary: rowSummary`) and `failedSummaries` |
| `src/services/recorderTemplateMockup.ts:349-377` | summary pass reuses pre-row results; reports one cut off by an unrelated loop |
| `src/services/recordCalculationTrace.ts:99-101` | import helpers and `isRowEmpty` |
| `src/services/recordCalculationTrace.ts:170` | trace `buildShape` fills `rowSummaryIds` |
| `src/services/recordCalculationTrace.ts:318-345` | `traceRow` takes the pre-row values and traces; splices `SUMMARY_` leaves |
| `src/services/recordCalculationTrace.ts:359-462` | `summaryEdges` split out (:360); `withRecordRowIndexes` (:392); `tracePreRowSummaryFields` (:420) |
| `src/services/recordCalculationTrace.ts:464-511` | `traceSummaryFields` reuses pre-row traces and values |
| `src/services/recordCalculationTrace.ts:598-676` | `traceRecord` runs the pre-row step first (:625) and passes it on (:659, :676) |
| `docs/adr/ADR-010-evaluation-contexts-and-summary-fields.md:3` | the dated amendment line, as given |
| `docs/FORMULA_REFERENCE.md:38` | the column-formula row of the table now lists row-visible summary fields (en + th) |
| `docs/FORMULA_REFERENCE.md:41-53` | the rule paragraph, rewritten (en + th) |
| `docs/FORMULA_REFERENCE.md:87-101` | `SUMMARY_<id>`: valid in a column formula only when built from typed columns, with the F_N example (en + th) |
| `src/services/__tests__/phase49gRowVisibleSummary.test.ts` | NEW: Task 1 gate (13 tests) |
| `src/services/__tests__/phase49gSummaryInRowFormulas.test.ts` | NEW: Task 5 tests (25 tests) |
| `src/services/__tests__/phase49gPre49GMockup.ts` | NEW test support: frozen HEAD copy of `recorderTemplateMockup.ts` (import paths only changed) for the byte-identical test |
| `docs/PHASE_49G_RESULT.md` | NEW: this report |

`trace.ts` and `index.ts` were read and needed no change: `trace.ts` already turns a
resolved or failed `SUMMARY_` name into a summary-field reference node, whatever the
context. No screen file, PDF file, `FormulaHelpModal.tsx`, `calibrationRecordService.ts`,
`recordRecalculation.ts` or `firestore.rules` was touched (checked by modification time:
only the files above changed after the session started).

## Prompt items that proved wrong or needed a decision

Every stated fact about the current code checked out (validator/evaluator locations
and messages, `isRowEmpty`, both `buildShape`s, `buildTemplateShape`, which callers pass
blank rows, and that all of commit, live recalculation and Test Data go through
`evaluateMockup`). No STOP condition was met. These are what I found:

1. **The design contradicted Task 3 (the error in the prompt).** The design says the
   evaluator throws *today's message* when the key is absent, and Task 3 says a row that
   reads a failed pre-row field shows *that field's error kind, through the existing
   `resolveRowError` path*. Today's message, "Summary fields cannot be used in column
   formulas.", names no field and is always invalid-computation, so `resolveRowError`
   could never map it, and an awaiting-input FN would have made every row look like a
   genuine authoring error. **Resolution (both rules kept literally):** a failed pre-row
   field is put in the row's map as `null`. The evaluator reads it with the ordinary
   empty-value path (`SUMMARY_FN has no value yet.`), and `resolveRowError` gained one
   exact-wording pattern, the same technique it already uses for formula columns, that
   restores the field's own kind and says
   `M_A has no value because its dependency 'SUMMARY_FN' does not have a value.`
   Today's message is still thrown for any key that is absent.
2. **Column names in the tests and owner checks lack the section prefix.** `PT`, `U1`
   and `PT / SUMMARY_FN * 100` are not valid references: a column is written
   `SECTIONID_COLUMNID`, e.g. `M_PT`. The tests use `M_PT`, `M_U1`. The owner checks
   below are copied unchanged, so when you do them, type your section's id in front
   (for a section with id `M`: `col_max(M_PT)` and `M_PT / SUMMARY_FN * 100`).
3. **"One helper, used everywhere."** The Verify message needs the *reason* a field is
   not row-visible, which the validator cannot work out (it does not know which columns
   are formulas). So the one analysis also returns reasons (`rowSummaryReasons`), and the
   shape has a second optional field, `TemplateShape.rowSummaryReasons?`, filled only by
   `buildTemplateShape`. `preRowSummaryIds` is built on `rowVisibleSummaryIds`. There is
   still a single implementation of the rule.
4. **Line numbers, minor.** `FORMULA_REFERENCE.md`'s rule is at :41-45 (not :39-41) and
   the `SUMMARY_` section at :77-84 (not :77-80); the col_* check in the validator spans
   :261-315.
5. **Trace row numbers.** A pre-row field is traced over the non-empty rows, so its
   aggregate inputs would have been numbered within that filtered list. With a blank row
   in between, View calculation would show the wrong row number. `EnteredTraceNode.rowIndex`
   is documented as the index into the record's own `rows`, so `recordCalculationTrace.ts`
   maps them back (`withRecordRowIndexes`, done before splicing so nothing is mapped twice).
6. **Not caused by 49G, noticed:** Verify does not report a loop between summary fields
   (`A` reads `B`, `B` reads `A`); `evaluateMockup` just skips the rest of the order. 49G
   copes with it (loop fields are never row-visible, pre-row fields are sorted on their
   own, and one cut off by such a loop is still reported). Not changed here.

## Out of scope, left for a later phase

- `src/components/FormulaHelpModal.tsx:136-137` still says a column formula can never see
  a summary field (help-modal text is excluded from this phase).
- `src/services/formulaSuggestions.ts` (the formula autocomplete) does not offer
  `SUMMARY_` names in a column formula. Typing it works and Verify accepts it.
- A stale comment at `src/modules/recorder/formula/variableDocs.ts:56` calls `SUMMARY_*`
  summary-only.
- 49G2 (residual-zero inputs per direction) is next, as planned.

## Owner checks

Copied unchanged from the prompt. See item 2 above: write the section id in front of
the column id (e.g. `M_PT`).

`docs/PHASE_49G_RESULT.md` shows tests = baseline + new tests, 0 failing, existing tests
unedited, tsc 0 errors, and the Task 1 gate green. Then the owner checks in **Template builder
→ template "test"** (Verify and Evaluate only, **no Publish needed**):
1. Add a number input column `PT` and a summary field `FN` = `col_max(PT)`. Add a formula column
   `PT / SUMMARY_FN * 100`. Press **Verify**: no issues.
2. In Test Data, enter PT = 10, 20 and 50 in three rows and leave a fourth row blank. Press
   **Evaluate**. The formula column shows **20, 40, 100**, and FN shows **50**.
3. Change FN to read a formula column (e.g. `col_max(<that formula column>)`) and press
   **Verify**. An issue explains that this summary cannot be used in a column formula. Put it
   back afterwards. If you saved the test columns into a template in real use, remove them
   and press Save.
