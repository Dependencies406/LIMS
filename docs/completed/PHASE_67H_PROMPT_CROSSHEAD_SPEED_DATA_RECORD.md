# Phase 67H — Script that creates the Crosshead Speed data-record PDF template (as the Excel sheets)

## Model and effort
**Claude Opus 5.5 · Effort: High**
New files only: one admin script, one test, one `package.json` line. No app code changes. It is the Displacement
Phase 65B data record applied to Speed, with tables the owner re-ruled for this phase. The failures are silent: a wrong
key, a clipped cell, a wrong number format or a table running over the next text still produces a PDF, only a wrong
record. The proof is a test that prints the template with the SCS-CAL-26040 speed record and compares every printed
string, page by page, with the lists in this prompt.
**STOP rather than work around it** if any of these happens:
- a data key, block or column below does not resolve on a committed record or on a draft preview;
- a printed string differs from this prompt's lists, and no fact in this prompt explains the difference;
- a page cannot hold 20 points per direction plus its texts with every record-table text at 7 pt, without "…";
- getting a page right would need a change to any app file (renderer, builder, service, types), a fixture or an
  existing script;
- you would have to edit an existing test.

## Context for a fresh session
- Status: `docs/PHASE_67G_STATUS.md` (row 67H). Spec: `docs/CROSSHEAD_E2658_SPEC.md` §3, §4, §5, §7, §8.
- Previous RESULTs (all in `docs/completed/`):
  - `PHASE_65B_RESULT.md`: the Displacement data record this phase copies; its gate (§2) and test method;
  - `PHASE_67E_RESULT.md` §3: the speed recorder template, its 46 columns and ids;
  - `PHASE_67F_RESULT.md`: columns 46–48 RESM / RESP / SD and the 11 report blocks (RES, DTS1–3, DTE1–3 among them);
  - `PHASE_67G_RESULT.md`: the speed certificate script and its test harness;
  - `PHASE_67C_RESULT.md`: the stopwatch line in the 'dataRecord' standards table ("n/a" / "None" by line kind).
- The planner read the Excel (`docs/reference/Example-Crosshead Speed.xlsb`, sheets Raw Data, Relative Error and
  Uncertainty Budget) on 2026-11-03. Its texts are written out below. **Do not open the Excel.**

Verified facts. The planner read these on 2026-11-03. Locate each one by its content if the line has moved:
- **The pattern to copy:** `scripts/createCrossheadDataRecordPdfTemplate.ts` (65B, 745 lines).
  - imports from the 64C script `:63-73`; `REQUIRED_BLOCK_IDS` `:93`; `INSPECTION_INPUT_IDS` `:96`; `parseArgs` `:108`;
  - `DataRecordTable` `:143-150`; the three tables `:152-228`; `missingFromRecorderTemplate` `:242`; `inspectionTexts` `:254`;
  - layout constants `:275-286` (LEFT 20, BODY_WIDTH 802, TEXT_SIZE 8, TABLE_SIZE 7, LINE 11, SMALL_LINE 10,
    CELL_PADDING 4, DATE_COLUMN 76); `STATIC_TEXT` `:289-302`; `JOB_INFO_COLUMNS` `:316-332`; `columnPositions` `:339`;
  - inside `buildCrossheadDataRecordPdfTemplate` `:363`: helpers `:367-407`, `pageFrame` `:410`, `recordTable` `:434`,
    `rawDataFront` `:460`, `rawDataDirection` `:494`, `relErrDirection` `:522`, `uncBudgetDirection` `:556`,
    `page` / `performed` `:569-577`, the return `:589`;
  - `ScriptOutcome` `:605`, `PAGE_DESCRIPTIONS` `:613`, `createCrossheadDataRecordPdfTemplate` `:627-698`, `main` `:700`,
    the `invokedDirectly` guard `:737`.
  - **Copy its layout code. Do not import from it** (as 67G copied, never imported, the Displacement layout).
- **What to import:** from `scripts/createCrossheadCertificatePdfTemplate.ts`, unchanged, as 67G does
  (`createCrossheadSpeedCertificatePdfTemplate.ts:71-78`): `ascendingAndDescending` `:162`, `buildPdfTemplateDocument`
  `:541`, the types `ScriptDocSnapshot` `:119`, `ScriptDb` `:124`, `ScriptOptions` `:133`, `ScriptOutcome` `:565`.
  Import nothing from the 67G script or any Force script.
- **The 67G class table** to reuse as text (copy it, do not import): `createCrossheadSpeedCertificatePdfTemplate.ts`
  `CLASS_TABLE_HEADER` `:222`, `CLASS_TABLE_ROWS` `:227`:
  header "Class of | Relative Error | Relative Repeatability", "Machine | % | %"; rows A–F "± 0.5 … ± 20.0".
