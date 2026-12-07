# Phase 88C — Extensometer (ISO 9513) recorder template, proven against spec §6

## Model and effort
**Claude Opus 5.5 · Effort: High**
No app code. One new template fixture, one golden test that runs it through the real calculator on job
SCS-CAL-26026, and owner steps — the Phase 67E pattern. The hard part is silent: a wrong class rule or uncertainty
formula prints a plausible wrong class or U on a certificate. The golden test compares every number with spec §6.
**STOP, do not work around:** if `verifyTemplate` refuses any column, function, input or summary field below; if
any §6 value cannot be reached without changing app code; if `DIR_IN_*`, `REC_<number>`, `RSTD_GL_K*`, `STD_K5..K7`,
`DIR_IS_*` or `ENV_TEMP_R13..R18` does not resolve in a row formula of this template; if the 200 mm row prints U
0.077 instead of 0.078 (see Context: lowest margin); if `buildTemplateDocument` drops `directionInputs` or the number
record inputs.

## Context for a fresh session
- Spec (governing): `docs/EXTENSOMETER_ISO9513_SPEC.md` Rev 3 — §0 rulings X1–X22, §1–4, §6. Status:
  `docs/PHASE_88B_STATUS.md`. Audit: `docs/completed/PHASE_88_RESULT.md` §1 rows A, C, D, E, G, H. Previous result:
  `docs/completed/PHASE_88B_RESULT.md` (final 326 files / 5942 tests, 0 failed, tsc 0, build 0, HEAD f78d7d6,
  `git status --short` 158 lines).
