# Phase 80F — Calculation inventory of a Recorder Template — RESULT

Date: 2026-11-16. Prompt: `docs/PHASE_80F_PROMPT_CALCULATION_INVENTORY.md`. Nothing committed, pushed or deployed.

## 1. Pre-work

| Check | Output |
|---|---|
| `git branch` | `* feature/trace-ui` (others: master, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, recovery-*, `+ claude/phase-75-email-code-login-5aad3b`) |
| `git rev-parse --short HEAD` | `4cf4cb4` (as expected) |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New 4cf4cb4 [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 [claude/phase-75-email-code-login-5aad3b]` (not touched) |
| `git status --short \| Measure-Object -Line` | 151 lines (before this phase's files) |
| node processes | PID 1180 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`; PID 26236 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` |
| Working folder | `C:\Users\seela\Desktop\LIMS-New` |

Nothing runs from `LIMS-New-Backup`: the only vite process runs from `C:\Users\seela\Desktop\LIMS-New\node_modules`.
(PID 1180's command line does not show its folder; its child vite does.)

## 2. Baseline

The change-list command **worked as written** (PowerShell, no change). It did **not** return an empty list:

    .agents/skills/grill-with-docs/agents/openai.yaml   (16-Nov-26 14:39:47, untracked)
    skills-lock.json                                    (16-Nov-26 15:32:19, untracked)

Neither is app code (agent-skill files, outside src/public/functions/scripts and the config files, which is why the
planner's `find -newer` check found nothing). The rule says a non-empty list means "run the suite and tsc once", so I
did (plain `npx vitest run`, then `npx tsc --noEmit`):

- Baseline: **299 test files / 5304 tests: 1 failed file / 1 failed test**; 298 / 5303 passed. tsc **exit 0**.
- The failure is the known flake `phase79dCorrections.test.tsx` "3c. Start correction with no reason…"
  (`AssertionError: expected <button …> to be null`). Run alone once: **1 file / 25 tests, 0 failed**.
  The baseline run overlapped my two short runs of the new test file, which loads the CPU.
- So the baseline equals the 84 RESULT (299 / 5304) apart from that flake.

## 3. Files

Created (only these, plus this RESULT):

| File | Lines |
|---|---|
| `src/services/templateVerification/calculationInventory.ts` | 411 |
| `src/services/__tests__/phase80fCalculationInventory.test.ts` | 386 |
| `docs/PHASE_80F_RESULT.md` | this file |

No existing file changed. Files newer than the prompt outside docs/:

    $since = (Get-Item docs\PHASE_80F_PROMPT_CALCULATION_INVENTORY.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

    src/services/__tests__/phase80fCalculationInventory.test.ts
    src/services/templateVerification/calculationInventory.ts

Only the two new files. `git status --short` now shows 154 lines = 151 + 3 new untracked entries
(`?? src/services/templateVerification/`, `?? src/services/__tests__/phase80fCalculationInventory.test.ts`,
`?? docs/PHASE_80F_RESULT.md`).

(Two scratch scripts used to print the figures below lived in the session scratchpad, outside the repo.)

## 4. Task 1 — gate

**Passed.** Every number equals the planner's.

| Fixture | formula columns | with numberFormat | summary fields | custom functions | ternaries cols + summaries | ternaries in functions | branch outcomes | issues |
|---|---|---|---|---|---|---|---|---|
| `FORCE_REV3_TEMPLATE` | 44 | 10 | 7 | 6 | 36 | 16 | 104 | [] |
| `CROSSHEAD_REV2_TEMPLATE` | 34 | 0 | 5 | 7 | 20 | 22 | 84 | [] |
| `CROSSHEAD_SPEED_CERT_TEMPLATE` | 38 | 0 | 3 | 4 | 4 | 17 | 42 | [] |

Per-item ternaries as the code gives them (every other item 0), identical to the planner's list:

- Force: cls 4, cmc 5, f0cls 4, llv 3, M_F3R 1, M_Q1 1, M_Q2 1, M_Q3 1, M_QM 1, M_B 1, M_V 1, M_A 1, M_CLS 1,
  M_CLSN 2, M_UREP 1, M_AZ 1, M_AF 1, M_URES 1, M_DT 3, M_UC 1, M_NU 2, M_K 1, M_U 1, M_CMC 1, M_REPU 2, M_B20 1,
  M_NA 1, M_PTNZ 1, M_SQ 1, M_HREP 1, M_ERES 1, M_MRES 1, SUMMARY_F0 1, SUMMARY_CLS 1, SUMMARY_LLV 1 (poly, sig2: 0).
- E2309 Rev.2: clsres 4, clserr 4, letter 4, allow 4, llm 3, cmcd 3, M_RUN 2, M_EP 2, M_EMM 2, M_NU 1, M_REPU 1,
  M_T3 2, M_LLA 1, M_LLB 1, M_LLC 1, M_LLD 1, SUMMARY_LL 1, SUMMARY_LLW 4, SUMMARY_T3W 1 (up2: 0).
- E2658: clsspd 6, letter6 6, limspd 5, M_NU 1, M_T3 2, SUMMARY_T3W 1 (up2: 0).

numberFormat keys (Force): M_F1, M_F2, M_F3, M_F3R, M_QM, M_B, M_V, M_A, M_K, M_REPU. Crosshead (both): none.

**1c (M_DT).** Ternaries have index 0, 1, 2. The planner's reading is **confirmed**: the outer ternary's whenTrue is
the inner ternary (written in parentheses), and both have `position` line 1, column **2**. It is column 2, not 1,
because the parser drops the `(` at column 1 and the inner ternary takes its whenTrue's position (`MAX` at column 2).
Their conditions differ: outer `DIR_IS_T == 1` at 1:411, inner `REC_REV == 1` at 1:223. In walk order the inventory
gives `[{0, 1:411}, {1, 1:223}, {2, 1:666}]`, so the outer ternary comes first even though its condition is later in
the text. A function's ternaries are on line 2, as the prompt said (e.g. cls: 2:19, 2:114, 2:203, 2:288).

## 5. Task 2 — order

What `evaluateMockup` (`src/services/recorderTemplateMockup.ts`) does:

- :349 `buildCustomFunctions` (:137-149) binds **every** custom function at once
  (`parseFunctionDefinition(customFunctionToSource(fn))`). Functions are **not** ordered or computed as a stage:
  each is called when a formula reaches it. Listing them first, callees before callers, is the inventory's order
  for hand calculation. It does not contradict the app, because every function is available before any formula
  runs. See section 8.
- :353-358 formula columns (`type === 'formula' && expression`) and `validateColumnFormulas(...).evaluationOrder`.
- :363-381 summary edges (an Identifier `SUMMARY_<id>` naming an existing field) and `topologicalSort` over **all**
  summary fields → `summaryOrder`.
- :397-422 pre-row fields: `topologicalSort(preRowSummaryIds(template), summaryEdges).order`, evaluated **before**
  the rows.
- :428-489 the rows: formula columns in `evaluationOrder`.
- :497-523 the other summary fields in `summaryOrder`. **A pre-row field is not computed again after the rows**
  (:498-504: "keeps the result the rows saw — evaluated once"; it reuses `preRowResults`). :524-528 only copies a
  pre-row result into `summaryResults` if a loop among other fields cut `summaryOrder` short.
- :530 and on: report blocks (not part of the inventory).

This matches the rule in Task 2b, so there was no STOP. The inventory's "other summaries" are `summaryOrder` with the
pre-row fields removed, which is exactly the sequence :497-504 computes.

In all three fixtures no custom function calls another, so the function order equals template order. The
callee-before-caller rule is tested on a small synthetic template instead (see section 8).

Force order (57 items):

| order | key | stage | label | ternaries |
|---|---|---|---|---|
| 0 | poly | function | poly | 0 |
| 1 | cls | function | cls | 4 |
| 2 | cmc | function | cmc | 5 |
| 3 | sig2 | function | sig2 | 0 |
| 4 | f0cls | function | f0cls | 4 |
| 5 | llv | function | llv | 3 |
| 6 | SUMMARY_FN | pre-row-summary | Highest point F_N | 0 |
| 7 | M_F1 | column | Ref. force Run 1 | 0 |
| 8 | M_F2 | column | Ref. force Run 2 | 0 |
| 9 | M_F3 | column | Ref. force Run 3 | 0 |
| 10 | M_F3R | column | Ref. force Run 3′ | 1 |
| 11 | M_Q1 | column | q Run 1 (%) | 1 |
| 12 | M_Q2 | column | q Run 2 (%) | 1 |
| 13 | M_Q3 | column | q Run 3 (%) | 1 |
| 14 | M_QM | column | q mean (%) | 1 |
| 15 | M_B | column | b repeatability (%) | 1 |
| 16 | M_V | column | v reversibility (%) | 1 |
| 17 | M_A | column | a resolution (%) | 1 |
| 18 | M_CLS | column | Class | 1 |
| 19 | M_CLSN | column | Class (number) | 2 |
| 20 | M_UREP | column | u repeatability (%) | 1 |
| 21 | M_AZ | column | a at zero (%) | 1 |
| 22 | M_AF | column | a at force (%) | 1 |
| 23 | M_URES | column | u resolution (%) | 1 |
| 24 | M_DT | column | Temperature change (°C) | 3 |
| 25 | M_UCAL | column | u calibration (%) | 0 |
| 26 | M_UTEMP | column | u temperature (%) | 0 |
| 27 | M_UDRIFT | column | u drift (%) | 0 |
| 28 | M_ULIN | column | u interpolation (%) | 0 |
| 29 | M_USTD | column | u standard (%) | 0 |
| 30 | M_UC | column | u combined (%) | 1 |
| 31 | M_NU | column | Effective DoF | 2 |
| 32 | M_K | column | Coverage factor k | 1 |
| 33 | M_U | column | U expanded (%) | 1 |
| 34 | M_CMC | column | CMC (%) | 1 |
| 35 | M_REPU | column | Reported U (%) | 2 |
| 36 | M_B20 | column | Below 20 % | 1 |
| 37 | M_NA | column | Not accredited | 1 |
| 38 | M_PTNZ | column | Point (non-zero) | 1 |
| 39 | M_SQ | column | Eval., s(q) (%) | 1 |
| 40 | M_HREP | column | Dist. factor u_rep | 1 |
| 41 | M_ERES | column | Eval. (aF, aZ) (%) | 1 |
| 42 | M_MRES | column | Dist. factor u_res | 1 |
| 43 | M_UCERT | column | Cal. uncert. of std (%) | 0 |
| 44 | M_PCAL | column | Dist. factor u_cal | 0 |
| 45 | M_TDRIFT | column | Temp. drift x dT (%) | 0 |
| 46 | M_STEMP | column | Dist. factor u_temp | 0 |
| 47 | M_DSTD | column | Drift of std (%) | 0 |
| 48 | M_VDRIFT | column | Dist. factor u_drift | 0 |
| 49 | M_LIN | column | Lin. approx. (%) | 0 |
| 50 | M_YLIN | column | Dist. factor u_lin | 0 |
| 51 | SUMMARY_F0 | summary | Relative zero error f0 (%) | 1 |
| 52 | SUMMARY_F0CLSN | summary | Class from f0 | 0 |
| 53 | SUMMARY_WORSTN | summary | Worst point class | 0 |
| 54 | SUMMARY_CLSN | summary | Direction class (number) | 0 |
| 55 | SUMMARY_CLS | summary | Direction class | 1 |
| 56 | SUMMARY_LLV | summary | Lower limit of verification | 1 |

Columns that read no other formula column keep template order. That is why the 12 UncBudget columns (M_SQ … M_YLIN)
come last, after M_PTNZ, although several of them (e.g. M_TDRIFT reads M_DT) could be calculated earlier.

Reads (2c), as the code gives them:
- M_SQ: formulaColumns [M_Q1, M_Q2, M_Q3], inputColumns [M_PT].
- SUMMARY_LLV: summaries [SUMMARY_CLSN], functions [llv], other [REPORT_TO_N, UUC_RES, UUC_TO_N].
- SUMMARY_FN: inputColumns [M_PT]; pre-row (the only one), order 6, before every column that reads it.

## 6. Task 3 — readable strings (as the code gives them)

    M_SQ        "-" if [Cal. point] == 0 else STDEV([q Run 1 (%)], [q Run 2 (%)], [q Run 3 (%)])
    SUMMARY_LLV "-" if [Direction class (number)] >= 99 else llv([Direction class (number)]) * UUC_RES * UUC_TO_N / REPORT_TO_N
    SUMMARY_FN  col_max([Cal. point])
    M_F1        poly(STD_C0, STD_C1, STD_C2, STD_C3, STD_C4, STD_C5, [Std Run 1 (mV/V)]) * STD_TO_N / REPORT_TO_N

All four equal the planner's, character for character. The tests read the labels from the fixture. No readable of
the three fixtures still contains a column or summary-field name.

## 7. Final checks

| Run | Test files | Tests | Failed | Exit |
|---|---|---|---|---|
| `npx vitest run --reporter=dot` (whole suite) | 300 (299 passed) | 5346 (5345 passed) | 1 file / 1 test | 1 |
| `phase79dCorrections.test.tsx` alone (re-run once) | 1 | 25 | 0 | 0 |
| `npx tsc --noEmit` | | | | **0** |

- 300 / 5346 = the 84 baseline (299 / 5304) + the new file (42 tests: 37 for Tasks 1–3 + 5 synthetic).
- The single failure is the known timing flake `phase79dCorrections` "3c" (`expected <button …> to be null`). It
  failed in both full runs, the final one with nothing else running, and passed alone both times. Not changed.
  `phase80dPlatformValidationField` "Task 2d" passed in both full runs.
- **`--reporter=dot` works**: the summary (`Test Files … / Tests …`), the "Failed Tests" block with the failing file
  and test name, and the error are still printed. Console output from tests (stderr / `[phase80e]` lines) still
  appears.

`npm run build`: not run. This phase only adds new files that nothing in the app imports.

## 8. Where the prompt was wrong, and choices it did not decide

Prompt facts that turned out wrong or incomplete:
1. **Baseline expectation.** The change-list command is correct, but the list was not empty: it also catches untracked
   non-app files outside docs/ (`.agents/…`, `skills-lock.json`). So the baseline was run, not carried over.
2. **"Functions: the order the app computes them".** `evaluateMockup` does not order or compute functions. It binds
   them all up front (:137-149, :349) and calls each when a formula reaches it. The callee-before-caller order is the
   inventory's own reading order. It is consistent with the app, so I did not STOP, but the owner should know the
   app has no such stage.
3. **M_DT position.** The shared `position` is 1:2, not 1:1, because the parentheses are dropped. The planner's
   reading itself (same position, different conditions) holds.

Files read beyond the prompt's list (and why):
- `parser.ts:190-229`: to confirm that `( … )` returns the inner node (parentheses dropped). I did not read `trace.ts`.
- `lexer.ts:68-112`: how line/column are counted (`\r` skipped, column = UTF-16 offset + 1), needed to cut the
  readable text at the right place.
- `validator.ts:67-106` and `:764-782`: `TemplateShape`, and that `validateExpression` returns the AST even with
  resolution issues, so `evaluationOrder` depends on the parse tree only.
- `builtins.ts:140-159`: `isBuiltin` / `isColumnAggregate` signatures.
- `types/index.ts:1018-1074` (`ReportBlockColumn`, `ReportBlock`, for the table-block rule) and `:1252-1254`
  (`version`).
- `forceIso7500Rev3Template.ts`: to see the column definitions (`DECIMALS` at :39).

Choices the prompt did not decide:
- **Shape for `validateColumnFormulas`.** The app passes `rowSummaryIds: rowVisibleSummaryIds(template)`, which this
  module may not import. It passes `preRowSummaryIds(template)` instead. `evaluationOrder` does not depend on it,
  and test 2b proves the order equals the one from the app's exact shape (the test imports `rowVisibleSummaryIds`).
- **Imports.** `isBuiltin` and `isColumnAggregate` also come from the formula index (allowed: "from
  src/modules/recorder/formula (index)"). They separate built-ins (not listed) from unknown callees.
- **Extra issues** beyond the prompt's two (cycle; column reading a non-pre-row summary):
  - a function, column or summary that does not parse;
  - `SUMMARY_X` naming no summary field (still listed under `other`);
  - a call to a name that is neither a custom function nor a built-in or aggregate;
  - a table-block formula column;
  - a readable cut that does not find its name in the text (never happens on the fixtures).
  All are empty for the three fixtures.
- **Loops.** Items caught in a loop are not dropped. They go at the end of their stage, in template order, with an
  issue. A column the app never computes (cut by a cycle) is also named in an issue.
- **Pre-row stage** mirrors the app exactly: it includes whatever `topologicalSort(preRowSummaryIds, summaryEdges)`
  yields that is a real summary field.
- **Extra export.** `InventoryReads` is exported (the `reads` shape, the same as the prompt's inline type).
- **Copies.** `numberFormat` and `params` are copies, so nobody can change the template through the inventory (2d).
- **Extra tests** (5, synthetic, built from the E2658 fixture), because no fixture function calls another:
  - callee before caller; params not listed; a function ternary at line 2;
  - a function that does not parse;
  - a function loop;
  - a table-block formula column;
  - a column reading a non-pre-row summary.

## 9. What 80G needs from this phase

- `buildCalculationInventory(template)` → `items` in calculation order, each with `ternaries[]`
  (`index` in walk pre-order, condition `line`/`column` in the source the evaluator parses: line 2 for function
  bodies). An 80G branch probe should key a branch as (item key, ternary index, true/false). It can also match the
  evaluator's ternary node by the condition's position, which is unique per ternary (M_DT shows that
  `Ternary.position` is NOT unique).
- `counts.branchOutcomes` is the total to cover (104 / 84 / 42).
- A function's ternaries are reached only through calls. 80G must record which function call took which branch,
  across all calls, since one function may be called from many columns.
- The pre-row field (Force: SUMMARY_FN) is computed once, over the filled rows, before any column.
- `issues` must be empty before a verification is planned. A non-empty list means the template is one the app
  would refuse.
