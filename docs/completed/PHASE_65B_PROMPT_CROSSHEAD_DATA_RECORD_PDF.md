# Phase 65B — Script that creates the Crosshead data-record PDF template (as the Excel sheets)

## Model and effort
**Claude Opus 5.5 · Effort: High**
New files only: one admin script, one test, and one `package.json` line. No app code changes. It is the Force
Phase 54C3 pattern, applied to Crosshead. The failures are silent: a wrong key, a clipped cell, a wrong number format
or a table that runs over the next text still produces a PDF, only a wrong record. The proof is a test that prints the
template with the SCS-CAL-26040 record and compares every printed string, page by page, with the lists in this prompt.
**STOP rather than work around it** if any of these happens:
- a data key, block or column below does not resolve on a committed record or on a draft preview;
- a printed string differs from this prompt's lists, and no fact in this prompt explains the difference;
- a page cannot hold 20 points per direction plus its texts with every text at 7 pt or larger;
- getting a page right would need a change to any app file (renderer, builder, service, types) or to a fixture;
- you would have to edit an existing test.

## Context for a fresh session
- Status: `docs/PHASE_65A2_STATUS.md` (section "65B agreed design"). Spec: `docs/CROSSHEAD_E2309_SPEC.md` §3, §5, §8 and §9.
- Previous RESULTs:
  - `docs/completed/PHASE_54C3_RESULT.md`: the Force data record this phase copies, its renderer rules (§2c) and its
    test method (§5);
  - `docs/completed/PHASE_64C_RESULT.md`: the Crosshead certificate script and test;
  - `docs/completed/PHASE_65A_RESULT.md`: recorder template Rev.2, with the RESM and SD columns and the six
    temperature blocks;
  - `docs/completed/PHASE_65A2_RESULT.md`: `dateFormat` on the five record date keys, and `dueDateFormat`.
- The planner read the Excel (`docs/reference/Example-Crosshead Displacement.xlsb`, sheets Raw Data, Relative Error and
  Uncertainty Budget) on 2026-10-26. Its texts and number formats are written out below. **Do not open the Excel.**

Verified facts. The planner read these on 2026-10-26. Locate each one by its content if the line has moved:
- **The pattern to copy:** `scripts/createForceDataRecordPdfTemplate.ts` (858 lines).
  - `parseArgs` `:111`; `DataRecordTable` `:143`; the four tables `:155-247`; `missingFromRecorderTemplate` `:261`.
  - The layout constants `:281-288` (LEFT 20, BODY_WIDTH 802, TEXT_SIZE 8, TABLE_SIZE 7, LINE 11, CELL_PADDING 4).
  - `JOB_INFO_COLUMNS` `:348-363`; `columnPositions` `:371`.
  - Inside `buildForceDataRecordPdfTemplate` `:395`:
    - the helpers `fixed` / `value` / `block` / `image` / `line` / `inColumn` / `fixedIn` / `blockIn` `:398-438`;
    - `pageFrame` `:441-466`, `recordTable` `:468-491`;
    - `rawDataFront` `:494-525`, `rawDataDirection` `:528-569`, `relErrFront` `:572-607` (class-table style with lines);
    - `page` / `performed` `:681-689`, the return `:704-715`.
  - `createForceDataRecordPdfTemplate` `:745-811`, `main` `:813`, the `invokedDirectly` guard `:850`.
  - **Copy its layout code. Do not import from any Force script** (PHASE_60_RESULT §1 I).
- **What to import:** `scripts/createCrossheadCertificatePdfTemplate.ts`. Import these unchanged, as 54C3 imported
  from 50H2: `ascendingAndDescending` `:162`, `buildPdfTemplateDocument` `:541`, `ScriptDocSnapshot` `:119`,
  `ScriptDb` `:124`.
- **The Force test harness to copy** (test files export nothing): `src/services/__tests__/phase54c3ForceDataRecordPdfTemplate.test.ts`
  (1668 lines).
  - hoisted mocks and `vi.mock` `:90-210`, `render` `:539`, `pageTexts` `:556`, `drawnByElement` `:572`, `tableCells` `:581`;
  - `TWENTY` `:1132`, `tableBottoms` `:1151`;
  - describe 4, the real jsPDF and real Sarabun, `:1180`;
  - `PAGE` `:1254`, describes 5 and 6 `:1256`, `:1514`.
