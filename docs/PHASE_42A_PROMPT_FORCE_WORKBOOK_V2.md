# Phase 42A — Force workbook V2: generator, ISO-correct engine, per-point standards

**Rev.02 (2026-09-15).** Rev.01 passed its Task 1 gate and then stopped on two wrong facts of
mine: the compression CMC, and a rounding step baked into the golden table but absent from the
prompt. Both are corrected below. `docs/PHASE_42A_RESULT.md` is that run's report — read it.
Packaging (protection zones, named ranges, print setup, the `Report` sheet, integer-resolution
fixture) is **Phase 42B**.

## Model and effort

**Claude Opus 5 · Effort: Maximum**

Every failure mode here is silent. Two attempts have now been stopped by their own gates, on
four planner errors between them — a formula text read from a converted copy, a VBA inventory
taken from the wrong file, a column-name collision that would have computed force from
uncertainty percentages, and a CMC column applied to the wrong direction. None would have
raised an error; all four would have printed wrong numbers on calibration certificates.

**Stop the session rather than working around any of these:**

- The Task 1 re-check fails — `Master-Force.xlsb` has changed since 2026-09-14.
- Any golden value disagrees with what the generated workbook computes. Report both numbers.
  Do **not** adjust the golden table.
- openpyxl cannot express something the design needs. Rev.01's feasibility probe found no
  blocker, so treat this as unlikely — but say which, and stop, rather than substituting.

## Provenance of the facts below

Rev.01's gate showed that **how** a fact was obtained predicts whether it holds. Every fact
block here carries one of these marks. Weight your scepticism accordingly.

| Mark | Meaning | Track record |
|---|---|---|
| **[EXCEL]** | read through Excel COM from the master, 2026-09-14/15 | 100 % held |
| **[CACHED]** | a cached value read out of `Example.xlsb` | held |
| **[PYTHON]** | computed by the planner in Python from [EXCEL]/[CACHED] inputs | held where inputs were right |
| **[DERIVED]** | the planner's reading or judgement, not a direct read | **all four errors so far** |

## Context for a fresh session

Governing standards: **ISO 7500-1:2018** (method) and **ISO/IEC 17025:2017** (system). The
lab's QPs are **not binding** — the owner decided on 2026-09-14 they will be rewritten to match
what is built. Clause **7.11.2** shapes this phase: spreadsheet formulas must be validated as
fit for use before service. Task 5 is that validation evidence.

Governing documents:

- `docs/FORCE_WORKBOOK_V2_DESIGN.md` **Rev.04** — the approved design.
- `docs/PHASE_42_RESULT.md` and `docs/PHASE_42A_RESULT.md` — the two gate reports.
- `CLAUDE.md` — hard rules, especially RULE 1.

Do NOT read the LIMS application source, LAB-QP-08 or LAB-QP-10, or `inject_lims_vba.py`.

### Verified facts — **[EXCEL]** unless marked otherwise

`Excel Master\Master-Force.xlsb`: **524,916 bytes, modified 2026-07-24 16:09:14**, SHA-256
`F4602F46B9B56F3257B88AF43F14A9BB78D8AA66C707F1B407E962499DE88EBA`.

- 12 sheets in order: `Setup`, `Raw Data_1st Direction`, `Raw Data_2nd Direction`,
  `Relative Error_1st Direction`, `Relative Error_2nd Direction`, `Unc. Budget_1st Direction`,
  `Unc. Budget_2nd Direction`, `Report_1 Direction`, `Report_2 Directions`, `Verify`, `LCDB`,
  `Signs`. `Verify`, `LCDB` and `Signs` are hidden; `Signs` holds a picture.
  "1st/2nd Direction" means **Tension / Compression**.
- `LCDB` = table `Table1` at `$A$1:$U$18`, 17 data rows. Headers: `No.` `EQUIPMENTS` `Name`
  `Range` `Cal. Date` `Due Date` `Traceability` `Equipment Code` `Manufacturer/Model`
  `Accessories` `Serial Number` `u_cal (%)` `A (%)` `B (%)` `C (%)` `Resolution`
  `Convert D-F Degree 1` `Convert D-F Degree 2` `Convert D-F Degree 3` `Input Unit`
  `Output Unit`. The four uncertainty headers carry a line break before `(%)`.
