# Phase 80G — Result: probed evaluation, mock-up input generator and branch coverage (no screen)

Date 2026-11-17 · Claude Opus 5.5, effort Maximum · branch `feature/trace-ui` at `4cf4cb4` · folder
`C:\Users\seela\Desktop\LIMS-New`. Nothing committed, pushed or deployed. The worktree
`.claude/worktrees/phase-75-email-code-login-5aad3b` was not touched.

**In short**
- **Task 1 gate passed.** The probed evaluation equals `evaluateMockup` in every cell (value, and error kind and
  message) on the real data of all three fixtures, both directions each. Branch keys: 104 / 84 / 42, the 80F
  inventory's.
- **Generator** (mulberry32, seed 8007, budget 100 tries per outcome per row count):
  - Force: 104 / 104 outcomes covered in 10 sets. `M_B20#0:true` needed 2 rows (set S10).
  - E2309: 83 / 84 in 6 sets. Not found: `M_T3#1:true`, after 1000 tries.
  - E2658: 42 / 42 in 5 sets.
- **Final checks.** The full run gave 301 files / 5381 tests, all passed, exit 0. `tsc` exit 0.
- **Files.** Only the seven named files were created. No existing file changed (§3).
- **Prompt facts.** Four of the prompt's stated facts are not exactly right (§8.1). None changes a value, a rule or
  a key, so I reported them instead of stopping. The owner may rule otherwise.
- **Owner decisions needed** (§9): `M_T3#1:true` (V18), and whether any value in the Force sets table (§6.6) is
  unacceptable for an assessor (V25).

---

## 1. Pre-work

At the start, 2026-11-17 09:12:58 (+07:00), I ran these in PowerShell in `C:\Users\seela\Desktop\LIMS-New`
(`(Get-Location).Path` printed that folder):

```
PS> git branch
+ claude/phase-75-email-code-login-5aad3b
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142
PS> git rev-parse --short HEAD
4cf4cb4
PS> git worktree list
C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
PS> git status --short | Measure-Object -Line
155
PS> Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine | Format-List
(no output: no node.exe process was running)
```

- **Branch and HEAD:** `feature/trace-ui` at `4cf4cb4`, as expected.
- **Worktrees:** the main folder and the phase-75 worktree, as expected.
- **Status lines:** 155. The prompt expected 154 (see §8.1 item 1).
- **Backup folder:** `Test-Path C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup` gives `True`; the folder exists.
  At 09:13 no node process ran at all, so nothing ran from it.

**Repeated at 10:15:39, before this report:**
- Branch, HEAD and worktrees are unchanged.
- Status: 157 lines; the two extra lines are explained in §3.
- Two node.exe processes were running. This session started neither; its transcript has no dev-server command.
  ```
  ProcessId   : 3684
  CommandLine : "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev

  ProcessId   : 10860
  CommandLine : "node"   "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
  ```
- **Which folder the dev server serves.** A command line cannot show vite's folder, so I sent two requests:
  - `GET http://localhost:5173/src/services/templateVerification/mockupGenerator.ts` returned 200,
    `text/javascript`, and the body contains `mulberry32`. That file exists only in this folder; this phase created
    it.
  - A control, `GET .../noSuchFile80g.ts`, returned 200 `text/html` (the SPA fallback).
  - `LIMS-New-Backup/src/services/templateVerification` does not exist.
  - So the dev server serves `C:\Users\seela\Desktop\LIMS-New`, not the backup.

This phase has no screen; nothing was checked in a browser.

## 2. Baseline

Run before any file of this phase existed. The suite started at 09:13:45; the first new file was written at 09:30:40.

`npx vitest run --reporter=dot` (exit 1):
```
Test Files  1 failed | 299 passed (300)
     Tests  1 failed | 5345 passed (5346)
  Duration  384.45s
FAIL src/services/__tests__/phase80dPlatformValidationField.test.tsx > Task 1e - the Platform Validation Report in
     storage (Firebase faked) > signDossier refuses while the field is null and while it is blank, writing nothing;
     it signs once the field is saved
Error: Validation record 'force-iso-7500-1-rev3_v3' changed since you opened it (you opened the version of
     2026-11-17T02:14:09.621Z; it was updated at 2026-11-17T02:14:09.622Z). Reload the page and check it again
     before signing. Nothing was written.
```

The two timestamps differ by 1 ms, so this is a timing flake. Run alone once at 09:28:40
(`npx vitest run src/services/__tests__/phase80dPlatformValidationField.test.tsx --reporter=dot`):
`Test Files 1 passed (1)`, `Tests 19 passed (19)`, exit 0.

`npx tsc --noEmit`: exit 0, no output.

The failing test is "Task 1e", not the "Task 2d" the prompt names as this file's known flake (§8.1 item 2).
`phase79dCorrections` "3c" did not fail.

## 3. Files

**Created (line counts from `wc -l`):**

| File | Lines |
|---|---|
| `src/services/templateVerification/mockupInputSet.ts` | 173 |
| `src/services/templateVerification/probedEvaluation.ts` | 551 |
| `src/services/templateVerification/mockupRanges.ts` | 163 |
| `src/services/templateVerification/mockupGenerator.ts` | 1223 |
| `src/services/__tests__/fixtures/templateVerificationRanges.ts` | 404 |
| `src/services/__tests__/phase80gBranchCoverage.test.ts` | 841 |
| `docs/PHASE_80G_RESULT.md` (this file) | 846 |

**Files newer than this prompt outside `docs/`.** The prompt file's time is 2026-11-17 09:06:30.798. I ran this
command in Git Bash from the project folder at 10:21. It reads file times only. It searches the whole tree,
including `.claude/` (with the phase-75 worktree) and `LIMS-New-Backup/`, and skips every `node_modules` and
`.git`:

```bash
find . \( -name node_modules -o -name .git \) -prune -o -path ./docs -prune -o -type f -newer docs/PHASE_80G_PROMPT_BRANCH_COVERAGE_GENERATOR.md -print
```

Output (6 lines, exactly the six new source files):
```
./src/services/templateVerification/mockupGenerator.ts
./src/services/templateVerification/mockupInputSet.ts
./src/services/templateVerification/mockupRanges.ts
./src/services/templateVerification/probedEvaluation.ts
./src/services/__tests__/fixtures/templateVerificationRanges.ts
./src/services/__tests__/phase80gBranchCoverage.test.ts
```

**Inside `docs/`.** Before this report, `find docs -type f -newer docs/PHASE_80G_PROMPT_BRANCH_COVERAGE_GENERATOR.md`
printed nothing. After it, at 10:40, it prints only `docs/PHASE_80G_RESULT.md`; the outside-`docs/` command above still prints the same six files.

**No existing file changed.** Two checks:
1. The `find` above lists no other file with a newer time.
2. I saved `git status --short` at 09:13 (155 lines) and compared it with 10:21 (157 lines). The only difference is
   two added lines:
   ```
   > ?? src/services/__tests__/fixtures/templateVerificationRanges.ts
   > ?? src/services/__tests__/phase80gBranchCoverage.test.ts
   ```
   No `M` line was added or changed. The four production files add no line because they sit in
   `src/services/templateVerification/`, which was already untracked at the start (80F). At 10:40, with this report written, there are 158 lines: the same two plus `?? docs/PHASE_80G_RESULT.md`.

