# Phase 42 Result — STOPPED at the Task 1 gate (Force workbook V2 not built)

Date: 2026-09-14
Branch: `feature/trace-ui` (not switched)
Model: Claude Opus 5 · Effort: Maximum

**Gate result: 3 of the 6 items do not match the prompt's "Verified facts" (a, b, e).** The prompt
says "Any mismatch: STOP, report it, change nothing", so Tasks 2–6 were not started:
`build_force_workbook_v2.py` and `force_workbook_v2.xlsm` do not exist. This file is the only file
written in the project. Nothing was committed, staged, stashed or pushed.

---

## 1. Pre-work output (CLAUDE.md RULE 3/4/8)

```
=== git branch ===
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

=== git worktree list ===
C:/Users/seela/Desktop/LIMS-New  1c00307 [feature/trace-ui]

=== git status ===
On branch feature/trace-ui
Your branch is up to date with 'origin/feature/trace-ui'.

Changes not staged for commit:
	modified:   firestore.rules
	modified:   package.json
	modified:   src/modules/recorder/formula/validator.ts
	modified:   src/modules/recorder/formula/variableDocs.ts
	modified:   src/pages/RecordEntryPage.tsx
	modified:   src/pages/RecorderTemplateBuilderPage.tsx
	modified:   src/pages/__tests__/StandardColumnPanelVariableList.test.tsx
	modified:   src/pages/__tests__/builderTabInventory.test.tsx
	modified:   src/services/__tests__/formulaVariableList.test.ts
	modified:   src/services/__tests__/referenceStandardVariables.test.ts
	modified:   src/services/formulaVariableList.ts
	modified:   src/services/referenceStandardOptions.ts
	modified:   src/services/referenceStandardVariables.ts
	modified:   src/services/standardResolutionService.ts
	modified:   src/types/index.ts

Untracked files:
	docs/FORCE_WORKBOOK_V2_DESIGN.md
	docs/PHASE_38_PROMPT_SHIP_TIMEZONE_AND_CLEAN_RULES.md
	docs/PHASE_38_RESULT.md
	docs/PHASE_39A_PROMPT_RENAME_TEST_REPAIR.md
	docs/PHASE_39A_RESULT.md
	docs/PHASE_39_PROMPT_RENAME_TEMPLATE_IDS.md
	docs/PHASE_39_RESULT.md
	docs/PHASE_40_PROMPT_EQUIPMENT_CONSTANTS.md
	docs/PHASE_40_RESULT.md
	docs/PHASE_41_PROMPT_PARK_RECORDING_SHEET.md
	docs/PHASE_42_PROMPT_FORCE_WORKBOOK_V2.md
	docs/adr/ADR-020-template-id-rename.md
	docs/adr/ADR-021-equipment-constants-in-formulas.md
	scripts/migrateStandardUncertaintyToConstants.ts
	src/pages/__tests__/renameIdControl.test.tsx
	src/services/__tests__/equipmentConstantValidation.test.ts
	src/services/__tests__/equipmentConstantVariables.test.ts
	src/services/__tests__/stdConstantMigration.test.ts
	src/services/__tests__/templateIdRename.test.ts
	src/services/templateIdRename.ts

=== node.exe processes (ProcessId, CommandLine) ===
20220  "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" -y @modelcontextprotocol/server-pdf --stdio
9588   "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio
26344  "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y" "@modelcontextprotocol/server-pdf" "--stdio"
31804  "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio

=== netstat :5173 ===
(no listener)

=== python ===
Python 3.13.14
C:\Users\seela\AppData\Local\Microsoft\WindowsApps\PythonSoftwareFoundation.Python.3.13_qbz5n2kfra8p0\python.exe
openpyxl 3.1.5 (importable)
```

- All four node processes belong to the `@modelcontextprotocol/server-pdf` MCP server. No dev server
  is running, and nothing runs from `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup` (the folder
  exists, nested inside the project).
- `git status` at the end of the session is identical to the output above.
- `docs/PHASE_41_RESULT.md` does not exist.

## 2. How the gate was read, and proof that nothing was modified

- **Formulas and structure:** Excel 16 via COM opened *copies* of both workbooks in the session
  scratchpad, read-only, with `AutomationSecurity = msoAutomationSecurityForceDisable` (no macro
  ran). Every formula quoted below is Excel's own `Range.Formula` text.
