# Phase 67E — Crosshead Speed (ASTM E2658) recorder template, proven against spec §8

## Model and effort
**Claude Opus 5.5 · Effort: High**
No app code. One new template fixture, one golden test that runs it through the real calculator on job SCS-CAL-26040,
and owner steps. The same pattern as Phase 63 (Displacement). The hard part is the uncertainty budget in % with the
stopwatch read through `RSTD_SW_K1..K3` (67B) and k from a TRUNCATED ν_eff: a slip prints a plausible wrong U on a
certificate. The golden test compares every number with spec §8, so a wrong formula fails loudly.
**STOP, do not work around:** if `verifyTemplate` refuses any column, function or summary field below; if any spec §8
value cannot be reached without changing app code; if `RSTD_SW_K*` does not resolve in a row formula of this template.

## Context for a fresh session
- Spec (governing): `docs/CROSSHEAD_E2658_SPEC.md` §1–6 and §8 (§5/§8 corrected 2026-10-31 for owner ruling R1 ก:
  k = TINV(0.0455, ν_eff), ν truncated). Status: `docs/PHASE_67C_STATUS.md`. Audit: `docs/completed/PHASE_67_RESULT.md`
  §1 rows C–F, §3 row 67E. Previous result: `docs/completed/PHASE_67C_RESULT.md` (after: 260 files / 4639 tests).
- The planner recomputed every §8 row with exactly the formula set in Task 2 (Python, outside the repo, 2026-10-31):
  all 11 rows match §8, class A, no ⅓ flag. Lowest-margin truncation: 150 mm/min ν_eff = 3.014 → 3 (k 3.31).
  This proves the formulas, not that the engine accepts them — that is Task 1.
- Pattern (copy, do NOT import — a later Displacement edit must not change Speed):
  - `src/services/__tests__/fixtures/crossheadE2309Template.ts` — `chars` :41, INS_THAI/INS_ENGLISH :48-65,
    record inputs :67-78, directions :80-83, 12 rounds :88-101, custom functions :109-160 (`up2` the last),
    `CROSSHEAD_TEMPLATE` :261-289.
  - `src/services/__tests__/phase63CrossheadTemplate.test.ts` — `STANDARDS` :34, `rowsOf` :77, `ticks` :84,
    `recalc` :90, `errorsOf` :106, `offPrinted` :120, `value` :128.
  - Stopwatch in a recalc: `src/services/__tests__/phase67bRecordStandardFormulas.test.ts` :63-72 (`STOPWATCH`,
    `SW_CONSTANTS` keys k1..k3, `PICKED` / `NOT_PICKED`), call shape :151 (`recalculateRecord` 9th argument).
- `RecordStandardSetting` `src/types/index.ts:1140-1147`; `RecorderTemplate.recordStandards?` :1233;
  `RecordStandardEnv` `src/services/recordEnvironment.ts:207-210`; `recalculateRecord`
  `src/services/recordRecalculation.ts:52`; `verifyTemplate` `src/services/recorderTemplateValidation.ts:597`;
  `buildTemplateDocument` `scripts/importRecorderTemplate.ts:156` (copies `recordStandards` only when declared);
  usage :24-28.
- 67B note (`docs/completed/PHASE_67B_RESULT.md` §8): stopwatch formulas only as columns or summary fields, never
  block tables. 67E has no report blocks at all.
- Owner decisions (2026-10-27 spec, 2026-10-31 this session):
  - name "Crosshead Speed ASTM E2658"; equipment type "UTM - Crosshead Speed" (import time only, not in the fixture);
  - inspection = Displacement's six checks, all `mustBeTicked`, INS5 =
    `Legible display, stable zero, responds to the speed setting. / หน้าจอแสดงผลชัดเจน อ่านง่าย ค่าศูนย์นิ่ง ตอบสนองต่อการตั้งค่าความเร็ว`;
  - stopwatch per record, category ELC; displacement standard per row, category DMN; no equation applied (as Displacement);
  - CMC 0.35 % at every speed; printed U = up2(MAX(U, CMC)); ⅓ rule warn-only; a class N/A direction shows no ⅓ warning
    (Displacement ruling, carried over);
  - CAL-ELC-001 has NO constants and no Capacity in LIMS yet — the owner adds them (Task 4). The test does not use Firestore.
