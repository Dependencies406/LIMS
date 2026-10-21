# Phase 49I — Result: Force ISO 7500-1 template matches the Excel (all tasks done)

**Date:** 2026-10-11 · **Branch:** `feature/trace-ui` (HEAD 53d04b2 plus uncommitted work) ·
**Folder:** `C:\Users\seela\Desktop\LIMS-New` · Nothing committed, pushed or deployed. Firestore,
the dev server and the browser were not touched. No app code changed.

**Outcome:** the Task 1 gate is green. All **540 Excel values** match: 27 keys × 10 points × 2
directions. The worst relative difference is **8.9 × 10⁻¹¹** (Compression 40 kN, `U`), and the
tolerance is 1 × 10⁻⁹. Classes, CMC and REPU are exact. Both summaries match, and LLV is 0.001 kN in
both directions. Tests went from 2938 to **2976 passing, 0 failing** (+38, all in the one new test
file). tsc reports **0 errors** before and after.

The prompt had **two errors**, both in Task 2:
- The guide's Test Data check, typed as the prompt describes, would not show the test's numbers.
  **The owner ruled during the session:** type the 2 kN and 50 kN rows.
- The screen cannot create a template with no equipment type. See "What in the prompt proved wrong".

---

## Pre-work output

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
Lines : 171   (175 after: the fixtures folder, the test file, the guide and this report)

node.exe processes (full command lines)
PID 35480  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
PID 38416  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
PIDs 21920, 2728, 12752, 2052, 18384, 27640, 36336: the PDF MCP server
           (@modelcontextprotocol/server-pdf --stdio, from the npm cache)
