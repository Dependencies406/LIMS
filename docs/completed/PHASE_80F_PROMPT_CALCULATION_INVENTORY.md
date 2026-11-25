# Phase 80F — Calculation inventory of a Recorder Template (no screen)

## Model and effort
**Claude Opus 5.5 · Effort: High**
New files only, over settled code (the formula parser and the record calculation are not changed). The hard part is
silent: a formula, a branch or a dependency that the inventory misses would later be left out of the user's hand
calculation without any error, and the verification would look complete when it is not. Task 1 is therefore a gate
whose numbers were measured independently by the planner (below). Stop, do not work around, if: a measured number in
this prompt does not match what your code gives; the parser gives a ternary or an identifier that this prompt's rules
do not place; or you find that the record calculation (`evaluateMockup`) orders the work differently from Task 2.

## Context for a fresh session
Governing documents: `docs/PHASE_80D_STATUS.md`, section "Owner rulings for the verification process redesign
(2026-11-16)" (rulings V1-V20 and the planner facts and measurement under them); ADR-018
(`docs/adr/ADR-018-recorder-template-validation.md`) for the background only. Previous RESULT:
`docs/completed/PHASE_84_RESULT.md` (final 299 test files / 5304 tests, 0 failed; tsc exit 0; build exit 0; :59-61).

The new verification process (V5): (1) the program lists every value a template calculates, its order and its
branches; (2) the user confirms each formula against the lab's Calibration Procedure and calculates by hand on
mock-up inputs, step by step; every formula at least once and every branch (V8). **This phase is step (1) only**, as
plain data: a later phase shows it on screen, generates the inputs (80G, which also checks which branches an input
set went through) and prints the report. A "branch" is one outcome of an `if ... else` (ternary); each ternary has two;
the sub-conditions of `and` / `or` are NOT counted (V19). Text blocks (report texts) are not part of the inventory (V10).