- Lookups are **by column name**: `INDEX(Table1[<column>],MATCH($K$2,Table1[EQUIPMENTS],0))`.
  `Table1[` 354 times, `OFFSET(Table1` zero times.
- `Setup` key column A, value column B, rows 2–32; `Print_Area` `$A$1:$B$32`. Labels: A1
  `Job Information` (section title), then `Job ID` `Title` `Status` `Staff` `Contact`
  `Received` `Appointment` `Completed` / blank / `Customer Information` (title)
  `Company / Organization` `Customer Code` `Address` `Contact Person` `Phone` `Email` / blank /
  `Equipment` (title) `Name` `Manufacturer` `Model` `Serial Number` `Calibration Point`
  `Calibration Date` `Resolution` `Unit` `Calibration Methods` `Accessories` `Location`
  `Remark` `Certificate Number`. **Reproduce these exactly — the LIMS Copy button writes
  against them.** E1:J9 holds the paste instructions.
- Raw grid: row 19 headers, row 20 units, row 21 the zero point, rows 22–41 the 20 points.
  Run 1 = B/C/D (UUC / STD-Signal / STD-Force), run 2 = E/F/G, run 3 = H/I/J, decreasing = K/L/M.
- VBA: `RowsOffset` and `LIMSConnect` plus two UserForms and two Setup buttons. **Nobody uses
  them** (owner, 2026-09-15) — every technician uses Copy + Ctrl+V. V2 carries no VBA.
- **CMC block** `Unc. Budget_1st/2nd Direction!R4:U8` — **this is where Rev.01 was wrong**:

  | Direction | ≤ 100 N | ≤ 2000 N | ≤ 247 000 N |
  |---|---|---|---|
  | **Compressive** (`R5:S8`) | 0.26 | **0.59** | **0.29** |
  | **Tensile** (`T5:U8`) | 0.26 | 0.21 | 0.26 |

  Tier rule from the master's own formula: `<=100` → tier 1; `>100 and <=2000` → tier 2;
  `>2000 and <=247000` → tier 3. **[CACHED]** SCS-CAL-26039's compression sheet reports
  `Report U` 0.59 at 500–2000 N and 0.29 at 3000–8000 N; the tension sheet 0.21 / 0.26.

Literal master formulas behind each defect:

```
A1  Raw Data_1st Direction!D22
    =IF(C22="","",ROUND(((($O$12*C22)+($O$13*C22^2)+($O$14*C22))/$O$15),5))
    with O12 = =INDEX(Table1[Convert D-F Degree 1],MATCH($K$2,Table1[EQUIPMENTS],0))
         (O13 -> Degree 2, O14 -> Degree 3, same form)
A2  Raw Data_1st Direction!O15
    =IF(AND($F$6="N",$K$8="N"),1,IF(AND($F$6="kN",$K$8="kN"),1,
     IF(AND($F$6="N",$K$8="kN"),10^-3,IF(AND($F$6="kN",$K$8="N"),10^-3,""))))
A3  Relative Error_1st Direction!K16   =IF(J16="","",MAX(G16)-MIN(I16))
A4  Unc. Budget_1st Direction!D15      =IF($A15="","",'Relative Error_1st Direction'!L16)
    Unc. Budget_1st Direction!E15      =IF($A15="","",'Relative Error_1st Direction'!$L$15)
A5  Unc. Budget_1st Direction!C15      =IF($A15="","",B15/SQRT(2))
A9  Raw Data_1st Direction!H7          =LEN($F$7)-FIND(".",$F$7&".")
```

### Owner decisions, 2026-09-15

1. **The low points used the wrong standard because the old file could not do better.**
   SCS-CAL-26039 used the 2–20 kN standard down to 500 N even though LCDB holds a 0.4–2 kN
   calibration of the same transducer, because one standard per sheet was the only option.
   That is the limitation this phase removes. The fixture keeps the real assignment and
   **check 3 is expected to fire at 500–1500 N** — that is the demonstration, not a bug.
2. **f0 recording is redesigned from scratch.** "ตอนนี้ใช้เป็น 0 … คุณสามารถ Design การกรอก
   ข้อมูลแบบใหม่ได้โดยไม่ต้องอ้างอิงของเดิม เอาให้เป็นมาตรฐานที่ควรจะเป็น" — see Task 3.
