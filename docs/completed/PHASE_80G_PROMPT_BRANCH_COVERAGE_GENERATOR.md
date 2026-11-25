# Phase 80G — Probed evaluation, mock-up input generator and branch coverage (no screen)

## Model and effort
**Claude Opus 5.5 · Effort: Maximum**
New files only, over settled code. Two hard parts, both silent when wrong: (1) a second evaluation path that must give
exactly what `evaluateMockup` gives — if it drifts, every coverage claim built on it is false and nothing errors;
(2) a search that must drive inputs, inside approved ranges, through every `if ... else` outcome — the shape of that
search is not settled, which is why Maximum. Task 1 is a gate: nothing else starts until it passes. STOP, do not work
around, if: the probed evaluation differs from `evaluateMockup` in any cell, value or error; the set of branch keys it
can report differs from the 80F inventory; a fact in this prompt is wrong; or a range rule below cannot be applied as
written (report the rule and why, do not invent another).

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, sections "Owner rulings for the verification process redesign (2026-11-16)"
(V1-V20) and "Owner rulings for 80G" (V21-V27, the approved range table under V25). Previous RESULT:
`docs/completed/PHASE_80F_RESULT.md` (final 300 test files / 5346 tests, 1 failed = known flake `phase79dCorrections`
"3c", passed alone; tsc exit 0; section 9 = what 80G needs).

The process (V5): (1) inventory of every calculated value and branch (80F, done); (2) the program proposes the
hand-calculation sample (80G2, NOT this phase); (3) the program generates mock-up inputs (THIS phase). A "branch
outcome" = one side of an `if ... else` (ternary); `and` / `or` are not counted (V19). Every outcome must be covered
before signing (V18), possibly over several input sets (V17).

