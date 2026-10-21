# Phase 54C3 (re-run) — Script that creates the Force data-record PDF template (Excel RawData, RelErr, UncBudget)

## Model and effort
**Claude Opus 5.5 · Effort: High**
The first run stopped at its gate (`docs/PHASE_54C3_RESULT_STOPPED.md`). The owner ruled on all six points
(2026-10-21), and 54C3A, which is built, cleared the two that needed code. This run builds the template with
those rulings. It adds new files only: one admin script, one test and one `package.json` line, the same shape
as 50H2. The hard part is that every failure is silent: a wrong key, a wrong decimal or a clipped cell still
gives a plausible PDF, just a wrong backup record. So the proof is a test that prints the template with the
golden record and compares every printed string, page by page, with the Excel.
**STOP rather than work around it** if any of these happens:
- an Excel value in the page plan has no source on a committed Rev.3 record (column, block or record key), other
  than the "-" cells listed under Deliberate differences;
- a printed string differs from the Excel and the difference is not in the Deliberate differences list;
- the Task 1 space check shows that 20 calibration points do not fit on a direction page of any table;
- a character the template must print has no glyph in Sarabun (ₙ/ᵢ print as n/i; ν is not printed, see 3A);
- getting a page right would need a change to any app file (renderer, builder, service, types), a fixture or the
  recorder template;
- you would have to edit an existing test;
- 54C3A is not in the working tree as its RESULT describes (Task 1a).

## Context for a fresh session
- The first run and its gate answers: `docs/PHASE_54C3_RESULT_STOPPED.md`.
  - §2a: the full mapping table, Excel cell → LIMS source. Still valid, except that the Standard cells now have
    a source (54C3A).
  - §2c: the space numbers. §2e: the glyph check. §3: the options the owner chose from.
