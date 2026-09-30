# Phase 42 — Force workbook V2: generator, ISO-correct engine, per-point standards

## Model and effort

**Claude Opus 5 · Effort: Maximum**

Every failure mode in this phase is silent. A wrong exponent, a lookup that resolves to the
wrong column, a `√2` where `√3` belongs — none of them raise an error, they just print a
different number on a calibration certificate. The hard part is not writing openpyxl code;
it is getting eleven ISO 7500-1 formulas right at the same time as restructuring the data
model underneath them, and then proving both in the same workbook.

**Stop the session rather than working around any of these:**

- `Excel Master\Master-Force.xlsb` has changed since 2026-09-14, when every formula quoted
  below was read out of it — see Task 1.
- Any golden value in Task 5 disagrees with what the generated workbook computes. Report
  the disagreement with both numbers. Do **not** adjust the golden table to match the code.
- openpyxl cannot express something the design needs. Say which, and stop — do not
  substitute a different mechanism silently.

## Context for a fresh session

Governing standards: **ISO 7500-1:2018** (the calibration method) and **ISO/IEC 17025:2017**
(the system). The lab's own procedures LAB-QP-08 and LAB-QP-10 are **NOT binding on this
phase** — the owner decided on 2026-09-14 that the QPs will be rewritten afterwards to match
what is built, so build to the standards and ignore the QPs. Where the design document cites
a QP clause it is telling you what will have to change in the QP, not constraining you.

The ISO/IEC 17025:2017 clauses that do bind, and where each lands, are tabulated at the top
of the design document. The one that shapes this phase most is **7.11.2** — software
including spreadsheet formulas shall be validated as fit for use before it is put into
service. Excel itself is off-the-shelf and counts as validated; the formulas in Task 4 do
not, and Task 5 is their validation evidence.

Governing documents:

- `docs/FORCE_WORKBOOK_V2_DESIGN.md` — the approved design (Rev.01). Read it in full; this
  prompt implements §5 of it and does not repeat it.
- `CLAUDE.md` — hard rules, especially RULE 1 (never assert what you have not verified).
- `docs/PHASE_41_RESULT.md` if it exists — unrelated work, read only the branch/state lines.

Verified facts. These were read directly out of `Excel Master\Master-Force.xlsb`
(524,916 bytes, mtime 2026-07-22) on 2026-09-14, converted and compared cell-by-cell against
the job copy `Example.xlsb`. **Every defect formula listed in the design document is
byte-identical in the two files.** The only differences found: `Raw Data_1st Direction!K2`
holds a different standard (`CAL-FRC-001 (50 N, Compressive 1-10 N )` in the master — a data
value, not structure), and `Report_2 Directions` is `A1:P216` in the master against `A1:Z256`
in the job copy, because the job copy had been through the VBA padding macro. Nothing else
differs.

- 12 sheets, in this order: `Setup`, `Raw Data_1st Direction`, `Raw Data_2nd Direction`,
  `Relative Error_1st Direction`, `Relative Error_2nd Direction`, `Unc. Budget_1st Direction`,
  `Unc. Budget_2nd Direction`, `Report_1 Direction`, `Report_2 Directions`, `Verify` (empty),
  `LCDB`, `Signs` (empty). "1st/2nd Direction" means **Tension / Compression**.
- `LCDB` is Excel table `Table1` at `A1:U18`, 17 data rows. Headers in order:
  `No.` `EQUIPMENTS` `Name` `Range` `Cal. Date` `Due Date` `Traceability` `Equipment Code`
  `Manufacturer/Model` `Accessories` `Serial Number` `u_cal (%)` `A (%)` `B (%)` `C (%)`
  `Resolution` `Convert D-F Degree 1` `Convert D-F Degree 2` `Convert D-F Degree 3`
  `Input Unit` `Output Unit`.
  Every lookup in the workbook is
  `INDEX(OFFSET(Table1,1,<n>,ROWS(Table1)-1,1),MATCH($K$2,OFFSET(Table1,1,1,...),0))` —
  positional offsets, keyed on the free-text string in LCDB column B (`EQUIPMENTS`).