Verified facts (planner, 2026-11-16/17, owner's PC, `feature/trace-ui` 4cf4cb4, read only):
- 80F inventory: `buildCalculationInventory(template)` `src/services/templateVerification/calculationInventory.ts`;
  `InventoryTernary { index, line, column }` :36-42 (`index` = walk pre-order over the item's AST; a function's AST is
  `parseFunctionDefinition(customFunctionToSource(fn)).body`); counts `branchOutcomes` Force 104, E2309 84, E2658 42.
- Probe: `evaluateWithProbe(node, context, probe)` `src/modules/recorder/formula/evaluator.ts:300-306`, same code path
  as `evaluate` (:289). Events :229-266. `branch-skipped` carries the skipped NODE: for a ternary, `whenFalse` when the
  condition was true, else `whenTrue` (:384-390); also emitted for the short-circuited right side of `and` / `or`
  (:359, :365) — those must be ignored (V19). The skip event is emitted BEFORE the taken side is evaluated (:385-390).
  A custom function call evaluates `fn.body` of the binding it was given (:768-788; `call-entered` :774).
- `evaluateMockup` `src/services/recorderTemplateMockup.ts:339-642`: custom functions bound once (:349, helper
  `buildCustomFunctions` :137-149, private); `buildShape` :151-163 (private); formula columns + `evaluationOrder`
  :353-358; summary edges + `summaryOrder` :363-381; pre-row fields before the rows :384-419; rows :424-489 (blank
  row :447-453; per-row `std` :437-445; errors via private `resolveRowError` :324-337 using exported
  `resolveRowFailure` :286, `mergeFailureKind` :320); other summaries :497-523 (pre-row fields reused, not recomputed);
  :524-528; blocks / texts after :530 (not part of this phase). It parses each expression afresh per call
  (:405, :469, :508). Result shape `MockupResult` :100-126, `MockupCellResult` :95-98. `toCellResult` :165, `toCellError` :169-177 (private).
- Precedent for a mirrored evaluation: `traceRecord` `src/services/recordCalculationTrace.ts:1161` mirrors
  evaluateMockup's structure in its own file (header :26-37 says why) and `recordCalculationTrace.test.ts:107` proves
  its values equal evaluateMockup.
- How a record's typed inputs reach `evaluateMockup` (Commit, not exported): `calibrationRecordService.ts:457-560` —
  `enabledDirections` (`recordEnvironment.ts:295`), per enabled direction `effectiveDirectionUuc` (:309),
  `environmentToEnvMap(environment, reportUnit, uuc, {checkboxIds: recordCheckboxIds(t), values}, {directionIds,
  current, inputs: {ids, values}}, recordStandards)` (:504-515; function `recordEnvironment.ts:153`, `RecordStandardEnv`
  :207-210), direction-input checks (:519-527), only non-empty rows passed (:529-537), `evaluateMockup(snapshot, rows, envMap, standards, {}, {DIR_NAME,
  DIR_UNIT, UUC_UNIT, REMARK})` (:541-553). The same sequence without `recordStandards`:
  `referenceCaseComparison.ts:270-292`. `UUC_RES` is parsed from the resolution TEXT (`recordEnvironment.ts:167`);
  direction inputs are TEXT (`parseDirectionInput` :281).
- Fixtures (`src/services/__tests__/fixtures/`): `FORCE_REV3_TEMPLATE`, `CROSSHEAD_REV2_TEMPLATE`,
  `CROSSHEAD_SPEED_CERT_TEMPLATE`; Force inputs of Reference Case no. 1: `FORCE_REV3_REFERENCE_CASE_1.inputs`
  (`forceIso7500Rev3ReferenceCase.ts:183-190`, shape `ReferenceCase['inputs']` `referenceCaseComparison.ts:89-96`);
  Force data `EXCEL` (`forceIso7500Excel.ts`: `job` uucResolution "0.01", uucUnit "N", reportUnit "kN"; 4 standards
  with C0-C3, K1-K4; per direction 10 rows PT, STD, U1-U3, S1-S3, U3R, S3R; temperatures; residualZero).
  Crosshead E2309 data: `phase65aCrossheadRev2Template.test.ts:80-98` (standard DMN_001, 11 rows) and :112-130
  (rounds 26.4 degC, all boxes ticked, uuc "0.01" "mm"). E2658 data: `phase67fCrossheadSpeedTexts.test.ts:104-131`
  (DMN_001, record standard SW = CAL-ELC-001 k1-k3, 11 rows) and :155-175 (uuc "0.01" "mm/min"). These two are test
  files: copy what you need into the new fixture with the source line in a comment; do not import from a test file.
- Names each fixture's formulas read (80F inventory): Force rows M_PT, M_U1-3, M_S1-3, M_S3R (NOT M_U3R); other
  ENV_TEMP_R1-R16, DIR_IN_Z1-3, DIR_IS_T, REC_REV, UUC_RES, STD_C0-5, STD_K1-4, STD_TO_N, UUC_TO_N, REPORT_TO_N.
  E2309 rows M_PT, M_B1-3; other STD_K1-4, UUC_RES. E2658 rows M_S, M_ST1-3, M_EN1-3, M_TM1-3; other STD_K1-4,
  RSTD_SW_K1-3, UUC_RES.
- Proof that one row is not always enough (V24): Force `M_B20` = `1 if [Cal. point] > 0 and [Cal. point] < 0.2 *
  [Highest point F_N] else 0`; with one row F_N is that row's point, so the `1` outcome needs a second row.

The problem: nothing yet produces mock-up inputs for a template, nor says which branch outcomes a given input set
went through. Without both, the V8 sample cannot be planned and V18 cannot be checked.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80G_PROMPT_BRANCH_COVERAGE_GENERATOR.md — this file
  - docs/PHASE_80D_STATUS.md, section "Owner rulings for 80G" only (V21-V27 and the V25 range table)
  - src/services/templateVerification/calculationInventory.ts — the item keys and ternary indexes you must match
  - src/modules/recorder/formula/evaluator.ts:229-306, :350-395, :686-795 — probe events, ternary, function call
  - src/services/recorderTemplateMockup.ts:55-200, :286-642 — the evaluation you mirror (rows and summaries)
  - src/services/calibrationRecordService.ts:457-560 — how typed inputs reach evaluateMockup
  - src/services/recordEnvironment.ts:140-330 — environmentToEnvMap, RecordStandardEnv, enabledDirections,
    effectiveDirectionUuc, parseDirectionInput
  - src/services/referenceCaseComparison.ts:74-96, :262-292 — the inputs shape you extend
  - src/services/__tests__/fixtures/forceIso7500Excel.ts, forceIso7500Rev3ReferenceCase.ts:1-120, :175-199
  - src/services/__tests__/phase65aCrossheadRev2Template.test.ts:80-130 and
    src/services/__tests__/phase67fCrossheadSpeedTexts.test.ts:104-175 — crosshead data to copy
Do not read other files to "get context". If you need one, say which and why in the RESULT.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at 4cf4cb4; `git status --short` 154 lines (planner count 2026-11-16). Expected worktrees: the main
folder and .claude/worktrees/phase-75-email-code-login-5aad3b (do not touch it). Most recent work is UNTRACKED.

## BASELINE — REQUIRED this time
The previous phase's final run had a failure (the known flake), so run the baseline regardless of the change list:

    npx vitest run --reporter=dot
    npx tsc --noEmit

Record test files / tests / failed and exit codes. If anything fails, run each failing file alone once and report both.

## Task 1 — The gate: input sets, probed evaluation, branch recording. Nothing else starts until this passes.
Create src/services/templateVerification/mockupInputSet.ts:

    export interface MockDirectionInput {
      rows: RecordRow[];                 // every row holds data
      reportUnit: string | null;
      inputs?: Record<string, string>;   // direction input boxes, as typed (TEXT)
    }
    export interface MockInputSet {
      setId: string;                     // 'S01', 'S02', ... in generation order
      uucResolution: string;             // TEXT, as typed
      uucUnit: string;
      recordInputs: Record<string, boolean>;
      environment: RoundEnvironment[];
      standards: StandardsById;
      recordStandards?: RecordStandardEnv;
      directions: Record<string, MockDirectionInput>;   // only enabled directions, keyed by direction id
      addedRowsFor?: string[];           // branch keys this set needed more than one row for (Task 3)
    }
    export interface DirectionEvaluationArgs {
      directionId: string; rows: RecordRow[]; env: Record<string, CellValue>;
      standards: StandardsById; textNames: ReportTextNames;
    }
    export function evaluationArgs(template: RecorderTemplate, set: MockInputSet): DirectionEvaluationArgs[];

  evaluationArgs repeats Commit's sequence exactly (calibrationRecordService.ts:466-553): enabledDirections, then per
  direction effectiveDirectionUuc, environmentToEnvMap with recordStandards, non-empty rows only, the same textNames.
  It THROWS (no partial result) if no direction is enabled, an enabled direction has no input or no non-empty row, or
  a declared direction input is blank / not a number (the checks of :466-537). REMARK = "".

Create src/services/templateVerification/probedEvaluation.ts:

    export type BranchOutcome = 'true' | 'false';
    export interface BranchHit {
      key: string;                 // `${itemKey}#${ternaryIndex}:${outcome}`, itemKey as in the 80F inventory
      itemKey: string; ternaryIndex: number; outcome: BranchOutcome;
      cellKey: string;             // the column or SUMMARY_<id> whose evaluation took it
      rowIndex: number | null;     // null for a summary field
      viaFunction: string | null;  // the function the ternary is in, else null
    }
    export interface ProbedResult {
      result: MockupResult;        // rows + summary only; blocks {} and no texts/warnings (not compared)
      hits: BranchHit[];           // only cells that produced a value (V27); in evaluation order
    }
    export function probedEvaluate(template: RecorderTemplate, args: DirectionEvaluationArgs): ProbedResult;
    export function allBranchKeys(template: RecorderTemplate): string[];   // from the 80F inventory, sorted

  Rules:
  a. Mirror recorderTemplateMockup.ts:339-528 step for step (functions, shape, evaluationOrder, summary order,
     pre-row fields, blank rows, per-row std, error resolution, other summaries). Use the exported helpers; copy the
     private ones (buildCustomFunctions, buildShape, toCellResult, toCellError, resolveRowError) with a comment naming
     the source lines. Use evaluateWithProbe instead of evaluate. Do NOT edit recorderTemplateMockup.ts.
  b. Parse each column / summary expression once and reuse that AST; bind each function from
     parseFunctionDefinition(customFunctionToSource(fn)).body as the app does. Build a Map from each TernaryNode object
     of these ASTs to (itemKey, ternaryIndex), numbering by walk() pre-order exactly as the 80F inventory does.
     Identify branches by NODE OBJECT, never by position (80F: M_DT shares one).
  c. On branch-skipped: if the skipped node is the whenFalse of a mapped ternary -> outcome 'true'; whenTrue ->
     'false'; any other node (and / or) -> ignore. Track call-entered / call-exited as a stack so a hit inside a function
     records viaFunction.
  d. Collect a cell's hits; keep them only if that cell's evaluation produced a value (V27); discard them on error.
Tests (src/services/__tests__/phase80gBranchCoverage.test.ts):
  1a. Equality on real data: for Force Reference Case no. 1 (both directions, inputs mapped to MockInputSet), and the
      crosshead data, which you copy NOW (Task 1) into src/services/__tests__/fixtures/templateVerificationRanges.ts
      (Task 2 adds the ranges to the same file), for E2309 and E2658 (both directions each): probedEvaluate
      .result.rows and .summary deep-equal evaluateMockup(...) .rows and .summary for the same args, every cell, value
      and error (kind and message).
  1b. allBranchKeys has 104 / 84 / 42 keys, each itemKey#index present twice ('true', 'false'), and every hit key
      produced in any test is in that list.
  1c. Small synthetic templates (built in the test from the E2658 fixture, as 80F did): a known condition gives the
      known outcome; a nested ternary like M_DT gives two distinct keys; a function called from two columns records
      both calls with viaFunction; an `and` / `or` short-circuit gives no hit; a taken branch whose cell then errors
      gives no hit.
  1d. Force Reference Case no. 1: list the hit keys per direction in the RESULT (count only in the test).
If 1a or 1b fails: STOP and report the cells / keys that differ. Do not change evaluateMockup or the inventory.

## Task 2 — Range data for the three fixtures (V22, V23, V25)
Create src/services/templateVerification/mockupRanges.ts with the TYPE only (no data), designed by you to express
the rules below (lists, numeric ranges with decimals or significant digits, relations to another input), and
src/services/__tests__/fixtures/templateVerificationRanges.ts with the data for the three fixtures. Every number
carries a comment: [data] with file:line, [formula] with the item key, or [planner] (this prompt). Rules (approved
table V25; the rules marked "precision rule" are the planner's necessary extension, see section 8 of the RESULT):
  Fixed, never generated (V23): STD_* coefficients and constants, record-standard constants, unit texts (Force uucUnit
  "N", reportUnit "kN"; crosshead as their data), so *_TO_N are fixed. INS1-6 always ticked (mustBeTicked).
  Directions: the generator chooses which directions to enable (at least one), via their enabledBy boxes.
  Force:
    - M_PT from [0, 0.0005, 0.05, 1, 2, 5, 10, 15, 20, 25, 30, 40, 50, 250] kN ([data] 0-50; [formula] cmc 1 / 100 /
      2000 / 247000 N).
    - M_STD: tension direction the "Tensile", compression the "Compressive" equation of CAL-FRC-003 when M_PT < 20,
      CAL-FRC-004 when M_PT >= 20 ([data] 2-15 / 20-50 kN; [planner] extension below 2 and above 50).
    - M_U1, M_U2, M_U3 = M_PT x (1 + d), d in [-5 %, +5 %] each; 2 decimals [data] (precision rule: 4 significant
      digits when 2 decimals would give fewer). M_U3R: not read by any formula — copy M_U3.
    - M_S1, M_S2, M_S3, M_S3R = the signal whose reference force (the template's own poly with the row's standard,
      x STD_TO_N / REPORT_TO_N) equals M_PT x (1 + s), s in [-5 %, +5 %] each; 5 decimals [data] (precision rule:
      4 significant digits when 5 decimals would give fewer). Solve numerically; report the method.
    - Z1-Z3 (direction inputs, TEXT) in [-0.4 %, +0.4 %] of the direction's highest point; 2 decimals [data]
      (precision rule as M_U).
    - Temperatures, every round of environmentRounds: 20.0-30.0 degC, 1 decimal.
    - uucResolution from the 1-2-5 sequence 0.001 ... 100 (TEXT, e.g. "0.02").
    - REV ticked or not.
  E2309 Rev.2:
    - M_PT from the data's 11 points [data :86-98] + [2, 1200] mm ([formula] cmcd 2.5 / 50 / 1000).
    - M_B1-3 = M_PT x (1 + d), d in [-5 %, +5 %] each; 5 decimals [data].
    - uucResolution 1-2-5 sequence 0.001 ... 100 [planner]; temperatures fixed at the data's 26.4 degC (no formula
      reads them); standard DMN_001 [data :83].
  E2658:
    - M_S from the data's 11 settings [data :119-131].
    - M_ST1-3 in [2, 81] mm, 5 decimals [data range]; M_TM1-3 in [5, 300] s, 2 decimals [planner / data];
      M_ENn = M_STn + M_S x (1 + e) x M_TMn / 60, e in [-30 %, +30 %], 5 decimals.
    - uucResolution 1-2-5 sequence 0.001 ... 100 [planner]; temperatures fixed at 26.4 degC [data]; standards DMN_001
      and record standard SW = CAL-ELC-001 [data :108-115].
Tests: 2a. each fixture's data names every generated input the inventory says its formulas read (and only typed
inputs); 2b. the Force data shown in Reference Case no. 1 lies inside the Force ranges except the points the ranges
deliberately add (list any value outside, do not widen a range to fit).