- **The Crosshead record harness to copy:** `src/services/__tests__/phase64cCrossheadCertificatePdfTemplate.test.ts`.
  - `rowsOf` `:192`, `environment` `:210`, `committedDirection` `:220-257` (evaluates `TEMPLATE` with
    `evaluateMockup`; use `CROSSHEAD_REV2_TEMPLATE` instead);
  - `goldenRecord` `:262-333`: its `standardSnapshots` has CAL-DMN-001, displayName and equipmentName
    "Digital Indicator", manufacturer "Mitutoyo", due 16 Dec 2026; the thermometer is due 4 Dec 2026;
  - `COMPANY` `:336`.
- **Recorder template Rev.2:** `src/services/__tests__/fixtures/crossheadE2309Rev2Template.ts`, `CROSSHEAD_REV2_TEMPLATE`
  (65A RESULT §3).
  - Name "Crosshead Displacement ASTM E2309 Rev.2". Directions `AS` "Ascending" and `DS` "Descending". Section `M`.
  - Columns (`fixtures/crossheadE2309Template.ts`, 5 typed + 32 formulas, then RESM, SD):
    - typed: PT, STD, B1, B2, B3;
    - BAVG, E1P, E2P, E3P, RUN, EP, EMM, RMM, RP, RESP, CLSN, CLS;
    - USTD, BSTD, USD, UCAL, UDRIFT, UBIAS, URES, UC, NU, K, UMM, UP, CMC, REPU (formulas at `:194-207` of that file);
    - RESM `UUC_RES`, SD `STDEV(M_B1, M_B2, M_B3)`.
  - Blocks: RES ("Machine Resolution: 0.01 mm", 64C RESULT §6), and DTS1, DTE1, DTS2, DTE2, DTS3, DTE3, one
    decimal, this direction's runs (65A RESULT §3.2).
  - Record inputs INS1–INS6: `CROSSHEAD_RECORD_INPUTS` `:67-77`. The labels are English / Thai; the Thai is built with
    String.fromCharCode.
- **Number formats** (`src/modules/pdf-template-builder/types.ts`):
  - `RecordTableColumnNumberFormat` is `{ decimals, scientific?, mode? }`: 54C1 RESULT §3 and 64B;
    `excelScientificText` is at `src/services/pdf-renderers/excelNumberText.ts:55`;
  - `StandardsTableElement.columnsLayout` `:578` and `dueDateFormat` `:590` (65A2). `showManufacturer` `:585` is
    certificate layout only; do not set it.
- **Dates:** a text element on one of the five record date keys honours `dateFormat: 'MMMM D, YYYY'` and prints
  "October 5, 2026" (65A2 RESULT §2).
- **Standard names:** a record table prints a 'standard' cell as `<equipmentCode> - <equation name>`
  (`src/services/pdf-renderers/recordStandardLabel.ts:27-37`). With the 64C snapshot, that is
  "CAL-DMN-001 - Digital Indicator". This is unverified; Task 1a must confirm it.
- **The free Remark:** a blank `record.directions.<id>.remark` is not missing data (`pdfDataResolver.ts:58`, 54C3A).

Owner decisions for 65B (2026-10-26, "65B agreed design" in the status file; 65A2 rulings):
- The layout copies the Force data record:
  - the header is from Company settings, with "Page x of y" and the job-info rows plus the Reviewer's signature image;
  - the footer text is empty (the owner types the Form No. in the builder);
  - Sarabun everywhere, and A4 landscape.
- **Dates print "September 11, 2026"** (`dateFormat: 'MMMM D, YYYY'`) in every date box, and the standards table's Due
  Date uses `dueDateFormat: 'MMMM D, YYYY'`. Each date box must hold "September 30, 2026" on one line.
- **Pages, ordered by sheet:**
  - 1 front (always);
  - 2/3 Raw Data AS/DS;
  - 4/5 Relative Error AS/DS;
  - 6/7 Uncertainty Budget AS/DS.

  That is 7 pages for both directions and 4 for one. There is no Relative Error front page: the class table sits at the
  foot of each Relative Error page.
