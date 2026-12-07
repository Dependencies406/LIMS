# Phase 88F — Extensometer: data record PDF template script (+ data-record text blocks)

## Model and effort
**Claude Opus 5.5 · Effort: High**
New files only (one layered fixture, one script, two tests) plus one `package.json` line. The failures are silent: a
wrong block expression prints a plausible wrong qLe, a wrong key prints "-" or nothing, a 25-column table clips a
number. The proof is a gate on the new text blocks (Task 1, against values the planner computed by hand) and a test
that prints the template page by page. High, not Sonnet.
STOP (do not work around) if:
- a Task 1 pinned string differs from what the evaluator gives and you cannot show the expression in this prompt is
  wrong (rather than the code);
- `record.directions.<id>.inputs.<inputId>`, `record.recordInputs.<id>` or `booleanText` do not print as Task 1b
  says, on a committed record AND on a Draft preview;
- any record-table cell would print with "…", or a table font falls below 7 pt, or 20 points of one range do not fit
  on any of that range's three pages together with the texts above and below the table;
- getting a page right needs a change to any app file (renderer, builder, service, types), an existing fixture, an
  existing script or an existing test.

## Context for a fresh session
- Status: `docs/PHASE_88E_STATUS.md` (88E CLOSED 2026-12-06; row 88F; the series rulings on its "Next step" lines:
  S3, E2 = the per-reading gauge-length items belong to this data record). Spec: `docs/EXTENSOMETER_ISO9513_SPEC.md`
  §0, §5 (":111 Data record PDF as Crosshead 65B"), §6 (expected values, Range 1).
- Previous RESULT: `docs/completed/PHASE_88E_RESULT.md` — HEAD f78d7d6 (:43); git status 186 -> 190 lines (§10);
  final suite 333 files / 6100 tests: 6099 passed, 1 failed = `src/pages/__tests__/phase80i3cCorrection.test.tsx`
  timeout under load, 15/15 alone (:225); tsc 0, build 0.
- Owner rulings 2026-12-06 (88F planner chat):
  F1 gauge length printed in full as the Excel RelErr sheet: Le, mean L'e, qLe of each reading 1-3, qLe mean,
     worst |qLe|, class — the template does not compute qLe per reading or worst |qLe| yet, so text blocks are added;
  F2 li / lt printed in mm (as typed / as the certificate), not um;
  F3 the per-range check table of the Excel (mean temperature, 18-28 °C, >= 5 points, spacing, range ratio) is NOT
     printed;
  F4 footer text empty — the owner types the form number in the PDF builder (as 67H);
  F5 the new blocks go in a NEW layered fixture (cert template + new blocks); no existing test changes; the owner
     imports the new export.
  Already ruled: 88D "Data record: no s(q), U', E columns, nothing else added"; X18 / 88E ruling A: CAL-DMN-001 may be
  listed twice in the standards table (accepted).
