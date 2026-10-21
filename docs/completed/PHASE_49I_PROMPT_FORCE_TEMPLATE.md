# Phase 49I — Force (ISO 7500-1) template, proven against the fixed Excel

## Model and effort
**Claude Opus 5.5 · Effort: High**
No app code changes. The work is writing one template (as a test fixture), running it through the
real calculator on the Excel sample job, and writing a Thai guide the owner follows to type it into
the Template Builder. The hard part is fitting each Excel formula into the template rules (section
prefixes, `"-"` guards, which values a row formula may read). A wrong formula does not fail quietly,
because the test compares every number with Excel.
**Stop, do not work around:** if any expected value cannot be reached without changing app code,
stop and report which value it is and why. That becomes its own phase.

## Context for a fresh session
- Previous phases: `docs/completed/PHASE_49G_RESULT.md` (SUMMARY_ in row formulas),
  `PHASE_49G2_RESULT.md` (DIR_IN_), `PHASE_49F_RESULT.md` (directions), `PHASE_49E_RESULT.md`
  (rounds, `requiredWhen`), `PHASE_49D_RESULT.md` (record checkboxes, REC_), `PHASE_49B_RESULT.md`
  (UUC_RES / UUC_TO_N, LOG10 / INT), `PHASE_49H_RESULT.md`. Status: `docs/PHASE_49_STATUS.md`.
- Expected values and sample inputs: `docs/PHASE_49I_EXCEL_VALUES.md` (JSON, extracted by the planner
  from the fixed `docs/reference/FORCE_RECORD_FINAL.xlsm`, 275,266 bytes, 2026-10-11).
- Verified anchors:
  - `src/services/recordRecalculation.ts:43`: `recalculateRecord(template, rows, environment,
    standards, reportUnit, uuc, rec, direction)`. Called once per direction.
  - `src/services/recordEnvironment.ts:146` `environmentToEnvMap`. It sets `REPORT_TO_N` (:157),
    `UUC_RES` and `UUC_TO_N` (:159-160), `REC_<id>` (:164), `DIR_IS_<id>` (:169) and `DIR_IN_<id>` (:173).
  - `src/services/__tests__/phase49g2DirInVariables.test.ts:221-246`: example of `recalculateRecord`
    per direction. Copy its call pattern.
  - `docs/FORMULA_REFERENCE.md:85-101`: SUMMARY_ in a column formula only when built from typed
    columns (e.g. `FN = col_max(M_PT)`). `:229-246`: a custom function sees only its parameters.
    `:256-265`: no `if` blocks, no chained comparisons.
- The planner re-computed every Excel value with the formulas in Task 1 below (outside the repo).
  All values agreed within 1.3×10⁻¹¹ relative. This is the evidence that the formula set is right,
  not proof that the engine accepts it. Proving that is Task 1.
- Owner decisions for this phase (2026-10-11): the owner types the template himself from the guide
  (no import button, no script that writes to Firestore). It is attached to no equipment type yet.
  Lower limit of verification: r converted to the reporting unit, then × 400/200/100/67 for class
  0.5/1/2/3. Earlier decisions: `areas/recorder_force_settle` (v counts toward class when 3′ is
  measured; k1–k4 per device; three residual zeros per direction; temperature only, start and end of
  every run).
- Known limit, not fixed here: the app has no separate unit for UUC readings. They are taken to be
  in the direction's reporting unit. The sample uses kN everywhere, so this does not affect it.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_49I_PROMPT_FORCE_TEMPLATE.md — this file
  - docs/PHASE_49I_EXCEL_VALUES.md — inputs and expected values (the JSON block)
  - docs/completed/PHASE_49D_RESULT.md, PHASE_49E_RESULT.md, PHASE_49F_RESULT.md,
    PHASE_49G_RESULT.md, PHASE_49G2_RESULT.md — the template features this phase uses
  - src/types/index.ts — RecorderTemplate and its parts (read only)
  - src/services/__tests__/phase49g2DirInVariables.test.ts — recalculateRecord pattern
  - src/services/__tests__/phase49fDirections.test.ts — how a template with directions, rounds,
    checkboxes and standards is built in a test (StandardsById shape, standard keys)
  - src/services/recorderTemplateValidation.ts — verifyTemplate (read only)
Do not survey anything else. Work only in C:\Users\seela\Desktop\LIMS-New on this PC.
Never use GitHub or any cloud copy. Do not commit, and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Run `npm test` and `npx tsc --noEmit` and record the counts.

## Task 1 — GATE: the template, run on the Excel sample, matches Excel
Nothing else starts until this passes.