## Task 3 — Generator and coverage
Create src/services/templateVerification/mockupGenerator.ts:

    export interface CoverageReport {
      templateId: string; templateVersion: number | null;
      sets: Array<{ set: MockInputSet; newKeys: string[] }>;   // in order; newKeys = keys first covered by this set
      covered: string[];                                       // sorted
      notFound: Array<{ key: string; tries: number }>;         // "not found after N tries" (V27), never "unreachable"
      totalOutcomes: number;                                   // = allBranchKeys(template).length
      seed: number;
    }
    export function generateMockupSets(template: RecorderTemplate, ranges: <your type>, options?:
      { seed?: number; maxTriesPerOutcome?: number }): CoverageReport;

  Rules:
  a. Deterministic: a seeded PRNG written in the file (name the algorithm); no Math.random, Date, or iteration over
     unordered sources. Default seed and budget fixed in the file and printed in the RESULT.
  b. Every generated value obeys the ranges exactly (Task 2). A set has ONE row per enabled direction (V24). Only when
     an outcome is not found with one row, try 2 rows, then 3, up to template.defaultRowCount; such a set lists the
     outcome in addedRowsFor and has the fewest rows that worked.
  c. A set is kept only if it covers at least one outcome no earlier set covered. Keep the number of sets small; how
     you search (random draws, targeted mutation of the inputs a condition reads via the inventory's reads, etc.) is
     your design — explain it in the RESULT.
  d. Every kept set: evaluationArgs must not throw, and for every direction probedEvaluate(...).result must deep-equal
     evaluateMockup(...) rows and summary. If not, throw (this is the Task 1 rule enforced at run time).
Tests:
  3a. For each fixture: the report is JSON-serialisable; two runs give identical JSON strings.
  3b. Every value in every set is inside its range (check against the Task 2 data, not against the generator).
  3c. Every set: one row per enabled direction unless addedRowsFor is non-empty.
  3d. covered + notFound keys = allBranchKeys exactly, no overlap.
  3e. Force: M_B20#0:true is covered, by a set with addedRowsFor containing it (or, if not found, it is in notFound —
      report which).
  3f. Every set re-evaluated in the test with evaluateMockup equals probedEvaluate (independent of rule d).