- Engine facts used here (anchors from the RESULT files named; 88A edited several of these files, so line numbers
  may have moved — find by name, report the current line):
  - record input `type: 'number'` → `REC_<id>`, blank/non-number refuses commit ("Record input '<label>' needs a
    number.") — 88A RESULT §6; checkboxes `REC_<id>` 1/0; `mustBeTicked` unticked refuses commit
    (`calibrationRecordService.ts` mustBeTicked loop, 88_RESULT C); text inputs are not formula variables.
  - directions = free list `{id, label, enabledBy}`; each enabled direction evaluated alone; `directionInputs` →
    `DIR_IN_<id>` (numbers, blank refuses commit) — 88_RESULT A; `DIR_IS_<directionId>` named in 88_RESULT A
    (unverified — confirm).
  - environment rounds `ENV_TEMP_R{n}` broadcast to rows; `requiredWhen` per checkbox; unticked rounds are absent,
    so read them only inside a lazy ternary (`evaluator.ts` ternary, 88_RESULT G). Pattern: Speed fixture rounds.
  - per-record standard `recordStandards` → `RSTD_<ID>_K<n>`; row standard `STD_K{n}` open-ended
    (`referenceStandardVariables.ts:102`), so DMN K5–K7 read as `STD_K5..K7` — 88_RESULT D, E.
  - built-ins incl. ABS SQRT MAX MIN AVERAGE RSS STDEV TINV INT ROUND LOG10, `or`/`and`, lazy ternary, text `==`;
    aggregates `col_max/min/count/...` and `col_maxgap` (88B). Aggregates do NOT skip an empty cell in a filled row;
    wholly blank rows are dropped (88B RESULT §3.2a). Unused rows of a range must be wholly blank.
  - Phase 62 summary warnings: a number summary field = 1 shows its `warning`, per direction, never blocks.
- Planner recompute (2026-11-29, Python + mpmath outside the repo, exactly the Task 2 formulas, true Student t):
  all 8 §6 rows match to the printed digits; point and apparatus class 0.2; q_Le +0.8267 % → gauge-length class 1;
  range class 1. **Lowest margin: 200 mm**, U = 0.0770041 % with k = TINV(0.0455, 11483) = 2.000219 → printed 0.078;
  with k = 2.000000 it would print 0.077. Largest |qb| per row (not in the spec, planner values):
  29.70, 105.90, 102.84, 180.00, 266.68, 202.38, 216.00, 283.58 µm.
- Owner rulings for this phase (2026-11-29, 88C planner chat), in addition to spec X1–X22:
  - P1 unused number boxes: the technician types 0 = "not used" (Le sets 2–3 and their readings, analog values on a
    digital indicator and vice versa, r override 0 = use the record-head r, all Le inputs 0 when specimen-defined).
  - P2 digital l_max,obs, l_min,obs and last digit are entered in mm; analog b, a in mm, i in µm/div (CP 3.8.1).
  - P3 Direct/Indirect: one checkbox per record.
  - P4 ISO 9513 Table 2 and Table B.1 limits as in Task 2 (owner confirmed against the lab's copy). Rel OR abs passes.
  - P5 the 8 inspection labels are the Excel `Extensometer Record_Template.xlsm` RawData C6–C13 texts (below),
    every check `mustBeTicked`; checks 2 and 5 carry "(tick if N/A)" / "(ติ๊กหากไม่เกี่ยวข้อง)", ticked = Normal or N/A.
  - P6 "Le used" matching no used gauge-length set must make the row an error (commit refused), never a silent value.
  - P7 a specimen-defined record still needs a gauge-length instrument pick (existing LIMS rule, not changed here).
- Out of this phase: certificate text blocks and data-record-only columns (88D), PDF scripts (88E/88F), publishing,
  Template Verification (deferred), any app-code change.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_88C_PROMPT_EXTENSOMETER_TEMPLATE.md — this file
  - docs/EXTENSOMETER_ISO9513_SPEC.md — §0, §1-4, §6 (inputs and expected values)
  - src/services/__tests__/fixtures/crossheadE2658Template.ts — the shape to copy: chars, INS label pattern,
    12 rounds with requiredWhen, recordStandards, custom functions incl. up2, summary warnings (do NOT edit)
  - src/services/__tests__/phase67eCrossheadSpeedTemplate.test.ts — harness to copy (rowsOf, recalc, errorsOf,
    offPrinted, PICKED record standard as the 9th argument of recalculateRecord) (do NOT edit)
  - src/services/__tests__/phase88aRecordNumberInput.test.ts — how a number record input reaches recalculateRecord
    (do NOT edit)
  - src/services/recordRecalculation.ts — recalculateRecord signature only: how directionInputs values and record
    number inputs are passed (read only)
  - src/types/index.ts — RecordInputField, TemplateDirection, directionInputs, RecordStandardSetting, RecorderTemplate
    (read only, find by name)
  - scripts/importRecorderTemplate.ts — buildTemplateDocument and the usage/flags block, for Task 3 g and the owner steps
  - docs/FORMULA_REFERENCE.md — only if a formula rule is unclear
Do not survey anything else. Work only in the local folder C:\Users\seela\Desktop\LIMS-New on this PC; never GitHub
or a cloud copy. Do not commit, and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short > $env:TEMP\p88c_status_before.txt ; (Get-Content $env:TEMP\p88c_status_before.txt).Count
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui at f78d7d6. Uncommitted work is normal; leave it alone. Keep the saved status list
(outside the repo) for the before/after comparison in the RESULT (88A could not explain one line because it did not).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_88B_RESULT.md — final 326 files / 5942 tests, 0 failed, tsc exit 0.
    $since = (Get-Item docs\completed\PHASE_88B_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }
If HEAD equals f78d7d6 AND that list is empty: do NOT run the suite now; the baseline is 88B's final counts; say so
and show the empty list. Otherwise report the list, then run npx vitest run --reporter=dot and npx tsc --noEmit once.

## Task 1 — the gate (nothing else starts until this passes)
Create src/services/__tests__/phase88cExtensometerTemplate.test.ts FIRST, with every expectation in Task 3,
importing EXTENSOMETER_TEMPLATE from the not-yet-written fixture. Run it alone: it must fail because the file does
not exist. Report that run. Then write Task 2 and make it pass. On any STOP condition, stop and report.

## Task 2 — src/services/__tests__/fixtures/extensometerIso9513Template.ts
Export EXTENSOMETER_TEMPLATE and its parts (as the Speed fixture exports its parts). Header comment: what it is,
spec references, owner rulings P1-P7, "copied from crossheadE2658Template.ts, not imported". Every non-ASCII
character (Thai, µ, ′) written with chars(...) / String.fromCharCode, as the Speed fixture.

Top level: id 'extensometer-iso-9513', name 'Extensometer ISO 9513', equipmentTypeId '', roundCount 18,
defaultRowCount 10, allowRowAdd true, recordNumberFormat as Speed with parts ['EXT'], one section
{ id 'M', label 'Measurement' }, standardCategories ['DMN'],
recordStandards [{ id: 'GL', label: 'Gauge-length instrument', categories: ['DMN'] }], status 'draft', version 0,
dates 2026-11-29, createdBy/updatedBy 'phase88c'. No reportBlocks.

Record inputs, in this order (label pattern "English / Thai" as Speed where Thai is given):
  INS1-INS8 checkbox, mustBeTicked, labels verbatim from the owner's Excel (P5):
   1 Moving parts (arms / slides) move smoothly over the full range, no sticking / ชิ้นส่วนเคลื่อนที่ (แขน/สไลด์) เคลื่อนที่ราบรื่นตลอดช่วง ไม่ติดขัด
   2 (Contact type) Knife edges / pins not worn, chipped or bent (tick if N/A) / (ชนิดสัมผัส) คมมีด/หมุดไม่สึก ไม่บิ่น ไม่งอ (ติ๊กหากไม่เกี่ยวข้อง)
   3 Gauge-length pins / setting jig tight, no free play, no abnormal wear / หมุดหรือจิ๊กตั้งระยะเกจแน่น ไม่หลวมคลอน ไม่สึกผิดปกติ
   4 Cables, connectors and insulation undamaged, no corrosion / สายสัญญาณ ขั้วต่อ และฉนวนไม่ชำรุด ไม่มีสนิม
   5 (Non-contact type) Lens / mirror / window clean (tick if N/A) / (ชนิดไม่สัมผัส) เลนส์ กระจก และหน้าต่างสะอาด (ติ๊กหากไม่เกี่ยวข้อง)
   6 Warm-up done per manufacturer (default 15–30 min contact, 30–60 min optical); display stable, no drift or jumps / อุ่นเครื่องตามผู้ผลิต (ปกติ 15–30 นาที ชนิดสัมผัส, 30–60 นาที ชนิดออปติคัล) ค่าแสดงผลนิ่ง ไม่ดริฟต์/กระโดด
   7 Exchangeable parts (blades, extension arms, lens sets) complete per register / ชิ้นส่วนเปลี่ยนได้ (ใบมีด แขนต่อ ชุดเลนส์) ครบตามทะเบียน
   8 Body and exchangeable parts labelled with ID / serial / ตัวเครื่องและชิ้นส่วนเปลี่ยนได้มีป้ายระบุ ID / หมายเลขเครื่อง
  (the dashes in 6 are U+2013.)
  Checkboxes: R1 'Range 1 calibrated', R2, R3; R1DEC 'Range 1 is Decreasing (unticked = Increasing)', R2DEC, R3DEC;
   NC 'Non-contact extensometer (unticked = Contact)'; GLVAR 'Variable gauge length (unticked = Fixed)';
   SPEC 'Gauge length defined by the specimen (no gauge-length check)'; INDIR 'Gauge length checked by the Indirect
   method (unticked = Direct)'; ANALOG 'Analog indicator (unticked = Digital)'; ASLEFT 'As-left, after adjustment
   (unticked = As-found)'.
  Numbers: LMAX 'Digital: l_max,obs over 10 s (mm; 0 if analog)', LMIN 'Digital: l_min,obs over 10 s (mm; 0 if
   analog)', LD 'Digital: last digit (mm; 0 if analog)', AB 'Analog: pointer width b (mm; 0 if digital)',
   AA 'Analog: scale spacing a (mm; 0 if digital)', AI 'Analog: scale interval i (µm/div; 0 if digital)'.
  Texts: CALF 'Calibration factor used'; FOV 'FOV (mm) *'; WD 'Working distance WD (mm) *'; CAM 'Camera / lens &
   magnification *'; MARK 'Marker type *'; FOVLIM 'FOV limits *'; USET 'User settings *'; NOTE 'Note (if any)'.
   (* = non-contact only, type "-" for a contact system, X12.)
Directions: R1 'Range 1' enabledBy R1, R2 'Range 2' enabledBy R2, R3 'Range 3' enabledBy R3.
directionInputs (numbers, every range), in this order: LEU 'Le used (mm)'; RU 'r override (µm, 0 = use the
 record-head r)'; then for m = 1, 2, 3: LE<m> 'Gauge-length set <m>: nominal Le (mm, 0 = not used)',
 G<m>A / G<m>B / G<m>C 'Gauge-length set <m>: reading 1 / 2 / 3 (mm)'. (14 inputs.)