Verified facts (read by the planner on 2026-11-16, owner's PC, branch `feature/trace-ui`, HEAD 4cf4cb4):
- Parser: `parseExpression` `src/modules/recorder/formula/parser.ts:299`, `parseFunctionDefinition` :307; both
  exported from `src/modules/recorder/formula/index.ts`, with `walk` (`ast.ts:133-157`, pre-order: a ternary visits
  whenTrue, condition, whenFalse in that order, :150-154) and `topologicalSort` / `validateColumnFormulas` /
  `validateCustomFunctions` (index.ts:111-119).
- AST: `TernaryNode` `ast.ts:88-95`; its `position` is its whenTrue's position (`parser.ts:84`); the parser discards
  parentheses (`trace.ts:211-213`). `IdentifierNode` `ast.ts:46-50` (`name`, `position` 1-based line/column :13-18);
  `CallNode` :97-104 (`callee`, `args`).
- Names: a section column is read as `${section.id}_${column.id}` (`src/services/recorderTemplateMockup.ts:151-155`);
  a summary field as `SUMMARY_<id>` (`src/types/index.ts:984-986`). Formula columns are the section columns with
  `type === 'formula'` and an expression (`recorderTemplateMockup.ts:353-357`). Template shape: `RecorderTemplate`
  `src/types/index.ts:1177-1216` (`sections`, `summaryFields`, `customFunctions`, `reportBlocks?`); `RecordColumn`
  :619 (`numberFormat?`); `SummaryField` :984-999 (`numberFormat?`, `expression`); `CustomFunction` :611-617
  (`name`, `params`, `expression`); `NumberFormat` :604-608.
- How the app parses a custom function: `parseFunctionDefinition(customFunctionToSource(fn))`
  (`recorderTemplateMockup.ts:137-150`; `customFunctionToSource` `src/services/recorderTemplateValidation.ts:55-57`
  writes `def name(params):\n    return <expression>`, so the body is on line 2).
- The record calculation's order (`evaluateMockup`, `recorderTemplateMockup.ts:339`): formula columns in
  `validateColumnFormulas(...).evaluationOrder` (:358); summary fields topologically sorted on `SUMMARY_*` references
  (:361-380); Phase 49G "pre-row" summary fields (`preRowSummaryIds`, `recorderTemplateValidation.ts:425`) are
  evaluated BEFORE the rows (:384-400 and on). What happens to the pre-row fields after the rows: unverified — Task 2
  reads it.
- Template fixtures (`src/services/__tests__/fixtures/`): `FORCE_REV3_TEMPLATE` (`forceIso7500Rev3Template.ts`),
  `CROSSHEAD_REV2_TEMPLATE` (`crossheadE2309Rev2Template.ts`), `CROSSHEAD_SPEED_CERT_TEMPLATE`
  (`crossheadE2658CertificateTemplate.ts`, Phase 67F). Whether they equal the versions published in Firestore is
  unverified and does not matter here: the inventory takes any `RecorderTemplate`.

Planner measurement (2026-11-16; own script in the Linux VM outside the repo, the repo not touched; esbuild bundle;
`parseExpression` + `walk`, cross-checked by a regex count of `if` that gave the same totals; functions parsed with
`parseExpression(fn.expression)`, all 17 parsed):

| Fixture | formula columns | of which with `numberFormat` | summary fields | custom functions | ternaries in columns + summaries | ternaries in functions |
|---|---|---|---|---|---|---|
| `FORCE_REV3_TEMPLATE` | 44 | 10 | 7 | 6 | 36 | 16 |
| `CROSSHEAD_REV2_TEMPLATE` | 34 | 0 | 5 | 7 | 20 | 22 |
| `CROSSHEAD_SPEED_CERT_TEMPLATE` | 38 | 0 | 3 | 4 | 4 | 17 |

No summary field of the three has `numberFormat`. No table-block formula column in any of the three. Section id `M`
in all three. Branch outcomes (2 per ternary): Force 104, E2309 84, E2658 42.
Ternaries per item (every item not listed has 0):
- Force: M_F3R 1, M_Q1 1, M_Q2 1, M_Q3 1, M_QM 1, M_B 1, M_V 1, M_A 1, M_CLS 1, M_CLSN 2, M_UREP 1, M_AZ 1, M_AF 1,
  M_URES 1, M_DT 3, M_UC 1, M_NU 2, M_K 1, M_U 1, M_CMC 1, M_REPU 2, M_B20 1, M_NA 1, M_PTNZ 1, M_SQ 1, M_HREP 1,
  M_ERES 1, M_MRES 1, SUMMARY_F0 1, SUMMARY_CLS 1, SUMMARY_LLV 1; functions cls 4, cmc 5, f0cls 4, llv 3
  (poly, sig2: 0).
- E2309 Rev.2: M_RUN 2, M_EP 2, M_EMM 2, M_NU 1, M_REPU 1, M_T3 2, M_LLA 1, M_LLB 1, M_LLC 1, M_LLD 1, SUMMARY_LL 1,
  SUMMARY_LLW 4, SUMMARY_T3W 1; functions clsres 4, clserr 4, letter 4, allow 4, llm 3, cmcd 3 (up2: 0).
- E2658: M_NU 1, M_T3 2, SUMMARY_T3W 1; functions clsspd 6, letter6 6, limspd 5 (up2: 0).
Force's columns with `numberFormat`: M_F1, M_F2, M_F3, M_F3R, M_QM, M_B, M_V, M_A, M_K, M_REPU
(`forceIso7500Rev3Template.ts:39`). Force pre-row summary fields (`preRowSummaryIds`): FN only.
Readable form, worked by the planner with an independent token scan (expected values for Task 3):
- M_SQ `"-" if M_PT == 0 else STDEV(M_Q1, M_Q2, M_Q3)` ->
  `"-" if [Cal. point] == 0 else STDEV([q Run 1 (%)], [q Run 2 (%)], [q Run 3 (%)])`
- SUMMARY_LLV `"-" if SUMMARY_CLSN >= 99 else llv(SUMMARY_CLSN) * UUC_RES * UUC_TO_N / REPORT_TO_N` ->
  `"-" if [Direction class (number)] >= 99 else llv([Direction class (number)]) * UUC_RES * UUC_TO_N / REPORT_TO_N`
- SUMMARY_FN `col_max(M_PT)` -> `col_max([Cal. point])`
- M_F1: only `M_S1` changes, to `[Std Run 1 (mV/V)]`; the `STD_*`, `REPORT_TO_N` names stay.
Planner reading, unverified (Task 1 confirms): in M_DT the outer ternary's whenTrue is the inner one (written in
parentheses), so the two have the same `position`; their conditions' positions differ.