- **VBA:** read by parsing `xl/vbaProject.bin` directly (MS-CFB + MS-OVBA decompression, Python
  stdlib). No Trust Center setting was touched.
- **SHA-256 before and after:**

| File | SHA-256 | Changed |
|---|---|---|
| `Excel Master\Master-Force.xlsb` (524,916 B, modified 2026-07-24 16:09:14) | `F4602F46B9B56F3257B88AF43F14A9BB78D8AA66C707F1B407E962499DE88EBA` | no |
| `Stadardization Excel\Example.xlsb` (509,479 B) | `C46902BF0628A6C5F1B211D5716D1BC7B4350EA1704106F7D46C3532C6433132` | no |
| `Excel Master\inject_lims_vba.py` (modified 2026-07-24 16:07:40) | `B8CDF6A11C39F11E483560E453D846FEDFD1106EBB1EBCAE35C441592D00E1D4` | not written, not imported |

`Excel Master\` still holds exactly those two files.

## 3. Task 1 gate output — `Excel Master\Master-Force.xlsb`

### a) Sheet names, in order

| # | Sheet | State |
|---|---|---|
| 1 | Setup | visible |
| 2 | Raw Data_1st Direction | visible |
| 3 | Raw Data_2nd Direction | visible |
| 4 | Relative Error_1st Direction | visible |
| 5 | Relative Error_2nd Direction | visible |
| 6 | Unc. Budget_1st Direction | visible |
| 7 | Unc. Budget_2nd Direction | visible |
| 8 | Report_1 Direction | visible |
| 9 | Report_2 Directions | visible |
| 10 | **Verify** | **hidden**; no cells, no shapes |
| 11 | **LCDB** | **hidden** |
| 12 | Signs | **hidden**; no cell values, but it holds one picture (`Picture 2`); the workbook name `ShowMyImage` references `Signs!$B$2` |

For comparison, Example.xlsb has … 9 Report_2 Directions, **10 LCDB, 11 Verify**, 12 Signs, with
all sheets visible.

### b) LCDB table

- Name `Table1`, range `$A$1:$U$18` (17 data rows). The content is identical to Example.xlsb.
- Headers in order: `No.` · `EQUIPMENTS` · `Name` · `Range` · `Cal. Date` · `Due Date` ·
  `Traceability` · `Equipment Code` · `Manufacturer/Model` · `Accessories` · `Serial Number` ·
  `u_cal (%)` · `A (%)` · `B (%)` · `C (%)` · `Resolution` · `Convert D-F Degree 1` ·
  `Convert D-F Degree 2` · `Convert D-F Degree 3` · `Input Unit` · `Output Unit`.
  The four uncertainty headers contain a line break before `(%)`.
- **Lookup form actually used** (identical in both files):
  `INDEX(Table1[<column name>],MATCH($K$2,Table1[EQUIPMENTS],0))`, for example
  `Raw Data_1st Direction!O12` = `=INDEX(Table1[Convert D-F Degree 1],MATCH($K$2,Table1[EQUIPMENTS],0))`.
  - `Table1[` occurs **354** times; `OFFSET(Table1` occurs **0** times in either workbook.
  - The only `OFFSET(` in the master (8 occurrences) is on the zero-point row of the two Relative
    Error sheets, e.g. `B15` = `=IF($A15="","",OFFSET('Raw Data_1st Direction'!D21,0,-2))`. It
    points at the UUC column, not at LCDB.

### c) Setup

- Key column **A**, value column **B**, rows 2–32 (`Setup!Print_Area` = `$A$1:$B$32`). Column B is
  empty in the master; Example has the job values there.
- Labels (A1 = `Job Information`, a section title):

| Row | Label | Row | Label | Row | Label |
|---|---|---|---|---|---|
| 2 | Job ID | 13 | Customer Code | 24 | Calibration Point |
| 3 | Title | 14 | Address | 25 | Calibration Date |
| 4 | Status | 15 | Contact Person | 26 | Resolution |
| 5 | Staff | 16 | Phone | 27 | Unit |
| 6 | Contact | 17 | Email | 28 | Calibration Methods |
| 7 | Received | 18 | *(blank)* | 29 | Accessories |
| 8 | Appointment | 19 | **Equipment** *(section title)* | 30 | Location |
| 9 | Completed | 20 | Name | 31 | Remark |
| 10 | *(blank)* | 21 | Manufacturer | 32 | Certificate Number |
| 11 | **Customer Information** *(section title)* | 22 | Model | | |
| 12 | Company / Organization | 23 | Serial Number | | |

- E1:J9 holds the paste instructions: LIMS web app → Jobs → job → equipments tab → Copy → click
  "Job Information" → Ctrl+V → values land in column B.
- **Master only:** two form buttons, `btn_LIMSImport` "Import from LIMS" (at A1, OnAction
  `LIMS_Import`) and `btn_LIMSSignOut` "Sign Out" (at B1, OnAction `LIMS_SignOut`). See (e).

### d) Raw-data grid (`Raw Data_1st Direction`)

- Row 19 holds the headers (tables `Table3` B19:D41, `Table4` E19:G41, `Table5` H19:M41) and row 20
  the units. **Row 21 is the zero point** (constants 0) and **rows 22–41 are the 20 calibration
  points**. First data row 21, last data row 41.
- Column A = Cal. Point. Run 1 = **B/C/D** (UUC / STD-Signal / STD-Force), run 2 = **E/F/G**,
  run 3 = **H/I/J**, decreasing (after run 3) = **K/L/M**.
- `K41` holds a stray force formula (defect B1 confirmed).

### e) VBA modules and procedures

| Module | Kind | Procedures |
|---|---|---|
| `RowsOffset` | standard | **Public** `Sub HideAndPadToPreventShifting` — blocks hard-coded at rows 71, 118, 148 and 195, "PAD" written to column Z |
| `LIMSConnect` | standard | **Public** `Sub LIMS_Import`, `Sub LIMS_SignOut`, `Sub PopulateSetupSheet`; Public `Function CreateHttp`, `FirebaseSignIn`, `FetchJobs`, `Utf8Text`, `MinifyJson`, `JsonStr`, `FsStr`, `ExtractArray`, `ParseJobsJSON`, `ParseEquipment` |
| `frmLogin` | UserForm | private procedures only |
| `frmJobSelector` | UserForm | private procedures only |
| `Sheet5`, `Sheet12` | sheet modules | `Private Sub RefineReport_Click` → `Call HideAndPadToPreventShifting` |
| `ThisWorkbook`, other `SheetN` | — | empty |

- Both Report sheets have a picture named `RefineReport` with OnAction `HideAndPadToPreventShifting`.
- Ignoring comments and whitespace, `LIMSConnect` is identical to `MODULE_CODE` in
  `Excel Master\inject_lims_vba.py`, so the injector has been run on this master. Its hard-coded
  target, `C:\Users\seela\Desktop\Excel Master\Master-Force.xlsb`, no longer exists.
- Example.xlsb contains only `RowsOffset` and the two `RefineReport_Click` handlers.

### f) Literal formulas for one calibration point

This is the first point on the tension sheet: Raw row 22 ↔ Relative Error row 16 ↔ Unc. Budget row 15
(500 N in the job copy).

| Quantity | Cell | Formula |
|---|---|---|
| Standard force | `Raw Data_1st Direction!D22` | `=IF(C22="","",ROUND(((($O$12*C22)+($O$13*C22^2)+($O$14*C22))/$O$15),5))` |
| ↳ coefficients | `O12` / `O13` / `O14` | `=INDEX(Table1[Convert D-F Degree 1],MATCH($K$2,Table1[EQUIPMENTS],0))` (Degree 2 and Degree 3 likewise) |
| ↳ unit divisor | `O15` | `=IF(AND($F$6="N",$K$8="N"),1,IF(AND($F$6="kN",$K$8="kN"),1,IF(AND($F$6="N",$K$8="kN"),10^-3,IF(AND($F$6="kN",$K$8="N"),10^-3,""))))` |
| q (mean) | `Relative Error_1st Direction!J16` | `=IF(AND(G16="",I16=""),"",AVERAGE(G16:I16))` |
| ↳ q1 (q2 in `H16`, q3 in `I16`, same form) | `G16` | `=IFERROR(IF(B16="","",(($A16-B16)/B16)*100),0)`, with `B16` = `=IF($A16="","",'Raw Data_1st Direction'!D22)` |
| b | `K16` | `=IF(J16="","",MAX(G16)-MIN(I16))` |
| u_rep | `Unc. Budget_1st Direction!C15` | `=IF($A15="","",B15/SQRT(2))`, with `B15` = `=IF($A15="","",STDEV.S('Relative Error_1st Direction'!G16:I16))` |
| u_res | `F15` | see below; `D15` = `=IF($A15="","",'Relative Error_1st Direction'!L16)` and `E15` = `=IF($A15="","",'Relative Error_1st Direction'!$L$15)`, where column L is f0 |

`Unc. Budget_1st Direction!F15`, verbatim including its line breaks:

```
=IF($A15="","",
SQRT(
SUMSQ(D15/(2*SQRT(3)),(E15/(2*SQRT(3))))
))
```

Every calculation-sheet formula in the master is character-identical to Example.xlsb: 0 of them
differ (Raw Data 124 per sheet, Relative Error 473 per sheet, Unc. Budget 449 per sheet,
Report_1 385). Only `Report_2 Directions` differs (939 cells: the macro-applied layout, as the
design says).

## 4. Match / mismatch against the prompt's "Verified facts"

- **a) MISMATCH (minor)** — the same 12 names, but in the master `Verify` is 10th and `LCDB` 11th
  (the prompt lists LCDB before Verify). Verify, LCDB and Signs are hidden, and Signs is not empty
  (it holds a picture).
- **b) MISMATCH** — `Table1` at `A1:U18` is right. "Every lookup is
  `INDEX(OFFSET(Table1,1,<n>,ROWS(Table1)-1,1),MATCH($K$2,OFFSET(Table1,1,1,...),0))` — positional
  offsets" is wrong for both the master and the job copy: lookups are by column name (`Table1[…]`,
  354 occurrences) and `OFFSET(Table1` occurs 0 times. "Keyed on the free-text string in LCDB
  column B" is right.
- **c) MATCH** — key/value block A2:B32, with values pasted into column B.
- **d) MATCH** — rows 21–41 are the zero point plus 20 points; runs are B/C/D, E/F/G, H/I/J and K/L/M.
- **e) MISMATCH** — "the only VBA is RowsOffset.bas" is true of Example.xlsb, not of the master. The
  master also carries `LIMSConnect` (13 public procedures), two UserForms and two Setup buttons.
- **f) MATCH** — the five formulas carry defects A1, A3, A4 and A5 exactly as design §2 describes, and
  are identical in the job copy. Their LCDB lookups are the structured references from (b), not
  OFFSET.

## 5. Why (b) and (e) are not cosmetic

1. **(b) removes the stated reason for P3.** Design §1 item 1 ("insert one column in LCDB and every
   sheet shifts silently") and the rationale for P3 both assume position-based lookups. This file
   already looks up by column name, so that failure mode does not exist today. P3 is still a sound
   rule for V2, but the defect it cites is not in the file. Whatever extraction produced the
   "verified" OFFSET text did not read formulas the way Excel does, so any other formula text from
   the same extraction deserves a second look. The design §2 entries checked here — A1–A9, B1 and B2 —
   do match the file. Two small caveats: B1's `Q37` wording is slightly off (it *returns* `$D$42`
   where its siblings return `$B$42`), and for B3 only `Setup!B28` = `SCS-CP-01` was checked.
2. **(e) is a second LIMS import path that neither the prompt nor the design mentions.**
   `LIMS_Import` signs in to Firebase and runs `PopulateSetupSheet`, which writes its own labels
   into Setup A2:A17 (`Job No.`, `Title`, `Status`, `Customer Name`, …) and an equipment table from
   row 20. That layout differs from the A2:A32 block the rest of the workbook reads
   (`Setup!$B$20`…`$B$32`). A V2 file generated without VBA would drop this path without saying so,
   and keeping it means injecting VBA after generation, since openpyxl cannot author VBA. That is an
   owner decision.

## 6. Other errors found in the prompt and design

None of these is a gate item, but each would produce either a silently wrong number or a test that
cannot pass.

1. **A/B/C name collision would compute force from uncertainties.** In LCDB, in design §5.2
   `StdInfo`, and in the old Unc. Budget (`G15:J15` = `u_cal, A, B, C` →
   `u_std = SQRT(SUMSQ(G15:J15))`), `A/B/C` are **uncertainty components in %**. The polynomial
   coefficients are `Convert D-F Degree 1/2/3` (`Deg1/Deg2/Deg3`). But Task 3 and design §5.4 say
   "Std_Force = A·R + B·R² + C·R³ with A, B, C looked up from that row's StdCode", and Task 5 calls
   the coefficients A/B/C and the uncertainties uA/uB/uC. Implemented literally against `StdInfo[A]`,
   the force becomes 0.00577·R + 0.01328·R² + 0.00816·R³: no error, wrong number.
2. **The per-point acceptance test cannot pass as written.** Task 5 says to "confirm that the q,
   u_cal, A, B and C of that point alone change". Between `CAL-FRC-003 (20 kN, Tensile 2-20 kN)` and
   `…Compressive 2-20 kN`, LCDB `A (%)` = 0.00577 and `C (%)` = 0.00816 are identical. Under the
   LCDB/Unc. Budget meaning A and C therefore do **not** change; u_cal (0.0115→0.016) and B
   (0.01328→0.01848) do. Under the coefficient meaning all three change. There is a second problem:
   the compressive coefficients have the opposite sign to the negative tension signals, so at
   3000 N the standard force becomes −2994.8 N and q ≈ −200.1 %. That is fine for a leak test, but
   the direction check and the class result will trip on that row, and the prompt should say that
   is expected.
3. **Tolerance vs printed precision.** The golden table prints v_eff to 2 dp and k to 3 dp, so a
   1e-4 tolerance on "the uncertainty columns" cannot hold for them. §7 shows deviations of 4.9e-3
   and 4.2e-4, which are pure rounding of the golden values. These columns need their own
   tolerances, or unrounded golden values.
4. **"Seeing the old number means the cube is still missing" is imprecise.** The old 499.28098 N
   comes from a linear `C·R` third term. Omitting the third term entirely gives 499.21549 N, only
   0.00016 N from the correct 499.21565 N. That would not reproduce the old number, and only a
   5-decimal comparison would catch it.
5. **openpyxl alone cannot produce an `.xlsm` that opens.** A scratchpad probe showed that
   openpyxl 3.1.5 writes the `.xlsx` workbook content type
   (`…spreadsheetml.sheet.main+xml`, no `vbaProject.bin`) whatever the extension. Excel 16 then
   refuses the file: *"Excel cannot open the file 'probe_openpyxl.xlsm' because the file format or
   file extension is not valid."* Task 2's "generates a complete .xlsm from scratch" therefore needs
   `.xlsx` output, a post-save content-type patch, or a VBA-bearing template. Each of those is a
   different mechanism, which the prompt says must not be substituted silently.
6. **`inject_lims_vba.py` is not a workbook generator.** It opens an existing `.xlsb` through Excel
   COM (pywin32, plus the "Trust access to the VBA project object model" setting), injects VBA and
   saves. Its hard-coded path no longer exists. Its conventions do not carry over to an
   openpyxl-only generator.
7. **`Excel Master/` is gitignored** (`.gitignore:60`). The generator the prompt describes as "the
   single source of truth … reproducible and diffable" would not be version-controlled, so git
   could not supply the 7.5.2 / 7.11.2 change history the prompt relies on.
8. **The reference dataset trips range check 3 (§5.4).** It uses the "2-20 kN" standard at
   500–1500 N, which is below 2 kN. LCDB `Range` for that row says `0.4-2 kN` (defect B2), so seeding
   `RangeMin/RangeMax` from LCDB would flag 3000–8000 N instead. Either way check 3 fires on the
   locked dataset. The prompt specifies neither the range values to seed nor whether flags are part
   of Verify's expected results.
9. **How Verify runs the dataset is undecided.** For the trace to read "the SAME cells the real
   formula reads", the dataset has to live in `RawData`, so a job copy's Verify would read FAIL as
   soon as real data replaced it. A "SECOND check in the same sheet" (3000 N switched) cannot
   coexist with the baseline unless both scenarios live in the table (for example as reserved rows)
   or Verify detects which one is loaded. This is a design decision, not an implementation detail.
10. **Dataset scope.** Design §5.7 requires both directions, a per-point standard change, a point
    below 20 % and an integer resolution (A9). The prompt supplies tension only, with a decimal
    resolution.
11. **A8 has no expected values.** Task 4 requires U′ = k·√2·u_c, but the golden table does not
    list it. Computed independently: 0.08852 % at 500 N … 0.08048 % at 8000 N.
12. **Design §0 acceptance (a)** refers to "the table in §3.1", but there is no §3.1. §3's q column
    is run-1 q1 (0.15712 % at 500 N), not the mean q that the prompt's golden table uses
    (0.12375 %).
13. **Design header timestamp.** Master-Force.xlsb's modified time is 2026-07-24 16:09:14, not
    2026-07-22 (the 524,916-byte size does match). That is 94 s after `inject_lims_vba.py`, which is
    consistent with (e).
14. **ISO formula numbers are unverified.** The only local copy of ISO 7500-1:2018
    (`LAB-SD-028_ISO 7500-1-2018-Force Measuring System.pdf`) is password-protected, so formulas
    (5), (8), (14), (C.3) and clauses C.2.2, C.2.6, §6.5.3 and §7 remain as cited. This matters for
    b. The golden table uses q_max − q_min; the force-based form (F_max − F_min)/F̄ × 100 deviates
    from the golden b by up to 1.36e-4, which is more than the tolerance.

## 7. Independent check of the golden table (scratchpad only, nothing built)

The table was recomputed in Python from the raw signals and the LCDB rows. The Student-t inverse was
implemented in stdlib Python and checked against Excel's own cached `TINV(0.0455, df)` values in
Example.xlsb for df = 3, 4, 5, 7 and 8 (|diff| ≤ 5e-8).

| Column | Largest \|computed − golden\| | At | vs 1e-4 |
|---|---|---|---|
| q | 4.2e-6 | 2000 N | within |
| b | 5.0e-6 | 1000 N | within |
| a | 5.0e-5 | 8000 N | within |
| v | 4.6e-5 | 500 N | within |
| u_rep | 4.7e-6 | 1000 N | within |
| u_res | 5.0e-6 | 500 N | within |
| u_c | 4.8e-6 | 1000 N | within |
| v_eff | 4.9e-3 | 750 N | **outside** — golden rounded to 2 dp |
| k | 4.2e-4 | 3000 N | **outside** — golden rounded to 3 dp |
| U | 5.0e-6 | 1500 N | within |
| U_report | — | — | all 10 strings match (0.21 ×6, 0.26 ×4) |

The same computation also confirmed the following:

- The run-1 standard force at 500 N is 499.21565 N.
- u_std = 0.020211059 at every point, and f0 = 0.
- Every point is within class 0.5.
- The corrected run-1 F and q1 values in design §3 (6 points) reproduce exactly.
- The old `C·R` formula reproduces Example.xlsb's cached STD-Force at all 10 points, to its 8 printed digits.

Two results the prompt asked for:

- **U_report, rounding up vs the old TRUNC:** no difference on this dataset. The CMC (0.21 % /
  0.26 %) is the floor at every point, and the computed U is only 0.057–0.126 %.
- **Per-point change (Python only):** switching only the 3000 N point to the compressive standard
  changes that row's F, F′, q, b, v, u_rep, u_std, u_c, v_eff, k and U. The other nine rows are
  bit-identical.

## 8. Not done

- Tasks 2–6: no generator, no workbook, no Verify sheet, and no `OFFSET(` grep of a generated file
  (none exists).
- No change to `Master-Force.xlsb`, `inject_lims_vba.py`, `Example.xlsb`, `src/`, `functions/`,
  `firestore.rules` or any test.

## 9. Decisions needed before Phase 42 is re-issued

1. Correct the "Verified facts" (sheet order and visibility, the lookup form, the VBA inventory), and
   decide whether the rationale in design §1 item 1 and P3 changes.
2. `LIMSConnect`: keep it (VBA injected after generation), drop it, or reconcile its Setup layout
   with the Copy-button layout.
3. Name the polynomial columns unambiguously wherever the prompt says A/B/C, and restate the
   per-point acceptance test in those names.
4. Output format: `.xlsx`, or `.xlsm` produced by which mechanism.
5. Per-column tolerances (or unrounded golden values) for v_eff and k, and expected values for U′.
6. Where Verify's reference dataset lives relative to job data, which range values StdInfo gets
   for it, and which flag states are expected.
7. Whether the generator should live somewhere git tracks.