3. **The 7.10 retrospective review runs on V2**, after this file is finished, by feeding old
   jobs through it. V2 must therefore be practical to load a historical job into.

## Prompt

```
Read first:
  - CLAUDE.md — RULE 1 above all
  - docs/FORCE_WORKBOOK_V2_DESIGN.md Rev.04
  - docs/PHASE_42A_RESULT.md — §5 and §6 answer several questions this prompt relies on
  - docs/PHASE_42A_PROMPT_FORCE_WORKBOOK_V2.md — this file (Rev.02)
  Do NOT read src/, LAB-QP-08, LAB-QP-10 or inject_lims_vba.py.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the
project). Report python --version and the openpyxl version. Do not switch branches.
Both earlier runs found feature/trace-ui with 15 modified src/ files uncommitted; if that
is still the state, leave it exactly as found.

## Task 1 — GATE: confirm the master has not changed
A re-check, not a survey. Do NOT read the workbook beyond these items.
  a) SHA-256, size, modified time against the values above
  b) the literal text of the seven cells in the fenced block, each MATCH or DIFFERS
  c) Table1 still $A$1:$U$18 with those 21 headers
  d) the CMC block R4:U8 on Unc. Budget_1st Direction, as MATCH or DIFFERS against the
     table above — this is the fact Rev.01 got wrong, so confirm it directly

Any DIFFERS: STOP, report, change nothing.

## Task 2 — Generator skeleton, Config, Setup, Std Info
Create scripts/build_force_workbook_v2.py — NOT in Excel Master/, which is ignored at
.gitignore:60; a generator outside version control cannot supply the change history clause
7.11.2 validation depends on. Output goes to Excel Master\force_workbook_v2.xlsx.

Output format is .xlsx. V2 carries no VBA.

Build three sheets per design §5.1-5.3:
  - Config: ClassLimits, LowerLimit, CMC, UnitConv, Coverage. CMC is a THREE-column table
    (direction, upper bound, value) seeded from the block above — not one column reused for
    both directions. Every constant that is currently buried in a formula lives here.
  - Setup: the existing key/value shape and the key labels EXACTLY as listed above. Add the
    job-parameter block (direction list, run count, decreasing run yes/no, target class,
    F_N), the Paste Check cell, and the Std Info Rev stamp. No buttons, no VBA.
    Paste Check: validate the SHAPE OF THE VALUES, not the labels — B2 non-empty, B25 a
    date, B26 numeric > 0, B27 one of the units in UnitConv. The clipboard format LIMS
    emits is unverified and the LIMS source is out of scope, so do not assume it carries
    labels.
  - Std Info: Excel table StdInfo with the 25 columns in design §5.2.

NAMING RULE, binding everywhere:
    Deg1, Deg2, Deg3   = polynomial coefficients (LCDB "Convert D-F Degree 1/2/3")
    u_cal, uA, uB, uC  = uncertainty components in % (LCDB "u_cal (%)", "A (%)", …)
A, B and C must not name a polynomial coefficient anywhere — not in a formula, a column
header, a variable or a comment.

All cross-sheet lookups use structured references or named ranges. OFFSET() must not appear
in any generated formula.

## Task 3 — Raw: the recording table
Per design §5.4. One Excel table RawData, one row per (Direction, Point, Run).

Std_Force per row = Deg1*R + Deg2*R^2 + Deg3*R^3 with Deg1/Deg2/Deg3 from THAT ROW's
StdCode, converted through UnitConv. **Compute at full precision — do NOT round Std_Force.**
The old workbook's ROUND(...,5) rounds in whatever unit the UUC reads in, so its physical
size changes with the unit; display precision is a number format, not a formula. Rev.01's
golden table was silently computed WITH that rounding; the table below is not.

F_i is the **UUC_Reading**, not Nominal. ISO Table 1 defines F_i as the force indicated by
the machine. Under ISO 6.4.4 method (a) the two coincide, which is why this job's readings
equal its nominals; under method (b) they do not. Compute q from UUC_Reading and raise a
flag when UUC_Reading <> Nominal, so a method-(b) job is visible rather than silent.

ZERO / RESIDUAL ROWS — new, per the owner's decision 2. ISO 6.4.5 requires the indicator to
be zeroed before each series and the zero reading to be taken about 30 s AFTER the force is
completely removed. The old grid's single zero row was taken BEFORE loading, which is why
f0 has always been 0. Give Run these values:
    1, 2, 3, ...   increasing series
    D              the decreasing series
    Z1, Z2, Z3 ... the residual indication after series 1, 2, 3
A Z row carries Nominal = 0 and UUC_Reading = the residual indication; Std_Signal is left
empty. f0 is then computed per series in Task 4. Record what 30 s means in a note on the
sheet so the technician knows the rule.

Implement the six validation checks in §5.4 as visible flag columns or conditional
formatting. Seed StdInfo RangeMin = 2000 and RangeMax = 20000 for both standards below —
that is their true calibrated sub-range. Check 3 will therefore fire on the 500, 750, 1000,
1250 and 1500 N rows in both directions. That is EXPECTED and is part of the acceptance:
record the expected flag states in Verify.

Decimal places (defect A9): use
    SUMPRODUCT(--(ROUND(--r,{0,1,2,3,4,5,6,7,8,9,10})<>--r))
Rev.01's probe showed this is correct for 0.1, 1, 1E-05 as a number, "1E-05" as text and
0.25, where the old LEN/FIND form returns -1 for two of them and MAX(0,-INT(LOG10)) is
wrong for 0.25. Report the values it gives for all five.

## Task 4 — RelErr and UncBudget
Per design §5.5. One row per (Direction, Point), aggregated from RawData with
AVERAGEIFS/MAXIFS/MINIFS so changing the run count needs no formula edit.

Fix, citing the ISO formula number beside each:
  A3  b = MAX(q1..qn) - MIN(q1..qn)                              Formula (14)
  A4  u_res = SQRT((a_F/(2*SQRT(3)))^2 + (a_Z/(2*SQRT(3)))^2),
      a_F = a_Z = r/F_i*100 for that point                       Formula (C.3)
  A5  u_rep = s(q1..qn)/SQRT(n)                                  C.2.2
  A6  f0 = F_i0/F_N*100, ONE value per (Direction, series), from
      that series' Z row — a separate block, not a per-point
      column. Classify on the worst series.                      Formula (5)
  A7  v = (F' - F)/F*100, F the increasing reference force of
      the reversed run                                           Formula (8)
  A8  U' = k*SQRT(2)*u_c                                         C.2.6
Plus the §6.5.3 crossover check and the §7 20%-100% coverage check.

u_std = SQRT(u_cal^2 + uA^2 + uB^2 + uC^2)   Formula (C.4). Not Deg1/2/3.

k = TINV(0.0455, v_eff). Excel truncates the df argument to an integer and the golden k
values were computed that way — do not "fix" it. GUARD: when the runs agree exactly,
s = 0, u_rep = 0 and v_eff divides by zero. In that case set k = 2 (the value ISO C.2.5
recommends) and flag the row. The compression fixture comes close — v_eff reaches 1.17e6
at 6000 N — so this path is real, not theoretical.

U_report = MAX(U, CMC) rounded UP to 2 significant figures, CMC taken from the Config table
BY DIRECTION. Rev.01's probe confirmed ROUNDUP(x, 1-INT(LOG10(ABS(x)))) leaves 0.21, 0.26,
0.59, 0.29 unchanged with no floating-point bump.

## Task 5 — Verify sheet, and the acceptance proof
Per design §5.7. This sheet IS the clause 7.11.2 evidence.

WHERE IT LIVES: the reference dataset lives in the MASTER TEMPLATE's RawData and PASS/FAIL
is computed live there. A job copy carries only a read-only stamp block, pasted as values.
Build the master template here; generate the stamp block as a labelled empty placeholder.

Four parts:
  1. The reference dataset below, seeded into RawData, with the expected check-3 flags.
  2. A CALCULATION TRACE: for every computed quantity, the symbolic formula as text, the
     same formula with values substituted, and the result, plus each input's source cell.
     Build the substituted expression from the SAME cells the real formula reads. Cover at
     least Std_Force, q_i, q, b, v, a, f0, u_rep, u_res, u_std, u_c, v_eff, k, U, U',
     U_report.
  3. Expected beside computed, largest deviation shown, one PASS/FAIL cell at the top.
  4. A formula-fingerprint block. Rev.01's probe found Excel REWRITES formula text on open
     (_xlfn. disappears, [[#This Row],[X]] becomes [@X]), so the fingerprint must store
     Excel's rendering, not the generator's text. Note how you obtained it.

### Reference dataset — real measurements from job SCS-CAL-26039  **[CACHED]**

UUC unit N, resolution 0.1 N, F_N = 8000 N, target class 0.5, calibrated 2026-09-10.
Both standards: CAL-FRC-003, calibrated 2024-12-16, due 2026-12-16, traceable to NIMT,
RangeMin 2000, RangeMax 20000, in mV/V, out kN. No CertNo exists — leave it blank and let
check 4 report it missing.

TENSION — "CAL-FRC-003 (20 kN, Tensile 2-20 kN)"
  Deg1 -9.9843932910607  Deg2 -0.001669966521687  Deg3 -0.001309719196996
  u_cal 0.0115  uA 0.00577  uB 0.01328  uC 0.00816
  Temp per run 26.1 / 25.9 / 25.9 °C   RH 62.9 / 63.7 / 63.7 %
  Signals (mV/V) — point, run1, run2, run3, decreasing:
    500 -0.05     -0.05002 -0.05003 -0.05015      3000 -0.29997 -0.30011 -0.30017 -0.29998
    750 -0.07499  -0.07504 -0.07506 -0.07547      4000 -0.39998 -0.40014 -0.40022 -0.39997
   1000 -0.09998  -0.10005 -0.10009 -0.10003      6000 -0.60001 -0.60023 -0.60036 -0.60024
   1250 -0.12498  -0.12507 -0.12511 -0.12501      8000 -0.80008 -0.80032 -0.80052 (none)
   1500 -0.14999  -0.15008 -0.15012 -0.14996
   2000 -0.19997  -0.20009 -0.20014 -0.20008

COMPRESSION — "CAL-FRC-003 (20 kN, Compressive 2-20 kN)"
  Deg1 9.9831413318964  Deg2 -0.001677071724521  Deg3 0.000969943469159
  u_cal 0.016   uA 0.00577  uB 0.01848  uC 0.00816
  Temp per run 25.8 / 25.9 / 25.9 °C   RH 62.6 / 64.0 / 64.0 %
  Signals (mV/V):
    500 0.05035 0.0503   0.05033 0.05026          3000 0.30164 0.30162 0.30161 0.3015
    750 0.07546 0.07545  0.07551 0.0755           4000 0.40205 0.40201 0.402   0.40181
   1000 0.10063 0.10065  0.10064 0.10055          6000 0.60279 0.60277 0.60278 0.60262
   1250 0.12568 0.12579  0.12579 0.1257           8000 0.80353 0.80338 0.80349 0.80349
   1500 0.15092 0.15091  0.15091 0.15085
   2000 0.20118 0.20116  0.20114 0.20129

UUC_Reading equals Nominal on every row, as recorded.

Z ROWS — SYNTHETIC, and the Verify sheet must say so on its face. The job recorded no
post-unload residual, so f0 cannot be exercised from real data. Seed, for BOTH directions:
    Z1 UUC_Reading = 0.1 N     Z2 = 0.0 N     Z3 = 0.2 N
Expected f0 per series = 0.00125 %, 0 %, 0.0025 %; worst 0.0025 %, well inside the class-0.5
limit of 0.05 %. Without these the f0 formula is never exercised and Verify proves nothing
about it.

### Expected values  **[PYTHON]**

Computed by the planner in Python from the signals above, with NO rounding of Std_Force.
Treat them as a claim to be tested. If the workbook disagrees, report BOTH numbers and stop.

Tolerances: 1e-4 on q, b, a, v, u_rep, u_res, u_c, U, U'. For v_eff compare **INT(v_eff)
exactly** and report the raw value without gating on it — an absolute tolerance is
meaningless when v_eff ranges from 4 to 1.17e6, and it was such a tolerance that stopped
Rev.01. k to 1e-4. U_report as an exact string.

TENSION   u_std = 0.020211059
   pt |    q %   |   b %   |  a %   |   v %   |  u_rep  |  u_res  |   u_c   |    v_eff    |   k    |   U %   |  U' %   | U_rep
  500 |  0.12375 | 0.06006 | 0.0200 |  0.2399 | 0.01766 | 0.00816 | 0.02805 |     12.7437 | 2.2314 | 0.06259 | 0.08852 | 0.21
  750 |  0.11746 | 0.09342 | 0.0133 |  0.5462 | 0.02778 | 0.00544 | 0.03478 |      4.9149 | 2.8693 | 0.09981 | 0.14115 | 0.21
 1000 |  0.11783 | 0.11010 | 0.0100 | -0.0599 | 0.03217 | 0.00408 | 0.03821 |      3.9801 | 3.3068 | 0.12637 | 0.17871 | 0.21
 1250 |  0.11550 | 0.10409 | 0.0080 | -0.0799 | 0.03078 | 0.00327 | 0.03697 |      4.1610 | 2.8693 | 0.10607 | 0.15001 | 0.21
 1500 |  0.11627 | 0.08674 | 0.0067 | -0.1066 | 0.02565 | 0.00272 | 0.03277 |      5.3276 | 2.6487 | 0.08679 | 0.12275 | 0.21
 2000 |  0.12577 | 0.08509 | 0.0050 | -0.0300 | 0.02525 | 0.00204 | 0.03241 |      5.4274 | 2.6487 | 0.08583 | 0.12138 | 0.21
 3000 |  0.13235 | 0.06674 | 0.0033 | -0.0633 | 0.01977 | 0.00136 | 0.02831 |      8.4002 | 2.3664 | 0.06699 | 0.09474 | 0.26
 4000 |  0.13255 | 0.06007 | 0.0025 | -0.0625 | 0.01766 | 0.00102 | 0.02686 |     10.7038 | 2.2837 | 0.06133 | 0.08674 | 0.26
 6000 |  0.12826 | 0.05839 | 0.0017 | -0.0200 | 0.01704 | 0.00068 | 0.02645 |     11.5990 | 2.2549 | 0.05963 | 0.08433 | 0.26
 8000 |  0.12293 | 0.05505 | 0.0013 |    -    | 0.01591 | 0.00051 | 0.02573 |     13.6670 | 2.2118 | 0.05691 | 0.08048 | 0.26

COMPRESSION   u_std = 0.026408122
   pt |    q %   |   b %   |  a %   |   v %   |  u_rep  |  u_res  |   u_c   |    v_eff    |   k    |   U %   |  U' %   | U_rep
  500 | -0.48048 | 0.09888 | 0.0200 | -0.1391 | 0.02873 | 0.00816 | 0.03987 |      7.4141 | 2.4288 | 0.09684 | 0.13695 | 0.59
  750 | -0.45812 | 0.07912 | 0.0133 | -0.0132 | 0.02447 | 0.00544 | 0.03641 |      9.8032 | 2.3198 | 0.08447 | 0.11946 | 0.59
 1000 | -0.46655 | 0.01978 | 0.0100 | -0.0894 | 0.00571 | 0.00408 | 0.02733 |   1048.9366 | 2.0024 | 0.05472 | 0.07738 | 0.59
 1250 | -0.42923 | 0.08712 | 0.0080 | -0.0715 | 0.02904 | 0.00327 | 0.03939 |      6.7681 | 2.5165 | 0.09912 | 0.14018 | 0.59
 1500 | -0.43505 | 0.00660 | 0.0067 | -0.0398 | 0.00220 | 0.00272 | 0.02664 |  43066.6330 | 2.0001 | 0.05328 | 0.07535 | 0.59
 2000 | -0.40578 | 0.01980 | 0.0050 |  0.0746 | 0.00572 | 0.00204 | 0.02710 |   1009.4856 | 2.0025 | 0.05426 | 0.07674 | 0.59
 3000 | -0.36607 | 0.00991 | 0.0033 | -0.0365 | 0.00291 | 0.00136 | 0.02660 |  13911.2271 | 2.0002 | 0.05321 | 0.07525 | 0.29
 4000 | -0.32927 | 0.01240 | 0.0025 | -0.0473 | 0.00379 | 0.00102 | 0.02670 |   4940.9987 | 2.0005 | 0.05341 | 0.07553 | 0.29
 6000 | -0.28653 | 0.00331 | 0.0017 | -0.0265 | 0.00096 | 0.00068 | 0.02643 |1173834.1142 | 2.0000 | 0.05287 | 0.07477 | 0.29
 8000 | -0.25611 | 0.01862 | 0.0013 |  0.0000 | 0.00557 | 0.00051 | 0.02699 |   1105.2580 | 2.0023 | 0.05405 | 0.07644 | 0.29

Std_Force, run 1, in N — tension: 499.215653, 748.720814, 998.224257, 1247.825945,
1497.526000, 1996.522821, 2994.903540, 3993.374270, 5990.417524, 7987.915169.
Compression: 502.647038, 753.318712, 1004.587518, 1254.656638, 1506.620826, 2008.348394,
3011.188780, 4013.513919, 6017.340834, 8021.173950.

Every point in both directions is within class 0.5, but compression 500 N sits at
-0.48048 % against a +/-0.5 % limit. Report the class result per point for both directions.

### Per-point standard test
In the master template, change the StdCode of the 3000 N TENSION point only, to
"CAL-FRC-003 (20 kN, Compressive 2-20 kN)". Confirm that row's q, u_cal, uB, u_c, v_eff, k
and U change and the other nine tension rows are bit-identical. Do NOT use uA or uC as
evidence — they are 0.00577 and 0.00816 in both standards. Expect that row to fail its
direction check and its class: the compressive coefficients have the opposite sign to the
tension signals, so the standard force goes negative and q is about -200 %. That is the
expected outcome. Restore the row afterwards and confirm the numbers return.

Rev.01 established that Excel COM is available on this machine, so the workbook's own
results can be read directly rather than only predicted from Python. Do both and report
them separately.

## Task 6 — Report
Write docs/PHASE_42A_RESULT_R2.md containing:
  - Task 1 gate output including the CMC block check
  - the generated file's path and size, and the exact command that regenerates it
  - the Task 5 comparison per column per direction, largest absolute deviation
  - the expected-vs-actual check-3 flag states on the 500-1500 N rows
  - the f0 block for both directions, and the per-point standard-change test
  - the decimal-places expression and its value for 0.1, 1, 1E-05 number, "1E-05" text, 0.25
  - the U_report difference from rounding up instead of truncating, per direction
  - whether the s=0 guard was reached, and the largest v_eff seen
  - a grep proving "OFFSET(" appears nowhere, and that no formula, header, variable or
    comment names a polynomial coefficient A, B or C
  - the quantities the Calculation Trace covers, and any it could not
  - anything in this prompt that turned out to be wrong

## Constraints
  - Touch ONLY: scripts/build_force_workbook_v2.py (new),
    Excel Master\force_workbook_v2.xlsx (generated), docs/PHASE_42A_RESULT_R2.md (new).
  - Do NOT modify Master-Force.xlsb, inject_lims_vba.py, Example.xlsb, .gitignore, src/,
    functions/, firestore.rules, or any test.
  - Do NOT add dependencies beyond openpyxl. Compute any t-value from a small table.
  - Do NOT build the Report sheet — create it empty. Protection zones, named-range
    packaging, print setup and the integer-resolution fixture are Phase 42B.
  - No VBA of any kind in the generated file.
  - Do NOT change the Setup key labels or their order.
  - OFFSET() must not appear; A/B/C must not name a polynomial coefficient.
  - Do NOT round Std_Force.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it. Rev.00 contained four; Rev.01 two.
```

## Done when

The owner opens `Excel Master\force_workbook_v2.xlsx`, looks at `Verify`, and sees one
**PASS** cell — both directions of the real SCS-CAL-26039 data in it, every expected value
beside the computed one, the formula that produced each written out symbolically and with the
numbers substituted, the check-3 flags firing on the 500–1500 N rows exactly as predicted, and
a non-zero f0 block. He can check any value without opening a formula bar, and hand the sheet
over as clause 7.11.2 evidence. Changing the standard on the 3000 N tension row changes that
row and no other.