The problem this phase fixes: nothing in the app lists, for one template, every calculation the user must verify and
every branch to cover. Without that list the sample of V8 cannot be planned or proven complete.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80F_PROMPT_CALCULATION_INVENTORY.md — this file
  - src/modules/recorder/formula/ast.ts — the node types and walk()
  - src/modules/recorder/formula/parser.ts:60-90 and :295-315 — ternary positions; the two entry points
  - src/modules/recorder/formula/validator.ts:899-1010 — validateColumnFormulas, topologicalSort
  - src/services/recorderTemplateMockup.ts:137-163 and :339-520 — how the app parses functions, builds names,
    and orders the work (this is the order the inventory must follow)
  - src/services/recorderTemplateValidation.ts:55-57 and :400-450 — customFunctionToSource, rowVisibleSummaryIds,
    preRowSummaryIds
  - src/types/index.ts:604-620, :984-999, :1177-1216 — NumberFormat, CustomFunction, RecordColumn, SummaryField,
    RecorderTemplate
Do not read other files to "get context". If you need one, say which and why in the RESULT.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at 4cf4cb4. Expected worktrees: the main folder and
.claude/worktrees/phase-75-email-code-login-5aad3b (do not touch it). Most of the app's recent work, including the
whole validation module, is UNTRACKED (git status "??"): `git diff` does not show it; use file times.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_84_RESULT.md — final 299 files / 5304 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_84_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 4cf4cb4 AND that list is empty: do NOT run the suite now. The baseline is the 84 RESULT's final
counts; say so in the RESULT and show the empty list. Otherwise: report the list, then run the suite and tsc once
and record those counts as the baseline. (The planner's own check, 2026-11-16, with `find -newer` on src, public,
functions, scripts and the config files, found nothing newer.) This command has never been run before: record in
the RESULT whether it worked as written, and the exact form you used if you had to change it.

## Task 1 — The gate: inventory + the planner's numbers. Nothing else starts until this passes.
Create src/services/templateVerification/calculationInventory.ts exporting:

    export type InventoryItemKind = 'function' | 'summary' | 'column';
    export type InventoryStage = 'function' | 'pre-row-summary' | 'column' | 'summary';
    export interface InventoryTernary {
      index: number;      // 0-based, in walk() pre-order over this item's AST
      line: number;       // the CONDITION's position (1-based), in the source the app parses
      column: number;
    }
    export interface InventoryItem {
      kind: InventoryItemKind;
      key: string;        // 'M_SQ', 'SUMMARY_FN', or the function name
      id: string;         // column id, summary id, or function name
      label: string;      // column / summary label; the function name for a function
      expression: string; // exactly as stored on the template (never re-printed)
      readable: string;   // Task 3
      numberFormat: NumberFormat | null;   // set on the template; null when absent; always null for a function
      params: string[];   // function only; [] otherwise
      reads: {
        formulaColumns: string[]; inputColumns: string[]; summaries: string[];
        functions: string[]; other: string[];
      };                  // each sorted, without duplicates (Task 2)
      ternaries: InventoryTernary[];
      stage: InventoryStage;
      order: number;      // 0-based position in items
    }
    export interface CalculationInventory {
      templateId: string; templateName: string; templateVersion: number | null;
      items: InventoryItem[];
      counts: {
        formulaColumns: number; summaryFields: number; customFunctions: number;
        ternariesInFormulas: number; ternariesInFunctions: number; branchOutcomes: number;
        withNumberFormat: number;
      };
      issues: string[];   // anything the inventory could not place (Task 2); empty for the three fixtures
    }
    export function buildCalculationInventory(template: RecorderTemplate): CalculationInventory;

