# Phase 49G: Whole-direction values (e.g. F_N) in column formulas

## Model and effort
**Claude Opus 5.5 · Effort: Max**
This loosens a formula-language rule that ADR-010 states as a hard invariant: a column
formula may never read a summary field. The loosening must be narrow and provably free of
cycles. A wrong value here flows silently into u_res, U and k on every point, so effort is
Max. STOP if an existing test fails, or if a needed change touches a file not named here,
`firestore.rules`, any screen file or any PDF file.

## Context for a fresh session
Plan: 49A gap 11 (C11, C13, C15). 49F/49F2 (directions) are done. This is 49G. 49G2
(residual-zero inputs per direction) comes next. Verified by the planner on 2026-10-10,
branch feature/trace-ui, HEAD 53d04b2 plus uncommitted work:

- **The rule today:**
  - The validator rejects `SUMMARY_*` in row context with "Summary fields can only be used
    in other summary fields and report blocks, not in column formulas."
    (`src/modules/recorder/formula/validator.ts:509-518`).
  - The evaluator throws "Summary fields cannot be used in column formulas."
    (`evaluator.ts:470-475`). `RowEvaluationContext` has no summary map (`evaluator.ts:46-60`).
  - col_* arguments are checked at `validator.ts:261-290`. Known names for suggestions:
    `:544`.
- **Evaluation:** `evaluateMockup` (`src/services/recorderTemplateMockup.ts:189-…`) evaluates
  every row first (rowData accumulates formula values), then the summary fields in
  topological order over **all** rows given, then the blocks. `isRowEmpty` is at `:63`, and
  the mockup's own `buildShape` at `:108-119`. Commit (`calibrationRecordService.ts`, record
  path and `evaluateDirectionsForCommit`) passes only non-empty rows. Live recalculation
  (`recordRecalculation.ts`) and the builder's Test Data pass all rows, blank ones included.
- **Trace:** `traceRecord` (`src/services/recordCalculationTrace.ts:506-…`) re-runs the
  evaluation with a probe. It has its own `buildShape` (`:160-171`) and traces rows before
  summaries. `trace.ts` maps `SUMMARY_` names to the `'summary'` source (`:469`, `:524`).
- **Verify shape:** `buildTemplateShape` (`src/services/recorderTemplateValidation.ts:288-302`).
- **Docs:** `docs/adr/ADR-010-evaluation-contexts-and-summary-fields.md`;
  `docs/FORMULA_REFERENCE.md:39-41` ("A column formula can never see a summary field") and
  `:77-80` ("Valid only inside another summary field").

**Owner decisions (2026-10-10):**
- **G1:** F_N for a direction is the **highest calibration point** of that direction.
- **G2:** row formulas need whole-direction values like F_N, for a = r/F_N, u_res, u_c, U and
  k per point.
- With directions (49F), a template is evaluated once per direction, so a summary value is
  already per direction. Nothing extra is needed for that.

