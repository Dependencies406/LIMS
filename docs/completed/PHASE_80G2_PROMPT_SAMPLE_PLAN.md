# Phase 80G2 — The hand-calculation sample plan (no screen)

## Model and effort
**Claude Opus 5.5 · Effort: High**
New files only, over the closed 80G code (read only). The selection problem is a set cover and is settled in shape;
the silent risk is a step that claims to cover a formula, a function or a branch outcome it did not actually take, or
shows the user a value that is not the app's. Task 1 is a gate: every step is re-evaluated alone and must give the
app's value and the outcomes 80G recorded for that cell. STOP, do not work around, if: any re-evaluated cell differs
from `evaluateMockup`; the outcomes a step takes differ from 80G's hits for the same cell; full coverage cannot be
reached from the 80G sets; or a fact in this prompt is wrong.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, sections "Owner rulings for the verification process redesign" (V5, V7, V8,
V12, V19), "Owner rulings for 80G" (V21-V30) and "Owner rulings for 80G2" (V31-V33). Previous RESULT:
`docs/completed/PHASE_80G_CORRECTION_RESULT.md` (final 301 test files / 5389 tests, 0 failed, exit 0; tsc exit 0;
HEAD 4cf4cb4). 80G closed 2026-11-18.

The process (V5): (1) inventory (80F); (2) THIS PHASE: the program proposes the sample — which cells the user hand
calculates — later confirmed by the user on screen (80I); (3) mock-up inputs (80G). Rulings for the sample:
- V8: every formula (formula column, summary field, custom function) at least once, and every branch outcome (V19).
- V31: a cell that calls a custom function is ONE step, function body included; it verifies the cell's formula and
  every function it actually calls.
- V32 (and V7): a value a step reads from a cell not in the sample is shown with the app's value, not hand calculated.
- V33: a mock-up set with no step is dropped.
- V27 (80G): a cell counts only if it produced a value (no error).