Rules:
  a. Items: every custom function, every summary field, every section column with type 'formula' and a non-empty
     expression (the same filter as recorderTemplateMockup.ts:353-357). Nothing else (no text blocks, no input
     columns). A table-block formula column, if a template has one, is NOT an item: add an issue naming it.
  b. Parse exactly as the app does: columns and summaries with parseExpression(expression); a function with
     parseFunctionDefinition(customFunctionToSource(fn)) and its .body (so line/column match what the evaluator
     sees in later phases). A parse error: the item stays, ternaries [], and an issue names it.
  c. Ternaries: every TernaryNode found by walk(), numbered in walk order. Count them; a ternary inside another
     ternary's branch counts too. and / or are not counted (V19).
  d. counts: ternariesInFormulas = columns + summaries; ternariesInFunctions = functions;
     branchOutcomes = 2 x (both); withNumberFormat = items with numberFormat !== null.

Test file: src/services/__tests__/phase80fCalculationInventory.test.ts. Gate tests, for each of the three fixtures:
  1a. counts equal the planner's table (all seven numbers; branchOutcomes 104 / 84 / 42).
  1b. the ternary count of EVERY item equals the planner's per-item list (items not listed: 0), and the set of keys
      with numberFormat equals the planner's list (Force) / is empty (Crosshead).
  1c. M_DT (Force) has ternaries with index 0, 1, 2; parse M_DT yourself in the test and report whether the outer and
      the inner ternary share Ternary.position (the planner's reading) and that their condition positions differ.
  1d. issues is [] for all three.
If 1a or 1b fails, STOP: report the number your code gives, the planner's number, and which items differ. Do not
change the planner's numbers.

## Task 2 — What each item reads, and the order
  a. reads, from walk() over the item's AST:
     - an Identifier naming a formula column -> formulaColumns; another section column -> inputColumns;
       SUMMARY_<id> of an existing summary field -> summaries;
     - a Call whose callee is a custom function of the template -> functions (built-ins and column aggregates
       such as col_max are not listed; their arguments are still walked);
     - inside a function, its params are not listed;
     - any other Identifier -> other (e.g. ENV_TEMP_R1, STD_C0, UUC_RES, REC_REV, DIR_IS_T, REPORT_TO_N).
  b. order: the stages in the order the app computes them: functions (callees before callers; topologicalSort over
     the call graph); then the pre-row summary fields (preRowSummaryIds, topologically sorted among themselves);
     then the formula columns in validateColumnFormulas(...).evaluationOrder; then the other summary fields,
     topologically sorted on SUMMARY_* references. Read recorderTemplateMockup.ts:339-520 first and state in the
     RESULT, with line numbers, that this is what evaluateMockup does, including whether a pre-row field is computed
     again after the rows. If the app's order differs from this rule, STOP and report.
  c. A cycle, or a column that reads a summary field that is not pre-row: an issue naming it (the app refuses
     such templates; the inventory does not hide it).
Tests (all three fixtures):
  2a. for every item, everything in reads.formulaColumns, reads.summaries and reads.functions has a smaller order.
  2b. the column items, in order, equal validateColumnFormulas(...).evaluationOrder for that template (build the
      shape in the test as recorderTemplateMockup.ts:151-163 does).
  2c. Force: SUMMARY_FN has stage 'pre-row-summary' and comes before every column that reads it; M_SQ reads
      formulaColumns [M_Q1, M_Q2, M_Q3], inputColumns [M_PT]; SUMMARY_LLV reads summaries [SUMMARY_CLSN],
      functions [llv], other [REPORT_TO_N, UUC_RES, UUC_TO_N].
  2d. calling buildCalculationInventory twice on the same template gives deep-equal results, and the template object
      is not changed (deep-equal to a structuredClone taken before).

## Task 3 — Readable form
readable = the stored expression with each column or summary-field name replaced by `[label]`, cut at the
Identifier's position in the ORIGINAL text (never re-printed from the AST; string literals untouched). Other names,
function names and params stay as written. A function's readable = its expression unchanged.
Tests: the four planner examples above, character for character (read the labels from the fixture, do not retype
them); no readable of the three fixtures still contains a column or summary-field name.

## Task 4 — Final checks
    npx vitest run --reporter=dot     (whole suite — always)
    npx tsc --noEmit                  (always)
    npm run build                     (NOT required — this phase only adds new files that nothing in the app
                                       imports yet)
`--reporter=dot` has never been used on this PC: record in the RESULT whether the summary (test files / tests /
failed) and the names of failing files are still printed; if not, run the plain form and say so. Read only each
run's summary and the exit code. Known timing flakes in the full run: phase80dPlatformValidationField "Task 2d",
phase79dCorrections "3c" (84 RESULT :19 used --testTimeout=30000). If anything fails, list the failing files, run each
alone once, and report both results. Do not change them.

## Task 5 — Report
Write docs/PHASE_80F_RESULT.md containing:
  1. Pre-work output with HEAD and the full paths.
  2. Baseline: carried from the 84 RESULT with the empty change list, or the counts you ran; whether the change-list
     command worked as written.
  3. Files: every file created, with lines; confirm no existing file changed (list files newer than this prompt
     outside docs/, with the command used).
  4. Task 1 gate output: the counts and per-item ternaries your code gives, against the planner's; 1c's answer.
  5. Task 2: the stage order as evaluateMockup does it (with line numbers); the full order of Force's items (key,
     stage, order) as a table.
  6. Task 3: the four readable strings as your code gives them.
  7. Final counts (test files / tests / failed), tsc exit code, build not run (reason); whether --reporter=dot worked.
  8. Every place where this prompt was wrong, and every choice this prompt did not decide.
  9. What the next phase (80G) needs from this one.