**Design (planner's decision, follow it):**
- **Row-visible summary field:** a summary field whose expression reads only typed data.
  - Every column named inside its col_*(…) is a non-formula (input) column of a section.
  - Every SUMMARY_ it reads is itself row-visible.
  - Other record-scoped names (ENV_, REPORT_, UUC_, REC_, DIR_IS_) and custom functions are
    allowed, as they are in summary context today.
  - Write one pure helper, `rowVisibleSummaryIds(template): string[]`, and use it everywhere.
- **Validator:** in row context, `SUMMARY_X` is allowed when X is row-visible. Otherwise keep
  today's message and add why, e.g. "… SUMMARY_X reads formula column S_Q1, so it can't be
  used in a column formula. Only a summary built from typed columns can." Pass the ids in
  the shape (`TemplateShape.rowSummaryIds?`, optional), filled by all three shape builders.
  Block context is unchanged.
- **Pre-row summary fields** = row-visible fields that some column formula reads, directly or
  through another summary field. They are evaluated **before** the rows, over the
  **non-empty** rows only (isRowEmpty), and the value is reused unchanged in the summary pass
  (not evaluated twice). Every other summary field is evaluated exactly as today. No existing
  template can read SUMMARY_ in a row formula, so no existing result changes.
- **Evaluator:** RowEvaluationContext gets an optional `summary` map. In row context,
  `SUMMARY_X` reads it when the key is present. Otherwise it throws today's message.
- **Trace:** traceRecord does the same pre-row step, so View calculation shows the summary's
  value and can open its own trace, as it does for summary-to-summary references.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_49G_PROMPT_SUMMARY_IN_ROW_FORMULAS.md — this file
  - docs/adr/ADR-010-evaluation-contexts-and-summary-fields.md
  - src/modules/recorder/formula/validator.ts, evaluator.ts, trace.ts, index.ts
  - src/services/recorderTemplateMockup.ts (:43-130, :189-300)
  - src/services/recordCalculationTrace.ts (:150-180, :500-600)
  - src/services/recorderTemplateValidation.ts (:280-330)
  - docs/FORMULA_REFERENCE.md (:30-90)

## STOP GATE: FIRST, BEFORE ANYTHING ELSE
Run ONLY in Claude Code on the owner's PC, in C:\Users\seela\Desktop\LIMS-New. STOP,
change nothing, and reply "Wrong copy: run this in Claude Code on the PC folder
C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/completed/PHASE_49F2_RESULT.md is missing.
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
a move to a cloud session, or any deploy. Do not touch Firestore. Work only in this folder.

## MANDATORY PRE-WORK
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Expected branch: feature/trace-ui. The tree is NOT clean, and that is expected. Record the
baselines: `npm test` (49F2 left 2793, 0 failing) and the error count of `npx tsc --noEmit`
(expected 0).

## Task 1 (GATE): the helper and its cycle proof
Write rowVisibleSummaryIds and a NEW test file proving:
  - a field reading col_max of an input column is row-visible;
  - a field reading a formula column is not;
  - a field reading a row-visible SUMMARY is row-visible;
  - a field reading a non-row-visible SUMMARY is not;
  - a summary cycle never loops (the helper terminates and returns neither field);
  - so no column formula can reach, through any chain, a value that depends on itself.
Nothing else starts until this passes.

## Task 2: Validator and shapes
Row context accepts SUMMARY_X only for row-visible X, as designed, with the clearer message
otherwise. Fill `rowSummaryIds` in buildTemplateShape, the mockup's buildShape and the
trace's buildShape. The known-names list for suggestions in row context includes only the
row-visible SUMMARY_ names.

## Task 3: Evaluation
In evaluateMockup: find the pre-row fields; evaluate them in topological order over the
non-empty rows, with summary context; give their values to every row's context; then run the
rows; then run the summary pass, reusing the pre-row values. An error in a pre-row field (e.g.
no non-empty rows yet) makes it awaiting-input or invalid in the summary results as usual.
Every row formula that reads it shows the same error kind, through the existing
resolveRowError path. Block evaluation is unchanged.

## Task 4: Trace
traceRecord mirrors Task 3, so a row cell that reads SUMMARY_X traces to X's value and X's
own trace.

## Task 5: Docs, tests (NEW files only) and report
  - Add one dated line at the top of ADR-010: "Amended by Phase 49G (2026-10-10): a column
    formula may read a summary field that is built only from typed columns (row-visible);
    such fields are evaluated first, over the rows that hold data."
  - docs/FORMULA_REFERENCE.md :39-41 and :77-80: state the new rule in en + th, matching the
    file's style.
  - New tests: a column formula `U1 / SUMMARY_FN * 100` where `FN = col_max(PT)` gives the
    right value per row, and blank rows do not block FN; the Verify issue for a SUMMARY that
    reads a formula column; a template with directions gets a different FN per direction
    through recalculateRecord; commit of such a template stores the right row values; a
    template where no row reads SUMMARY_ gives byte-identical results to before (rows,
    summary, issue lists); the trace of a row cell that reads SUMMARY_FN.
Write docs/PHASE_49G_RESULT.md with: pre-work output; tests and tsc errors before and after;
the Task 1 gate result; every file changed with file:line and a one-line reason; anything in
this prompt that proved wrong; and the owner's checks below, unchanged.

## Constraints
  - Touch ONLY the files named in "Read first", plus new test files and
    docs/PHASE_49G_RESULT.md. Anything else: stop and ask.
  - Do NOT touch calibrationRecordService.ts, recordRecalculation.ts, any screen file
    (RecordEntryPage, RecorderTemplateBuilderPage, DirectionPanel, RecordingGrid), PDF files,
    FormulaHelpModal.tsx or firestore.rules. Commit, live recalculation and Test Data all call
    evaluateMockup, so they get the change without edits. If that proves false, STOP and
    report it.
  - Not in this phase: residual-zero inputs (49G2), making ALL summary fields skip blank rows,
    help-modal text.
  - Do NOT modify existing tests. If one fails, STOP and report it with the reason (for
    example, an existing test that expects a row-context SUMMARY of an input-only field to be
    rejected).
  - Do NOT add dependencies. Do not start or stop the dev server.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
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