Verified facts (planner, 2026-11-18, owner's PC, read only):
- 80G API: `generateMockupSets(template, ranges, options?)` `mockupGenerator.ts:1523`, `CoverageReport` :100-112
  (`sets: {set, newKeys}[]`, `covered`, `notFound`, `totalOutcomes`, `seed`); `evaluationArgs(template, set)`
  `mockupInputSet.ts:89` (`DirectionEvaluationArgs` :65); `probedEvaluate` `probedEvaluation.ts:507` (hits with
  `key`, `cellKey`, `rowIndex`, `viaFunction`; `BranchHit` :71), `prepareProbedEvaluation` :249, `allBranchKeys` :198,
  `buildCustomFunctions` :130 (the app's binding, copied from `recorderTemplateMockup.ts:137-149`). Ranges:
  `FORCE_RANGES` / `E2309_RANGES` / `E2658_RANGES` in `src/services/__tests__/fixtures/templateVerificationRanges.ts`
  :271 / :353 / :443 (test data, V22).
- 80F inventory: `buildCalculationInventory(template)` `calculationInventory.ts` (`items` in calculation order with
  `key`, `kind`, `label`, `readable`, `stage`, `order`, `ternaries`).
- 80G hits record ternary outcomes only. A function WITHOUT ternaries (Force `poly`, `sig2`; E2309 `up2`; E2658 `up2`)
  never appears in a hit, and the inventory's static `reads.functions` lists calls on untaken branches too — so which
  functions a step actually calls must come from the evaluator's `call-entered` event (`evaluator.ts:775`, type
  :244-256), not from either source.
- The evaluation contexts the app builds (`recorderTemplateMockup.ts`): pre-row summaries `kind: 'summary'` over the
  filled raw rows (:405-411); row cells `kind: 'row'`, row = raw row + the row's formula values so far, env, std
  (the row's standard via `buildStandardVariables`), summary = the pre-row values, customFunctions (:469-476); other
  summaries `kind: 'summary'` over the filled rows' data, env, all summary values so far, customFunctions (:508-514).
  The probe reports every name it resolves with its source and value (`resolve`, `ResolveSource` `evaluator.ts:216-227`)
  and every column aggregate with all its values (`aggregate`).
- Planner measurement (2026-11-18, own script outside the repo, greedy cover over the 80G corrected sets; a cell
  covers itself, the functions it calls and the outcomes it takes; each cell re-evaluated alone in a context rebuilt
  from evaluateMockup's results, 0 mismatches): Force 103 steps for 57 items + 104 outcomes; E2309 78 for 46 + 84;
  E2658 60 for 45 + 42.

The problem: nothing yet turns the mock-up sets into the list of hand calculations the user must do, in order, with
what the user is shown at each step and what the app's answer is.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80G2_PROMPT_SAMPLE_PLAN.md — this file
  - docs/PHASE_80D_STATUS.md, section "Owner rulings for 80G2" only
  - src/services/templateVerification/mockupGenerator.ts:100-130, :1434-1525 — the report you consume
  - src/services/templateVerification/mockupInputSet.ts:41-95 — sets and evaluation args
  - src/services/templateVerification/probedEvaluation.ts:65-135, :193-260, :500-551 — hits, bindings, compare
  - src/services/templateVerification/calculationInventory.ts:30-100 — item shape and order
  - src/modules/recorder/formula/evaluator.ts:216-306 — probe events
  - src/services/recorderTemplateMockup.ts:384-528 — the contexts the app builds
Do not read other files to "get context". If you need one, say which and why in the RESULT.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected:
feature/trace-ui at 4cf4cb4; `git status --short` 161 lines (160 at planner count 2026-11-18 + this prompt file); the
main folder and .claude/worktrees/phase-75-email-code-login-5aad3b (do not touch it).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_80G_CORRECTION_RESULT.md — final 301 files / 5389 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_80G_CORRECTION_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is 4cf4cb4 AND the list holds no app file: do NOT run the suite now; say so and show the list. Otherwise run
npx vitest run --reporter=dot and npx tsc --noEmit once and record them as the baseline.

## Task 1 — The gate: candidate steps, each re-evaluated alone. Nothing else starts until this passes.
Create src/services/templateVerification/samplePlan.ts. First the candidates:

    export interface StepRead {
      name: string;                // as the formula reads it, e.g. 'M_Q1', 'SUMMARY_FN', 'ENV_TEMP_R3', 'STD_C1'
      label: string | null;        // the column / summary label when the name is one, else null
      source: string;              // the probe's ResolveSource
      value: FormulaValue;         // the app's value the user is shown (V32)
    }
    export interface StepAggregate { functionName: string; column: string; values: number[]; value: number; }
    export interface CandidateStep {
      setId: string; directionId: string;
      rowIndex: number | null;     // 0-based row of the set; null for a summary field
      itemKey: string;             // 'M_SQ' or 'SUMMARY_FN', as the 80F inventory
      functionsCalled: string[];   // from call-entered, sorted, without duplicates
      outcomes: string[];          // branch keys taken, sorted, without duplicates
      reads: StepRead[];           // first resolution of each non-local name, in resolution order
      aggregates: StepAggregate[];
      appValue: FormulaValue;      // evaluateMockup's value of this cell
    }
    export function candidateSteps(template: RecorderTemplate, report: CoverageReport): CandidateStep[];

  Rules:
  a. For every set of the report and every direction of evaluationArgs(template, set): run evaluateMockup once;
     every formula-column cell of every row and every summary field that has a value (no error) is a candidate.
  b. Re-evaluate each candidate ALONE with evaluateWithProbe on its own parsed expression, in the context the app
     builds (recorderTemplateMockup.ts :405-411, :469-476, :508-514), filled from that evaluateMockup result (the row's
     earlier formula values, the pre-row summary values, all summary values, env, the row's std) and the bindings of
     buildCustomFunctions. Map ternary nodes of your own parse to keys exactly as 80F / 80G number them (walk
     pre-order; functions from parseFunctionDefinition(customFunctionToSource(fn)).body).
  c. The re-evaluated value must equal appValue (=== or both NaN). Its outcomes must equal the 80G probedEvaluate hits
     whose cellKey and rowIndex are this cell (same set, same direction). Either differing: STOP (throw).
  d. reads: resolve events whose source is not 'local' (function parameters are not shown). label from the template.
Tests (src/services/__tests__/phase80g2SamplePlan.test.ts), for the three fixtures with the 80G default seed/budget:
  1a. Every candidate: re-evaluated value = appValue, outcomes = 80G hits (rule c), checked again in the test.
  1b. Every `row-column` / `summary` / `env` read equals, respectively, the row's value in evaluateMockup's result, the
      summary result, the env map of evaluationArgs (test's own code).
  1c. The union of candidates covers every inventory item (functions via functionsCalled) and every allBranchKeys key.
  1d. A function without ternaries (Force poly and sig2) appears in functionsCalled of some candidate.
If 1a-1c fail: STOP and report.

## Task 2 — Selection and order
    export interface SampleStep extends CandidateStep {
      stepNo: number;              // 1-based, in plan order
      label: string; readable: string;   // from the 80F inventory item
      covers: string[];            // items and outcome keys this step covers (itself + functionsCalled + outcomes)
    }
    export interface SamplePlan {
      templateId: string; templateVersion: number | null; seed: number;
      sets: MockInputSet[];        // only the sets with at least one step (V33), in report order
      droppedSetIds: string[];
      steps: SampleStep[];
      totals: { items: number; outcomes: number; steps: number };
    }
    export function buildSamplePlan(template: RecorderTemplate, report: CoverageReport): SamplePlan;

  Rules:
  a. Universe = every inventory item key + every allBranchKeys key. Choose a subset of candidates covering it all,
     as few as you can: e.g. greedy (most uncovered first; ties broken deterministically — say how), then remove any
     step whose covers are all covered by the others (repeat until none). Explain the method in the RESULT.
  b. Order: set (report order) -> direction (template order) -> pre-row summaries -> rows ascending, each row's cells
     in 80F order -> other summaries in 80F order (the app's calculation order, V7).
  c. Deterministic: the same report gives the same plan, byte for byte (JSON).
Tests:
  2a. Every universe key is covered by some step; removing any single step leaves a key uncovered (no redundancy).
  2b. steps <= 103 / 78 / 60 (planner's greedy; a larger count is a STOP-and-report, not a fail to hide).
  2c. Order follows rule b; stepNo is 1..n.
  2d. sets = exactly the sets with a step; droppedSetIds = the rest.
  2e. Two runs give identical JSON.
Record in the RESULT, per fixture: steps, sets used / dropped, the method's numbers; for Force the full plan as a table
(stepNo, set, dir, row, itemKey, label, functionsCalled, outcomes, appValue).

## Task 3 — Final checks
    npx vitest run --reporter=dot     (whole suite — always)
    npx tsc --noEmit                  (always)
    npm run build                     (NOT required — only new files that nothing in the app imports)
Read only each run's summary and exit code. Known flaky: phase80dPlatformValidationField ("Task 1e", "Task 2d"),
phase79dCorrections "3c". If anything fails, list the failing files, run each alone once, and report both.

## Task 4 — Report
Write docs/PHASE_80G2_RESULT.md containing:
  1. Pre-work output with HEAD and full paths. 2. Baseline (carried with the list, or run).
  3. Files created with lines; files newer than this prompt outside docs/ (command shown); no existing file changed.
  4. Task 1 gate: candidate counts per fixture; 1a-1d results.
  5. Task 2: method, tie-breaks, per-fixture numbers; the Force plan table.
  6. Final counts, tsc exit code, build not run (reason).
  7. Every place this prompt was wrong, and every choice it did not decide.
  8. What the storage / screen / report phases need from this one.

## Constraints
  - Touch ONLY: src/services/templateVerification/samplePlan.ts (new);
    src/services/__tests__/phase80g2SamplePlan.test.ts (new); docs/PHASE_80G2_RESULT.md (new).
    Anything else, stop and ask.
  - Do NOT modify existing files, including the 80F / 80G files, fixtures and tests. Do NOT add dependencies.
  - Production imports only: types; the formula module index; recorderTemplateMockup; referenceStandardVariables;
    recorderTemplateValidation; the 80F / 80G modules (calculationInventory, mockupInputSet, probedEvaluation,
    mockupGenerator types). Never from __tests__. No React, Firebase, file or network access.
  - Do not change the sets, the seed or the budget to get a smaller plan.
  - Do not commit, push or deploy. Do not touch the worktree .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80G2_RESULT.md` shows the pre-work, the Task 1 gate passed, full coverage and no redundant step for
   all three fixtures, step counts within 103 / 78 / 60, only the three named new files, final full run with no
   failure other than a known flaky test that passes alone, tsc exit 0.
2. The planner rebuilds the three plans outside the repo with the RESULT's code: same JSON twice; every step
   re-evaluated with the planner's own context equals the app; coverage and non-redundancy re-derived.
3. The owner reads the Force plan table and says whether the number of hand calculations is workable.
