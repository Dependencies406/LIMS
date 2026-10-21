# Phase 49A Result: Can the Recorder do the Force (ISO 7500-1) calculation?

**Read-only audit.** The only file created is this report. No code changed, no dev server,
no login, no Firestore access.

**Short answer: not as one record today.** The Recorder can handle most of the per-point
work for **one direction in one unit**: the standard force from mV/V, q, mean q, b, a,
point class, u_rep, u_std and its parts, ν_eff, k and the CMC lookup. Five things block the
Force certificate as decided:

1. **Two directions in one record (C19).** Every section shares one row axis. Only the
   first `standard` column feeds `STD_*`. There is one reporting unit per record.
   Aggregates cannot be filtered.
2. **u_res (C11) and everything after it (u_c, U, Report U).** u_res needs F_N, which is
   a whole-direction value, and row formulas cannot see whole-record values.
3. **Record-level inputs.** There is nowhere to type the six inspection checks (C16).
   Formulas cannot read the UUC resolution r or the UUC unit (C5).
4. **Optional readings (C4).** A blank cell always raises an error, and no formula can
   test for blank.
5. **Getting in.** The Jobs screens have no way into a record. The freeze reported on
   opening a record has never been reproduced.

---

## Stop gate and pre-work

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` ✓ |
| `git merge-base --is-ancestor 53d04b2 HEAD` | passed ✓ |
| `docs/reference/FORCE_RECORD_FINAL_CELLS.md` | present (530,257 bytes) ✓ |

```
git branch          → * feature/trace-ui   (others: feature/analysis-module, feature/calculation-trace,
                        feature/ci-test-gate, feature/data-recorder, master,
                        recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list   → C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (one worktree)
git status          → 79 uncommitted entries: 21 modified, 58 untracked
                      (untracked include docs/PHASE_49A_PROMPT_..., docs/completed/PHASE_48*,
                       docs/reference/FORCE_RECORD_*, public/fonts/, Phase 48 tests/modules)
```

After this phase, `git status` should show 80 entries: the 79 above plus this report.
`npm test` rewrote `test-results/vitest-report.json`, which is git-ignored (`.gitignore:66`).

## Test baseline

`npm test` → **Test Files 136 passed (136), Tests 2485 passed (2485)**, exit 0.

## How this was judged

- The `FORCE_RECORD_FINAL_CELLS.md` dump is the workbook **before** the four E4 fixes:
  `docs/reference/FORCE_RECORD_EXCEL_FIXES.md` is still telling the owner how to apply
  them. Each item is judged against the decisions E1–E5, not the cached Excel values.
- **YES** = expressible with today's template features. I name the feature and sketch the
  formula. I did not build or run any template.
- A number check run from the scratchpad (no repo change) compared the engine's `TINV`
  with the Excel cached `k` values in UncBudget AD8–AD16. All eight agree within 2×10⁻¹⁰.
  The engine's `ROUND(2.675, 2)` gives 2.68.
- Recurring evidence, so it is not repeated in every row:
  - **R1 One row axis:** `RecordRow` keys every section by row index
    (`src/types/index.ts:1083-1084`). "Row 3 is one calibration point in all of them"
    (`src/types/index.ts:964-971`).
  - **R2 Only the first `standard` column counts:** `findStandardColumnKey` returns the
    first one (`src/services/recorderTemplateMockup.ts:43-50`). Rows read `STD_*` only from
    that column (`recorderTemplateMockup.ts:220-225`), and commit freezes standards only from
    it (`src/services/calibrationRecordService.ts:711-712, 778`). I found no rule that
    rejects a second standard column (searched the builder, validation and service).
  - **R3 One unit per record:** `CalibrationRecord.reportUnit` is a single value
    (`src/types/index.ts:1161`). `REPORT_TO_N` is the only record-wide variable besides
    `ENV_*` (`src/services/recordEnvironment.ts:76-86`, `validator.ts:151`). Column units
    are labels that formulas cannot read (`src/types/index.ts:653-660`).
  - **R4 Row formulas cannot see aggregates:** `SUMMARY_*` in a row formula is rejected
    (`validator.ts:413-418`, `evaluator.ts:427-433`). `col_*` works only in summary fields
    and blocks.
  - **R5 Strict blanks:** reading a blank raises awaiting-input (`evaluator.ts:152-157`).
    There is no `ISBLANK`, `IF` or `IFERROR` (`builtins.ts:38-117`). Commit refuses any
    cell that has an error (`calibrationRecordService.ts:813-838`). A ternary only evaluates
    the branch it takes (`evaluator.ts:350-358`), so a blank that is never read is harmless.
  - **R6 Aggregates need numbers in every row:** `col_*` errors on a blank row
    (`evaluator.ts:635-637`) and on text such as "-" or "N/A" (`evaluator.ts:639-641`). They
    have no filter or "where" form.
  - **R7 Report blocks are not part of a record:** `CalibrationRecord` has no field for block
    rows (`src/types/index.ts:1132-1232`). Live recalculation calls `evaluateMockup` without
    block rows (`src/services/recordRecalculation.ts:50`), and so does commit
    (`calibrationRecordService.ts:806-811`). `RecordEntryPage.tsx` has no reference to
    `reportBlocks`. Blocks exist only in the builder, the mockup and the trace.

## Task 1: Fit table C1–C20

Column names in the sketches are illustrative. `PT` is the cal point, `U1..U3` are UUC
readings, `S1..S3` and `S3R` are the standard's mV/V, `STD` is the standard column, and
`DIR` is a selection column with Tension/Compression.

| # | Verdict | How, or what is missing | Evidence |
|---|---|---|---|
| **C1** Standard force from mV/V | **YES** for one direction. **PARTLY** for two. | One `standard` column per row stores equipment::range. This matches Excel's "CAL-FRC-003 - Tensile 2-20 kN" (one per point, shared by all runs). Formula column per run: `F1 = poly(STD_C0,STD_C1,STD_C2,STD_C3,STD_C4,STD_C5,S1) * STD_TO_N / REPORT_TO_N`. Custom function: `def poly(c0,c1,c2,c3,c4,c5,x): return c0 + c1*x + c2*x**2 + c3*x**3 + c4*x**4 + c5*x**5`. Its body cannot read `STD_*` directly, so the values are passed in. Unused higher coefficients read as 0. **Missing:** the second direction's own unit (R3) and its own standard column (R2). | `validator.ts:97-102`; `referenceStandardVariables.ts:284-301`; `recorderTemplateMockup.ts:220-225`; types `RecordColumn.type` `src/types/index.ts:611-615`. Excel's E16 only uses up to x³ (RefStd N–Q). With R and S blank the two agree. |
| **C2** q per run | **YES** for one unit | `Q1 = "-" if F1 == 0 else (U1 - F1) / F1 * 100`. F1 is already in the report unit, so the UUC readings must also be in the report unit. **Missing:** a separate UUC unit factor (Excel f_UUC, RelErr S2/S4). The UUC unit (`contextSnapshot.item.unit`) is not exposed to formulas. | `src/types/index.ts:1119-1120`; `recordEnvironment.ts:76-86` (only ENV and REPORT reach formulas). |
| **C3** mean q, b | **YES** | `QM = "-" if PT == 0 else AVERAGE(Q1,Q2,Q3)`, `B = "-" if PT == 0 else MAX(Q1,Q2,Q3) - MIN(Q1,Q2,Q3)`. Every later formula must guard the 0-point the same way (R5). | `builtins.ts:65-79`; `evaluator.ts:350-358`. |
| **C4** v only if 3′ entered | **PARTLY** | The formula `(AVERAGE(F1,F2,F3) - F3R) / AVERAGE(F1,F2,F3) * 100` is fine. Leaving S3R blank cannot produce "-": any formula that reads it raises awaiting-input and blocks commit (R5). **Workaround:** add a per-row selection `REV` (Yes/No), then `V = "-" if REV == "No" else …` and `F3R = "-" if REV == "No" else poly(…)`. The blank is then never read. **Missing:** a blank test, so the technician does not have to set a flag. | `evaluator.ts:152-157, 350-358`; `calibrationRecordService.ts:813-838`. |
| **C5** a = r/F×100, r converted | **PARTLY** | The formula is trivial. **Missing:** r and the UUC unit are on `contextSnapshot.item` (`resolution`, `unit`) but are not variables. r would have to be typed into a number column on every row, along with its unit factor. | `src/types/index.ts:1109-1122`; `validator.ts:324-466` (names resolve only to columns, ENV, REPORT, STD and SUMMARY). |
| **C6** Point class from Table 2 | **YES** | Custom function with Table 2 written in as literals: `def cls(q,b,v,a): return 0.5 if ABS(q)<=0.5 and ABS(b)<=0.5 and (v=="-" or ABS(v)<=0.75) and ABS(a)<=0.25 else (1 if … else (2 if … else (3 if … else "N/A")))`. `or` short-circuits and `==` across types returns false, so "-" for v works. The 0-point gives "-". Table values come from RelErr 15–18. A table edit means republishing the template. Note: RelErr!A9/A19 say "v is not used", but the Excel formula P24 does use v. C6 follows the formula. | grammar §7b; `evaluator.ts:488-` (comparison); CELLS `RelErr!P24`. |
| **C7** f0 and its class | **PARTLY** | It can be done in a summary field for one direction with tricks. Add a selection `ROWTYPE` (Point/Residual). Add masked columns `R1 = U1 if ROWTYPE=="Residual" else 0` (and R2, R3). Then `f0 = W/col_max(PT)*100`, where W is whichever of `MAX(col_max(R1..R3))` and `MIN(col_min(R1..R3))` has the larger absolute value, keeping its sign. Class by ternary. **Missing:** the residual row is not first-class. It sits in the point grid, all its point formulas must return "-", and the certificate table would have to skip it. The UUC unit and F_N unit must both equal the report unit (R3). | R1, R6; `evaluator.ts:659-666`. |
| **C8** Direction class = max(worst point, f0), N/A carried | **PARTLY** | `col_max(CLASS)` fails because the column holds "-" and "N/A" text (R6). **Workaround:** a numeric class column (0 = "-", 99 = N/A) plus a text column for display. Summary: `"N/A" if MAX(col_max(CLASSN), F0CLASSN) >= 99 else MAX(…)`. For two directions it is per-direction only with masking (see C19). | `evaluator.ts:639-641`. |
| **C9** ΔT_max per direction | **PARTLY** | Temperatures could be entered as Environment rounds. 8 rounds per direction (start and end × runs 1, 2, 3, 3′), so 16 for both. Then `MAX(ENV_TEMP_R1,…,R8) - MIN(…)`, which is legal in both row and summary context. **Missing:** each round requires RH too (a round without RH is dropped). Rounds are labelled "Round n". `roundCount` is fixed per template and commit requires every round, so a single-direction job would still need all 16. Excel ignores blanks here. | `src/types/index.ts:1086-1091`; `recordEnvironment.ts:50, 57`; `calibrationRecordService.ts:766-770`; `EnvironmentBlock.tsx:77, 102-120`. |
| **C10** u_rep | **YES** | `UREP = "-" if PT == 0 else STDEV(Q1,Q2,Q3) / SQRT(3)` | `builtins.ts:90-101` (n−1, same as STDEV.S). |
| **C11** u_res from aZ and aF; "-" at the 0-point | **NO** | aZ = r/F_N×100 needs F_N, which is the direction's maximum point. That is an aggregate, and row formulas cannot see aggregates (R4). Summary fields are one value per record, and blocks have no point rows and are not on records (R7). r is not available either (C5). **Missing:** a way for row formulas to see a record or direction value such as F_N. | R4, R7; CELLS `UncBudget!J7:L8`. |
| **C12** u_cal, u_temp, u_drift, u_lin, u_std | **YES** for one direction | `UCAL = STD_K4/2`, `UTEMP = DT*STD_K1/SQRT(3)` where `DT = MAX(ENV_TEMP_R1..R8) - MIN(…)` in the row, `UDRIFT = STD_K2/SQRT(3)`, `ULIN = STD_K3/SQRT(3)`, `USTD = RSS(UCAL,UTEMP,UDRIFT,ULIN)`. The k values come from that row's standard. For two directions, DT needs `… if DIR=="Tension" else …`. Caveat: LIMS keeps k1–k4 per **device**, while Excel keeps them per **range row** (RefStd T–W). In the sample, every range of a device has the same k values, so no number changes today. | `referenceStandardVariables.ts:324-329`; `src/types/index.ts:817-831`; CELLS `UncBudget!Q7:AA7`, RefStd rows 13–20. |
| **C13** u_c, ν_eff, k, U | **PARTLY** | The formulas are all expressible: `UC = RSS(UREP,URES,USTD)`, `NU = 1000000 if UREP == 0 else MIN(1000000, UC**4/(UREP**4/2))`, `K = TINV(0.0455, NU)`, `U = K*UC`. `TINV` is two-tailed and truncates ν, the same as T.INV.2T. The number check matched within 2×10⁻¹⁰. **Blocked** by C11 (URES). | `builtins.ts:102-116`; `studentT.ts:101-118`. |
| **C14** CMC by direction, force in N, lower band at edge | **YES** (literal table) | `def cmc_t(fn): return 0.26 if fn >= 1 and fn <= 100 else (0.21 if fn <= 2000 else (0.26 if fn <= 247000 else "-"))`, with `cmc_c` for Compression. `<=` at the upper edge gives the lower band. Below 1 N gives "-". Call it with `PT*REPORT_TO_N`, choosing by `DIR`. **Caveats:** the CMC table is written into the template, not stored as data. "In N" relies on the single report unit (R3). | grammar §5; CELLS `CMC!A4:D10`. |
| **C15** Report U = max(U, CMC), 2 sig. fig. | **PARTLY** | `LOG10` and `INT` are missing (`builtins.ts:38-117`). `TRUNC` cannot stand in for `INT`: for U < 1, `INT(LOG10(0.61)) = -1` but `TRUNC = 0`. **Workaround:** a fixed-decade custom function, `def sig2(x): return ROUND(x,3) if x < 0.1 else (ROUND(x,2) if x < 1 else (ROUND(x,1) if x < 10 else ROUND(x,0)))`. Within its range this equals Excel's `ROUND(x, 1-INT(LOG10(ABS(x))))`. Then `REPU = sig2(U) if CMC == "-" else sig2(MAX(U, CMC))`. ROUND is half away from zero. **Blocked** by C13. | `numeric.ts:31-36`; CELLS `UncBudget!AG8`. |
| **C16** Six inspection checks → Normal/Abnormal | **NO** | These are per-record inputs, and a record has no place for them. Report blocks can hold inputs in a template, but block rows are not stored, shown or evaluated on a record (R7). Six selection columns per point row would be the wrong shape. | R7; CELLS `RawData!B4:B9, C11`. |
| **C17** Environment line: mean ± max deviation, 0.1 °C | **PARTLY** | Summary fields: `TMEAN = ROUND(AVERAGE(ENV_TEMP_R1,…,R16),1)` and `TDEV = ROUND(MAX(MAX(…)-SUMMARY_TMEAN, SUMMARY_TMEAN-MIN(…)),1)`. This matches Report W26/W29, which use the already-rounded mean. **Missing:** the C9 environment limits (RH, all rounds required). The text "Temperature 25.4 ± 0.4 °C" cannot be built in a formula because joining strings is rejected, so the PDF layer would join two numbers. | grammar §7b; CELLS `Report!W26:W29, G27`. |
| **C18** Calibration range; mode of calibration | **PARTLY** | Mode: summary text field `"Tension and Compression" if T_N > 0 and C_N > 0 else ("Tension" if T_N > 0 else "Compression")`, where `T_N = col_sum(DIR_T)` and `DIR_T = 1 if DIR=="Tension" else 0`. Range: two numeric summary fields, smallest non-zero point (`col_min(PT if PT > 0 else 1e300)` via a masked column) and largest point. **Missing:** building the text "2-50 kN" (no string joining), and a direction's own unit (R3). | R3, R6. Excel Report!G18 currently gives "Tension and " because RawData!B39 is blank (see "Things in the prompt / Excel that proved different"). |
| **C19** One or two directions in one record, separate aggregates | **NO** | Two sections fail: same rows (R1), and only the first standard column works (R2). A direction column works partly: max, min, sum, count and mean (sum/count) can be masked, but there is no per-direction unit (R3) and no per-direction F_N in row formulas (R4). One record per direction is not possible today: `resolveRecordForItem` returns the item's first non-superseded record (`calibrationRecordService.ts:585-590`). Also, a residual-zero row has no row type (C7). Up to 21 rows per direction is possible (`allowRowAdd`; a draft starts with at most 5 rows, `calibrationRecordService.ts:74, 626-629`). | R1–R4; see Task 2a. |
| **C20** List of standards used, frozen at commit | **PARTLY** | `standardSnapshots` are frozen at commit (`calibrationRecordService.ts:710-724, 871-873`) with `displayName` ("equipment name — range name"), `serialNumber`, equation `rangeMin`/`rangeMax`, `dueDate` and constants (`src/types/index.ts:791-836`, `referenceStandardVariables.ts:369-389`). **Missing:** the environment instrument, because only standards picked in the `standard` column are captured. Also missing are a separate equipment name, the capacity Excel prints ("20 kN"), and the traceability source Excel prints ("NIMT", Report!Q66). | `calibrationRecordService.ts:711-712`; CELLS `Report!A66:Q68`. |

**Printed on the Excel Report but not in C1–C20** (from a partial read of the Report sheet,
so this list may be incomplete):
- % of F_N per point (Report!A82)
- mean standard force per point (M82) and F′ (K82)
- k per point (P82)
- a least-squares line F = aR + b with R² (A121, A124, W131–W136)
- the lower limit of verification (A77, V77)

The line fit can be written with `col_sum` over x·y and x² formula columns. The others
depend on F_N or on string building, as above.

## Task 2: The three questions that decide the design

**a. Can one record hold two directions with separate aggregates?** No (C19). The three options:

| Option | Why it fails today | Size of change |
|---|---|---|
| Two sections | Rows are shared across sections (R1), so unequal point counts leave blanks and `col_*` errors (R6). The second section's `standard` column is ignored for `STD_*` and at commit (R2). | Engine change: per-section rows, per-section standard column. |
| One record per direction | One live record per item (`calibrationRecordService.ts:585-590`). The certificate would have to merge two records. | Record model, entry, commit and PDF. Largest. |
| **Direction column + masked aggregates** | Works today for max, min, sum, count and mean through masked formula columns. Missing: a per-direction unit (R3) and a per-direction F_N in row formulas (R4). | **Smallest.** Keeps the one row axis. Needs per-direction record values and units added. |

**b. Builtins for C13/C15, and is TINV like T.INV.2T?**
- C13 needs nothing new. `STDEV`, `RSS`, `SQRT`, `MIN` and `TINV` exist, and the ν_eff cap
  and `I=0` case can be written as ternaries.
- **TINV is two-tailed** (`studentT.ts:101-105`, it inverts P(|T|>t)) and **truncates ν to
  an integer** (`studentT.ts:117`), which is T.INV.2T behaviour. The number check against
  AD8–AD16 matched within 2×10⁻¹⁰.
- C15 is missing **`LOG10` and `INT`** (floor). `TRUNC` is not a substitute when U < 1. The
  fixed-decade custom function in C15 works around this.
- Also absent, and needed for the Excel's "-" handling: `ISBLANK` (or any blank test),
  `IF`/`IFERROR` (the ternary covers IF), and string joining.

**c. Do k1–k4 reach formulas from the row's own standard, and does the snapshot keep them?** Yes to both.
- **While drafting**, the options carry each device's constants
  (`referenceStandardOptions.ts:122-132, 145-150`). Each row builds its `STD_*` from its own
  standard (`recorderTemplateMockup.ts:220-225`). The constants become `STD_K{n}`
  (`referenceStandardVariables.ts:324-329`). The validator checks the name's shape
  (`validator.ts:117, 376-389`). The evaluator reads the row's own map
  (`evaluator.ts:410-425`). A missing constant is a visible error, never 0.
- **At commit**, `resolveStandardsByKeys` loads the constants (`standardResolutionService.ts:118-122`).
  `toStandardSnapshot` writes them into `constants` (`referenceStandardVariables.ts:366-371`),
  and they are stored (`calibrationRecordService.ts:871-873`). Commit evaluates against the
  frozen snapshots (`calibrationRecordService.ts:803-811`).
- **Caveats:**
  - Constants are per device, not per range (`src/types/index.ts:817-831`). Excel allows a
    different k per range row; the sample data does not use that.
  - If reading the constants fails at commit, the result is quietly `{}`
    (`standardResolutionService.ts:74-76`). The `STD_K*` cells then error and commit is
    refused, so the failure is visible.
  - E3 (the lab's standards are entered in LIMS Equipment) is **UNVERIFIED**, because this
    phase did not read Firestore.

## Task 3: Getting into a record

**a. Ways to reach the record page today**

| Way | State | Evidence |
|---|---|---|
| Type the URL `/jobs/:jobId/items/:itemId/record` | Works for any logged-in user (inside `ProtectedRoute`/`Layout`) | `src/App.tsx:105` |
| Voided Records → job title link | **Live link** (not greyed out). Admin-only page. Opens that item's record. | `src/pages/VoidedRecordsPage.tsx:211`; `src/App.tsx:165-172` |
| Jobs screens | **None.** The item-card Record button was **deleted** in commit `2bd2494` ("checkpoint: Phases 38-44"). The leftover comment says "button hidden". | `src/components/JobModal.tsx:2886-2887`; `git show 2bd2494 -- src/components/JobModal.tsx` (the removed `navigate(\`/jobs/${currentJob.id}/items/${eq.id}/record\`)`) |

To open a record for a job item today, a user must:
1. Be logged in.
2. Know the `jobId`. It is shown in the address bar on `/jobs/<jobId>`.
3. Know the item's `id`. **No screen shows it**: a search of JobDetailPage, JobModal and
   JobsPage found it only passed as a prop. It can be read in the Firebase console at
   `jobs/<jobId>` → `equipment[i].id`.
4. Have an item with an `equipmentTypeId`, whose type has an **active** recorder template
   with a published version. Otherwise `createDraftRecord` throws
   (`calibrationRecordService.ts:603-615`).
5. Paste the URL.

**Side effect:** opening the URL for an item with no record **creates a draft record in
Firestore** (`RecordEntryPage.tsx:181-189`).

Also, if the item's current record is voided, the URL opens that voided record read-only.
`resolveRecordForItem` skips only superseded records (`calibrationRecordService.ts:585-590`).

**b. Reproducing the freeze**

What has to be true:
- The record must be a **draft**. The grid's `document-change` handling, which is the
  suspected loop, is skipped for read-only records (`RecordingGrid.tsx:755`). Opening a
  voided record from Voided Records will not exercise it.
- The item must be linked to an equipment type with an active, published template. The
  reported template had:
  - 3 environment rounds and 5 default rows
  - `selectable` unit columns "UUC Reading 1", "STD Reading 1" and "STD Convert 1"
  - a formula using `STD_C1..STD_C3` and `READ_STDR1`
  - `REPORT_TO_N` with no report unit set (the warning banner was showing)

  It is **UNVERIFIED** whether that test template still exists. E7 says only test
  templates exist.
- The freeze happened at grid mount, **before any typing**. The page was rendered down to
  the Environment block; the grid area was blank.
- **Changed since the report:** the Phase 19 loop guards are now in the code. One flag
  covers writes made by the program (`RecordingGrid.tsx:654`); one check drops repeated
  identical rows (`RecordingGrid.tsx:778`). Whether they fixed the freeze is
  **UNVERIFIED**: nobody has reproduced it since (`docs/completed/PHASE_43_RESULT.md` §3).

Owner's click steps (Chrome, own login):
1. Start the dev server from `C:\Users\seela\Desktop\LIMS-New` and log in.
2. **Jobs** → open the test job whose UTM item is linked to the test Force template. Note
   `<jobId>` from the address bar.
3. Firebase console → Firestore → `jobs/<jobId>` → `equipment` → copy that item's `id`.
4. Back in Chrome, press **F12** → **Performance** tab → click **Record** (●).
5. Paste `http://localhost:5173/jobs/<jobId>/items/<itemId>/record` and press Enter. This
   creates a draft if the item has none.
6. Wait about 10 s. If "Page Unresponsive" appears, choose **Wait**. Watch RAM in Task Manager.
7. Click **Stop** in Performance → **Bottom-Up** → sort by **Self Time** → screenshot the
   top rows.
8. If the page does **not** freeze, keep recording and:
   - type one number into a reading cell;
   - pick a standard in the standard column;
   - set the reporting unit.

   Stop and screenshot again if it freezes.

## Things in the prompt or the Excel that proved different

- **"Already known: no entry from the Jobs screens"** is correct. Two related findings:
  - The button was **deleted**, not greyed out as Phase 41's owner decision 1 said
    (`docs/completed/PHASE_41_PROMPT_PARK_RECORDING_SHEET.md`). The code comment still says
    "hidden".
  - The Voided Records link is **live**, not greyed out as Phase 41 decision 2 said.
- **"col_* aggregates in summary context"** is incomplete: they also work in report-block
  context (`evaluator.ts:600-608`).
- **`docs/reference/FORMULA_GRAMMAR.md` is out of date** against the code. Its §4 name
  resolution lists only columns, `ENV_*` and `SUMMARY_*`. The code also resolves `STD_*`,
  `STD_K{n}` and `REPORT_TO_N`, and has a third, block context (`validator.ts:97-151, 358-407`).
- **Excel notes** (the owner is fixing the workbook, so these are for the golden values):
  - RelErr!A9/A19 say v is not used for class, but formula P24 uses it.
  - RawData!B39 (2nd direction name) is blank, so Report!G18 = "Tension and " and
    UncBudget!A29 = "2nd Direction ()".
  - The 2nd-direction header formulas and RawData E42:N62 use the 1st direction's units
    ($D$13/$F$13). This is fix 4 of E4.
  - The polynomial uses only up to x³.
- The cached Excel values are **before** the E4 fixes. E2's matching numbers have to be
  regenerated from the fixed workbook.

## Gaps, smallest first

1. **Second standard column.** Reject it in template validation; today it is silently
   ignored (R2).
2. **`LOG10` and `INT` builtins** (Excel semantics), so Report U can use Excel's
   significant-figure formula (C15).
3. **Blank test** (an `ISBLANK`-style builtin), so the optional 3′ run can print "-"
   without a Yes/No flag (C4).
4. **Item variables.** Expose the item's resolution r and UUC unit factor from
   `contextSnapshot.item` as record-wide variables (C2, C5).
5. **Entry from Jobs.** Restore a Record entry on the Jobs item, and make the Voided
   Records link follow whatever the owner decides (Task 3a).
6. **Standards snapshot.** Capture the environment instrument, plus the equipment name,
   capacity and traceability (C20).
7. **Environment rounds.** Allow temperature-only rounds with labels such as "Run 1
   start", and allow a direction's rounds to be left out (C9, C17).
8. **Per-direction unit.** A reporting unit for each direction instead of one per record
   (R3; C1, C2, C14, C18).
9. **Record-level inputs.** Store the six inspection checks on the record, either as
   persisted and rendered report-block rows or as record input fields (C16).
10. **Residual-zero row.** Make it a row type that feeds f0 and is skipped by point
    formulas and the certificate table (C7).
11. **Whole-direction values in row formulas.** Let row formulas read values such as F_N
    for their direction, e.g. computed before the rows. This unblocks u_res, u_c, U and
    Report U (C11, C13, C15).
12. **Direction as a real record dimension.** Separate aggregates and classes per
    direction without masking tricks, including text classes ("-", "N/A") (C8, C19).
13. **k values per range** (on the conversion equation), only if the lab's standards have
    different k per range (C12).

**Before any build:** run the freeze reproduction steps in Task 3b and capture a CPU profile.