- The Excel (owner folder `2026-09-10_Extensometer Calibration\Draft\Extensometer Record_Template.xlsm`, read by the
  planner 2026-12-06; **do not open it**): RawData = job info, Preliminary Inspection (8) + Usage Standard Reference,
  Condition, System Information (extensometer / gauge-length / indicator type), Resolution (l_max, l_min, last digit;
  b, a, i; r), Gauge Length table (Le, method, instrument, L'e 1-3), then per range: Direction, Le used, r override,
  r used, points (Nominal, Standard, UUC-Run-n li, STD-Run-n lt), Start / End Temp. RelErr = symbols, ISO Table 2,
  Gauge-Length Error qLe table (Le, Method, L'e 1-3, Mean L'e, qLe 1-3, qLe mean, Worst |qLe|, Class qLe — the class
  is from qLe MEAN, RelErr!M28 uses K28, the same as the template's CG<m>), then per range points (lt1, li1, q1 ...
  q̄, Δq, qb, ares, Point class). UncBudget = per range one wide table.
- Recorder template fixtures (do NOT edit):
  - `src/services/__tests__/fixtures/extensometerIso9513Template.ts`: direction inputs LEU, RU, LE1-3, G<m>A/B/C
    (:160-166); record inputs INS1-8 checkboxes (:86-93), ANALOG (:104), INDIR (:103), SPEC (:102), number inputs
    LMAX, LMIN, LD, AB, AA, AI (:106-148); rounds: entry i = round i+1, per range Run 1 start, Run 1 end, Run 2 start
    ... (:172-177), read per range as columns M_T1..M_T6 (formulas :318-323), so Run n start = M_T(2n-1), end =
    M_T(2n); columns used here: M_NOM, M_STD, M_LI1-3, M_LT1-3, M_Q1-3, M_QAVG, M_DQ, M_QBP, M_X, M_R, M_ARES, M_QL1-3,
    M_CG1-3, M_UB, M_UCAL, M_UA, M_UBS, M_UD, M_URS, M_USTDC, M_UR, M_UAL, M_UL, M_UQ, M_NU, M_K, M_UP, M_UUM,
    M_REPU, M_CPT (FORMULAS :262-361).
  - `src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts`: exports
    `EXTENSOMETER_CERT_REPORT_BLOCKS` and `EXTENSOMETER_CERT_TEMPLATE` (7 text blocks DIRN, GLT, ENV, CLS, COND, REM,
    TYPE, TEXTS :62-84). Text-block grammar seen there: `{...}` placeholders, `"a" if c else "b"`, `FIXED(x, n)`,
    `NUMTEXT(x)`, `col_min(M_NOM)`, `DIR_IN_LEU`, `REC_SPEC`.
- Text functions: `src/modules/recorder/formula/textFunctions.ts:1-16` — FIXED rounds half away from zero and pads
  zeros to n decimals; NUMTEXT writes the value as recorded, no trailing zeros.
- Data keys seen in 67H: `record.recordInputs.<id>` with `booleanText: { true, false }`
  (`scripts/createCrossheadSpeedDataRecordPdfTemplate.ts:485-489`), `record.directions.<id>.remark` (:534); keys are
  resolved as a plain dot path (`src/services/pdfTemplateRenderer.ts:1238-1244`). The 88E test's committed
  direction carries `inputs: direction` (`phase88eExtensometerCertificate.test.ts:303-311`). UNVERIFIED: that
  `record.directions.<id>.inputs.<inputId>` prints the typed text on a committed record and on a Draft preview, and
  that `record.recordInputs.LMAX` prints the typed number text — Task 1b must prove it.
- `recorderTemplateId` on a record table is used by the builder panel only; the renderer reads the record's pinned
  template (`src/modules/pdf-template-builder/types.ts:436-445` comment). Confirm by reading where the renderer
  draws a record table, and say so in the RESULT (the owner re-imports the recorder template; the existing
  certificate PDF template keeps the old id in its tables).
- The pattern to COPY (copy the code, do not import from it): `scripts/createCrossheadSpeedDataRecordPdfTemplate.ts`
  (67H, 760 lines): constants :89-102; parseArgs :109; tables + DataRecordTable :137-247; missingFromRecorderTemplate
  :259; inspectionTexts :271; layout constants :292-303; STATIC_TEXT :306; JOB_INFO_COLUMNS :335; columnPositions
  :358; build function :382 with helpers :386-428, pageFrame :429, recordTable :453, rawDataFront :479,
  rawDataDirection :513, relErrDirection :542, uncBudgetDirection :576, page / performed :589-597; PAGE_DESCRIPTIONS
  :628; the run :640-750; invokedDirectly :752.
  From the 88E script `scripts/createExtensometerCertificatePdfTemplate.ts` copy (not import) RANGE_IDS :107,
  assertRanges :164-184, the ISO 9513 Table 2 header / rows :242-253.
  Allowed imports: exactly those 67H makes from `./createCrossheadCertificatePdfTemplate` (buildPdfTemplateDocument
  and the script types; NOT ascendingAndDescending), plus the app modules 67H imports. Nothing from 67H, 88E or any
  Force script.
- The test harness to COPY: `src/services/__tests__/phase67hCrossheadSpeedDataRecord.test.ts` (1716 lines: hoisted
  :75, FONTS :244, render :551, pageTexts :568, drawnByElement :584, tableCells :593, page builders :661-790,
  tableBottoms :1039, describes :792, :940, :1055). The Extensometer record to COPY:
  `src/services/__tests__/phase88eExtensometerCertificate.test.ts` (mocks :41-148, DMN_001 / STANDARDS / GL_DMN
  :161-174, SPEC_INPUTS :175, TWENTY :193, rowsOf :195, RANGE*_TEMPS :208-211, BASE_RECORD :217, BASE_DIRECTION
  :236, committedDirection :269-311, goldenRecord :329, COMPANY :404, THREE / RANGE2_ROWS / RANGE3_* / ALL_THREE
  :422-434). In the copy, TEMPLATE = the new EXTENSOMETER_DATA_RECORD_TEMPLATE.
- Spec §6 (Range 1): Le 25, readings 25.208 / 25.207 / 25.205, r = 1 um (LD 0.001, LMAX = LMIN), temperatures
  21.7 / 22.4, 22.0 / 22.3, 22.4 / 22.1, q1-q3, q̄, u_b, u_cal, u_std, u_q, ν_eff, k, U table (spec :122-131); known
  nits: ν_eff 400 mm (8741 printed rounded, value 8740.x), u_L last digit (88C F1 / F2).

The problem: there is no data record PDF template for Extensometer, and the template cannot yet print the
per-reading gauge-length error, the worst |qLe|, the run temperatures or r used.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_88F_PROMPT_EXTENSOMETER_DATA_RECORD.md — this file
  - scripts/createCrossheadSpeedDataRecordPdfTemplate.ts — the 67H script, code to copy (do NOT edit)
  - scripts/createExtensometerCertificatePdfTemplate.ts :107, :164-184, :242-253 — to copy (do NOT edit)
  - src/services/__tests__/phase67hCrossheadSpeedDataRecord.test.ts — harness to copy (do NOT edit)
  - src/services/__tests__/phase88eExtensometerCertificate.test.ts — the Extensometer record to copy (do NOT edit)
  - src/services/__tests__/phase88dExtensometerTexts.test.ts :441-452 — verifyTemplate and the block-keys check (copy)
  - the two Extensometer fixtures named in Context (do NOT edit)
  - src/modules/recorder/formula/textFunctions.ts :1-60 — FIXED / NUMTEXT
Do not survey anything else. The anchors above are the map; report any that are off. Work only in the local folder
C:\Users\seela\Desktop\LIMS-New; never GitHub or a cloud copy. Do not commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at f78d7d6. Save the FULL `git status --short` list to a scratch file outside the repo before any
work (88E RESULT §10: 190 lines; since then the 88E files moved to docs/completed/, the STATUS file was renamed and
this prompt was added — explain every difference, do not fail on the number).

## BASELINE — required this time (88E's final run had 1 failure)
Previous RESULT: docs/completed/PHASE_88E_RESULT.md — final 333 files / 6100 tests, 1 failed (phase80i3cCorrection
timeout under load; 15/15 alone), tsc 0.

    $since = (Get-Item docs\completed\PHASE_88E_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

Report the list. Then run npx vitest run --reporter=dot and npx tsc --noEmit once and record the counts as the
baseline. A failing file: run it alone once and report both results; do not change it.

## Task 1 — The gate: the new blocks and the data keys (nothing else starts until this passes)

1a. Create src/services/__tests__/fixtures/extensometerIso9513DataRecordTemplate.ts exporting
    EXTENSOMETER_DATA_RECORD_REPORT_BLOCKS and
    EXTENSOMETER_DATA_RECORD_TEMPLATE = { ...EXTENSOMETER_CERT_TEMPLATE,
      reportBlocks: [...EXTENSOMETER_CERT_REPORT_BLOCKS, ...EXTENSOMETER_DATA_RECORD_REPORT_BLOCKS] }.
    Same id and name ("Extensometer ISO 9513"). Header comment as the cert fixture's (phase, rulings F1-F5, "copied,
    not imported" where it applies). Every new block: kind 'text', columns [], defaultRowCount 0, order 7, 8, ... in
    the order below. Non-ASCII via String.fromCharCode, as the cert fixture. Write the expressions exactly:

    For m = 1, 2, 3 and q<m><X> meaning (DIR_IN_G<m><X> - DIR_IN_LE<m>) / DIR_IN_LE<m> * 100, X in A, B, C:
      GLE<m>  "Gauge-length set <m>: Le"         {"-" if DIR_IN_LE<m> == 0 else NUMTEXT(DIR_IN_LE<m>)}
      GLM<m>  "Gauge-length set <m>: mean L'e"   {"-" if DIR_IN_LE<m> == 0 else FIXED(AVERAGE(DIR_IN_G<m>A, DIR_IN_G<m>B, DIR_IN_G<m>C), 5)}
      GQ<m>A  "Gauge-length set <m>: qLe 1"      {"-" if DIR_IN_LE<m> == 0 else FIXED(q<m>A, 3)}
      GQ<m>B, GQ<m>C likewise with q<m>B, q<m>C ("qLe 2", "qLe 3")
      GQM<m>  "Gauge-length set <m>: qLe mean"   {"-" if DIR_IN_LE<m> == 0 else FIXED(col_max(M_QL<m>), 3)}
      GQX<m>  "Gauge-length set <m>: worst |qLe|" {"-" if DIR_IN_LE<m> == 0 else FIXED(MAX(ABS(q<m>A), ABS(q<m>B), ABS(q<m>C)), 3)}
      GCL<m>  "Gauge-length set <m>: class"      {"-" if DIR_IN_LE<m> == 0 else ("Exempt" if REC_SPEC == 1 else
               ("0.2" if col_max(M_CG<m>) == 1 else ("0.5" if col_max(M_CG<m>) == 2 else ("1" if col_max(M_CG<m>) == 3
               else ("2" if col_max(M_CG<m>) == 4 else "Out of class")))))}
    Block order: GLE1, GLM1, GQ1A, GQ1B, GQ1C, GQM1, GQX1, GCL1, then set 2, then set 3 (24 blocks), then
      RUSED   "r used (um)"                      {NUMTEXT(col_max(M_R))}
      TS1 TE1 TS2 TE2 TS3 TE3  "Run n start / end temperature"  TS<n>: {FIXED(col_max(M_T<2n-1>), 1)}
                                                                 TE<n>: {FIXED(col_max(M_T<2n>), 1)}
    = 31 new blocks, 38 in all.
    (Write the expanded strings in the fixture with small helpers, as the cert fixture does; no string "+" inside a
    placeholder.)

1b. New test src/services/__tests__/phase88fExtensometerDataRecordBlocks.test.ts, written and run FAILING FIRST
    (module not found), then passing:
    - the template: every top-level field but reportBlocks equals EXTENSOMETER_CERT_TEMPLATE; the first 7 blocks equal
      EXTENSOMETER_CERT_REPORT_BLOCKS; 38 blocks, ids in the order above; verifyTemplate(EXTENSOMETER_DATA_RECORD_TEMPLATE) is [] and every block has exactly the keys
      phase88dExtensometerTexts.test.ts :441-452 checks (copy that check);
    - spec §6 Range 1 evaluated with the app's own evaluateMockup (as 88E committedDirection), every block resolves (no
      unresolved, no error) and prints exactly:
        GLE1 25 · GLM1 25.20667 · GQ1A 0.832 · GQ1B 0.828 · GQ1C 0.820 · GQM1 0.827 · GQX1 0.832 · GCL1 1
        set 2 and set 3: all eight blocks "-" · RUSED 1 · TS1 21.7 · TE1 22.4 · TS2 22.0 · TE2 22.3 · TS3 22.4 · TE3 22.1
        and the 7 cert blocks unchanged (DIRN "Range 1: Increasing", GLT "Fixed (Le = 25 mm)", CLS
        "Range 1 (Increasing, 50 to 700 mm): meets class 1 of ISO 9513:2012", COND "As-found; Normal", TYPE "Contact").
    - Range 3 of 88E's three-range case (Le 50, readings 50.01 x3): GLM1 50.01000, GQ1A/B/C 0.020, GQM1 0.020, GQX1
      0.020, GCL1 0.2.
    - SPEC ticked (record SPEC true) with sets 1-3 all 0: all 24 gauge-length blocks "-".
    - a negative case: readings 24.990 / 24.995 / 25.010 on Le 25 -> GQ1A -0.040, GQ1B -0.020, GQ1C 0.040, GQX1 0.040.
    Hand-check (planner): (25.208-25)/25*100 = 0.832; (25.207-25)/25*100 = 0.828; (25.205-25)/25*100 = 0.8199999... ->
    0.820; mean 25.2066667 -> 25.20667, qLe mean 0.826667 -> 0.827, class 1 (<= 1.0).

1c. Data keys, in the same test with the real renderer (harness copied from 67H): one text element each, on a
    committed record built as 88E builds it AND on a Draft preview of the same values:
      record.directions.R1.inputs.G1A -> "25.208" · record.directions.R1.inputs.LE2 -> "0"
      record.recordInputs.LD -> "0.001" · record.recordInputs.LMAX -> "0"
      record.recordInputs.ANALOG with booleanText {true:'Analog', false:'Digital'} -> "Digital" when false
      record.recordInputs.INDIR with booleanText {true:'Indirect', false:'Direct'} -> "Direct" when false
    Record the exact Draft-preview behaviour of an untouched checkbox (absent) in the RESULT. If any key prints other
    than above: STOP.

## Task 2 — The script scripts/createExtensometerDataRecordPdfTemplate.ts (copy the 67H code)
Template name exactly "Extensometer ISO 9513 Data Record", scope 'calibrationDataRecords', A4 landscape, Sarabun
everywhere, the 67H header (logo, address, phone, website, "Page x of y", job-info rows, Reviewer signature image,
dates "MMMM D, YYYY"), footer text EMPTY (ruling F4). Element ids `xd-p<page>-<name>`. Ten pages:
  1 always — Raw Data front:
    "Preliminary inspection": INS1-8, each "Normal"/"Abnormal" (booleanText) + its label read from the recorder
      template record inputs (as 67H inspectionTexts; never typed). Each label prints whole: if one line at 8 pt
      cannot hold it, give that element two lines; never "…". Report which labels took two lines.
    "Condition of Extensometer": COND block (directionId 'R1').
    "System Information": "Extensometer type" TYPE (R1); "Indicator type" ANALOG booleanText Analog/Digital;
      "Gauge-length method" INDIR booleanText Indirect/Direct.
    "Resolution (Procedure 3.8.1)": as typed — "Digital: l_max,obs (10 s) (mm)" LMAX; "l_min,obs (10 s) (mm)" LMIN;
      "Last digit (if max = min) (mm)" LD; "Analog: b pointer width (mm)" AB; "a scale spacing (mm)" AA;
      "i (um/div)" AI (um written with MICRO).
    "Usage Standard Reference": standards-table, columnsLayout 'dataRecord' (as 67H).
  2 / 3 / 4 only when Range 1 / 2 / 3 performed — Raw Data, Range n (title from the template direction label):
    DIRN block; "Gauge-length type:" GLT; "Le used (mm):" inputs LEU; "r override (um, 0 = record-head r):" inputs RU;
    "r used (um):" RUSED.
    Gauge-length readings grid: header Set | Le nominal (mm) | L'e reading 1 (mm) | L'e reading 2 (mm) |
      L'e reading 3 (mm); rows Set 1-3 = record.directions.<id>.inputs.LE<m>, G<m>A, G<m>B, G<m>C (as typed).
    "Start Temp. (°C)" row: TS1-3 over the UUC-Run-n li columns; record table RAW; "End Temp. (°C)" row: TE1-3 under
      the same columns; "Note/Remark": record.directions.<id>.remark (as 67H).
  5 / 6 / 7 only when Range n performed — Relative Error, Range n:
    Gauge-length error grid: header Set | Le (mm) | Mean L'e (mm) | qLe 1 (%) | qLe 2 (%) | qLe 3 (%) | qLe mean (%) |
      Worst |qLe| (%) | Class qLe; rows = GLE<m>, GLM<m>, GQ<m>A-C, GQM<m>, GQX<m>, GCL<m>.
    Record table REL; "Classification:" CLS block; ISO 9513 Table 2 at the foot (copied from 88E, as text).
  8 / 9 / 10 only when Range n performed — Uncertainty Budget, Range n: record table UNC.
Tables (DataRecordTable as 67H; header labels may break at a space with "\n"; widths measured with the real Sarabun
at 7 pt as 67H §2e; no "…", no font below 7 pt):
  RAW  M_NOM, M_STD, M_LI1, M_LT1, M_LI2, M_LT2, M_LI3, M_LT3. Labels: Nominal | Standard | UUC-Run-1 li |
       STD-Run-1 lt | ... Units: mm | - | mm x6. No number format (as typed, ruling F2).
  REL  M_NOM, M_LT1, M_LI1, M_Q1, M_LT2, M_LI2, M_Q2, M_LT3, M_LI3, M_Q3, M_QAVG, M_DQ, M_QBP, M_ARES, M_CPT.
       Labels: Nominal | STD-Run-1 lt | UUC-Run-1 li | q1 (qrb) | ... | q mean | Delta q | qb | ares | Point class
       (rowSpan 2). Units: mm, mm, mm, %, mm, mm, %, mm, mm, %, %, %, um, %.
       Formats: NOM 3; LT, LI 5; Q1-3, QAVG, DQ, QBP 3; ARES significant2; CPT as recorded.
  UNC  M_NOM, M_X, M_STD, M_Q1, M_Q2, M_Q3, M_QAVG, M_UB, M_UCAL, M_UA, M_UBS, M_UD, M_URS, M_USTDC, M_ARES, M_UR,
       M_UAL, M_UL, M_UQ, M_NU, M_K, M_UP, M_UUM, M_REPU, M_CPT (25). Labels: Nominal | Mean lt | Standard | q1 | q2 |
       q3 | q mean | u_b | u_cal | u_A | u_B | u_D | u_r,std | u_std | ares | u_r | u_al | u_L | u_q | v_eff | k | U |
       U | Report U | Point class (rowSpan 2). Units: mm, mm, -, % x16 (q1 .. u_q), -, C.F. 95.45%, %, um, %.
       Formats: NOM 3; X 5; Q1-3, QAVG 3; UB, UCAL, UA, UBS, UD, URS, USTDC, UR, UAL, UL, UQ scientific 3 decimals;
       ARES significant2; NU 0; K 2; UP 5; UUM 2; REPU significant2; CPT as recorded.
  No combining characters and no Greek (Sarabun has no ν): "Mean lt", "q mean", "Delta q", "v_eff".
Run: report-only by default, --apply writes one pdf_templates document; stop if the name exists; stop if the recorder
template lacks any of: blocks DIRN, GLT, CLS, COND, TYPE and the 31 new blocks; the columns above; directions R1-R3
(assertRanges). Print PAGE_DESCRIPTIONS as 67H. Usage line:
  npm.cmd run create:extensometer-data-record -- --recorder-template "Extensometer ISO 9513" [--apply]

## Task 3 — The PDF test src/services/__tests__/phase88fExtensometerDataRecord.test.ts (harness from 67H, record from 88E)
  1. Range 1 only (spec §6): 4 pages "Page x of 4"; nothing missing; every page's text exactly the expected list
     (you write the lists; the values pinned in Task 1b must appear in them; for the table cells compute each expected
     string independently of the renderer and cross-check it against spec §6 where §6 has a value, to §6's printed
     digits — a mismatch beyond the two known nits is a STOP); Sarabun only; logo and signature on every page; no "…".
  2. All three ranges (88E ALL_THREE): 10 pages in the order above, each range's pages show its own values (Range 3
     gauge-length row 50 / 50.01000 / 0.020 ...).
  3. Range 1 and Range 3 without Range 2: 7 pages, no Range 2 page.
  4. 20 points per range (88E TWENTY) on all three pages: fits at 7 pt, no "…", no table runs over the text below it
     (tableBottoms as 67H).
  5. A Draft, not reviewed: Reviewed By / Date and the signature print nothing; report exactly which keys are missing
     data when boxes are untouched.
  6. SPEC ticked, sets 0: Raw Data grid prints the typed zeros, Relative Error grid prints "-" in every cell; GLT
     "Specimen-defined".
  7. The script: report-only writes nothing; --apply writes one document; stops when the name exists; stops naming the
     missing block when a required block is absent (as 67H's script tests).

## Task 4 — package.json
Add one line after "create:extensometer-certificate":
  "create:extensometer-data-record": "tsx scripts/createExtensometerDataRecordPdfTemplate.ts"
(comma on the line before only). Nothing else in package.json.

## Task 5 — Final checks
    npx vitest run --reporter=dot   (whole suite — always)
    npx tsc --noEmit                (always)
    npm run build                   (required — package.json changes)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 6 — Report
Write docs/PHASE_88F_RESULT.md containing: pre-work output with HEAD; the baseline (run, counts, change list); Task
1b failing-first then passing output; Task 1c key results incl. the Draft-preview behaviour; the recorderTemplateId
render check (file:line); every page's element count and which inspection labels took two lines; the measured table
widths and smallest font; Task 3 results per case; final counts; build result; git status before / after with every
line explained; any anchor in this prompt that was off; anything in this prompt that proved wrong. Then an owner
section in THAI, step by step, never skipping: (1) delete the draft "Extensometer ISO 9513" in Settings -> Recorder
Templates (must be draft, id G9mIB4kXStx8iVJftnlT; if not draft, stop and tell the planner); (2) import report-only
then --apply with --file src/services/__tests__/fixtures/extensometerIso9513DataRecordTemplate.ts --export
EXTENSOMETER_DATA_RECORD_TEMPLATE --equipment-type "Extensometer" (show the expected report lines, counted from the
fixture); (3) create:extensometer-data-record report-only then --apply (show the expected report lines); (4) tell
the planner to do the Chrome check. Do NOT tell the owner to delete or re-create the certificate PDF template.

## Constraints
  - Touch ONLY: the new fixture, the two new tests, the new script, package.json (one line), docs/PHASE_88F_RESULT.md.
    Anything else, stop and ask.
  - Do NOT modify existing tests or fixtures. If you think you must, stop and explain.
  - Do NOT add dependencies. Do not run any script against Firestore. Do not commit.
  - Do NOT open the Excel.
  - LF line endings, non-ASCII via String.fromCharCode in code.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
1. RESULT shows pre-work (feature/trace-ui f78d7d6, Vite / node path), the baseline, the gate failing first then
   passing with every pinned string, the data keys proven on committed and Draft, final suite with no new failure,
   tsc 0, build 0, no existing test or fixture changed, only the named files touched.
2. Owner steps done: old draft deleted, data-record template imported (draft), `create:extensometer-data-record --apply`
   wrote `pdf_templates/<id>`.
3. Planner Chrome check (dev server, read-only, tab closed): the Extensometer draft's Report Blocks tab lists 38
   blocks incl. the 7 certificate blocks; PDF Templates lists "Extensometer ISO 9513 Data Record"; in the draft's
   Test Data with the spec §6 Range 1 values, the certificate text still shows the 88D sentences with no [unresolved].