- **The test harness to copy:** `src/services/__tests__/phase65bCrossheadDataRecordPdfTemplate.test.ts` (1604 lines):
  hoisted mocks `:73`, `render` `:511`, `pageTexts` `:528`, `drawnByElement` `:544`, `tableCells` `:553`,
  the expected-list builders `:622-749`, `tableBottoms` `:970`, describes 1–6 at `:751`, `:875`, `:986`, `:1003`, `:1102`,
  `:1414`; real Sarabun loaded from `public/fonts` (`:242`, `:448`).
- **The speed record to copy:** `src/services/__tests__/phase67gCrossheadSpeedCertificate.test.ts`:
  `TEMPLATE = CROSSHEAD_SPEED_CERT_TEMPLATE` `:166`, `STANDARDS` (DMN K1–K4 0.0034 / 0.01 / 0.031 / 0.062) `:169`,
  `SW_CONSTANTS` / `PICKED` `:174-181`, `SPEC_INPUTS` `:183`, `TWENTY` `:198`, `rowsOf` `:200`, `environment` `:230`,
  `committedDirection` `:240-277`, `STOPWATCH` (CAL-ELC-001 "Digital Stopwatch", capacity "10 h", S/N 2O0140, due
  15 Mar 2027) `:283`, `goldenRecord` `:299-372`, `COMPANY` `:374`.
  - The 67G goldenRecord has **no `recordInputs`** and status 'approved'. Add `recordInputs: { ...ALL_TICKED }` and
    status 'reviewed', as 65B goldenRecord does (`phase65b…test.ts:338-348`).
- **The recorder template:** `src/services/__tests__/fixtures/crossheadE2658CertificateTemplate.ts`,
  `CROSSHEAD_SPEED_CERT_TEMPLATE` (49 columns, 11 blocks; 67F RESULT). Column ids used here (67E RESULT §3):
  - typed: S, STD, ST1, EN1, TM1, ST2, EN2, TM2, ST3, EN3, TM3;
  - formulas: V1–V3, VAVG, E1P–E3P, EMAX, REP, CLS, SD, USD, UCALD, UDRD, UBSD, UCALT, UDRT, UBST, URSS, URST, UC, NU,
    K, UP, CMC, REPU, RESM, RESP.
  - Record inputs INS1–INS6 come from `CROSSHEAD_SPEED_RECORD_INPUTS` in `fixtures/crossheadE2658Template.ts`.
- **Number formats:** `RecordTableColumnNumberFormat` `{ decimals, scientific?, mode? }` in
  `src/modules/pdf-template-builder/types.ts`; a column with no entry prints the stored value as recorded
  (65B RESULT §2b: PT and CMC). Unverified for positions with 6 decimals; Task 1b confirms.
- **Standard names:** a record table prints a 'standard' cell as "CAL-DMN-001 - Digital Indicator" with this snapshot
  (65B RESULT §2a). **Standards table, 'dataRecord' layout:** thermometer, then stopwatch, then DMN (67C RESULT a);
  the stopwatch line prints "n/a" / "None" (67C RESULT b).

Owner decisions for 67H (2026-11-03, this chat; carried over from 65B where not re-ruled):
- The layout copies the Displacement data record (65B): the header from Company settings with "Page x of y", the
  job-info rows with Cal. Date on every page and the Reviewer's signature image, the empty footer, Sarabun everywhere,
  A4 landscape, every date "September 11, 2026".
- Pages: 1 front (always); 2/3 Raw Data AS/DS; 4/5 Relative Error AS/DS; 6/7 Uncertainty Budget AS/DS. 7 pages for
  both directions, 4 for one.
- **Ruling 1 — Raw Data prints the positions and times exactly as the technician typed them** (no rounding).
- **Ruling 2 — Relative Error:** the Excel's single "Relative Error" column (a signed MAX) is replaced by
  **Largest |Error|** (EMAX) and **Relative Repeatability** (REP), the two class criteria.
- **Ruling 3 — the class table** at the foot of each Relative Error page is the 67G certificate table
  (Class | Relative Error % | Relative Repeatability %, A–F), not the Excel's A–D table.
- **Ruling 4 — Uncertainty Budget: 17 columns** (spec §5, all in %), no U_std / Bias_std columns.
- The unit is the literal "mm/min" / "mm" / "s" / "%". NEVER "{DIR_UNIT}". No RSTD_ name is read by any element
  (67B note: PDF render does not see RSTD_; the record table reads the frozen row values only).

The problem this phase fixes: no data-record PDF template exists for Crosshead Speed. The owner wants a script to
create it, ready to use.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_67H_PROMPT_CROSSHEAD_SPEED_DATA_RECORD.md — this file (facts, rulings, page plan, expected text)
  - scripts/createCrossheadDataRecordPdfTemplate.ts — the whole file; the pattern to copy
  - scripts/createCrossheadSpeedCertificatePdfTemplate.ts :58-80, :199-236 — imports and the class table text
  - scripts/createCrossheadCertificatePdfTemplate.ts :119-180, :524-580 — what you import
  - src/services/__tests__/phase65bCrossheadDataRecordPdfTemplate.test.ts — the harness and the describes you mirror
  - src/services/__tests__/phase67gCrossheadSpeedCertificate.test.ts :1-400 — the speed record
  - src/services/__tests__/fixtures/crossheadE2658Template.ts, fixtures/crossheadE2658CertificateTemplate.ts
  - src/modules/pdf-template-builder/types.ts — RecordTableColumnNumberFormat, RecordTableHeaderRow, StandardsTableElement