Environment rounds: 18, shape copied from Speed: rounds 1-6 requiredWhen R1, 7-12 R2, 13-18 R3; in each block of 6
 the order is run 1 start, run 1 end, run 2 start, run 2 end, run 3 start, run 3 end; labels as Speed's with
 "Range n". Report the labels used and whether a round asks for humidity (spec: no %RH; if the copied shape forces
 humidity, report it — not a STOP).

Custom functions (codes: 1 = class 0.2, 2 = 0.5, 3 = 1, 4 = 2, 99 = out of class; worst = MAX):
  clsq(q, qb)  '1 if ABS(q) <= 0.2 or ABS(qb) <= 0.6 else (2 if ABS(q) <= 0.5 or ABS(qb) <= 1.5 else
                (3 if ABS(q) <= 1.0 or ABS(qb) <= 3.0 else (4 if ABS(q) <= 2.0 or ABS(qb) <= 6.0 else 99)))'
  clsr(a, r)   '1 if a <= 0.10 or r <= 0.2 else (2 if a <= 0.25 or r <= 0.5 else (3 if a <= 0.50 or r <= 1.0 else
                (4 if a <= 1.0 or r <= 2.0 else 99)))'
  clsa(e, b)   '1 if e <= 0.08 or b <= 0.27 else (2 if e <= 0.20 or b <= 0.67 else (3 if e <= 0.40 or b <= 1.3 else
                (4 if e <= 0.80 or b <= 2.7 else 99)))'
  clsle(q)     '1 if ABS(q) <= 0.2 else (2 if ABS(q) <= 0.5 else (3 if ABS(q) <= 1.0 else (4 if ABS(q) <= 2.0 else 99)))'
  clsname(c)   '"0.2" if c == 1 else ("0.5" if c == 2 else ("1" if c == 3 else ("2" if c == 4 else "Out of class")))'
  up2(x)       copied verbatim from the Speed fixture, with its comment.