- `Setup` key labels in `A1:A32`, values pasted from LIMS into column B:
  `Job Information` / `Job ID` / `Title` / `Status` / `Staff` / `Contact` / `Received` /
  `Appointment` / `Completed` / (blank) / `Customer Information` / `Company / Organization` /
  `Customer Code` / `Address` / `Contact Person` / `Phone` / `Email` / (blank) / `Equipment` /
  `Name` / `Manufacturer` / `Model` / `Serial Number` / `Calibration Point` /
  `Calibration Date` / `Resolution` / `Unit` / `Calibration Methods` / `Accessories` /
  `Location` / `Remark` / `Certificate Number`.
  **These labels and their order are what the LIMS Copy button writes against. Reproduce
  them exactly.**
- Raw data grid is rows 21–41, 20 usable points; runs are columns
  (B/C/D = run 1, E/F/G = run 2, H/I/J = run 3, K/L/M = decreasing).
- The only VBA is `RowsOffset.bas` → `HideAndPadToPreventShifting`, wired to buttons on both
  Report sheets, hard-coded to report rows 71/118/148/195.
- `Excel Master\` already contains `inject_lims_vba.py` — the established route for
  producing this workbook programmatically.

The exact master formulas behind each defect, for use in Task 1:

```
A1  Raw Data_1st Direction!D22
    =IF(C22="","",ROUND(((($O$12*C22)+($O$13*C22^2)+($O$14*C22))/$O$15),5))
A2  Raw Data_1st Direction!O15
    =IF(AND($F$6="N",$K$8="N"),1,IF(AND($F$6="kN",$K$8="kN"),1,
     IF(AND($F$6="N",$K$8="kN"),10^-3,IF(AND($F$6="kN",$K$8="N"),10^-3,""))))
A3  Relative Error_1st Direction!K16   =IF(J16="","",MAX(G16)-MIN(I16))
A4  Unc. Budget_1st Direction!D15      =IF($A15="","",'Relative Error_1st Direction'!L16)
    Unc. Budget_1st Direction!E15      =IF($A15="","",'Relative Error_1st Direction'!$L$15)
A5  Unc. Budget_1st Direction!C15      =IF($A15="","",B15/SQRT(2))
A6  Relative Error_1st Direction!L16
    =IFERROR(IF(K16="","",(MAX($B$15:$E$15)/$A16)*100),0)
A7  Relative Error_1st Direction!M16
    =IFERROR(IF(OR(E16="",E16="-"),IF(E16="-","-",""),((D16-E16)/F16)*100),0)
A9  Raw Data_1st Direction!H7          =LEN($F$7)-FIND(".",$F$7&".")
```

The problem this phase exists to fix: the workbook is structurally frozen (one standard per
sheet, 20 points, 3+1 runs, a second direction implemented by copying three whole sheets)
**and** twelve of its formulas disagree with ISO 7500-1:2018. The owner has approved fixing
both at once. Defects are listed in `docs/FORCE_WORKBOOK_V2_DESIGN.md` §2 as A1–A9 and
B1–B3; the impact on already-issued certificates is quantified in §3 and is **out of scope
here**.

## Prompt

```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/FORCE_WORKBOOK_V2_DESIGN.md — the approved design (Rev.01); the ISO/IEC 17025
    clause table at the top, §2 (defects), §4 (principles), §5 (target structure),
    §5.7 (what the Verify sheet must be). This prompt implements it, not restates it.
  - docs/PHASE_42_PROMPT_FORCE_WORKBOOK_V2.md — this file
  - Excel Master\inject_lims_vba.py — existing generator conventions to follow
  Do NOT read the LIMS application source. No src/ file is in scope this phase.
  Do NOT read LAB-QP-08 or LAB-QP-10 — they are explicitly not binding on this phase.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: report what you find; do not switch branches.
Also report: python --version, and whether openpyxl is importable and at what version.

## Task 1 — GATE: confirm the master file still matches this prompt
Nothing else starts until this passes. This is now a short check, not a survey — the
master was read cell-by-cell on 2026-09-14 and the results are in "Verified facts" above.
Do NOT re-survey the workbook; confirm these and move on.