Do not survey other files. If you need one, name it in the RESULT and say why. Work only in the local folder
C:\Users\seela\Desktop\LIMS-New, never on GitHub or a cloud copy. Do not commit, and do not ask for a commit or a
clean tree.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm that nothing runs from LIMS-New-Backup (it is nested INSIDE the project).
Expected branch: feature/trace-ui. Uncommitted work is normal. Save `git status --short` before and after.
Baseline: run `npx.cmd vitest run --testTimeout=30000` (not `npm test`, which writes test-results/). 67G RESULT says
263 files / 4730 tests, exit 1 only from the known worker RPC timeout. Known load-flaky: phase65a2RecordDateFormat
(slow font loading), JobAssignmentModal. Keep the FULL output of every suite run in a scratch file (no
Select-Object -Last) and name any failing test. Run the suite, tsc and build one after another, never at the same time.

## Task 1 — Gate (nothing else starts until this is reported)
Answer each with file:line evidence and a scratch run outside the repo, as 65B §2 did:
  a. Every key, block and column of the page plan resolves on a committed speed record (CROSSHEAD_SPEED_CERT_TEMPLATE,
     both directions, SPEC_INPUTS on CAL-DMN-001, stopwatch CAL-ELC-001 picked, r 0.01 mm/min, rounds 1-12 = 26.4,
     INS1-6 ticked) and on a draft preview.
       - missingData for a draft that has not been reviewed is [].
       - For a draft whose INS boxes were never touched, it is exactly record.recordInputs.INS1 … INS6.
       - The standard cell prints "CAL-DMN-001 - Digital Indicator".
  b. On the 2 mm/min row, with the formats of Task 2, these print exactly:
       S (no entry) "2"     ST2 (no entry) "3.014456"     TM1 (no entry) "239.96"     V3 {5} "2.00830"
       RESM {0,'uucResolution'} "0.01"     RESP {5} "0.50000"     E1P {5} "-0.04390"     EMAX {5} "0.41328"
       USD {5, scientific} "1.20322E-01"     UCALT {5, scientific} "9.00000E-07"     NU {5, scientific} "7.12092E+01"
       K {2} "2.04"     UP {5} "0.59836"     CMC (no entry) "0.35"     REPU {0,'significant2'} "0.60"
     and on the 5 mm/min row TM3 (no entry) prints "60.1". Report what the record holds for a typed position or time
     (a number or the typed text) and what a technician's "60.10" would print. Report only; do not change anything.
  c. The standards table ('dataRecord', dueDateFormat 'MMMM D, YYYY') prints, in order:
       CAL-TMP-001 | Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 °C | n/a | None | December 4, 2026
       CAL-ELC-001 | Digital Stopwatch / S/N 2O0140 / 10 h | n/a | None | March 15, 2027
       CAL-DMN-001 | Digital Indicator / S/N DMN-SN-001 / 0–300 mm | Digital Indicator: y=0.000E+00 + 1.000E+00x (mm→mm) | None | December 16, 2026
     (the 65B list at phase65b…test.ts:643-650 plus the 67C stopwatch line; unverified as a whole until you print it).
  d. The record-table renderer accepts the Relative Error header (2 rows, "Class of\nMachine" rowSpan 2) and the
     four-row Uncertainty Budget header as written in Task 2.
  e. Measured with the real Sarabun at 7 pt, 20 rows: the widest body cell and header label of every column of the
     three tables against the widths you chose. Report the percents and the cell font each table draws at. The
     Uncertainty Budget (17 columns, "1.20322E-01"-wide cells) is the risk: if any table needs a font under 7 pt, a
     wrap in a body cell, or "…", STOP and report the shortfall per column; the owner decides.
  f. Measured: the Relative Error page holds, top to bottom, the title line, the table (header + 20 rows), and the
     class table with the Remark and Reference lines beside it (Task 2), all above y 580. Report the heights.
STOP and report if any answer contradicts this prompt.

## Task 2 — The template (scripts/createCrossheadSpeedDataRecordPdfTemplate.ts, new)
Export `buildCrossheadSpeedDataRecordPdfTemplate(recorderTemplate)` taking `{ id, name, directions, recordInputs }` and
returning Omit<PdfTemplate,'id'>:
  - name "Crosshead Speed ASTM E2658 Data Record";
  - description naming 'Crosshead Speed ASTM E2658 Data Record' for the recorder template, "Created by script (Phase 67H).";
  - scope 'calibrationDataRecords', A4 landscape, 7 pages; ids `sd-p<page>-<name>`, pages `sd-page-<n>`; top-level
    `elements` = page 1's.