Create:
  a) src/services/__tests__/fixtures/forceIso7500Excel.ts
     `export const EXCEL = <the JSON block of docs/PHASE_49I_EXCEL_VALUES.md, pasted unchanged> as const;`
  b) src/services/__tests__/fixtures/forceIso7500Template.ts — the template below, as a RecorderTemplate.
  c) src/services/__tests__/phase49iForceTemplate.test.ts

The template ("Force ISO 7500-1"):
  Record checkboxes: INS1..INS6 (the six preliminary-inspection checks; labels = RawData C4:C9 text
    in the Excel; set up exactly as 49D's inspection checks so all six must be ticked to commit),
    TENS "Tension performed", COMP "Compression performed", REV "Customer requested reverse run 3′".
  Directions: T "Tension" (performed when TENS), C "Compression" (performed when COMP).
  Direction inputs: Z1 "Zero after Run 1", Z2 "Zero after Run 2", Z3 "Zero after Run 3".
  Rounds (temperature only), 16, in this order:
    R1..R8  = Tension Run 1 start, Run 1 end, Run 2 start, Run 2 end, Run 3 start, Run 3 end,
              Run 3′ start, Run 3′ end
    R9..R16 = the same for Compression.
    R1-R6 required when TENS; R9-R14 when COMP; R7-R8 when TENS and REV; R15-R16 when COMP and REV.
    If a round can be tied to only ONE checkbox, tie R7-R8 and R15-R16 to REV, and report it in the
    RESULT as a finding (do not change code).
  One section, prefix M. Typed columns, in order: PT (number, "Cal. point"), STD (standard),
    U1, S1, U2, S2, U3, S3, U3R, S3R (number; U = UUC reading, S = standard mV/V).
  Custom functions:
    def poly(c0,c1,c2,c3,c4,c5,x): return c0 + c1*x + c2*x**2 + c3*x**3 + c4*x**4 + c5*x**5
    def cls(q,b,v,a): Table 2 as literals, returning 0.5, 1, 2, 3 or "N/A":
        class 0.5: |q|<=0.5, |b|<=0.5, (v=="-" or |v|<=0.75), |a|<=0.25
        class 1:   1, 1, 1.5, 0.5   class 2: 2, 2, 3, 1   class 3: 3, 3, 4.5, 1.5
    def cmc(t,fn): "-" if fn<1 or fn>247000; fn<=100 → 0.26; fn<=2000 → 0.21 if t==1 else 0.59;
        else 0.26 if t==1 else 0.29        (CMC sheet A5:D10; the lower band at an exact edge)
    def sig2(x): return ROUND(x, 1 - INT(LOG10(ABS(x))))
    def f0cls(f): 0.5 if ABS(f)<=0.05 else (1 if <=0.1 else (2 if <=0.2 else (3 if <=0.3 else 99)))
    def llv(c): 400 if c==0.5 else (200 if c==1 else (100 if c==2 else 67))
  Formula columns (write every one exactly in this meaning; X stands for the guard
  `"-" if M_PT == 0 else`):
    F1  = poly(STD_C0,STD_C1,STD_C2,STD_C3,STD_C4,STD_C5,M_S1) * STD_TO_N / REPORT_TO_N   (F2, F3 likewise)
    F3R = "-" if M_PT == 0 or REC_REV == 0 else poly(…, M_S3R) * STD_TO_N / REPORT_TO_N
    Q1  = X (M_U1 - M_F1) / M_F1 * 100        (Q2, Q3 likewise)
    QM  = X AVERAGE(M_Q1, M_Q2, M_Q3)          B = X MAX(Q1,Q2,Q3) - MIN(Q1,Q2,Q3)
    V   = "-" if M_PT == 0 or REC_REV == 0 else (AVERAGE(F1,F2,F3) - M_F3R) / AVERAGE(F1,F2,F3) * 100
    A   = X UUC_RES * UUC_TO_N / REPORT_TO_N / M_PT * 100
    CLS = X cls(M_QM, M_B, M_V, M_A)
    CLSN = 0 if M_PT == 0 else (99 if M_CLS == "N/A" else M_CLS)
    UREP = X STDEV(M_Q1, M_Q2, M_Q3) / SQRT(3)
    AZ  = X UUC_RES * UUC_TO_N / REPORT_TO_N / SUMMARY_FN * 100
    AF  = X UUC_RES * UUC_TO_N / REPORT_TO_N / M_PT * 100
    URES = X RSS(M_AZ, M_AF) / SQRT(3)
    DT  = for T: MAX(R1..R8) - MIN(R1..R8) if REC_REV == 1 else MAX(R1..R6) - MIN(R1..R6);
          for C: the same over R9..R16 / R9..R14; choose with DIR_IS_T == 1  (ENV_TEMP_Rn)
    UCAL = STD_K4 / 2    UTEMP = M_DT * STD_K1 / SQRT(3)    UDRIFT = STD_K2 / SQRT(3)
    ULIN = STD_K3 / SQRT(3)    USTD = RSS(M_UCAL, M_UTEMP, M_UDRIFT, M_ULIN)
         (these five are NOT guarded: Excel computes them on the zero row too)
    UC  = X RSS(M_UREP, M_URES, M_USTD)
    NU  = X (1000000 if M_UREP == 0 else MIN(1000000, M_UC**4 / (M_UREP**4 / 2)))
    K   = X TINV(0.0455, M_NU)        U = X M_K * M_UC
    CMC = X cmc(DIR_IS_T, M_PT * REPORT_TO_N)
    REPU = X sig2(M_U if M_CMC == "-" else MAX(M_U, M_CMC))
  Summary fields (per direction):
    FN = col_max(M_PT)
    F0 = (MAX(DIR_IN_Z1,DIR_IN_Z2,DIR_IN_Z3) if MAX(…) >= -MIN(…) else MIN(…)) / SUMMARY_FN * 100
    F0CLSN = f0cls(SUMMARY_F0)      WORSTN = col_max(M_CLSN)
    CLSN = MAX(SUMMARY_WORSTN, SUMMARY_F0CLSN)
    CLS = "N/A" if SUMMARY_CLSN >= 99 else SUMMARY_CLSN
    LLV = "-" if SUMMARY_CLSN >= 99 else llv(SUMMARY_CLSN) * UUC_RES * UUC_TO_N / REPORT_TO_N
  If the engine's syntax needs a different spelling for the same meaning, use it and list every such
  change in the RESULT.

The test:
  1. verifyTemplate(template) gives no issues.
  2. For each direction, call recalculateRecord with: the JSON rows (STD text → that equipment's
     standard key; standards built from EXCEL.standards as one device per equipmentId with one
     equation per range, k1..k4 as STD_K1..K4, output unit kN), environment from the temperatures
     (R1..R8 / R9..R16 in the round order above), reportUnit "kN", uuc { uucResolution: "0.01", uucUnit: "N" } (recordEnvironment.ts:159-160),
     every checkbox ticked (REV = 1), direction inputs Z1..Z3 = residualZero.
  3. Compare every key in each row's `excel` object, and the summary: FN, F0, F0CLSN (= F0_CLASS),
     WORSTN (= WORST_POINT_CLASS), CLS (= DIRECTION_CLASS), DT (the DT column), LLV = 0.001.
     Numbers: relative difference ≤ 1e-9, or absolute ≤ 1e-12. Classes, CMC and REPU: exact.
     Excel null or "-" → the app must give "-".
  4. One extra case: REV unticked (REC_REV = 0) and S3R/U3R and R7, R8, R15, R16 left blank →
     every row computes, F3R and V are "-", and nothing is awaiting input.
Report the test output. If any value differs, STOP: report the key, direction, point, both values
and your diagnosis. Do not adjust tolerances, expected values or formulas to force a pass.

## Task 2 — Owner's guide (Thai)
Write docs/PHASE_49I_GUIDE_FORCE_TEMPLATE.md in Thai, plain steps for the Template Builder screen:
create the template "Force ISO 7500-1", do NOT attach it to an equipment type and do NOT publish,
then add checkboxes, directions, direction inputs, the 16 rounds and their "required when",
the section and every column in order, the custom functions, and the summary fields.
Every ID, label and formula must be COPIED from the fixture file of Task 1 (not retyped), each
formula in its own code block for copy-paste. End with: press Verify (expect no issues); then
Test Data, Preview as Tension, type the 2 kN row and Z1–Z3 from the JSON, and the values to expect
for F1, Q1, CLS, URES, U, CMC and REPU and for FN, F0, CLS and LLV (taken from the test).
Use the screen's real button and field names (read them from RecorderTemplateBuilderPage.tsx).

## Task 3 — Report
Write docs/PHASE_49I_RESULT.md: pre-work output; test and tsc counts before/after; the new files;
the test output; every spelling change from Task 1; the round-gating finding if any; anything in
this prompt that proved wrong.

## Constraints
  - Create ONLY the five files named above (3 test files, the guide, the RESULT). Touch nothing else.
  - No change to any file under src/ except the three new test files.
  - Do NOT modify existing tests. Do NOT add dependencies.
  - No Firestore, no dev server, no browser. No commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- `docs/PHASE_49I_RESULT.md` shows `phase49iForceTemplate.test.ts` green, with every value of both
  directions equal to Excel (and LLV = 0.001 kN). The test count went up only by the new tests, and
  no existing test changed.
- You follow `docs/PHASE_49I_GUIDE_FORCE_TEMPLATE.md`, press Verify (no issues), and in Test Data
  the 2 kN Tension row shows the same values the guide lists.
