# Phase 80G2 — RESULT: the hand-calculation sample plan (no screen)

Claude Opus 5.5, effort High, 2026-11-18. Prompt: `docs/PHASE_80G2_PROMPT_SAMPLE_PLAN.md`.

**Outcome:** the Task 1 gate passed on every cell of the three fixtures (1008 / 585 / 328 cells with a value, 0 value
mismatches, 0 outcome mismatches). Full coverage, no redundant step: **Force 103 steps, E2309 77, E2658 60**, all within
103 / 78 / 60, and each is the proven minimum for these sets (exact search, §5.3). No set dropped. Only the three named
new files. Final run and tsc: §6.

## 1. Pre-work

```
git branch                -> * feature/trace-ui  (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                             feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                             recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> 4cf4cb4
git worktree list         -> C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
                             C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line -> 161
node.exe processes        -> 37524 "C:\Program Files\nodejs\\node.exe" "C:\Program Files\nodejs\\node_modules\npm\bin\npm-cli.js" run dev
                             34108 "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
working directory         -> C:\Users\seela\Desktop\LIMS-New
```

As expected: feature/trace-ui at 4cf4cb4, 161 status lines, the main folder and the phase-75 worktree (not touched).
Vite runs from `C:\Users\seela\Desktop\LIMS-New\node_modules` (the main folder). `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup`
exists inside the project; no node process runs from it.

## 2. Baseline

`$since` = LastWriteTime of `docs\completed\PHASE_80G_CORRECTION_RESULT.md` = 2026-11-17 17:48:36. The command of the
prompt (`git ls-files -m -o --exclude-standard -- . ":(exclude)docs"` filtered on LastWriteTime > `$since`) printed
**nothing**. HEAD 4cf4cb4 and no app file in the list: the suite was NOT run as a baseline; carried from the previous
RESULT: 301 files / 5389 tests, 0 failed, tsc exit 0.

## 3. Files

Created (LF only, 0 CR bytes):

| File | Lines |
|---|---|
| `src/services/templateVerification/samplePlan.ts` | 673 |
| `src/services/__tests__/phase80g2SamplePlan.test.ts` | 391 |
| `docs/PHASE_80G2_RESULT.md` | this file |

Files newer than the prompt (LastWriteTime 2026-11-18 09:30:47) outside `docs/`, whole tree with node_modules, .git,
.claude, LIMS-New-Backup and dist pruned:

```
$p = (Get-Item docs\PHASE_80G2_PROMPT_SAMPLE_PLAN.md).LastWriteTime
Get-ChildItem -Recurse -File | Where-Object { $_.FullName -notmatch '\\(node_modules|\.git|\.claude|LIMS-New-Backup|docs|dist)\\' -and $_.LastWriteTime -gt $p }
-> C:\Users\seela\Desktop\LIMS-New\src\services\templateVerification\samplePlan.ts
   C:\Users\seela\Desktop\LIMS-New\src\services\__tests__\phase80g2SamplePlan.test.ts
```

No existing file changed. Nothing in the app imports `samplePlan.ts` (only the new test file does, grep of `src`).
Production imports of `samplePlan.ts`: `../../types` (types), the formula module index, `recorderTemplateMockup`
(`evaluateMockup`, `findStandardColumnKey`, `isRowEmpty`, type `MockupResult`), `recorderTemplateValidation`
(`preRowSummaryIds`, `rowVisibleSummaryIds`), `referenceStandardVariables` (`buildStandardVariables`),
`calculationInventory`, `mockupInputSet`, `probedEvaluation`, and `import type { CoverageReport }` from
`mockupGenerator`. Nothing from `__tests__`; no React, Firebase, file or network; no Math.random or dates.
One private helper of `recorderTemplateMockup.ts` is copied (as 80G did): `buildShape` :151-163, needed for
`validateColumnFormulas`' evaluation order.

Scratch scripts (fact checks, the exact search, the table below) ran with `npx tsx` from the session scratchpad, outside
the repo; nothing of them is in the project.

## 4. Task 1 — the gate

`candidateSteps(template, report)`: for every set of the report and every direction `evaluationArgs` gives,
`evaluateMockup` once (with `args.textNames`; blocks `{}` — rows and summaries do not read them); every formula-column
cell and summary field with a value (no error) is a candidate, re-evaluated ALONE with `evaluateWithProbe` on its own
parsed expression in the context the app builds (recorderTemplateMockup.ts :405-411 / :469-476 / :508-514), filled from
that evaluateMockup result:

- pre-row summary: the filled raw rows, env, the earlier pre-row summaries (app's pre-row topological order) that have
  a value;
- row cell: raw row + the row's formula values earlier in `validateColumnFormulas`' evaluation order that have a value
  (a failed one is left out, as the app leaves it out of `rowData`), env, std = `buildStandardVariables` of the row's
  standard, summary = pre-row values (null for a failed one, as the app);
- other summary: filled rows (raw + every formula value that has one), env, every summary earlier in the app's summary
  order that has a value;
- customFunctions = 80G's `buildCustomFunctions`.

Outcomes from `branch-skipped` mapped to keys by a walk() pre-order per item (whenFalse skipped = `:true`); the whole
mapping is checked against the 80F inventory (item, index, condition line:column) and throws if it differs. Functions
from `call-entered` (sorted, unique). Reads: first `resolve` of each name whose source is not `local`; label from the
template's columns / summary fields, else null. Aggregates from `aggregate` events.
Rule c is enforced in the module (throws): value `===` or both NaN, outcomes = the sorted unique keys of the 80G
`prepareProbedEvaluation(template).evaluate(args)` hits with the same cellKey and rowIndex. As an extra guard, the
module also throws if `compareWithMockup(probed, evaluateMockup)` is not empty.

| Fixture | Sets | Directions run | Candidates (cells with a value) |
|---|---|---|---|
| Force Rev.3 (`force-iso-7500-1-rev3`) | 11 | per set: enabled of T / C | **1008** |
| E2309 Rev.2 (`crosshead-astm-e2309-rev2`) | 8 | per set: enabled of AS / DS | **585** |
| E2658 (`crosshead-astm-e2658`) | 4 | per set: enabled of AS / DS | **328** |

These equal the planner's own cell counts in the 80G correction VERIFY (1008 / 585 / 328).

Tests (`phase80g2SamplePlan.test.ts`, 80G default seed 8007 / budget 100), all passed:

- **1a** (per fixture): the candidate count equals the test's own count of cells with a value (and the numbers above);
  for every candidate, `appValue` = the test's own `evaluateMockup` cell; the cell re-evaluated with plain `evaluate`
  in a context the TEST builds itself, more loosely than the module (the row with ALL its formula values, all summary
  values) = `appValue`; outcomes = the test's own `probedEvaluate` hits for that cell. 0 problems.
- **1b**: every read: `row-column` = the row's value in evaluateMockup's result; `summary` = the summary result; `env`
  **and** `report` / `uuc` / `rec` / `dir` / `rstd` (all read from the same env map) = the env map of `evaluationArgs`;
  `std` = `buildStandardVariables` of the row's standard; any other source fails the test. No name listed twice. Every
  aggregate's values = that column of evaluateMockup's rows. 0 problems.
- **1c**: the union of the candidates' covers holds every inventory item (57 / 46 / 45) and every `allBranchKeys` key
  (104 / 84 / 42); `sampleUniverse` = items ∪ keys (161 / 130 / 87).
- **1d**: Force `poly` and `sig2`, E2309 `up2`, E2658 `up2`: no ternaries in the inventory, and each appears in some
  candidate's `functionsCalled`.

## 5. Task 2 — selection and order

### 5.1 Method

Universe = every inventory item key + every branch outcome key. A candidate covers `coversOf` = its own item key, every
function it called, every outcome it took (no duplicates).

1. **Greedy**: while a key is uncovered, take the candidate covering the most uncovered keys. **Tie-break**: the
   candidate first in plan order (the candidates are listed in plan order: set report order → direction template
   order → pre-row summaries → rows ascending, cells in 80F order → other summaries in 80F order; strict `>` keeps the
   first). If no candidate adds anything while keys are open, it throws "full coverage cannot be reached".
2. **Remove redundant steps**: passes over the chosen steps in reverse pick order; a step whose every key is covered at
   least twice is removed (counts updated); repeat until a pass removes nothing.
3. **2-for-1 swaps**: in plan order, the first pair (x, y) of chosen steps such that ONE candidate (the first in plan
   order) covers every key only x or y covered is replaced by that candidate; step 2 runs again; repeat until no pair
   can be replaced. Each swap removes one step, so it ends.
4. Steps sorted into plan order, numbered 1..n.

Step 3 was added because the greedy alone is not minimal for E2309 (78, minimum 77, §5.3).

### 5.2 Numbers

| Fixture | Candidates | Universe | Greedy | Removed as redundant | Swaps | **Steps** | Limit | Sets used | Dropped |
|---|---|---|---|---|---|---|---|---|---|
| Force Rev.3 | 1008 | 161 (57 items + 104) | 103 | 0 | 0 | **103** | 103 | 11 (S01-S11) | none |
| E2309 Rev.2 | 585 | 130 (46 + 84) | 78 | 0 | 1 | **77** | 78 | 8 (S01-S08) | none |
| E2658 | 328 | 87 (45 + 42) | 60 | 0 | 0 | **60** | 60 | 4 (S01-S04) | none |

Steps per set and direction:

- Force: S01 T 51, S01 C 3, S02 T 1, S02 C 1, S03 T 3, S03 C 1, S04 T 4, S04 C 2, S05 T 4, S05 C 2, S06 C 2, S07 T 1,
  S07 C 23, S08 T 1, S09 C 2, S10 T 1, S11 C 1.
- E2309: S01 AS 37, S01 DS 2, S02 DS 5, S03 AS 6, S03 DS 8, S04 DS 1, S05 AS 5, S05 DS 1, S06 AS 5, S07 AS 5, S08 AS 1,
  S08 DS 1.
- E2658: S01 AS 40, S01 DS 3, S02 AS 3, S02 DS 4, S03 AS 3, S04 AS 3, S04 DS 4.

### 5.3 How far from the minimum

- A per-item lower bound (each step covers exactly ONE column / summary item, so the item's own outcomes need at least
  the minimum number of that item's cells covering them): 87 / 59 / 45. The rest of the steps are forced by the
  function outcomes and the 51 / 39 / 41 column and summary items.
- Exact minimum, by branch and bound with reductions (duplicate and dominated covers removed, branch on the key with
  fewest candidates, bound ceil(open / largest cover)); search completed (104 / 81 / 66 nodes): **103 / 77 / 60**.
  The plan reaches it on all three. Force has only 103 distinct non-dominated candidate covers, so every one of them is
  needed. The same exact search is test 2b, so the claim is re-checked on every run.
- Also tried in scratch: 300 randomized greedy + prune runs: best 103 / 77 / 60.

### 5.4 Tests (all passed)

- **2a**: every universe key covered; `covers` = `coversOf`; no step whose every key is covered twice (removing any
  single step leaves a key uncovered).
- **2b**: steps ≤ 103 / 78 / 60; `totals.steps` = steps; exact minimum = steps.
- **2c**: stepNo = 1..n; (set index, direction index, group pre-row/row/summary from the 80F stage, row, 80F order)
  strictly increasing; a step has a row exactly when its item is a column; label / readable = the 80F item's.
- **2d**: `sets` = exactly the report's sets with a step, in report order; `droppedSetIds` = the rest; templateId,
  templateVersion, seed = the report's; totals.items / outcomes = inventory / allBranchKeys.
- **2e**: `JSON.stringify(buildSamplePlan(...))` identical for the same report twice, and for a report generated again.

### 5.5 The Force plan

`Row` is the set's 0-based row (`—` = summary field). `App value` is evaluateMockup's value, full JavaScript precision.
Each step's `reads` (with the app's values, V32) and `aggregates` are in the plan object, not in this table.

| # | Set | Dir | Row | Item | Label | Functions called | Outcomes | App value |
|---|---|---|---|---|---|---|---|---|
| 1 | S01 | T | — | `SUMMARY_FN` | Highest point F_N | — | — | 30 |
| 2 | S01 | T | 0 | `M_F1` | Ref. force Run 1 | poly | — | 31.023510582990774 |
| 3 | S01 | T | 0 | `M_F2` | Ref. force Run 2 | poly | — | 31.33611608079554 |
| 4 | S01 | T | 0 | `M_F3` | Ref. force Run 3 | poly | — | 29.907134047663497 |
| 5 | S01 | T | 0 | `M_F3R` | Ref. force Run 3′ | — | `M_F3R#0:true` | "-" |
| 6 | S01 | T | 0 | `M_Q1` | q Run 1 (%) | — | `M_Q1#0:false` | -3.2991449509003434 |
| 7 | S01 | T | 0 | `M_Q2` | q Run 2 (%) | — | `M_Q2#0:false` | -4.263821583219068 |
| 8 | S01 | T | 0 | `M_Q3` | q Run 3 (%) | — | `M_Q3#0:false` | -0.9266486291258303 |
| 9 | S01 | T | 0 | `M_QM` | q mean (%) | — | `M_QM#0:false` | -2.8298717210817474 |
| 10 | S01 | T | 0 | `M_B` | b repeatability (%) | — | `M_B#0:false` | 3.3371729540932376 |
| 11 | S01 | T | 0 | `M_V` | v reversibility (%) | — | `M_V#0:true` | "-" |
| 12 | S01 | T | 0 | `M_A` | a resolution (%) | — | `M_A#0:false` | 0.33333333333333337 |
| 13 | S01 | T | 0 | `M_CLS` | Class | cls | `M_CLS#0:false` `cls#0:false` `cls#1:false` `cls#2:false` `cls#3:false` | "N/A" |
| 14 | S01 | T | 0 | `M_CLSN` | Class (number) | — | `M_CLSN#0:false` `M_CLSN#1:true` | 99 |
| 15 | S01 | T | 0 | `M_UREP` | u repeatability (%) | — | `M_UREP#0:false` | 0.9915213654701092 |
| 16 | S01 | T | 0 | `M_AZ` | a at zero (%) | — | `M_AZ#0:false` | 0.33333333333333337 |
| 17 | S01 | T | 0 | `M_AF` | a at force (%) | — | `M_AF#0:false` | 0.33333333333333337 |
| 18 | S01 | T | 0 | `M_URES` | u resolution (%) | — | `M_URES#0:false` | 0.27216552697590873 |
| 19 | S01 | T | 0 | `M_DT` | Temperature change (°C) | — | `M_DT#0:true` `M_DT#1:false` | 5.399999999999999 |
| 20 | S01 | T | 0 | `M_UCAL` | u calibration (%) | — | — | 0.22 |
| 21 | S01 | T | 0 | `M_UTEMP` | u temperature (%) | — | — | 0.09353074360871935 |
| 22 | S01 | T | 0 | `M_UDRIFT` | u drift (%) | — | — | 0.05773502691896258 |
| 23 | S01 | T | 0 | `M_ULIN` | u interpolation (%) | — | — | 0.011547005383792516 |
| 24 | S01 | T | 0 | `M_USTD` | u standard (%) | — | — | 0.24620046032992435 |
| 25 | S01 | T | 0 | `M_UC` | u combined (%) | — | `M_UC#0:false` | 1.057262199704714 |
| 26 | S01 | T | 0 | `M_NU` | Effective DoF | — | `M_NU#0:false` `M_NU#1:false` | 2.585547428257636 |
| 27 | S01 | T | 0 | `M_K` | Coverage factor k | — | `M_K#0:false` | 4.526550760081996 |
| 28 | S01 | T | 0 | `M_U` | U expanded (%) | — | `M_U#0:false` | 4.785751013679336 |
| 29 | S01 | T | 0 | `M_CMC` | CMC (%) | cmc | `M_CMC#0:false` `cmc#0:false` `cmc#1:false` `cmc#2:false` `cmc#4:true` | 0.26 |
| 30 | S01 | T | 0 | `M_REPU` | Reported U (%) | sig2 | `M_REPU#0:false` `M_REPU#1:false` | 4.8 |
| 31 | S01 | T | 0 | `M_B20` | Below 20 % | — | `M_B20#0:false` | 0 |
| 32 | S01 | T | 0 | `M_NA` | Not accredited | — | `M_NA#0:false` | 0 |
| 33 | S01 | T | 0 | `M_PTNZ` | Point (non-zero) | — | `M_PTNZ#0:true` | 30 |
| 34 | S01 | T | 0 | `M_SQ` | Eval., s(q) (%) | — | `M_SQ#0:false` | 1.7173653817842984 |
| 35 | S01 | T | 0 | `M_HREP` | Dist. factor u_rep | — | `M_HREP#0:false` | 1.7320508075688772 |
| 36 | S01 | T | 0 | `M_ERES` | Eval. (aF, aZ) (%) | — | `M_ERES#0:false` | 0.47140452079103173 |
| 37 | S01 | T | 0 | `M_MRES` | Dist. factor u_res | — | `M_MRES#0:false` | 1.7320508075688772 |
| 38 | S01 | T | 0 | `M_UCERT` | Cal. uncert. of std (%) | — | — | 0.44 |
| 39 | S01 | T | 0 | `M_PCAL` | Dist. factor u_cal | — | — | 2 |
| 40 | S01 | T | 0 | `M_TDRIFT` | Temp. drift x dT (%) | — | — | 0.16199999999999995 |
| 41 | S01 | T | 0 | `M_STEMP` | Dist. factor u_temp | — | — | 1.7320508075688772 |
| 42 | S01 | T | 0 | `M_DSTD` | Drift of std (%) | — | — | 0.1 |
| 43 | S01 | T | 0 | `M_VDRIFT` | Dist. factor u_drift | — | — | 1.7320508075688772 |
| 44 | S01 | T | 0 | `M_LIN` | Lin. approx. (%) | — | — | 0.02 |
| 45 | S01 | T | 0 | `M_YLIN` | Dist. factor u_lin | — | — | 1.7320508075688772 |
| 46 | S01 | T | — | `SUMMARY_F0` | Relative zero error f0 (%) | — | `SUMMARY_F0#0:true` | 0.000831 |
| 47 | S01 | T | — | `SUMMARY_F0CLSN` | Class from f0 | f0cls | `f0cls#0:true` | 0.5 |
| 48 | S01 | T | — | `SUMMARY_WORSTN` | Worst point class | — | — | 99 |
| 49 | S01 | T | — | `SUMMARY_CLSN` | Direction class (number) | — | — | 99 |
| 50 | S01 | T | — | `SUMMARY_CLS` | Direction class | — | `SUMMARY_CLS#0:true` | "N/A" |
| 51 | S01 | T | — | `SUMMARY_LLV` | Lower limit of verification | — | `SUMMARY_LLV#0:true` | "-" |
| 52 | S01 | C | 0 | `M_DT` | Temperature change (°C) | — | `M_DT#0:false` `M_DT#2:false` | 3.6999999999999993 |
| 53 | S01 | C | 0 | `M_CMC` | CMC (%) | cmc | `M_CMC#0:false` `cmc#0:false` `cmc#1:false` `cmc#2:true` `cmc#3:false` | 0.59 |
| 54 | S01 | C | — | `SUMMARY_F0` | Relative zero error f0 (%) | — | `SUMMARY_F0#0:false` | -0.0011114999999999999 |
| 55 | S02 | T | 0 | `M_NU` | Effective DoF | — | `M_NU#0:false` `M_NU#1:true` | 1000000 |
| 56 | S02 | C | 0 | `M_CMC` | CMC (%) | cmc | `M_CMC#0:false` `cmc#0:false` `cmc#1:true` | 0.26 |
| 57 | S03 | T | 0 | `M_CMC` | CMC (%) | cmc | `M_CMC#0:false` `cmc#0:true` | "-" |
| 58 | S03 | T | 0 | `M_REPU` | Reported U (%) | sig2 | `M_REPU#0:false` `M_REPU#1:true` | 0.5 |
| 59 | S03 | T | 0 | `M_NA` | Not accredited | — | `M_NA#0:true` | 1 |
| 60 | S03 | C | 0 | `M_CMC` | CMC (%) | cmc | `M_CMC#0:false` `cmc#0:false` `cmc#1:false` `cmc#2:false` `cmc#4:false` | 0.29 |
| 61 | S04 | T | 0 | `M_F3R` | Ref. force Run 3′ | poly | `M_F3R#0:false` | 14.282618377826395 |
| 62 | S04 | T | 0 | `M_V` | v reversibility (%) | — | `M_V#0:false` | 4.718025058446735 |
| 63 | S04 | T | 0 | `M_DT` | Temperature change (°C) | — | `M_DT#0:true` `M_DT#1:true` | 9.3 |
| 64 | S04 | T | — | `SUMMARY_F0CLSN` | Class from f0 | f0cls | `f0cls#0:false` `f0cls#1:false` `f0cls#2:false` `f0cls#3:false` | 99 |
| 65 | S04 | C | 0 | `M_DT` | Temperature change (°C) | — | `M_DT#0:false` `M_DT#2:true` | 9.100000000000001 |
| 66 | S04 | C | — | `SUMMARY_F0CLSN` | Class from f0 | f0cls | `f0cls#0:false` `f0cls#1:true` | 1 |
| 67 | S05 | T | 0 | `M_CLS` | Class | cls | `M_CLS#0:false` `cls#0:true` | 0.5 |
| 68 | S05 | T | 0 | `M_CLSN` | Class (number) | — | `M_CLSN#0:false` `M_CLSN#1:false` | 0.5 |
| 69 | S05 | T | — | `SUMMARY_CLS` | Direction class | — | `SUMMARY_CLS#0:false` | 0.5 |
| 70 | S05 | T | — | `SUMMARY_LLV` | Lower limit of verification | llv | `SUMMARY_LLV#0:false` `llv#0:true` | 40 |
| 71 | S05 | C | 0 | `M_CLS` | Class | cls | `M_CLS#0:false` `cls#0:false` `cls#1:true` | 1 |
| 72 | S05 | C | — | `SUMMARY_LLV` | Lower limit of verification | llv | `SUMMARY_LLV#0:false` `llv#0:false` `llv#1:true` | 20 |
| 73 | S06 | C | 0 | `M_CLS` | Class | cls | `M_CLS#0:false` `cls#0:false` `cls#1:false` `cls#2:true` | 2 |
| 74 | S06 | C | — | `SUMMARY_LLV` | Lower limit of verification | llv | `SUMMARY_LLV#0:false` `llv#0:false` `llv#1:false` `llv#2:true` | 10 |
| 75 | S07 | T | — | `SUMMARY_F0CLSN` | Class from f0 | f0cls | `f0cls#0:false` `f0cls#1:false` `f0cls#2:true` | 2 |
| 76 | S07 | C | 0 | `M_Q1` | q Run 1 (%) | — | `M_Q1#0:true` | "-" |
| 77 | S07 | C | 0 | `M_Q2` | q Run 2 (%) | — | `M_Q2#0:true` | "-" |
| 78 | S07 | C | 0 | `M_Q3` | q Run 3 (%) | — | `M_Q3#0:true` | "-" |
| 79 | S07 | C | 0 | `M_QM` | q mean (%) | — | `M_QM#0:true` | "-" |
| 80 | S07 | C | 0 | `M_B` | b repeatability (%) | — | `M_B#0:true` | "-" |
| 81 | S07 | C | 0 | `M_A` | a resolution (%) | — | `M_A#0:true` | "-" |
| 82 | S07 | C | 0 | `M_CLS` | Class | — | `M_CLS#0:true` | "-" |
| 83 | S07 | C | 0 | `M_CLSN` | Class (number) | — | `M_CLSN#0:true` | 0 |
| 84 | S07 | C | 0 | `M_UREP` | u repeatability (%) | — | `M_UREP#0:true` | "-" |
| 85 | S07 | C | 0 | `M_AZ` | a at zero (%) | — | `M_AZ#0:true` | "-" |
| 86 | S07 | C | 0 | `M_AF` | a at force (%) | — | `M_AF#0:true` | "-" |
| 87 | S07 | C | 0 | `M_URES` | u resolution (%) | — | `M_URES#0:true` | "-" |
| 88 | S07 | C | 0 | `M_UC` | u combined (%) | — | `M_UC#0:true` | "-" |
| 89 | S07 | C | 0 | `M_NU` | Effective DoF | — | `M_NU#0:true` | "-" |
| 90 | S07 | C | 0 | `M_K` | Coverage factor k | — | `M_K#0:true` | "-" |
| 91 | S07 | C | 0 | `M_U` | U expanded (%) | — | `M_U#0:true` | "-" |
| 92 | S07 | C | 0 | `M_CMC` | CMC (%) | — | `M_CMC#0:true` | "-" |
| 93 | S07 | C | 0 | `M_REPU` | Reported U (%) | — | `M_REPU#0:true` | "-" |
| 94 | S07 | C | 0 | `M_PTNZ` | Point (non-zero) | — | `M_PTNZ#0:false` | 0 |
| 95 | S07 | C | 0 | `M_SQ` | Eval., s(q) (%) | — | `M_SQ#0:true` | "-" |
| 96 | S07 | C | 0 | `M_HREP` | Dist. factor u_rep | — | `M_HREP#0:true` | "-" |
| 97 | S07 | C | 0 | `M_ERES` | Eval. (aF, aZ) (%) | — | `M_ERES#0:true` | "-" |
| 98 | S07 | C | 0 | `M_MRES` | Dist. factor u_res | — | `M_MRES#0:true` | "-" |
| 99 | S08 | T | 0 | `M_CMC` | CMC (%) | cmc | `M_CMC#0:false` `cmc#0:false` `cmc#1:false` `cmc#2:true` `cmc#3:true` | 0.21 |
| 100 | S09 | C | 0 | `M_CLS` | Class | cls | `M_CLS#0:false` `cls#0:false` `cls#1:false` `cls#2:false` `cls#3:true` | 3 |
| 101 | S09 | C | — | `SUMMARY_LLV` | Lower limit of verification | llv | `SUMMARY_LLV#0:false` `llv#0:false` `llv#1:false` `llv#2:false` | 1.34 |
| 102 | S10 | T | — | `SUMMARY_F0CLSN` | Class from f0 | f0cls | `f0cls#0:false` `f0cls#1:false` `f0cls#2:false` `f0cls#3:true` | 3 |
| 103 | S11 | C | 1 | `M_B20` | Below 20 % | — | `M_B20#0:true` | 1 |

## 6. Final checks

| Check | Result |
|---|---|
| `npx vitest run src/services/__tests__/phase80g2SamplePlan.test.ts` | 1 file / 27 tests passed |
| `npx vitest run --reporter=dot`, run 1 (09:40:30) | **302 files / 5416 tests passed, 0 failed; 1 unhandled error; exit 1** |
| `npx vitest run --reporter=dot`, run 2 | **302 files / 5416 tests passed, 0 failed, 0 errors; exit 0** (321 s) |
| `npx tsc --noEmit` | **exit 0** |
| `npx tsc --noEmit -p <scratch config>` (the two new files; `tsconfig.json` excludes `__tests__`) | exit 0 |
| `npm run build` | not run: only new files, and nothing in the app imports them |

Run 1: every test passed, but vitest reported one "Unhandled Error": `Error: [vitest-worker]: Timeout calling
"onTaskUpdate"` (`rpc.-pEldfrD.js:53`), a worker-to-runner RPC timeout with no test or file named. That made the exit
code 1. During run 1 I was also running `tsc` and several `npx tsx` scratch scripts on the same PC. With no failing
test, there was no file to run alone, so I ran the whole suite once more with nothing else running (run 2): exit 0.
Counts vs the previous RESULT: +1 file, +27 tests (301 / 5389 → 302 / 5416). The known flaky tests
(`phase80dPlatformValidationField`, `phase79dCorrections` "3c") passed in both runs.


## 7. Where the prompt was wrong, and choices it did not decide

### 7.1 Wrong or imprecise (none changed a value, a key or a rule)

1. **"Choose ... as few as you can: e.g. greedy" with limits 103 / 78 / 60.** Greedy plus removal of redundant steps
   is not minimal for E2309: it gives 78, and the minimum for these sets is **77** (exact search, §5.3). Force 103 and
   E2658 60 are the minimum. I added a 2-for-1 swap step (§5.1 step 3), which reaches the minimum on all three.
2. **Rule 1b "Map ternary nodes of your own parse ... functions from
   parseFunctionDefinition(customFunctionToSource(fn)).body".** For a function body, a tree I parse myself can never
   match: the evaluator reports `branch-skipped` with nodes of the body it RUNS, which is the binding's `body` from
   `buildCustomFunctions`. So functions are mapped over the bindings' own trees. Those trees are exactly that
   `parseFunctionDefinition(customFunctionToSource(fn)).body` call. Columns and summary fields use my own parse.
3. **"call-entered event (evaluator.ts:775, type :244-256)".** The `call-entered` type is :244-254; :255-256 is
   `call-exited`. The emission at :775 is correct. Also, `call-entered` exists only for custom functions (builtins
   and column aggregates do not emit it, :695-744), so `functionsCalled` never lists a builtin.
4. **Test 1b names `env` only.** `report`, `uuc`, `rec`, `dir` and `rstd` reads also come from the env map
   (evaluator.ts :497-567). All of them are checked against `evaluationArgs`' env, and `std` reads against
   `buildStandardVariables`. Force reads include `REPORT_TO_N`, `UUC_RES`, `UUC_TO_N`, `REC_REV`, `DIR_IS_T`,
   `DIR_IN_Z1-3`.
5. **"rowIndex: 0-based row of the set"** vs the 80G hits' `rowIndex`, which counts the rows `evaluationArgs` keeps
   (only rows that hold data). For generator sets every row holds data, so the two are equal (the test asserts the
   counts match). The module maps them by object identity anyway, so a set with an empty row would still give the
   set's row.

Checked and correct: the API lines (`generateMockupSets` :1523, `CoverageReport` :100-112, `evaluationArgs` :89,
`DirectionEvaluationArgs` :65, `probedEvaluate` :507, `BranchHit` :71, `prepareProbedEvaluation` :249,
`allBranchKeys` :198, `buildCustomFunctions` :130 = recorderTemplateMockup.ts :137-149); ranges :271 / :353 / :443;
`ResolveSource` :216-227; contexts :405-411 / :469-476 / :508-514; functions without ternaries (Force `poly`, `sig2`;
E2309 `up2`; E2658 `up2`); items + outcomes 57 + 104 / 46 + 84 / 45 + 42; status 161 lines; the planner's greedy
counts 103 / 78 / 60 (my greedy, before swaps, gives the same).

### 7.2 Choices the prompt did not decide

1. The tie-break (first in plan order), the removal order (reverse pick order) and the swap step (§5.1).
2. `appValue` and outcome equality: the outcomes compared as sorted unique key lists; the 80G hits for a cell are
   collected the same way.
3. A row cell's context holds only the formula values EARLIER in the app's evaluation order (as the app builds it).
   The test uses the looser full row, as an independent check.
4. An extra guard in the module: `compareWithMockup(probed, evaluateMockup)` must be empty for every set and direction.
5. `covers` lists the item key first, then the functions (sorted), then the outcomes (sorted).
6. Exported beyond the prompt's API, for the tests and the RESULT: `runSamplePlan` (plan + `SelectionStats`),
   `coversOf`, `sampleUniverse`.
7. The exact-minimum check (test 2b) and the candidate counts 1008 / 585 / 328 (test 1a) were added as assertions.
8. Files read beyond the prompt's list, and why: `src/services/__tests__/phase80gBranchCoverage.test.ts` (imports
   :13-71, Task 3 set-up :836-900): which fixture templates the 80G tests use and how they call the generator;
   `evaluator.ts` :181-186 (`readCell`), :454-629 (`evaluateIdentifier`: which source each name gets) and :740-800
   (`call-entered` emission); `recorderTemplateMockup.ts` :130-150 (`buildCustomFunctions`, to check the prompt's
   claim) and :330-383 (the orders used to build contexts); `types/index.ts` `SummaryField` (label);
   `calculationInventory.ts` label lines (grep); the formula index and `recorderTemplateValidation` exports (grep);
   `tsconfig.json` (to type-check the test file). In `PHASE_80D_STATUS.md` my read printed past the 80G2 section into
   the two VERIFY sections below it (lines 173-252); I used them only to confirm the planner's cell counts.