Direction ids from the imported ascendingAndDescending(). The six inspection texts are the recorder template's
INS1–INS6 labels, read from `recordInputs` when the script runs; throw, naming the missing ids, if any is absent. No
Thai is typed in the script. Every non-ASCII character the script types is written with String.fromCharCode
(° 0x00b0, ± 0x00b1, √ 0x221a, × 0x00d7).
Copy from 65B: the constants, helpers, pageFrame (JOB_INFO_COLUMNS with the same keys and widths), recordTable
(custom percents, overflow wrap 2, 7 pt, border 0.5, Sarabun styles), rawDataFront and the class-table line style.

Page 1 (always): exactly as 65B rawDataFront (Preliminary / inspection, INS1-6 with booleanText Normal/Abnormal and the
template labels, "Condition of Machine" "Normal", "Usage Standard Reference", the standards table 'dataRecord',
dueDateFormat 'MMMM D, YYYY', 8 pt, Sarabun, y 192, height 350).

Pages 2 / 3 (AS / DS performed), Raw Data — as 65B rawDataDirection, with:
  - "Measurement Results:" (bold), the direction name (bold), RES (block, this direction);
  - "Start Temp. (°C)" in the Standard column, with DTS1, DTS2, DTS3 directly over Ini. Pos. 1, 2, 3;
  - RAW_DATA_TABLE, sized for 20 points;
  - "End Temp. (°C)" in the Standard column, with DTE1, DTE2, DTE3 directly under the table box, under End. Pos. 1, 2, 3;
  - "Note/Remark" with record.directions.<id>.remark (blank prints nothing).

Pages 4 / 5 (AS / DS performed), Relative Error:
  - "Relative Error:" (bold), then the direction name (bold);
  - REL_ERR_TABLE, sized for 20 points;
  - under it, at the left, the class table, 7 pt, in the 65B line style (top, under the header, bottom lines):
      header 1: "Class of" | "Relative Error" | "Relative Repeatability"
      header 2: "Machine" | "%" | "%"
      A | ± 0.5 | ± 0.5 · B | ± 1.0 | ± 1.0 · C | ± 2.0 | ± 2.0 · D | ± 5.0 | ± 5.0 · E | ± 10.0 | ± 10.0 · F | ± 20.0 | ± 20.0
    (Class column 60 pt, the other two 100 pt each; 8 rows of 10 pt)
  - to the right of the class table, top-aligned with it, 7 pt, one line each:
      "Remark: Resolution is not criteria for classification when speed application only, is verified." (the Excel's
      text, unchanged)
      "Reference: ASTM E2658"