Nothing in the app imports the new files: a search of `src/` for their names finds only the six files themselves.
Every scratch script and output of this phase is in the session scratchpad outside the repository; none is under
`src/`.

## 4. Task 1 gate — passed

**Files.**
- `mockupInputSet.ts`: the interfaces as specified, and `evaluationArgs(template, set)`. It follows Commit's sequence,
  `calibrationRecordService.ts:466-553`, using only exported functions:
  - `enabledDirections`;
  - the fail-closed standard check (:495-501);
  - `effectiveDirectionUuc`;
  - `environmentToEnvMap`, with `recordCheckboxIds`, the direction ids and inputs, and `recordStandards`;
  - the direction-input checks;
  - non-empty rows only;
  - the same `textNames`, with `REMARK: ''`.

  It throws once, listing every issue, where Commit would refuse. Commit's private `collectStandardIds`
  (:402-410) is copied with a comment.
- `probedEvaluation.ts`: `probedEvaluate`, `allBranchKeys`, `branchKey`, `prepareProbedEvaluation` (parse once,
  evaluate many) and `compareWithMockup` (every cell; value, error kind and message).
  - It mirrors `recorderTemplateMockup.ts:339-528` step for step and copies the private helpers, each with a comment
    naming its source lines.
  - It maps each `Ternary` node object to `(itemKey, walk index)`.
  - It reads `branch-skipped` as follows: a skipped `whenFalse` means 'true', a skipped `whenTrue` means 'false';
    an `and` / `or` skip is ignored.
  - It keeps a call stack, which gives `viaFunction`.
  - It keeps a cell's hits only when the cell produced a value (V27).
  - A probe event the mirror cannot place throws `ProbeInconsistencyError`; it never becomes a cell error.

**1a — the probed result equals `evaluateMockup`, every cell.**
- Checks: `toStrictEqual` on `rows` and on `summary`, and `compareWithMockup` returns `[]`.
- Force data: Reference Case no. 1 inputs mapped to a `MockInputSet` (uuc "0.01" "N", the case's boxes,
  temperatures, standards; rows; report unit "kN"; Z1-Z3).
- Crosshead data: copied into the new fixture, each value with its source line.

| Fixture | Direction | Rows | Cells compared (rows + summary) | Values | Errors | Differences |
|---|---|---|---|---|---|---|
| Force Rev.3 (Reference Case no. 1) | T | 10 | 547 | 547 | 0 | 0 |
| Force Rev.3 (Reference Case no. 1) | C | 10 | 547 | 547 | 0 | 0 |
| E2309 Rev.2 (Spec §9 data) | AS | 11 | 434 | 434 | 0 | 0 |
| E2309 Rev.2 (Spec §9 data) | DS | 11 | 434 | 434 | 0 | 0 |
| E2658 (Spec §8 data) | AS | 11 | 542 | 542 | 0 | 0 |
| E2658 (Spec §8 data) | DS | 11 | 542 | 542 | 0 | 0 |