Open Excel Master\Master-Force.xlsb READ-ONLY and report:
  a) file size and last-modified time (expected 524,916 bytes, 2026-07-22)
  b) the 12 sheet names in order
  c) the literal formula text of the nine cells listed in the fenced block above,
     each stated as MATCH or DIFFERS against the text given there
  d) the Setup key labels in A1:A32, as MATCH or DIFFERS against the list above
  e) the LCDB header row, as MATCH or DIFFERS

Any DIFFERS, or a file size/mtime that is not the expected one: STOP, report it, change
nothing. It means the owner has edited the master since it was read, and the design and
the golden values in Task 5 may both be built on a file that no longer exists.

## Task 2 — Generator skeleton, Config, Setup, Std Info
Create Excel Master\build_force_workbook_v2.py. It generates a complete .xlsm from
scratch (openpyxl cannot write .xlsb; the owner saves-as if he wants .xlsb). No cell
is ever written by hand — the script is the single source of truth, so the workbook is
reproducible and diffable — which is what "validated as fit for use" (ISO/IEC 17025
clause 7.11.2) actually needs, and what a hand-built workbook can never give.

Build these three sheets per design §5.1–5.3:
  - Config: tables ClassLimits, LowerLimit, CMC, UnitConv, Coverage. Every constant that
    is currently buried in a formula lives here as data.
  - Setup: keep the existing key/value shape and key labels EXACTLY as Task 1 reported
    them, so the LIMS Copy button keeps working unchanged. Add the job-parameter block
    (direction list, run count, decreasing run yes/no, target class, F_N), the
    Paste Check cell, and the Std Info Rev stamp.
  - Std Info: Excel table named StdInfo with the 25 columns named in design §5.2.
    Direction, Manufacturer, Model and CertNo are real columns — no string parsing
    anywhere in the workbook.

Rule that binds every later task: all cross-sheet lookups use structured references
(XLOOKUP over StdInfo[...]) or named ranges. OFFSET(...,<integer>) must not appear
anywhere in the generated workbook.

## Task 3 — Raw: the recording table
Per design §5.4. One Excel table named RawData, one row per (Direction, Point, Run).
Columns exactly as listed in §5.4.

Std_Force is computed per row as A*R + B*R^2 + C*R^3 with A, B, C looked up from THAT
ROW's StdCode, then converted through the UnitConv table. This is defect A1 and A2 fixed
together, and it is what makes per-point standard selection work at all.

Implement the six validation checks in §5.4 as visible flag columns or conditional
formatting — not as comments, and not as anything a technician can ignore without seeing
it. Check 1 (all runs at one point share one StdCode) is the one the owner specifically
asked for.

Decimal places must be derived in a way that survives an integer resolution (e.g. 1) and
a resolution written in scientific notation (e.g. 1E-05). Defect A9.

## Task 4 — RelErr and UncBudget
Per design §5.5. One row per (Direction, Point), aggregated from RawData with
AVERAGEIFS/MAXIFS/MINIFS so that changing the run count needs no formula edit.