- Out of this phase: certificate text blocks and data-record-only columns (67F), PDF scripts (67G/67H), publishing.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_67E_PROMPT_CROSSHEAD_SPEED_TEMPLATE.md — this file
  - docs/CROSSHEAD_E2658_SPEC.md — §1-6 and §8 (inputs and expected values)
  - src/services/__tests__/fixtures/crossheadE2309Template.ts — the shape to copy (do NOT edit)
  - src/services/__tests__/phase63CrossheadTemplate.test.ts :1-130 — harness to copy (do NOT edit)
  - src/services/__tests__/phase67bRecordStandardFormulas.test.ts :55-75 and :151 — stopwatch env (do NOT edit)
  - src/types/index.ts :1140-1147 and :1225-1235 — read only
  - scripts/importRecorderTemplate.ts :1-40 — flags, for the owner steps
  - docs/FORMULA_REFERENCE.md — only if a formula rule is unclear
Do not survey anything else. Work only in the local folder C:\Users\seela\Desktop\LIMS-New on this PC; never GitHub
or a cloud copy. Do not commit, and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Uncommitted work is normal; leave it alone.
Baseline: `npx.cmd vitest run --testTimeout=30000` (not `npm test`, it writes test-results/vitest-report.json) and
`npx.cmd tsc --noEmit`. 67C RESULT: 260 files / 4639 tests. The known worker RPC timeout ("onTaskUpdate") may make
vitest exit 1 with no failing test — say so if it happens.

## Task 1 — the gate (nothing else starts until this passes)
Create src/services/__tests__/phase67eCrossheadSpeedTemplate.test.ts FIRST, with every expectation in Task 3,
importing CROSSHEAD_SPEED_TEMPLATE from the not-yet-written fixture. Run it: it must fail because the file does not
exist. Report that run. Then write Task 2 and make it pass. On any STOP condition, stop and report.

## Task 2 — src/services/__tests__/fixtures/crossheadE2658Template.ts
Export CROSSHEAD_SPEED_TEMPLATE (and its parts, as the Displacement fixture exports its parts). Header comment: what
it is, spec references, owner decisions above, "copied from crossheadE2309Template.ts, not imported". Every non-ASCII
character (Thai, ⅓) written with `chars(...)` / String.fromCharCode, as the Displacement fixture.

Top level: id 'crosshead-astm-e2658', name 'Crosshead Speed ASTM E2658', equipmentTypeId '', roundCount 12,
defaultRowCount 10, allowRowAdd true, recordNumberFormat as Displacement with parts ['CHS'], one section
{ id 'M', label 'Measurement' }, standardCategories ['DMN'],
recordStandards [{ id: 'SW', label: 'Stopwatch', categories: ['ELC'] }], status 'draft', version 0,
dates 2026-10-31, createdBy/updatedBy 'phase67e'. No reportBlocks, no directionInputs.

Record inputs: INS1-INS6 as Displacement (copy INS1-4 and INS6 English + Thai verbatim), INS5 English
'Legible display, stable zero, responds to the speed setting.' and Thai (UTF-16 hex for chars()):
  0e2b 0e19 0e49 0e32 0e08 0e2d 0e41 0e2a 0e14 0e07 0e1c 0e25 0e0a 0e31 0e14 0e40 0e08 0e19 0020 0e2d 0e48 0e32 0e19
  0e07 0e48 0e32 0e22 0020 0e04 0e48 0e32 0e28 0e39 0e19 0e22 0e4c 0e19 0e34 0e48 0e07 0020 0e15 0e2d 0e1a 0e2a 0e19
  0e2d 0e07 0e15 0e48 0e2d 0e01 0e32 0e23 0e15 0e31 0e49 0e07 0e04 0e48 0e32 0e04 0e27 0e32 0e21 0e40 0e23 0e47 0e27