Record in the RESULT, per fixture: number of sets; rows per set; covered / total; every notFound key with tries; the
Force sets in full (inputs) as a table.

## Task 4 — Final checks
    npx vitest run --reporter=dot     (whole suite — always)
    npx tsc --noEmit                  (always)
    npm run build                     (NOT required — only new files that nothing in the app imports)
Read only each run's summary and exit code. Known flakes: phase79dCorrections "3c", phase80dPlatformValidationField
"Task 2d". If anything fails, list the failing files, run each alone once, and report both results. Do not change them.

## Task 5 — Report
Write docs/PHASE_80G_RESULT.md containing:
  1. Pre-work output with HEAD and full paths.
  2. Baseline counts and exit codes.
  3. Files: every file created with lines; files newer than this prompt outside docs/ (command shown); confirm no
     existing file changed.
  4. Task 1 gate: 1a result per fixture and direction; 1b counts; 1d Force hit keys.
  5. Task 2: the range type, and every place a range rule could not be applied as written.
  6. Task 3: search design, seed, budget; per-fixture numbers; Force sets in full; every notFound key.
  7. Final counts, tsc exit code, build not run (reason).
  8. Every place this prompt was wrong, and every choice it did not decide (including the precision rule's effect).
  9. What 80G2 (the sample proposal) needs from this phase.

## Constraints
  - Touch ONLY: src/services/templateVerification/mockupInputSet.ts, probedEvaluation.ts, mockupRanges.ts,
    mockupGenerator.ts (all new); src/services/__tests__/fixtures/templateVerificationRanges.ts (new);
    src/services/__tests__/phase80gBranchCoverage.test.ts (new); docs/PHASE_80G_RESULT.md (new).
    Anything else, stop and ask.
  - Do NOT modify existing files, including tests, fixtures, the formula module, recorderTemplateMockup.ts,
    calculationInventory.ts. Do NOT add dependencies.
  - Production files import only: types; the formula module index; recorderTemplateMockup (exported helpers and
    evaluateMockup); recordEnvironment; recorderTemplateValidation; referenceStandardVariables; calculationInventory.
    Never from __tests__. No React, Firebase, file or network access.
  - Do not widen a range, change a rule or add an input to reach an outcome: report it as notFound.
  - Do not commit, push or deploy. Do not touch the worktree .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80G_RESULT.md` shows the pre-work, the baseline, the Task 1 gate passed (every cell equal on the real
   data of all three fixtures; 104 / 84 / 42 keys), only the seven named new files, final full run with no failure
   other than a known flake that passes alone, tsc exit 0.
2. The planner rebuilds the reports of the three fixtures outside the repo with the RESULT's code and gets the same
   JSON, re-checks every set against `evaluateMockup` and every value against the V25 ranges, and re-derives the
   covered / not-found lists.
3. The owner reads the Force sets table and the not-found list (if any) and says whether any value is unacceptable
   for an assessor (V25) and what to do with each not-found outcome (V18).