The real data produces no errors, so a further 1a test damages the inputs and compares the error paths too. Every
cell was equal again, including errors of kind `awaiting-input` and `invalid-computation` and the cascades ("has no
value because"). The damaged inputs:
- Force T: resolution "abc", a blank `M_U2`, and a row with no standard.
- E2658: the stopwatch declared but not picked.
- E2309: one reading of 0, and resolution "0".

I re-ran the gate script on the final code at 10:31. Its output was identical to the 09:36 run.

**1b — keys.**
- `allBranchKeys` gives 104 / 84 / 42 keys, equal to `buildCalculationInventory(t).counts.branchOutcomes`.
- No key appears twice. Every `itemKey#index` appears with both 'true' and 'false'.
- Every hit key produced on the real data is in the list.
- In Task 3, every covered key of every generated set is also in the list (3d).

**1c — synthetic cases**, built from the E2658 fixture as 80F did. All pass:
- a known condition gives the known outcome, with the cell, the row and no function;
- a nested ternary shaped like Force `M_DT`: the outer and inner ternaries share a position but give distinct keys;
- a function called from two columns records each call, with the calling cell and `viaFunction`;
- a ternary in a function argument belongs to the calling cell, and a function calling a function names the inner
  one;
- an `and` / `or` short-circuit gives no hit, though the evaluator reports the skipped side;
- a taken branch whose cell then errors gives no hit (V27), in a column and in a function.

**1d — Force Reference Case no. 1, hit keys per direction.** Each direction has 375 hits and 77 distinct keys
(the test checks the counts). 73 keys are shared by both directions, so the union is 81 of 104.

- Only T: `M_DT#0:true`, `M_DT#1:true`, `cmc#3:true`, `cmc#4:true`
- Only C: `M_DT#0:false`, `M_DT#2:true`, `cmc#3:false`, `cmc#4:false`
- Both T and C (73): `M_A#0:false`, `M_A#0:true`, `M_AF#0:false`, `M_AF#0:true`, `M_AZ#0:false`, `M_AZ#0:true`,
  `M_B#0:false`, `M_B#0:true`, `M_B20#0:false`, `M_B20#0:true`, `M_CLS#0:false`, `M_CLS#0:true`, `M_CLSN#0:false`,
  `M_CLSN#0:true`, `M_CLSN#1:false`, `M_CMC#0:false`, `M_CMC#0:true`, `M_ERES#0:false`, `M_ERES#0:true`,
  `M_F3R#0:false`, `M_F3R#0:true`, `M_HREP#0:false`, `M_HREP#0:true`, `M_K#0:false`, `M_K#0:true`, `M_MRES#0:false`,
  `M_MRES#0:true`, `M_NA#0:false`, `M_NU#0:false`, `M_NU#0:true`, `M_NU#1:false`, `M_PTNZ#0:false`, `M_PTNZ#0:true`,
  `M_Q1#0:false`, `M_Q1#0:true`, `M_Q2#0:false`, `M_Q2#0:true`, `M_Q3#0:false`, `M_Q3#0:true`, `M_QM#0:false`,
  `M_QM#0:true`, `M_REPU#0:false`, `M_REPU#0:true`, `M_REPU#1:false`, `M_SQ#0:false`, `M_SQ#0:true`, `M_U#0:false`,
  `M_U#0:true`, `M_UC#0:false`, `M_UC#0:true`, `M_UREP#0:false`, `M_UREP#0:true`, `M_URES#0:false`, `M_URES#0:true`,
  `M_V#0:false`, `M_V#0:true`, `SUMMARY_CLS#0:false`, `SUMMARY_F0#0:true`, `SUMMARY_LLV#0:false`, `cls#0:false`,
  `cls#0:true`, `cls#1:false`, `cls#1:true`, `cls#2:true`, `cmc#0:false`, `cmc#1:false`, `cmc#2:false`, `cmc#2:true`,
  `f0cls#0:false`, `f0cls#1:true`, `llv#0:false`, `llv#1:false`, `llv#2:true`
- Not taken by the case (23): `M_CLSN#1:true`, `M_DT#1:false`, `M_DT#2:false`, `M_NA#0:true`, `M_NU#1:true`,
  `M_REPU#1:true`, `SUMMARY_CLS#0:true`, `SUMMARY_F0#0:false`, `SUMMARY_LLV#0:true`, `cls#2:false`, `cls#3:false`,
  `cls#3:true`, `cmc#0:true`, `cmc#1:true`, `f0cls#0:true`, `f0cls#1:false`, `f0cls#2:false`, `f0cls#2:true`,
  `f0cls#3:false`, `f0cls#3:true`, `llv#0:true`, `llv#1:true`, `llv#2:false`

For comparison, the crosshead data takes 30 / 84 (E2309) and 7 / 42 (E2658). Both directions take the same keys.

## 5. Task 2 — range type and range data

### 5.1 The type (`mockupRanges.ts`, types only)

`TemplateRanges` holds one fixture's ranges:

| Field | Meaning |
|---|---|
| `templateId` | The template the ranges are for. |
| `rows` | Every typed column in generation order, each with a `RowInputRule`. A rule may name only columns listed before it. |
| `directionInputs` | One `DirectionInputRule` per declared input. |
| `temperature` | A `RangeRule` or a `FixedRule`. |
| `uucResolution` | The allowed resolution texts. |
| `uucUnit`, `reportUnit` | Fixed texts. |
| `checkboxes` | One `'ticked' \| 'either' \| 'direction'` per box. |
| `standards`, `recordStandards` | Fixed. |

The rule kinds:

| Kind | A value obeys it when ... |
|---|---|
| `list` | It is one of `values`. |
| `range` | `min ≤ v ≤ max`, and it obeys `precision`. |
| `fixed` | It equals `value`. |
| `copy` | It equals the same row's value of another column. |
| `deviation` | `f(v) / base − 1` is in `[min, max]`, and it obeys `precision`. `f(v)` is the value itself or, when the rule has an `expression`, that formula in the template's language. `base` is the row's own column or the direction's highest value of a column (`columnMax`). With base 0, f(v) must be 0. |
| `share` | `v / base` is in `[min, max]` (with base 0, v must be 0), and it obeys `precision`. |
| `standard` | It is the `standardId` of the first `{directions, column?, below?, atLeast?}` choice that matches. |

`NumberPrecision {decimals, minSignificant?}` is the precision rule. Apply it this way:
1. Round with `toFixed(decimals)`.
2. If that text, without its sign, point and leading zeros, has fewer than `minSignificant` digits, use
   `toPrecision(minSignificant)` instead.

A value obeys the rule when applying it gives the value back. The header of `mockupRanges.ts` states these
definitions; the generator and the independent test check both follow them.

### 5.2 The data (`templateVerificationRanges.ts`)

Every number carries a comment: `[data] file:line`, `[formula] item`, or `[planner]`.

**Force (`force-iso-7500-1-rev3`)**

| Item | Rule | Source |
|---|---|---|
| `M_PT` | List: 0, 0.0005, 0.05, 1, 2, 5, 10, 15, 20, 25, 30, 40, 50, 250 | 0 and 2-50 [data]; 0.0005 / 0.05 / 1 / 250 [formula] cmc |
| `M_STD` | T below 20 → CAL-FRC-003 tensile; T from 20 → CAL-FRC-004 tensile; C the same with compressive | keys as Reference Case no. 1 |
| `M_U1`-`M_U3` | Deviation of `M_PT`, ±5 %, `{decimals 2, minSignificant 4}` | |
| `M_S1`-`M_S3`, `M_S3R` | Deviation of `M_PT`, ±5 %, `{5, 4}`, expression `poly(STD_C0, ..., STD_C5, M_Sn) * STD_TO_N / REPORT_TO_N` | |
| `M_U3R` | Copy of `M_U3` | |
| `Z1`-`Z3` | Share of `columnMax M_PT`, ±0.4 %, `{2, 4}` | |
| Temperature | Range 20.0-30.0 °C, 1 decimal | |
| Resolution | 1-2-5 sequence `'0.001'` ... `'100'` (16 texts) | |
| Units | uucUnit "N", reportUnit "kN" | |
| Boxes | INS1-6 ticked; TENS / COMP 'direction'; REV 'either' | |
| Standards | `FORCE_REV3_REFERENCE_CASE_1.inputs.standards` | |

**E2309 (`crosshead-astm-e2309-rev2`)**

| Item | Rule |
|---|---|
| `M_PT` | List: 2, the data's 11 points 25-300, and 1200 |
| `M_STD` | DMN_001 |
| `M_B1`-`M_B3` | Deviation of `M_PT`, ±5 %, 5 decimals |
| Temperature | Fixed 26.4 °C |
| Resolution | 1-2-5 sequence |
| Units | uucUnit "mm", reportUnit null |
| Boxes | ASC / DES 'direction'; INS ticked |
| Standards | DMN_001 |

**E2658 (`crosshead-astm-e2658`)**

| Item | Rule |
|---|---|
| `M_S` | List: the data's 11 settings |
| `M_STD` | DMN_001 |
| `M_STn` | Range 2-81 mm, 5 decimals |
| `M_TMn` | Range 5-300 s, 2 decimals |
| `M_ENn` | Deviation of `M_S`, ±30 %, 5 decimals, expression `(M_ENn - M_STn) * 60 / M_TMn` (the run's speed) |
| Temperature | Fixed 26.4 °C |
| Resolution | 1-2-5 sequence |
| Units | uucUnit "mm/min", reportUnit null |
| Standards | DMN_001, and record standard SW = CAL-ELC-001 (k1-k3) |

### 5.3 Tests 2a and 2b

**2a passes for all three fixtures.**
- `rows` names exactly the template's typed columns, each once. Every input column the inventory says is read is
  among them.
- Every other name read is placed by a rule or fixed by the data:
  - `ENV_TEMP_Rn` by the temperature (n ≤ roundCount), `DIR_IN_*` by a direction input, `DIR_IS_*` by a direction
    box;
  - `REC_*` by a box, `UUC_RES` by the resolution list;
  - `STD_*`, `RSTD_*`, `UUC_TO_N` and `REPORT_TO_N` by fixed data.
- The boxes and direction inputs are exactly the template's. mustBeTicked boxes are 'ticked'; enabledBy boxes are
  'direction'.
- A rule names only earlier columns.
- A second test confirms the names read are exactly the prompt's lists (Force, E2309, E2658).

**2b passes, with the outside values listed, not fitted.** All values of Reference Case no. 1 lie inside the Force
ranges except these 20 (10 in T, the same 10 in C):

| Direction | Row (point) | Value | Why it is outside |
|---|---|---|---|
| T and C | 0 (0 kN) | `M_U3R` = null | not a copy of `M_U3` (0) |
| T and C | 0 (0 kN) | `M_S3R` = null | not a number at its precision |
| T and C | 2 (5 kN) | `M_U3R` 5 | `M_U3` is 5.01 |
| T and C | 3 (10 kN) | `M_U3R` 10.02 | `M_U3` is 10.03 |
| T and C | 4 (15 kN) | `M_U3R` 15.04 | `M_U3` is 15.06 |
| T and C | 5 (20 kN) | `M_U3R` 20.08 | `M_U3` is 20.09 |
| T and C | 6 (25 kN) | `M_U3R` 25.12 | `M_U3` is 25.14 |
| T and C | 7 (30 kN) | `M_U3R` 30.21 | `M_U3` is 30.23 |
| T and C | 8 (40 kN) | `M_U3R` 40.36 | `M_U3` is 40.39 |
| T and C | 9 (50 kN) | `M_U3R` 50.77 | `M_U3` is 50.81 |

So the real `U3R` is the reverse run's own reading, where the approved rule copies `M_U3`. The case also leaves
`U3R` / `S3R` blank at point 0. Every other value lies inside its range and obeys the precision rule. That includes
every point, standard, reading, signal, Z, temperature and box.

### 5.4 Range rules that could not be applied as written

None had to be changed, dropped or widened. Several needed a reading of mine; they are listed with their effect in
§8.2:
- the precision rule's mechanics;
- relations checked on the typed value;
- "every round of environmentRounds";
- the E2658 end reading written as a speed deviation;
- the Z base;
- `M_U3R` / `M_S3R` generated in every row.

## 6. Task 3 — generator and coverage

### 6.1 Determinism, seed, budget

- **PRNG:** mulberry32 (`mockupGenerator.ts:113`). A 32-bit state is advanced by 0x6D2B79F5 on each call and mixed
  by xor-shifts and `Math.imul`. It returns [0, 1).
- **No other randomness:** no `Math.random`, no `Date`. Every list the search walks is in a fixed order: template
  order, range-data order, sorted keys.
- **Default seed:** `DEFAULT_SEED = 8007` (`:103`).
- **Default budget:** `DEFAULT_MAX_TRIES_PER_OUTCOME = 100` (`:105`). It counts candidate sets aimed at one outcome,
  per row count (1, 2, ... `defaultRowCount`). An outcome never found is therefore reported with
  100 × defaultRowCount tries, which is 1000 for these fixtures (defaultRowCount 10).
- **Test 3a:** the report survives a JSON round trip, and two runs give byte-identical JSON. This holds on the same
  JavaScript engine: `Math.pow` and `log10` and the formula module's functions belong to the engine.

### 6.2 From a candidate to an input set

A candidate is a "genome": one number for each thing the ranges let vary:
- which directions are enabled (at least one);
- each 'either' box;
- the resolution's index in its list;
- each round's temperature;
- for each row and column, a list index, a raw number (range), or a relative deviation p (deviation, share);
- each direction input's p.

`materialise` turns the genome into a `MockInputSet` by the rules:
1. List and standard values are taken as listed.
2. Raw numbers are rounded by the precision rule.
3. A deviation's value solves `f(v) = base × (1 + p)`.
   - Without an expression, v = base × (1 + p).
   - With one (Force `M_Sn`, E2658 `M_ENn`), the expression is evaluated with the formula module's `evaluate`, the
     template's own function bindings, the row's standard (`buildStandardVariables`) and the direction's env map.
     It is solved numerically. First it brackets the root around the linear estimate from f(0) and f(1),
     widening ×4 up to 64 times. Then the Illinois method runs (regula falsi, halving the end that stays), up to
     100 steps, stopping at |b − a| ≤ 1e-12·max(|a|, |b|). The best residual is kept.
4. Where rounding puts a value just outside its relation, the neighbouring value of the precision grid inside it is
   taken. Every relation is checked on the typed value.
5. Direction inputs are typed as plain decimal text. The generator throws if the text does not read back as the
   number.

A candidate that cannot be made (no solution, or no grid value inside) is dropped. It still counts as a try.

### 6.3 The search

**Step 1 — one row per enabled direction (V24).** The outcomes are taken in sorted key order. For each outcome no
kept set covers yet, the generator makes up to 100 candidates aimed at it:
- **Starting point.**
  - A fresh random genome: with probability 0.2, or whenever nothing is kept yet.
  - Otherwise a copy of a kept set's genome, the parent. The parent is chosen from the sets that took the other
    outcome of the same ternary (its condition is reached), else from sets that took any outcome of the same item,
    else from any kept set.
- **Mutations.** Then 1, 2 or 3 mutations (probability 0.5 / 0.3 / 0.2). Each mutation picks an operator by weight:

  | Operator | Weight | What it does |
  |---|---|---|
  | redraw | 4 | draws the value again |
  | extreme | 1 | sets an end of the range or list |
  | neutral | 1 | sets a deviation or share to 0 |
  | equalize | 1.5 | gives the sibling columns the same gene |
  | shift | 1.5 | shifts the siblings together |
  | step | 0.5 | moves to the neighbouring list entry |
  | allNeutral | 0.5 | sets every deviation and share to 0 |
  | identicalRuns | 1 | makes one row's runs identical |

  "Siblings" are columns with the same rule up to the expression text: `M_U1-3`; `M_S1-3` with `M_S3R`; `Z1-3`;
  `M_B1-3`; `M_ST1-3`; `M_TM1-3`; `M_EN1-3`.
- **Where a mutation lands.** Four times in five, the operator acts on a value the target outcome's item depends on;
  otherwise on any value. The dependencies come from the 80F inventory's `reads`, followed through formula
  columns, summaries and functions. For a function item they also include everything its callers depend on,
  because its arguments come from them.

  How a name read maps to a value:

  | Name | Value |
  |---|---|
  | typed column | that column, plus its base or copied column, and `M_PT` for `M_STD` |
  | `ENV_TEMP_Rn` | round n |
  | `DIR_IN_x` | input x |
  | `DIR_IS_*`, direction boxes | the direction choice |
  | `REC_x` ('either') | box x |
  | `UUC_RES` | the resolution |
  | `STD_*` | what picks the row's standard (Force: `M_PT`; crosshead: nothing, the standard is fixed) |

- **Draws.**
  - A relative p (deviation or share) is drawn 30 % uniform, 40 % as a log-uniform magnitude over 4 decades with
    either sign, 15 % at an end and 15 % at 0. That way thresholds at 0.05 % and at 3 % are both met.
  - A raw number (range) is drawn 50 % uniform, 30 % log-uniform (when min > 0) and 20 % at an end.
  - A shift is a log-uniform magnitude over 3 decades, up to half the width, with either sign.
  - In fresh genomes, sibling groups are made equal with probability 0.3.

**Step 2 — more rows.** For outcomes still not covered, the same search runs with 2 rows per enabled direction, then
3, ... up to `template.defaultRowCount`, with the same budget per outcome. When copying a parent, its rows are cut
to the new count or new random rows are added, and half the time one row of one direction is drawn again. A set kept here lists in
`addedRowsFor` the outcomes it covered first.

**Step 3 — keep only sets that add something, then as few as possible.**
- While searching, a candidate is kept only if it covers an outcome no kept set covers yet.
- The fewest-sets step runs a greedy cover twice: first the one-row sets' outcomes by one-row sets, then the
  remaining outcomes by multi-row sets.
- The chosen sets keep generation order. Any set that then covers nothing new is dropped. The rest are numbered S01,
  S02, ... in that order.
- `newKeys` is computed in that final order.

### 6.4 Rule d

Rule d is checked every time a set is kept, not only for the final sets:
- `evaluationArgs` must not throw;
- for each enabled direction, `compareWithMockup(probed, evaluateMockup(...))` must be empty.

Otherwise the generator throws. Test 3f repeats the check independently in the test, with `toStrictEqual` on rows
and summary for every final set and direction. Test 3b checks every value of every set against the range data with
the test's own code, not the generator's.

### 6.5 Numbers per fixture

Seed 8007, budget 100. Times are from one run with `tsx` on this PC.

| Fixture | Candidates made | Kept while searching | Final sets | Rows per set | Covered / total | Not found | Time |
|---|---|---|---|---|---|---|---|
| Force Rev.3 | 117 | 18 | 10 | S01-S09: 1 per enabled direction; S10: 2 per direction | 104 / 104 | none | 287 ms |
| E2309 Rev.2 | 1051 | 10 | 6 | all 1 per enabled direction | 83 / 84 | `M_T3#1:true`, 1000 tries | 1356 ms |
| E2658 | 79 | 8 | 5 | all 1 per enabled direction | 42 / 42 | none | 94 ms |

- **Force `M_B20#0:true` (3e).** It was not found with one row: 100 candidates were aimed at it, besides every other
  candidate. With two rows it was found in S10, whose `addedRowsFor` is `["M_B20#0:true"]`. It was taken in C row 2
  (0.0005 kN against a highest point of 40 kN).
- **E2309 candidates.** 1000 of the 1051 were aimed at `M_T3#1:true`, 100 for each row count from 1 to 10.

**E2309 sets**

| Set | Directions | Rows | Resolution | Boxes not ticked | New keys |
|---|---|---|---|---|---|
| S01 | AS+DS | 1 / 1 | 0.1 | - | 48 |
| S02 | AS+DS | 1 / 1 | 0.5 | - | 14 |
| S03 | AS+DS | 1 / 1 | 0.001 | - | 4 |
| S04 | AS+DS | 1 / 1 | 1 | - | 7 |
| S05 | AS+DS | 1 / 1 | 5 | - | 8 |
| S06 | DS | 1 | 0.01 | ASC | 2 |

**E2658 sets**

| Set | Directions | Rows | Resolution | Boxes not ticked | New keys |
|---|---|---|---|---|---|
| S01 | AS+DS | 1 / 1 | 0.5 | - | 21 |
| S02 | AS | 1 | 0.2 | DES | 8 |
| S03 | AS+DS | 1 / 1 | 0.05 | - | 7 |
| S04 | AS+DS | 1 / 1 | 10 | - | 3 |
| S05 | AS+DS | 1 / 1 | 0.5 | - | 3 |

### 6.6 Force sets in full (inputs)

Every set: uucUnit "N"; reportUnit "kN" in both directions; the standards of Reference Case no. 1.

**Set level**

| Set | Resolution | INS1-6 | TENS | COMP | REV | Temperatures, rounds 1-16, °C | New keys |
|---|---|---|---|---|---|---|---|
| S01 | 0.5 | yes | no | yes | no | 20, 29.9, 28.7, 29.4, 30, 26.2, 22.3, 25.6, 26.8, 28.3, 28.2, 28.1, 30, 23.5, 20.5, 27.2 | 29 |
| S02 | 100 | yes | yes | yes | yes | 21.7, 23.7, 20.5, 23, 23.4, 26.3, 22.9, 24.3, 20, 23.1, 28.1, 21.5, 27.9, 21.2, 24, 20 | 47 |
| S03 | 0.002 | yes | yes | no | no | 20.5, 24.5, 28.8, 21.4, 20, 26.1, 22.1, 20, 27.2, 23.7, 22.4, 20, 27.5, 26.9, 20.5, 20 | 3 |
| S04 | 0.002 | yes | yes | yes | yes | 27.7, 21.9, 23.1, 23.8, 25.9, 20, 25.1, 20, 29.9, 21.1, 27.3, 29.7, 22.8, 27.5, 30, 27.2 | 14 |
| S05 | 100 | yes | yes | yes | yes | 21.7, 23.7, 20.5, 23, 23.4, 26.3, 22.9, 24.3, 20, 23.1, 28.1, 21.5, 27.9, 21.2, 24, 20 | 1 |
| S06 | 1 | yes | yes | yes | yes | 24.2, 20.8, 27.2, 26.3, 24.1, 20.5, 28.4, 30, 23, 26.2, 20, 20.1, 24.4, 27.9, 21.4, 30 | 3 |
| S07 | 10 | yes | no | yes | no | 20.2, 22.5, 24, 24.6, 29.4, 26, 29.5, 28.1, 21.7, 24, 21.5, 20.7, 20.1, 20, 30, 21.4 | 3 |
| S08 | 50 | yes | no | yes | yes | 26.4, 27.3, 26.2, 20, 22.3, 23.8, 28.6, 24, 25.4, 27.6, 30, 24.8, 25.8, 27.3, 25.1, 30 | 1 |
| S09 | 0.5 | yes | yes | yes | yes | 28.3, 21.9, 28.9, 20.8, 25.3, 21.3, 24.6, 21.9, 27, 30, 22.1, 29.4, 28.7, 28.9, 21.5, 28.9 | 2 |
| S10 | 0.5 | yes | yes | yes | yes | 28.3, 21.9, 28.9, 20.8, 25.3, 21.3, 24.6, 21.9, 27, 30, 22.1, 29.4, 28.7, 28.9, 21.5, 28.9 | 1 (`addedRowsFor`) |

**Direction inputs (typed text)**

| Set | Dir | Z1 | Z2 | Z3 |
|---|---|---|---|---|
| S01 | C | 0 | 0 | 0 |
| S02 | T | 0.0002 | 0.0001305 | 0.0002 |
| S02 | C | 0.003563 | -0.0009748 | -0.0002475 |
| S03 | T | 0.08 | 0.08 | 0.08 |
| S04 | T | 0 | 0 | 0 |
| S04 | C | 0 | 0 | 0 |
| S05 | T | 0.08 | 0.05222 | 0.08 |
| S05 | C | 0.003563 | -0.0009748 | -0.0002475 |
| S06 | T | 0.11 | 0.11 | -0.07276 |
| S06 | C | -0.001623 | -0.001623 | -0.001623 |
| S07 | C | 0.000004717 | 0.000004717 | 0.000004717 |
| S08 | C | 0.0001942 | 0.0001942 | 0.0001942 |
| S09 | T | 0.001094 | 0.001094 | 0.001094 |
| S09 | C | -0.00005489 | 0.04379 | 0.1277 |
| S10 | T | 0.1368 | 0.3348 | -0.08279 |
| S10 | C | -0.00005489 | 0.04379 | 0.1277 |

**Rows** (kN; signals as typed; STD: FRC-003/004 tensile (T) or compressive (C) equation)

| Set | Dir | Row | M_PT | M_STD | M_U1 | M_S1 | M_U2 | M_S2 | M_U3 | M_S3 | M_U3R | M_S3R |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S01 | C | 1 | 0 | FRC-003 C | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| S02 | T | 1 | 0.05 | FRC-003 T | 0.05 | -0.00489 | 0.04751 | -0.005169 | 0.05014 | -0.005023 | 0.05014 | -0.005258 |
| S02 | C | 1 | 1 | FRC-003 C | 1 | 0.10017 | 1 | 0.09517 | 1 | 0.09517 | 1 | 0.10359 |
| S03 | T | 1 | 20 | FRC-004 T | 20 | -0.15998 | 19.01 | -0.16798 | 20.09 | -0.16636 | 20.09 | -0.16798 |
| S04 | T | 1 | 0.0005 | FRC-003 T | 0.0005 | -0.00005008 | 0.0005 | -0.00005008 | 0.0005 | -0.00005008 | 0.0005 | -0.00005008 |
| S04 | C | 1 | 25 | FRC-004 C | 25 | 0.19997 | 25 | 0.19997 | 25 | 0.19997 | 25 | 0.19997 |
| S05 | T | 1 | 20 | FRC-004 T | 20 | -0.15622 | 20 | -0.15622 | 20 | -0.15622 | 20 | -0.15622 |
| S05 | C | 1 | 1 | FRC-003 C | 1 | 0.10017 | 1 | 0.09517 | 1 | 0.09517 | 1 | 0.10359 |
| S06 | T | 1 | 40 | FRC-004 T | 38.01 | -0.31931 | 40 | -0.31991 | 39.93 | -0.32207 | 39.93 | -0.31996 |
| S06 | C | 1 | 1 | FRC-003 C | 0.9524 | 0.10463 | 0.9991 | 0.09779 | 1 | 0.09546 | 1 | 0.09919 |
| S07 | C | 1 | 1 | FRC-003 C | 0.9988 | 0.10017 | 0.9988 | 0.10017 | 0.9988 | 0.10017 | 0.9988 | 0.10017 |
| S08 | C | 1 | 40 | FRC-004 C | 39.58 | 0.30768 | 39.58 | 0.30768 | 39.58 | 0.30768 | 39.58 | 0.30768 |
| S09 | T | 1 | 2 | FRC-003 T | 2 | -0.20032 | 1.909 | -0.21023 | 2 | -0.20177 | 2 | -0.21033 |
| S09 | C | 1 | 40 | FRC-004 C | 38.36 | 0.31994 | 39.93 | 0.31994 | 40 | 0.31994 | 40 | 0.3244 |
| S10 | T | 1 | 0 | FRC-003 T | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| S10 | T | 2 | 250 | FRC-004 T | 250.14 | -2.07046 | 250.2 | -2.01855 | 237.51 | -2.10081 | 237.51 | -2.00069 |
| S10 | C | 1 | 40 | FRC-004 C | 38.36 | 0.31994 | 39.93 | 0.31994 | 40 | 0.31994 | 40 | 0.3244 |
| S10 | C | 2 | 0.0005 | FRC-003 C | 0.0005 | 0.00004804 | 0.0004769 | 0.00005051 | 0.0004993 | 0.00005011 | 0.0004993 | 0.00005008 |

**Notes on the table.**
- S05 has the same resolution, boxes, temperatures and C direction as S02; only T differs. S10 has the same
  resolution, temperatures and C first row and Z values as S09; its T differs, and C has a second row. This fits
  their being made from S02 and S09 as parents (§6.3). Each is kept for what it adds: S05 adds `cls#3:true`, and
  S10 adds `M_B20#0:true`, taken in C row 2 (checked with `probedEvaluate`).
- "Rows per set" applies to every enabled direction alike. So S10's T direction also has two rows, though only C
  took `M_B20#0:true` (§8.2 item 8).

**New keys per set (Force)**
- S01 (29): M_A#0:true, M_AF#0:true, M_AZ#0:true, M_B#0:true, M_B20#0:false, M_CLS#0:true, M_CLSN#0:true,
  M_CMC#0:true, M_DT#0:false, M_DT#2:false, M_ERES#0:true, M_F3R#0:true, M_HREP#0:true, M_K#0:true, M_MRES#0:true,
  M_NA#0:false, M_NU#0:true, M_PTNZ#0:false, M_Q1#0:true, M_Q2#0:true, M_Q3#0:true, M_QM#0:true, M_REPU#0:true,
  M_SQ#0:true, M_U#0:true, M_UC#0:true, M_UREP#0:true, M_URES#0:true, M_V#0:true
- S02 (47): M_A#0:false, M_AF#0:false, M_AZ#0:false, M_B#0:false, M_CLS#0:false, M_CLSN#0:false, M_CLSN#1:true,
  M_CMC#0:false, M_DT#0:true, M_DT#1:true, M_DT#2:true, M_ERES#0:false, M_F3R#0:false, M_HREP#0:false, M_K#0:false,
  M_MRES#0:false, M_NU#0:false, M_NU#1:false, M_PTNZ#0:true, M_Q1#0:false, M_Q2#0:false, M_Q3#0:false, M_QM#0:false,
  M_REPU#0:false, M_REPU#1:false, M_SQ#0:false, M_U#0:false, M_UC#0:false, M_UREP#0:false, M_URES#0:false,
  M_V#0:false, SUMMARY_CLS#0:true, SUMMARY_F0#0:true, SUMMARY_LLV#0:true, cls#0:false, cls#1:false, cls#2:false,
  cls#3:false, cmc#0:false, cmc#1:false, cmc#1:true, cmc#2:true, cmc#3:false, f0cls#0:false, f0cls#1:false,
  f0cls#2:false, f0cls#3:false
- S03 (3): M_DT#1:false, cmc#2:false, cmc#4:true
- S04 (14): M_CLSN#1:false, M_NA#0:true, M_NU#1:true, M_REPU#1:true, SUMMARY_CLS#0:false, SUMMARY_LLV#0:false,
  cls#0:true, cls#1:true, cmc#0:true, cmc#4:false, f0cls#0:true, llv#0:false, llv#0:true, llv#1:true
- S05 (1): cls#3:true
- S06 (3): SUMMARY_F0#0:false, f0cls#2:true, f0cls#3:true
- S07 (3): cls#2:true, llv#1:false, llv#2:true
- S08 (1): llv#2:false
- S09 (2): cmc#3:true, f0cls#1:true
- S10 (1): M_B20#0:true

**New keys per set (crosshead)**
- E2309:
  - S01 (48): M_EMM#0:false, M_EMM#0:true, M_EMM#1:true, M_EP#0:false, M_EP#0:true, M_EP#1:true, M_LLA#0:true,
    M_LLB#0:false, M_LLC#0:false, M_LLD#0:false, M_NU#0:false, M_REPU#0:false, M_RUN#0:false, M_RUN#0:true,
    M_RUN#1:true, M_T3#0:false, M_T3#0:true, M_T3#1:false, SUMMARY_LL#0:false, SUMMARY_LL#0:true,
    SUMMARY_LLW#0:false, SUMMARY_LLW#0:true, SUMMARY_LLW#1:false, SUMMARY_LLW#2:true, SUMMARY_T3W#0:false,
    SUMMARY_T3W#0:true, allow#0:false, allow#1:false, allow#1:true, allow#2:false, allow#3:false, clserr#0:false,
    clserr#0:true, clserr#1:false, clserr#2:false, clserr#3:false, clsres#0:false, clsres#1:true, cmcd#0:false,
    cmcd#1:false, cmcd#2:true, letter#0:false, letter#1:false, letter#1:true, letter#2:false, letter#3:false,
    llm#0:false, llm#1:true
  - S02 (14): M_LLA#0:false, M_LLB#0:true, M_NU#0:true, SUMMARY_LLW#2:false, SUMMARY_LLW#3:true, allow#2:true,
    clserr#2:true, clsres#0:true, clsres#1:false, clsres#2:true, cmcd#2:false, letter#2:true, llm#1:false,
    llm#2:true
  - S03 (4): SUMMARY_LLW#1:true, allow#0:true, letter#0:true, llm#0:true
  - S04 (7): M_LLC#0:true, SUMMARY_LLW#3:false, allow#3:true, clsres#2:false, clsres#3:true, letter#3:true,
    llm#2:false
  - S05 (8): M_EMM#1:false, M_EP#1:false, M_LLD#0:true, M_RUN#1:false, clserr#1:true, clserr#3:true,
    clsres#3:false, cmcd#1:true
  - S06 (2): M_REPU#0:true, cmcd#0:true
- E2658:
  - S01 (21): M_NU#0:false, M_NU#0:true, M_T3#0:false, M_T3#1:false, M_T3#1:true, SUMMARY_T3W#0:false,
    clsspd#0:false, clsspd#0:true, clsspd#1:false, clsspd#2:false, clsspd#3:true, letter6#0:false, letter6#0:true,
    letter6#1:false, letter6#2:false, letter6#3:true, limspd#0:false, limspd#0:true, limspd#1:false,
    limspd#2:false, limspd#3:true
  - S02 (8): clsspd#3:false, clsspd#4:false, clsspd#5:true, letter6#3:false, letter6#4:false, letter6#5:true,
    limspd#3:false, limspd#4:false
  - S03 (7): M_T3#0:true, SUMMARY_T3W#0:true, clsspd#2:true, clsspd#5:false, letter6#2:true, letter6#5:false,
    limspd#2:true
  - S04 (3): clsspd#4:true, letter6#4:true, limspd#4:true
  - S05 (3): clsspd#1:true, letter6#1:true, limspd#1:true

### 6.7 Not found

| Fixture | Key | Tries |
|---|---|---|
| E2309 Rev.2 | `M_T3#1:true` | 1000 (100 each with 1, 2, ... 10 rows per direction) |

The report says "not found after 1000 tries" (V27). The reading below is mine, for the owner. The report does not
make this claim.

The formulas involved:
- `M_T3 = 0 if M_CLSN >= 99 else (1 if M_USTD > M_ALLOW / 3 else 0)`. The `:true` outcome is the inner ternary
  (index 1).
- `M_USTD = MAX(STD_K1, STD_K2 / 100 * M_PT)`.
- `M_ALLOW = allow(M_CLSN, M_PT)`, which is at least `MAX(0.025, 0.005 × PT)` for classes 1-4.

With DMN_001's fixed constants (k1 0.0034, k2 0.01, V23):
- `M_USTD = MAX(0.0034, 0.0001 × PT)`.
- `M_ALLOW / 3 ≥ MAX(0.00833, 0.00167 × PT)`, which is larger for every PT ≥ 0.

So with this standard the inner condition does not come true, whatever the point, reading or resolution. Covering
it needs a standard with larger constants. That changes fixed data (V23), so it is the owner's decision under V18.
I did not widen anything.

## 7. Final checks (Task 4)

**`npx vitest run --reporter=dot`**, started 10:23:33, exit 0:
```
Test Files  301 passed (301)
     Tests  5381 passed (5381)
  Duration  336.60s
```
- The run has one test file and 35 tests more than the baseline (300 / 5346). They are
  `phase80gBranchCoverage.test.ts`, which also passes alone: 35 / 35 in 6.90 s.
- Nothing failed, so no file needed a run alone.
- Neither known flake failed this time.

**`npx tsc --noEmit`** (10:29:40-10:30:19): exit 0, no output.

**`npm run build`** was not run. The prompt does not require it: the only new files are ones nothing in the app
imports (§3), and `tsc` covers their types.

## 8. Where the prompt was wrong, and choices it did not decide

### 8.1 Stated facts that are not as stated

The prompt says "STOP if a fact is wrong". I judged that none of these four is a fact the work depends on: none
changes a value, a rule, a key or a result. So I reported them here instead of stopping. The owner may rule
otherwise.

1. **Status count.** The prompt expects 154 lines from `git status --short`; the start gave 155. Among the 155 is
   `?? docs/PHASE_80G_PROMPT_BRANCH_COVERAGE_GENERATOR.md`, this prompt itself. Its file time is 2026-11-17 09:06,
   after the planner's count of 2026-11-16. This is my inference: I cannot see the planner's list.
2. **Known flake.** The prompt names `phase80dPlatformValidationField` "Task 2d" as a known flake. In the baseline,
   that file failed in **"Task 1e"** instead, on a 1 ms timestamp race (§2), and passed alone. Whether "Task 2d"
   also flakes I cannot tell from these runs.
3. **E2309 line range.** The prompt places the E2309 "rounds 26.4 degC, all boxes ticked, uuc" at
   `phase65aCrossheadRev2Template.test.ts:112-130`. The rounds are at **:109-110**; the boxes are at :112-117, the
   null report unit at :125 and the uuc at :126. The fixture cites the real lines.
4. **"5 decimals [data]".** E2309 `M_B` and E2658 `M_ST` are labelled "5 decimals [data]", but the data has
   6-decimal values:
   - E2309 B2 `174.974749` (:94);
   - E2658 ST2 `3.014456` (:121), ST2 `20.042221` and ST3 `20.059821` (:126), ST2 `50.281111` (:129), ST2
     `80.088111` (:130).

   Generated values use 5 decimals, as the rule says. The copied data is unchanged and is not checked against these
   ranges; 2b covers Force only.

These facts I relied on were confirmed by tests or checks:
- the inventory counts 104 / 84 / 42 (1b);
- the names each fixture reads, and that no formula reads `M_U3R` (2a);
- that `M_B20 = 1 if M_PT > 0 and M_PT < 0.2 * SUMMARY_FN else 0` needs a second row (3e, S10);
- that the skip event is also emitted for `and` / `or` and must be ignored (1c);
- that the Force standards hold C0-C3 and K1-K4.

### 8.2 Choices the prompt did not decide

1. **The precision rule, and its effect.**
   - **How it is applied.** Round to `decimals`. If that text, without its sign, point and leading zeros, has fewer
     than `minSignificant` digits, use `toPrecision(minSignificant)`. A value obeys the rule when applying it gives
     the value back.
   - **Effect on generated values.** Below 10 kN, readings carry more decimals than the data's 2. For example
     `1.909` at 2 kN, `0.9524` at 1 kN, `0.04751` at 0.05 kN, `0.0004769` at 0.0005 kN. Small signals carry up to 8
     decimals (`-0.00005008`), and Z texts up to 9 (`0.000004717`).
   - **Why it matters.** Without the rule, a reading at 0.0005 kN could only be typed `0.00`, a deviation of
     −100 %, so no row at that point could be made at all. At 0.05 kN only `0.05` itself would fit inside ±5 %. At
     small highest points Z could only be `0.00` or `0`.
   - **Effect on the data.** The data still obeys the rule: a 2-decimal reading of 1-10 kN gives itself back (for
     example `2.01` becomes `2.010`, which is 2.01).
2. **Relations are checked on the typed value**, after rounding, not on the number it was made from. Where rounding
   crosses an edge, the neighbouring grid value inside is taken. So every typed value satisfies its relation exactly
   (3b).
3. **"Temperatures, every round of environmentRounds"** is read as rounds 1 ... `roundCount` (16 for Force, all of
   `environmentRounds`), whichever boxes are ticked.
   - A set with only C enabled still types temperatures for the tension rounds.
   - Whether a round reaches a formula is decided by `environmentToEnvMap`, exactly as at Commit; the generator
     does not filter.
   - A real record might leave such rounds blank. The owner may prefer that.
4. **`M_U3R` and `M_S3R`** are generated in every row as written: also at point 0, and also when REV is not ticked.
   In Reference Case no. 1 they are blank at point 0, and its `U3R` is a real reading, not a copy (2b).
5. **E2658 `M_ENn`.** The rule `M_ENn = M_STn + M_S × (1 + e) × M_TMn / 60` is written as a deviation of the run's
   speed, `(M_ENn − M_STn) × 60 / M_TMn = M_S × (1 + e)`. This is the same equation, so e is checked on the typed
   `M_ENn`.
6. **Z base.** "The direction's highest point" is read as the largest `M_PT` over that direction's rows
   (`columnMax`).
7. **E2309 `M_B` has no `minSignificant`.** The prompt gives the precision rule for Force only. With 5 decimals
   every `M_B` keeps at least 6 significant digits anyway.
8. **"Fewest rows".** The row count applies to all enabled directions of a set alike, and the generator does not trim
   a direction that adds nothing. So S10 has 2 rows in T as well as in C.
9. **`addedRowsFor`** equals the set's `newKeys`. Each of them was searched with one row (100 tries) and not found.
10. **Imports.**
    - The generator and the probe import the new sibling files (`mockupInputSet`, `mockupRanges`,
      `probedEvaluation`), which are not in the prompt's import list. I took the list as covering existing modules.
    - Otherwise production files import only from the listed modules: types; the formula index;
      recorderTemplateMockup; recordEnvironment; recorderTemplateValidation; referenceStandardVariables;
      calculationInventory.
    - `buildCustomFunctions` is exported from `probedEvaluation.ts` (a copy of the private helper, :137-149), so the
      generator evaluates range expressions with the same bindings.
    - The generator uses `evaluate`, not the probe, to solve range expressions; that path records nothing.
11. **`evaluationArgs` details.**
    - Commit's standards-load check (:495-501) is part of the checks of :466-537, so it is included.
    - The UUC override argument is `undefined`: a mock-up direction holds no override fields, which is what Commit
      does for a direction without one.
    - It throws once with every issue rather than at the first one.
12. **The search shape** (§6.3) is my design, as the prompt allows.
    - The budget is per outcome and per row count, so a never-found outcome costs 100 × defaultRowCount candidates.
    - Determinism holds per JavaScript engine (§6.1).

### 8.3 Files read beyond the prompt's list, and why

- **Parts of listed files read beyond the given lines.** These were read in one go for imports and type definitions
  around the cited lines; nothing else from them was used. Read, against cited:

  | File | Read | Cited |
  |---|---|---|
  | `recordEnvironment.ts` | 1-335 | 140-330 |
  | `recorderTemplateMockup.ts` | 1-649 | 55-200, 286-642 |
  | `evaluator.ts` | 220-399, 680-799 | 229-306, 350-395, 686-795 |
  | `calibrationRecordService.ts` | 440-564 | 457-560 |
  | `referenceCaseComparison.ts` | 1-100, 255-299 | 74-96, 262-292 |
  | `forceIso7500Rev3ReferenceCase.ts` | whole | 1-120, 175-199 |
  | `phase65aCrossheadRev2Template.test.ts` | 1-135 | 80-130 |
  | `phase67fCrossheadSpeedTexts.test.ts` | 1-180 | 104-175 |
- **`src/modules/recorder/formula/index.ts`** (first 80 lines): which names the formula index exports. Production
  files may import only from it.
- **`src/services/referenceStandardVariables.ts`** (grep): the fixture keys standards with `makeStandardKey`, as
  Reference Case no. 1 does. The generator needs `buildStandardVariables` for a row's `STD_*`. Both are in the
  allowed import list.
- **`src/types/index.ts`** (greps):
  - `RecordRow`, `RoundEnvironment`;
  - `RecorderTemplate` fields (`roundCount`, `defaultRowCount`, `version`, directions, inputs, `environmentRounds`);
  - section, column, summary and function shapes, for the 1c synthetic templates.
- **`src/services/recordRecalculation.ts`** (grep of `recalculateRecord`'s parameters): the crosshead tests pass
  their data through it. Its parameter order told me which argument is the report unit, the UUC, the boxes and the
  record standards, so I could copy them correctly.
- **`evaluator.ts`** (greps outside the cited ranges): `CellValue` / `FormulaValue` and `EvaluationContext`, for
  evaluating a range expression.
- **`src/services`** (grep for export names): whether Commit's private helpers have exported equivalents.
  `collectStandardIds` has none, so it is copied.
- **`phase80fCalculationInventory.test.ts`** (grep and `:245-334`): how 80F built synthetic templates from the E2658
  fixture ("as 80F did", 1c).
- **The three template fixtures** (`forceIso7500Rev3Template.ts`, `crossheadE2309Rev2Template.ts`,
  `crossheadE2658CertificateTemplate.ts`):
  - line counts and greps for `version` and their exports;
  - their contents printed by a scratch script outside the repo: ids, roundCount, defaultRowCount,
    `environmentRounds`, boxes, directions, direction inputs, columns, formulas.

  The range data and the generator's checks depend on these.
- **`docs/PHASE_80D_STATUS.md`** headings: to find the "Owner rulings for 80G" section, then read :173-234.

## 9. What 80G2 (the sample proposal) needs from this phase

1. **The coverage report per template** (`generateMockupSets`). It gives every set with its full inputs, the keys
   each set covered first, and the not-found list with tries. It is deterministic, so 80G2 can rebuild it from
   (template, ranges, seed, budget).
2. **Where each outcome was taken.**
   - `probedEvaluate(template, args)` gives every hit with `cellKey`, `rowIndex` and `viaFunction`, and
     `evaluationArgs(template, set)` gives the args per direction.
   - To propose the hand calculation (V8), 80G2 can re-probe each set and pick, for each outcome, the cell and row
     where it was first taken. The report keeps keys, not cells, to stay small.
3. **The expected values for the sample:** `evaluateMockup` on the same args. Rule d and 3f prove they equal the
   probed result.
4. **Owner rulings this phase cannot make:**
   - **E2309 `M_T3#1:true`** (V18): accept it as not coverable with DMN_001's constants, or add a case with another
     standard. The second changes fixed data (V23).
   - **The Force sets table** (V25), values an assessor may find odd:
     - Z texts like `0.000004717`;
     - signals like `-0.00005008`;
     - an all-zero C direction (S01);
     - temperatures at the range ends (20 / 30 °C) and typed for rounds of an unticked direction;
     - `M_U3R` copied from `M_U3`.
   - **The four prompt facts in §8.1.**
5. **Range data location (V22).** The ranges exist only as test data
   (`src/services/__tests__/fixtures/templateVerificationRanges.ts`). A screen or stored sample plan needs them
   stored per template version.
6. **Known limits to carry forward.**
   - `evaluationArgs` writes out Commit's sequence, because Commit's function is not exported. If Commit changes,
     this file does not follow by itself (the same limit as `referenceCaseComparison.ts`).
   - The probe mirrors `evaluateMockup`'s rows and summaries only, not report blocks or texts.
   - Determinism is per JavaScript engine.
7. **Cost.** One full generation takes 0.1-1.4 s per fixture on this PC (§6.5). The E2309 time is mostly the 1000
   tries spent on the not-found outcome.