Fix, and cite the ISO formula number in a comment beside each:
  A3  b = MAX(q1..qn) - MIN(q1..qn)                              Formula (14)
  A4  u_res = SQRT((a_F/(2*SQRT(3)))^2 + (a_Z/(2*SQRT(3)))^2)
      where a_F = a_Z = r/F_i*100 for that point                 Formula (C.3)
  A5  u_rep = s(q1..qn)/SQRT(n)                                  C.2.2
  A6  f0 = F_i0/F_N*100, ONE value per (Direction, series) —
      a separate block, not a per-point column                   Formula (5)
  A7  v = (F' - F)/F*100, F being the increasing reference
      force of the reversed run                                  Formula (8)
  A8  U' = k*SQRT(2)*u_c                                         C.2.6
Also add the §6.5.3 crossover check block and the ISO §7 20%-100% coverage check.

Excel's TINV truncates its degrees-of-freedom argument to an integer. The workbook must
therefore be built so k is computed from the truncated v_eff, and the Task 5 golden
values were produced that way. Do not "fix" this — it is Excel's behaviour, and the
golden table depends on it.

U_report = MAX(U, CMC) rounded UP to 2 significant figures. The old workbook truncated
downward; the owner approved rounding up. Report the difference this makes on the Task 5
dataset.

## Task 5 — Verify sheet, and the acceptance proof
Per design §5.7. This sheet IS the ISO/IEC 17025 clause 7.11.2 validation evidence for
the formulas built in Tasks 3 and 4, and it travels with the file. Four parts:

  1. The locked reference dataset below.
  2. A CALCULATION TRACE. For every computed quantity, three things side by side:
       - the symbolic formula, as text          e.g.  b = q_max - q_min
       - the same formula with values substituted     0.15712 - 0.09706
       - the result                                   0.06006
     plus, for each input, which cell it came from. Build the substituted expression
     with Excel string concatenation from the SAME cells the real formula reads, so the
     trace cannot drift away from the calculation it documents. Do this for at least:
     Std_Force, q_i, q, b, v, a, f0, u_rep, u_res, u_std, u_c, v_eff, k, U, U_report.
     This is the same evidence shape ADR-018 settled on for the app, so the workbook and
     the app are validated the same way.
  3. Expected values beside computed values, with the largest deviation shown, and a
     single PASS/FAIL cell at the very top of the sheet.
  4. A formula-fingerprint block storing the formula text of one representative cell per
     calculation, so a later edit made without re-validating is detectable (clause 7.5.2).

Do NOT build the old screenshot-comparison workflow. It is not required and it proves
less than the trace does.

Seed it with the SCS-CAL-26039 tension dataset below. Reference standard for every point:
CAL-FRC-003 (20 kN, Tensile 2-20 kN) — A = -9.9843932910607, B = -0.001669966521687,
C = -0.001309719196996, u_cal = 0.0115, uA = 0.00577, uB = 0.01328, uC = 0.00816,
input mV/V, output kN. UUC unit N, resolution 0.1 N, F_N = 8000 N, target class 0.5.
CMC tensile: <=100 N -> 0.26 %, <=2000 N -> 0.21 %, <=247000 N -> 0.26 %.

Raw signals (mV/V) — point, run1, run2, run3, decreasing:
      0,  0,        0,        0,        0
    500, -0.05,    -0.05002, -0.05003, -0.05015
    750, -0.07499, -0.07504, -0.07506, -0.07547
   1000, -0.09998, -0.10005, -0.10009, -0.10003
   1250, -0.12498, -0.12507, -0.12511, -0.12501
   1500, -0.14999, -0.15008, -0.15012, -0.14996
   2000, -0.19997, -0.20009, -0.20014, -0.20008
   3000, -0.29997, -0.30011, -0.30017, -0.29998
   4000, -0.39998, -0.40014, -0.40022, -0.39997
   6000, -0.60001, -0.60023, -0.60036, -0.60024
   8000, -0.80008, -0.80032, -0.80052, (not measured)

Expected results. These were computed by the planner from the signals above, in Python,
independently of any Excel formula. Treat them as a claim to be tested, not as truth:
if the workbook disagrees, report BOTH numbers and stop. Tolerance 1e-4 on q, b, v, a
and on the uncertainty columns; U_report must match as a string.

   pt |    q %   |    b %   |   a %  |    v %   |  u_rep  |  u_res  |   u_c   | v_eff |   k   |   U %   | U_rep
  500 | 0.12375  | 0.06006  | 0.0200 |  0.2399  | 0.01766 | 0.00816 | 0.02805 | 12.74 | 2.231 | 0.06259 | 0.21
  750 | 0.11746  | 0.09342  | 0.0133 |  0.5462  | 0.02778 | 0.00544 | 0.03478 |  4.91 | 2.869 | 0.09981 | 0.21
 1000 | 0.11783  | 0.11009  | 0.0100 | -0.0599  | 0.03217 | 0.00408 | 0.03821 |  3.98 | 3.307 | 0.12637 | 0.21
 1250 | 0.11550  | 0.10409  | 0.0080 | -0.0799  | 0.03078 | 0.00327 | 0.03697 |  4.16 | 2.869 | 0.10607 | 0.21
 1500 | 0.11627  | 0.08674  | 0.0067 | -0.1066  | 0.02565 | 0.00272 | 0.03277 |  5.33 | 2.649 | 0.08680 | 0.21
 2000 | 0.12577  | 0.08509  | 0.0050 | -0.0300  | 0.02525 | 0.00204 | 0.03241 |  5.43 | 2.649 | 0.08583 | 0.21
 3000 | 0.13235  | 0.06674  | 0.0033 | -0.0633  | 0.01977 | 0.00136 | 0.02831 |  8.40 | 2.366 | 0.06699 | 0.26
 4000 | 0.13255  | 0.06006  | 0.0025 | -0.0625  | 0.01766 | 0.00102 | 0.02686 | 10.70 | 2.284 | 0.06133 | 0.26
 6000 | 0.12826  | 0.05839  | 0.0017 | -0.0200  | 0.01704 | 0.00068 | 0.02645 | 11.60 | 2.255 | 0.05963 | 0.26
 8000 | 0.12293  | 0.05505  | 0.0013 |    -     | 0.01591 | 0.00051 | 0.02573 | 13.67 | 2.212 | 0.05691 | 0.26

Standard force at 500 N must be 499.21565 N (the old workbook gives 499.28098 — that
difference IS defect A1, and seeing the old number means the cube is still missing).
u_std = 0.020211 for every row. f0 = 0 for this dataset. Every point passes class 0.5.

Then run a SECOND check in the same sheet: change the StdCode of the 3000 N point only,
to CAL-FRC-003 (20 kN, Compressive 2-20 kN), and confirm that the q, u_cal, A, B and C
of that point alone change while every other row is untouched. This is the acceptance
test for per-point standard selection.

You cannot evaluate Excel formulas from Python. Produce the expected column by an
independent Python computation inside the build script's test, AND write the workbook so
the owner can open it and read the PASS cell. Report both results separately.

## Task 6 — Report
Write docs/PHASE_42_RESULT.md containing:
  - the Task 1 gate output: file size/mtime, and the MATCH/DIFFERS lines for (b) to (e)
  - the generated file's path and size, and the exact command that regenerates it
  - the Task 5 comparison table: expected vs computed, per column, with the largest
    absolute deviation stated
  - the result of the per-point standard-change check
  - the U_report difference caused by rounding up instead of truncating
  - a grep result proving the string "OFFSET(" appears nowhere in the generated workbook
  - the list of quantities the Calculation Trace covers, and any it could not cover
  - anything in this prompt that turned out to be wrong

## Constraints
  - Touch ONLY: Excel Master\build_force_workbook_v2.py (new),
    Excel Master\force_workbook_v2.xlsm (generated output), docs/PHASE_42_RESULT.md (new).
    Anything else, stop and ask.
  - Do NOT modify Excel Master\Master-Force.xlsb or Excel Master\inject_lims_vba.py.
  - Do NOT touch src/, functions/, firestore.rules, or any test. The LIMS app is
    deliberately left disagreeing with this workbook until a later phase.
  - Do NOT add dependencies beyond openpyxl. If a calculation needs scipy in the test,
    compute the t-value from a small table of the needed degrees of freedom instead.
  - Do NOT build the Report sheet. Create it empty. Protection zones, named-range
    packaging and print setup are Phase 42A, not this phase.
  - Do NOT carry the HideAndPadToPreventShifting macro into the new file.
  - OFFSET() must not appear in any generated formula.
  - Do NOT change the Setup key labels or their order — the LIMS Copy button depends on
    them and is not being changed.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when

The owner can open `Excel Master\force_workbook_v2.xlsm`, look at the `Verify` sheet, and
see a single **PASS** cell — with the SCS-CAL-26039 tension dataset already in it, every
expected value sitting beside the computed one, and beside each one the formula that
produced it written out both symbolically and with the actual numbers substituted. He can
check any value himself without opening a single cell's formula bar, and hand the same
sheet to an assessor as the clause 7.11.2 evidence. Changing the standard on the 3000 N row
changes that row's numbers and no other row's.