Section M typed columns (order 0..7): NOM 'Nominal (mm)' number · STD 'Standard' standard ·
  LI1 'Run 1 extensometer li (mm)' · LT1 'Run 1 standard lt (mm)' · LI2 / LT2 · LI3 / LT3 (all number).
Formula columns, in this order (id · label · expression); n = 1, 2, 3 where shown:
  Qn    'Relative bias run n (%)'            (M_LIn - M_LTn) / M_LTn * 100
  QBn   'Absolute bias run n (µm)'           (M_LIn - M_LTn) * 1000
  QAVG  'Mean relative bias (%)'             AVERAGE(M_Q1, M_Q2, M_Q3)
  DQ    'Spread of relative bias (%)'        MAX(M_Q1, M_Q2, M_Q3) - MIN(M_Q1, M_Q2, M_Q3)
  QBP   'Largest absolute bias (µm)'         M_QB1 if ABS(M_QB1) >= ABS(M_QB2) and ABS(M_QB1) >= ABS(M_QB3) else
                                             (M_QB2 if ABS(M_QB2) >= ABS(M_QB3) else M_QB3)
  LIAVG 'Mean li (mm)'                       AVERAGE(M_LI1, M_LI2, M_LI3)
  X     'Mean lt (mm)'                       AVERAGE(M_LT1, M_LT2, M_LT3)
  RREC  'Record-head resolution (µm)'        REC_AB / REC_AA * REC_AI if REC_ANALOG == 1 else (REC_LD * 1000 if
                                             REC_LMAX == REC_LMIN else ABS(REC_LMAX - REC_LMIN) / 2 * 1000)
  R     'Resolution used r (µm)'             DIR_IN_RU if DIR_IN_RU > 0 else M_RREC
  ARES  'Relative resolution (%)'            M_R / 1000 / ABS(M_LIAVG) * 100
  USTD  'U standard at x (mm)'               MAX(STD_K1, STD_K2 / 100 * M_X)
  BSTD  'Bias standard at x (mm)'            MAX(STD_K3, STD_K4 / 100 * M_X)
  EB    'Expanded bias of apparatus (mm)'    M_BSTD + M_USTD
  CBn   'Bias class run n (code)'            clsq(M_Qn, M_QBn)
  CR    'Resolution class (code)'            clsr(M_ARES, M_R)
  CA    'Apparatus class (code)'             clsa(M_EB / M_X * 100, M_EB * 1000)
  CP    'Point class (code)'                 MAX(M_CB1, M_CB2, M_CB3, M_CR, M_CA)
  CPT   'Point class'                        clsname(M_CP)
  CAT   'Apparatus class'                    clsname(M_CA)
  GMm   'Gauge-length set m mean (mm)'       AVERAGE(DIR_IN_GmA, DIR_IN_GmB, DIR_IN_GmC)        (m = 1, 2, 3)
  QLm   'Gauge-length set m error (%)'       0 if DIR_IN_LEm == 0 else (M_GMm - DIR_IN_LEm) / DIR_IN_LEm * 100
  CGm   'Gauge-length set m class (code)'    0 if REC_SPEC == 1 or DIR_IN_LEm == 0 else clsle(M_QLm)
  CG    'Gauge-length class (code)'          MAX(M_CG1, M_CG2, M_CG3)
  LEM   'Le used: mean reading (mm)'         0 if REC_SPEC == 1 else (M_GM1 if DIR_IN_LEU == DIR_IN_LE1 and DIR_IN_LE1 > 0
                                             else (M_GM2 if DIR_IN_LEU == DIR_IN_LE2 and DIR_IN_LE2 > 0 else (M_GM3 if
                                             DIR_IN_LEU == DIR_IN_LE3 and DIR_IN_LE3 > 0 else <ERR>)))
  LES   'Le used: s of 3 readings (mm)'      the same shape with STDEV(DIR_IN_GmA, DIR_IN_GmB, DIR_IN_GmC) per set
  UGLC  'u gauge-length instrument (%)'      0 if REC_SPEC == 1 else MAX(RSTD_GL_K1, RSTD_GL_K2 / 100 * M_LEM) / 2 / M_LEM * 100
  UGLR  'u gauge-length repeatability (%)'   0 if REC_SPEC == 1 else M_LES / SQRT(3) / M_LEM * 100
  UL    'u_L gauge length (%)'               RSS(M_UGLC, M_UGLR)
  Tj    'Range temperature j (deg C)'        j = 1..6: ENV_TEMP_R<j> if DIR_IS_R1 == 1 else (ENV_TEMP_R<j+6> if
                                             DIR_IS_R2 == 1 else ENV_TEMP_R<j+12>)
  TAVG  'Mean temperature (deg C)'           AVERAGE(M_T1, M_T2, M_T3, M_T4, M_T5, M_T6)
  TMAX  / TMIN                               MAX(...) / MIN(...) of the same six
  TW    'Temperature out of limits'          1 if M_TMIN < 18 or M_TMAX > 28 or M_TMAX - M_TMIN > 2 else 0
  UB    'u_b repeatability (%)'              STDEV(M_Q1, M_Q2, M_Q3) / SQRT(3)
  UCAL  'u_cal standard (%)'                 M_EB / 2 / M_X * 100
  UA    'u_A temperature (%)'                STD_K5 * ABS(M_TAVG - STD_K6) / SQRT(3)
  UBS   'u_B standard (%)'                   M_USTD / M_X * 100 / SQRT(3)
  UD    'u_D (0: lt used as read)'           0
  URS   'u_r,std standard resolution (%)'    STD_K7 / 1000 / M_X * 100 / (2 * SQRT(3))
  USTDC 'u_std combined standard (%)'        RSS(M_UCAL, M_UA, M_UBS, M_UD, M_URS)
  UR    'u_r resolution (%)'                 M_ARES / (2 * SQRT(3))
  UAL   'u_al alignment (%)'                 (0.0175**2 / 2 - 0.0175**4 / 24) * 100 / SQRT(3)
  UQ    'u_q combined (%)'                   RSS(M_UR, M_UB, M_USTDC, M_UL, M_UAL)
  NU    'Effective DoF'                      1000000 if M_UB**4 / 2 + M_UGLR**4 / 2 == 0 else
                                             MIN(1000000, M_UQ**4 / (M_UB**4 / 2 + M_UGLR**4 / 2))
  K     'Coverage factor k'                  TINV(0.0455, M_NU)
  UP    'U expanded (%)'                     M_K * M_UQ
  UUM   'U expanded (µm)'                    M_UP * ABS(M_X) / 100 * 1000
  REPU  'Reported U (%)'                     up2(M_UP)