## Constraints
  - Touch ONLY: src/services/templateVerification/calculationInventory.ts (new),
    src/services/__tests__/phase80fCalculationInventory.test.ts (new), docs/PHASE_80F_RESULT.md (new).
    Anything else, stop and ask.
  - Do NOT modify existing files, including tests, fixtures, the formula module and recorderTemplateMockup.ts.
    If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Import only: types from src/types; from src/modules/recorder/formula (index); customFunctionToSource and
    preRowSummaryIds from src/services/recorderTemplateValidation. No React, no Firebase, no Firestore, no file or
    network access.
  - Do not evaluate any formula in this phase (no evaluate / evaluateMockup / traceRecord): branch coverage of an
    input set is phase 80G.
  - Do not commit, push or deploy. Do not touch the worktree .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80F_RESULT.md` shows: the pre-work; Task 1 gate passed with every count equal to the planner's table and
   per-item list; two new files and no other file changed; final full run 0 failed and tsc exit 0.
2. The planner rebuilds the inventory of the three fixtures with his own script outside the repo and gets the same
   counts, the same per-item ternaries and the same four readable strings.
3. Nothing for the owner to check on screen in this phase (there is no screen); the owner reads the Force order table
   in RESULT section 5 and says whether the sequence looks like the calculation sequence of SCS-CP-01.