## 8. What the storage / screen / report phases need from this one

- **Input:** `buildSamplePlan(template, generateMockupSets(template, ranges))`. Storing the plan JSON is enough to show
  it: each step carries the set, direction, row, item, label, readable formula, functions called, outcomes, reads
  (name, label, source, app value), aggregates (column values and result) and the app value. `sets` carries the
  inputs of the sets used. The plan is deterministic for a given report, but the report depends on the ranges, seed,
  budget and engine (80G), so **store the plan (or the report) rather than re-deriving it later**, and record
  `seed` / `templateVersion` with it.
- **Screen (80I):** the user confirms the sample; per step it shows `readable`, the reads with their app values
  (V32: not hand calculated), aggregates, and asks for the hand value. For a step with `functionsCalled`, the function
  body is part of the same step (V31): the screen needs the function source (80F inventory `expression` / `params`
  for kind `function`). Comparing the hand value with `appValue` needs a tolerance rule. Not decided here: the owner
  must rule on it.
- **Text values:** 27 / 8 / 7 plan steps have a text `appValue`: Force only `"-"` and `"N/A"` (e.g. `M_Q1`,
  `M_CLS`); E2309 `"N/A"`, `"-"` and class letters A-D; E2658 `"N/A"` and letters A-F. Some reads are text too
  (8 / 1 / 0). No boolean, NaN or infinite value occurs in the three plans (scratch check of every candidate). So the
  screen and the comparison must handle text equality as well as numbers.
- **Report:** the sets used (V33), `droppedSetIds` (empty for all three fixtures today), `totals`, and per step what it
  covers (`covers`), so the report can show that every formula, function and branch outcome is verified at least once
  (V8, V19).
- **NaN:** `JSON.stringify` writes NaN as `null`. No candidate of the three fixtures has a NaN or infinite app value
  (checked above), but storage of another template's plan should not rely on JSON for NaN.
- **Workload for the owner (Done-when 3):** Force 103 hand calculations, 51 of them in S01 T and 23 in S07 C; E2309
  77; E2658 60. These are the minimum for the current sets. Fewer would need different sets (outside this phase:
  sets, seed and budget not changed) or a looser rule than V8 / V19 / V31.