Pages 6 / 7 (AS / DS performed), Uncertainty Budget:
  - "Uncertainty Budgets (let weighting factor (c) = 1)" (bold; the Excel's "Uncetainty" corrected), the direction
    name (bold);
  - UNC_BUDGET_TABLE, sized for 20 points.

Do NOT use checkbox, chart or treb-table elements.

Tables (export them, as DataRecordTable). Choose the percents yourself (Task 1e). A header label wider than its column
breaks with "\n" at a space, so the header font never shrinks; no character is added or dropped.
  RAW_DATA_TABLE
    columns M_S M_STD M_ST1 M_EN1 M_TM1 M_V1 M_ST2 M_EN2 M_TM2 M_V2 M_ST3 M_EN3 M_TM3 M_V3
    header 1: "Speed Setting" | "Standard" | "Ini. Pos. 1" | "End. Pos. 1" | "Time 1" | "Speed Rate 1" |
              "Ini. Pos. 2" | "End. Pos. 2" | "Time 2" | "Speed Rate 2" | "Ini. Pos. 3" | "End. Pos. 3" | "Time 3" | "Speed Rate 3"
    header 2: "mm/min" | "-" | "mm" | "mm" | "s" | "mm/min" | "mm" | "mm" | "s" | "mm/min" | "mm" | "mm" | "s" | "mm/min"
    format: M_V1 M_V2 M_V3 {decimals 5}; every other column no entry (ruling 1: as typed)
  REL_ERR_TABLE
    columns M_S M_RESM M_V1 M_V2 M_V3 M_VAVG M_RESP M_E1P M_E2P M_E3P M_EMAX M_REP M_CLS
    header 1: "Speed Setting" | "Machine Resolution" | "Actual Speed 1" | "Actual Speed 2" | "Actual Speed 3" |
              "Speed Rate Average" | "Relative Resolution" | "Relative Error 1" | "Relative Error 2" |
              "Relative Error 3" | "Largest |Error|" | "Relative Repeatability" | "Class of Machine" rowSpan 2
    header 2: "mm/min" | "mm/min" | "mm/min" | "mm/min" | "mm/min" | "mm/min" | "%" | "%" | "%" | "%" | "%" | "%"
    format: M_RESM {0,'uucResolution'}; M_V1 M_V2 M_V3 M_VAVG M_RESP M_E1P M_E2P M_E3P M_EMAX M_REP {decimals 5};
            M_S and M_CLS no entry
  UNC_BUDGET_TABLE
    columns M_S M_SD M_USD M_UCALD M_UDRD M_UBSD M_UCALT M_UDRT M_UBST M_URSS M_URST M_UC M_NU M_K M_UP M_CMC M_REPU
    header 1: "Setting" | "S.D." | "u_sd" | "u_cal-D" | "u_drift-D" | "u_bias-D" | "u_cal-t" | "u_drift-t" | "u_bias-t" |
              "u_res-S" | "u_res-t" | "u_c" | "v_eff" | "k" | "U" | "CMC" | "Report U"
    header 2: "Distribution Type" | "-" | "A, Normal" | "B, Normal" | "B, Rectangular" | "B, Rectangular" | "B, Normal" |
              "B, Rectangular" | "B, Rectangular" | "B, Rectangular" | "B, Rectangular" | "-" | "-" | "at C.F. Lv." |
              "-" | "-" | "-"
    header 3: "Distribution Factor" | "-" | "√3" | "k=2" | "√3" | "√3" | "k=2" | "√3" | "√3" | "2√3" | "2√3 ×√2" |
              "-" | "-" | "95.45%" | "-" | "-" | "-"
    header 4: "mm/min" | "mm/min" | "%" | "%" | "%" | "%" | "%" | "%" | "%" | "%" | "%" | "%" | "-" | "-" | "%" | "%" | "%"
    format: M_SD M_USD M_UCALD M_UDRD M_UBSD M_UCALT M_UDRT M_UBST M_URSS M_URST M_UC M_NU {decimals 5, scientific: true};
            M_K {decimals 2}; M_UP {decimals 5}; M_REPU {0,'significant2'}; M_S and M_CMC no entry
    ("v_eff": Sarabun has no ν, as 65B.)
  REQUIRED_BLOCK_IDS = RES DTS1 DTE1 DTS2 DTE2 DTS3 DTE3

## Task 3 — The test (src/services/__tests__/phase67hCrossheadSpeedDataRecord.test.ts, new)
Copy the 65B harness (text capture, real jsPDF and real Sarabun measurement, tableCells, tableBottoms) and the 67G
speed record (committedDirection with PICKED, goldenRecord + recordInputs ALL_TICKED, status 'reviewed'):
both directions SPEC_INPUTS on CAL-DMN-001, r 0.01 mm/min, rounds 1-12 = 26.4, blank remark, INS1-6 ticked,
reviewed with a signature; Job Staff "Nattawat Rooplor"; calibrationDate 2026-09-11; jobId SCS-CAL-26040; item
"UTM - Crosshead Speed", Zwick/Roell, Z050, 748487, accessories "-".
Expected lists are written out literally in the test. If the render differs from a number below, STOP and report both.
Do not change the expectation to match the render. The planner computed these from spec §3 and §5 (Python, half away
from zero; none lies within 1e-6 of a rounding half; u_c, ν, k, U and Report U equal spec §8; S.D. equals 67F §d):

  Raw Data rows (pages 2 and 3), RAW_DATA_TABLE order (<std> = "CAL-DMN-001 - Digital Indicator"):
    2 | <std> | 3.01774 | 11.01992 | 239.96 | 2.00088 | 3.014456 | 11.01755 | 239.94 | 2.00127 | 3.01482 | 11.01823 | 239.11 | 2.00830
    5 | <std> | 2.0392 | 7.07658 | 60.18 | 5.02231 | 2.03551 | 7.08992 | 60.44 | 5.01761 | 2.03499 | 7.06692 | 60.1 | 5.02356
    10 | <std> | 3.07234 | 13.10254 | 59.98 | 10.03354 | 3.07781 | 13.0081 | 59.29 | 10.04921 | 3.08899 | 13.09822 | 60.01 | 10.00756
    20 | <std> | 10.13618 | 30.15438 | 60.08 | 19.99154 | 10.11121 | 30.19982 | 60.01 | 20.08526 | 10.23445 | 30.29981 | 60.11 | 20.02864
    30 | <std> | 10.13558 | 40.21818 | 60.1 | 30.03255 | 10.14482 | 40.182 | 59.98 | 30.04720 | 10.14802 | 40.22833 | 60.12 | 30.02027
    40 | <std> | 20.04398 | 60.24241 | 60.41 | 39.92561 | 20.042221 | 60.29928 | 60.32 | 40.04349 | 20.059821 | 60.11022 | 60.22 | 39.90408
    60 | <std> | 20.40928 | 80.44776 | 60.01 | 60.02848 | 20.5221 | 80.27731 | 59.71 | 60.04543 | 20.279 | 80.8727 | 60.44 | 60.15258
    100 | <std> | 34.13596 | 134.65808 | 60.31 | 100.00543 | 34.12228 | 135.0001 | 60.44 | 100.14343 | 34.0018 | 134.5582 | 60.13 | 100.33900
    150 | <std> | 50.28044 | 200.4994 | 60.09 | 149.99397 | 50.281111 | 200.99811 | 60.16 | 150.31616 | 50.44822 | 200.11332 | 59.89 | 149.93999
    200 | <std> | 80.08182 | 280.37382 | 60.11 | 199.92547 | 80.088111 | 280.11822 | 59.99 | 200.06345 | 80.08621 | 281.0011 | 60.25 | 200.08122
    250 | <std> | 80.66004 | 330.4241 | 59.96 | 249.93068 | 80.23492 | 331.4422 | 60.2 | 250.37270 | 80.49111 | 330.1103 | 59.99 | 249.66080
  Relative Error rows (pages 4 and 5), REL_ERR_TABLE order:
    2 | 0.01 | 2.00088 | 2.00127 | 2.00830 | 2.00348 | 0.50000 | -0.04390 | -0.06365 | -0.41328 | 0.41328 | 0.36938 | A
    5 | 0.01 | 5.02231 | 5.01761 | 5.02356 | 5.02116 | 0.20000 | -0.44428 | -0.35105 | -0.46894 | 0.46894 | 0.11789 | A
    10 | 0.01 | 10.03354 | 10.04921 | 10.00756 | 10.03010 | 0.10000 | -0.33432 | -0.48965 | -0.07556 | 0.48965 | 0.41408 | A
    20 | 0.01 | 19.99154 | 20.08526 | 20.02864 | 20.03515 | 0.05000 | 0.04229 | -0.42450 | -0.14300 | 0.42450 | 0.46680 | A
    30 | 0.01 | 30.03255 | 30.04720 | 30.02027 | 30.03334 | 0.03333 | -0.10837 | -0.15707 | -0.06752 | 0.15707 | 0.08955 | A
    40 | 0.01 | 39.92561 | 40.04349 | 39.90408 | 39.95773 | 0.02500 | 0.18633 | -0.10862 | 0.24037 | 0.24037 | 0.34898 | A
    60 | 0.01 | 60.02848 | 60.04543 | 60.15258 | 60.07550 | 0.01667 | -0.04744 | -0.07566 | -0.25366 | 0.25366 | 0.20622 | A
    100 | 0.01 | 100.00543 | 100.14343 | 100.33900 | 100.16262 | 0.01000 | -0.00543 | -0.14323 | -0.33785 | 0.33785 | 0.33243 | A
    150 | 0.01 | 149.99397 | 150.31616 | 149.93999 | 150.08337 | 0.00667 | 0.00402 | -0.21033 | 0.04002 | 0.21033 | 0.25035 | A
    200 | 0.01 | 199.92547 | 200.06345 | 200.08122 | 200.02338 | 0.00500 | 0.03728 | -0.03172 | -0.04059 | 0.04059 | 0.07787 | A
    250 | 0.01 | 249.93068 | 250.37270 | 249.66080 | 249.98806 | 0.00400 | 0.02774 | -0.14886 | 0.13586 | 0.14886 | 0.28472 | A
  Uncertainty Budget rows (pages 6 and 7), UNC_BUDGET_TABLE order:
    2 4.17534E-03 1.20322E-01 2.12423E-02 2.45285E-02 2.23642E-01 9.00000E-07 1.03923E-06 1.93990E-03 1.44338E-01 1.70338E-03 2.93915E-01 7.12092E+01 2.04 0.59836 0.35 0.60
    5 3.13449E-03 3.60414E-02 3.37219E-02 3.89387E-02 3.55029E-01 9.00000E-07 1.03923E-06 1.93990E-03 5.77350E-02 6.77703E-03 3.65214E-01 2.10867E+04 2.00 0.73047 0.35 0.74
    10 2.10339E-02 1.21075E-01 1.70172E-02 1.96497E-02 1.79159E-01 9.00000E-07 1.03923E-06 1.93990E-03 2.88675E-02 6.83146E-03 2.19810E-01 2.17276E+01 2.13 0.46739 0.35 0.47
    20 4.71967E-02 1.36006E-01 8.47568E-03 9.78687E-03 8.92332E-02 9.00000E-07 1.03923E-06 1.93990E-03 1.44338E-02 6.79659E-03 1.63970E-01 4.22526E+00 2.87 0.47048 0.35 0.48
    30 1.34806E-02 2.59146E-02 5.65410E-03 6.52879E-03 5.95272E-02 9.00000E-07 1.03923E-06 1.93990E-03 9.62250E-03 6.79659E-03 6.65747E-02 8.71149E+01 2.03 0.13509 0.35 0.35
    40 7.50510E-02 1.08441E-01 5.00000E-03 5.77350E-03 4.45568E-02 9.00000E-07 1.03923E-06 1.93990E-03 7.21688E-03 6.76842E-03 1.17919E-01 2.79628E+00 4.53 0.53377 0.35 0.54
    60 6.72943E-02 6.46726E-02 5.00000E-03 5.77350E-03 3.57957E-02 9.00000E-07 1.03923E-06 1.93990E-03 4.81125E-03 6.79810E-03 7.48020E-02 3.57933E+00 3.31 0.24736 0.35 0.35
    100 1.67612E-01 9.66139E-02 5.00000E-03 5.77350E-03 3.57957E-02 9.00000E-07 1.03923E-06 1.93990E-03 2.88675E-03 6.77104E-03 1.03595E-01 2.64376E+00 4.53 0.46893 0.35 0.47
    150 2.03396E-01 7.82436E-02 5.00000E-03 5.77350E-03 3.57957E-02 9.00000E-07 1.03923E-06 1.93990E-03 1.92450E-03 6.79885E-03 8.66915E-02 3.01399E+00 3.31 0.28667 0.35 0.35
    200 8.52569E-02 2.46087E-02 5.00000E-03 5.77350E-03 3.57957E-02 9.00000E-07 1.03923E-06 1.93990E-03 1.44338E-03 6.79093E-03 4.46902E-02 2.17534E+01 2.13 0.09503 0.35 0.35
    250 3.59404E-01 8.30048E-02 5.00000E-03 5.77350E-03 3.57957E-02 9.00000E-07 1.03923E-06 1.93990E-03 1.15470E-03 6.79847E-03 9.09988E-02 2.88908E+00 4.53 0.41191 0.35 0.42

The tests (mirror 65B describes 1–6):
  1. Both directions: 7 pages, missingData [], and every page's text equals its literal list: the frame ("Page x of 7",
     "September 11, 2026", "UTM - Crosshead Speed", Recorded by "Nattawat Rooplor", Reviewed By "Test Reviewer"), the
     Task 1c standards table, "Machine Resolution: 0.01 mm/min", "26.4" six times per Raw Data page, the class table
     and the two lines beside it. Every font Sarabun. Logo and signature on all 7 pages. No text contains "{DIR_UNIT}",
     "RSTD_", "::", "…" or "Uncetainty".
     1b. Each deliberate difference from the Excel, asserted cell by cell:
       - the frame replaces the Excel's three-block sheet header (Job Info / UUC Info / Reference Standard Info and the
         Timing Device block); the stopwatch and DMN are in the page-1 standards table instead;
       - Raw Data: the Standard column is added (the Excel names CAL-EXT-001 once); the run temperatures sit in
         Start/End rows instead of the Excel's Round 1-3 block; no %RH; the RES line; Note/Remark; positions and
         times as typed (row 2: "3.014456");
       - Relative Error: the Excel's single signed-MAX "Relative Error" (row 100 prints 0.0 in the Excel) is replaced by
         Largest |Error| "0.33785" and Relative Repeatability "0.33243"; "Resolution / % of Reading" becomes
         "Relative Resolution / %"; the Excel's Classify column (Q) is not printed; the class table is ASTM E2658
         Table 1 A–F in % (the Excel: A–D with a Resolution column); the Reference line is added;
       - Uncertainty Budget: spec §5 columns. u_temp-D, u_temp-t and u_rep are dropped; u_bias-D, u_bias-t and CMC
         are added; the Excel's u_res-D is u_res-S; every component is in % (the Excel mixes mm/min, mm, s and %);
         u_sd divides by √3 (the Excel √n-1); u_cal-D uses k=2 (the Excel k=1); k comes from ν_eff truncated; Report U
         = max(U, CMC) rounded up to 2 s.f. Row 2: the Excel u_c 0.260764 and Report U 0.52; LIMS "2.93915E-01" and
         "0.60". Title "Uncetainty" corrected.
  2. Ascending only: 4 pages ("Page 4 of 4"). Descending only: 4 pages. Varied rounds (rounds 1-6 = 26.4, 26.5, 26.4,
     26.5, 26.4, 26.5; rounds 7-12 = 25.0, 25.1, 25.1, 25.2, 25.2, 25.6) print:
       - Ascending: Start 26.4 26.4 26.4 and End 26.5 26.5 26.5;
       - Descending: Start 25.0 25.1 25.2 and End 25.1 25.2 25.6;
     each one over Ini. Pos. n / under End. Pos. n of its own run (check x against the column widths, as 65B test 2).
     A typed remark prints only on its own direction's Raw Data page. A draft that is not reviewed has missingData []
     and prints no Reviewed By, date or signature. Untouched INS boxes give exactly INS1 … INS6. An unticked box prints
     "Abnormal".
  3. 20 points per direction (SPEC_INPUTS + its first 9): still 7 pages, every page equals its list, and every table's
     drawn bottom lies within its box and above the first element under it.
  4. Real jsPDF + real Sarabun: the same text on the same 7 pages; no text element clipped; no "…"; no record-table
     text below 7 pt; the standards table not below 8 pt; "September 30, 2026" fits each date box on one line.
  5. Shape, as 65B describe 5: page order and rules; unique ids; fonts; element types; the exact columns, header rows,
     percents (summing to 100) and columnNumberFormat of each table; booleanText and the INS labels equal to
     CROSSHEAD_SPEED_RECORD_INPUTS byte for byte; columnsLayout and dueDateFormat; every date dateFormat; header data
     only from Company settings; no overlap, everything inside the page, the body above y 580; the static texts as
     this prompt writes them; the recordInputs missing check throws; createTemplate → getTemplate keeps everything,
     and the script's document equals createTemplate's, key for key.
  6. The run, as 65B describe 6: report only by default; --apply writes one document and a second --apply stops;
     0 or 2 recorder templates stop; wrong directions stop; a missing block (DTE3), column (M_EMAX) or record input
     (INS4) stops, naming it; the 67E template (46 columns, no blocks) stops, naming the 7 blocks and M_RESM, M_RESP,
     M_SD; parseArgs.