then ASC / DES boxes. Directions AS/DS and the 12 environment rounds exactly as Displacement.

Custom functions (ASTM E2658-15 Table 1, % only, spec §4):
  clsspd(e, r)  '1 if e <= 0.5 and r <= 0.5 else (2 if e <= 1.0 and r <= 1.0 else (3 if e <= 2.0 and r <= 2.0 else
                 (4 if e <= 5.0 and r <= 5.0 else (5 if e <= 10 and r <= 10 else (6 if e <= 20 and r <= 20 else 99)))))'
  letter6(n)    '"A" if n == 1 else ("B" if n == 2 else ("C" if n == 3 else ("D" if n == 4 else ("E" if n == 5 else
                 ("F" if n == 6 else "N/A")))))'
  limspd(c)     '0.5 if c == 1 else (1.0 if c == 2 else (2.0 if c == 3 else (5.0 if c == 4 else (10 if c == 5 else 20))))'
  up2(x)        copied verbatim from Displacement, with its comment.

Section M, typed columns (order 0..10):
  S 'Speed setting (mm/min)' number · STD 'Standard' standard ·
  ST1 'Run 1 start position (mm)' · EN1 'Run 1 end position (mm)' · TM1 'Run 1 time (s)' ·
  ST2 / EN2 / TM2 and ST3 / EN3 / TM3 the same for runs 2 and 3 (all number).
Formula columns, in this order (id · label · expression):
  D1    'Travel run 1 (mm)'                    M_EN1 - M_ST1          (D2, D3 the same for runs 2, 3)
  V1    'Actual speed run 1 (mm/min)'          M_D1 * 60 / M_TM1      (V2, V3)
  VAVG  'Average actual speed (mm/min)'        AVERAGE(M_V1, M_V2, M_V3)
  E1P   'Error run 1 (%)'                      (M_S - M_V1) / M_V1 * 100   (E2P, E3P)
  EMAX  'Largest |error| (%)'                  MAX(ABS(M_E1P), ABS(M_E2P), ABS(M_E3P))
  REP   'Repeatability (%)'                    MAX(M_E1P, M_E2P, M_E3P) - MIN(M_E1P, M_E2P, M_E3P)
  CLSN  'Class (number)'                       clsspd(M_EMAX, M_REP)
  CLS   'Class'                                letter6(M_CLSN)
  DAVG  'Average travel (mm)'                  AVERAGE(M_D1, M_D2, M_D3)
  TAVG  'Average time (s)'                     AVERAGE(M_TM1, M_TM2, M_TM3)
  USTD  'U standard at travel (mm)'            MAX(STD_K1, STD_K2 / 100 * M_DAVG)
  BSTD  'Bias standard at travel (mm)'         MAX(STD_K3, STD_K4 / 100 * M_DAVG)
  USD   'u repeatability (%)'                  STDEV(M_V1, M_V2, M_V3) / SQRT(3) / M_VAVG * 100
  UCALD 'u cal. displacement std (%)'          M_USTD / 2 / M_DAVG * 100
  UDRD  'u drift displacement std (%)'         M_USTD / SQRT(3) / M_DAVG * 100
  UBSD  'u bias displacement std (%)'          M_BSTD / SQRT(3) / M_DAVG * 100
  UCALT 'u cal. stopwatch (%)'                 RSTD_SW_K1 / 2
  UDRT  'u drift stopwatch (%)'                RSTD_SW_K1 / SQRT(3)
  UBST  'u bias stopwatch (%)'                 RSTD_SW_K2 / SQRT(3)
  URST  'u resolution stopwatch (%)'           SQRT(2) * RSTD_SW_K3 / (2 * SQRT(3)) / M_TAVG * 100
  URSS  'u resolution setting (%)'             UUC_RES / (2 * SQRT(3)) / M_S * 100
  UC    'u combined (%)'                       RSS(M_USD, M_UCALD, M_UDRD, M_UBSD, M_UCALT, M_UDRT, M_UBST, M_URST, M_URSS)
  NU    'Effective DoF'                        1000000 if M_USD == 0 else MIN(1000000, M_UC**4 / (M_USD**4 / 2))
  K     'Coverage factor k'                    TINV(0.0455, M_NU)
  UP    'U expanded (%)'                       M_K * M_UC
  CMC   'CMC (%)'                              0.35
  REPU  'Reported U (%)'                       up2(MAX(M_UP, M_CMC))
  UREF  'U of the standards (%)'               SQRT((M_USTD / M_DAVG * 100)**2 + RSTD_SW_K1**2)
  T3    'Standards U > ⅓ allowed error'        0 if M_CLSN >= 99 else (1 if M_UREF > limspd(M_CLSN) / 3 else 0)