(8 typed + 65 formula = 73 columns.) No numberFormat on any column. <ERR> (P6): use the shortest expression the
engine evaluates to an ERROR cell that refuses commit (e.g. 1 / 0); prove it in Task 3 e; if no expression the
validator accepts does that, STOP and report.
Summary fields (per range):
  CLSN 'Range class (code)'   number  MAX(col_max(M_CP), col_max(M_CG))
  CLS  'Range class'          text    clsname(SUMMARY_CLSN)
  W5   'Fewer than 5 points'  number  1 if col_count(M_NOM) < 5 else 0      warning "fewer than 5 points in this range"
  W20  'More than 20 points'  number  1 if col_count(M_NOM) > 20 else 0     warning "more than 20 points in this range"
  WGAP 'Point spacing'        number  0 if col_count(M_NOM) < 2 else (1 if col_maxgap(M_NOM) > (col_max(M_NOM) -
                                      col_min(M_NOM)) / 3 else 0)
                                      warning "a gap between neighbouring points is more than 1/3 of the range width"
  W10  'Range ratio'          number  0 if col_min(M_NOM) <= 0 else (1 if col_max(M_NOM) / col_min(M_NOM) > 10 else 0)
                                      warning "largest / smallest nominal is more than 10: split this range (ISO 9513 8.3.3)"
  WT   'Temperature'          number  col_max(M_TW)
                                      warning "temperature outside 18-28 deg C, or max - min more than 2 deg C"
