# Phase 42A Result — STOPPED: gate passed, but two stated facts in the prompt are wrong (nothing built)

Date: 2026-09-15
Branch: `feature/trace-ui` (not switched)
Model: Claude Opus 5 · Effort: Maximum

**The Task 1 gate passed: `Master-Force.xlsb` is unchanged.** Before any build started, two facts
stated in the prompt turned out to be wrong, and each one alone triggers a stop rule:

1. **"CMC … both directions" is wrong for compression.** The master's CMC block, and the
   compression results SCS-CAL-26039 actually reported, use **0.59 %** (≤ 2000 N) and **0.29 %**
   (≤ 247 000 N), not 0.21 % / 0.26 %. All ten compression `U_report` golden values depend on this. (§3)
2. **The golden v_eff values assume a rounding step the prompt does not contain.** They were
   computed with Std_Force rounded to 5 dp. With Task 3's formula as written, compression 500 N
   gives v_eff = **23.810742** (Python and Excel agree) against a golden **23.8130**: |dev| 2.26e-3,
   above the prompt's own 1e-3 tolerance. (§4)

Following "If a stated fact in this prompt turns out to be wrong, STOP" and "Do not adjust the golden
table", Tasks 2–6 were not built: `scripts/build_force_workbook_v2.py` and
`Excel Master\force_workbook_v2.xlsx` do not exist. This file is the only file written in the
project. Nothing was committed, staged, stashed or pushed. A scratchpad feasibility probe (§6) found
**no** openpyxl blocker, so a corrected prompt should be buildable as designed.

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
	docs/PHASE_42A_PROMPT_FORCE_WORKBOOK_V2.md
	docs/PHASE_42_PROMPT_FORCE_WORKBOOK_V2.md
	docs/PHASE_42_RESULT.md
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
25992  "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" -y @modelcontextprotocol/server-pdf --stdio
14296  "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio
8568   "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y" "@modelcontextprotocol/server-pdf" "--stdio"
21212  "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio

=== netstat :5173 ===
(no listener)