## Task 4 — The run (same file as Task 2)
As 65B `:600-745`:
  - `parseArgs --recorder-template "<exact name>" [--apply]`; USAGE names `create:crosshead-speed-data-record`; the key
    check before connecting;
  - exactly one recorder template with that name, of any status;
  - exactly Ascending and Descending;
  - every REQUIRED_BLOCK_IDS block, every table column and INS1-6 present; the stop message ends
    `Use the recorder template "Crosshead Speed ASTM E2658" with its data-record columns and blocks (Phase 67F).`;
  - stop if a PDF template named "Crosshead Speed ASTM E2658 Data Record" exists;
  - report lines with each page's element count and rule;
  - --apply writes ONE pdf_templates document. Never update or delete.
package.json: add one line after "create:crosshead-speed-certificate":
  "create:crosshead-speed-data-record": "tsx scripts/createCrossheadSpeedDataRecordPdfTemplate.ts"
Run, one after another: the new test (it must fail first with "module not found" before the script exists — show it),
the full suite, `npx.cmd tsc --noEmit`, `npm.cmd run build`, and a scratch-tsconfig check of the script and the test
(outside the project, as 67G §2). Do NOT run the script against the database.

## Task 5 — Report
Write docs/PHASE_67H_RESULT.md with:
  - pre-work output; test counts before and after (full outputs kept, failing tests named); tsc; build; scratch tsconfig;
  - Task 1 answers a–f with file:line and measurements;
  - files changed: exactly the allowed ones, with git status before and after compared;
  - the template as built (printed from the template by a scratch script, not hand-copied): each page's elements,
    y positions and heights, table percents and drawn font sizes;
  - every deliberate difference the test asserts, and any other difference found (= stopped);
  - a mutation check (at least three single changes that make the test fail, restored byte for byte);
  - the owner's steps IN THAI, numbered:
      (1) the key, the report-only command and the --apply command (npm.cmd, --recorder-template
          "Crosshead Speed ASTM E2658"), with the exact lines he must see;
      (2) PDF Templates shows the new template under "Calibration data record (Record)";
      (3) publish the recorder template "Crosshead Speed ASTM E2658" (draft since 67F), make a test record on a
          Crosshead Speed job with the spec §8 inputs (Ascending only, CAL-DMN-001, CAL-ELC-001, r 0.01 mm/min,
          temperatures 26.7 / 26.1 / 26.1 / 26.1 / 26.1 / 26.1), then Preview Certificate (Draft) with
          "Crosshead Speed ASTM E2658 Certificate" and Preview Data Record (Draft) with this template; what he must see
          on each page, with the 2 mm/min row of each data-record table written out. Do NOT commit the test record;
  - what in this prompt proved wrong.
