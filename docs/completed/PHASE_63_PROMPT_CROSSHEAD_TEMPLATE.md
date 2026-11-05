# Phase 63 — Crosshead Displacement (ASTM E2309) recorder template, proven against spec §9

## Model and effort
**Claude Opus 5.5 · Effort: High**
No app code changes. The work is one template written as a test fixture, a golden test that runs it
through the real calculator on job SCS-CAL-26040, and a short owner check. The hard part is fitting
spec §3–6 into the template rules (custom functions see only their parameters, no `if` blocks, a
column formula may not read a summary built from formula columns). A wrong formula fails loudly,
because the test compares every number with spec §9.
**Stop, do not work around:** if any spec §9 value or warning cannot be reached without changing app
code, stop and report which value and why. That becomes its own phase.

## Context for a fresh session
- Spec (governing): `docs/CROSSHEAD_E2309_SPEC.md` §1–6 and §9. Status: `docs/PHASE_61_STATUS.md`.
- Pattern to copy: Phase 49I (Force) — `docs/completed/PHASE_49I_PROMPT_FORCE_TEMPLATE.md`,
  `src/services/__tests__/fixtures/forceIso7500Template.ts` (12,643 B), and
  `src/services/__tests__/phase49iForceTemplate.test.ts` (14,194 B): STANDARDS :55-64, `rowsOf` :66,
  `environment` :78, `ticks` :92, `recalc` :99 (the `recalculateRecord` call per direction).
- Features this template uses, all built and closed:
  - 61A: `RecorderTemplate.standardCategories?` (`src/types/index.ts:1200`); category code `DMN`
    exists (`src/services/equipmentControlService.ts:140`); `mm` is a length output unit with no newton factor.
  - 62: `SummaryField.warning?` (`src/types/index.ts:964-970`) — shown amber on the record page when the
    field's value is exactly 1; `recalculateRecord` passes `warnings` through
    (`src/services/recordRecalculation.ts:28-29, 98`). The direction label is put in front by the SCREEN,
    so `warnings[id].text` has no "Ascending:" prefix. The class-dependent ternary route is proven in
    `src/services/__tests__/phase62SummaryWarnings.test.ts` ("the Phase 63 route").
  - `POINTS_WHERE(PT, FLAG)` — `docs/FORMULA_REFERENCE.md:791`.
- `recalculateRecord` is at `src/services/recordRecalculation.ts:46`; `verifyTemplate` at
  `src/services/recorderTemplateValidation.ts:561`; `makeStandardKey` at
  `src/services/referenceStandardVariables.ts:225`.
- The planner re-computed every spec §9 value with exactly the formula set in Task 2 (Python, outside
  the repo, 2026-10-24): all 11 rows match spec §9 to its printed digits, class A, LL = 4 mm, no ⅓ flag.
  Row 175 has ν ≈ 5187, k = 2.00048; every other row has ν capped at 1 000 000. This proves the formula
  set, not that the engine accepts it — proving that is Task 1/3.
- Owner decisions for this phase (2026-10-24):
  - Preliminary inspection = Force's six checks (`forceIso7500Template.ts:28-63`), INS5 changed to
    `Legible display, stable zero, responds to displacement. / หน้าจอแสดงผลชัดเจน อ่านง่าย ค่าศูนย์นิ่ง ตอบสนองต่อการเคลื่อนที่`.
    All six `mustBeTicked: true`.
  - The template goes into LIMS with the existing `scripts/importRecorderTemplate.ts` as a **draft**.
    Never published in this phase. No Thai guide beyond the short owner check in the RESULT.
  - CAL-DMN-001/002 are NOT yet set up in LIMS; the owner sets them up himself (Done when). The golden
    test does not depend on live equipment.
- Out of this phase: thermometer pick (record-level, nothing in the template), free Remark per direction
  (used only by report text blocks, Phase 64), certificate texts and PDF (64), data record (65), chart (66),
  publishing and the final equipment type.
- Known, not done here: spec §1 says "at most 20 rows per direction". No row-limit setting exists in
  `RecorderTemplate` (`src/types/index.ts:1135-1210`) — unverified that none exists elsewhere; confirm with
  one grep and report. Do NOT add one.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_63_PROMPT_CROSSHEAD_TEMPLATE.md — this file
  - docs/CROSSHEAD_E2309_SPEC.md — §1-6 and §9 (inputs and expected values)
  - src/services/__tests__/fixtures/forceIso7500Template.ts — the shape to copy
  - src/services/__tests__/phase49iForceTemplate.test.ts — recalc / STANDARDS / comparison pattern
  - src/services/__tests__/phase62SummaryWarnings.test.ts — warnings, the class ternary route
  - src/types/index.ts — RecorderTemplate and its parts (read only)
  - src/services/recorderTemplateValidation.ts — verifyTemplate (read only)
  - docs/FORMULA_REFERENCE.md — only if a formula rule is unclear