```

- The dev server (vite, PID 38416) runs from `C:\Users\seela\Desktop\LIMS-New`, the same folder this
  work is in.
- Nothing runs from `LIMS-New-Backup`.
- The dev server was not started or stopped.

## Tests and tsc, before and after

| | Before | After |
|---|---|---|
| Test files | 160 passed | 161 passed |
| Tests | **2938 passed, 0 failing** | **2976 passed, 0 failing** |
| `npx tsc --noEmit` | 0 errors | 0 errors |

2976 = 2938 + 38 (`phase49iForceTemplate.test.ts`). No existing test was edited.

I ran tests with `npx vitest run`, which is the same suite as `npm test`. `npm test` also writes
`test-results/vitest-report.json`, and this phase may touch only five files. 49G did the same.

## New files (the five allowed, nothing else)

| File | What |
|---|---|
| `src/services/__tests__/fixtures/forceIso7500Excel.ts` | `export const EXCEL = <JSON> as const;`. The JSON block of `docs/PHASE_49I_EXCEL_VALUES.md` was copied by script, and a `diff` against the doc's block shows it is byte-identical. |
| `src/services/__tests__/fixtures/forceIso7500Template.ts` | The template `FORCE_TEMPLATE`, with each part exported (`FORCE_RECORD_INPUTS`, `FORCE_DIRECTIONS`, `FORCE_DIRECTION_INPUTS`, `FORCE_ENVIRONMENT_ROUNDS`, `FORCE_COLUMNS`, `FORCE_CUSTOM_FUNCTIONS`, `FORCE_SUMMARY_FIELDS`). |
| `src/services/__tests__/phase49iForceTemplate.test.ts` | 38 tests (below). |
| `docs/PHASE_49I_GUIDE_FORCE_TEMPLATE.md` | The owner's guide, in Thai. |
| `docs/PHASE_49I_RESULT.md` | This report. |

**Checked:** `find` listed every repo file (outside node_modules and .git) modified after the prompt
file (12:44:46). It returned only the four files above that existed at that point, plus
`docs/PHASE_49_STATUS.md`. That file was saved at 12:45:14, before this session's first command
(the baseline run started at 12:52:46), so the planner wrote it and I did not. `test-results/` was
not touched. The scratch scripts (mutation check, guide generator, guide checker) live in the
session's temp folder, not in the repo.

## Task 1 — the gate: GREEN

### What the test does
- **1. Verify.** `verifyTemplate(FORCE_TEMPLATE)` returns `[]`, and
  `findMissingConversionFactorWarnings` returns `[]` too.
- **2. Recalculation.** `recalculateRecord` is called once per direction with:
  - the JSON rows, with STD text mapped to the key `makeStandardKey(equipmentId, slug(equation))`;
  - standards with one device per equipmentId and one equation per range: coefficients
    `[C0, C1, C2, C3]`, output unit kN, constants `{ k1..k4 }`;
  - the environment: R1..R8 for Tension and R9..R16 for Compression, each as Run 1 start, Run 1 end, …
    Run 3′ end;
  - reportUnit `kN` and uuc `{ uucResolution: "0.01", uucUnit: "N" }`;
  - every checkbox ticked (REV = 1), and Z1..Z3 = `residualZero`.
- **3. Comparison.** Every key of every row's `excel` object is compared:
  - numbers pass at a relative difference ≤ 1e-9, or an absolute difference ≤ 1e-12;
  - CLS, CMC and REPU must be exact;
  - an Excel `null` or `"-"` must be `"-"` in the app, with no error.
  
  The summary checks FN, F0, F0CLSN = F0_CLASS, WORSTN = WORST_POINT_CLASS, CLS = DIRECTION_CLASS
  and LLV = 0.001. The DT column is checked on every row. A failure names the direction, point, key
  and both values.
- **4. REV unticked.** REC_REV = 0, U3R/S3R are null on every row, and R7, R8, R15 and R16 are
  missing from the environment. The test checks that nothing is awaiting input or invalid, and that
  F3R and V are `"-"` on every row.
- **Extra.** `requiredRoundIndexes` gives rounds 1..16 when everything is ticked, and leaves out 7, 8,
  15 and 16 when REV is unticked. TENS+REV alone gives 1..8, and COMP alone gives 9..14.
- **5. The guide's Test Data check**, added after the owner's ruling (see below).

### Test output

```
✓ Force ISO 7500-1 template — Verify > verifyTemplate gives no issues
✓ Force ISO 7500-1 template — Verify > no "missing conversion factor" warning (F1..F3R multiply by STD_TO_N and divide by REPORT_TO_N)
✓ Force ISO 7500-1 template — Verify > Run 3′ rounds need BOTH their direction box and REV (several ids = all must be ticked)
✓ Tension — … matches Excel > nothing is awaiting input or invalid
✓ Tension — … matches Excel > point 0 kN … point 50 kN: every Excel value            (10 tests)
✓ Tension — … matches Excel > the DT column equals Excel DT on every row
✓ Tension — … matches Excel > summary FN, F0, F0CLSN, WORSTN, CLS and LLV
✓ Compression — … matches Excel > nothing is awaiting input or invalid
✓ Compression — … matches Excel > point 0 kN … point 50 kN: every Excel value        (10 tests)
✓ Compression — … matches Excel > the DT column equals Excel DT on every row
✓ Compression — … matches Excel > summary FN, F0, F0CLSN, WORSTN, CLS and LLV
✓ Tension — REV unticked, U3R/S3R and the Run 3′ rounds left blank > every row computes and nothing is awaiting input
✓ Tension — REV unticked … > F3R and V are "-" on every row
✓ Tension — REV unticked … > DT is taken over Runs 1–3 only (the same 0.4 °C spread in this sample)
✓ Compression — REV unticked … (the same 3 tests)
✓ Test Data check of the guide — Tension, the 2 kN and 50 kN rows only > the 2 kN row equals the full-job values (Excel), and shows the text the guide lists
✓ Test Data check of the guide — … > the summary equals the full-job values, and shows the text the guide lists
✓ Test Data check of the guide — … > with the 2 kN row alone FN is 2, not 50 — why the guide types the 50 kN row too
Test Files  1 passed (1)
     Tests  38 passed (38)