- **Excel corrections:**
  - "Felative Error 2" → "Relative Error 2";
  - "Uncetainty" → "Uncertainty";
  - the calculations follow the spec, not the Excel (§3 and §5; the list in Task 3).
- **Uncertainty Budget columns** are what LIMS computes plus the standard's values. There is no u_temp, u_int or u_rep.

The problem this phase fixes: no data-record PDF template exists for Crosshead. The owner wants a script to create it,
ready to use.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_65B_PROMPT_CROSSHEAD_DATA_RECORD_PDF.md — this file (facts, decisions, page plan, expected text)
  - scripts/createForceDataRecordPdfTemplate.ts — the whole file; the pattern to copy
  - scripts/createCrossheadCertificatePdfTemplate.ts :119-195, :529-563 — what you import
  - src/services/__tests__/phase54c3ForceDataRecordPdfTemplate.test.ts :1-620 and the describes you mirror
  - src/services/__tests__/phase64cCrossheadCertificatePdfTemplate.test.ts :140-360 — the Crosshead record harness
  - src/services/__tests__/fixtures/crossheadE2309Rev2Template.ts, fixtures/crossheadE2309Template.ts :40-80, :160-230
  - src/modules/pdf-template-builder/types.ts :355-380, :414-595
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
Expected branch: feature/trace-ui. Uncommitted work is normal.
Baseline: run `npx.cmd vitest run --testTimeout=30000`, not `npm test`, which writes test-results/. The status file
says 251 files / 4386 tests. Two problems are known: JobAssignmentModal sometimes fails under load (it passes alone),
and one worker RPC timeout. Record exactly what you get. Run the suite, tsc and build one after another, never at the
same time.

## Task 1 — Gate (nothing else starts until this is reported)
Answer each with file:line evidence and a scratch run outside the repo, as 64C did:
  a. Every key, block and column of the page plan resolves on a committed Rev.2 record (both directions, SPEC_INPUTS on
     CAL-DMN-001, r 0.01 mm, rounds 1-12 = 26.4) and on a draft preview.
       - missingData for a draft that has not been reviewed is [].
       - For a draft whose INS boxes were never touched, it is exactly record.recordInputs.INS1 … INS6 (as 54C3).
       - Show the standard cell's printed name.
  b. On the 25 mm row, these formats print exactly the strings shown:
       USTD {5, scientific} "3.40000E-03"     USD {5, scientific} "1.57198E-04"     NU {5, scientific} "1.00000E+06"
       K {2} "2.00"     UP {5} "0.14833"     CMC (no entry) "0.36"     REPU {0,'significant2'} "0.36"
       RESM {0,'uucResolution'} "0.01"     PT (no entry) "25"
  c. A text element on record.contextSnapshot.item.calibrationDate with dateFormat 'MMMM D, YYYY' prints
     "September 11, 2026". The standards-table 'dataRecord' layout with dueDateFormat 'MMMM D, YYYY' prints
     "December 16, 2026" for CAL-DMN-001 and "December 4, 2026" for the thermometer.
  d. The record-table renderer accepts the four-row Uncertainty Budget header and the two-row Relative Error header
     (with rowSpan) as written.
  e. Measured with the real Sarabun at 8 pt: report the width of "September 30, 2026", and the job-info column widths
     you will use. They must add up to at most 802 − 78 (the signature) and keep that date on one line.
  f. Measured: the Relative Error page holds, top to bottom:
       - the title line;
       - the table, with its header and 20 rows;
       - the class table;
       - the remark and reference lines.
     All of it must sit above y 580 with no text under 7 pt. Report the heights. If it does not fit, STOP and report
     the shortfall; the owner decides.
STOP and report if any answer contradicts this prompt.

## Task 2 — The template (scripts/createCrossheadDataRecordPdfTemplate.ts, new)
Export `buildCrossheadDataRecordPdfTemplate(recorderTemplate)` taking `{ id, name, directions, recordInputs }` and
returning Omit<PdfTemplate,'id'>:
  - name "Crosshead Displacement ASTM E2309 Data Record";
  - scope 'calibrationDataRecords', A4 landscape, 7 pages;
  - ids `cd-p<page>-<name>`, pages `cd-page-<n>`; top-level `elements` = page 1's.