=== python ===
Python 3.13.14
C:\Users\seela\AppData\Local\Microsoft\WindowsApps\PythonSoftwareFoundation.Python.3.13_qbz5n2kfra8p0\python.exe
openpyxl 3.1.5
```

- All four node processes belong to the `@modelcontextprotocol/server-pdf` MCP server. No dev server
  is running, and nothing runs from `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup`.
- This is the state Phase 42 described: 15 modified `src/`-side files, uncommitted. It was left
  exactly as found.
- Paths `scripts/build_force_workbook_v2.py` and `docs/PHASE_42A_RESULT.md` are not git-ignored.
  `Excel Master/force_workbook_v2.xlsx` is ignored (`.gitignore:60`), as the prompt expects.

## 2. Task 1 gate — PASS

Method: the file's SHA-256, size and modified time were read first. Then Excel 16 via COM (Microsoft 365, build 18025) opened a
fresh copy in the session scratchpad read-only, with macros force-disabled. Only the items the
prompt lists were read, and the SHA-256 was re-taken afterwards.

**a)** SHA-256 `F4602F46B9B56F3257B88AF43F14A9BB78D8AA66C707F1B407E962499DE88EBA` **MATCH** · size
524,916 bytes **MATCH** · modified 2026-07-24 16:09:14 **MATCH** · SHA-256 after the read: unchanged.

**b)** Literal formula text:

| Defect | Cell | Result |
|---|---|---|
| A1 | `Raw Data_1st Direction!D22` | **MATCH** |
| A1 (the "with O12 =" lines) | `Raw Data_1st Direction!O12`, `O13`, `O14` | **MATCH** ×3 |
| A2 | `Raw Data_1st Direction!O15` | **MATCH** — the prompt wraps it over two lines; the cell holds it on one line |
| A3 | `Relative Error_1st Direction!K16` | **MATCH** |
| A4 | `Unc. Budget_1st Direction!D15` | **MATCH** |
| A4 | `Unc. Budget_1st Direction!E15` | **MATCH** |
| A5 | `Unc. Budget_1st Direction!C15` | **MATCH** |
| A9 | `Raw Data_1st Direction!H7` | **MATCH** |

**c)** `Table1` = `$A$1:$U$18` **MATCH**; the 21 headers, in order and including the line breaks
before `(%)`, **MATCH**.

## 3. Stop condition 1 — the compression CMC

The prompt's reference dataset says: *"CMC: <=100 N -> 0.26 %, <=2000 N -> 0.21 %, <=247000 N ->
0.26 %, both directions."*

**Where the evidence comes from.** The prompt says not to re-read the workbook, so none of this was
read again today. It comes from Phase 42's Excel-COM extraction of the same files, taken 2026-09-14.
The master had SHA-256 `F4602F46…` then, identical to today's gate. The job copy `Example.xlsb` had
SHA-256 `C46902BF…`; re-hashed on 2026-09-15 (hash only, the workbook was not opened), it is unchanged.

| Source | ≤ 100 N | ≤ 2000 N | ≤ 247 000 N |
|---|---|---|---|
| Master `Unc. Budget_1st/2nd Direction!R5:S8` — "Compressive" | 0.26 | **0.59** | **0.29** |
| Master `Unc. Budget_1st/2nd Direction!T5:U8` — "Tensile" | 0.26 | 0.21 | 0.26 |

- The master picks the column by direction: `T11 = IF($S$2=R5,S6:S8,U6:U8)`, where `S2` is the direction parsed
  from the standard's name.
- SCS-CAL-26039's own compression sheet (`Example.xlsb`, `Unc. Budget_2nd Direction`, standard
  `CAL-FRC-003 (20 kN, Compressive 2-20 kN)`) holds cached CMC and Report U values of **0.59** at
  500–2000 N and **0.29** at 3000–8000 N. The tension sheet shows 0.21 / 0.26.

**Why this blocks the build.** Design §5.3 says `Config.CMC` replaces block R4:U8. Seeding it from the
master makes compression `U_report` read "0.59" / "0.29", and all ten golden compression strings
fail. Seeding it as the prompt says would pass Verify, but it would set the compressive CMC below
what the lab reported on this same job (0.21 % vs 0.59 %) for every future compression certificate:
an understated uncertainty with no error raised. I cannot tell which CMC is correct, because the
accreditation scope is not in anything I can read, so this is an owner decision.

| Compression points | Golden `U_report` | With the master's compressive CMC |
|---|---|---|
| 500–2000 N | 0.21 | **0.59** |
| 3000–8000 N | 0.26 | **0.29** |

Either way U < CMC at every point, so `U_report` = CMC. Rounding up instead of truncating still
changes nothing.

## 4. Stop condition 2 — golden v_eff computed with an unstated rounding

The golden values were recomputed independently from the prompt's signals, coefficients and
formulas. With the prompt's CMC, every column in both directions is within tolerance except one cell:

**Compression 500 N v_eff: golden 23.8130, computed 23.810742 → |dev| 2.26e-3 > 1e-3.**

The same value was computed step by step with Excel's own arithmetic through `Application.Evaluate`:

| Compression 500 N | v_eff | \|v_eff − 23.8130\| | k |
|---|---|---|---|
| Task 3 formula as written (no rounding) — Excel | 23.810742 | **2.26e-3** | 2.1147294371 |
| Std_Force `ROUND(…,5)` — Excel | 23.813033 | 3.3e-5 | 2.1147294371 |

The cause was tested against all 20 golden v_eff values (both directions):

| Rounding assumed when the golden table was produced | Largest \|v_eff − golden\| | Within the golden's 4-dp printing (5e-5) |
|---|---|---|
| none — Task 3's formula as written | 2.26e-3 (compression 500 N) | 10 / 20 |
| **Std_Force rounded to 5 dp** | **4.95e-5** | **20 / 20** |
| Std_Force rounded to 4 dp | 6.26e-3 | 3 / 20 |
| Std_Force rounded to 6 dp | 2.39e-3 | 11 / 20 |
| q_i rounded to 5 dp | 7.54e-3 | 2 / 20 |
| q_i rounded to 6 dp | 1.84e-3 | 7 / 20 |

v_eff scales with u_rep⁻⁴, so rounding the force to 5 dp moves it by up to ~2e-3 near 500 N. No other
golden column moves by more than about 1e-5, and k is t(23) either way.

**Unrounded v_eff (Task 3 formula as written), for option (a) in §9:**

| Point (N) | 500 | 750 | 1000 | 1250 | 1500 | 2000 | 3000 | 4000 | 6000 | 8000 |
|---|---|---|---|---|---|---|---|---|---|---|
| Tension | 12.743730 | 4.914941 | 3.980103 | 4.160968 | 5.327585 | 5.427425 | 8.400218 | 10.703811 | 11.598951 | 13.667040 |
| Compression | 23.810742 | 7.540424 | 5.709457 | 6.104845 | 8.577624 | 8.822238 | 15.543979 | 20.987847 | 23.153932 | 28.190634 |

## 5. Other findings (not stop conditions, but each needs a decision or a correction)

1. **RangeMin = 400 N contradicts the standards' own range.** Both seeded standards are "2-20 kN"
   calibrations, i.e. 2000–20000 N. 400 N is the lower bound of LCDB's defective `Range` text (defect
   B2) paired with the name's upper bound. LCDB also holds separate **0.4–2 kN** calibrations of the
   same transducer (`CAL-FRC-003 (20 kN, Compressive/Tensile 0.4-2 kN)`). With RangeMin = 2000 N,
   check 3 fires at 500–1500 N, and that is the real situation: SCS-CAL-26039 used the 2–20 kN
   coefficients below 2 kN. Seeding 400 N makes the validation evidence pass check 3 on exactly the
   case check 3 exists to catch. This deserves an explicit owner decision, and possibly a 7.10 look at
   the job.
2. **"A point below 20 % of F_N" is already in the dataset.** F_N = 8000 N, so 20 % is 1600 N, and
   500, 750, 1000, 1250 and 1500 N are all below it. Of the scenarios the prompt defers to 42B, only
   integer resolution remains. Design §9.5 also defers "both directions", which this prompt already
   covers.
3. **"You cannot evaluate Excel formulas from Python" is not true on this machine.** Excel 16
   (Microsoft 365, build 18025) plus pywin32 evaluates formulas through COM, as the gate, §4 and §6
   did. The per-point test ("change the StdCode … restore the row afterwards") needs exactly that.
4. **Checks 4 and 5 have no fixture data.** The dataset gives no calibration date, no Cal/Due dates
   for the standards, no CertNo, and no Temp or RH, so both checks would read "missing" on the locked
   dataset. Real values exist in the Phase 42 dumps:
   - SCS-CAL-26039 was calibrated on **2026-09-10** (`Example.xlsb Setup!B25`).
   - Temperature per round was 26.1 / 25.9 / 25.9 °C (tension) and 25.8 / 25.9 / 25.9 °C (compression).
   - RH per round was 62.9 / 63.7 / 63.7 % (tension) and 62.6 / 64.0 / 64.0 % (compression).
   - LCDB gives CAL-FRC-003 (2–20 kN): calibrated 2024-12-16, due 2026-12-16, traceable to NIMT.
   - No CertNo exists anywhere.
5. **Real compression readings exist.** `Example.xlsb`, `Raw Data_2nd Direction` holds this job's
   measured compression signals, e.g. 0.05035 / 0.0503 / 0.05033 / 0.05026 at 500 N and
   0.80353 / 0.80338 / 0.80349 / 0.80349 at 8000 N, with the decreasing reading measured at 8000 N. A
   sign-flipped synthetic set is not the only option.
6. **Is F_i the Nominal or the UUC_Reading?** Design §5.4 labels `Nominal` as F_i, but ISO's F_i is
   the indicated force, i.e. the reading. The fixture gives no UUC readings (the job copy has reading
   = nominal), so the dataset cannot distinguish the two. On a real job where they differ, q changes
   silently. This needs a stated rule, preferably with a flag when they differ.
7. **Which reading is F_i0?** f0 needs the residual indication after the force is removed, one per
   series. RawData has no defined "return to zero" row (the old grid's zero row was taken before
   loading). The fixture is all zeros, so nothing tests it. This needs a recording rule.
8. **Paste Check needs the clipboard format.** "Compare the column A labels with what LIMS sent" can
   only be implemented if the clipboard carries labels. Setup's own instructions say to click "Job
   Information" (A1) before Ctrl+V, which suggests label + value pairs, but that is unverified and the
   LIMS source is off-limits.
9. **Anchor wording.** The three 500 N forces are already distinguishable at 3 dp (499.216, 499.215
   and 499.281), not only at 5 dp.
10. **"Twelve of its formulas disagree with ISO 7500-1:2018."** The design now lists 13 defects
    (A1–A9, B1–B4), and several are not ISO formula disagreements (A8 is a missing formula, B2 is
    data, B3 is a document, B4 is an input path).

## 6. Feasibility probe (scratchpad only, not a deliverable)

This probe checked stop condition 3 ("openpyxl cannot express something the design needs") ahead of
a re-issue. openpyxl 3.1.5 wrote an `.xlsx` containing:
- tables `StdInfo` and `RawData`
- a calculated `Std_Force` column using `XLOOKUP` over structured references
- a named range `StdCodeList = StdInfo[Code]` driving a dropdown
- probe cells

Excel 365 build 18025 then opened the file read-only.

**Outcome: no openpyxl blocker was found.**

- The file opened without a repair. The table columns, the named range and the dropdown
  (`=StdCodeList`) all survived.
- Std_Force computed in Excel is **bit-identical** to Python for all three rows (difference 0.0).
- **Excel rewrites formula text.** `_xlfn.` disappears; `RawData[[#This Row],[StdCode]]` becomes
  `[@StdCode]`; a column name containing an underscore becomes `[@[Std_Signal]]`. No
  implicit-intersection `@` is added to `XLOOKUP` or `MAXIFS`, and `FORMULATEXT` returns exactly
  `.Formula`. The formula-fingerprint block must therefore store Excel's rendering, not the text the
  generator writes.
- **Decimal places (A9):**

| Resolution r | `SUMPRODUCT(--(ROUND(--r,{0,…,10})<>--r))` | Old `LEN(r)-FIND(".",r&".")` | `MAX(0,-INT(LOG10(--r)))` |
|---|---|---|---|
| 0.1 | 1 | 1 | 1 |
| 1 | 0 | **−1** | 0 |
| 1E-05 (number) | 5 | 5 | 5 |
| "1E-05" (text) | 5 | **−1** | 5 |
| 0.25 | 2 | 2 | **1** |

  The SUMPRODUCT/ROUND form is right in every case and does not depend on locale.
- `ROUNDUP(x, 1-INT(LOG10(ABS(x))))` leaves 0.21, 0.26, 0.59, 0.29 and 0.1 unchanged (no floating-point
  bump) and turns 0.0625938 into 0.063, where `TRUNC` gives 0.062.
- `TINV(0.0455, 23.810742)`, `TINV(0.0455, 23)` and `TINV(0.0455, 23.999)` all return 2.1147294371,
  confirming the truncation.

## 7. Independent check of the golden tables — full results

Everything was computed in stdlib Python. The t-values come from a regularized-incomplete-beta
implementation and agree with Excel's TINV (to 1e-10 at df 23 and df 12 today, and to ≤ 5e-8 at df 3,
4, 5, 7 and 8 against Phase 42's cached values).

Largest |computed − golden| per column, using the prompt's CMC:

| Column | Tension | Compression | Tolerance |
|---|---|---|---|
| q | 4.2e-6 (2000 N) | 4.5e-6 (8000 N) | 1e-4 |
| b | 5.0e-6 (1000 N) | 5.3e-6 (500 N) | 1e-4 |
| a | 5.0e-5 (8000 N) | 5.0e-5 (8000 N) | 1e-4 |
| v | 4.6e-5 (500 N) | 4.6e-5 (500 N) | 1e-4 |
| u_rep | 4.7e-6 (1000 N) | 5.0e-6 (1250 N) | 1e-4 |
| u_res | 5.0e-6 (500 N) | 5.0e-6 (500 N) | 1e-4 |
| u_c | 4.7e-6 (1000 N) | 4.8e-6 (2000 N) | 1e-4 |
| v_eff | 3.3e-4 (500 N) | **2.3e-3 (500 N)** | 1e-3 |
| k | 4.9e-5 (500 N) | 4.6e-5 (1000 N) | 5e-4 |
| U | 5.0e-6 (1500 N) | 3.8e-6 (500 N) | 1e-4 |
| U′ | 3.7e-6 (1000 N) | 5.3e-6 (500 N) | 1e-4 |
| U_report | 10/10 match | 10/10 with the prompt's CMC; **0/10** with the master's compressive CMC | string |

The rest of the prompt's golden claims also check out:
- u_std = 0.020211059 for tension and 0.026408122 for compression, at every point.
- f0 = 0 in both directions.
- Every point in both directions is within class 0.5.
- Rounding U_report up instead of truncating changes no value in either direction, under either CMC.
- The 500 N tension anchor is 499.21565 N.

**Per-point standard test (Python):** switching the 3000 N tension row to
`CAL-FRC-003 (20 kN, Compressive 2-20 kN)` gives the following.
- **Changes:** q (0.13235 → −200.13514 %), b, v, u_cal, uB, u_rep, u_std, u_c, v_eff (8.4002 → 15.5440), k (2.3664 → 2.1812), U (0.06699 → 0.07202) and U′.
- **Unchanged:** uA, uC, and U_report, which stays 0.26 (the CMC floor).
- The standard force goes from 2994.904 to −2994.820 N.
- The other nine rows are bit-identical.
- The prompt's list of what must change is correct.

**t-table for every df the golden tables and the per-point test use**, TINV(0.0455, df):

| df | 3 | 4 | 5 | 6 | 7 | 8 | 10 |
|---|---|---|---|---|---|---|---|
| t | 3.3068299207 | 2.8693151697 | 2.6486542543 | 2.5165283481 | 2.4288090822 | 2.3664194997 | 2.2836816133 |

| df | 11 | 12 | 13 | 15 | 20 | 23 | 28 |
|---|---|---|---|---|---|---|---|
| t | 2.2548660037 | 2.2313513171 | 2.2118006973 | 2.1811656819 | 2.1330283619 | 2.1147294371 | 2.0933280201 |

## 8. Not done

- Tasks 2–6: no `scripts/build_force_workbook_v2.py`, no `Excel Master\force_workbook_v2.xlsx`, no
  Verify sheet, and no "OFFSET(" or A/B/C grep of a generated file, because none exists.
- Nothing was modified: `Master-Force.xlsb` (hash unchanged), `inject_lims_vba.py` (not read),
  `Example.xlsb`, `.gitignore`, `src/`, `functions/`, `firestore.rules` and all tests are untouched.

## 9. Decisions needed before 42A is re-issued

1. **Compressive CMC.** Choose 0.26 / 0.59 / 0.29 % (the master and the issued job) or
   0.26 / 0.21 / 0.26 % (the prompt), checked against the accreditation scope. Then correct the
   Config seed and the compression `U_report` golden column.
2. **Std_Force rounding.** Either (a) no rounding, with the golden v_eff replaced by the values in
   §4, or (b) `ROUND(…,5)` written into design §5.4 and Task 3, stating the unit it rounds in (5 dp of
   kN is 0.01 N).
3. **RangeMin for the two 2–20 kN standards.** Either 2000 N, stating that check 3 is expected to fire
   at 500–1500 N, or 400 N with the reason written down.
4. **Checks 4 and 5.** Seed the fixture (calibration date, Cal/Due dates, Temp, RH; §5 item 4 has the
   real values), or state that those checks are expected to read "missing".
5. **Recording rules.** Say whether F_i is the Nominal or the UUC_Reading, and how F_i0 is recorded.
6. **Paste Check.** Confirm the clipboard format: labels + values, or values only.
7. **Optional.** Replace the synthetic compression set with SCS-CAL-26039's real compression readings.