If the engine forces a different spelling, STOP and report.

## Task 3 — the test (phase88cExtensometerTemplate.test.ts)
Harness copied from phase67e. Row standard CAL-DMN-001 on every row, unit 'mm', constants k1 0.0034, k2 0.01,
k3 0.031, k4 0.062, k5 0.0023, k6 21.2, k7 0.01. GL picked = CAL-DMN-001 with the same constants (9th argument).
INS1-8 ticked. "Base inputs": R1 ticked only; LMAX 0, LMIN 0, LD 0.001, AB 0, AA 0, AI 0; ANALOG, SPEC unticked;
direction R1: LEU 25, RU 0, LE1 25, G1A 25.208, G1B 25.207, G1C 25.205, LE2..G3C all 0; rounds 1-6 =
21.7, 22.4, 22.0, 22.3, 22.4, 22.1; the 8 §6 rows (NOM, LI1, LT1, LI2, LT2, LI3, LT3 in the spec's order).
  a. verifyTemplate(EXTENSOMETER_TEMPLATE) is []. 73 section-M columns in the Task 2 order, 14 directionInputs,
     3 directions, 18 rounds, recordStandards and standardCategories as Task 2, INS1-INS8 all mustBeTicked, the
     6 number inputs have type 'number'.
  b. Base inputs: errorsOf empty; every row matches spec §6 to its printed digits (offPrinted): Q1, Q2, Q3, QAVG,
     UB, UCAL, USTDC, UQ, K (2.00), UP; TRUNC(NU) equals the spec's ν_eff; REPU equals the printed U within 1e-9;
     CPT and CAT '0.2'; QBP equals the planner values in Context to 2 dp. Common values to the spec's digits:
     UA 0.0012615, UAL 0.0088405, UL 0.0075977, UGLC 0.006744, UGLR 0.003499, QL1 0.8267, CG 3, R 1.
     Summary: CLSN 3, CLS '1', W10 1, W5 0, W20 0, WGAP 0, WT 0; only the W10 warning text shows.
  c. Resolution routes give the base values (toEqual on every row): (i) LD 0.005, RU 1; (ii) ANALOG ticked,
     LD 0, AB 0.1, AA 1, AI 10.
  d. The base data as Range 2 only (R2 ticked, rounds 7-12) and as Range 3 only (rounds 13-18), with R2DEC / R3DEC
     ticked: rows and summary equal Range 1's (toEqual).
  e. Gauge length: (i) SPEC ticked, LEU and all LE/G inputs 0 → UGLC, UGLR, UL, CG all 0, no errors, CLS '0.2';
     (ii) LEU 30 (no set matches) → LEM is an error on every row and errorsOf is not empty (P6), and the same
     error kind blocks commit (cite the commit check that refuses it); (iii) set 2 used for the class: LE2 25.5,
     G2A/B/C 25.9 → QL2 1.5686…, CG2 4, CLS '2'; (iv) GL picked = a caliper with k1 0.0063, k2 0 → UGLC 0.012497 (4 s.f.).
  f. Classes, one synthetic row NOM 10, LT 10 all runs, base resolution: LI 10.03 all runs → CB1 2, CA 3, CP 3,
     CPT '1', CAT '1'; LI 10.25 all runs → CPT 'Out of class'.
  g. Warnings: rows 50, 100, 700 of §6 only → W5 1, WGAP 1, W10 1; round 1 = 17.9 → WT 1; rounds 1-6 = 21.0, 23.5,
     22, 22, 22, 22 → WT 1.
  h. buildTemplateDocument(EXTENSOMETER_TEMPLATE, 'eqt', 'uid', () => 'ts'): name 'Extensometer ISO 9513',
     73 section-M columns, 18 rounds, recordStandards as Task 2, 14 directionInputs, the 6 number inputs kept.
  i. Owner check (Task 4 step 5): base inputs with only the 50 and 700 rows → REPU 0.078 and 0.077, CPT '0.2',
     CLS '1', warnings W5, WGAP, W10 = 1.

## Task 4 — owner steps (write them in the RESULT, in Thai; do NOT run anything against Firestore)
  1. Settings → Equipment Types: new type "Extensometer", prefix EXT, running number set so the next certificate is
     SCS-EXT-26002 (X20); check first that no type already uses EXT.
  2. Equipment Control → category DMN: register the caliper (Mitutoyo CD-12"ASX, cert ML26-4021, Capacity as on its
     certificate), constants K1 0.0063, K2 0 (X17); NOT a reference standard, no equation (88_RESULT J).
  3. CAL-DMN-001 and CAL-DMN-002: first check each has exactly K1-K4; then add K5 α, K6 T_std, K7 res_std:
     DMN-001 0.0023 / 21.2 / 0.01; DMN-002 0.00001 / 20.7 / 0.01 (spec §2, X19). If one already has a K5, stop and
     tell the planner.
  4. Exact PowerShell commands (npm.cmd, real flags quoted from importRecorderTemplate.ts): report-only import of
     extensometerIso9513Template.ts / EXTENSOMETER_TEMPLATE with --equipment-type "Extensometer" and --by his email,
     the report lines he should see, then the same with --apply.
  5. Recorder Templates → "Extensometer ISO 9513" (draft) → Test Data: tick Range 1 and the 8 checks; LD 0.001 and
     the other five numbers 0; gauge-length instrument CAL-DMN-001; Range 1 inputs as Task 3 base; the 6
     temperatures; rows 50 and 700 of §6 with CAL-DMN-001 → Reported U 0.078 and 0.077, point class 0.2, range
     class 1, warnings: fewer than 5 points, point spacing, ratio > 10. Do not tell him to publish (after 88D).

## Task 5 — Final checks
    npx vitest run --reporter=dot      (whole suite)
    npx tsc --noEmit
    npm run build                      not required — only a new test and a new fixture that nothing in the app imports
tsconfig excludes __tests__, so also type-check the two new files with a scratch tsconfig OUTSIDE the repo (as 67E).
Read only each run's summary. If anything fails, list the failing files, run each alone once, report both; change nothing.

## Task 6 — Report
Write docs/PHASE_88C_RESULT.md containing:
  - pre-work output with HEAD; the baseline (carried with the empty list, or run);
  - the failing-first run of Task 1;
  - the input / direction-input / round / column / function / summary tables as written, every deviation from
    Task 2 with the reason, the <ERR> expression chosen, and the 8 INS labels as decoded strings (planner compares
    them with the Excel);
  - one line per §6 row: app values vs spec (Q1-3, QAVG, UB, UCAL, USTDC, UQ, NU, K to 6 dp, UP to 7 dp, REPU, classes);
  - whether the record page asks for a UUC resolution that this template does not read (look only, report);
  - final counts; tsc; scratch tsc; build not run (reason);
  - git status --short after, compared line by line with the saved before list: every added line explained
    (expected: the fixture, the test, this RESULT; the status file and this prompt are already counted or modified);
  - the Task 4 steps (Thai);
  - anything in this prompt that proved wrong.
In docs/PHASE_88B_STATUS.md add one row after 88B: "88C | Extensometer recorder template (fixture + golden test) |
Built, awaiting planner verification". Change nothing else in it.
Housekeeping: list every file in the docs/ root; do not move anything.

## Constraints
  - Touch ONLY: the new fixture, the new test, docs/PHASE_88C_RESULT.md, and the one status row. Anything else, stop and ask.
  - Do NOT edit any existing fixture or test. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT change engine, renderer, service, page or script code.
  - Do NOT run the import script, publish, archive, or touch Firestore.
  - Do NOT commit, push, or move work to GitHub or any cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_88C_RESULT.md` shows the new test green (a–i), the whole suite at 327 files with no failing test,
   tsc 0, scratch tsc 0, and only the two new files (+ RESULT, status row) added — every git status line explained.
2. The owner does Task 4 steps 1–4 and, in Test Data (step 5), sees Reported U 0.078 (50 mm) and 0.077 (700 mm),
   point class 0.2, range class 1, and the three warnings.