Direction ids come from the imported ascendingAndDescending(). The six inspection texts are the recorder template's
INS1–INS6 labels, read from `recordInputs` when the script runs. Throw, naming the missing ids, if any of them is
absent. No Thai is typed in the script.
Copy the Force constants, helpers, pageFrame, recordTable (custom percents, overflow wrap 2, 7 pt, border 0.5, Sarabun
styles) and the class-table line style. Every non-ASCII character the script types is written with String.fromCharCode
(° 0x00b0, ± 0x00b1, √ 0x221a, × 0x00d7). Non-ASCII characters that come from the record or the recorder template are
not typed.

Frame on EVERY page: as Force pageFrame, except:
  - Cal. Date is on every page;
  - every date `value()` uses dateFormat 'MMMM D, YYYY';
  - the date boxes are as wide as Task 1e found.
The job-info columns are Request No., Cal. Date, UUC Name, Manufact., Model, S/N, ID, Accessory, Recorded by,
Recorded Date, Reviewed By and Reviewed Date, with the same keys as Force `:348-363`. Then the Reviewer signature image
and the empty footer.

Page 1 (always): as Force rawDataFront :494-525, with:
  - "Preliminary" / "inspection";
  - INS1-6 with booleanText Normal/Abnormal and the template labels;
  - "Condition of Machine" "Normal";
  - "Usage Standard Reference";
  - the standards-table: columnsLayout 'dataRecord', dueDateFormat 'MMMM D, YYYY', 8 pt, Sarabun. Size it as Force.

Pages 2 / 3 (AS / DS performed), Raw Data:
  - the line "Measurement Results:" (bold), then the direction name (bold), then RES (block, this direction);
  - "Start Temp. (°C)" in the Standard column, with DTS1, DTS2, DTS3 over Reading Position 1, 2, 3;
  - the table RAW_DATA_TABLE, sized for 20 points;
  - "End Temp. (°C)" with DTE1, DTE2, DTE3 directly under the table box, in the same columns;
  - "Note/Remark" with record.directions.<id>.remark (blank prints nothing), as Force :563-566.

Pages 4 / 5 (AS / DS performed), Relative Error:
  - "Relative Error:" (bold), then the direction name (bold);
  - the table REL_ERR_TABLE, sized for 20 points;
  - under it, the class table: static texts and lines in the Force relErrFront style, 7 pt:
      header 1: "Class of" | "Resolution" colSpan 2 | "Error" colSpan 2 | "Repeatability" colSpan 2
      header 2: "Machine" | "mm" | "% of Reading" | "mm" | "% of Displacement" | "mm" | "% of Displacement"
      A | ± 0.013 | ± 0.25 | ± 0.025 | ± 0.5 | ± 0.025 | ± 0.5
      B | ± 0.038 | ± 0.5  | ± 0.075 | ± 1.0 | ± 0.075 | ± 1.0
      C | ± 0.064 | ± 1.0  | ± 0.125 | ± 2.0 | ± 0.125 | ± 2.0
      D | ± 0.13  | ± 1.5  | ± 0.25  | ± 3.0 | ± 0.25  | ± 3.0
    (the colSpan cells are centred static texts over two columns; spec §4; ASTM E2309-20 Table 1)
  - "Remark: Resolution is not criteria for classification when speed application only, is verified." (the Excel's
    text, unchanged);
  - "Reference: ASTM E2309/E2309M".

Pages 6 / 7 (AS / DS performed), Uncertainty Budget:
  - "Uncertainty Budgets (let weighting factor (c) = 1)" (bold), then the direction name (bold);
  - the table UNC_BUDGET_TABLE, sized for 20 points.

Do NOT use checkbox, chart or treb-table elements.