Do not survey anything else. Work only in C:\Users\seela\Desktop\LIMS-New on this PC.
Never use GitHub or any cloud copy. Do not commit, and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Uncommitted 61A/61B/62 work is expected — leave it alone.

## Task 1 — Gate (nothing else starts until this passes)
1. Tests before: `npx vitest run --testTimeout=30000` (the default 5 s gives random load timeouts;
   do not use `npm test`, it writes test-results/vitest-report.json). Record files / tests / pass.
2. `npx tsc --noEmit` — record result.
3. Confirm each anchor in "Context" by content; report any that moved or differ.
4. Confirm there is no row-limit setting: `git grep -n -i "maxRow\|rowLimit" -- src` (report output).

## Task 2 — Fixture `src/services/__tests__/fixtures/crossheadE2309Template.ts` (NEW)
Export `CROSSHEAD_TEMPLATE: RecorderTemplate` plus its parts (as the Force fixture does). Header comment
in the Force style: what it is, the owner decisions above, spec §-references. Write every non-ASCII
character (Thai, ⅓, °) with String.fromCharCode or \u escapes, as forceIso7500Rev3Template.ts does.

Template: id 'crosshead-astm-e2309', name 'Crosshead Displacement ASTM E2309', equipmentTypeId '',
roundCount 4, defaultRowCount 10, allowRowAdd true, recordNumberFormat as Force but parts ['CHD'],
standardCategories ['DMN'], status 'draft', version 0, createdBy/updatedBy 'phase63'.
No directionInputs, no reportBlocks.

Record inputs: INS1..INS6 (owner text above, INS5 changed), then
  { id: 'ASC', label: 'Ascending performed', type: 'checkbox' },
  { id: 'DES', label: 'Descending performed', type: 'checkbox' }.
Directions: { id: 'AS', label: 'Ascending', enabledBy: 'ASC' }, { id: 'DS', label: 'Descending', enabledBy: 'DES' }.
Environment rounds: 'Ascending start' / 'Ascending end' requiredWhen ['ASC'];
  'Descending start' / 'Descending end' requiredWhen ['DES'].

Custom functions (names may change only if the engine refuses one — report it):
  clsres(mm, p)  → 1 if ABS(mm) <= 0.013 or ABS(p) <= 0.25 else (2 … 0.038/0.5 else (3 … 0.064/1.0
                   else (4 … 0.13/1.5 else 99)))                          [spec §4 Resolution]
  clserr(mm, p)  → same shape with 0.025/0.5, 0.075/1.0, 0.125/2.0, 0.25/3.0   [§4 Error and Repeatability]
  letter(n)      → "A" if n == 1 else ("B" … 2 else ("C" … 3 else ("D" … 4 else "N/A")))
  allow(c, a)    → MAX(0.025, 0.005*a) if c == 1 else (MAX(0.075, 0.01*a) if c == 2 else
                   (MAX(0.125, 0.02*a) if c == 3 else (MAX(0.25, 0.03*a) if c == 4 else "-")))   [§6 ⅓ rule]
  llm(c)         → 400 if c == 1 else (200 if c == 2 else (100 if c == 3 else 67))          [§6]
  cmcd(a)        → "-" if a > 1000 else (1.3 if a <= 2.5 else (0.36 if a <= 50 else 0.21))   [§5 CMC]
  up2(x)         → -INT(-ROUND(x * 10**(1 - INT(LOG10(ABS(x)))), 9)) / 10**(1 - INT(LOG10(ABS(x))))
                   (round UP to 2 s.f.; the inner ROUND guard is required, PHASE_60_RESULT §1 B)