(46 columns.) No numberFormat on any column.
Summary fields:
  CLSN 'Direction class (number)' number  col_max(M_CLSN)
  CLS  'Direction class'          text    letter6(SUMMARY_CLSN)
  T3W  'Standards U over ⅓ of the allowed error' number  0 if SUMMARY_CLSN >= 99 else col_max(M_T3)
       warning: "at {POINTS_WHERE(M_S, M_T3)} mm/min the standards' U exceeds 1/3 of the allowed error"
If the engine forces a different spelling (e.g. a literal-only formula column is refused), STOP and report.

## Task 3 — the test (phase67eCrossheadSpeedTemplate.test.ts)
Harness copied from phase63 (rows via a DMN-001 standard key, unit 'mm'; STANDARDS DMN-001 k1 0.0034, k2 0.01,
k3 0.031, k4 0.062); uuc { uucResolution: '0.01', uucUnit: 'mm/min' }; all boxes ticked; rounds 1-12 = 26.4;
stopwatch PICKED = { declared: [{ id: 'SW', label: 'Stopwatch' }], picks: { SW: { equipmentId: 'CAL-ELC-001',
constants: { k1: 0.0000018, k2: 0.00336, k3: 0.01 } } } } passed as the 9th argument.
  a. verifyTemplate(CROSSHEAD_SPEED_TEMPLATE) is []. The template has 46 section-M columns, recordStandards as Task 2,
     standardCategories ['DMN'], INS5 label exactly as Task 2 (compare with the decoded Thai string).
  b. Ascending, the 11 spec §8 rows (inputs from §8, typed in the spec's order S, ST/EN/TM run 1..3):
     - errorsOf is empty;
     - every row: VAVG, E1P, E2P, E3P, REP, UC, NU, K, UP match spec §8 to its printed digits (offPrinted);
       CLS 'A'; REPU equals the printed U within 1e-9; T3 = 0;
     - summary: CLS 'A', T3W 0, no warning text.
  c. The same inputs as Descending give the same row and summary values as Ascending (toEqual).
  d. Stopwatch not picked (NOT_PICKED): UCALT, UDRT, UBST, URST, UC, NU, K, UP, REPU, UREF, T3 are awaiting-input on
     every row, none is a number; VAVG, E1P..E3P, REP, CLS still compute.
  e. ⅓ warning, synthetic DMN standard k1 0.05, k2 k3 k4 0, rows 2, 5, 100, 250 of §8: T3 = 1 at 2 and 5, 0 at 100
     and 250; T3W 1; warning text "at 2, 5 mm/min the standards' U exceeds 1/3 of the allowed error".
  f. Classes, synthetic rows with ST 0, TM 60 (so V = EN), S 10:
     EN 9.94/9.94/9.94 → EMAX 0.6036…, REP 0, CLS 'B';
     EN 10/10/9.7 → REP 3.0928…, CLS 'D';
     EN 8/8/8 → CLS 'N/A', T3 0, and that direction's T3W 0 even with the synthetic k1 0.05 standard.
  g. buildTemplateDocument(CROSSHEAD_SPEED_TEMPLATE, 'eqt', 'uid', () => 'ts'): name 'Crosshead Speed ASTM E2658',
     46 section-M columns, 12 environment rounds, recordStandards [{ id 'SW', label 'Stopwatch', categories ['ELC'] }].
  h. Owner check (Task 4 step 3): Ascending, only the 2 and 40 mm/min rows → Class A, REPU 0.60 and 0.54.

## Task 4 — owner steps (write them in the RESULT, in Thai; do NOT run anything against Firestore)
  1. Equipment Control → CAL-ELC-001: put Capacity (as on its certificate) and the constants K1 0.0000018,
     K2 0.00336, K3 0.01 (spec §2) the same way as the DMN constants were entered (Phase 60).
  2. Exact PowerShell commands (npm.cmd, real flags quoted from importRecorderTemplate.ts): report-only import of
     crossheadE2658Template.ts / CROSSHEAD_SPEED_TEMPLATE with --equipment-type "UTM - Crosshead Speed" and --by his
     email, the report lines he should see (Columns: 46, rounds 12 …), then the same with --apply. If it stops on the
     type name, he checks the exact name in Certificate Number Manager.
  3. Recorder Templates → "Crosshead Speed ASTM E2658" (draft) → Test Data: Stopwatch CAL-ELC-001, Standard
     CAL-DMN-001 on each row, r 0.01, tick Ascending and all six checks, type the 2 and 40 mm/min rows of spec §8 →
     Class A, Reported U 0.60 and 0.54; Direction class A; no ⅓ warning.
  Do not tell him to publish (that comes after 67F).

## Task 5 — Report
Write docs/PHASE_67E_RESULT.md containing:
  - the pre-work output; test counts before and after (files and tests); tsc;
  - the failing-first run of Task 1;
  - the column / function / summary table as written, and any deviation from Task 2 with the reason;
  - one line per §8 row: app values vs spec;
  - git status --short lines this phase added (only the fixture, the test, this RESULT and the status row expected);
  - the Task 4 steps (Thai);
  - anything in this prompt that proved wrong.
tsc: tsconfig excludes __tests__, so also type-check the two new files with a scratch tsconfig OUTSIDE the repo
(as 63 / 65A did). Run the full suite with --testTimeout=30000; name any flaky test.
In docs/PHASE_67C_STATUS.md add one row after 67C: "67E | Speed recorder template (fixture + golden test) |
Built, awaiting planner verification". Change nothing else in it.
Housekeeping: the docs/ root should hold only PHASE_67C_STATUS.md, this prompt, your RESULT, CROSSHEAD_E2658_SPEC.md,
FORMULA_REFERENCE.md, .gitkeep and the folders. List anything else; do not move it.

## Constraints
  - Touch ONLY: the new fixture, the new test, docs/PHASE_67E_RESULT.md, and the one status row. Anything else, stop and ask.
  - Do NOT edit any existing fixture or test. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT change engine, renderer, service or script code.
  - Do NOT run the import script, publish, archive, or touch Firestore.
  - Do NOT commit, push, or move work to GitHub or any cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_67E_RESULT.md` shows the new test green (a–h), the whole suite at 261 files with no failing test,
   tsc 0, and only the two new files (+ RESULT, status row) added.
2. The owner adds the stopwatch constants, imports the template as a draft, and in Test Data sees Class A and
   Reported U 0.60 (2 mm/min) and 0.54 (40 mm/min) with the stopwatch picked.