Tables (export them, as DataRecordTable). Choose the percents yourself. A header label wider than its column breaks
with "\n" at a space, so the header font never shrinks (54C3 RESULT §2c):
  RAW_DATA_TABLE
    columns M_PT M_STD M_B1 M_B2 M_B3 M_BAVG
    header 1: "Position" | "Standard" | "Reading Position 1" | "Reading Position 2" | "Reading Position 3" | "Reading Average"
    header 2: "mm" | "-" | "mm" | "mm" | "mm" | "mm"
    format: M_B1 M_B2 M_B3 M_BAVG {decimals 5}; M_PT and M_STD no entry
  REL_ERR_TABLE
    columns M_PT M_RESM M_B1 M_B2 M_B3 M_BAVG M_RESP M_E1P M_E2P M_E3P M_EP M_EMM M_RMM M_RP M_CLS
    header 1: "Position" | "Machine Resolution" | "Reading Position 1" | "Reading Position 2" | "Reading Position 3" |
              "Reading Average" | "Relative Resolution" | "Relative Error 1" | "Relative Error 2" | "Relative Error 3" |
              "Relative Error" | "Error" | "Read. Max. - Read. Min." | "Relative Repeatability" | "Class of Machine" rowSpan 2
    header 2: "mm" | "mm" | "mm" | "mm" | "mm" | "mm" | "%" | "%" | "%" | "%" | "%" | "mm" | "mm" | "%"
    format: M_RESM {0,'uucResolution'}; M_B1 M_B2 M_B3 M_BAVG M_RESP M_E1P M_E2P M_E3P M_EP M_EMM M_RMM M_RP {decimals 5};
            M_PT and M_CLS no entry
  UNC_BUDGET_TABLE
    columns M_PT M_USTD M_BSTD M_SD M_USD M_UCAL M_UDRIFT M_UBIAS M_URES M_UC M_NU M_K M_UMM M_UP M_CMC M_REPU
    header 1: "Position" | "U_std" | "Bias_std" | "S.D." | "u_sd" | "u_cal" | "u_drift" | "u_bias" | "u_res" | "u_c" |
              "v_eff" | "k" | "U" | "U" | "CMC" | "Report U"
    header 2: "Distribution Type" | "-" | "-" | "-" | "A, Normal" | "B, Normal" | "B, Rectangular" | "B, Rectangular" |
              "B, Rectangular" | "-" | "-" | "at C.F. Lv." | "-" | "-" | "-" | "-"
    header 3: "Distribution Factor" | "-" | "-" | "-" | "√3" | "k=2" | "√3" | "√3" | "√3 ×√2" | "-" | "-" | "95.45%" |
              "-" | "-" | "-" | "-"
    header 4: "mm" | "mm" | "mm" | "mm" | "mm" | "mm" | "mm" | "mm" | "mm" | "mm" | "-" | "-" | "mm" | "%" | "%" | "%"
    format: M_USTD M_BSTD M_SD M_USD M_UCAL M_UDRIFT M_UBIAS M_URES M_UC M_NU {decimals 5, scientific: true};
            M_K {decimals 2}; M_UMM M_UP {decimals 5}; M_REPU {0,'significant2'}; M_PT and M_CMC no entry
  REQUIRED_BLOCK_IDS = RES DTS1 DTE1 DTS2 DTE2 DTS3 DTE3
  The unit is the literal "mm". NEVER write "{DIR_UNIT}" (Crosshead has no reporting unit).

## Task 3 — The test (src/services/__tests__/phase65bCrossheadDataRecordPdfTemplate.test.ts, new)
Copy the 54C3 harness: text capture, real jsPDF and real Sarabun measurement, tableCells and tableBottoms. Use the 64C
record, with committedDirection evaluating CROSSHEAD_REV2_TEMPLATE:
  - both directions: SPEC_INPUTS on CAL-DMN-001, r 0.01 mm, rounds 1-12 = 26.4, blank remark, INS1-6 ticked;
  - reviewed, with a signature and Position;
  - Job Staff "Nattawat Rooplor"; calibrationDate 2026-09-11; jobId SCS-CAL-26040;
  - item "UTM - Crosshead Displacement", Zwick/Roell, Z050, 748487. The ID and accessory are your choice.