- Owner rulings 2026-10-21 (`docs/PHASE_54_STATUS.md`, "Owner rulings on the 54C3 gate"):
  - **1A** (done in 54C3A): a record table prints a standard as `<equipmentCode> - <equation name>` (= the
    Excel's "CAL-FRC-003 - Tensile 2-20 kN"). The RawData residual row's Standard cell prints "-".
  - **2A**: the parts the Excel repeats on every page get their own front pages, printed once:
    - RawData front page: Preliminary inspection + Usage Standard Reference;
    - RelErr front page: Tables 1 and 2 + the A19 note.
    That makes 10 pages, or 6 for one direction.
  - **3A**: the UncBudget header prints "v_eff" (Sarabun has no ν).
  - **4A** (done in 54C3A): a direction's blank free Remark is not missing data and prints nothing.
  - **5**: the zero row's Run 3′ STD-Force (RawData N16) and F′ (RelErr M24) print "-" where the Excel is blank.
  - **6**: the Start Temp. row sits directly above the RawData table header.
- Earlier owner decisions still hold: "Owner decisions for 54C3", "Owner decisions for 54C2", "Carry-over for 54C"
  and "Owner decisions for 54C" in the same file.
- Previous results:
  - `docs/PHASE_54C3A_RESULT.md` (the standard name and the remark exemption);
  - `docs/completed/PHASE_54C1_RESULT.md` §3–§4, §8, §10 (display options);
  - `docs/completed/PHASE_54C2_RESULT.md` §3 (Rev.3's 12 columns and 19 blocks);
  - `docs/completed/PHASE_54B_RESULT.md` (the data-record module);
  - `docs/completed/PHASE_50H2_RESULT.md` §4–§6 (the certificate script this phase copies).
- The Excel is `docs/reference/FORCE_RECORD_FINAL.xlsm`, sheets **RawData**, **RelErr** and **UncBudget**.
  - The cell dump `docs/reference/FORCE_RECORD_FINAL_CELLS.md` (RawData :77-618, RelErr :619-1475, UncBudget
    :1476-2967) predates the Excel fixes. Use it for labels and static text only.
  - Numbers come from `src/services/__tests__/fixtures/forceIso7500Excel.ts` (`EXCEL`).
  - The first run read the xlsm's cached values with openpyxl (Python 3.13 has it; run it outside `-I`). Use that
    if a cell is in doubt.

Verified facts. The first run and 54C3A read these on 2026-10-21; locate each by content if a line moved:
- **Excel print setup** (sheet XML of the xlsm):
  - RawData: A4 landscape, print area A1:N66, Print Titles rows 1–12, page break after row 37. Page 1 = 1st
    direction (rows 13–37), page 2 = 2nd direction (rows 39–66, incl. A64 "Note/Remark"). Columns P–R (the Unit
    Conversion Table) are outside the print area.
  - RelErr: A4 landscape, Print Titles rows 1–19, page break after row 51. Page 1 = 1st direction (rows 21–51),
    page 2 = 2nd direction (rows 53–83).
  - UncBudget: A4 landscape, Print Titles columns A:B and rows 1–3, page break after row 27, 2 pages wide. Per
    direction: left page = columns A–S (19), right page = A, B, T–AG (16) (owner's print preview).
- **Excel number formats** (xlsm cellXfs; the first run re-read the disputed ones):
  - RawData:
    - A, B, C, F, I, L General;
    - D, G, J, M (mV/V) `0.00000`;
    - E, H, K, N (STD-Force) General;
    - H13 `0.00000`.
  - RelErr:
    - A `#,##0`;
    - B, C, E, F, H, I, M `#,##0.00000`;
    - D, G, J, K, L, N, O `0.000`;
    - P General;
    - row 44 B/C/E/F/H/I `0.00000`, K44 `0.000` (value 0.06 → "0.060"), P44 General (1);
    - D46 General, F46 `0.000;\-0.000;0.000;@`, H46 General;
    - D49–D51 `0.0;;;@`.
  - UncBudget:
    - A `#,##0`; B General;
    - C–AB `0.00000`; AC `0.00E+00`; AD `0.00`; AE, AF `0.00000`; AG `0.00`;
    - D4 `#,##0` (50), I4 `0.0` (0.4).
    - O, U, X hold text ("0.13", "0.13", "0.02"), so they print as Excel shows them.
- **xlsm cached values that differ from the dump**:
  - RawData B39 "Compression".
  - RawData L16, M16, N16 and RelErr M24 are blank (ruling 5).
  - RawData A14 is empty; "Cal. Point(kN)" is in A15, on the Start Temp. row (ruling 6).
  - The D9/D10/D11/A19 texts in the xlsm are the OLD ones; the corrected ones are below.
- **Script pattern**: `scripts/createForceCertificatePdfTemplate.ts` and its test
  `src/services/__tests__/phase50h2ForceCertificatePdfTemplate.test.ts` (50H2 RESULT §3–§6).
  - Report-only by default; `--apply` writes ONE `pdf_templates` document, never updates or deletes, and stops on
    a duplicate name.
  - It reads the direction ids from the recorder template by label. Element ids are fixed.
  - Proofs: the real-Sarabun clipping check and the `createTemplate`→`getTemplate` round trip.
  - `package.json` holds its `create:force-certificate` line.
- **Rev.3**: `src/services/__tests__/fixtures/forceIso7500Rev3Template.ts` (`FORCE_REV3_TEMPLATE`, "Force ISO
  7500-1 Rev.3").
  - Its test `phase54c2ForceRev3Template.test.ts` holds the block harness (`textsOf`) and the golden block texts
    (`GOLDEN`).
  - Blocks: DFN DUNIT DRES DDT DTS1-4 DTE1-4 DZ1-3 DF0 DF0CLS DWORST DOVERALL.
  - The 12 new columns: SQ HREP ERES MRES UCERT PCAL TDRIFT STEMP DSTD VDRIFT LIN YLIN (Excel G H L M O P R S U V
    X Y).
  - The other 42 columns are Rev.2's: `forceIso7500Template.ts` `FORCE_COLUMNS` :214 and
    `forceIso7500CertificateTemplate.ts` `FORCE_CERT_COLUMNS` :40.
- **The record table**:
  - A data row is at least **18 pt** at any font up to 8 pt (`minRowHeight = 18`, `cellPadding = 4`:
    `renderRecordTable.ts` `renderRecordTable` and `pdfTemplateRenderer.ts` `measureRecordTableHeights`), so 20
    points = 360 pt.
  - Header rows are static text. Every `{DIR_UNIT}` inside a cell's text prints the direction's reporting unit
    (`placeRecordTableHeaderGrid`, `.split('{DIR_UNIT}').join(unit)`), so `"UUC-Run-1({DIR_UNIT})"` prints
    `UUC-Run-1(kN)` and RawData needs no unit row.
  - A header cannot hold block values, so the Start Temp. row is text elements above the table (ruling 6).
  - `columnWidthMode: 'custom'` + `columnWidthPercents` gives width = totalWidth × percent ÷ Σpercents, with no
    36 pt floor (`declaredRecordTableColumnWidths`). Use it on every table, so that the text rows under and over
    a table (temperatures, residual row) can be placed exactly under its columns.
  - A 'standard' cell prints `<equipmentCode> - <equation name>` from `record.standardSnapshots`, in draw and
    measure alike (54C3A, `recordStandardLabel.ts`). A null cell prints "" and a "-" cell prints "-".
- **Display options** (54C1 RESULT §3–§4):
  - `TextElement.booleanText {true,false}`.
  - `RecordTableElement.columnNumberFormat { [key]: { decimals, scientific? } }`, keyed like `columns`. It applies
    only to a finite number, with Excel half-away rounding.
  - `StandardsTableElement.columnsLayout: 'dataRecord'`: 5 columns, one row per standards line (max 6), **row
    height = element height ÷ 7**. Each cell wraps, then shrinks in 0.5 pt steps to 6 pt, then clips. "→" prints
    only in Sarabun.
- **Space** (first run, real jsPDF + real Sarabun, gaps taken as 0):
  - Landscape A4 is 841.89 × 595.28 pt. Line height at 7 pt: Latin 9, Thai 10.15; at 8 pt: 10 and 11.6.
  - With a company header ≤ 20 pt, the job-info rows ≤ 30 pt and the footer at the bottom, the body is
    **y 70–580 = 510 pt**. The direction pages then need:
    - RawData 431 pt (79 spare): direction line + Start Temp. + table 26 + 360 + residual + End Temp. + Remark.
    - RelErr 468 pt (42 spare): direction + table 18 + 18 + 360 + residual + zero check + range summary.
    - UncBudget 422 pt (88 spare).
  - The standards table with the golden 3 standards needs at least 154 pt at 802 pt wide (all cells reach 6 pt),
    210 pt at 470–560 pt wide. The equation cells need 3+ lines.
  - The INS1–INS6 texts are 287–321 pt wide at 7 pt. RawData header labels are up to 60.2 pt at 7 pt bold. The
    Accessory value is 179.6 pt at 8 pt; the address is 346.8 pt at 8 pt.
  - **The 50H2 portrait header (100 pt) does not fit this budget.** Keep the header compact: a small logo, the
    address on one line, and "Tel.:" + phone, website and "Page x of y" side by side on the next line.
- **Glyphs** (Sarabun-Regular/Bold cmap): → ° Δ √ ′ − × — – ± and every Thai code point of INS1–INS6 are present.
  ₙ ᵢ ν ℃ are missing. normalizePdfText prints ₙ→n, ᵢ→i, ℃→°C (`pdfTemplateRenderer.ts` normalizePdfText).
- **Keys**:
  - Module scope `'calibrationDataRecords'` (54B).
  - Recorded by = `record.contextSnapshot.job.assignedStaffName` (54A).
  - Reviewer: image `record.reviewerSignature`, text `record.reviewerSignature.signerName` / `.signedDate`
    (signature keys are never missing data).
  - INS: `record.recordInputs.INS1`…`INS6`. A committed record always holds all six `true`
    (calibrationRecordService commit check). On a Draft, an untouched box is absent and takes the missing-data
    path.
  - Free Remark: `record.directions.<id>.remark`, present only when typed. Blank or absent = not missing, prints
    nothing (54C3A).
  - The print context carries `company.{logo,address,phone,website}` (recordTemplatePrintService
    `prepareRecordDataContext`) and `page.counter` ("Page x of y", pdfDataResolver).
  - A page whose 'performed' rule is not met is dropped before counting (pdfTemplateRenderer
    `renderTemplateWithContext`).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_54C3_PROMPT_FORCE_DATA_RECORD_PDF_TEMPLATE.md — this file (facts, rulings, page plan)
  - docs/PHASE_54C3_RESULT_STOPPED.md — §2 (mapping, space, glyphs) and §3
  - docs/PHASE_54C3A_RESULT.md — §4
  - docs/PHASE_54_STATUS.md — only the "Owner rulings on the 54C3 gate", "Owner decisions" and "Carry-over for 54C" sections
  - scripts/createForceCertificatePdfTemplate.ts — the pattern to copy (whole file)
  - src/services/__tests__/phase50h2ForceCertificatePdfTemplate.test.ts — harness: fake db, fake jsPDF, golden committed
    record, real-Sarabun line check, the run tests (copy what you need; test files cannot import each other)
  - src/services/__tests__/phase54c3aStandardLabelAndRemark.test.ts — the golden record on Rev.3 with snapshots
  - src/services/__tests__/phase54c2ForceRev3Template.test.ts — Rev.3 block harness (textsOf, GOLDEN)
  - src/services/__tests__/fixtures/forceIso7500Rev3Template.ts, forceIso7500Template.ts :150-230 (column ids/labels),
    forceIso7500Excel.ts (EXCEL)
  - docs/reference/FORCE_RECORD_FINAL_CELLS.md — lines 77-618 (RawData), 619-1475 (RelErr), 1476-1560 (UncBudget
    rows 1-8 and 26-30); labels and static text only
  - src/modules/pdf-template-builder/types.ts and models/PdfElement.ts (createPdfElement) — element interfaces
Do not survey other files. If you need one, name it and why in the RESULT.
Work ONLY in C:\Users\seela\Desktop\LIMS-New. Never use GitHub or a cloud copy.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Uncommitted work is normal: do not commit, do not ask for a commit or a
clean tree. Baseline: npm.cmd test (54C3A RESULT: 226 files / 3867 tests) and npx.cmd tsc --noEmit. Record both.

## Task 1 — Gate (nothing else starts until this is reported)
Answer each with file:line evidence:
  a. 54C3A IS HERE. recordStandardLabels / isRecordDirectionRemarkKey exist as 54C3A RESULT §3-§4 says, and
     phase54c3aStandardLabelAndRemark.test.ts passes. If not = STOP.
  b. MAPPING. Take the table of PHASE_54C3_RESULT_STOPPED.md §2a. Confirm each source again in the current code. Add
     the decimals you will set, and the two changes: the Standard cells (M_STD, now printed by name) and the residual
     row's Standard cell (static "-"). Any Excel value without a source (other than the "-" cells) = STOP.
  c. SPACE, with the page plan below and the font sizes and coordinates you choose (not below 7 pt body). For every
     page, list the boxes from top to bottom with y and height:
       - the company header and the job-info rows;
       - everything the page holds (front pages: the inspection block and the standards table; Tables 1 and 2 and
         the A19 note);
       - every direction page with 20 points, plus everything under the table.
     Show that each fits inside 595 pt with nothing overlapping. If a direction page cannot hold 20 points = STOP,
     with the numbers.
  d. GLYPHS. Every non-ASCII character the template itself types (static texts, header rows), checked against the
     Sarabun cmap. "ν" must not appear anywhere in the template. Any other missing glyph = STOP.
STOP and report if any answer contradicts this prompt.

## Task 2 — The template (scripts/createForceDataRecordPdfTemplate.ts, new)
Export buildForceDataRecordPdfTemplate(recorderTemplate), returning Omit<PdfTemplate,'id'>:
  - name "Force ISO 7500-1 Data Record", scope 'calibrationDataRecords', A4 LANDSCAPE, 10 pages;
  - every element from createPdfElement, with fixed unique ids; top-level `elements` = page 1's;
  - direction ids read from the recorder template by label ("Tension"/"Compression", exactly two), as the 50H2 script;
  - every text element and every table style in font 'Sarabun';
  - you choose the coordinates, following the Excel's rows and columns.

On EVERY page:
  - the company header as the 50H2 certificate, but compact (see Space): logo (company.logo, keep aspect),
    company.address, "Tel.: " + company.phone, company.website, page.counter ("Page x of y");
  - the sheet's job-info rows (row 1 labels, row 2 values), 8 pt:
      RawData pages: Request No. | Cal. Date | UUC Name | Manufact. | Model | S/N | ID | Accessory | Recorded by |
                     Recorded Date | Reviewed By | Reviewed Date
      RelErr and UncBudget pages: the same without "Cal. Date" (as their row 1).
    Keys: job.jobId, item.calibrationDate, item.name, item.manufacturer, item.model, item.serialNumber, item.assetTag,
    item.accessories, job.assignedStaffName, item.calibrationDate (Recorded Date), reviewerSignature.signerName,
    reviewerSignature.signedDate (all under record.contextSnapshot / record). Also the reviewer's signature image
    (record.reviewerSignature) beside Reviewed By / Reviewed Date. Dates DD/MM/YYYY;
  - footer: one empty static text element, 8 pt, bottom right (the owner types the Form No. later in the builder).

Page order and rules (ruling 2A):
  p1  RawData front                 — no rule (always)
  p2  RawData Tension               — performed Tension
  p3  RawData Compression           — performed Compression
  p4  RelErr front                  — no rule (always)
  p5  RelErr Tension                — performed Tension
  p6  RelErr Compression            — performed Compression
  p7  UncBudget Tension left        — performed Tension
  p8  UncBudget Tension right       — performed Tension
  p9  UncBudget Compression left    — performed Compression
  p10 UncBudget Compression right   — performed Compression
One direction → 6 pages, "Page 6 of 6".

RawData front page (Excel rows 4–11, printed once):
  - "Preliminary inspection". Then six rows: each the static text C4–C9 (English / Thai, copied exactly =
    FORCE_RECORD_INPUTS[0..5].label) and its INS1–INS6 text element with booleanText
    { true: 'Normal', false: 'Abnormal' }.
  - "Condition of Machine" + static "Normal". Do NOT print A10 "Note (if any)".
  - "Usage Standard Reference" + a standards-table element: columnsLayout 'dataRecord', font 'Sarabun', as wide as
    the page allows, and tall enough that no golden cell needs to shrink below 7 pt if the space allows (report the
    smallest size used).

RawData direction page (one direction):
  - direction line (row 13): the direction name, "UUC-Unit (Input)" + DUNIT, "STD-Unit (Output)" + DUNIT,
    "Resolution, r" + DRES;
  - "Start Temp. (°C)" + DTS1–DTS4, each over its Run 1 / 2 / 3 / 3′ UUC-Run column, directly above the table
    (ruling 6);
  - record-table, one header row:
      Cal. Point({DIR_UNIT}) | Standard | then for Run 1, 2, 3, 3′ (3′ written with ′):
      UUC-Run-n({DIR_UNIT}) | STD-Run-n (mV/V) | STD-Force-n({DIR_UNIT})
    Columns M_PT, M_STD, M_U1, M_S1, M_F1, M_U2, M_S2, M_F2, M_U3, M_S3, M_F3, M_U3R, M_S3R, M_F3R. Measured
    points only;
  - residual row (row 36): "0", "-" (Standard, ruling 1A), DZ1 / DZ2 / DZ3 under UUC-Run-1/2/3, "-" in every STD
    cell and in the whole Run 3′ group;
  - "End Temp. (°C)" + DTE1–DTE4 (row 37);
  - "Note/Remark" + record.directions.<this direction id>.remark.
  Decimals: mV/V 5; STD-Force 5 (owner decision); Cal. Point and UUC readings as recorded (no columnNumberFormat);
  Standard as 54C3A prints it.

RelErr front page (Excel rows 4–19, printed once):
  - Table 1 (A4 title; Name | Unit | Meaning; rows 6–11).
  - Table 2 (A13 title; Class | q (indication) | b (repeatability) | v (reversibility) | f0 (zero) | a (resolution);
    rows 15–18 as the Excel shows them).
  - The A19 note.
  - Four texts are CORRECTED (owner decision, exact strings):
      D9  v = (F − F') / F × 100. Shown as "-" if no backward (reverse) reading was recorded. When the reverse run was recorded, v is included in the point class.
      D10 f0 = F0 / FN × 100. F0 = residual reading after force removal. FN = highest calibration point tested in that direction/range.
      D11 a = r / Fi × 100. r = resolution of the force indicator.
      A19 All values are maximum permissible (absolute value of the metric must not exceed these).
  D6 "qᵢ = (Fᵢ − F) / F × 100, …" prints with i (the template may type ᵢ; normalizePdfText prints i).

RelErr direction page (one direction):
  - the direction name (row 21);
  - record-table, 16 columns, header rows 22 and 23:
      Cal. Point | F1 (UUC) | F1 (STD) | q1 | F2 (UUC) | F2 (STD) | q2 | F3 (UUC) | F3 (STD) | q3 | q (mean) | b |
      F' (Rev.) | v | a | Point Class
    The unit row (row 23) has {DIR_UNIT} where the Excel has "N". Columns M_PT, M_U1, M_F1, M_Q1, M_U2, M_F2, M_Q2,
    M_U3, M_F3, M_Q3, M_QM, M_B, M_F3R, M_V, M_A, M_CLS. Decimals: forces 5 (UUC and STD); q1–q3, q (mean), b, v, a
    3; Cal. Point as recorded; Point Class as computed;
  - residual row (row 44): "0 (residual)", DZ1 "-" "-" DZ2 "-" "-" DZ3 "-" "-", DF0 under q (mean),
    "-" "-" "-" "-", DF0CLS under Point Class;
  - "Zero Error Check (after force removal)" (rows 45–46): "F0 (residual)", "FN (max range)" DFN, "f0" DF0,
    "Class (f0)" DF0CLS;
  - "Range Summary — <direction>" (rows 48–51): "Worst-case point class (q,b,v,a)" DWORST, "Zero error class (f0)"
    DF0CLS, "Overall Class — <direction>" DOVERALL.

UncBudget pages (one direction, two pages):
  - direction line (row 4): the direction name, "F_N" DFN, DUNIT, "Resolution, r" DRES, "ΔT_max" DDT (left page);
    the right page repeats only the direction name, as Excel's column A;
  - left record-table, 19 columns (A–S), row 5 labels and row 6 units:
      Cal. Point | Standard Used | q1 | q2 | q3 | q avg | Eval., s(q) | Dist. Factor | u_rep (Type A) | aZ | aF |
      Eval. (aF,aZ) | Dist. Factor | u_res (Type B) | Cal. Uncert. (Cert.) | Dist. Factor | u_cal | Temp.Drift×ΔT |
      Dist. Factor
    Columns M_PT M_STD M_Q1 M_Q2 M_Q3 M_QM M_SQ M_HREP M_UREP M_AZ M_AF M_ERES M_MRES M_URES M_UCERT M_PCAL M_UCAL
    M_TDRIFT M_STEMP;
  - right record-table, 16 columns (A, B, T–AG):
      Cal. Point | Standard Used | u_temp | Drift of Std. | Dist. Factor | u_drift | Lin. Approx. | Dist. Factor |
      u_lin | u_std (Type B) | u_c | v_eff | k | U | CMC | Report U
    ("v_eff", ruling 3A). Columns M_PT M_STD M_UTEMP M_DSTD M_VDRIFT M_UDRIFT M_LIN M_YLIN M_ULIN M_USTD M_UC M_NU
    M_K M_U M_CMC M_REPU;
  - row 6 units as the dump (√n, √3, k=2, 95.45%, %, -), with {DIR_UNIT} for the Cal. Point "N";
  - decimals: every numeric column 5, except:
      - ν_eff (M_NU) { decimals: 2, scientific: true };
      - k 2 and Report U 2;
      - Cal. Point as recorded;
      - Cal. Uncert. (Cert.), Drift of Std. and Lin. Approx. (M_UCERT, M_DSTD, M_LIN) as recorded, so they print as
        the Excel's text ("0.13"); check this against EXCEL.
Do NOT use checkbox, chart or treb-table elements.

## Task 3 — The test (src/services/__tests__/phase54c3ForceDataRecordPdfTemplate.test.ts, new)
Render with pdfTemplateRenderer.renderTemplateWithContext. Use a fake jsPDF that captures text per page, and the
golden committed record on FORCE_REV3_TEMPLATE: both directions, Run 3′ done, Reviewed with a signature and
Position, Job Staff set, the 50H2 standardSnapshots, no free remark typed.
  1. 10 pages; missingData [].
     - Every page's text equals a list written out literally in the test. Build it from the dump's labels, the EXCEL
       values formatted at the decimals above with Excel half-away rounding (generated from the fixture, not from
       the render), and the Rev.3 golden block texts.
     - It may differ ONLY by the Deliberate differences below.
     - Every font drawn is Sarabun. The signature image is drawn on all 10 pages. No printed text contains "::" or ν.
  2. One direction and Draft.
     - Tension only: 6 pages (RawData front, RawData T, RelErr front, RelErr T, UncBudget T left, right),
       "Page 6 of 6".
     - Compression only: 6 pages, the same with C.
     - A typed free remark on Tension prints under "Note/Remark" on the RawData Tension page only.
     - Draft (not Reviewed): the DRAFT preview renders; report the missingData list it gives.
  3. 20 calibration points per direction: still 10 pages, every point on its own direction page.
  4. No clipping, with the REAL jsPDF and REAL Sarabun (as 50H2 test 4).
     - Every text element's golden text fits its box.
     - No standards-table cell of the golden standards is clipped; report the smallest size the shrink reached.
     - Every 20-point table ends above the first element under it.
     - Prove the check works by shrinking one box temporarily, then restore it.
  5. Template shape:
     - page rules and order (front pages have no rule); ids unique;
     - every font 'Sarabun'; element types limited; scope 'calibrationDataRecords'; landscape;
     - the exact columns, columnWidthMode/percents and columnNumberFormat of each table;
     - booleanText on INS1–INS6; columnsLayout 'dataRecord';
     - header data only from Company settings;
     - no template text contains ν; no two boxes overlap and all lie inside the page;
     - createTemplate → getTemplate keeps it; the script's document equals createTemplate's key for key.
  6. The run, as the 50H2 test 6:
     - report only; --apply writes one document; a second --apply stops;
     - 0 or 2 recorder templates stop; wrong directions stop;
     - a missing block or column stops naming it;
     - parseArgs.
Then a visual check, as 50H2 §6: render the golden and the 20-point PDFs with the real jsPDF and Sarabun into a temp
folder OUTSIDE the project, rasterise, look at every page, then delete them. Report what you saw.

Deliberate differences from the Excel (the test asserts each; anything else that differs = STOP and report):
  - Dates and people:
    - dates DD/MM/YYYY;
    - Recorded by = Job Staff (54A);
    - Recorded Date = Job item calibration date (Excel blank);
    - Reviewed By / Reviewed Date from the reviewer's signature, with the signature image (Excel: typed name, blank
      date).
  - Header and footer: the company header (logo, address, phone, website, Page x of y) is added; the footer text
    is empty.
  - Front pages: the inspection block, the standards table, Tables 1 and 2 and the A19 note print once, on their
    own front pages, not on every page (ruling 2A; Excel Print Titles).
  - Direction names:
    - the direction name in place of "1st Direction"/"2nd Direction";
    - also in "Range Summary — …", "Overall Class — …" and UncBudget A4.
  - Units and recorded values:
    - the direction's unit in place of the Excel's fixed "N" (RelErr unit row, UncBudget E4 and row 6);
    - r as recorded "0.01 N"; residual zeros as typed ("0.02"); classes "2", not "2.0".
  - The standard side of every residual row prints "-" (mV/V at residual zero is not recorded in LIMS), and so does
    the RawData residual row's Standard cell (ruling 1A).
  - Zero row: RawData Run 3′ STD-Force (N16) and RelErr F′ (Rev.) (M24) print "-", where the Excel is blank
    (ruling 5).
  - RawData layout:
    - the Start Temp. row sits above the table header, and "Cal. Point(kN)" is in the header row (Excel A15)
      (ruling 6);
    - the unit sits inside each RawData label, as the Excel's.
  - Rows: measured points only (no "-" padding rows to 20); no thousands comma.
  - Inspection and remark:
    - INS prints "Normal"/"Abnormal" (Excel: TRUE tick);
    - "Note (if any)" not printed; Condition of Machine is static "Normal";
    - each direction's free Remark under its own RawData page, nothing when blank.
  - Texts and characters:
    - RelErr D9, D10, D11, A19 as corrected above;
    - ₙ/ᵢ as n/i;
    - "v_eff" for "ν_eff" (ruling 3A).
  - Numbers: STD-Force columns with 5 decimals (Excel General).
  - The standards table as 54C1 'dataRecord' prints it (the force standard's range used, "°C", due date
    DD/MM/YYYY).
Not differences any more (assert them as equal to the Excel):
  - every Standard / Standard Used cell is the Excel's text, e.g. "CAL-FRC-003 - Tensile 2-20 kN" (54C3A).

## Task 4 — The run (same file as Task 2)
As the 50H2 script:
  - parseArgs `--recorder-template "<exact name>" [--apply]`; the key check before connecting;
  - exactly one recorder template with that name; exactly Tension and Compression;
  - stop if any block id or column the template uses is missing from that recorder template's current content;
  - stop if a PDF template named "Force ISO 7500-1 Data Record" exists;
  - report lines list the 10 pages with their rules and element counts;
  - --apply writes ONE pdf_templates document. Never update or delete.
package.json: add one line "create:force-data-record": "tsx scripts/createForceDataRecordPdfTemplate.ts".
Run the new test, then npm.cmd test and npx.cmd tsc --noEmit. Type-check the script and test once with a temporary
tsconfig outside the project, as 50H2 did. Do NOT run the script against the database.

## Task 5 — Report
Write docs/PHASE_54C3_RESULT.md (the stopped first run stays in PHASE_54C3_RESULT_STOPPED.md) with:
  - pre-work output; test counts before and after; tsc; temporary tsconfig result;
  - Task 1 answers a–d with file:line, including the full mapping table and the space table per page;
  - files changed (exactly the four allowed); git status before/after;
  - the page plan as built (each page: elements, keys, rule, table sizes);
  - every deliberate difference the test asserts, and any other difference found (= stopped);
  - the visual check;
  - the owner's steps in plain words, with a Thai section at the end, as 54B §11:
    - before the screen check: deploy firestore.rules first (54B), then hosting, which carries 54B, 54C1 and 54C3A;
    - the report-only command and the --apply command, with --recorder-template "Force ISO 7500-1 Rev.3" (npm.cmd);
    - in the app: PDF Templates lists it under "Calibration data record (Record)" → open a Force test record on
      Rev.3 → Preview Data Record (Draft) → pick this template;
    - what he should see on each page, compared with the Excel printout. Include the 54C3A checks: the Standard
      column shows "CAL-FRC-003 - …", and a direction without a free Remark gives no missing-data warning;
  - what in this prompt proved wrong.
Then update the 54C3 row of docs/PHASE_54_STATUS.md (built / stopped, counts, owner steps pointer). Change nothing
else in that file.

## Constraints
  - Touch ONLY: scripts/createForceDataRecordPdfTemplate.ts (new),
    src/services/__tests__/phase54c3ForceDataRecordPdfTemplate.test.ts (new), package.json (one line),
    docs/PHASE_54C3_RESULT.md (new), docs/PHASE_54_STATUS.md (the 54C3 row only). Anything else, stop and ask.
  - Do NOT modify existing tests. Do NOT change app code, fixtures or any recorder template.
  - Do NOT add dependencies. Do NOT run the script against Firestore. Do NOT commit. Do NOT deploy.
  - Do NOT copy the Excel logo or address into the template (live from Company settings).
  - Do NOT print the Unit Conversion Table, "Note (if any)", or "-" padding rows.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_54C3_RESULT.md` shows the new test green, the full suite above 3867 with nothing failing, tsc 0, and
   only the allowed files changed.
2. After the rules and hosting deploy, the owner runs the script report-only, then with `--apply`. "Force ISO
   7500-1 Data Record" appears in PDF Templates under "Calibration data record (Record)".
3. On a Force test record made on Rev.3, Preview Data Record (Draft) with this template shows, against the Excel
   printout:
   - the DRAFT watermark;
   - 10 landscape pages (6 when only one direction was done), in the order: RawData front, RawData per direction,
     RelErr front, RelErr per direction, UncBudget left/right per direction;
   - the logo and address from Company settings, "Page x of y", and the job-info rows on every page;
   - Normal/Abnormal for the six inspection checks, and the standards table with "→" and no clipped text;
   - the Standard column as "CAL-FRC-003 - Tensile 2-20 kN", and no missing-data warning for an empty Note/Remark;
   - the Excel's decimals in every table, and the UncBudget split after "Temp.Drift×ΔT / Dist. Factor";
   - every text in Sarabun.