Update only the 67H row of docs/PHASE_67G_STATUS.md.

## Constraints
  - Touch ONLY:
      scripts/createCrossheadSpeedDataRecordPdfTemplate.ts (new)
      src/services/__tests__/phase67hCrossheadSpeedDataRecord.test.ts (new)
      package.json (one line)
      docs/PHASE_67H_RESULT.md (new)
      docs/PHASE_67G_STATUS.md (the 67H row only)
    Anything else: stop and ask.
  - Do NOT modify existing tests, fixtures, any existing script or any app file. Do NOT import from the 65B, 67G or
    any Force script; import only the 64C items named above.
  - Do NOT add dependencies. Do NOT run any script against Firestore. Do NOT import, publish or commit anything.
  - Do NOT type the Excel's logo, address, phone or the Thai inspection texts into the template.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_67H_RESULT.md` shows:
   - the new test failing first (module not found), then green;
   - the full suite above 263 files / 4730 tests with nothing failing (any load-flaky test shown passing alone);
   - tsc and build at exit 0;
   - only the allowed files changed.
2. The owner runs the script report-only, then with `--apply`. "Crosshead Speed ASTM E2658 Data Record" then appears
   in PDF Templates under "Calibration data record (Record)".
3. After publishing the recorder template and making the Ascending test record, Preview Data Record (Draft) with this
   template shows:
   - the DRAFT watermark and 4 pages ("Page 4 of 4");
   - dates such as "September 11, 2026"; the inspection checks and the standards table (thermometer, stopwatch, DMN)
     on page 1;
   - the Raw Data 2 mm/min row `2 | CAL-DMN-001 - … | 3.01774 | 11.01992 | 239.96 | 2.00088 | 3.014456 | … | 2.00830`;
   - the Relative Error 2 mm/min row ending `-0.41328 | 0.41328 | 0.36938 | A`;
   - the Uncertainty Budget 2 mm/min row ending `2.04 | 0.59836 | 0.35 | 0.60`;
   - every text in Sarabun.
   Preview Certificate (Draft) shows the 67G certificate with the same record (Class A, U 0.60 at 2 mm/min).