Expected lists are written out literally in the test. If the render differs from a number below, STOP and report both.
Do not change the expectation to match the render. The planner computed these from the spec §3 and §5 formulas
(Python, half away from zero; none lies within 1e-6 of a rounding half):

  Raw Data rows (pages 2 and 3), RAW_DATA_TABLE order (Standard = Task 1a's name):
    25 | <std> | 25.00180 | 25.00220 | 25.00232 | 25.00211
    50 | <std> | 49.99736 | 49.99778 | 49.99784 | 49.99766
    75 | <std> | 74.96082 | 74.96098 | 74.96120 | 74.96100
    100 | <std> | 99.92809 | 99.92852 | 99.92866 | 99.92842
    125 | <std> | 124.91779 | 124.91833 | 124.91866 | 124.91826
    150 | <std> | 149.93011 | 149.93142 | 149.93154 | 149.93102
    175 | <std> | 174.94715 | 174.97475 | 174.94786 | 174.95659
    200 | <std> | 199.94360 | 199.94444 | 199.94462 | 199.94422
    225 | <std> | 224.91574 | 224.91590 | 224.91608 | 224.91591
    275 | <std> | 274.86736 | 274.86789 | 274.86780 | 274.86768
    300 | <std> | 299.88228 | 299.88244 | 299.88326 | 299.88266
  Relative Error rows (pages 4 and 5), from RESP onwards; the first six cells are PT, "0.01" and the Raw Data B1..BAVG:
    25:  0.04000 -0.00720 -0.00880 -0.00928 -0.00928 -0.00232 0.00052 0.00208 A
    50:  0.02000 0.00528 0.00444 0.00432 0.00528 0.00264 0.00048 0.00096 A
    75:  0.01333 0.05227 0.05205 0.05176 0.05227 0.03918 0.00038 0.00051 A
    100: 0.01000 0.07196 0.07153 0.07139 0.07196 0.07191 0.00057 0.00057 A
    125: 0.00800 0.06581 0.06538 0.06511 0.06581 0.08221 0.00087 0.00070 A
    150: 0.00667 0.04662 0.04574 0.04566 0.04662 0.06989 0.00143 0.00095 A
    175: 0.00571 0.03021 0.01443 0.02980 0.03021 0.05285 0.02760 0.01577 A
    200: 0.00500 0.02821 0.02779 0.02770 0.02821 0.05640 0.00102 0.00051 A
    225: 0.00444 0.03746 0.03739 0.03731 0.03746 0.08426 0.00034 0.00015 A
    275: 0.00364 0.04826 0.04806 0.04810 0.04826 0.13264 0.00053 0.00019 A
    300: 0.00333 0.03926 0.03920 0.03893 0.03926 0.11772 0.00098 0.00033 A
  Uncertainty Budget rows (pages 6 and 7), UNC_BUDGET_TABLE order:
    25 3.40000E-03 3.10000E-02 2.72274E-04 1.57198E-04 1.70000E-03 1.96299E-03 1.78979E-02 4.08248E-03 1.85410E-02 1.00000E+06 2.00 0.03708 0.14833 0.36 0.36
    50 5.00000E-03 3.10000E-02 2.61534E-04 1.50997E-04 2.50000E-03 2.88675E-03 1.78979E-02 4.08248E-03 1.87512E-02 1.00000E+06 2.00 0.03750 0.07500 0.36 0.36
    75 7.50000E-03 4.65000E-02 1.90788E-04 1.10151E-04 3.75000E-03 4.33013E-03 2.68468E-02 4.08248E-03 2.77532E-02 1.00000E+06 2.00 0.05551 0.07401 0.21 0.21
    100 1.00000E-02 6.20000E-02 2.97041E-04 1.71497E-04 5.00000E-03 5.77350E-03 3.57957E-02 4.08248E-03 3.68288E-02 1.00000E+06 2.00 0.07366 0.07366 0.21 0.21
    125 1.25000E-02 7.75000E-02 4.39204E-04 2.53574E-04 6.25000E-03 7.21688E-03 4.47446E-02 4.08248E-03 4.59343E-02 1.00000E+06 2.00 0.09187 0.07350 0.21 0.21
    150 1.50000E-02 9.30000E-02 7.93242E-04 4.57979E-04 7.50000E-03 8.66025E-03 5.36936E-02 4.08248E-03 5.50557E-02 1.00000E+06 2.00 0.11011 0.07341 0.21 0.21
    175 1.75000E-02 1.08500E-01 1.57333E-02 9.08365E-03 8.75000E-03 1.01036E-02 6.26425E-02 4.08248E-03 6.48221E-02 5.18660E+03 2.00 0.12968 0.07410 0.21 0.21
    200 2.00000E-02 1.24000E-01 5.44426E-04 3.14325E-04 1.00000E-02 1.15470E-02 7.15914E-02 4.08248E-03 7.33173E-02 1.00000E+06 2.00 0.14664 0.07332 0.21 0.21
    225 2.25000E-02 1.39500E-01 1.70098E-04 9.82061E-05 1.12500E-02 1.29904E-02 8.05404E-02 4.08248E-03 8.24545E-02 1.00000E+06 2.00 0.16491 0.07329 0.21 0.21
    275 2.75000E-02 1.70500E-01 2.83608E-04 1.63741E-04 1.37500E-02 1.58771E-02 9.84382E-02 4.08248E-03 1.00737E-01 1.00000E+06 2.00 0.20147 0.07326 0.21 0.21
    300 3.00000E-02 1.86000E-01 5.25738E-04 3.03535E-04 1.50000E-02 1.73205E-02 1.07387E-01 4.08248E-03 1.09881E-01 1.00000E+06 2.00 0.21976 0.07325 0.21 0.21
  (The S.D. column matches the Excel's B15:B25 values. The u_c values match spec §9.)

The tests:
  1. Both directions: 7 pages, missingData [], and every page's text equals its literal list. The lists include:
       - the frame: "Page x of 7"; the dates "September 11, 2026"; Recorded by "Nattawat Rooplor";
       - the standards table, with its Due Dates in long form;
       - "Machine Resolution: 0.01 mm";
       - the temperatures "26.4" six times per Raw Data page;
       - the class table and the two foot lines.
     Every font is Sarabun. The logo and the signature print on all 7 pages. No text contains "{DIR_UNIT}", "::",
     "…", "Felative" or "Uncetainty".
     1b. Each deliberate difference from the Excel, asserted cell by cell:
       - the frame replaces the Excel's three-block sheet header; dates are long form; Recorded Date = calibration date;
         Reviewed By and Reviewed Date come from the signature;
       - Raw Data: the Standard column is added; the run temperatures sit in Start/End rows instead of the Excel's
         Round 1-3 block; no %RH; the RES line; Note/Remark;
       - Relative Error:
           - the Error (mm) column is added, and the two typos are corrected;
           - the reported error is the run with the largest |e%|, sign kept (the Excel uses a signed MAX; row 25
             prints -0.00928, the Excel -0.00720);
           - the Average is not truncated;
           - the class table is the full ASTM 2020 table, in mm and %;
           - the Excel's Classify columns Q-T are not printed;
       - Uncertainty Budget: spec §5 columns. U_std, Bias_std, u_bias and CMC are added; u_temp, u_int and u_rep are
         dropped. u_sd uses √3 (the Excel √n-1), u_cal k=2 (the Excel k=1), u_res includes √2, v_eff is capped at
         1,000,000, and Report U = max(U %, CMC) rounded up to 2 s.f.
  2. Ascending only: 4 pages ("Page 4 of 4"). Descending only: 4 pages. Varied rounds (rounds 1-6 = 26.4, 26.5, 26.4,
     26.5, 26.4, 26.5; rounds 7-12 = 25.0, 25.1, 25.1, 25.2, 25.2, 25.6) print:
       - Ascending: Start 26.4 26.4 26.4 and End 26.5 26.5 26.5;
       - Descending: Start 25.0 25.1 25.2 and End 25.1 25.2 25.6;
     each one under or over its own Reading Position column (check x against declaredRecordTableColumnWidths, as
     54C3 test 5). A typed remark prints only on its own direction's Raw Data page. A draft that is not reviewed has
     missingData [] and prints no Reviewed By, date or signature. Untouched INS boxes give exactly INS1 … INS6.
  3. 20 points per direction: still 7 pages, every page equals its list, and every table's drawn bottom lies within
     its box and above the first element under it.
  4. Real jsPDF + real Sarabun: the same text on the same 7 pages; no text element clipped; no "…"; no record-table
     text below 7 pt; the standards table is not shrunk below 8 pt; "September 30, 2026" fits each date box on one line.
  5. Shape, as 54C3 test 5:
       - the page order and rules;
       - unique ids; fonts; element types;
       - the exact columns, header rows, percents (summing to 100) and columnNumberFormat of each table;
       - booleanText and the INS labels equal to CROSSHEAD_RECORD_INPUTS byte for byte;
       - columnsLayout and dueDateFormat; every date dateFormat;
       - header data only from Company settings;
       - no overlap, and everything inside the page;
       - the recordInputs missing check throws;
       - createTemplate → getTemplate keeps everything, and the script's document equals createTemplate's, key for key.
  6. The run, as 54C3 test 6:
       - report only by default;
       - --apply writes one document, and a second --apply stops;
       - 0 or 2 recorder templates stop;
       - wrong directions stop;
       - a missing block (DTE3), column (M_SD) or record input (INS4) stops, naming it;
       - the Phase 64A template (no DTS/RESM/SD) stops;
       - parseArgs.

## Task 4 — The run (same file as Task 2)
As the Force script :745-811:
  - `parseArgs --recorder-template "<exact name>" [--apply]`, with the key check before connecting;
  - exactly one recorder template with that name, of any status;
  - exactly Ascending and Descending;
  - every REQUIRED_BLOCK_IDS block, every table column and INS1-6 present;
  - stop if a PDF template named "Crosshead Displacement ASTM E2309 Data Record" exists;
  - report lines with each page's element count and rule;
  - --apply writes ONE pdf_templates document. Never update or delete.
package.json: add one line "create:crosshead-data-record": "tsx scripts/createCrossheadDataRecordPdfTemplate.ts".
Run, one after another: the new test, the full suite, `npx.cmd tsc --noEmit`, `npm.cmd run build`, and a
scratch-tsconfig check of the script and the test (outside the project, as 64C §1). Do NOT run the script against the
database.

## Task 5 — Report
Write docs/PHASE_65B_RESULT.md with:
  - pre-work output; test counts before and after; tsc; build; scratch tsconfig;
  - Task 1 answers a–f with file:line and measurements;
  - files changed: exactly the allowed ones, with git status before and after;
  - the template as built: each page's elements, y positions and heights, table percents, job-info widths;
  - every deliberate difference the test asserts, and any other difference found (= stopped);
  - a mutation check (at least three single changes that make the test fail, restored byte for byte);
  - the owner's steps IN THAI, numbered:
      (1) the key, the report-only command and the --apply command (npm.cmd, --recorder-template
          "Crosshead Displacement ASTM E2309 Rev.2"), with the exact lines he must see;
      (2) in the app he used for the 65A2 check: PDF Templates shows the new template under "Calibration data record
          (Record)";
      (3) open the Rev.2 test record from the 65A check → Preview Data Record (Draft) → pick the template, and what he
          must see on each page, with one row of each table written out. Do NOT commit the test record;
  - what in this prompt proved wrong.
Update only the 65B row of docs/PHASE_65A2_STATUS.md.

## Constraints
  - Touch ONLY:
      scripts/createCrossheadDataRecordPdfTemplate.ts (new)
      src/services/__tests__/phase65bCrossheadDataRecordPdfTemplate.test.ts (new)
      package.json (one line)
      docs/PHASE_65B_RESULT.md (new)
      docs/PHASE_65A2_STATUS.md (the 65B row only)
    Anything else: stop and ask.
  - Do NOT modify existing tests, fixtures, the Force scripts, the Crosshead certificate script or any app file. Do
    NOT import from a Force script.
  - Do NOT add dependencies. Do NOT run any script against Firestore. Do NOT import, publish or commit anything.
  - Do NOT type the Excel's logo, address, phone or the Thai inspection texts into the template.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_65B_RESULT.md` shows:
   - the new test green;
   - the full suite above 4386 with nothing failing except the known load-flaky test (shown passing alone);
   - tsc and build at exit 0;
   - only the allowed files changed.
2. The owner runs the script report-only, then with `--apply`. "Crosshead Displacement ASTM E2309 Data Record" then
   appears in PDF Templates under "Calibration data record (Record)".
3. On the Rev.2 test record, Preview Data Record (Draft) with this template shows:
   - the DRAFT watermark and 7 pages (4 if only one direction was ticked);
   - dates such as "September 11, 2026";
   - the inspection checks and the standards table on page 1;
   - the Raw Data 25 mm row `25 | CAL-DMN-001 - … | 25.00180 | 25.00220 | 25.00232 | 25.00211`;
   - the Relative Error 25 mm row, ending `-0.00928 | -0.00232 | 0.00052 | 0.00208 | A`;
   - the Uncertainty Budget 25 mm row, ending `2.00 | 0.03708 | 0.14833 | 0.36 | 0.36`;
   - every text in Sarabun.