Section M 'Measurement'. Typed: PT 'Machine reading A (mm)' number · STD 'Standard' standard ·
B1, B2, B3 'Standard reading 1..3 (mm)' number. The standard's equation is NOT applied: readings are
already mm (C1 = 1, C0 = 0, owner decision: the cable's error goes into u_bias, not corrected).
Formulas, in this order (spec §3, §5, §6):
  BAVG  AVERAGE(M_B1, M_B2, M_B3)
  E1P/E2P/E3P  (M_PT - M_Bi) / M_Bi * 100
  RUN   1 if ABS(M_E1P) >= ABS(M_E2P) and ABS(M_E1P) >= ABS(M_E3P) else (2 if ABS(M_E2P) >= ABS(M_E3P) else 3)
  EP    M_E1P if M_RUN == 1 else (M_E2P if M_RUN == 2 else M_E3P)          (sign kept)
  EMM   M_PT - (M_B1 if M_RUN == 1 else (M_B2 if M_RUN == 2 else M_B3))
  RMM   MAX(M_B1, M_B2, M_B3) - MIN(M_B1, M_B2, M_B3)
  RP    M_RMM / M_BAVG * 100
  RESP  UUC_RES / M_PT * 100
  CLSN  MAX(clsres(UUC_RES, M_RESP), clserr(M_EMM, M_EP), clserr(M_RMM, M_RP))
  CLS   letter(M_CLSN)
  USTD  MAX(STD_K1, STD_K2 / 100 * M_PT)        U_std(A), mm
  BSTD  MAX(STD_K3, STD_K4 / 100 * M_PT)        Bias_std(A), mm
  USD   STDEV(M_B1, M_B2, M_B3) / SQRT(3)
  UCAL  M_USTD / 2
  UDRIFT M_USTD / SQRT(3)
  UBIAS M_BSTD / SQRT(3)
  URES  SQRT(2) * UUC_RES / (2 * SQRT(3))
  UC    RSS(M_USD, M_UCAL, M_UDRIFT, M_UBIAS, M_URES)
  NU    1000000 if M_USD == 0 else MIN(1000000, M_UC**4 / (M_USD**4 / 2))
  K     TINV(0.0455, M_NU)
  UMM   M_K * M_UC
  UP    M_UMM / M_PT * 100
  CMC   cmcd(M_PT)
  REPU  up2(M_UP if M_CMC == "-" else MAX(M_UP, M_CMC))      printed U %
  ALLOW allow(M_CLSN, M_PT)
  T3    0 if M_CLSN >= 99 else (1 if M_USTD > M_ALLOW / 3 else 0)
  LLA / LLB / LLC / LLD   1 if M_PT < 400 * UUC_RES else 0   (200, 100, 67)
No UUC_TO_N, REPORT_TO_N, STD_TO_N or STD_C* anywhere (mm only, spec §10).

Summary fields (per direction):
  CLSN  number  col_max(M_CLSN)
  CLS   text    letter(SUMMARY_CLSN)
  LL    number  "-" if SUMMARY_CLSN >= 99 else llm(SUMMARY_CLSN) * UUC_RES
  LLW   number  0 if SUMMARY_CLSN >= 99 else (col_max(M_LLA) if SUMMARY_CLSN == 1 else (col_max(M_LLB)
                if SUMMARY_CLSN == 2 else (col_max(M_LLC) if SUMMARY_CLSN == 3 else col_max(M_LLD))))
        warning '{<the matching POINTS_WHERE(M_PT, M_LLx) by the same ternary>} mm are below the Lower Limit {NUMTEXT(SUMMARY_LL)} mm'
  T3W   number  col_max(M_T3)
        warning 'at {POINTS_WHERE(M_PT, M_T3)} mm the standard' + "'" + 's U exceeds 1/3 of the allowed error'
Direction class N/A (worse than D): no LL ("-") and no LL or ⅓ warning — the same as Force's LLV "-".

## Task 3 — Golden test `src/services/__tests__/phase63CrossheadTemplate.test.ts` (NEW)
Copy the 49I pattern (recalculateRecord per direction, StandardsById, errorsOf). Standard
CAL-DMN-001: coefficients [0, 1], outputUnit 'mm', constants { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062 };
uuc { uucResolution: '0.01', uucUnit: 'mm' }; reportUnit null; ASC and DES ticked, INS1-6 ticked;
rounds 1-4 = 26.4 °C. Cases:
  a. verifyTemplate(CROSSHEAD_TEMPLATE) gives [].
  b. Ascending, spec §9 inputs (row 175 reading 2 = 174.974749 as written): no error cell, and every
     value equals spec §9 within half a unit of its printed last digit: BAVG, EMM, EP, RP, RESP, UC, K
     (2 dp), UMM, UP; CLS 'A' exact; REPU exact (0.36 for 25 and 50, 0.21 for the rest). Also assert
     row 175's K is not 2 (> 2.0004) and its NU < 1000000, and every other row's NU === 1000000.
     Summary: CLS 'A', LL === 4, LLW 0, T3W 0, and `warnings` empty or absent.
  c. The same inputs as Descending (current 'DS') give the same row and summary values as (b).
  d. Warnings: a synthetic standard k1 0.01, k2 0, k3 0, k4 0; rows PT 2, 3, 25 with B1=B2=B3=PT.
     Expect class A, LL 4, warnings.LLW.text '2, 3 mm are below the Lower Limit 4 mm' and
     warnings.T3W.text "at 2, 3 mm the standard's U exceeds 1/3 of the allowed error".
  e. Greater-of rule (spec §4): one row where the % test fails but the mm test passes still gets class A
     (e.g. PT 2, B 2.02/2.02/2.02: |e| 0.02 mm ≤ 0.025 while |e%| ≈ 0.99 > 0.5). State the inputs used.
  f. Largest-|e%| run keeps its sign: a row whose largest |e%| run is negative while another run is the
     signed maximum (the old Excel bug) gives the negative EP and the EMM of the same run.
  g. up2 (through REPU or a direct custom-function evaluation): 0.148 → 0.15, 0.14 → 0.14, 0.07 → 0.07,
     0.0731 → 0.074.
If a case cannot be written without an app change, STOP (see Model and effort).

## Task 4 — Report
Write docs/PHASE_63_RESULT.md containing:
  - pre-work output (branch, worktrees, status, node processes with full paths)
  - tests before and after (files / tests / pass, with --testTimeout=30000); tsc before and after;
    `npm run build` after
  - every file created or changed (expected: exactly the two new files above + this RESULT)
  - the per-row table actual vs spec §9 for case b
  - any statement in this prompt or in the spec found wrong (assume there is one and look for it)
  - an owner check in Thai, at most 12 short steps, using the screen labels exactly as they appear in
    the code: (1) the import command, report-only first, then with --apply, using
    `--export CROSSHEAD_TEMPLATE --equipment-type "Universal Testing Machine"` (draft only, harmless
    until Publish — see docs/completed/PHASE_49I_RESULT.md "Do NOT attach…" note); (2) where to see the
    draft; (3) a Test Data check with CAL-DMN-001, r = 0.01, rows 25 mm (25.0018, 25.0022, 25.00232)
    and 50 mm (49.99736, 49.99778, 49.99784), naming the values he must see (CLS A, REPU 0.36 / 0.36,
    Class A, LL 4).

## Constraints
  - Touch ONLY the two new files and the RESULT. Anything else, stop and ask.
  - Do NOT modify existing tests or fixtures. If you think you must, stop and explain.
  - Do NOT change app code, scripts, package.json or Firestore. Do NOT run the import script.
  - Do NOT add dependencies.
  - Do NOT touch any Force template, fixture, record or certificate.
  - Do NOT publish anything; do NOT add a row-limit setting; do NOT add report blocks (Phase 64).
  - Work only in C:\Users\seela\Desktop\LIMS-New. No GitHub, no cloud copy, no commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_63_RESULT.md` แสดงว่า test ใหม่ผ่านทุกข้อ (a–g), test เดิมผ่านครบโดยไม่ถูกแก้, tsc และ build ผ่าน,
   และมีไฟล์ใหม่แค่ 2 ไฟล์ + RESULT
2. คุณตั้งค่าเครื่องมือใน LIMS (Equipment Control) ทั้งสองเครื่อง:

   | | CAL-DMN-001 (cable MFTM1500, S/N 24218) | CAL-DMN-002 (Heidenhain CT 6002, S/N 329 352-02) |
   |---|---|---|
   | Category | DMN | DMN |
   | Reference standard | ✓ | ✓ |
   | Conversion Equation | degree 1, C0 = 0, C1 = 1, Output Unit mm | degree 1, C0 = 0, C1 = 1, Output Unit mm |
   | Constants k1 / k2 / k3 / k4 | 0.0034 / 0.01 / 0.031 / 0.062 | 0.0014 / 0 / 0.0038 / 0 |
   | Traceability | DAkkS | NIMT |

   ผู้ผลิต, ช่วงที่สอบเทียบ (range) และวันครบกำหนด ให้กรอกตามใบ certificate ของเครื่องนั้น
3. Import ตามขั้นตอนใน RESULT (รันแบบรายงานก่อน แล้วค่อย --apply) → เห็น template
   "Crosshead Displacement ASTM E2309" สถานะ **draft** ใน Settings → Recorder Templates (ห้ามกด Publish)
4. ในแท็บ Test Data พิมพ์ 2 แถวตาม RESULT แล้วเห็นค่าตรงตามที่ RESULT บอก