```

### Proof that the gate can fail
Every test passed on its first run, so I checked that the comparison really catches errors. I used a
scratch script outside the repo, with the same fixtures, engine and tolerance rule. **No repo file was
edited for this.**

| Run | Values checked | Mismatches | Worst relative difference |
|---|---|---|---|
| The real template | 540 | **0** | 8.9e-11 (Compression 40 kN `U`) |
| UCAL changed to `STD_K4 / 2.000001` | 540 | 91 | — |
| K reading `M_NU + 1` | 540 | 20 | — |
| V with F3R × 1.0000001 | 540 | 18 | — |

## Every spelling change from Task 1 (same meaning, engine syntax)

| Prompt | Template |
|---|---|
| Bare column names inside formulas (`Q1`, `F1`, `MAX(Q1,Q2,Q3)`, `AVERAGE(F1,F2,F3)`, `poly(…, M_S3R)`) | Section prefix on every column: `M_Q1`, `M_F1`, `MAX(M_Q1, M_Q2, M_Q3)`, `AVERAGE(M_F1, M_F2, M_F3)`. A column is `SECTIONID_COLUMNID` (FORMULA_REFERENCE.md:57). |
| `X` = `"-" if M_PT == 0 else` | Written out in full before each guarded formula, e.g. `"-" if M_PT == 0 else (M_U1 - M_F1) / M_F1 * 100`. |
| `poly(…, M_S1)` | `poly(STD_C0, STD_C1, STD_C2, STD_C3, STD_C4, STD_C5, M_S1)` |
| `cls`: `\|q\|<=0.5, \|b\|<=0.5, (v=="-" or \|v\|<=0.75), \|a\|<=0.25`, then classes 1/2/3, else "N/A" | `ABS(…)`, the conditions joined with `and`, and the Table 2 classes as nested ternaries: `0.5 if ABS(q) <= 0.5 and ABS(b) <= 0.5 and (v == "-" or ABS(v) <= 0.75) and ABS(a) <= 0.25 else (1 if … else (2 if … else (3 if … else "N/A")))`. `or` is short-circuit (evaluator.ts:331-349), so `ABS(v)` never sees `"-"`. |
| `cmc`: `"-" if fn<1 or fn>247000; fn<=100 → 0.26; fn<=2000 → 0.21 if t==1 else 0.59; else 0.26 if t==1 else 0.29` | `"-" if fn < 1 or fn > 247000 else (0.26 if fn <= 100 else ((0.21 if t == 1 else 0.59) if fn <= 2000 else (0.26 if t == 1 else 0.29)))` |
| `f0cls`: `0.5 if ABS(f)<=0.05 else (1 if <=0.1 else …)` | Every test written in full: `… (1 if ABS(f) <= 0.1 else (2 if ABS(f) <= 0.2 else (3 if ABS(f) <= 0.3 else 99)))` |
| `DT` = `MAX(R1..R8) - MIN(R1..R8) if REC_REV == 1 else …`, chosen with `DIR_IS_T == 1` | `(MAX(ENV_TEMP_R1, …, ENV_TEMP_R8) - MIN(…) if REC_REV == 1 else MAX(ENV_TEMP_R1, …, ENV_TEMP_R6) - MIN(…)) if DIR_IS_T == 1 else (… R9..R16 … if REC_REV == 1 else … R9..R14 …)`. Every round name is listed out; there is no range syntax. |
| `F0` = `(MAX(DIR_IN_Z1,DIR_IN_Z2,DIR_IN_Z3) if MAX(…) >= -MIN(…) else MIN(…)) / SUMMARY_FN * 100` | Each `MAX(…)` / `MIN(…)` written out with all three `DIR_IN_Z1, DIR_IN_Z2, DIR_IN_Z3` |
| Column labels: only PT's ("Cal. point") was given | My choices: `Standard`, `UUC Run 1`, `Std Run 1 (mV/V)`, …, `Ref. force Run 1`, `q Run 1 (%)`, …, `Reported U (%)`. All are in the fixture and the guide. |
| Summary field types: not given | `number` for all, except `CLS`, which is `text` because it may be `"N/A"`. The type is display-only; no evaluation path reads it. |
| Template settings: not given | `roundCount` 16, `defaultRowCount` 10, `allowRowAdd` true, section `M` "Measurement", `equipmentTypeId` `''` |

Nothing else needed a different spelling:
- Ternaries and `and`/`or` are lazy (evaluator.ts:331-371). So the guarded zero row, the untaken
  direction's rounds and a blank Run 3′ never get evaluated.
- `==` is strict equality on any type (evaluator.ts:562). So `M_CLS == "N/A"`, `M_CMC == "-"`,
  `v == "-"` and `t == 1` all work.
- `TINV` truncates degrees of freedom, as Excel does (studentT.ts:117). `ROUND` rounds half away
  from zero (numeric.ts:31).

## Round gating: no finding

`EnvironmentRoundSetting.requiredWhen` is a **list**, and a round is required only when **every** id
in it is ticked (recordEnvironment.ts:74-85). The builder's "Needed only when ticked" lets you tick
several boxes. So R7-R8 are tied to `['TENS', 'REV']` and R15-R16 to `['COMP', 'REV']`, as the
prompt wanted, and Verify accepts both. A test pins the result.

## Task 2 — the guide

`docs/PHASE_49I_GUIDE_FORCE_TEMPLATE.md` (Thai), in ten steps:
1. **New template**, with Name `Force ISO 7500-1`.
2. Settings: Round count 16, Default row count 10.
3. Record inputs: 9 checkboxes; INS1–INS6 have "Must be ticked to commit".
4. Directions and Direction inputs.
5. The 16 Environment rounds, with "Needed only when ticked".
6. The Sections tab: section M and its 39 columns in order.
7. Custom Functions.
8. Summary Fields (on the Custom Functions tab).
9. Save, then Verify. Expect "No issues found — this template is publishable." and **do not
   Publish**.
10. The Test Data check.

How the guide's content was produced and checked:
- **Copied, not retyped.** A script imported the two fixture files and wrote the guide, so every ID,
  label and formula in it comes from the fixture. A second script then checked that every fixture ID,
  label, parameter list and formula appears verbatim in the guide (0 missing), and that the 39
  columns are in fixture order. There are 57 code blocks, one for each formula, function body and
  long label.
- **Screen names** were taken from `RecorderTemplateBuilderPage.tsx` and
  `RecorderTemplatesListPage.tsx`. Examples: **New template**, **Create**, the **Settings** /
  **Sections** / **Custom Functions** / **Test Data** tabs, **+ Add record input**, **Must be ticked
  to commit**, **Turned on by**, **+ Add direction input**, **Needed only when ticked**,
  **+ Add column**, **Function name** / **Parameters** / **Returns**, **+ Add summary field**,
  **Field ID**, **Save**, **Verify**, **Test with sample data** / **Show**, **REPORT_TO_N (unit)**,
  **UUC_RES**, **UUC_TO_N (unit)**, **Preview as direction**, **+ Add row** and **Evaluate**.
- **Expected values** come from test case 5. It builds exactly the `env` that the Test Data `run()`
  builds (RecorderTemplateBuilderPage.tsx:2926-2966) and calls the same `evaluateMockup`. It asserts
  both the full values, against Excel, and the text the screen shows:

  | | Screen | Full value | Excel |
  |---|---|---|---|
  | F1 | 1.9996 | 1.9996178243273723 | 1.9996178243273723 |
  | Q1 | 0.0191 | 0.019112435785383936 | 0.019112435785385 |
  | CLS | 0.5 | 0.5 | 0.5 |
  | URES | 0.0003 | 0.0002889059824002727 | 0.0002889059824002727 |
  | U | 0.2013 | 0.2013175353093462 | 0.2013175353092975 |
  | CMC | 0.21 | 0.21 | 0.21 |
  | REPU | 0.21 | 0.21 | 0.21 |
  | SUMMARY_FN / F0 / CLS / LLV | 50 / 0.06 / 2 / 0.001 | the same | 50 / 0.06 / 2 / 0.001 (owner decision) |

  Formula columns show at most 4 decimal places (`DEFAULT_FORMULA_MAX_DECIMALS`,
  recordingGridDocument.ts:374). Summary fields show `String(value)`.

## What in the prompt proved wrong

1. **The Task 2 check typed only the 2 kN row, but listed values "taken from the test".**
   - Test Data evaluates only the rows that are typed, so `SUMMARY_FN = col_max(M_PT)` comes out as
     **2**, not 50. I confirmed this by running the engine on exactly that input.
   - That changes URES (0.000408 instead of 0.000289), UC, NU, K and U slightly. F0 becomes 1.5, so
     F0CLSN is 99, the summary CLS is "N/A" and LLV is "-".
   - **Owner ruling (in session, 2026-10-11): type the 2 kN and 50 kN rows.** With both rows, every
     listed value equals the full-job test value. Test case 5 pins this, and its third test pins the
     one-row result (FN = 2, CLS "N/A") that explains the ruling.
2. **"Do NOT attach it to an equipment type" cannot be done on the screen.**
   - The **New recorder template** dialog refuses to create without one ("Select an equipment
     type", RecorderTemplatesListPage.tsx:67). `createTemplate` also throws "An equipment type is
     required" (recorderTemplateService.ts:317).
   - In practice this changes nothing. A record finds its template only through
     `getActiveTemplateByEquipmentTypeId`, which filters `status == 'active'`
     (recorderTemplateService.ts:295-301, used at calibrationRecordService.ts:917). Only Publish
     takes the equipment-type lock (`createTemplate`'s own comment, :311).
   - So a template that stays a **draft** is used by no record. The guide tells you to pick any
     equipment type in the dialog, explains why that is harmless, and repeats "never Publish".
   - The fixture keeps `equipmentTypeId: ''`; `verifyTemplate` does not check it.
   - I did not ask for a ruling on this one, because no other route exists without changing app
     code. **If you want a dedicated placeholder equipment type instead, say so.**
3. **Minor.** The pre-work says to run `npm test`, but `npm test` writes
   `test-results/vitest-report.json`, which would be a sixth file. I used `npx vitest run` (see Tests).
   Also, the anchor `phase49g2DirInVariables.test.ts:221-246` points into a block that runs to :254.
   Every other file:line anchor in "Context" was correct: recordRecalculation.ts:43,
   recordEnvironment.ts:146/157/159-160/164/169/173, and FORMULA_REFERENCE.md:85-101/229-246/256-265.

## Things you should know (not changed)

- **The Test Data numbers depend on your live equipment data.** The M_STD dropdown loads real
  equipment and equations from Firestore (`loadStandardOptions`). The guide's numbers hold only if:
  - CAL-FRC-003 "Tensile 2-20 kN" and CAL-FRC-004 "Tensile 10-100 kN" have the Excel RefStd
    coefficients;
  - the equipment constants k1..k4 match the Excel (0.01 / 0.13 / 0.02 / 0.13 and
    0.01 / 0.11 / 0.02 / 0.11).
  
  I could not check this, because no Firestore access is allowed in this phase. The guide lists the
  expected coefficients and constants, and says what a mismatch looks like.
- **URES shows as 0.0003 on screen.** It is a small number shown with 4 decimal places. The guide
  gives the full value next to it. A `numberFormat` (e.g. scientific) on the uncertainty columns
  would show more digits. That is a display choice for later and was not in this phase.
- The Known limit in the prompt still applies: UUC readings are taken to be in the direction's
  reporting unit. The sample is kN throughout.
- Row 10 of RawData in the Excel, "Note (if any)", is not in the template. The prompt asks for the six
  inspection checks only.

## Owner checks (from the prompt, with the ruling applied)

1. Follow `docs/PHASE_49I_GUIDE_FORCE_TEMPLATE.md`. Do **not** Publish.
2. Press **Verify**. Expect the green "No issues found — this template is publishable." and no
   conversion-factor warning.
3. In **Test Data**, choose Preview as direction **T — Tension**. Type the 2 kN **and 50 kN** rows,
   Z1–Z3, R1–R8, kN / 0.01 / N, and tick REC_REV, then press **Evaluate**.
   - The 2 kN row should show F1 1.9996, Q1 0.0191, CLS 0.5, URES 0.0003, U 0.2013, CMC 0.21 and
     REPU 0.21.
   - The summary should show FN 50, F0 0.06, CLS 2 and LLV 0.001.
